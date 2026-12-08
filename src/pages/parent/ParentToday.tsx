import { useState } from 'react';
import { Link } from 'react-router-dom';
import { db, useCollection } from '../../lib/store';
import { enrollmentScope, noticeScope, studentScope } from '../../lib/access';
import { paymentSummary } from '../../lib/rules';
import { dateTr, istanbulDate, money, setSummary } from '../../lib/format';
import { nextLessonDate } from '../../lib/parentToday';
import { slotsOn } from '../../lib/lessonSlots';
import { usePeople } from '../../lib/people';
import type { Enrollment, Lesson, Notice, RaceEntry, Renewal, Student, User, Workout } from '../../lib/types';

const dayLabel = (iso: string, today: string) => {
  if (iso === today) return 'Bugün';
  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  if (iso === tomorrow.toISOString().slice(0, 10)) return 'Yarın';
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
};

/** Veli açılış paneli: sıradaki dersler, cevap bekleyenler, son antrenman ve duyurular. */
export default function ParentToday({ user }: { user: User }) {
  const clubId = user.clubId ?? '';
  const students = useCollection<Student>('students', studentScope(user));
  const mine = students.filter((s) => s.parentId === user.id);
  const lessons = useCollection<Lesson>('lessons', { clubId });
  const enrollments = useCollection<Enrollment>('enrollments', enrollmentScope(user));
  const own = { clubId, eq: ['parentId', user.id] as [string, string] };
  const renewals = useCollection<Renewal>('renewals', own);
  const raceEntries = useCollection<RaceEntry>('raceEntries', own);
  const lessonIds = [...new Set(mine.map((s) => s.lessonId))].sort();
  const workouts = useCollection<Workout>('workouts', lessonIds.length ? { clubId, within: ['lessonId', lessonIds] } : { skip: true });
  const notices = useCollection<Notice>('notices', noticeScope(user));
  const coaches = usePeople(user, mine.map((s) => s.coachId));
  const [error, setError] = useState('');

  const now = new Date();
  const today = istanbulDate(now);
  const nowTime = now.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false });
  const soonEnd = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);
  const programs = raceEntries.filter((e) => e.endDate >= today && e.events.length > 0).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const answer = (s: Student, status: Renewal['status']) => db.put('renewals', s.id, { clubId, studentId: s.id, parentId: user.id, lessonId: s.lessonId, status, updatedAt: Date.now(), updatedBy: user.id })
    .catch(() => setError('Yanıt kaydedilemedi.'));
  const rsvp = (e: RaceEntry, value: RaceEntry['rsvp']) => db.update('raceEntries', e.id, { rsvp: value, rsvpAt: Date.now() }).catch(() => setError('Yanıt kaydedilemedi.'));

  const renewalsDue = mine.flatMap((s) => {
    const lesson = lessons.find((l) => l.id === s.lessonId);
    return lesson && lesson.endDate >= today && lesson.endDate <= soonEnd ? [{ s, lesson, r: renewals.find((x) => x.studentId === s.id && x.lessonId === s.lessonId) }] : [];
  });
  const dues = mine.flatMap((s) => {
    const plan = enrollments.find((e) => e.studentId === s.id);
    const next = plan ? paymentSummary(plan.installments, today).next : null;
    return next && next.dueDate <= soonEnd ? [{ s, next }] : [];
  });
  const latest = [...workouts].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))[0];
  const recent = [...notices].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)).slice(0, 3);
  const pending = programs.filter((e) => e.rsvp === 'bekliyor').length + renewalsDue.filter((x) => !x.r).length;

  if (mine.length === 0) return <section className="card"><p className="muted">Kaydınız tamamlandığında sporcunuzun dersleri burada görünür.</p></section>;

  return (
    <div className="stack">
      {error && <p className="error" role="alert">{error}</p>}
      <section className="card stack">
        <h2>Sıradaki dersler</h2>
        <ul className="rows">{mine.map((s) => {
          const lesson = lessons.find((l) => l.id === s.lessonId);
          const next = lesson ? nextLessonDate(lesson, today, nowTime) : null;
          return <li key={s.id}>
            <strong>{next ? dayLabel(next, today) : '—'}</strong>
            <span>{s.firstName}<small>{lesson ? `${lesson.name} · ${(next ? slotsOn(lesson, new Date(`${next}T12:00:00Z`).getUTCDay()).filter((x) => next !== today || x.endTime > nowTime) : []).map((x) => `${x.startTime}–${x.endTime}`).join(' + ') || `${lesson.startTime}–${lesson.endTime}`}` : 'Ders bilgisi yok'}{coaches.find((u) => u.id === s.coachId)?.name ? ` · ${coaches.find((u) => u.id === s.coachId)!.name}` : ''}</small></span>
            <em>{next ? dateTr(next) : 'Dönem bitti'}</em>
          </li>;
        })}</ul>
      </section>

      <section className="card stack">
        <h2>Cevap bekleyenler{pending > 0 && <em className="badge warn" style={{ marginLeft: 8 }}>{pending}</em>}</h2>
        {programs.length === 0 && renewalsDue.length === 0 && dues.length === 0 && <p className="muted">Şu an senden beklenen bir şey yok.</p>}
        {programs.map((e) => <article key={e.id} className="race-card">
          <div className="lap-head"><strong>{e.studentName} · {e.meetTitle}</strong><small>{dateTr(e.startDate)}{e.endDate !== e.startDate ? ` – ${dateTr(e.endDate)}` : ''}{e.meetTime ? ` · Buluşma: ${e.meetTime}` : ''}{e.meetPlace ? ` · ${e.meetPlace}` : ''}</small></div>
          <ul className="plain race-events">{e.events.map((ev) => <li key={`${ev.no}-${ev.heat}`}><strong>{ev.no}. {ev.name}</strong><small>Seri {ev.heat}/{ev.heats}{ev.lane !== null ? ` · Kulvar ${ev.lane}` : ''}{ev.date ? ` · ${dateTr(ev.date)}` : ''}</small></li>)}</ul>
          <div className="race-tools"><span>Yarışa katılım: <em className={`badge ${e.rsvp === 'katiliyor' ? 'good' : e.rsvp === 'katilmiyor' ? 'bad' : 'warn'}`}>{e.rsvp === 'katiliyor' ? 'Katılıyor' : e.rsvp === 'katilmiyor' ? 'Katılmıyor' : 'Yanıt bekleniyor'}</em></span>
            <span className="form-actions"><button className={e.rsvp === 'katiliyor' ? 'primary' : ''} onClick={() => rsvp(e, 'katiliyor')}>Katılacak</button><button className={e.rsvp === 'katilmiyor' ? 'primary' : ''} onClick={() => rsvp(e, 'katilmiyor')}>Katılmayacak</button></span></div>
        </article>)}
        {renewalsDue.map(({ s, lesson, r }) => <div key={s.id} className="help-note renew-box"><span>Dönem {dateTr(lesson.endDate)} tarihinde bitiyor. {s.firstName} gelecek dönem devam edecek mi?</span>
          <span className="form-actions"><button className={r?.status === 'devam' ? 'primary' : ''} onClick={() => answer(s, 'devam')}>Evet, devam edecek</button><button className={r?.status === 'ayrilacak' ? 'primary' : ''} onClick={() => answer(s, 'ayrilacak')}>Hayır</button></span></div>)}
        {dues.map(({ s, next }) => <p key={s.id} className={next.dueDate < today ? 'help-note' : 'muted'}>{s.firstName}: {next.dueDate < today ? 'gecikmiş' : 'yaklaşan'} taksit {dateTr(next.dueDate)} · {money(next.amountKurus)} · <Link to="/sporcularim">Ödeme ayrıntısı</Link></p>)}
      </section>

      <div className="two-col">
        <section className="card stack">
          <h2>Son paylaşılan antrenman</h2>
          {latest ? <p><strong>{latest.title}</strong><br /><small className="muted">{latest.date ? dateTr(latest.date) : ''} · {setSummary(latest.sets)}</small></p> : <p className="muted">Henüz paylaşılan antrenman yok.</p>}
          <div className="form-actions"><Link className="button" to="/sporcularim">Antrenmanlar</Link><Link className="button" to="/antrenman-degerleri">Saat verisi yükle</Link></div>
        </section>
        <section className="card stack">
          <h2>Son duyurular</h2>
          {recent.length === 0 ? <p className="muted">Duyuru yok.</p> : <ul className="simple-list">{recent.map((n) => <li key={n.id}><span>{n.title}<small>{n.createdAt ? dateTr(istanbulDate(new Date(n.createdAt))) : ''}</small></span></li>)}</ul>}
          <div><Link className="button" to="/duyurular">Tüm duyurular</Link></div>
        </section>
      </div>
    </div>
  );
}
