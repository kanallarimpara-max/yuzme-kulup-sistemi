import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info, Plus, Trash2 } from 'lucide-react';
import { useSession } from '../../lib/session';
import { db, newId, useCollection } from '../../lib/store';
import { coachFit, lessonEndDate, toIso, type CoachFit } from '../../lib/rules';
import { dateTr, money, toKurus, WEEKDAYS } from '../../lib/format';
import type { Availability, Branch, Lesson, Notice, TrainingModel, User } from '../../lib/types';
import { CoachWeekTable } from './CoachWeekTable';
import { pickSlot } from '../../lib/coachGrid';
import { normalizeSlots, scheduleLabel, slotOverlaps, type LessonSlot } from '../../lib/lessonSlots';
import { canBeHead, lessonRole, STAFF_LABEL, type StaffRole } from '../../lib/lessonRoles';

const FIT: Record<CoachFit, { label: string; cls: string }> = {
  uygun: { label: 'Müsait', cls: 'good' },
  'musait-degil': { label: 'Müsaitlik işaretlememiş', cls: 'warn' },
  cakisiyor: { label: 'Başka dersi var', cls: 'bad' },
};

const empty = () => ({
  name: '', branchId: '', modelId: '', coachIds: [] as string[], slots: [] as LessonSlot[],
  startDate: toIso(new Date()), sessionCount: 12, capacity: 10, fee: '', roles: {} as Record<string, StaffRole>, pays: {} as Record<string, string>, maxInstallments: 1, interestPercent: 0,
});

