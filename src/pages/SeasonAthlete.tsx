import { useState, type FormEvent } from 'react';
import { athleteRecordScope, enrollmentScope } from '../lib/access';
import { dateTr, money, STROKE_LABEL } from '../lib/format';
import { formatSwimTime, parseSwimTime, paymentSummary } from '../lib/rules';
import { dayDiff, mealClock, SOURCES, type Phase } from '../lib/season';
import { bestRelay } from '../lib/seasonRelay';
import { useSession } from '../lib/session';
import { db, useCollection, type Row } from '../lib/store';
import { isRaceResult, type Enrollment, type Lesson, type Student, type SwimResult } from '../lib/types';
import { useAttendance } from '../lib/useAttendance';
import { SeasonMakeup } from './SeasonMakeup';
import { AthleteLoad,MealPlan } from './SeasonDaily';
import { RefLink, type Load } from './SeasonPlan';

const bag = ['Mayo', 'Bone', 'Gözlük', 'Havlu', 'Terlik', 'Matara', 'Atıştırmalık', 'Lisans'];
type Family = Row & {kit?: string[]; school?: string; makeup?: string; license?: string; paper?: string; goal?: string; goalEvent?: string};
const familyUpdate = (id: string, data: Record<string, unknown>) => db.batch([{name:'seasonFamily',id,data}]);

