import { useRef, useState, type FormEvent } from 'react';
import { CalendarPlus, Eye, EyeOff, Plus, Trash2, Watch } from 'lucide-react';
import { db, useCollection } from '../../lib/store';
import { toIso } from '../../lib/rules';
import { dateTr, STROKE_LABEL } from '../../lib/format';
import { totalMs } from '../../lib/timer';
import { prepareAfterSave } from '../../lib/worker';
import { copyToDay, isShared, lessonFields, planToDrafts, withSharing, workoutLesson, type AiPlanDay, type SetDraft } from '../../lib/aiWorkout';
import { watchScope } from '../../lib/access';
import type { WatchSession, Workout } from '../../lib/types';
import { useCoachData } from './useCoachData';
import { WorkoutNote } from '../WorkoutNote';
import { AiWorkoutSuggest } from './AiWorkoutSuggest';
import { scheduleLabel, slotsOn } from '../../lib/lessonSlots';

const blank = (): SetDraft => ({ name: '', reps: 4, distance: 100, stroke: 'Serbest', min: 2, sec: 0, cs: 0, restMin: 0, restSec: 30 });

export default function WorkoutBuilder() {
  const { user, clubId, lessons: allLessons, students, branchName, roleOf } = useCoachData();
  // Yeni antrenman, atama ve paylaşım yalnız baş antrenör olunan derslerde; yardımcı ve stajyer derslerinin antrenmanlarını okur.
  const lessons = allLessons.filter((l) => roleOf(l.id) === 'bas');
  const workouts = useCollection<Workout>('workouts', { clubId });
  const watch = useCollection<WatchSession>('watchSessions', watchScope(user));
  const [watchOpen, setWatchOpen] = useState('');
  const [title, setTitle] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [date, setDate] = useState(toIso(new Date()));
  const [drafts, setDrafts] = useState<SetDraft[]>([blank()]);
  const [shared, setShared] = useState(true);
  const [status, setStatus] = useState('');
  const [assign, setAssign] = useState<{ id: string; date: string; lessonId: string; shared: boolean } | null>(null);
  const [listStatus, setListStatus] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  if (!user) return null;
  const club = user.accountPlan !== 'trainer';

  const patch = (i: number, change: Partial<SetDraft>) => setDrafts((list) => list.map((d, n) => (n === i ? { ...d, ...change } : d)));
  const num = (i: number, key: keyof SetDraft, label: string, min = 0) => (
    <label>{label}<input type="number" min={min} value={drafts[i][key]} onChange={(e) => patch(i, { [key]: Number(e.target.value) })} /></label>
  );
  const sets = drafts.map((d, i) => ({
    name: d.name.trim() || `Set ${i + 1}`, reps: d.reps, distance: d.distance, stroke: d.stroke,
    intervalMs: d.min * 60000 + d.sec * 1000 + d.cs * 10, restMs: d.restMin * 60000 + d.restSec * 1000,
  }));
  const valid = title.trim() && lessonId && sets.every((s) => s.reps > 0 && s.distance > 0 && s.intervalMs > 0);
  const lessonName = (id: string) => { const l = lessons.find((x) => x.id === id); return l ? `${branchName(l.branchId)} · ${l.name}` : ''; };

  /** Paylaşılan antrenman için dersin velilerine duyuru gider. Gizli antrenmanda kimseye bildirim gitmez. */
  const notifyParents = async (forLesson: string, name: string, day: string) => {
    const recipientIds = [...new Set(students.filter((s) => s.lessonId === forLesson).map((s) => s.parentId))];
    if (recipientIds.length) await db.add('notices', { clubId, senderId: user.id, kind: 'ders', title: 'Yeni antrenman paylaşıldı', body: `${name} · ${dateTr(day)}`, recipientIds, readBy: [] });
    return recipientIds.length;
  };

  const transfer = (day: AiPlanDay, forLesson: string) => {
    setTitle(day.title);
    setLessonId(forLesson);
    setDrafts(planToDrafts(day));
    setStatus('Öneri forma aktarıldı. Gözden geçirip kaydet.');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const share = club && shared;
    await db.add('workouts', { clubId, coachId: user.id, title: title.trim(), date, sets, ...lessonFields(lessonId, share) });
    setTitle('');
    setDrafts([blank()]);
    if (!share) { setStatus(club ? 'Antrenman kaydedildi. Velilerle paylaşılmadı.' : 'Antrenman kaydedildi.'); return; }
    const notified = `${await notifyParents(lessonId, title.trim(), date)} veliye bildirildi.`;
    setStatus(`Antrenman kaydedildi, ${notified}`);
    // Kayıt bitti; menü ayrıca hazırlanır ve hatası antrenmanı etkilemez.
    setStatus(`${await prepareAfterSave(lessonId, [date])} ${notified}`);
  };

  const assignTo = async (w: Workout) => {
    if (!assign?.date || !assign.lessonId) return;
    const share = club && assign.shared;
    await db.add('workouts', copyToDay(w, { date: assign.date, lessonId: assign.lessonId, shared: share }));
    const count = share ? await notifyParents(assign.lessonId, w.title, assign.date) : 0;
    setAssign(null);
    setListStatus(`${w.title} ${dateTr(assign.date)} gününe atandı.${share ? ` ${count} veliye bildirildi.` : ' Velilerle paylaşılmadı.'}`);
  };
  const toggleShare = async (w: Workout) => {
    await db.put('workouts', w.id, withSharing(w, !isShared(w)));
    setListStatus(isShared(w) ? `${w.title} velilerden gizlendi.` : `${w.title} velilerle paylaşıldı.`);
  };

  const inMyLesson = (w: Workout) => { const id = workoutLesson(w); return Boolean(id) && allLessons.some((l) => l.id === id); };
  const mine = workouts.filter((w) => w.coachId === user.id || (user.role === 'coach' && inMyLesson(w))).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  return (
    <div className="page">
      <header className="page-head"><div><h1>Antrenman</h1></div></header>
      {club && lessons.length > 0 && <AiWorkoutSuggest user={user} clubId={clubId} lessons={lessons} students={students} branchName={branchName} onTransfer={transfer} />}
      {lessons.length === 0 && <p className="help-note">Yeni antrenmanı yalnız baş antrenör yazar. Derslerinin antrenmanlarını aşağıda görürsün; kulvar sisteminde hazır antrenmanı kullanabilirsin.</p>}
      {lessons.length > 0 && <form ref={formRef} className="card stack" onSubmit={submit}>
        <h2>Antrenman oluştur</h2>
        <div className="form-grid">
          <label>Antrenman adı<input required value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label>Şube ve ders saati<select required value={lessonId} onChange={(e) => setLessonId(e.target.value)}><option value="">Seçin</option>{lessons.map((l) => <option key={l.id} value={l.id}>{branchName(l.branchId)} · {l.name}</option>)}</select></label>
          <label>Yapılacak gün<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        {(() => {
          // Uyarı, kaydı engellemez: antrenör bilerek ek gün seçebilir.
          const l = lessons.find((x) => x.id === lessonId);
          if (!l || !date || slotsOn(l, new Date(`${date}T12:00:00Z`).getUTCDay()).length) return null;
          return <p className="help-note" role="status">Seçtiğin gün bu dersin günü değil. Ders günleri: {scheduleLabel(l)}.</p>;
        })()}
        {drafts.map((d, i) => (
          <fieldset className="set-card" key={i}>
            <legend>{i + 1}. set</legend>
            <div className="set-grid">
              <label className="wide">Set adı<input value={d.name} onChange={(e) => patch(i, { name: e.target.value })} /></label>
              {num(i, 'reps', 'Tekrar', 1)}
              {num(i, 'distance', 'Mesafe (m)', 1)}
              <label>Stil<select value={d.stroke} onChange={(e) => patch(i, { stroke: e.target.value })}>{Object.values(STROKE_LABEL).map((s) => <option key={s}>{s}</option>)}</select></label>
              {num(i, 'min', 'İnterval dk')}
              {num(i, 'sec', 'İnterval sn')}
              {num(i, 'cs', 'Salise')}
              {num(i, 'restMin', 'Dinlenme dk')}
              {num(i, 'restSec', 'Dinlenme sn')}
            </div>
            {drafts.length > 1 && <button type="button" className="ghost" onClick={() => setDrafts(drafts.filter((_, n) => n !== i))}><Trash2 size={15} />Seti sil</button>}
          </fieldset>
        ))}
        {club && <label className="check"><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /><span>Velilerle paylaş (işaretli değilse veliler bu antrenmanı görmez ve bildirim gitmez)</span></label>}
        <div className="form-actions">
          <button type="button" onClick={() => setDrafts([...drafts, blank()])}><Plus size={16} />Set ekle</button>
          <button className="primary" disabled={!valid}>Antrenmanı kaydet</button>
          <span className="muted">Toplam {Math.round(totalMs(sets) / 60000)} dk · {sets.reduce((s, x) => s + x.reps * x.distance, 0)} m</span>
          {status && <span className="ok" role="status">{status}</span>}
        </div>
      </form>}
      <section className="card stack"><h2>Antrenmanlarım</h2>
        {listStatus && <p className="ok" role="status">{listStatus}</p>}
        <ul className="simple-list">{mine.map((w) => {
          const own = workoutLesson(w);
          const open = assign?.id === w.id;
          const head = w.coachId === user.id || roleOf(own) === 'bas';
          const readings = watch.filter((x) => x.workoutId === w.id);
          const athlete = (id: string) => { const s = students.find((x) => x.id === id); return s ? `${s.firstName} ${s.lastName}` : 'Sporcu'; };
          return (
            <li key={w.id} className="workout-row">
              <span>{w.title}{club && own && !isShared(w) && <span className="badge"> Velilerden gizli</span>}
                <small>{w.sets.length} set · {w.sets.reduce((s, x) => s + x.reps * x.distance, 0)} m{w.date ? ` · ${dateTr(w.date)}` : ''}{own ? ` · ${lessonName(own) || allLessons.find((l) => l.id === own)?.name || ''}` : ''}</small>
                <WorkoutNote text={w.description} /></span>
              <span className="form-actions">
                {head && lessons.length > 0 && <button type="button" onClick={() => setAssign(open ? null : { id: w.id, date: toIso(new Date()), lessonId: own, shared: club && (isShared(w) || !own) })}><CalendarPlus size={16} />Yeni güne ata</button>}
                {readings.length > 0 && <button type="button" aria-expanded={watchOpen === w.id} onClick={() => setWatchOpen(watchOpen === w.id ? '' : w.id)}><Watch size={16} />{readings.length} saat verisi</button>}
                {club && own && head && <button type="button" className="ghost" onClick={() => toggleShare(w)}>{isShared(w) ? <><EyeOff size={16} />Velilerden gizle</> : <><Eye size={16} />Velilerle paylaş</>}</button>}
              </span>
              {watchOpen === w.id && readings.length > 0 && <ul className="plain assign-form" aria-label="Saat verileri">{readings.map((x) => (
                <li key={x.id}><strong>{athlete(x.studentId)}</strong><small className="muted"> · {[x.metrics.avgHr && `Ort. nabız ${x.metrics.avgHr}`, x.metrics.maxHr && `En yüksek ${x.metrics.maxHr}`, x.metrics.avgSpo2 && `Oksijen %${x.metrics.avgSpo2}`, x.metrics.calories && `${x.metrics.calories} kcal`].filter(Boolean).join(' · ')}</small></li>
              ))}</ul>}
              {open && assign && <div className="form-grid assign-form">
                <label>Gün<input type="date" value={assign.date} onChange={(e) => setAssign({ ...assign, date: e.target.value })} /></label>
                <label>Ders<select value={assign.lessonId} onChange={(e) => setAssign({ ...assign, lessonId: e.target.value })}><option value="">Seçin</option>{lessons.map((l) => <option key={l.id} value={l.id}>{branchName(l.branchId)} · {l.name}</option>)}</select></label>
                {club && <label className="check"><input type="checkbox" checked={assign.shared} onChange={(e) => setAssign({ ...assign, shared: e.target.checked })} /><span>Velilerle paylaş</span></label>}
                <div className="form-actions"><button type="button" className="primary" disabled={!assign.date || !assign.lessonId} onClick={() => assignTo(w)}>Ata</button><button type="button" className="ghost" onClick={() => setAssign(null)}>Vazgeç</button></div>
              </div>}
            </li>
          );
        })}</ul>
      </section>
    </div>
  );
}
