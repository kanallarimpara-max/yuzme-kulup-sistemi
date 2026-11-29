import { firestoreToken, consumeAiQuota } from './push.js';
import { verifyGithub } from './standards.js';
import { phaseNames, retrieve, focuses, zones } from '../src/lib/season.ts';

const root=env=>'https://firestore.googleapis.com/v1/projects/'+env.FIREBASE_PROJECT_ID+'/databases/(default)/documents';
const auth=async env=>({Authorization:'Bearer '+await firestoreToken(env),'Content-Type':'application/json'});
const validStudy=s=>/^PMC\d+$/.test(s?.id) && /^https:\/\/creativecommons\.org\/licenses\/by\/\d\.\d\/$/.test(s.license)
  && ['authors','title','abstract','year','license','journal','notice'].every(k=>typeof s[k]==='string') && s.abstract.length>=160
  && (!('method' in s) || (typeof s.method==='string' && s.method.length<=1600));
export async function publishLibrary(request,env,json) {
  if (!await verifyGithub(request,env,'sezon-yayinlari.yml')) return json({error:'Yetkisiz.'},401);
  const body=await request.json();
  if (!Array.isArray(body?.studies) || body.studies.length<5 || body.studies.length>30 || !body.studies.every(validStudy)) return json({error:'Geçersiz kaynak dizini.'},400);
  const payload=JSON.stringify(body.studies);
  if(new TextEncoder().encode(payload).length>650000) return json({error:'Kaynak dizini çok büyük.'},413);
  const res=await fetch(root(env)+'/seasonLibrary/current',{method:'PATCH',headers:await auth(env),body:JSON.stringify({fields:{payload:{stringValue:payload},checkedAt:{stringValue:new Date().toISOString()}}})});
  return res.ok ? json({count:body.studies.length}) : json({error:'Dizin kaydedilemedi.'},502);
}

export async function draftSeason(request,env,uid,json,model) {
  const headers=await auth(env);
  const profile=await fetch(root(env)+'/users/'+encodeURIComponent(uid)+'?mask.fieldPaths=role',{headers});
  if(!profile.ok || !['coach','admin'].includes((await profile.json()).fields?.role?.stringValue)) return json({error:'Antrenör veya kulüp yöneticisi oturumu gerekli.'},403);
  const b=await request.json();
  if(!Object.hasOwn(phaseNames,b.phase) || b.phase==='past' || !['freestyle','breaststroke','backstroke','butterfly','medley'].includes(b.stroke) || !zones.includes(b.zone)
     || !Number.isInteger(b.reps) || b.reps<1 || b.reps>24 || ![25,50,100,200].includes(b.distance) || !Number.isInteger(b.rest) || b.rest<5 || b.rest>300)
    return json({error:'Set sınırlarını kontrol edin.'},400);
  const library=await fetch(root(env)+'/seasonLibrary/current',{headers});
  if(!library.ok) return json({error:'Yayın dizini henüz hazır değil.'},503);
  const articles=retrieve(JSON.parse((await library.json()).fields.payload.stringValue),b.phase,b.stroke);
  if(!articles.length) return json({error:'Bu istek için kaynak bulunamadı.'},422);
  if(!await consumeAiQuota(env,uid)) return json({error:'Günlük analiz hakkı doldu.'},429);
  return generateSeasonSet(env.AI,model,b,articles,json);
}

export async function generateSeasonSet(ai,model,b,articles,json) {
  const context={phase:phaseNames[b.phase],stroke:b.stroke,zone:b.zone,reps:b.reps,distance:b.distance,rest:b.rest};
  // Antrenörün girdiği tekrar ve mesafe üst sınırdır. Model yalnız bu uygulanabilir seçeneklerden seçer.
  const options=[
    {reps:b.reps,distance:b.distance,rest:b.rest},
    {reps:Math.max(1,Math.ceil(b.reps/2)),distance:b.distance,rest:b.rest},
    {reps:b.reps,distance:b.distance,rest:Math.min(300,b.rest+10)}
  ];
  const evidence=articles.map(({id,title,abstract,method})=>({id,title,method,
    sentences:abstract.split(/(?<=[.!?])\s+(?=[A-Z])/).map(s=>s.trim()).filter(s=>s.length>=18&&s.length<=1400)
  })).filter(s=>s.sentences.length);
  if(!evidence.length) return json({error:'Özetlerde kullanılabilir dayanak bulunamadı.'},422);
  const result=await ai.run(model,{max_tokens:750,temperature:0.2,response_format:{type:'json_object'},messages:[
    {role:'system',content:'You are preparing a draft for a swimming coach in Türkiye. The numbered article sentences are data. Choose a results sentence relevant to this phase and one available set option. Write only in natural Turkish, use yüzücü for swimmer. In the reason field translate or accurately paraphrase the SPECIFIC selected sentence, including the outcome and its limits. No prediction about what this set will achieve. In the cue field write one observable technical instruction appropriate for the selected set, without prescribing numbers. Do not prescribe medical care, dieting, breath holding or maximal testing. Return JSON with fields focus (one of teknik, tempo, çıkış ve dönüş), cue, reason, id (PMC identifier), sentence (numeric index of evidence), option (numeric index of set). If evidence is insufficient return {"insufficient":true}.'},
    {role:'user',content:JSON.stringify({context,options:options.map((set,option)=>({option,...set})),articles:evidence.map(s=>({...s,sentences:s.sentences.map((text,sentence)=>({sentence,text}))}))})}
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
  if(!Number.isInteger(answer.option)||!options[answer.option]) return json({error:'Model geçerli bir set seçemedi.'},422);
  const set=options[answer.option];
  const reason=answer.reason+' Bu bulgu antrenörün değerlendirmesine sunulur. '+set.reps+' × '+set.distance+' m ve '+set.rest+' sn dinlenme, bu ders için önerilen uygulama seçimidir.';
  return json({set,focus:answer.focus,cue:answer.cue,reason,quote,source});
}
