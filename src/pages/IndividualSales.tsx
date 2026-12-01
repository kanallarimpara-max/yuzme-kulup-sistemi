import { useState,type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCollection,db,type Row } from '../lib/store';
import { authSdk } from '../lib/session';
import { planNames,workspaceId } from '../lib/individual';
import type { IndividualPlan } from '../lib/types';
import {money,toKurus} from '../lib/format';
import {toIso} from '../lib/rules';

type Offer=Row&{athlete:number;trainer:number;instructions:string};
type Order=Row&{plan:IndividualPlan;name:string;email:string;amount:number;status:'pending'|'active';createdAt:number};
export function IndividualPurchase(){
  const offer=useCollection<Offer>('soloOffers',{id:'current'})[0];
  const [plan,setPlan]=useState<IndividualPlan>('athlete'),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!offer||!offer[plan]||busy)return;
    const data=new FormData(e.currentTarget);setBusy(true);
    try{
      const f=await authSdk(),email=String(data.get('email')).trim(),pw=String(data.get('password'));
      let uid:string;
      try{uid=(await f.createUserWithEmailAndPassword(f.auth,email,pw)).user.uid;}
      catch(err){if((err as {code?:string}).code!=='auth/email-already-in-use')throw err;uid=(await f.signInWithEmailAndPassword(f.auth,email,pw)).user.uid;}
      try{
        if(await db.get('users',uid))throw Error('Bu e-posta etkin bir hesaba bağlı.');
        const existing=await db.get<Order>('soloOrders',uid);
        if(!existing)await db.put('soloOrders',uid,{plan,name:String(data.get('name')).trim(),email,amount:offer[plan],status:'pending',createdAt:Date.now()});
        setMsg('Başvuru numaranız '+uid+'. '+planNames[existing?.plan??plan]+' · '+money(existing?.amount??offer[plan])+'. Ödeme doğrulandığında bu e-posta ve şifreyle giriş yapabilirsiniz.');
      }finally{await f.signOut(f.auth);}
    }catch(err){setMsg((err as Error).message.startsWith('Bu e-posta')?(err as Error).message:'Başvuru kaydedilemedi. E-posta, şifre ve satış bilgilerini kontrol edin.');}finally{setBusy(false);}
  }
  return <main className="page"><Link to="/giris">Giriş ekranı</Link><h1>Bireysel paketler</h1><form className="card stack" onSubmit={submit}>
    <label>Paket<select value={plan} onChange={e=>setPlan(e.target.value as IndividualPlan)}>{Object.entries(planNames).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <p>{plan==='athlete'?'Kendi yarış hedeflerin, derecelerin, TYF takvimi, barajlar ve Türkiye sıralamaları.':'Kendi öğrenci listen, özel notların, antrenmanların, yarış günü ve kronometre.'}</p>
    {offer&&offer[plan]>0?<><strong>{money(offer[plan])}</strong><p style={{whiteSpace:'pre-line'}}>{offer.instructions}</p>
    <label>Ad soyad<input required maxLength={100} name="name"/></label><label>E-posta<input required type="email" name="email"/></label><label>Hesap şifresi<input required type="password" minLength={8} name="password" autoComplete="new-password"/></label><button className="primary" disabled={busy}>Satın alma başvurusu oluştur</button></>:<p>Bu paketin satış fiyatı henüz yayımlanmadı.</p>}
    {msg&&<p role="status">{msg}</p>}</form></main>;
}
export function IndividualSales(){
  const offer=useCollection<Offer>('soloOffers',{id:'current'})[0];
  const orders=useCollection<Order>('soloOrders',{eq:['status','pending']});
  const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  async function approve(o:Order){
    if(busy)return;setBusy(true);
    try{
      if(await db.get('users',o.id))throw Error();
      const clubId=workspaceId(o.id),coach=o.plan==='trainer',tag='tek'+crypto.randomUUID().replaceAll('-','');
      await db.batch([
        {name:'users',id:o.id,data:{name:o.name,role:coach?'coach':'parent',accountPlan:o.plan,clubId,tag:'@'+tag,isPublic:false}},
        {name:'tags',id:tag,data:{uid:o.id}},
        {name:'soloOrders',id:o.id,data:{status:'active'}},
        {name:'sales',id:clubId,data:{clubName:o.name,plan:planNames[o.plan],amountKurus:o.amount,date:toIso(new Date())}},
        ...(coach?[{name:'lessons',id:clubId,data:{name:'Bireysel çalışma grubu',clubId,branchId:'',coachIds:[o.id],weekdays:[],startDate:'',endDate:'',startTime:'',endTime:'',capacity:0,feeKurus:0}}]:[])
      ]);setMsg('Ödeme kaydedildi ve paket etkinleştirildi.');
    }catch{setMsg('Paket etkinleştirilemedi. Sipariş durumunu kontrol edin.');}finally{setBusy(false);}
  }
  return <details className="card"><summary>Bireysel paket satışları</summary><form className="stack" key={offer?.createdAt??'new'} onSubmit={async e=>{e.preventDefault();const d=new FormData(e.currentTarget);try{await db.put('soloOffers','current',{athlete:toKurus(String(d.get('athlete'))),trainer:toKurus(String(d.get('trainer'))),instructions:String(d.get('instructions')).trim(),createdAt:Date.now()});setMsg('Satış bilgileri yayımlandı.');}catch{setMsg('Satış bilgileri kaydedilemedi.');}}}>
    {(['athlete','trainer'] as const).map(p=><label key={p}>{planNames[p]} fiyatı (TL)<input required name={p} type="number" min="0" step=".01" defaultValue={(offer?.[p]??0)/100}/></label>)}
    <label>Ödeme ve satış koşulları<textarea required name="instructions" defaultValue={offer?.instructions} maxLength={2000}/></label><button>Fiyatları yayımla</button></form>
    <h3>Ödeme onayı bekleyenler</h3>{!orders.length&&<p>Bekleyen başvuru yok.</p>}{orders.map(o=><p key={o.id}>{o.name} · {o.email} · {planNames[o.plan]} · {money(o.amount)} · {o.id} <button disabled={busy} onClick={()=>void approve(o)}>Ödemeyi aldım, paketi aç</button></p>)}{msg&&<p role="status">{msg}</p>}</details>;
}
