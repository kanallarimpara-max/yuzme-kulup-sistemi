import { useMemo, useState } from 'react';
import { useSession } from '../lib/session';
import { useCollection } from '../lib/store';
import { studentScope } from '../lib/access';
import { EVENTS, formatSwimTime, standardAgeText, standardFits, type Stroke } from '../lib/rules';
import { STROKE_LABEL } from '../lib/format';
import { groupLabel, meetPool } from '../lib/standardData';
import { useStandards } from '../lib/useStandards';
import type { Student } from '../lib/types';

export default function Standards() {
  const { user } = useSession();
  const students = useCollection<Student>('students', user?.clubId ? studentScope(user) : { skip: true });
  const { standards, season, source, checkedAt, changedAt } = useStandards();
  const groups = useMemo(() => [...new Set(standards.map(groupLabel))], [standards]);
  const [pickedGroup, setGroup] = useState('');
  const [pickedPool, setPool] = useState<'25m' | '50m' | ''>('');
  const [kind, setKind] = useState<'katilim' | 'harcirah'>('katilim');
  const [gender, setGender] = useState<'K' | 'E'>('K');
  const child = user?.role === 'parent' ? students.find((s) => s.parentId === user.id) : undefined;
  // Veli ilk açılışta çocuğunun yaşına baraj bulunan yarışı görür.
  const fitsChild = (g: string) => !child || standards.some((s) => groupLabel(s) === g && standardFits(s, child, Number(g.match(/20\d{2}/)?.[0] ?? new Date().getFullYear())));
  const group = groups.includes(pickedGroup) ? pickedGroup : groups.find(fitsChild) ?? groups[0];
  // Önce yarışın kendi havuzunun tablosu açılır; uzun kulvar seçmesinde 25 m tablosu yalnız kısa kulvar derecesiyle başvuranlar içindir.
  const groupRows = standards.filter((s) => groupLabel(s) === group);
  const pools = [...new Set(groupRows.map((s) => s.pool))];
  const own = meetPool((groupRows[0] as { title?: string } | undefined)?.title ?? '');
  const pool = pickedPool && pools.includes(pickedPool) ? pickedPool : own && pools.includes(own) ? own : (pools[0] ?? '25m');
  const otherPool = own && pool !== own;

  const rows = standards.filter((s) => groupLabel(s) === group && s.pool === pool && s.kind === kind && s.gender === (child?.gender ?? gender));
  const year = Number(group.match(/20\d{2}/)?.[0] ?? new Date().getFullYear());
  const ages = [...new Map(rows.map((r) => [`${r.age}-${r.maxAge}`, r])).values()]
    .sort((a, b) => a.age - b.age)
    .filter((a) => !child || standardFits(a, child, year));
  const cell = (stroke: Stroke, distance: number, age: number) => rows.find((r) => r.stroke === stroke && r.distance === distance && r.age === age);
  const events = (Object.keys(EVENTS) as Stroke[]).flatMap((stroke) => EVENTS[stroke].map((distance) => ({ stroke, distance }))).filter((e) => rows.some((r) => r.stroke === e.stroke && r.distance === e.distance));

  return (
    <div className="page">
      <header className="page-head"><div><h1>Barajlar</h1><p className="page-meta">{season} sezonu</p>{checkedAt && <p className="muted">TYF son kontrol {new Date(checkedAt).toLocaleDateString('tr-TR')}{changedAt ? ` · son değişiklik ${new Date(changedAt).toLocaleDateString('tr-TR')}` : ''}</p>}</div><a className="button" href={source} target="_blank" rel="noreferrer">TYF kaynağı</a></header>
      <section className="card form-grid">
        <label>Yarış<select value={group} onChange={(e) => { setGroup(e.target.value); setPool(''); }}>{groups.map((g) => <option key={g}>{g}</option>)}</select></label>
        <label>Havuz<select value={pool} onChange={(e) => setPool(e.target.value as '25m' | '50m')}><option value="25m" disabled={!pools.includes('25m')}>25 m (kısa kulvar)</option><option value="50m" disabled={!pools.includes('50m')}>50 m (uzun kulvar)</option></select></label>
        <label>Baraj türü<select value={kind} onChange={(e) => setKind(e.target.value as 'katilim' | 'harcirah')}><option value="katilim">Katılım</option><option value="harcirah">Harcırah</option></select></label>
        {!child && <label>Cinsiyet<select value={gender} onChange={(e) => setGender(e.target.value as 'K' | 'E')}><option value="K">Kadın</option><option value="E">Erkek</option></select></label>}
      </section>
      {otherPool && <p className="muted">Bu yarış {own === '50m' ? 'uzun (50 m)' : 'kısa (25 m)'} kulvarda yüzülür. Bu tablo, {pool === '25m' ? 'kısa' : 'uzun'} kulvar derecesiyle başvuranlar içindir.</p>}
      {child && <p className="muted">{child.firstName} ({child.birthYear} doğumlu) için barajlar gösteriliyor.</p>}
      <section className="card">
        {rows.length === 0 || ages.length === 0 ? <p className="muted">{child ? `${child.firstName} (${child.birthYear} doğumlu) için bu yarışta baraj yok. Başka bir yarış seçebilirsin.` : 'Bu seçim için reglamanda baraj yok.'}</p> : <div className="table-wrap"><table>
          <thead><tr><th>Branş</th>{ages.map((a) => <th key={a.age}>{standardAgeText(a)}</th>)}</tr></thead>
          <tbody>{events.map((e) => <tr key={`${e.stroke}-${e.distance}`}><th>{e.distance} m {STROKE_LABEL[e.stroke]}</th>{ages.map((a) => { const c = cell(e.stroke, e.distance, a.age); return <td key={a.age}>{c ? formatSwimTime(c.timeMs) : '—'}</td>; })}</tr>)}</tbody>
        </table></div>}
      </section>
    </div>
  );
}
