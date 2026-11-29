import { useState } from 'react';
import type { Lesson } from '../lib/types';
import { useSession } from '../lib/session';
import { db, newId, useCollection } from '../lib/store';
import { seasonDraft, workerEnabled } from '../lib/worker';
import { retrieve, phaseNames, zones, zoneLabels, sendOff, SOURCES, type Phase, type Study } from '../lib/season';
import { RefLink, type Load } from './SeasonPlan';
import bundled from '../data/seasonStudies.json';

const strokes={freestyle:'Serbest',backstroke:'Sırtüstü',breaststroke:'Kurbağalama',butterfly:'Kelebek',medley:'Karışık'};
type Style=keyof typeof strokes;
function Citation({s}:{s:Study}) {
  return <small><RefLink url={'https://pmc.ncbi.nlm.nih.gov/articles/'+s.id+'/'}>{s.title}</RefLink> · {s.authors} · {s.journal}, {s.year} · <RefLink url={s.license}>CC BY</RefLink> {s.notice}</small>;
}
export function SeasonTraining({lesson,date,phase,load,events,taperDay}:{lesson:Lesson;date:string;phase:Phase|null;load?:Load;events:string[];taperDay:number}) {
  const {user}=useSession();
  const library=useCollection<{id:string;payload:string;checkedAt:string}>('seasonLibrary',{id:'current'})[0];
  let studies:Study[]=bundled.studies;
  if(library) {try{studies=JSON.parse(library.payload);}catch{/* Paketle gelen son doğrulanmış dizin kullanılır. */}}
  const [editedMinutes,setMinutes]=useState<number>(),[editedEffort,setEffort]=useState<number>();
  const minutes=editedMinutes??load?.minutes??45, effort=editedEffort??load?.effort??4;
  const [selectedStroke,setStroke]=useState<Style>(),[distance,setDistance]=useState(25),[pace,setPace]=useState(100);
  const eventText=(events[0]??'').toLocaleLowerCase('tr');
  const stroke=selectedStroke??(eventText.includes('kurba')?'breaststroke':eventText.includes('sırt')?'backstroke':eventText.includes('kelebek')?'butterfly':eventText.includes('karışık')?'medley':'freestyle');
  const [reps,setReps]=useState(phase==='recovery'?2:phase==='taper'||phase==='race'?4:6),[rest,setRest]=useState(30);
  const [zone,setZone]=useState(phase==='specific'?'EN2':'EN1'),[volume,setVolume]=useState(0),[reduction,setReduction]=useState(Math.min(60,Math.max(40,40+Math.round(taperDay*20/7))));
  const [draft,setDraft]=useState<{result:Awaited<ReturnType<typeof seasonDraft>>;key:string;id:string}|null>(null);
  const [busy,setBusy]=useState(false),[note,setNote]=useState(''),[saved,setSaved]=useState('');
  const input={phase,stroke,distance,reps,rest,zone};
  const key=JSON.stringify([input,pace]);
  const current=draft?.key===key?draft:null;
  const sources=phase?retrieve(studies,phase,stroke):[];
  const valid=Number.isInteger(reps)&&reps>=1&&reps<=24&&Number.isInteger(rest)&&rest>=5&&rest<=300&&pace>=30&&pace<=600;
  async function generate() {
    setBusy(true);setNote('');setDraft(null);
    try{setDraft({result:await seasonDraft(input),key,id:newId()});}catch(e){setNote((e as Error).message);}finally{setBusy(false);}
  }
  async function approve() {
    if(!current||!user||busy)return;
    setBusy(true);
    try {
      const r=current.result;
      const description=[r.cue,r.reason,'Kaynak: '+r.source.authors+' · '+r.source.title+' · '+r.source.year,
        'https://pmc.ncbi.nlm.nih.gov/articles/'+r.source.id+'/',r.source.license,r.source.notice,'Kaynağın Türkçe uyarlaması.'].join('\n');
      await db.put('workouts',current.id,{clubId:lesson.clubId,lessonId:lesson.id,coachId:user.id,date,title:phaseNames[phase!]+' · '+strokes[stroke],description,
        sets:Array.from({length:r.set.reps},(_,i)=>({name:r.focus,stroke:strokes[stroke],reps:1,distance:r.set.distance,intervalMs:Math.round(r.set.distance*pace*10),restMs:i+1<r.set.reps?r.set.rest*1000:0}))});
      setSaved(current.id);setNote('Onaylanan set dersin antrenmanlarına eklendi.');
    }catch{setNote('Antrenman kaydedilemedi.');}finally{setBusy(false);}
  }
  return <>
    <section className="card stack"><h2>Günün ders yükü</h2>
      <form className="stack" onSubmit={async e=>{e.preventDefault();try{await db.put('seasonLoads',lesson.id+'_'+date,{clubId:lesson.clubId,lessonId:lesson.id,date,effort,minutes});setNote('Günün yükü aile rehberine yansıdı.');}catch{setNote('Ders yükü kaydedilemedi.');}}}>
      <div className="form-grid"><label>Süre (dk)<input type="number" required min={1} max={240} value={minutes} onChange={e=>setMinutes(Number(e.target.value))}/></label>
      <label>Planlanan zorluk (1–10)<input type="number" required min={1} max={10} value={effort} onChange={e=>setEffort(Number(e.target.value))}/></label></div><button>Ders yükünü kaydet</button></form>
      {load&&<p>Planlanan yük {load.minutes} dk × {load.effort} = {load.minutes*load.effort} birim.</p>}
      {effort>=8&&<p role="status">Yoğun seans planlandı. Son seansların yükünü, omuz ağrısını ve toparlanmayı sporcularla kontrol edin. Ağrı varsa zorlayan hareketi durdurup sağlık ekibine danışın.</p>}
      <small>Planlanan zorluk, seans sonrası sporcunun bildirdiği efordan farklı olabilir. <RefLink url={SOURCES.load}>Yüzücülerde yük ve sakatlık çalışması</RefLink></small></section>
    {phase&&phase!=='past'&&<section className="card stack"><h2>Kaynaklı set taslağı</h2>
      {events.length>0&&<p>Yarış programındaki branşlar · {[...new Set(events)].join(' · ')}</p>}
      <div className="form-grid"><label>Stil<select value={stroke} onChange={e=>setStroke(e.target.value as Style)}>{Object.entries(strokes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Antrenörün bölge etiketi<select value={zone} onChange={e=>setZone(e.target.value)}>{zones.map((z,i)=><option key={z} value={z}>{z} · {zoneLabels[i]}</option>)}</select></label>
      <label>Tekrar<input type="number" min={1} max={24} value={reps} onChange={e=>setReps(Number(e.target.value))}/></label>
      <label>Tekrar mesafesi<select value={distance} onChange={e=>setDistance(Number(e.target.value))}>{[25,50,100,200].map(m=><option key={m} value={m}>{m} m</option>)}</select></label>
      <label>Hedef tempo (sn / 100 m)<input type="number" min={30} max={600} value={pace} onChange={e=>setPace(Number(e.target.value))}/></label>
      <label>Dinlenme (sn)<input type="number" min={5} max={300} value={rest} onChange={e=>setRest(Number(e.target.value))}/></label></div>
      {valid&&<p><strong>{reps} × {distance} m {strokes[stroke]}</strong> · toplam {reps*distance} m · her {sendOff(distance,pace,rest)} sn’de bir çıkış.</p>}
      <small>Taslak, girdiğiniz tekrar ve mesafe sınırları içinde hazırlanır. Bölge etiketleri için sporcunun kendi tempo ölçümlerini kullanın.</small>
      {phase==='taper'&&<div className="form-grid"><label>Referans haftanın hacmi (m)<input type="number" min={0} value={volume} onChange={e=>setVolume(Math.max(0,+e.target.value))}/></label><label>Planlanan azaltma (%)<input type="number" min={0} max={100} value={reduction} onChange={e=>setReduction(Math.min(100,Math.max(0,+e.target.value)))}/></label><p>Hedef hafta {Math.round(volume*(1-reduction/100))} m</p></div>}
      <button className="primary" disabled={!valid||busy||!workerEnabled} onClick={generate}>{busy?'İşleniyor…':'Makalelerle set üret'}</button>
      {current&&<article className="stack"><h3>{current.result.set.reps} × {current.result.set.distance} m {strokes[stroke]} · {zone}</h3>
      <p>{current.result.set.rest} sn dinlenme · her {sendOff(current.result.set.distance,pace,current.result.set.rest)} sn’de çıkış · {current.result.focus}</p>
      <p>{current.result.cue}</p><p>{current.result.reason}</p>
      <details><summary>Dayanak ve özgün ifade</summary><p lang="en">{current.result.quote}</p><Citation s={current.result.source}/></details>
      <small>Taslak Türkçe uyarlamadır. Antrenör grubun yaşını, deneyimini ve toparlanmasını değerlendirerek onaylar.</small>
      {user?.role==='coach'&&<button disabled={busy||saved===current.id} onClick={approve}>Onayla ve derse ekle</button>}</article>}
      <details><summary>Bu faz için bilimsel yayınlar ({sources.length})</summary><p>Dizin kontrolü {new Date(library?.checkedAt??bundled.checkedAt).toLocaleDateString('tr-TR')}. Özetlerdeki sözcükler faz ve stille eşleştirilir.</p>
      <ul>{sources.map(s=><li key={s.id}><Citation s={s}/></li>)}</ul></details></section>}
    {(phase==='race'||phase==='specific')&&<section className="card stack"><h2>{strokes[stroke]} için yarış ısınması</h2><p>Karada alışılmış hafif dinamik hareketlerle başla. Havuzda rahat yüzüşten yarış stiline geç.</p>
      <p>{stroke==='breaststroke'?'Kurbağalama çekişi ve dönüş çıkışını':stroke==='backstroke'?'Sırtüstü çıkışı ve bayraklardan duvara yaklaşmayı':stroke==='medley'?'Stil geçişleri ve dönüş sırasını':stroke==='butterfly'?'Kelebek ritmini ve çift el dönüşünü':'Serbestte nefes ritmi ve dönüşü'} antrenör gözetiminde prova et. Çağrı saatine göre ısınmayı bitir.</p>
      <small>100 m serbest araştırması alışılmış ısınmayı destekler. Diğer stillerin teknik ipuçları antrenör uyarlamasıdır. <RefLink url={SOURCES.warm}>Isınma çalışması</RefLink></small></section>}
    {note&&<p role="status">{note}</p>}
  </>;
}
