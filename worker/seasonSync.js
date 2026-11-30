import {firestoreToken} from './push.js';
import {verifyGithub} from './standards.js';
import {docFields,trToday} from './reminders.js';
import {seasonSessions,syncUntil} from '../src/lib/seasonCycle.ts';
import {phaseNames,SOURCES} from '../src/lib/season.ts';

const fields=row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typed(v)]));
function typed(v){
  if(Array.isArray(v))return {arrayValue:{values:v.map(typed)}};
  if(typeof v==='object')return {mapValue:{fields:fields(v)}};
  if(typeof v==='number')return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
  return typeof v==='boolean'?{booleanValue:v}:{stringValue:v};
}
const safeId=id=>typeof id==='string'&&/^[\w-]{1,180}$/.test(id);

export async function seasonSync(request,env,json,uid){
  const job=!uid;
  if(job&&!await verifyGithub(request,env,'barajlar.yml'))return json({error:'Yetkisiz.'},401);
  const b=await request.json();
  const base='projects/'+env.FIREBASE_PROJECT_ID+'/databases/(default)/documents';
  const url='https://firestore.googleapis.com/v1/'+base,headers={Authorization:'Bearer '+await firestoreToken(env),'Content-Type':'application/json'};
  async function api(path,data){
    const r=await fetch(url+path,{headers,...(data?{method:'POST',body:JSON.stringify(data)}:{})});
    if(!r.ok){if(r.status===404&&!data)return null;throw Error('Firestore '+r.status);}
    return r.json();
  }
  if(job&&!b.lessonId){
    const query=new URLSearchParams({pageSize:'50','mask.fieldPaths':'active'});
    if(b.page)query.set('pageToken',b.page);
    const page=await api('/seasonPlans?'+query);
    return json({ids:(page.documents??[]).filter(d=>d.fields?.active?.booleanValue).map(d=>d.name.split('/').pop()),page:page.nextPageToken??''});
  }
  if(!safeId(b.lessonId))return json({error:'Geçersiz ders.'},400);
  const doc=await api('/seasonPlans/'+b.lessonId);
  if(!doc)return json({count:0});
  const p=docFields(doc);
  if(!p.active)return json({count:0});
  if(!safeId(p.coachId)||!safeId(p.clubId)||p.lessonId!==b.lessonId||(!job&&uid!==p.coachId))return json({error:'Yetkisiz.'},403);
  const [rawLesson,profile]=await Promise.all([api('/lessons/'+b.lessonId),api('/users/'+p.coachId+'?mask.fieldPaths=role&mask.fieldPaths=clubId')]);
  if(!rawLesson||!profile)return json({count:0});
  const lesson=docFields(rawLesson),who=docFields(profile);
  if(who.role!=='coach'||who.clubId!==p.clubId||lesson.clubId!==p.clubId||!lesson.coachIds.includes(p.coachId))return job?json({count:0}):json({error:'Ders yetkisi değişti.'},403);
  async function rows(name,field,id,only){
    // Antrenman setleri büyüktür; yalnız karşılaştırma için gereken alanlar okunur.
    const q=await api(':runQuery',{structuredQuery:{...(only?{select:{fields:only.map(fieldPath=>({fieldPath}))}}:{}),from:[{collectionId:name}],where:{fieldFilter:{field:{fieldPath:field},op:'EQUAL',value:typed(id)}}}});
    return q.filter(r=>r.document).map(({document:d})=>({...docFields(d),id:d.name.split('/').pop(),updated:d.updateTime})).filter(r=>r.clubId===p.clubId);
  }
  const [targets,club,calendar,old,loads]=await Promise.all([rows('seasonTargets','lessonId',p.lessonId),rows('clubRaces','clubId',p.clubId),api('/tyfCalendar/current'),rows('workouts','lessonId',p.lessonId,['clubId','coachId','date','seasonPlan','revision']),rows('seasonLoads','lessonId',p.lessonId)]);
  const official=calendar?JSON.parse(docFields(calendar).payload):[];
  const linked=targets.map(t=>{
    const event=t.source==='tyf'?official.find(r=>r.id===t.eventId):t.source==='kulup'?club.find(r=>r.id===t.eventId):null;
    return {...t,title:event?.title??t.title,start:event?.startDate??t.start,end:event?.endDate??t.end};
  });
  const today=trToday(Date.now()),from=today>p.from?today:p.from;
  const sessions=seasonSessions(lesson,linked,from,p.base,p.css,p.race,p.stroke,p.pool,p.sprint50,p.sprint25,syncUntil(from));
  const writes=[], keep=new Set();
  function put(name,id,data,was){writes.push({update:{name:base+'/'+name+'/'+id,fields:fields(data)},currentDocument:was?{updateTime:was.updated}:{exists:false}});}
  const generated=w=>w.seasonPlan===p.lessonId&&w.coachId===p.coachId;
  for(const s of sessions){
    if(!s.fits)continue;
    const id='season_'+p.lessonId+'_'+p.coachId+'_'+s.date;
    if(old.some(w=>w.date===s.date&&w.id!==id))continue;
    const prev=old.find(w=>w.id===id);
    if(prev&&!generated(prev))continue;
    keep.add(s.date);
    const revision=JSON.stringify([s.target.id,s.target.title,s.phase,s.meters,p.css,p.race,p.stroke,p.pool,p.sprint50,p.sprint25,s.sets.map(r=>[r.name,r.intervalMs,r.restMs]).filter((v,i,a)=>!i||v[0]!==a[i-1][0])]);
    if(prev?.revision!==revision)put('workouts',id,{clubId:p.clubId,coachId:p.coachId,lessonId:p.lessonId,date:s.date,sets:s.sets,seasonPlan:p.lessonId,revision,
      title:phaseNames[s.phase]+' · '+s.target.title,description:s.meters+' m · '+s.target.priority+' yarışı · Antrenörün onayladığı grup temposu. '+SOURCES.period+' · '+SOURCES.taper},prev);
    const load=loads.find(l=>l.date===s.date);
    if(!load||(load.source==='sezon'&&(load.minutes!==s.minutes||load.effort!==s.effort)))put('seasonLoads',p.lessonId+'_'+s.date,{clubId:p.clubId,lessonId:p.lessonId,date:s.date,source:'sezon',minutes:s.minutes,effort:s.effort},load);
  }
  for(const [name,unused] of [['workouts',old.filter(generated)],['seasonLoads',loads.filter(l=>l.source==='sezon')]]){
    for(const row of unused)if(row.date>=from&&!keep.has(row.date))writes.push({delete:base+'/'+name+'/'+row.id,currentDocument:{updateTime:row.updated}});
  }
  let version=doc.updateTime;
  for(let i=0;i<writes.length;i+=30){
    // Ayarlar başka bir oturumda durdurulmuşsa bütün parça reddedilir.
    const guard={update:{name:doc.name,fields:{active:typed(true)}},updateMask:{fieldPaths:['active']},currentDocument:{updateTime:version}};
    const commit=await api(':commit',{writes:[guard,...writes.slice(i,i+30)]});
    version=commit.writeResults[0].updateTime;
  }
  return json({count:keep.size,changed:writes.length});
}
