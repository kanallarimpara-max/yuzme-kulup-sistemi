import { useState, type FormEvent } from 'react';
import { useSession } from '../lib/session';
import { db, newId, useCollection, type Row } from '../lib/store';
import { useRaceCalendar } from '../lib/useRaceCalendar';
import { athleteRecordScope, studentScope } from '../lib/access';
import { toIso } from '../lib/rules';
import { dateTr } from '../lib/format';
import { dayDiff, phaseAt, phaseNames, SOURCES, type Phase, type Priority } from '../lib/season';
import type { ClubRace, Lesson, RaceEntry, Student } from '../lib/types';
import { SeasonTraining } from './SeasonTraining';
import { FamilySeason, SeasonPerformance } from './SeasonAthlete';

type Target=Row & {clubId:string;lessonId:string;title:string;start:string;end:string;priority:Priority;source:'tyf'|'kulup'|'ozel';eventId:string;time:string};
export type Load=Row & {effort:number;minutes:number;date:string};
export function RefLink({url,children}:{url:string;children:React.ReactNode}) {
  return <a href={url} target="_blank" rel="noreferrer">{children}</a>;
}
export const phaseTip:Record<Phase,string>={
  base:'Tekniği ve rahat sürdürülen yüzmeyi önceliklendir. Hacmi grubun alıştığı düzeyden başlat.',
  specific:'Yarışın stiline, dönüşlerine ve temposuna uygun kısa bölümler planla. Tekniğin bozulduğu yerde seti uyarla.',
  taper:'Alışılmış hacmi ve toparlanmayı birlikte değerlendir. Azaltma miktarını ve kısa yarış temposu bölümlerini sporcuya göre seç.',
  race:'Daha önce denenmiş ısınmayı ve yarış akışını prova et. Yarışlar arasındaki dinlenmeye yer ayır.',
  recovery:'Yarış sonrası yorgunluğa göre dinlenme veya rahat yüzme seç. Bir sonraki yükü antrenörle değerlendir.',
  past:'Bu hedefin toparlanma dönemi tamamlandı. Yeni bir hedef seçebilirsin.'
};
export default function SeasonPlan() {
  const {user}=useSession();
  const [picked,setPicked]=useState(''),[childId,setChildId]=useState('');
  const clubId=user?.clubId??'';
  const staff=user?.role==='admin'||user?.role==='coach';
  const lessons=useCollection<Lesson>('lessons',clubId?{clubId}:{skip:true});
  const kids=useCollection<Student>('students',studentScope(user));
  const allowed=lessons.filter(l=>user?.role==='coach'?l.coachIds.includes(user.id):staff||kids.some(s=>s.lessonId===l.id));
  const lesson=allowed.find(l=>l.id===picked)??allowed[0];
  const students=kids.filter(s=>s.lessonId===lesson?.id);
  const child=students.find(s=>s.id===childId)??students[0];
  return <div className="page"><header className="page-head"><h1>Sezon planı</h1></header>
    {lesson ? <><div className="form-grid"><label>Ders<select value={lesson.id} onChange={e=>setPicked(e.target.value)}>{allowed.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
      {child&&<label>Sporcu<select value={child.id} onChange={e=>setChildId(e.target.value)}>{students.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>}</div>
      <SeasonLesson key={lesson.id} lesson={lesson} staff={staff} child={child} students={students}/></>:<p className="muted">Sezon planı için kayıtlı bir ders gerekli.</p>}</div>;
}

function SeasonLesson({lesson,staff,child,students}:{lesson:Lesson;staff:boolean;child?:Student;students:Student[]}) {
  const calendar=useRaceCalendar();
  const {user}=useSession();
  const entries=useCollection<RaceEntry>('raceEntries',athleteRecordScope(user));
  const clubRaces=useCollection<ClubRace>('clubRaces',{clubId:lesson.clubId});
  const stored=useCollection<Target>('seasonTargets',{clubId:lesson.clubId,eq:['lessonId',lesson.id]});
  const [date,setDate]=useState(toIso(new Date())),[chosen,setChosen]=useState('');
  const [source,setSource]=useState('tyf'),[ref,setRef]=useState(''),[title,setTitle]=useState('');
  const [start,setStart]=useState(date),[end,setEnd]=useState(date),[time,setTime]=useState('09:00'),[priority,setPriority]=useState<Priority>('A');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const races=source==='tyf'?calendar.events:clubRaces;
  const available=races.filter(r=>r.endDate>=date);
  const event=available.find(r=>r.id===ref)??available[0];
  const targets=stored.map(t=>{
    const linked=t.source==='tyf'?calendar.events.find(e=>e.id===t.eventId):t.source==='kulup'?clubRaces.find(e=>e.id===t.eventId):null;
    return {...t,title:linked?.title??t.title,start:linked?.startDate??t.start,end:linked?.endDate??t.end,missing:t.source!=='ozel'&&!linked};
  }).sort((a,b)=>a.start.localeCompare(b.start));
  const target=targets.find(t=>t.id===chosen)??targets.find(t=>dayDiff(date,t.end)<=2)??targets.at(-1);
  const phase=target?phaseAt(target.start,target.end,date,target.priority):null;
  const targetEntries=target?entries.filter(e=>e.studentId===child?.id&&e.rsvp!=='katilmiyor'&&e.startDate<=target.end&&e.endDate>=target.start):[];
  const sessionEvents=targetEntries.flatMap(e=>e.events.filter(v=>v.date===(date<target!.start?target!.start:date)).map(v=>v.name));
  const load=useCollection<Load>('seasonLoads',{id:lesson.id+'_'+date}).find(l=>l.id===lesson.id+'_'+date);
  async function save(e:FormEvent) {
    e.preventDefault();if(busy || (source!=='ozel'&&!event))return;
    setBusy(true);setMessage('');
    try {
      const linked=source==='ozel'?null:event;
      const id=linked?lesson.id+'_'+source+'_'+linked.id:newId();
      await db.put('seasonTargets',id,{clubId:lesson.clubId,lessonId:lesson.id,title:linked?.title??title.trim(),start:linked?.startDate??start,end:linked?.endDate??end,source,eventId:linked?.id??'',priority,time});
      setChosen(id);setMessage('Sezon hedefi kaydedildi.');
    } catch {setMessage('Hedef kaydedilemedi. Ders yetkisini ve tarihleri kontrol edin.');} finally {setBusy(false);}
  }
  return <>
    {staff&&<details className="card" open={!targets.length||undefined}><summary>Yarış hedefi ekle</summary><form className="stack" onSubmit={save}>
      <div className="form-grid"><label>Kaynak<select value={source} onChange={e=>{setSource(e.target.value);setRef('');}}><option value="tyf">TYF resmi takvimi</option><option value="kulup">Kulüp takvimi</option><option value="ozel">Özel / hazırlık yarışı</option></select></label>
      <label>Önem<select value={priority} onChange={e=>setPriority(e.target.value as Priority)}><option value="A">A · Ana hedef</option><option value="B">B · Baraj / seçme</option><option value="C">C · Hazırlık / test</option></select></label></div>
      {source==='ozel'?<div className="form-grid"><label>Yarış adı<input required maxLength={200} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Başlangıç<input required type="date" value={start} onChange={e=>{setStart(e.target.value);if(end<e.target.value)setEnd(e.target.value);}}/></label><label>Bitiş<input required type="date" min={start} value={end} onChange={e=>setEnd(e.target.value)}/></label></div>:
        <label>Yarış<select required value={event?.id??''} onChange={e=>setRef(e.target.value)}>{!available.length&&<option value="">Uygun yarış yok</option>}{available.map(r=><option key={r.id} value={r.id}>{dateTr(r.startDate)} · {r.title}</option>)}</select></label>}
      <label>Seans başlangıcı<input required type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><button className="primary" disabled={busy}>Hedefi kaydet</button></form></details>}
    {message&&<p role="status">{message}</p>}
    <section className="card stack"><h2>Yarışa hazırlık</h2><label>Plan günü<input type="date" value={date} onChange={e=>{if(e.target.value)setDate(e.target.value);}}/></label>
    {target&&phase?<><label>Sezon hedefi<select value={target.id} onChange={e=>setChosen(e.target.value)}>{targets.map(t=><option key={t.id} value={t.id}>{t.priority} · {dateTr(t.start)} · {t.title}</option>)}</select></label>
      <strong>{phaseNames[phase]} · {date<target.start?dayDiff(target.start,date)+' gün kaldı':date<=target.end?'Yarış sürüyor':dayDiff(date,target.end)+' gün önce bitti'}</strong>
      {target.missing&&<p role="status">Yarış kaynak takvimde bulunamadı. Son kaydedilen tarih gösteriliyor.</p>}
      <p>{phaseTip[phase]}</p><small>Faz tarihleri planlama varsayımıdır. <RefLink url={phase==='taper'?SOURCES.taper:SOURCES.period}>Yüzücülerde yük ve periyotlama araştırması</RefLink></small>
      {staff&&<button type="button" onClick={async()=>{if(window.confirm('Bu sezon hedefi kaldırılsın mı?'))try{await db.remove('seasonTargets',target.id);}catch{setMessage('Hedef kaldırılamadı.');}}}>Hedefi kaldır</button>}</>:<p className="muted">Ders için yarış hedefi henüz seçilmedi.</p>}</section>
    {staff&&<SeasonTraining key={[lesson.id,date,target?.id,phase,child?.id].join('/')} lesson={lesson} date={date} phase={phase} load={load} events={sessionEvents} taperDay={target?14-dayDiff(target.start,date):0}/>}
    {child&&<><SeasonPerformance key={child.id} child={child} students={students} staff={staff} date={date}/>
    <FamilySeason key={child.id+'_'+date+'_'+target?.id} child={child} lesson={lesson} date={date} phase={phase} time={target?.time??lesson.startTime} load={load}/></>}
  </>;
}
