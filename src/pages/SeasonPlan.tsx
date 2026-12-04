import { useEffect, useState, type FormEvent } from 'react';
import { useSession } from '../lib/session';
import { db, newId, useCollection, type Row } from '../lib/store';
import { useRaceCalendar } from '../lib/useRaceCalendar';
import { athleteRecordScope, studentScope } from '../lib/access';
import { toIso } from '../lib/rules';
import { dateTr } from '../lib/format';
import { dayDiff, phaseNames, SOURCES, type Phase, type Priority } from '../lib/season';
import type { ClubRace, Lesson, RaceEntry, Student, Workout } from '../lib/types';
import { planHour,raceEvents,sessionPhase } from '../lib/seasonCycle';
import { SeasonRaceGuide } from './SeasonRaceGuide';
import { CyclePlanner } from './SeasonCycle';
import { SeasonTraining } from './SeasonTraining';
import { SeasonMenuReview } from './SeasonMenuReview';
import { SeasonDocuments, StaffAthlete } from './SeasonStaffAthlete';
import { SeasonPerformance } from './SeasonAthlete';
import { SeasonParent } from './SeasonParent';

type Target=Row & {clubId:string;lessonId:string;title:string;start:string;end:string;priority:Priority;source:'tyf'|'kulup'|'ozel';eventId:string;time:string;finish?:string;raceDayId?:string};
export type Load=Row & {effort:number;minutes:number;date:string;source?:string};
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
/** Dersin hedefleri. Takvime bağlı yarışta güncel ad ve tarih kullanılır. */
export function useTargets(lesson:Lesson) {
  const calendar=useRaceCalendar();
  const clubRaces=useCollection<ClubRace>('clubRaces',{clubId:lesson.clubId});
  const stored=useCollection<Target>('seasonTargets',{clubId:lesson.clubId,eq:['lessonId',lesson.id]});
  const targets=stored.map(t=>{
    const linked=t.source==='tyf'?calendar.events.find(e=>e.id===t.eventId):t.source==='kulup'?clubRaces.find(e=>e.id===t.eventId):null;
    return {...t,title:linked?.title??t.title,start:linked?.startDate??t.start,end:linked?.endDate??t.end,missing:t.source!=='ozel'&&!linked};
  }).sort((a,b)=>a.start.localeCompare(b.start));
  return {calendar,clubRaces,targets};
}
/** Veli ders seçmez; birden çok çocuğu varsa yalnız çocuğunu seçer. */
function ParentSeason({kids,lessons}:{kids:Student[];lessons:Lesson[]}) {
  const [childId,setChildId]=useState('');
  const child=kids.find(s=>s.id===childId)??kids[0];
  const lesson=lessons.find(l=>l.id===child?.lessonId);
  return <div className="page"><header className="page-head"><h1>Sezon planı</h1></header>
    {kids.length>1&&<label>Sporcu<select value={child?.id} onChange={e=>setChildId(e.target.value)}>{kids.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>}
    {child&&lesson?<SeasonParent key={child.id} child={child} lesson={lesson}/>:<p className="muted">Sezon planı için kayıtlı bir ders gerekli.</p>}</div>;
}
export default function SeasonPlan() {
  const {user}=useSession();
  const [picked,setPicked]=useState(''),[childId,setChildId]=useState('');
  const clubId=user?.clubId??'';
  const staff=user?.role==='admin'||user?.role==='coach';
  const lessons=useCollection<Lesson>('lessons',clubId?{clubId}:{skip:true});
  const kids=useCollection<Student>('students',studentScope(user));
  const allowed=lessons.filter(l=>user?.role!=='coach'||l.coachIds.includes(user.id));
  const lesson=allowed.find(l=>l.id===picked)??allowed[0];
  const students=kids.filter(s=>s.lessonId===lesson?.id);
  const child=students.find(s=>s.id===childId)??students[0];
  if(user?.role==='parent')return <ParentSeason kids={kids} lessons={lessons}/>;
  return <div className="page"><header className="page-head"><h1>Sezon planı</h1></header>
    {staff&&kids.length>0&&<SeasonDocuments students={kids}/>}
    {lesson ? <><div className="form-grid"><label>Ders<select value={lesson.id} onChange={e=>setPicked(e.target.value)}>{allowed.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
      {child&&<label>Sporcu<select value={child.id} onChange={e=>setChildId(e.target.value)}>{students.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>}</div>
      <SeasonLesson key={lesson.id} lesson={lesson} staff={staff} child={child} students={students}/></>:<p className="muted">Sezon planı için kayıtlı bir ders gerekli.</p>}</div>;
}

function SeasonLesson({lesson,staff,child,students}:{lesson:Lesson;staff:boolean;child?:Student;students:Student[]}) {
  const {calendar,clubRaces,targets}=useTargets(lesson);
  const {user}=useSession();
  const entries=useCollection<RaceEntry>('raceEntries',athleteRecordScope(user));
  const [date,setDate]=useState(toIso(new Date())),[chosen,setChosen]=useState('');
  const [source,setSource]=useState('tyf'),[ref,setRef]=useState(''),[title,setTitle]=useState('');
  const [start,setStart]=useState(date),[end,setEnd]=useState(date),[time,setTime]=useState('09:00'),[priority,setPriority]=useState<Priority>('A');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [finish,setFinish]=useState('17:00'),[link,setLink]=useState('');
  const [nutritionSaves,setNutritionSaves]=useState(0);
  const [now,setNow]=useState(new Date()),[previewHour,setPreviewHour]=useState('');
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60000);return ()=>clearInterval(timer);},[]);
  const localHour=now.toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'});
  const programs=[...new Map(entries.map(e=>[e.raceDayId,e])).values()];
  const races=source==='tyf'?calendar.events:clubRaces;
  const available=races.filter(r=>r.endDate>=date);
  const event=available.find(r=>r.id===ref)??available[0];
  const target=targets.find(t=>t.id===chosen)??targets.find(t=>dayDiff(date,t.end)<=2)??targets.at(-1);
  const hour=previewHour||planHour(date,now.toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'}),localHour,lesson.startTime,target);
  const phase=target?sessionPhase(target,date,hour):null;
  const sessionEvents=target&&child?raceEvents(target,entries,child.id,date):[];
  const load=useCollection<Load>('seasonLoads',{id:lesson.id+'_'+date}).find(l=>l.id===lesson.id+'_'+date);
  async function save(e:FormEvent) {
    e.preventDefault();if(busy || (source!=='ozel'&&!event))return;
    setBusy(true);setMessage('');
    try {
      const linked=source==='ozel'?null:event;
      const id=linked?lesson.id+'_'+source+'_'+linked.id:newId();
      await db.put('seasonTargets',id,{clubId:lesson.clubId,lessonId:lesson.id,title:linked?.title??title.trim(),start:linked?.startDate??start,end:linked?.endDate??end,source,eventId:linked?.id??'',priority,time,finish,raceDayId:link});
      setChosen(id);setMessage('Sezon hedefi kaydedildi.');
    } catch {setMessage('Hedef kaydedilemedi. Ders yetkisini ve tarihleri kontrol edin.');} finally {setBusy(false);}
  }
  return <>
    {staff&&<details className="card" open={!targets.length||undefined}><summary>Yarış hedefi ekle</summary><form className="stack" onSubmit={save}>
      <div className="form-grid"><label>Kaynak<select value={source} onChange={e=>{setSource(e.target.value);setRef('');}}><option value="tyf">TYF resmi takvimi</option><option value="kulup">Kulüp takvimi</option><option value="ozel">Özel / hazırlık yarışı</option></select></label>
      <label>Önem<select value={priority} onChange={e=>setPriority(e.target.value as Priority)}><option value="A">A · Ana hedef</option><option value="B">B · Baraj / seçme</option><option value="C">C · Hazırlık / test</option></select></label></div>
      {source==='ozel'?<div className="form-grid"><label>Yarış adı<input required maxLength={200} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Başlangıç<input required type="date" value={start} onChange={e=>{setStart(e.target.value);if(end<e.target.value)setEnd(e.target.value);}}/></label><label>Bitiş<input required type="date" min={start} value={end} onChange={e=>setEnd(e.target.value)}/></label></div>:
        <label>Yarış<select required value={event?.id??''} onChange={e=>setRef(e.target.value)}>{!available.length&&<option value="">Uygun yarış yok</option>}{available.map(r=><option key={r.id} value={r.id}>{dateTr(r.startDate)} · {r.title}</option>)}</select></label>}
      <label>Seans başlangıcı<input required type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><label>Son gün yarış bitiş saati<input required type="time" value={finish} onChange={e=>setFinish(e.target.value)}/></label>
      <label>Bağlı start programı<select value={link} onChange={e=>setLink(e.target.value)}><option value="">Yarış adı ve tarihinden eşleştir</option>{programs.map(e=><option key={e.raceDayId} value={e.raceDayId}>{e.meetTitle} · {dateTr(e.startDate)} · {e.raceDayId}</option>)}</select></label><button className="primary" disabled={busy}>Hedefi kaydet</button></form></details>}
    {message&&<p role="status">{message}</p>}
    <section className="card stack"><h2>Yarışa hazırlık</h2><label>Plan günü<input type="date" value={date} onChange={e=>{if(e.target.value)setDate(e.target.value);}}/></label>
    <label>Plan saati (Türkiye)<input type="time" value={hour} onChange={e=>setPreviewHour(e.target.value)}/></label>
    {target&&phase?<><label>Sezon hedefi<select value={target.id} onChange={e=>setChosen(e.target.value)}>{targets.map(t=><option key={t.id} value={t.id}>{t.priority} · {dateTr(t.start)} · {t.title}</option>)}</select></label>
      <strong>{phaseNames[phase]} · {date<target.start?dayDiff(target.start,date)+' gün kaldı':date<=target.end?'Yarış sürüyor':dayDiff(date,target.end)+' gün önce bitti'}</strong>
      {target.missing&&<p role="status">Yarış kaynak takvimde bulunamadı. Son kaydedilen tarih gösteriliyor.</p>}
      <p>{phaseTip[phase]}</p>{!target.finish&&<p>Eski yarış kaydında bitiş saati yok. Tam 48 saatlik toparlanma için {staff?'bitiş saatini kaydedin.':'antrenörden bitiş saatini isteyin.'}</p>}
      {staff&&<form onSubmit={async e=>{e.preventDefault();const data=new FormData(e.currentTarget);try{await db.update('seasonTargets',target.id,{finish:String(data.get('finish')),raceDayId:String(data.get('raceDayId'))});setMessage('Yarış programı güncellendi.');}catch{setMessage('Güncelleme kaydedilemedi.');}}} key={target.id}><label>Bitiş saati<input type="time" name="finish" defaultValue={target.finish??''} required/></label><label>Start programı<select name="raceDayId" defaultValue={target.raceDayId??''}><option value="">Ad ve tarihle eşleştir</option>{programs.map(e=><option key={e.raceDayId} value={e.raceDayId}>{e.meetTitle} · {dateTr(e.startDate)} · {e.raceDayId}</option>)}</select></label><button>Yarış bilgilerini güncelle</button></form>}<small>Faz tarihleri planlama varsayımıdır. <RefLink url={phase==='taper'?SOURCES.taper:SOURCES.period}>Yüzücülerde yük ve periyotlama araştırması</RefLink></small>
      {staff&&<button type="button" onClick={async()=>{if(window.confirm('Bu sezon hedefi kaldırılsın mı?'))try{await db.remove('seasonTargets',target.id);}catch{setMessage('Hedef kaldırılamadı.');}}}>Hedefi kaldır</button>}</>:<p className="muted">Ders için yarış hedefi henüz seçilmedi.</p>}</section>
    {(phase==='race'||phase==='taper'||phase==='specific')&&<SeasonRaceGuide events={sessionEvents}/>}
    {staff&&<CyclePlanner lesson={lesson} targets={targets} date={date} child={child}/>}
    {user?.role==='coach'&&<CoachMenu lesson={lesson} date={date} students={students} entries={entries} targets={targets} saves={nutritionSaves}/>}
    {staff&&<SeasonTraining key={[lesson.id,date,target?.id,phase,child?.id].join('/')} lesson={lesson} date={date} phase={phase} load={load} events={sessionEvents} taperDay={target?14-dayDiff(target.start,date):0}/>}
    {child&&<><SeasonPerformance key={child.id} child={child} students={students} date={date}/>
    <StaffAthlete key={child.id+'_'+date} child={child} date={date} onSaved={()=>setNutritionSaves(n=>n+1)}/></>}
  </>;
}

/** Menüyü etkileyen kayıtlar değişince onay ekranı yeniden hazırlanır. */
export function CoachMenu({lesson,date,students,entries,targets,saves}:{saves:number;lesson:Lesson;date:string;students:Student[];entries:RaceEntry[];targets:Target[]}) {
  const workouts=useCollection<Workout>('workouts',{clubId:lesson.clubId,eq:['lessonId',lesson.id]});
  const loads=useCollection<Load>('seasonLoads',{clubId:lesson.clubId,eq:['lessonId',lesson.id]});
  const today=toIso(new Date());
  const refresh=JSON.stringify([saves,lesson.startTime,lesson.endTime,students.map(s=>s.id).sort(),
    workouts.filter(w=>(w.date??'')>=today).map(w=>[w.id,w.date,w.sets]).sort(),loads.filter(l=>l.date>=today).map(l=>[l.date,l.minutes,l.effort]).sort(),
    targets.map(t=>[t.id,t.start,t.end,t.time,t.finish,t.priority]),entries.filter(e=>e.endDate>=today).map(e=>[e.id,e.startDate,e.endDate,e.events]).sort()]);
  return <SeasonMenuReview lesson={lesson} date={date} students={students} refresh={refresh}/>;
}
