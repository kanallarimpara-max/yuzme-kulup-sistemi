import {useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {useSession} from '../lib/session';
import {db,newId,useCollection,type Row} from '../lib/store';
import {studentScope,athleteRecordScope} from '../lib/access';
import {useRaceCalendar} from '../lib/useRaceCalendar';
import {formatSwimTime,parseSwimTime,toIso,EVENTS,type Stroke} from '../lib/rules';
import {dateTr,STROKE_LABEL} from '../lib/format';
import {dayDiff,phaseAt,phaseNames,type Priority} from '../lib/season';
import {isRaceResult,type Student,type SwimResult,type User} from '../lib/types';
import {SeasonRaceGuide} from './SeasonRaceGuide';
import {eventLabel,eventKey,goalIdOf} from './SeasonAthlete';

export function SoloRoster(){
  const {user}=useSession();
  const students=useCollection<Student>('students',studentScope(user));
  const [msg,setMsg]=useState('');
  if(!user?.accountPlan)return null;
  const athlete=user.accountPlan==='athlete',own=athlete?students.find(s=>s.id===user.id):undefined;
  const save=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();const form=e.currentTarget,d=new FormData(form),id=athlete?user.id:newId();
    try{await db.put('students',id,{clubId:user.clubId,lessonId:athlete?'':user.clubId,coachId:athlete?'':user.id,parentId:athlete?user.id:'',
      firstName:String(d.get('first')).trim(),lastName:String(d.get('last')).trim(),birthYear:Number(d.get('year')),gender:d.get('gender'),federationClub:String(d.get('club')).trim()});setMsg('Sporcu bilgileri kaydedildi.');if(!athlete)form.reset();}catch{setMsg('Sporcu kaydedilemedi.');}
  };
  return <><details className="card" open={!students.length||undefined}><summary>{athlete?'Sporcu bilgilerim':'Öğrenciyi elle ekle'}</summary>
    {!athlete&&<p>Bireysel antrenör paketinde öğrencilerinizi elle ekleyin. Kulüp paketinde kayıtlar öğrenci listenize otomatik aktarılır.</p>}
    <form className="stack" key={own?.id??'new'} onSubmit={save}><label>Ad<input name="first" required maxLength={70} defaultValue={own?.firstName}/></label><label>Soyad<input name="last" required maxLength={70} defaultValue={own?.lastName}/></label>
    <label>Doğum yılı<input type="number" required min="1900" max={new Date().getFullYear()} name="year" defaultValue={own?.birthYear}/></label><label>Yarış kategorisi<select name="gender" defaultValue={own?.gender}><option value="K">Kadın</option><option value="E">Erkek</option></select></label>
    <label>TYF sonuçlarında yazan kulüp adı<input required name="club" maxLength={150} defaultValue={own?.federationClub}/></label><button>Sporcuyu kaydet</button></form></details>{msg&&<p role="status">{msg}</p>}</>;
}

export function SoloCoachStudents(){
  const {user}=useSession(),students=useCollection<Student>('students',studentScope(user));
  const [pick,setPick]=useState(''),[msg,setMsg]=useState('');
  const child=students.find(s=>s.id===pick)??students[0];
  const notes=useCollection<Row&{studentId:string;text:string;date:string}>('soloNotes',user?{eq:['owner',user.id]}:{skip:true});
  return <div className="page"><h1>Öğrencilerim</h1><SoloRoster/>{child&&<section className="card stack"><label>Öğrenci<select value={child.id} onChange={e=>setPick(e.target.value)}>{students.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>
  <form onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;try{await db.add('soloNotes',{owner:user!.id,studentId:child.id,text:String(new FormData(form).get('text')).trim(),date:toIso(new Date())});form.reset();setMsg('Özel yorum kaydedildi.');}catch{setMsg('Yorum kaydedilemedi.');}}}><label>Yalnız sizin görebileceğiniz yorum<textarea name="text" required maxLength={2000}/></label><button>Yorumu kaydet</button></form>
  {notes.filter(n=>n.studentId===child.id).map(n=><p key={n.id}>{dateTr(n.date)} · {n.text}</p>)}<p role="status">{msg}</p><Link to="/derece">Antrenman derecesi gir</Link></section>}</div>;
}

