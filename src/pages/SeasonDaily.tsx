import { useState } from 'react';
import { useCollection,db,type Row } from '../lib/store';
import type { Student } from '../lib/types';
import { seasonMeal,workerEnabled } from '../lib/worker';
import { dailyMeals,restMeals } from '../lib/seasonMeals';
import { instant } from '../lib/seasonCycle';
import { dayDiff,SOURCES,type Phase,type Study } from '../lib/season';
import { dateTr } from '../lib/format';
import bundled from '../data/seasonStudies.json';
import { RefLink,type Load } from './SeasonPlan';

type MealPrefs=Row&{plant:boolean;special:string;preRace?:string;afterRace?:string;heavy?:string;taper?:string};
export function MealPlan({child,date,time,load,phase,actualRace,raceStart,raceTime,restDay}:{restDay:boolean;child:Student;date:string;time:string;load?:Load;phase:Phase|null;actualRace:boolean;raceStart?:string;raceTime?:string}){
  const path='seasonFamily/'+child.id+'/settings';
  const pref=useCollection<MealPrefs>(path,{id:'meals'})[0];
  const library=useCollection<Row&{payload:string}>('seasonLibrary',{id:'current'})[0];
  let studies:Study[]=bundled.studies;
  try{if(library) studies=JSON.parse(library.payload);}catch{/* Çevrimdışı dizin. */}
  const reading=studies.filter(s=>/nutrition|nutrient timing|dietary intake/i.test(s.title)&&!/supplement|caffeine/i.test(s.title)).slice(0,2);
  const [overrides,setOverrides]=useState<Partial<Pick<MealPrefs,'preRace'|'afterRace'|'heavy'|'taper'>>>({});
  const [plant,setPlant]=useState<boolean>(),[special,setSpecial]=useState<string>(),[second,setSecond]=useState(''),[status,setStatus]=useState('');
  const plantMenu=plant??pref?.plant??false, note=special??pref?.special??'';
  const hours=raceStart&&raceTime?(instant(raceStart,raceTime)-instant(date,time))/3600000:Infinity;
  const preRace=phase!=='recovery'&&hours>=0&&hours<=48;
  const [evidence,setEvidence]=useState<{key:string;result:Awaited<ReturnType<typeof seasonMeal>>}>(),[processing,setProcessing]=useState(false);
  const req={phase:phase??'base',load:(load?.minutes??0)>=60||(load?.effort??0)>=7?'yogun':'olagan',plant:plantMenu,easy:preRace||actualRace,junior:!child.birthYear||new Date().getFullYear()-child.birthYear<=18};
  const key=JSON.stringify([date,req]), matched=evidence?.key===key?evidence.result:null;
  // Olağan günlerde menü her gün değişir. Yarış döneminde denenmiş besinler öne çıktığı için sabit kalır.
  const choice=matched?.menu??(req.easy?0:Math.abs(dayDiff(date,'2026-01-01'))%3);
  const meals=restDay?restMeals(phase,plantMenu,req.easy,choice):dailyMeals(date,time,load?.minutes??45,load?.effort??4,phase,actualRace,plantMenu,preRace,second,choice);
  const prescription=phase==='recovery'?'afterRace':preRace?'preRace':phase==='taper'?'taper':req.load==='yogun'?'heavy':null;
  const preferred=prescription?(overrides[prescription]??pref?.[prescription]):'';
  const shopping=[...new Set(meals.flatMap(m=>m.foods))];
  return <section className="card stack"><h2>Günün menüsü · {dateTr(date)}</h2>
    {restDay?<small>Bugün için ders veya ders yükü kaydı yok. Olağan öğün örneği gösteriliyor.</small>:!load&&<small>Gün için ders yükü girilmedi. Örnek saatler 45 dakikalık seansa göre hesaplandı.</small>}
    {preRace&&<p>{raceStart===date?'Yarış günü':'Yarışa son 48 saat'}. Öğün ve ara öğünlerde alışılmış, rahat sindirilen bir karbonhidrat kaynağı var. Porsiyonu çocuğun açlığına göre seçin. Gram hesabıyla karbonhidrat yüklemesi yapmayın.</p>}
    {phase==='taper'&&<p>Menü günlük yüke uyar. Uzun veya zor seans yoksa o seans için eklenen besinler de çıkar. Ana öğünleri atlamayın; çocuğun kilosunu düşürmek için porsiyon kısmayın.</p>}
    <label><input type="checkbox" checked={plantMenu} onChange={e=>setPlant(e.target.checked)}/>Bitkisel menü</label>
    {!restDay&&<label>Varsa sonraki seans saati<input type="time" value={second} onChange={e=>setSecond(e.target.value)}/></label>}
    {!restDay&&second&&second<=time&&<small>İkinci seans aynı gün ilk seanstan sonra olmalı.</small>}
    {workerEnabled&&<button disabled={processing} onClick={async()=>{setProcessing(true);try{const result=await seasonMeal(req);setEvidence({key,result});setStatus('Öğün örneği güncellendi.');}catch(err){setStatus((err as Error).message);}finally{setProcessing(false);}}}>Güncel makalelerle öğün örneği seç</button>}
    {matched&&<details open><summary>Öğün seçiminin bilimsel dayanağı</summary><p>{matched.reason}</p><blockquote lang="en">{matched.quote}</blockquote><RefLink url={'https://pmc.ncbi.nlm.nih.gov/articles/'+matched.source.id+'/'}>{matched.source.title}</RefLink> · {matched.source.authors} · <RefLink url={matched.source.license}>CC BY</RefLink> {matched.source.notice}</details>}
    <ul>{meals.map(m=><li key={m.label}><strong>{!m.when?'':(m.when.slice(0,10)===date?m.when.slice(11):dateTr(m.when.slice(0,10))+' '+m.when.slice(11))+' · '}{m.label}</strong><br/>{m.foods.join(', ')}</li>)}</ul><p><strong>Alışveriş listesi</strong> · {shopping.join(', ')}.</p>
    {preferred&&<p><strong>Bugün için kaydedilmiş uzman planı</strong><br/>{preferred}</p>}
    <details><summary>Döneme özgü uzman planları</summary><p>Diyetisyenin sporcuya yazdığı miktarları ve zamanları kaydedin. Uygun takvim veya yük döneminde burada gösterilir.</p>{([['heavy','Yoğun antrenman günü'],['taper','Hacim azaltma dönemi'],['preRace','Yarış öncesi son 48 saat'],['afterRace','Yarış sonrası toparlanma']] as const).map(([field,label])=><label key={field}>{label}<textarea maxLength={800} value={overrides[field]??pref?.[field]??''} onChange={e=>setOverrides({...overrides,[field]:e.target.value})}/></label>)}</details>
    <label>Diyetisyenin bu sporcu için verdiği öğün, porsiyon ve sıvı planı<textarea maxLength={1000} value={note} onChange={e=>setSpecial(e.target.value)}/></label>
    <button onClick={async()=>{try{await db.batch([{name:path,id:'meals',data:{plant:plantMenu,special:note,...overrides}}]);setStatus('Tercihler kaydedildi.');}catch{setStatus('Kaydedilemedi.');}}}>Beslenme tercihlerini kaydet</button>{status&&<p role="status">{status}</p>}
    <small>Alerjiler ve kişisel ihtiyaçlar için uzman planını esas alın. Genç sporcularda otomatik kilo kısıtlaması, karbonhidrat yüklemesi veya takviye dozu uygulanmaz. <RefLink url={SOURCES.food}>AAP aile rehberi</RefLink> · <RefLink url="https://www.healthychildren.org/English/ages-stages/teen/nutrition/Pages/Carbohydrates-for-Energy.aspx">Genç sporcularda karbonhidrat</RefLink></small>
    {reading.length>0&&<details><summary>Güncel dizinden beslenme araştırmaları</summary>{reading.map(s=><p key={s.id}><RefLink url={'https://pmc.ncbi.nlm.nih.gov/articles/'+s.id+'/'}>{s.title}</RefLink> · {s.authors} · {s.year} · <RefLink url={s.license}>CC BY</RefLink></p>)}</details>}
  </section>;
}