const meals = {
  base: 'Antrenman gününde alışılmış kahvaltı, öğle ve akşam öğünlerini okul saatlerine yerleştirin. Tahıl, sebze veya meyve ve bir protein kaynağı seçin.',
  specific: 'Yarışta kullanmayı düşündüğünüz öğünü antrenman gününde deneyin. Uzun seans sonrası eve dönüş için bir ara öğün hazırlayın.',
  taper: 'Alışılmış öğün düzenini sürdürün. Sporcunun açlığına, rahatlığına ve o günkü programa göre porsiyonu birlikte seçin.',
  race: 'Yarış öncesi tanıdık, kolay sindirilen bir öğün seçin. Seanslar arasında süre kısaysa sporcunun daha önce rahat tükettiği küçük bir atıştırmalık ve su bulundurun.',
  recovery: 'İlk iki gün normal öğünlere ve sıvı alımına dönün. Seans sonrası örneğin yoğurt ve meyve, ana öğünde pilav, sebze ve baklagil seçilebilir.',
  past: 'Bir sonraki yarışa kadar ailenin olağan öğün düzenini sürdürün.'
};
const mindset: Record<Phase, string[]> = {
  base: ['Her antrenmanda tek bir teknik hedef seç.', 'Antrenmandan sonra iyi yaptığın bir şeyi yaz.'],
  specific: ['Yarıştaki ilk dönüşünü gözünde canlandır.', 'Kısa bir odak sözü seç ve antrenmanda dene.'],
  taper: ['Uyku ve okul düzenini koru.', 'Yeni bir şey denemek yerine bildiğin rutine güven.'],
  race: ['Derece yerine kontrol edebildiğin bir harekete odaklan.', 'Çağrıdan önce rahat nefes al, odak sözünü söyle. Nefesini tutma.', 'Hata yaparsan bir sonraki dönüşe odaklan.'],
  recovery: ['Yarışta iyi giden iki şeyi yaz.', 'Geliştirmek istediğin tek konuyu antrenörünle konuş.'],
  past: ['Yeni hedefi sporcu ve antrenör birlikte seçsin.'],
};
export function FamilySeason({child,lesson,date,phase,time,load,raceStart,raceTime,raceDay,actualRace}:{raceDay:boolean;child:Student;lesson:Lesson;date:string;phase:Phase|null;time:string;load?:Load;raceStart?:string;raceTime?:string;actualRace:boolean}) {
  const {user}=useSession();
  const record=useCollection<Family>('seasonFamily',{id:child.id})[0];
  const plans=useCollection<Enrollment>('enrollments',enrollmentScope(user)).filter(e=>e.studentId===child.id);
  const [change,setChange]=useState<Partial<Family>>({});
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const prefs={...record,...change};
  const kit=prefs.kit??[];
  const scheduled=date>=lesson.startDate && date<=lesson.endDate && lesson.weekdays.includes(new Date(date+'T12:00:00').getDay());
  async function save(e: FormEvent) {
    e.preventDefault();setBusy(true);
    try {await familyUpdate(child.id,change);setChange({});setMessage('Aile planı kaydedildi.');}
    catch {setMessage('Aile planı kaydedilemedi.');} finally {setBusy(false);}
  }
  return <>
    <section className="card stack"><h2>Öğün ve yarış günü rehberi</h2>
      <p>{meals[phase??'base']}</p>
      {load&&<p>Bugünkü plan {load.minutes} dakika, zorluk {load.effort}/10. {load.minutes>=60||load.effort>=7?'Uzun veya zor seans için çantaya su ve dönüşte tüketilebilecek bir ara öğün koyun.':'Kısa seans için matara ve olağan öğün saatlerini planlayın.'}</p>}
      {actualRace&&<p>{time} seansı için ana öğün aralığı {mealClock(time,4)}–{mealClock(time,3)}. {Number(time.slice(0,2))<4?'Aralığın bir bölümü önceki güne denk gelir. ':''}Erken yarışlarda uykuyu ve mide rahatlığını gözeterek alışılmış düzeni kullanın.</p>}
      <small>Çocuk ve ergenlerde bireysel gereksinimleri çocuk hekimi veya spor diyetisyeniyle değerlendirin. <RefLink url={SOURCES.food}>Amerikan Pediatri Akademisi aile rehberi</RefLink></small>
      <h3>Yarış psikolojisi ipuçları</h3><ul>{mindset[phase??'base'].map(tip=><li key={tip}>{tip}</li>)}</ul><p>Sporcu kendi kontrolündeki bir hareketi seçebilir. Örneğin “dönüşte duvardan güçlü it” sözünü önce antrenmanda deneyip yarışta kullanabilir.</p>
      <small><RefLink url="https://pubmed.ncbi.nlm.nih.gov/31185808/">Genç yüzücülerde iç konuşma ve hedef belirleme çalışması</RefLink>. Diğer ipuçları genel öneridir. Kaygı günlük yaşamı etkiliyorsa çocuk psikoloğuna danışın.</small>
    </section>
    <MealPlan restDay={!scheduled&&!load&&!raceDay} child={child} date={date} time={time} phase={phase} actualRace={actualRace} raceStart={raceStart} raceTime={raceTime} load={load}/>
    <SeasonMakeup child={child} lesson={lesson} legacy={record?.makeup}/>
    <AthleteLoad child={child} date={date}/>
    <details className="card"><summary>Çanta, okul, telafi ve evrak</summary><form onSubmit={save} className="stack">
      <fieldset><legend>Yarış çantası</legend>{bag.map(item=><label key={item}><input type="checkbox" checked={kit.includes(item)} onChange={e=>setChange({...change,kit:e.target.checked?[...kit,item]:kit.filter(x=>x!==item)})}/>{item}</label>)}</fieldset>
      <label>Okul çıkışı<input type="time" value={prefs.school??''} onChange={e=>setChange({...change,school:e.target.value})}/></label>
      <p>{scheduled?'Ders '+lesson.startTime+'–'+lesson.endTime+(prefs.school&&prefs.school>=lesson.startTime?' · Okul çıkışıyla çakışıyor.':''):'Seçilen gün olağan ders programı dışında.'}</p>

      {(['license','paper'] as const).map(k=><label key={k}>{k==='license'?'Lisans bitişi':'Evrak yenileme günü'}<input type="date" value={prefs[k]??''} onChange={e=>setChange({...change,[k]:e.target.value})}/>{prefs[k]&&(prefs[k]!<date?<strong>Süre doldu</strong>:dayDiff(prefs[k]!,date)<=30&&<strong>{prefs[k]===date?'Son gün bugün':dayDiff(prefs[k]!,date)+' gün kaldı, yenilemeyi planlayın'}</strong>)}</label>)}
      <button disabled={busy||!Object.keys(change).length}>Aile planını kaydet</button>{message&&<p role="status">{message}</p>}
      </form>{user?.role!=='coach'&&<><h3>Aidat</h3>{plans.length?plans.map(p=>{
        const sum=paymentSummary(p.installments,date);
        return <p key={p.id}>Kalan {money(sum.remainingKurus)}{sum.next?' · Sonraki taksit '+dateTr(sum.next.dueDate):''}</p>;
      }):<p>Kayıtlı ödeme planı yok.</p>}</>}</details>
  </>;
}