type Target=Row&{eventId:string;title:string;start:string;end:string;race:string;priority:Priority};
export function AthleteSeason({user}:{user:User}){
  const calendar=useRaceCalendar(),path='soloPreferences/'+user.id+'/items';
  const saved=useCollection<Target>(path,{id:'target'})[0];
  const [msg,setMsg]=useState(''),[pick,setPick]=useState(''),[stroke,setStroke]=useState<Stroke>('serbest'),[distance,setDistance]=useState(50);
  const today=toIso(new Date()),live=saved&&calendar.events.find(e=>e.id===saved.eventId);
  const start=live?.startDate??saved?.start,end=live?.endDate??saved?.end;
  return <section className="card stack"><h2>Yarış hedefim</h2>{saved&&start&&end&&<p>{live?.title??saved.title} · {dateTr(start)} · {phaseNames[phaseAt(start,end,today,saved.priority)]}{start>today?' · '+dayDiff(start,today)+' gün kaldı':''}</p>}
    <form onSubmit={async e=>{e.preventDefault();const d=new FormData(e.currentTarget),race=calendar.events.find(x=>x.id===pick);
    try{await db.put(path,'target',{eventId:pick,title:race?.title??String(d.get('title')).trim(),start:race?.startDate??d.get('date'),end:race?.endDate??d.get('date'),race:distance+' m '+STROKE_LABEL[stroke],priority:d.get('importance')});setMsg('Yarış hedefi kaydedildi.');}catch{setMsg('Hedef kaydedilemedi.');}}}>
    <label>TYF yarışı<select value={pick} onChange={e=>setPick(e.target.value)}><option value="">Kendi yarışımı gireceğim</option>{calendar.events.filter(r=>r.endDate>=today).map(r=><option key={r.id} value={r.id}>{dateTr(r.startDate)} · {r.title}</option>)}</select></label>
    {!pick&&<><label>Yarış adı<input required maxLength={200} name="title"/></label><label>Yarış tarihi<input type="date" required name="date"/></label></>}
    <label>Stil<select value={stroke} onChange={e=>{const s=e.target.value as Stroke;setStroke(s);setDistance(EVENTS[s][0]);}}>{Object.entries(STROKE_LABEL).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>Mesafe<select value={distance} onChange={e=>setDistance(+e.target.value)}>{EVENTS[stroke].map(m=><option key={m} value={m}>{m} m</option>)}</select></label><label>Önem<select name="importance"><option>A</option><option>B</option><option>C</option></select></label><button>Hedefi kaydet</button></form>
    <p role="status">{msg}</p>{saved&&<SeasonRaceGuide events={[saved.race]}/>}</section>;
}

function SoloProgress({user,student}:{user:User;student:Student}){
  const results=useCollection<SwimResult>('results',athleteRecordScope(user)).filter(r=>r.studentId===student.id&&r.timeMs>0&&r.date<=toIso(new Date()));
  const [pick,setPick]=useState(''),[msg,setMsg]=useState(''),[stroke,setStroke]=useState<Stroke>('serbest');
  const events=new Map(results.map(r=>[eventKey(r),r])),entry=events.get(pick)??[...events.values()][0];
  const same=results.filter(r=>entry&&eventKey(r)===eventKey(entry)).sort((a,b)=>a.timeMs-b.timeMs);
  const race=same.find(isRaceResult),training=same.find(r=>!isRaceResult(r));
  const path='soloPreferences/'+user.id+'/items',goalKey=entry?'goal_'+goalIdOf(entry):'';
  const goal=useCollection<Row&{time:string}>(path,goalKey?{id:goalKey}:{skip:true}).find(g=>g.id===goalKey);
  return <section className="card stack"><h2>Aylık gelişim ve kişisel hedef</h2><p>{toIso(new Date()).slice(0,7)} · Bu ay {results.filter(r=>r.date.startsWith(toIso(new Date()).slice(0,7))).length} derece kaydı</p>
    <details><summary>Derece kaydet</summary><form onSubmit={async e=>{e.preventDefault();const d=new FormData(e.currentTarget),t=parseSwimTime(String(d.get('time')));if(!t){setMsg('Geçerli bir derece girin.');return;}try{await db.add('results',{studentId:student.id,parentId:user.id,clubId:user.clubId,source:'manuel',kind:d.get('kind'),stroke,distance:+String(d.get('distance')),date:d.get('date'),timeMs:t,pool:d.get('pool')});setMsg('Kişisel derece kaydedildi.');}catch{setMsg('Kaydedilemedi.');}}}>
    <label>Tür<select name="kind"><option value="antrenman">Antrenman</option><option value="yaris">Kişisel yarış kaydı</option></select></label><label>Stil<select value={stroke} onChange={e=>setStroke(e.target.value as Stroke)}>{Object.entries(STROKE_LABEL).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>Mesafe<select name="distance">{EVENTS[stroke].map(n=><option key={n} value={n}>{n} m</option>)}</select></label><label>Havuz<select name="pool"><option>25m</option><option>50m</option></select></label><label>Tarih<input type="date" name="date" defaultValue={toIso(new Date())} max={toIso(new Date())} required/></label><label>Süre<input name="time" required placeholder="42.76"/></label><button>Dereceyi kaydet</button></form></details>
    {entry&&<><label>Derece karşılaştırması<select value={eventKey(entry)} onChange={e=>setPick(e.target.value)}>{[...events].map(([k,v])=><option key={k} value={k}>{eventLabel(v)}</option>)}</select></label>
    {race&&<p>Yarış en iyisi {formatSwimTime(race.timeMs)} · {dateTr(race.date)}</p>}{training&&<p>Antrenman en iyisi {formatSwimTime(training.timeMs)}{race&&' · Yarışta süre farkı %'+((race.timeMs/training.timeMs-1)*100).toFixed(1)}</p>}
    <form key={goalKey+goal?.time} onSubmit={async e=>{e.preventDefault();const t=parseSwimTime(String(new FormData(e.currentTarget).get('goal')));if(!t){setMsg('Geçerli hedef süre girin.');return;}try{await db.put(path,goalKey,{time:formatSwimTime(t)});setMsg('Hedef süre kaydedildi.');}catch{setMsg('Hedef kaydedilemedi.');}}}><label>Kişisel derece hedefi<input name="goal" defaultValue={goal?.time} required/></label><button>Hedefi kaydet</button></form></>}
    <p role="status">{msg}</p></section>;
}
const kit=['Mayo ve yedek mayo','Bone ve gözlük','Havlu ve terlik','Matara','Lisans ve yarış bilgileri'];
export function SoloDashboard(){
  const {user}=useSession(),students=useCollection<Student>('students',studentScope(user));
  if(!user)return null;
  if(user.accountPlan==='trainer')return <div className="page"><h1>Antrenör paneli</h1><section className="card stack"><p>{students.length} kayıtlı öğrenci</p><Link to="/ogrencilerim">Öğrenci ekle veya özel yorum yaz</Link><Link to="/derece">Derece kaydet</Link><Link to="/yaris-gunu">Yarış programını eşleştir</Link><Link to="/antrenman">Antrenman hazırla</Link><Link to="/kronometre/kontrol">Kronometreyi aç</Link></section></div>;
  const child=students.find(s=>s.id===user.id);
  return <div className="page"><h1>Sporcu paneli</h1><SoloRoster/><AthleteSeason user={user}/>{child&&<SoloProgress user={user} student={child}/>}
    <Bag user={user}/><details className="card"><summary>Kilitli özellikler</summary><p>🔒 Öğün ve yarış günü rehberi</p><p>🔒 Günün menüsü</p><p>🔒 Gerçekleşen yük ve toparlanma</p></details></div>;
}
function Bag({user}:{user:User}){
 const path='soloPreferences/'+user.id+'/items',doc=useCollection<Row&{checked:string[]}>(path,{id:'bag'})[0];
 const [msg,setMsg]=useState('');
 return <details className="card"><summary>Yarış çantam</summary><p>Çantanı akşamdan hazırla. Kuru kıyafetleri ayrı bir poşete koy, gözlüğün ayarını ve lisansını kontrol et.</p>{kit.map(k=><label key={k}><input type="checkbox" checked={doc?.checked.includes(k)??false} onChange={async e=>{try{const prev=doc?.checked??[];await db.put(path,'bag',{checked:e.target.checked?[...prev,k]:prev.filter(v=>v!==k)});}catch{setMsg('Çanta kaydedilemedi.');}}}/>{k}</label>)}{msg&&<p>{msg}</p>}</details>;
}