export default function Lessons() {
  const { user, club } = useSession();
  const clubId = club?.id ?? '';
  const scope = { clubId };
  const lessons = useCollection<Lesson>('lessons', scope);
  const branches = useCollection<Branch>('branches', scope);
  const models = useCollection<TrainingModel>('models', scope);
  const slots = useCollection<Availability>('availability', scope);
  const users = useCollection<User>('users', scope);
  const [form, setForm] = useState(empty);
  // Şube atanmamış antrenör tüm şubelerde seçilebilir.
  const coaches = users.filter((u) => u.role === 'coach' && (!form.branchId || !u.branchIds?.length || u.branchIds.includes(form.branchId)));
  const [message, setMessage] = useState('');
  const set = <K extends keyof ReturnType<typeof empty>>(key: K, value: ReturnType<typeof empty>[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  // Seans başına bir gün: aynı gün sabah ve akşam seansı toplam seansta iki sayılır.
  const endDate = lessonEndDate(form.startDate, form.slots.map((s) => s.weekday), form.sessionCount);
  const branchName = branches.find((b) => b.id === form.branchId)?.name ?? '';
  const norm = normalizeSlots(form.slots);
  const autoName = branchName && norm.startTime ? `${norm.startTime}-${norm.endTime} ${branchName}` : '';
  const draft = { coachIds: form.coachIds, ...norm, startDate: form.startDate, endDate: endDate ?? form.startDate };
  const setSlot = (i: number, patch: Partial<LessonSlot>) => setForm((f) => ({ ...f, slots: f.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const addSlot = () => setForm((f) => {
    const last = f.slots.at(-1);
    // Yeni seans, son seansın saatini alır ve sıradaki güne geçer; aynı güne aynı saat çakışma olurdu.
    return { ...f, slots: [...f.slots, last ? { ...last, weekday: (last.weekday + 1) % 7 } : { weekday: 1, startTime: '17:00', endTime: '18:00' }] };
  });
  const fits = useMemo(() => Object.fromEntries(coaches.map((c) => [c.id, coachFit(c.id, form.branchId, draft, slots, lessons)])), [coaches, form, slots, lessons, endDate]);
  const timeValid = form.slots.every((s) => s.startTime && s.endTime && s.startTime < s.endTime);
  const overlap = slotOverlaps(form.slots);
  const hasHead = form.coachIds.some((id) => form.roles[id] === 'bas');
  const canSave = form.branchId && form.modelId && form.coachIds.length > 0 && hasHead && form.slots.length > 0 && !overlap && endDate && timeValid && form.capacity > 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSave || !endDate || !user) return;
    const name = form.name.trim() || autoName;
    const lessonId = newId();
    // Maaş herkese açık ders kaydına yazılmaz; her antrenörün maaşı ayrı kayıttır, antrenör yalnız kendininkini görür.
    const staff = Object.fromEntries(form.coachIds.map((id) => [id, form.roles[id] ?? 'yardimci']));
    await db.batch([
      { name: 'lessons', id: lessonId, data: {
        clubId, branchId: form.branchId, modelId: form.modelId, coachIds: form.coachIds, staff, name, ...norm, startDate: form.startDate, endDate, sessionCount: form.sessionCount,
        capacity: form.capacity, feeKurus: toKurus(form.fee),
        maxInstallments: form.maxInstallments, interestPercent: form.interestPercent, createdAt: Date.now(),
      } },
      ...form.coachIds.map((id) => ({ name: 'lessonPay', id: `${lessonId}_${id}`, data: { clubId, lessonId, coachId: id, coachIds: [id], coachPayKurus: toKurus(form.pays[id] ?? '') } })),
    ]);
    const notice: Omit<Notice, 'id'> = {
      clubId, senderId: user.id, kind: 'ders', title: 'Yeni ders atandı',
      body: `${name} · ${scheduleLabel(norm)} · ${branchName}`,
      recipientIds: form.coachIds, readBy: [],
    };
    await db.add('notices', notice);
    setForm(empty());
    setMessage(`${name} açıldı, antrenöre bildirim gönderildi.`);
  };

  return (
    <div className="page">
      <header className="page-head"><div><h1>Ders saatleri</h1></div></header>
      {(branches.length === 0 || models.length === 0 || users.every((u) => u.role !== 'coach')) && (
        <section className="card setup-steps" aria-label="Ders açmadan önce yapılacaklar">
          <h2><Info size={18} /> Ders saati açmadan önce</h2>
          <p className="muted">Bir ders saati bir şubeye, bir eğitim modeline ve en az bir antrenöre bağlanır. Eksik olanları ekleyin:</p>
          <ol>
            <li className={branches.length ? 'done' : ''}><span>Şube ekle {branches.length ? `(${branches.length} şube var)` : '(henüz yok)'}</span>{!branches.length && <Link className="button" to="/kulup">Kulüp ayarlarına git <ArrowRight size={15} /></Link>}</li>
            <li className={models.length ? 'done' : ''}><span>Eğitim modeli ekle {models.length ? `(${models.length} model var)` : '(henüz yok)'}</span>{!models.length && <Link className="button" to="/kulup">Kulüp ayarlarına git <ArrowRight size={15} /></Link>}</li>
            <li className={users.some((u) => u.role === 'coach') ? 'done' : ''}><span>Antrenör ekle {users.some((u) => u.role === 'coach') ? '' : '(henüz yok)'}</span>{!users.some((u) => u.role === 'coach') && <Link className="button" to="/personel">Personel ekranına git <ArrowRight size={15} /></Link>}</li>
          </ol>
        </section>
      )}
      <form className="card stack" onSubmit={submit}>
        <h2>Yeni ders saati</h2>
        <div className="form-grid">
          <label>Ders adı<input placeholder={autoName || 'Boşsa saat ve şubeden oluşur'} value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label>Şube *<select required value={form.branchId} onChange={(e) => set('branchId', e.target.value)}><option value="">Seçin</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
          <label>Eğitim modeli *<select required value={form.modelId} onChange={(e) => {
            const model = models.find((m) => m.id === e.target.value);
            setForm((f) => ({ ...f, modelId: e.target.value, capacity: model ? model.perCoach * Math.max(1, f.coachIds.length) : f.capacity }));
          }}><option value="">Seçin</option>{models.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.perCoach} kişi)</option>)}</select></label>
          <label>Başlangıç tarihi<input type="date" required value={form.startDate} onChange={(e) => set('startDate', e.target.value)} /></label>
          <label>Toplam seans<input type="number" min={1} required value={form.sessionCount} onChange={(e) => set('sessionCount', Number(e.target.value))} /></label>
          <label>Kontenjan<input type="number" min={1} required value={form.capacity} onChange={(e) => set('capacity', Number(e.target.value))} /></label>
          <label>Öğrenci aidatı (TL)<input inputMode="decimal" pattern="[0-9₺ ]+([.,][0-9]+)*" title="Örnek: 1.500 veya 1.500,50" required value={form.fee} onChange={(e) => set('fee', e.target.value)} /></label>
          <label>En fazla taksit<input type="number" min={1} max={12} value={form.maxInstallments} onChange={(e) => set('maxInstallments', Number(e.target.value))} /></label>
          <label>Taksit faizi (%)<input type="number" min={0} step="0.01" value={form.interestPercent} onChange={(e) => set('interestPercent', Number(e.target.value))} /></label>
        </div>
        <fieldset className="stack"><legend>Seanslar (gün ve saat) *</legend>
          <p className="muted">Her gün için ayrı saat girebilirsin. Aynı güne sabah ve akşam için iki seans ekle. Aşağıdaki tablodan müsait hücreye tıklayarak da seans eklenir.</p>
          {form.slots.length > 0 && <div className="slot-rows">{form.slots.map((s, i) => (
            <div className="slot-row" key={i}>
              <label>Gün<select value={s.weekday} onChange={(e) => setSlot(i, { weekday: Number(e.target.value) })}>{WEEKDAYS.map((d) => <option key={d.value} value={d.value}>{d.long}</option>)}</select></label>
              <label>Başlangıç<input type="time" required value={s.startTime} onChange={(e) => setSlot(i, { startTime: e.target.value })} /></label>
              <label>Bitiş<input type="time" required value={s.endTime} onChange={(e) => setSlot(i, { endTime: e.target.value })} /></label>
              <button type="button" className="ghost icon" aria-label={`${i + 1}. seansı sil`} onClick={() => setForm((f) => ({ ...f, slots: f.slots.filter((_, j) => j !== i) }))}><Trash2 size={16} /></button>
            </div>
          ))}</div>}
          <div><button type="button" onClick={addSlot}><Plus size={16} /> Seans ekle</button></div>
          {overlap && <p className="error" role="alert">Aynı gündeki iki seansın saatleri çakışıyor.</p>}
        </fieldset>
        <fieldset><legend>Antrenörler, görevleri ve maaşları *</legend>
          <p className="muted">İstediğin kadar antrenör ekle. Baş antrenör görevi yalnız Personel ekranında terfi verilen antrenöre atanır. Her antrenörün maaşı ayrı tutulur.</p>
          <div className="coach-picks staff-picks">{coaches.map((c) => {
            const fit = FIT[fits[c.id] ?? 'musait-degil'];
            const on = form.coachIds.includes(c.id);
            const head = canBeHead(c);
            return (
              <div className="staff-pick" key={c.id}>
                <label className="check">
                  <input type="checkbox" checked={on} onChange={() => setForm((f) => ({ ...f, coachIds: toggle(f.coachIds, c.id), roles: { ...f.roles, [c.id]: f.roles[c.id] ?? (head ? 'bas' : 'yardimci') } }))} />
                  <span>{c.name}</span>
                  {form.branchId && form.slots.length > 0 && <em className={`badge ${fit.cls}`}>{fit.label}</em>}
                </label>
                {on && <>
                  <label>Görev<select value={form.roles[c.id] ?? 'yardimci'} onChange={(e) => setForm((f) => ({ ...f, roles: { ...f.roles, [c.id]: e.target.value as StaffRole } }))}>
                    {(Object.keys(STAFF_LABEL) as StaffRole[]).map((r) => <option key={r} value={r} disabled={r === 'bas' && !head}>{STAFF_LABEL[r]}{r === 'bas' && !head ? ' (terfi gerekli)' : ''}</option>)}
                  </select></label>
                  <label>Maaşı (TL)<input inputMode="decimal" pattern="[0-9₺ ]+([.,][0-9]+)*" title="Örnek: 1.500 veya 1.500,50" value={form.pays[c.id] ?? ''} onChange={(e) => setForm((f) => ({ ...f, pays: { ...f.pays, [c.id]: e.target.value } }))} /></label>
                </>}
              </div>
            );
          })}</div>
          {form.coachIds.length > 0 && !hasHead && <p className="error" role="alert">Derste en az bir baş antrenör olmalı.</p>}
        </fieldset>
        <fieldset><legend>Antrenörün haftası</legend>
          <CoachWeekTable coaches={form.coachIds.length ? coaches.filter((c) => form.coachIds.includes(c.id)) : coaches} branchId={form.branchId} draft={draft} slots={slots} lessons={lessons} onPick={(coachId, weekday, hour) => {
            const coach = coaches.find((c) => c.id === coachId);
            setForm((f) => ({
              ...f, slots: pickSlot(f.slots, weekday, hour),
              coachIds: f.coachIds.includes(coachId) ? f.coachIds : [...f.coachIds, coachId],
              roles: { ...f.roles, [coachId]: f.roles[coachId] ?? (coach && canBeHead(coach) ? 'bas' : 'yardimci') },
            }));
          }} />
        </fieldset>
        {!timeValid && <p className="error" role="alert">Her seansta bitiş saati başlangıçtan sonra olmalı.</p>}
        <div className="form-actions">
          <button className="primary" disabled={!canSave}>Ders saatini aç</button>
          <span className="muted">Otomatik bitiş: {endDate ? dateTr(endDate) : 'seans ekleyin'}</span>
          {message && <span className="ok" role="status">{message}</span>}
        </div>
      </form>
      <section className="card">
        <h2>Açık dersler</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Ders</th><th>Şube</th><th>Gün / saat</th><th>Tarih</th><th>Kontenjan</th><th>Aidat</th><th>Antrenör</th></tr></thead>
          <tbody>{lessons.map((l) => (
            <tr key={l.id}>
              <td>{l.name}</td><td>{branches.find((b) => b.id === l.branchId)?.name}</td><td>{scheduleLabel(l)}</td>
              <td>{dateTr(l.startDate)} – {dateTr(l.endDate)}</td><td>{l.capacity}</td><td>{money(l.feeKurus)}</td>
              <td>{l.coachIds.map((id) => `${users.find((u) => u.id === id)?.name ?? '?'} (${STAFF_LABEL[lessonRole(l, id) ?? 'bas'].toLocaleLowerCase('tr')})`).join(', ')}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
    </div>
  );
}
