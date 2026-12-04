import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lesson, Student } from '../lib/types';
import { approveSeasonMenu, menuDays, prepareSeasonMenu, menuPreparationMessage, workerEnabled, WorkerError, type MenuReview } from '../lib/worker';
import type { Meal } from '../lib/nutrition';
import { dateTr, istanbulDate } from '../lib/format';
import { RefLink } from './SeasonPlan';

export function MealList({ meals, date }: { meals: Meal[]; date: string }) {
  return <ul>{meals.map((m) => <li key={m.when + m.label}>
    <strong>{m.when && `${m.when.slice(0, 10) === date ? m.when.slice(11) : `${dateTr(m.when.slice(0, 10))} ${m.when.slice(11)}`} · `}{m.label}</strong><br />{m.foods.join(', ')}
  </li>)}</ul>;
}

/** Antrenör her günün menüsünü gerekçesiyle görür ve onaylar. Veli onaydan önce menü görmez. */
export function SeasonMenuReview({ lesson, date, students, refresh }: { lesson: Lesson; date: string; students: Student[]; refresh: string }) {
  if (!workerEnabled) return <section className="card stack"><h2>Yapay zekâ beslenme asistanı</h2><p role="status">Beslenme servisi henüz bağlı değil. Yönetici servis bağlantısını etkinleştirdiğinde menü hazırlayıp onaylayabilirsiniz.</p></section>;
  return <section className="card stack"><h2>Yapay zekâ beslenme asistanı · Menü onayı</h2>
    <p>Veli yalnızca onayladığınız menüyü ve yalnızca o gün görür. Antrenman, yük, yarış veya beslenme bilgisi değişirse onay düşer.</p>
    {menuDays(istanbulDate(), date).map((day) => <MenuDay key={`${lesson.id}/${day}`} lesson={lesson} day={day} students={students} refresh={refresh} />)}
  </section>;
}

function MenuDay({ lesson, day, students, refresh }: { lesson: Lesson; day: string; students: Student[]; refresh: string }) {
  const [review, setReview] = useState<MenuReview | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  // Geç gelen eski yanıt yeni bilgilerin yerine geçmez.
  const turn = useRef(0);
  const lessonId = lesson.id;

  const run = useCallback(async (action: () => Promise<MenuReview>, done: string | ((next: MenuReview) => string) = '') => {
    const mine = turn.current += 1;
    const current = () => turn.current === mine;
    setBusy(true);
    setMessage('');
    try {
      const next = await action();
      if (current()) { setReview(next); setMessage(typeof done === 'function' ? done(next) : done); }
    } catch (error) {
      if (!current()) return;
      setMessage((error as Error).message);
      if (error instanceof WorkerError && error.status === 409) {
        const next = await prepareSeasonMenu({ lessonId, date: day }).catch(() => null);
        if (current()) setReview(next);
      }
    } finally {
      if (current()) setBusy(false);
    }
  }, [lessonId, day]);

  useEffect(() => {
    // Kayıtlar art arda yüklenir; hepsi gelince tek istek gönderilir.
    const timer = setTimeout(() => { void run(() => prepareSeasonMenu({ lessonId, date: day })); }, 700);
    setBusy(true);
    return () => { clearTimeout(timer); turn.current += 1; };
  }, [run, lessonId, day, refresh]);

  const name = (id: string) => { const s = students.find((x) => x.id === id); return s ? `${s.firstName} ${s.lastName}` : 'Sporcu'; };
  const ready = review?.children.filter((c) => !c.blocked) ?? [];
  const pending = ready.filter((c) => !c.approved);
  const blocked = review ? review.children.length - ready.length : 0;
  const state = busy ? 'Hazırlanıyor…' : !review ? 'Hazırlanamadı' : !review.needed ? 'Menü gerekmiyor' : pending.length ? `${pending.length} menü onay bekliyor` : ready.length ? 'Onaylandı' : 'Hazır menü yok';
  const tone = !busy && review?.needed && ready.length ? (pending.length ? 'warn' : 'good') : '';

  return <details open>
    <summary>{dateTr(day)} · <em className={`badge ${tone}`}>{state}</em>{!busy && blocked > 0 && <> <em className="badge bad">{blocked} sporcu için menü yok</em></>}</summary>
    <div className="stack">
      {busy && <p role="status">Antrenman ve sporcu bilgileri kontrol ediliyor, menü hazırlanıyor…</p>}
      {review && !review.needed && <p role="status">{review.note || 'Bu tarih için kayıtlı antrenman veya yarış bulunamadı.'}</p>}
      {review?.input && <p>Esas alınan kayıt: {review.input.workouts} antrenman · {review.input.minutes} dakika · Zorluk: {review.input.effort === null ? 'girilmemiş' : `${review.input.effort}/10`}</p>}
      {review?.needed && <>
        <div><p><strong>{review.ai ? 'Yapay zekâ analizi tamamlandı' : 'Kurallı menü · Yapay zekâ analizi kullanılmadı'}</strong></p><h3>Bugün neden bunu yiyor?</h3><p>{review.reason}</p>{review.note && <p className="muted">{review.note}</p>}
          {review.source && <p><q lang="en">{review.quote}</q><br /><RefLink url={`https://pmc.ncbi.nlm.nih.gov/articles/${review.source.id}/`}>{review.source.title}</RefLink> · {review.source.authors} · <RefLink url={review.source.license}>CC BY</RefLink> {review.source.notice}</p>}</div>
        {review.children.map((c) => <article key={c.studentId}>
          <h3>{name(c.studentId)} {c.approved && <em className="badge good">Onaylandı</em>}</h3>
          {c.blocked ? <p className="error">{c.blocked}</p> : c.plan ? <p style={{ whiteSpace: 'pre-line' }}><strong>Diyetisyen planı</strong><br />{c.plan}</p> : <MealList meals={c.meals} date={day} />}
          {c.changes.length > 0 && <p><strong>Beslenme bilgisine göre değişti:</strong> {c.changes.join('; ')}.</p>}
        </article>)}
        <label>Menü seçeneği<select value={review.choice} disabled={busy} onChange={(e) => { const choice = Number(e.target.value); void run(() => prepareSeasonMenu({ lessonId, date: day, choice }), 'Menü değişti. Yeni menüyü kontrol edip onaylayın.'); }}>
          {[0, 1, 2].map((k) => <option key={k} value={k}>Seçenek {k + 1}</option>)}</select></label>
      </>}
      <div className="form-actions">
        {review?.needed && <button className="primary" disabled={busy || !pending.length} onClick={() => void run(() => approveSeasonMenu({ lessonId, date: day, versions: Object.fromEntries(pending.map((c) => [c.studentId, c.version])) }), 'Hazır menüler onaylandı.')}>Hazır menüleri onayla</button>}
        <button disabled={busy} onClick={() => void run(() => prepareSeasonMenu({ lessonId, date: day, retry: true }), menuPreparationMessage)}>{busy ? 'Hazırlanıyor…' : 'Antrenmana göre menü hazırla'}</button>
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  </details>;
}