const eventKey=(r:SwimResult)=>[r.stroke,r.distance,r.pool??''].join('/');
const eventLabel=(r:SwimResult)=>r.distance+' m '+STROKE_LABEL[r.stroke]+' · '+(r.pool??'Havuz belirtilmemiş');
export function SeasonPerformance({child,students,staff,date}:{child:Student;students:Student[];staff:boolean;date:string}) {
  const {user}=useSession();
  const all=useCollection<SwimResult>('results',athleteRecordScope(user)).filter(r=>r.date<=date&&r.timeMs>0);
  const family=useCollection<Family>('seasonFamily',{id:child.id})[0];
  const stamps=useAttendance(user).filter(a=>a.lessonId===child.lessonId&&a.date<=date&&a.marks[child.id]).sort((a,b)=>b.date.localeCompare(a.date));
  const firstMiss=stamps.findIndex(a=>a.marks[child.id]!=='geldi'), streak=firstMiss<0?stamps.length:firstMiss;
  const month=date.slice(0,7);
  const attended=stamps.filter(a=>a.date.startsWith(month)&&a.marks[child.id]==='geldi').length;
  const own=all.filter(r=>r.studentId===child.id);
  const races=own.filter(isRaceResult).sort((a,b)=>a.timeMs-b.timeMs);
  const events=new Map(races.map(r=>[eventKey(r),r]));
  const [selected,setSelected]=useState(''),[goal,setGoal]=useState<string|null>(null),[msg,setMsg]=useState('');
  const key=events.has(selected)?selected:family?.goalEvent&&events.has(family.goalEvent)?family.goalEvent:[...events.keys()][0];
  const best=races.find(r=>eventKey(r)===key);
  const previous=races.find(r=>r.date<month&&eventKey(r)===key);
  const current=races.find(r=>r.date.startsWith(month)&&eventKey(r)===key);
  const training=own.filter(r=>!isRaceResult(r)&&eventKey(r)===key).sort((a,b)=>a.timeMs-b.timeMs)[0];
  const pb=Boolean(current&&previous&&current.timeMs<previous.timeMs);
  const goalPath='seasonFamily/'+child.id+'/goals';
  const goalId=best?[best.stroke,best.distance,best.pool??'eski'].join('_'):'';
  const savedGoal=useCollection<Row & {time:string}>(goalPath,goalId?{id:goalId}:{skip:true}).find(g=>g.id===goalId);
  const goalValue=goal??savedGoal?.time??(family&&family.goalEvent===key?family.goal??'':'');
  const summary=child.firstName+' bu ay '+attended+' derse katıldı. '+(current?'Seçili branşta ayın en iyi yarış derecesi '+formatSwimTime(current.timeMs)+'. ':'Seçili branşta bu ay yarış kaydı bulunmuyor. ')+(pb?'Önceki kişisel rekorunu geliştirdi.':'');
  const split=races.filter(r=>eventKey(r)===key&&r.lapsMs?.length).sort((a,b)=>b.date.localeCompare(a.date))[0];
  return <><section className="card stack"><h2>Aylık gelişim ve kişisel hedef</h2><p>{month} · {attended} katılım · Son {streak} kayıtlı derse art arda katılım</p>
    {streak>=3&&<strong>Rozet · Düzenli katılım</strong>}{pb&&<strong>Rozet · Yeni kişisel rekor</strong>}
    {best?<><label>Derece karşılaştırması<select value={key} onChange={e=>{setSelected(e.target.value);setGoal(null);setMsg('');}}>{[...events].map(([k,r])=><option key={k} value={k}>{eventLabel(r)}</option>)}</select></label>
      <p>Yarış en iyisi {formatSwimTime(best.timeMs)} · {dateTr(best.date)}{current&&' · Ayın en iyisi '+formatSwimTime(current.timeMs)}{previous&&current&&' · Önceki rekora göre '+((current.timeMs-previous.timeMs)/1000).toFixed(2)+' sn'}</p>
      {training&&best.pool&&<p>Antrenman en iyisi {formatSwimTime(training.timeMs)}. Yarışta süre farkı %{((best.timeMs-training.timeMs)/training.timeMs*100).toFixed(1)} (eksi değer daha hızlı).</p>}
      {split&&<p>Son ara dereceler · {dateTr(split.date)} · {split.lapsMs!.map((ms,i)=>(i+1)*(split.lapEvery??split.distance/split.lapsMs!.length)+' m '+formatSwimTime(ms-(split.lapsMs![i-1]??0))).join(' · ')}</p>}
      <form onSubmit={async e=>{e.preventDefault();const t=parseSwimTime(goalValue);if(!t||t<=0){setMsg('Geçerli bir hedef süresi girin.');return;}try{await db.put(goalPath,goalId,{time:formatSwimTime(t)});setGoal(null);setMsg('Hedef kaydedildi.');}catch{setMsg('Hedef kaydedilemedi.');}}}>
        <label>Kişisel derece hedefi<input required maxLength={12} placeholder="1:02.34" value={goalValue} onChange={e=>setGoal(e.target.value)}/></label><button>Hedef süreyi kaydet</button></form>{msg&&<p role="status">{msg}</p>}</>:<p>Kişisel rekor için bir yarış derecesi gerekli.</p>}
    {staff&&<details><summary>Veli değerlendirme taslağı</summary><p>{summary}</p></details>}
  </section>{staff&&<Relay students={students.filter(s=>s.gender===child.gender)} results={all}/>}</>;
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
