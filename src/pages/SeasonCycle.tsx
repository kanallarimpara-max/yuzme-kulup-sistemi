import { useState } from 'react';
import { useSession } from '../lib/session';
import { db,useCollection } from '../lib/store';
import type {Lesson,Workout} from '../lib/types';
import { criticalPace,priorVolume,seasonSessions,weeklyLoad,type RaceTarget } from '../lib/seasonCycle';
import { formatSwimTime, parseSwimTime,toIso } from '../lib/rules';
import { phaseNames,SOURCES } from '../lib/season';
import { dateTr } from '../lib/format';
import { RefLink,type Load } from './SeasonPlan';

export function CyclePlanner({lesson,targets,date}:{lesson:Lesson;targets:RaceTarget[];date:string}) {
  const {user}=useSession();
  const workouts=useCollection<Workout>('workouts',{clubId:lesson.clubId,eq:['lessonId',lesson.id]});
  const loads=useCollection<Load>('seasonLoads',{clubId:lesson.clubId,eq:['lessonId',lesson.id]});
  const trend=weeklyLoad(loads,date);
  const [base,setBase]=useState<number|null>(null),[two,setTwo]=useState(''),[four,setFour]=useState(''),[hundred,setHundred]=useState('');
  const [stroke,setStroke]=useState('Serbest'),[pool,setPool]=useState(25),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const from=date<toIso(new Date())?toIso(new Date()):date;
  const reference=base??priorVolume(workouts,from);
  const css=criticalPace((parseSwimTime(two)??0)/1000,(parseSwimTime(four)??0)/1000);
  const race=(parseSwimTime(hundred)??0)/1000;
  const profileValid=css!==null&&race>=30&&race<=css&&reference>=pool*4&&reference<=10000;
  const sessions=profileValid?seasonSessions(lesson,targets,from,reference,css,race,stroke,pool):[];
  const idFor=(d:string)=>'season_'+lesson.id+'_'+user?.id+'_'+d;
  const planned=sessions.filter(s=>!workouts.some(w=>w.date===s.date&&w.id!==idFor(s.date)));
  async function save(){
    if(busy||user?.role!=='coach'||!planned.length)return;
    setBusy(true);setMessage('');
    try {
      for(let i=0;i<planned.length;i+=20)await db.batch(planned.slice(i,i+20).map(s=>({name:'workouts',id:idFor(s.date),data:{
        clubId:lesson.clubId,coachId:user.id,lessonId:lesson.id,date:s.date,sets:s.sets,title:phaseNames[s.phase]+' · '+s.target.title,
        description:'Sezon planı · '+s.meters+' m · '+s.target.priority+' yarışı. Antrenörün onayladığı grup temposu. '+SOURCES.period+' · '+SOURCES.taper
      }})));
      setMessage(planned.length+' dersin antrenmanı kaydedildi.');
    }catch{setMessage('Kayıt tamamlanamadı. Tekrar kaydettiğinizde aynı dersler güncellenir.');}finally{setBusy(false);}
  }
  return <section className="card stack"><h2>Sezon antrenmanları</h2>
    <p>Son 7 günün kayıtlı ders yükü {trend.recent} birim. {trend.baseline===null?'Karşılaştırma için önceki üç haftanın her birinde yük kaydı gerekli.':'Önceki üç haftanın ortalaması '+Math.round(trend.baseline)+' birim.'}</p>
    {trend.baseline!==null&&trend.recent>trend.baseline&&<p role="status">Bu haftanın planlanan yükü grubun son üç haftalık ortalamasını aşıyor. Katılımı, ağrı bildirimlerini ve toparlanmayı kontrol edin. <RefLink url={SOURCES.load}>Yük izlemi çalışması</RefLink></p>}
    <details><summary>Ölçümlerden sezon programı oluştur</summary><p>Aynı stil ve havuzdaki karşılaştırılabilir 200 m, 400 m ve 100 m ölçümlerini girin. Grup antrenmanında uygulanacak referansı antrenör seçer.</p>
    <div className="form-grid"><label>Stil<select value={stroke} onChange={e=>setStroke(e.target.value)}>{['Serbest','Sırt','Kurbağalama','Kelebek'].map(s=><option key={s}>{s}</option>)}</select></label>
    <label>Havuz (m)<select value={pool} onChange={e=>setPool(+e.target.value)}><option>25</option><option>50</option></select></label>
    <label>200 m ölçümü<input placeholder="2:40.00" value={two} onChange={e=>setTwo(e.target.value)}/></label><label>400 m ölçümü<input placeholder="5:40.00" value={four} onChange={e=>setFour(e.target.value)}/></label>
    <label>100 m yarış derecesi<input placeholder="1:12.00" value={hundred} onChange={e=>setHundred(e.target.value)}/></label>
    <label>Alışılmış seans hacmi (m)<input type="number" min={pool*4} max={10000} step={pool} value={reference||''} onChange={e=>setBase(+e.target.value)}/></label></div>
    {css!==null&&<p>Kritik hız temposu {formatSwimTime(css*1000)} / 100 m. <RefLink url="https://ojs.ub.uni-konstanz.de/cpa/article/download/2156/2012">200 ve 400 m ile kritik hız ölçümü</RefLink></p>}
    {profileValid&&<p>Hazırlıkta aerobik ve teknik setler, yarışa özgü dönemde kısa yarış temposu, A hedefinin son 14 gününde %40–60 hacim azaltma uygulanır. Hacimler tam havuz boyuna yuvarlanır. <RefLink url="https://pmc.ncbi.nlm.nih.gov/articles/PMC10537129/">Genç yüzücülerde yarış temposu araştırması</RefLink></p>}
    {sessions.length>0&&<><ul>{sessions.map(s=><li key={s.date}>{dateTr(s.date)} · {s.target.title} · {phaseNames[s.phase]} · {s.meters} m {planned.includes(s)?'':' · Mevcut antrenman'}</li>)}</ul>
    {user?.role==='coach'&&<button type="button" disabled={!planned.length||busy} onClick={save}>Sezon programını onayla ve {planned.length} derse uygula</button>}</>}
    {!sessions.length&&<p>Program için geçerli üç ölçüm, olağan hacim ve hedef döneminde en az bir gelecek ders gerekli.</p>}{message&&<p role="status">{message}</p>}</details></section>;
}
