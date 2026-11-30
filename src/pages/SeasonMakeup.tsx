import {useState} from 'react';
import {db,useCollection,type Row} from '../lib/store';
import {toIso} from '../lib/rules';
import type {Lesson,Student} from '../lib/types';
import {useSession} from '../lib/session';
import {dateTr} from '../lib/format';

type Booking=Row&{date:string;time:string;coachId:string;status:'talep'|'onay'|'iptal';clubId:string};
export function SeasonMakeup({child,lesson,legacy}:{child:Student;lesson:Lesson;legacy?:string}){
  const {user}=useSession();
  const staff=user?.role==='coach'||user?.role==='admin';
  const path='seasonFamily/'+child.id+'/makeups';
  const booked=useCollection<Booking>(path).sort((a,b)=>b.date.localeCompare(a.date));
  const lessons=useCollection<Lesson>('lessons',{clubId:lesson.clubId});
  const [selected,setSelected]=useState(''),[time,setTime]=useState('16:00'),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  const today=toIso(new Date());
  const date=selected||(legacy&&legacy>=today?legacy:today);
  async function run(action:()=>Promise<void>,success:string){
    setBusy(true);try{await action();setMsg(success);}catch{setMsg('Kaydedilemedi. Tarih, yetki veya antrenörün saatinde başka bir rezervasyon olabilir.');}finally{setBusy(false);}
  }
  async function decide(b:Booking,status:'onay'|'iptal'){
    if(status==='onay'){
      const weekday=new Date(b.date+'T12:00:00').getDay();
      const end=String(Number(b.time.slice(0,2))+1).padStart(2,'0')+':00';
      const clash=lessons.some(l=>l.coachIds.includes(b.coachId)&&b.date>=l.startDate&&b.date<=l.endDate&&l.weekdays.includes(weekday)&&l.startTime<end&&l.endTime>b.time);
      if(clash){setMsg('Bu saat antrenörün normal dersiyle çakışıyor. Başka bir saat seçin.');return;}
    }
    const slot={clubId:b.clubId,coachId:b.coachId,studentId:child.id,date:b.date,time:b.time,active:status==='onay'};
    const ops=[{name:path,id:b.date,data:{status} as Record<string,unknown>}];
    if(status==='onay'||b.status==='onay')ops.push({name:'seasonMakeupSlots',id:[b.coachId,b.date,b.time].join('_'),data:slot});
    await run(()=>db.batch(ops),status==='onay'?'Bir saatlik telafi seansı rezerve edildi.':'Rezervasyon iptal edildi.');
  }
  return <details className="card"><summary>Telafi seansı rezervasyonu</summary><p>Atanmış antrenörle bireysel telafi için gün ve bir saatlik zaman dilimi seçin.</p>
    <form onSubmit={e=>{e.preventDefault();void run(()=>db.put(path,date,{date,time,coachId:child.coachId,clubId:child.clubId,status:'talep'}),'Telafi talebi kaydedildi.');}}>
      <label>Telafi tarihi<input type="date" min={toIso(new Date())} required value={date} onChange={e=>setSelected(e.target.value)}/></label>
      <label>Başlangıç<select value={time} onChange={e=>setTime(e.target.value)}>{Array.from({length:16},(_,i)=>String(i+6).padStart(2,'0')+':00').map(t=><option key={t}>{t}</option>)}</select></label>
      <button disabled={busy||booked.some(b=>b.date===date&&b.status==='onay')}>Talep oluştur</button></form>
    {booked.map(b=><p key={b.id}>{dateTr(b.date)} · {b.time} · {b.status==='onay'?'Rezerve edildi':b.status==='iptal'?'İptal edildi':'Onay bekliyor'} {' '}
      {staff&&b.status==='talep'&&b.coachId===child.coachId&&b.date>=toIso(new Date())&&<button disabled={busy} onClick={()=>void decide(b,'onay')}>Onayla ve saati ayır</button>} {' '}
      {b.status!=='iptal'&&(b.status==='talep'||user?.role==='admin'||(staff&&b.coachId===child.coachId))&&<button disabled={busy} onClick={()=>void decide(b,'iptal')}>İptal et</button>}
      {b.status==='onay'&&b.coachId!==child.coachId&&user?.role!=='admin'&&<small>Önceki antrenörle yapılan randevu. Kulüp yöneticisi iptal edebilir.</small>}</p>)}
    {msg&&<p role="status">{msg}</p>}</details>;
}
