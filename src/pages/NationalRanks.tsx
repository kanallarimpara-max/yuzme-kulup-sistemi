import { useState } from 'react';
import { useCollection, type Row } from '../lib/store';
import { STROKE_LABEL } from '../lib/format';
import { studentScope } from '../lib/access';
import { useSession } from '../lib/session';
import type { Student } from '../lib/types';
import { formatSwimTime } from '../lib/rules';
import { useRankCheck } from '../lib/rankRefresh';
import { TOP, type AgeBoard, type PersonalPlace, type RankGroup } from '../lib/nationalRanking';

type Packed = Row & {payload:string};
type Race = {group:RankGroup; id:string; ages:string[]};
type Catalog = {version?:number; groups:Race[]; used:number; total:number};
type Status = Row & {updatedAt?:number; checkedAt?:number; state?:string};
function label(g: RankGroup) {
  const gender=g.gender === 'K' ? 'Kadınlar' : g.gender === 'E' ? 'Erkekler' : 'Karma';
  return [g.year, gender, g.legs>1 ? g.legs+' × '+g.distance+' m bayrak' : g.distance+' m', STROKE_LABEL[g.stroke], g.pool+' havuz', g.ageGroup].filter(Boolean).join(' · ');
}
const LATE_MS = 3*3600000;
const CHECK_TEXT = {
  // Son birkaç dakika içinde kontrol edildi; ekrandaki son kontrol zamanı yeterlidir.
  running:'',
  started:'Yeni sonuç kontrolü başlatıldı. Değişiklik varsa bu ekran kendiliğinden yenilenir.',
  queued:'Yeni sonuç kontrolü sırada. Değişiklik varsa bu ekran kendiliğinden yenilenir.',
  failed:'Güncelleme kontrolü başlatılamadı. Kayıtlı veri gösteriliyor.',
  fresh:'',
};
/** Sıralamanın kaynağı, son güncelleme zamanı ve kısa güncelleme durumu. */
function RankStatus() {
  const status=useCollection<Status>('rankStatus',{id:'current'})[0];
  const check=useRankCheck();
  const at=(n:number)=>new Date(n).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'});
  const checked=status?.checkedAt ?? 0;
  const message=status?.state==='error' ? 'Son güncelleme denemesi başarısız oldu. Son geçerli veri gösteriliyor.'
    : checked && Date.now()-checked>LATE_MS ? 'Güncelleme gecikti. Son geçerli veri gösteriliyor.'
      : check && check.at>checked ? CHECK_TEXT[check.state] : '';
  return <>
    <p className="muted">TYF'nin yayımladığı yarış sonuç PDF'lerinden hesaplanır. TYF'nin yayımladığı resmî bir Türkiye ilk {TOP} listesi değildir.
      {status?.updatedAt ? <> Son güncelleme: {at(status.updatedAt)}.</> : null}{checked ? <> Son kontrol: {at(checked)}.</> : null}</p>
    {message && <p className="muted" role="status">{message}</p>}
  </>;
}
export function AthleteRank({studentId}:{studentId:string}) {
  const doc=useCollection<Packed>('studentRanks',{id:studentId}).find(r=>r.id===studentId);
  const places:PersonalPlace[]=doc ? JSON.parse(doc.payload) : [];
  return <section className="card"><h2>Türkiye sıralaması</h2>
    <RankStatus />
    {places.length ? <ul className="simple-list">{places.map(p=><li key={label(p.group)}><span>{label(p.group)}</span><strong style={{flexShrink:0,textAlign:'right',whiteSpace:'nowrap'}}>{p.ms ? <>{formatSwimTime(p.ms)}<br/></> : null}{p.rank}. sıra{p.rank>TOP && <small style={{display:'block'}}>İlk {TOP} dışında</small>}</strong></li>)}</ul>
      : <p className="muted">Bu sporcu için eşleşen Türkiye sıralaması henüz yok.</p>}</section>;
}
export default function NationalRanks() {
  const { user } = useSession();
  return user?.role === 'super' ? <FullRanks /> : <StudentRanks key={user?.id} />;
}

function StudentRanks() {
  const { user } = useSession();
  const students = useCollection<Student>('students', studentScope(user));
  const [picked, setPicked] = useState('');
  const student = students.find(s=>s.id===picked) ?? students[0];
  return <div className="page"><header className="page-head"><h1>Türkiye sıralamaları</h1></header>
    {student ? <><label>Sporcu<select value={student.id} onChange={e=>setPicked(e.target.value)}>
      {students.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
    </select></label><AthleteRank key={student.id} studentId={student.id}/></>
      : <p className="muted">Görüntülenecek sporcu yok.</p>}</div>;
}

function FullRanks() {
  const catalogDoc=useCollection<Packed>('rankCatalog',{id:'current'})[0];
  const catalog:Catalog|undefined=catalogDoc && JSON.parse(catalogDoc.payload);
  const [category,setCategory]=useState('');
  const [pickedAge,setPickedAge]=useState('');
  // Eski biçimdeki dizin (yaş grubu olmayan) ilk yeni hesaplamaya kadar gösterilmez.
  const races=catalog?.version===2 ? catalog.groups : [];
  const chosen=races.find(b=>label(b.group)===category) ?? races[0];
  const age=chosen?.ages.includes(pickedAge) ? pickedAge : chosen?.ages[0] ?? '';
  const id=chosen?.id;
  const doc=useCollection<Packed>('rankPages',id ? {id} : {skip:true}).find(r=>r.id===id);
  const boards:AgeBoard[]=doc ? JSON.parse(doc.payload) : [];
  const rows=boards.find(b=>b.ageGroup===age)?.rows ?? [];
  const relay=(chosen?.group.legs ?? 1)>1;
  return <div className="page"><header className="page-head"><h1>Türkiye sıralamaları</h1></header>
    <section className="card stack">
      <RankStatus />
      {catalog && chosen ? <>
      <p className="muted">İlk {TOP} sıra, en iyi dereceye göre. Derece alınan kaynak: {catalog.used} / {catalog.total}. Sporcu adı gösterilmez.</p>
      <div className="form-grid"><label>Yarış<select value={label(chosen.group)} onChange={e=>setCategory(e.target.value)}>{races.map(b=><option key={label(b.group)}>{label(b.group)}</option>)}</select></label>
      {!relay && <label>Doğum yılı<select value={age} onChange={e=>setPickedAge(e.target.value)}>{chosen.ages.map(a=><option key={a}>{a}</option>)}</select></label>}</div>
      <div className="table-wrap"><table><thead><tr><th>Sıra</th>{relay && <th>Takım</th>}<th>Derece</th></tr></thead><tbody>
      {rows.map((r,i)=><tr key={i}><td>{r.rank}.</td>{relay && <td>{r.team}</td>}<td>{formatSwimTime(r.ms)}</td></tr>)}</tbody></table></div>
      </> : <p className="muted">Türkiye sıralaması henüz hazırlanmamış.</p>}
    </section></div>;
}
