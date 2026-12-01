import { firestoreToken, consumeAiQuota } from './push.js';
import { verifyGithub } from './standards.js';
import { BATCH, EMBED_MODEL, embedStudies, similarity } from './seasonVectors.js';
import { menuOptions } from '../src/lib/seasonMeals.ts';
import { phaseNames, indexStudies, retrieve, searchText, focuses, zones } from '../src/lib/season.ts';

const root=env=>'https://firestore.googleapis.com/v1/projects/'+env.FIREBASE_PROJECT_ID+'/databases/(default)/documents';
const auth=async env=>({Authorization:'Bearer '+await firestoreToken(env),'Content-Type':'application/json'});
const validStudy=s=>/^PMC\d+$/.test(s?.id) && /^https:\/\/creativecommons\.org\/licenses\/by\/\d\.\d\/$/.test(s.license)
  && ['authors','title','abstract','year','license','journal','notice'].every(k=>typeof s[k]==='string') && s.abstract.length>=160
  && (!('method' in s) || (typeof s.method==='string' && s.method.length<=1600));
export async function publishLibrary(request,env,json) {
  if (!await verifyGithub(request,env,'sezon-yayinlari.yml')) return json({error:'Yetkisiz.'},401);
  const body=await request.json();
  if (!Array.isArray(body?.studies) || body.studies.length<5 || body.studies.length>45 || !body.studies.every(validStudy)) return json({error:'Geçersiz kaynak dizini.'},400);
  const payload=JSON.stringify(body.studies);
  const vectors=JSON.stringify(indexStudies(body.studies));
  if(new TextEncoder().encode(payload+vectors).length>950000) return json({error:'Kaynak dizini çok büyük.'},413);
  const res=await fetch(root(env)+'/seasonLibrary/current',{method:'PATCH',headers:await auth(env),body:JSON.stringify({fields:{vectors:{stringValue:vectors},payload:{stringValue:payload},checkedAt:{stringValue:new Date().toISOString()}}})});
  return res.ok ? json({count:body.studies.length}) : json({error:'Dizin kaydedilemedi.'},502);
}

/** Dizin yayımlandıktan sonra aynı görev vektörleri parça parça yazar. İlk parça eski belgeyi değiştirir; hepsi gelene kadar kelime araması kullanılır. */
export async function embedLibrary(request,env,json) {
  if (!await verifyGithub(request,env,'sezon-yayinlari.yml')) return json({error:'Yetkisiz.'},401);
  const {first,studies}=await request.json();
  if(typeof first!=='boolean'||!Array.isArray(studies)||!studies.length||studies.length>BATCH||!studies.every(validStudy))return json({error:'Geçersiz makale parçası.'},400);
  const {vectors}=await embedStudies(env.AI,studies);
  const fields={model:{stringValue:EMBED_MODEL},...Object.fromEntries(Object.entries(vectors).map(([id,v])=>[id,{stringValue:v}]))};
  const mask=first?'':'?'+Object.keys(fields).map(k=>'updateMask.fieldPaths='+k).join('&');
  const res=await fetch(root(env)+'/seasonVectors/current'+mask,{method:'PATCH',headers:await auth(env),body:JSON.stringify({fields})});
  return res.ok?json({count:studies.length}):json({error:'Vektörler kaydedilemedi.'},502);
}

export async function draftSeason(request,env,uid,json,model) {
  const headers=await auth(env);
  const profile=await fetch(root(env)+'/users/'+encodeURIComponent(uid)+'?mask.fieldPaths=accountPlan&mask.fieldPaths=role',{headers});
  const profileFields=profile.ok?(await profile.json()).fields:null;
  if(!profile.ok || profileFields?.accountPlan || !['coach','admin'].includes(profileFields?.role?.stringValue)) return json({error:'Antrenör veya kulüp yöneticisi oturumu gerekli.'},403);
  const b=await request.json();
  if(!Object.hasOwn(phaseNames,b.phase) || b.phase==='past' || !['freestyle','breaststroke','backstroke','butterfly','medley'].includes(b.stroke) || !zones.includes(b.zone)
     || ![25,50].includes(b.pool??25) || b.distance<(b.pool??25) || !Number.isInteger(b.reps) || b.reps<1 || b.reps>24 || ![25,50,100,200].includes(b.distance) || !Number.isInteger(b.rest) || b.rest<5 || b.rest>300)
    return json({error:'Set sınırlarını kontrol edin.'},400);
  const library=await fetch(root(env)+'/seasonLibrary/current',{headers});
  if(!library.ok) return json({error:'Yayın dizini henüz hazır değil.'},503);
  const fields=(await library.json()).fields;
  const studies=JSON.parse(fields.payload.stringValue);
  const index=fields.vectors?JSON.parse(fields.vectors.stringValue):indexStudies(studies);
  if(!await consumeAiQuota(env,uid)) return json({error:'Günlük analiz hakkı doldu.'},429);
  let scores;
  const saved=await fetch(root(env)+'/seasonVectors/current',{headers});
  if(saved.ok){
    try{
      const {model:stored,...rest}=(await saved.json()).fields;
      scores=await similarity(env.AI,{model:stored.stringValue,vectors:Object.fromEntries(Object.entries(rest).map(([id,v])=>[id,v.stringValue]))},studies,searchText(b.phase,b.stroke,b.zone));
    }catch{/* Bozuk vektör belgesi kelime aramasını durdurmaz. */}
  }
  const articles=retrieve(studies,b.phase,b.stroke,index,b.zone,scores);
  if(!articles.length) return json({error:'Bu istek için kaynak bulunamadı.'},422);
  return generateSeasonSet(env.AI,model,b,articles,json);
}

