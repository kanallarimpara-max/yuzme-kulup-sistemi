import { useState } from 'react';
import { athleteRecordScope } from '../lib/access';
import { dateTr, STROKE_LABEL } from '../lib/format';
import { formatSwimTime, parseSwimTime } from '../lib/rules';
import { bestRelay } from '../lib/seasonRelay';
import { useSession } from '../lib/session';
import { db, useCollection, type Row } from '../lib/store';
import { isRaceResult, type Student, type SwimResult } from '../lib/types';
import { useAttendance } from '../lib/useAttendance';

export type Family = Row & {kit?: string[]; schoolStart?: string; school?: string; license?: string; paper?: string; goal?: string; goalEvent?: string};
export const eventKey=(r:SwimResult)=>[r.stroke,r.distance,r.pool??''].join('/');
export const eventLabel=(r:SwimResult)=>r.distance+' m '+STROKE_LABEL[r.stroke]+' · '+(r.pool??'Havuz belirtilmemiş');
export const goalIdOf=(r:SwimResult)=>[r.stroke,r.distance,r.pool??'eski'].join('_');
/** Sporcunun kayıtlı derece, devam ve hedef bilgileri; veli ve antrenör ekranı aynı hesabı kullanır. */
export function useAthleteProgress(child:Student,date:string) {
  const {user}=useSession();
  const all=useCollection<SwimResult>('results',athleteRecordScope(user)).filter(r=>r.date<=date&&r.timeMs>0);
  const family=useCollection<Family>('seasonFamily',{id:child.id})[0];
  const stamps=useAttendance(user).filter(a=>a.lessonId===child.lessonId&&a.date<=date&&a.marks[child.id]).sort((a,b)=>b.date.localeCompare(a.date));
  const firstMiss=stamps.findIndex(a=>a.marks[child.id]!=='geldi'), streak=firstMiss<0?stamps.length:firstMiss;
  const month=date.slice(0,7);
  const attended=stamps.filter(a=>a.date.startsWith(month)&&a.marks[child.id]==='geldi').length;
  const own=all.filter(r=>r.studentId===child.id);
  const races=own.filter(isRaceResult).sort((a,b)=>a.timeMs-b.timeMs);
  // Liste hızlıdan yavaşa sıralıdır; her branşın ilk kaydı en iyisidir.
  const events=new Map<string,SwimResult>();
  for(const r of races)if(!events.has(eventKey(r)))events.set(eventKey(r),r);
  return {all,own,races,events,family,streak,attended};
}
export function MonthlyGoal({child,month,editable=false}:{child:Student;month:string;editable?:boolean}) {
  const path='seasonFamily/'+child.id+'/months';
  const saved=useCollection<Row & {text:string}>(path,{id:month})[0];
  const [message,setMessage]=useState('');
  if(!editable)return <p>Aylık hedef · {saved?.text || 'Antrenör henüz hedef girmedi.'}</p>;
  return <form key={child.id+month+(saved?.text??'')} onSubmit={async e=>{
    e.preventDefault();
    const text=String(new FormData(e.currentTarget).get('target')).trim();
    try { await db.put(path,month,{text}); setMessage('Aylık hedef kaydedildi.'); }
    catch {setMessage('Aylık hedef kaydedilemedi.');}
  }}><label>Aylık hedef<input name="target" maxLength={300} required defaultValue={saved?.text}/></label><button>Aylık hedefi kaydet</button><small role="status">{message}</small></form>;
}
export function SeasonPerformance({child,students,date}:{child:Student;students:Student[];date:string}) {
  const {all,own,races,events,family,streak,attended}=useAthleteProgress(child,date);
  const month=date.slice(0,7);
  const [selected,setSelected]=useState(''),[goal,setGoal]=useState<string|null>(null),[msg,setMsg]=useState('');
  const key=events.has(selected)?selected:family?.goalEvent&&events.has(family.goalEvent)?family.goalEvent:[...events.keys()][0];
  const best=races.find(r=>eventKey(r)===key);
  const previous=races.find(r=>r.date<month&&eventKey(r)===key);
  const current=races.find(r=>r.date.startsWith(month)&&eventKey(r)===key);
  const training=own.filter(r=>!isRaceResult(r)&&eventKey(r)===key).sort((a,b)=>a.timeMs-b.timeMs)[0];
  const pb=Boolean(current&&previous&&current.timeMs<previous.timeMs);
  const goalPath='seasonFamily/'+child.id+'/goals';
  const goalId=best?goalIdOf(best):'';
  const savedGoal=useCollection<Row & {time:string}>(goalPath,goalId?{id:goalId}:{skip:true}).find(g=>g.id===goalId);
  const goalValue=goal??savedGoal?.time??(family&&family.goalEvent===key?family.goal??'':'');
  const summary=child.firstName+' bu ay '+attended+' derse katıldı. '+(current?'Seçili branşta ayın en iyi yarış derecesi '+formatSwimTime(current.timeMs)+'. ':'Seçili branşta bu ay yarış kaydı bulunmuyor. ')+(pb?'Önceki kişisel rekorunu geliştirdi.':'');
  const split=races.filter(r=>eventKey(r)===key&&r.lapsMs?.length).sort((a,b)=>b.date.localeCompare(a.date))[0];
  return <><section className="card stack"><h2>Aylık gelişim ve kişisel hedef</h2><p>{month} · {attended} katılım · Son {streak} kayıtlı derse art arda katılım</p>
    <MonthlyGoal child={child} month={month} editable/>{streak>=3&&<strong>Rozet · Düzenli katılım</strong>}{pb&&<strong>Rozet · Yeni kişisel rekor</strong>}
    {best?<><label>Derece karşılaştırması<select value={key} onChange={e=>{setSelected(e.target.value);setGoal(null);setMsg('');}}>{[...events].map(([k,r])=><option key={k} value={k}>{eventLabel(r)}</option>)}</select></label>
      <p>Yarış en iyisi {formatSwimTime(best.timeMs)} · {dateTr(best.date)}{current&&' · Ayın en iyisi '+formatSwimTime(current.timeMs)}{previous&&current&&' · Önceki rekora göre '+((current.timeMs-previous.timeMs)/1000).toFixed(2)+' sn'}</p>
      {training&&best.pool&&<p>Antrenman en iyisi {formatSwimTime(training.timeMs)}. Yarışta süre farkı %{((best.timeMs-training.timeMs)/training.timeMs*100).toFixed(1)} (eksi değer daha hızlı).</p>}
      {split&&<p>Son ara dereceler · {dateTr(split.date)} · {split.lapsMs!.map((ms,i)=>(i+1)*(split.lapEvery??split.distance/split.lapsMs!.length)+' m '+formatSwimTime(ms-(split.lapsMs![i-1]??0))).join(' · ')}</p>}
      <form onSubmit={async e=>{e.preventDefault();const t=parseSwimTime(goalValue);if(!t||t<=0){setMsg('Geçerli bir hedef süresi girin.');return;}try{await db.put(goalPath,goalId,{time:formatSwimTime(t)});setGoal(null);setMsg('Hedef kaydedildi.');}catch{setMsg('Hedef kaydedilemedi.');}}}>
        <label>Kişisel derece hedefi<input required maxLength={12} placeholder="1:02.34" value={goalValue} onChange={e=>setGoal(e.target.value)}/></label><button>Hedef süreyi kaydet</button></form>{msg&&<p role="status">{msg}</p>}</>:<p>Kişisel rekor için bir yarış derecesi gerekli.</p>}
    <details><summary>Veli değerlendirme taslağı</summary><p>{summary}</p></details>
  </section><Relay students={students.filter(s=>s.gender===child.gender)} results={all}/></>;
}
function Relay({students,results}:{students:Student[];results:SwimResult[]}) {
  const [pool,setPool]=useState('25m'),[distance,setDistance]=useState(50),[medley,setMedley]=useState(true);
  const team=bestRelay(students,results,pool,distance,medley);
  return <details className="card"><summary>Bayrak takımı kombinasyonu</summary><div className="form-grid">
    <label>Bayrak<select value={medley?'karisik':'serbest'} onChange={e=>{setMedley(e.target.value==='karisik');if(e.target.value==='karisik'&&distance===200)setDistance(100);}}><option value="karisik">Karışık stil</option><option value="serbest">Serbest</option></select></label>
    <label>Havuz<select value={pool} onChange={e=>setPool(e.target.value)}><option>25m</option><option>50m</option></select></label>
    <label>Ayak mesafesi<select value={distance} onChange={e=>setDistance(Number(e.target.value))}>{[50,100,...(medley?[]:[200])].map(n=><option key={n} value={n}>{n} m</option>)}</select></label></div>
    <p>Seçilen sporcuyla aynı cinsiyette ve aynı derste kayıtlı yüzücüler değerlendirilir. Yaş kategorisi ve yarışa katılım uygunluğunu antrenör kontrol eder.</p>
    {team?<><ol>{team.legs.map(l=><li key={l.student.id}>{STROKE_LABEL[l.result.stroke]} · {l.student.firstName} {l.student.lastName} · {formatSwimTime(l.result.timeMs)}</li>)}</ol><p>Bireysel en iyilerin toplamı {formatSwimTime(team.time)}. Bayrak değişimleri süreye dahil edilmez.</p></>:<p>Dört ayrı sporcu için uygun yarış derecesi bulunamadı.</p>}</details>;
}
