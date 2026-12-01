import { useState } from 'react';
import { useSession } from '../lib/session';
import { menuDays,prepareAfterSave,syncSeasonPlan,workerEnabled } from '../lib/worker';
import { db,useCollection,firebaseEnabled,type Row } from '../lib/store';
import type {Lesson,Workout,Student,SwimResult} from '../lib/types';
import { criticalPace,measuredTimes,priorVolume,seasonSessions,sessionNote,SYNC_DAYS,syncUntil,weeklyLoad,zonePaces,type RaceTarget } from '../lib/seasonCycle';
import { formatSwimTime, parseSwimTime,toIso } from '../lib/rules';
import { phaseNames,SOURCES } from '../lib/season';
import { dateTr,istanbulDate } from '../lib/format';
import { RefLink,type Load } from './SeasonPlan';
import { WorkoutNote } from './WorkoutNote';

const LATER='Ayar kaydedildi, dersler şu an eklenemedi. Sonraki takvim kontrolünde otomatik eklenecek.';
export function CyclePlanner({lesson,targets,date,child}:{lesson:Lesson;targets:RaceTarget[];date:string;child?:Student}) {
  const {user}=useSession();
  const config=useCollection<Row&{active:boolean;coachId:string;base:number;css:number;race:number}>('seasonPlans',{id:lesson.id})[0];
  const workouts=useCollection<Workout>('workouts',{clubId:lesson.clubId,eq:['lessonId',lesson.id]});
  const loads=useCollection<Load>('seasonLoads',{clubId:lesson.clubId,eq:['lessonId',lesson.id]});
  const trend=weeklyLoad(loads,date);
  const [base,setBase]=useState<number|null>(null),[two,setTwo]=useState(''),[four,setFour]=useState(''),[hundred,setHundred]=useState('');
  const [fifty,setFifty]=useState(''),[short,setShort]=useState('');
  const speed50=(parseSwimTime(fifty)??0)/1000,speed25=(parseSwimTime(short)??0)/1000;
  const [stroke,setStroke]=useState('Serbest'),[pool,setPool]=useState(25),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const results=useCollection<SwimResult>('results',child?{clubId:lesson.clubId,eq:['studentId',child.id]}:{skip:true});
  const raceStroke=({'Serbest':'serbest','Sırt':'sirt','Kurbağalama':'kurbaga','Kelebek':'kelebek'} as Record<string,string>)[stroke];
  const measured=child?measuredTimes(results,date,child.id,raceStroke,pool+'m'):null;
  const from=date<toIso(new Date())?toIso(new Date()):date;
  const reference=base??priorVolume(workouts,from);
  const css=criticalPace((parseSwimTime(two)??0)/1000,(parseSwimTime(four)??0)/1000);
  const race=(parseSwimTime(hundred)??0)/1000;
  const profileValid=css!==null&&race>=30&&race<=css&&reference>=pool*4&&reference<=10000&&(!fifty||(speed50>0&&speed50*2<=race))&&(!short||(speed25>0&&speed25*4<=(speed50?speed50*2:race)));
  const sessions=profileValid?seasonSessions(lesson,targets,from,reference,css,race,stroke,pool,speed50,speed25):[];
  const idFor=(d:string)=>'season_'+lesson.id+'_'+user?.id+'_'+d;
  const planned=sessions.filter(s=>s.fits&&!workouts.some(w=>w.date===s.date&&w.id!==idFor(s.date)));
  // Sunucu yalnız yakın dersleri yazar; demo kipinde zamanlanmış görev olmadığı için hepsi kaydedilir.
  const first=firebaseEnabled?planned.filter(s=>s.date<=syncUntil(from)):planned;
  async function save(){
    if(busy||user?.role!=='coach'||!planned.length)return;
    setBusy(true);setMessage('');
    try {
      if(firebaseEnabled){
        if(!workerEnabled)throw Error('Sezon servisi yapılandırılmadı.');
        await db.put('seasonPlans',lesson.id,{clubId:lesson.clubId,coachId:user.id,lessonId:lesson.id,active:true,from,base:reference,css,race,sprint50:speed50,sprint25:speed25,pool,stroke});
        // Ayar kaydedildi; eşitleme şimdi yapılamazsa zamanlanmış görev tamamlar.
        const result=await syncSeasonPlan(lesson.id).catch(()=>null);
        if(!result){setMessage(LATER);return;}
        const ready='Program etkinleştirildi. Önümüzdeki '+SYNC_DAYS+' gün için '+result.count+' ders hazır, sonraki dersler sırası gelince eklenir. ';
        setMessage(ready);
        const today=istanbulDate();
        setMessage(ready+await prepareAfterSave(lesson.id,menuDays(today,today)));return;
      }
      for(let i=0;i<planned.length;i+=20)await db.batch(planned.slice(i,i+20).flatMap(s=>[{name:'workouts',id:idFor(s.date),data:{
        clubId:lesson.clubId,coachId:user.id,lessonId:lesson.id,date:s.date,sets:s.sets,title:phaseNames[s.phase]+' · '+s.target.title,
        description:sessionNote(s)
      }},...(!loads.some(l=>l.date===s.date&&l.source!=='sezon')?[{name:'seasonLoads',id:lesson.id+'_'+s.date,data:{clubId:lesson.clubId,lessonId:lesson.id,date:s.date,source:'sezon',effort:s.effort,minutes:s.minutes}}]:[])]));
      setMessage(planned.length+' dersin antrenmanı kaydedildi.');
    }catch{setMessage('Kayıt tamamlanamadı. Tekrar kaydettiğinizde aynı dersler güncellenir.');}finally{setBusy(false);}
  }
  return <section className="card stack"><h2>Sezon antrenmanları</h2>
    <p>Son 7 günün kayıtlı ders yükü {trend.recent} birim. {trend.baseline===null?'Karşılaştırma için önceki üç haftanın her birinde yük kaydı gerekli.':'Önceki üç haftanın ortalaması '+Math.round(trend.baseline)+' birim.'}</p>
    {trend.baseline!==null&&trend.recent>trend.baseline&&<p role="status">Bu haftanın planlanan yükü grubun son üç haftalık ortalamasını aşıyor. Katılımı, ağrı bildirimlerini ve toparlanmayı kontrol edin. <RefLink url={SOURCES.load}>Yük izlemi çalışması</RefLink></p>}
    {config&&<p>Takvim eşitlemesi {config.active?'açık':'kapalı'} · Referans {config.base} m/seans · Kritik hız {formatSwimTime(config.css*1000)} / 100 m. {user?.id===config.coachId&&<button disabled={busy} onClick={async()=>{setBusy(true);try{await db.update('seasonPlans',lesson.id,{active:!config.active});const synced=config.active||await syncSeasonPlan(lesson.id).then(()=>true,()=>false);setMessage(config.active?'Otomatik güncelleme durduruldu.':synced?'Takvim eşitlendi.':LATER);}catch{setMessage('Eşitleme ayarı kaydedilemedi.');}finally{setBusy(false);}}}>{config.active?'Eşitlemeyi durdur':'Eşitlemeyi sürdür'}</button>}</p>}
    <details><summary>Ölçümlerden sezon programı oluştur</summary><p>Aynı stil ve havuzdaki karşılaştırılabilir 200 m, 400 m ve 100 m ölçümlerini girin. Grup antrenmanında uygulanacak referansı antrenör seçer.</p>
    <div className="form-grid"><label>Stil<select value={stroke} onChange={e=>setStroke(e.target.value)}>{['Serbest','Sırt','Kurbağalama','Kelebek'].map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Havuz (m)<select value={pool} onChange={e=>setPool(+e.target.value)}><option>25</option><option>50</option></select></label>
    {child&&<button type="button" disabled={!measured} onClick={()=>{if(!measured)return;setTwo(formatSwimTime(measured.two));setFour(formatSwimTime(measured.four));setHundred(formatSwimTime(measured.hundred));setFifty(measured.fifty?formatSwimTime(measured.fifty):'');setShort(measured.short?formatSwimTime(measured.short):'');}}>{child.firstName} için kayıtlı ölçümleri kullan</button>}
    {child&&!measured&&<small>Son sekiz haftada aynı stil ve havuzda 100 m yarış derecesi ve iki hafta içinde kaydedilmiş karşılaştırılabilir 200/400 m çifti gerekli.</small>}
    <label>200 m ölçümü<input placeholder="2:40.00" value={two} onChange={e=>setTwo(e.target.value)}/></label><label>400 m ölçümü<input placeholder="5:40.00" value={four} onChange={e=>setFour(e.target.value)}/></label>
    <label>100 m yarış derecesi<input placeholder="1:12.00" value={hundred} onChange={e=>setHundred(e.target.value)}/></label>
    <label>50 m hız ölçümü (isteğe bağlı)<input value={fifty} placeholder="32.00" onChange={e=>setFifty(e.target.value)}/></label>
    <label>25 m hız ölçümü (isteğe bağlı)<input value={short} placeholder="15.00" onChange={e=>setShort(e.target.value)}/></label>
    <label>Alışılmış seans hacmi (m)<input type="number" min={pool*4} max={10000} step={pool} value={reference||''} onChange={e=>setBase(+e.target.value)}/></label></div>
    {css!==null&&<p>Kritik hız temposu {formatSwimTime(css*1000)} / 100 m. <RefLink url="https://ojs.ub.uni-konstanz.de/cpa/article/download/2156/2012">200 ve 400 m ile kritik hız ölçümü</RefLink></p>}
    {profileValid&&<p>Referans süreler (100 m eşdeğeri) · {Object.entries(zonePaces(css!,race,speed50,speed25)).map(([z,v])=>z+' '+(v?formatSwimTime(v*1000):'ölçüm bekliyor')).join(' · ')}. EN1 ve EN2 için kritik hızın %85 ve %95’i başlangıç varsayımıdır. Kan laktatı ölçülmemiştir.</p>}
    {profileValid&&<p>Hazırlıkta aerobik ve teknik setlerle kuvvet dayanıklılığı, yarışa özgü dönemde sırayla USRPT, kritik hız, laktat toleransı, çıkış-dönüş ve yüksek hız setleri, toparlanmada rahat esneklik, A hedefinin son 14 gününde %40–60 hacim azaltma uygulanır. Hacimler tam havuz boyuna yuvarlanır. <RefLink url="https://pmc.ncbi.nlm.nih.gov/articles/PMC10537129/">Genç yüzücülerde yarış temposu araştırması</RefLink></p>}
    {sessions.length>0&&<><ul>{sessions.map(s=><li key={s.date}>{dateTr(s.date)} · {s.target.title} · {phaseNames[s.phase]} · {s.meters} m{s.land&&(s.land==='kuvvet'?' · 10 dk kuvvet':' · 10 dk esneklik')} {s.fits?(planned.includes(s)?'':' · Mevcut antrenman'):' · Ders süresini aşıyor; hacmi azaltın'}{planned.includes(s)&&<WorkoutNote text={sessionNote(s)}/>}</li>)}</ul>
    {user?.role==='coach'&&<p>Önce {SYNC_DAYS} günlük dersler eklenir. Sonraki dersler TYF takvim kontrollerinde sırası gelince eklenir, yarış tarihi değişirse yeniden hesaplanır. Elle girilmiş antrenman günleri atlanır.</p>}{user?.role==='coach'&&<button type="button" disabled={!planned.length||busy} onClick={save}>Sezon programını onayla ve ilk {first.length} dersi ekle</button>}</>}
    {!sessions.length&&<p>Program için geçerli üç ölçüm, olağan hacim ve hedef döneminde en az bir gelecek ders gerekli.</p>}{message&&<p role="status">{message}</p>}</details></section>;
}