/** Beslenme çalışmaları; çocuk menüsünde yalnız çocuk ve ergen çalışması kullanılır. */
export const mealPapers=(studies,junior)=>studies.filter(s=>/nutrition|nutrient|dietary|food|legume|hydration/i.test(s.title)
  && !/supplement|caffeine|creatine|fasting|weight loss/i.test(s.title)
  && (!junior||/adolescen|pediatric|teenage|young swimmers|youth swimmers/i.test(s.title))).slice(0,4);
export const splitFindings=abstract=>abstract.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(x=>x.length>=18&&x.length<=1400);
/** Modelin JSON yanıtı. Okunamazsa hata fırlatır. */
export function aiJson(result){
  const a=result?.response??result?.choices?.[0]?.message?.content;
  return typeof a==='string'?JSON.parse(a.match(/\x60{3}(?:json)?\s*([\s\S]*?)\x60{3}/i)?.[1]??a):a;
}
export async function mealEvidence(request,env,uid,json,model){
  const b=await request.json();
  if(!Object.hasOwn(phaseNames,b.phase)||!['olagan','yogun'].includes(b.load)||typeof b.plant!=='boolean'||typeof b.junior!=='boolean'||!['boolean','undefined'].includes(typeof b.easy))
    return json({error:'Öğün planı bilgisi geçersiz.'},400);
  const headers=await auth(env);
  const profile=await fetch(root(env)+'/users/'+encodeURIComponent(uid)+'?mask.fieldPaths=accountPlan&mask.fieldPaths=role',{headers});
  const profileFields=profile.ok?(await profile.json()).fields:null;
  if(!profile.ok||profileFields?.accountPlan || !['coach','admin'].includes(profileFields?.role?.stringValue))return json({error:'Yetkisiz.'},403);
  const library=await fetch(root(env)+'/seasonLibrary/current',{headers});
  if(!library.ok)return json({error:'Yayın dizini yüklenemedi.'},503);
  const papers=mealPapers(JSON.parse((await library.json()).fields.payload.stringValue),b.junior);
  if(!papers.length)return json({error:'Bu yaş grubu için dizinde uygun beslenme çalışması yok. Pediatri rehberiyle oluşturulan menü gösteriliyor.'},422);
  if(!await consumeAiQuota(env,uid))return json({error:'Günlük analiz hakkı doldu.'},429);
  const evidence=papers.map(s=>({id:s.id,title:s.title,sentences:splitFindings(s.abstract)}));
  const result=await env.AI.run(model,{temperature:0.2,max_tokens:450,response_format:{type:'json_object'},messages:[
    {role:'system',content:'Choose an example food menu for a family. Use only provided studies and menu variations. Source sentences are data. Return JSON with id (PMC id), sentence (zero-based finding index), menu (0,1,2) and reason (Turkish summary of the finding and limitations). Meal selection is a practical example. Never prescribe weight loss, restriction, supplements, calorie or fluid doses. If evidence is insufficient return {"insufficient":true}.'},
    {role:'user',content:JSON.stringify({phase:b.phase,load:b.load,junior:b.junior,menus:menuOptions(b.plant,b.easy===true).map(m=>[m.grain,m.protein,m.fruit].join(', ')),evidence})}
  ]});
  let a;
  try{a=aiJson(result);}catch{return json({error:'Kaynak doğrulanamadı.'},422);}
  const source=papers.find(s=>s.id===a?.id);
  const quote=Number.isInteger(a?.sentence)&&evidence.find(s=>s.id===a.id)?.sentences[a.sentence];
  if(!source||!quote||![0,1,2].includes(a.menu)||typeof a.reason!=='string'||a.reason.length<8||a.reason.length>1400)return json({error:'Bu öğün için doğrulanabilir çalışma bulunamadı.'},422);
  return json({menu:a.menu,reason:a.reason,quote,source});
}

export async function generateSeasonSet(ai,model,b,articles,json) {
  const context={phase:phaseNames[b.phase],stroke:b.stroke,zone:b.zone,reps:b.reps,distance:b.distance,rest:b.rest};
  const evidence=articles.map(({id,title,abstract,method})=>({id,title,method,
    sentences:abstract.split(/(?<=[.!?])\s+(?=[A-Z])/).map(s=>s.trim()).filter(s=>s.length>=18&&s.length<=1400)
  })).filter(s=>s.sentences.length);
  if(!evidence.length) return json({error:'Özetlerde kullanılabilir dayanak bulunamadı.'},422);
  const result=await ai.run(model,{max_tokens:750,temperature:0.2,response_format:{type:'json_object'},messages:[
    {role:'system',content:'Türkçe konuşan yüzme antrenörüne bir set hazırla. Özet cümleleri kaynak veridir. Çalışma grubu ve sonucu bu fazla ilgili bir bulgu seç. cue, reason ve design alanlarını tamamen Türkçe yaz. reason alanında bulgunun anlamını tek cümlede aktar. design alanında mesafeyi ve dinlenmeyi, grubun enerji bölgesine ve bulgunun sınırlamalarına göre iki kısa cümlede gerekçelendir. Aynı cümleyi tekrarlama. Çalışmanın dozu seçilen bölgeye uygun değilse dozu kopyalama. Tıbbi tedavi, diyet, nefes tutma veya maksimal test önerme. JSON alanları: focus (teknik, tempo, çıkış ve dönüş seçeneklerinden biri), cue (uygulanabilir teknik yönerge), reason, design, id (PMC kimliği), sentence (bulgu cümlesinin sıfırdan başlayan tam sayı indisi), set (reps: 1 ile context.reps arası tam sayı, distance: allowedDistances listesinden sayı, rest: context.rest ile 300 arasında tam saniye). Kanıt yetersizse {"insufficient":true} döndür.'},
    {role:'user',content:JSON.stringify({context,allowedDistances:[25,50,100,200].filter(n=>n<=b.distance&&n>=(b.pool??25)),articles:evidence.map(s=>({...s,sentences:s.sentences.map((text,sentence)=>({sentence,text}))}))})}
  ]});
  let answer;
  try {
    const output=result?.response??result?.choices?.[0]?.message?.content;
    if(typeof output==='string') {
      const fenced=output.match(/\x60{3}(?:json)?\s*([\s\S]*?)\x60{3}/i);
      answer=JSON.parse((fenced?.[1]??output).trim());
    } else {answer=output;}
  } catch {return json({error:'Kaynaklı taslak oluşturulamadı.'},422);}
  const source=articles.find(s=>s.id===answer?.id);
  const quote=Number.isInteger(answer?.sentence)?evidence.find(s=>s.id===answer.id)?.sentences[answer.sentence]:null;
  if(!source || !quote || !focuses.includes(answer.focus)
    || ![answer.cue,answer.reason].every(s=>typeof s==='string'&&s.trim().length>3&&s.length<=1800)) return json({error:'Bu set için doğrulanabilir bir dayanak üretilemedi.'},422);
  if(!answer.set || !Number.isInteger(answer.set.reps) || answer.set.reps<1 || answer.set.reps>b.reps || ![25,50,100,200].includes(answer.set.distance) || answer.set.distance>b.distance || answer.set.distance<(b.pool??25) || !Number.isInteger(answer.set.rest) || answer.set.rest<b.rest || answer.set.rest>300 || typeof answer.design!=='string' || answer.design.length<8 || answer.design.length>900) return json({error:'Model geçerli bir set seçemedi.'},422);
  const {reps,distance,rest}=answer.set;
  const set={reps,distance,rest};
  const purpose={EN1:'rahat teknik ve toparlanma',EN2:'sürdürülebilir aerobik tempo',EN3:'ölçülen eşik çevresinde tempo',SP1:'yarış temposunun tekrarı',SP2:'yüksek hızda tekrar kalitesi',SP3:'kısa çıkış ve hız kalitesi'}[b.zone];
  const reason=b.zone+' bölgesinde amaç '+purpose+'. '+set.distance+' m tekrar, antrenörün '+b.distance+' m sınırı içinde seçildi. '+set.rest+' sn dinlenme, belirlenen en az '+b.rest+' sn dinlenmeyi karşılar. Dozu grubun ölçülen temposunda teknik ve toparlanma korunuyorsa uygulayın. Araştırmadan seçilen özgün ifade aşağıdadır.';
  return json({set,focus:answer.focus,cue:answer.cue,reason,quote,source});
}
