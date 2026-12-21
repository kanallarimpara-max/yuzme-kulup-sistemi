import { useMemo, useState } from 'react';
import { ArrowDownToLine, Copy, Lock, Save, Sparkles, Trash2 } from 'lucide-react';
import { db, useCollection, type Row } from '../../lib/store';
import { athleteRecordScope } from '../../lib/access';
import { toIso } from '../../lib/rules';
import { dateTr } from '../../lib/format';
import { useStandards } from '../../lib/useStandards';
import { visibleStandards } from '../../lib/devLock';
import { aiGroupPayload, athleteProfile, STROKES } from '../../lib/sessionAnalysis';
import { aiProgram, workerEnabled, type SessionAiRequest } from '../../lib/worker';
import { lessonMinutes, type AiPlanDay } from '../../lib/aiWorkout';
import { useWatchSummaries } from '../../lib/useWatchSummaries';
import type { Lesson, Student, SwimResult, User } from '../../lib/types';

type Period = NonNullable<SessionAiRequest['period']>;
type AiProgram = Row & { clubId: string; coachId: string; lessonId: string; period: Period; text: string; date: string; days?: AiPlanDay[] };
const PERIOD_LABEL: Record<Period, string> = { gunluk: 'Günlük', haftalik: 'Haftalık', aylik: 'Aylık' };
/** Geçici kilit: öneri isteği gönderilmez, tıklayana geliştirme notu gösterilir. Açmak için false yap. */
const SUGGEST_LOCKED = true;

type Props = {
  user: User; clubId: string; lessons: Lesson[]; students: Student[]; branchName: (id: string) => string;
  /** Seçilen günün setleri "Antrenman oluştur" formuna doldurulur. */
  onTransfer: (day: AiPlanDay, lessonId: string) => void;
};

/** Yapay zekâ antrenman önerisi. Öneri seçilen ders grubunun sporcularına ve dersin süresine göre yapılır. */
export function AiWorkoutSuggest({ user, clubId, lessons, students, branchName, onTransfer }: Props) {
  const results = useCollection<SwimResult>('results', athleteRecordScope(user));
  const programs = useCollection<AiProgram>('aiPrograms', { clubId, eq: ['coachId', user.id] });
  const { standards: allStandards } = useStandards();
  const standards = visibleStandards(user?.role, allStandards);
  const { summaryOf } = useWatchSummaries(user);
  const [lessonId, setLessonId] = useState('');
  const [period, setPeriod] = useState<Period>('gunluk');
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  const [pool, setPool] = useState<'25m' | '50m'>('25m');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [program, setProgram] = useState<{ lessonId: string; period: Period; text: string; days: AiPlanDay[] } | null>(null);

  const lesson = lessons.find((l) => l.id === lessonId) ?? lessons[0];
  const roster = useMemo(() => (lesson ? students.filter((s) => s.lessonId === lesson.id) : []).sort((a, b) => a.firstName.localeCompare(b.firstName, 'tr')), [students, lesson]);
  const season = new Date().getFullYear();
  const profiles = useMemo(() => roster.map((s) => athleteProfile(s, results, standards, season)), [roster, results, standards, season]);
  if (!workerEnabled) return <section className="card"><h2><Sparkles size={18} /> Yapay zekâ antrenman önerisi</h2><p className="muted">Yapay zekâ bu ortamda kapalı.</p></section>;
  if (!lesson) return null;

  const minutes = lessonMinutes(lesson.startTime, lesson.endTime);
  const hasData = profiles.some((p) => p.untested.length < STROKES.length);
  const name = (id: string) => { const s = roster.find((x) => x.id === id); return s ? `${s.firstName} ${s.lastName}` : ''; };
  // Yapay zekâ "Sporcu 3" der; ekranda gerçek adla gösterilir.
  const withNames = (text: string) => text.replace(/Sporcu\s+(\d+)/g, (m, n) => { const p = profiles[Number(n) - 1]; return p ? name(p.studentId) : m; });
  const lessonLabel = (id: string) => { const l = lessons.find((x) => x.id === id); return l ? `${l.startTime}-${l.endTime} · ${l.name}` : 'Silinmiş ders'; };

  const ask = async () => {
    setError(''); setStatus('');
    if (SUGGEST_LOCKED) { setStatus('Bu özellik şu an geliştirilmektedir.'); return; }
    setBusy(true);
    try {
      const r = await aiProgram({ lessonId: lesson.id, task: 'program', period, minutes, daysPerWeek: period === 'gunluk' ? 1 : daysPerWeek, pool, note: note.trim(), group: aiGroupPayload(profiles, summaryOf) });
      setProgram({ lessonId: lesson.id, period, text: withNames(r.text), days: r.plan?.days ?? [] });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (!program) return;
    try {
      await db.add('aiPrograms', { clubId, coachId: user.id, lessonId: program.lessonId, period: program.period, text: program.text.slice(0, 12000), date: toIso(new Date()), ...(program.days.length ? { days: program.days } : {}) });
      setStatus('Öneri kaydedildi.');
    } catch {
      setError('Öneri kaydedilemedi, bağlantını kontrol et.');
    }
  };
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setStatus('Kopyalandı.'); } catch { setError('Kopyalanamadı.'); }
  };
  const transferButtons = (days: AiPlanDay[], forLesson: string) => days.length > 0 && (
    <div className="form-actions">{days.map((d, i) => (
      <button key={i} type="button" onClick={() => onTransfer(d, forLesson)}><ArrowDownToLine size={16} />{days.length > 1 ? `${i + 1}. günü forma aktar` : 'Forma aktar'}</button>
    ))}</div>
  );
  const saved = programs.filter((p) => p.lessonId === lesson.id).sort((a, b) => b.date.localeCompare(a.date));
  const shown = program?.lessonId === lesson.id ? program : null;

  const body = (
    <>
      <h2><Sparkles size={18} /> Yapay zekâ antrenman önerisi</h2>
      <p className="muted">Öneri seçtiğin ders grubunun sporcularına ve dersin süresine göre hazırlanır. Ad ve kimlik gönderilmez.</p>
      <div className="form-grid">
        <label>Ders grubu<select value={lesson.id} onChange={(e) => setLessonId(e.target.value)}>{lessons.map((l) => <option key={l.id} value={l.id}>{l.startTime}-{l.endTime} · {l.name}{branchName(l.branchId) ? ` · ${branchName(l.branchId)}` : ''}</option>)}</select></label>
        <label>Ders süresi<input readOnly value={`${minutes} dk (ders saatinden)`} /></label>
        <label>Havuz<select value={pool} onChange={(e) => setPool(e.target.value as '25m' | '50m')}><option value="25m">25 m</option><option value="50m">50 m</option></select></label>
        {period !== 'gunluk' && <label>Haftada kaç gün<input type="number" min={1} max={7} value={daysPerWeek} onChange={(e) => setDaysPerWeek(Number(e.target.value))} /></label>}
      </div>
      <div className="chips" role="group" aria-label="Öneri süresi">{(Object.keys(PERIOD_LABEL) as Period[]).map((p) => <button key={p} type="button" className={period === p ? 'chip on' : 'chip'} aria-pressed={period === p} onClick={() => setPeriod(p)}>{PERIOD_LABEL[p]}</button>)}</div>
      <label>İsteğin (isteğe bağlı)<textarea maxLength={300} rows={2} placeholder="Örnek: yarışa 2 hafta var, kurbağa dönüşlerine ağırlık ver" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div><button type="button" className="primary" disabled={(!SUGGEST_LOCKED && !hasData) || busy} onClick={ask}>{busy ? 'Öneri hazırlanıyor…' : `${PERIOD_LABEL[period]} antrenman öner`}</button></div>
      {!SUGGEST_LOCKED && !hasData && <p className="muted">Öneri için bu dersteki sporculara derece girilmeli.</p>}
      {period === 'aylik' && <p className="muted">Aylık öneri yol haritasıdır, forma aktarılmaz. Günlük veya haftalık öneri forma aktarılabilir.</p>}
      {shown && <div className="stack">
        <p className="ai-text">{shown.text}</p>
        {transferButtons(shown.days, shown.lessonId)}
        <div className="form-actions"><button type="button" onClick={save}><Save size={16} />Öneriyi kaydet</button><button type="button" onClick={() => copy(shown.text)}><Copy size={16} />Kopyala</button></div>
        <small className="muted">Yapay zekâ önerisidir. Uygulamadan önce sporcuların yaşına ve sağlık durumuna göre gözden geçir.</small>
      </div>}
      {error && <p className="error" role="alert">{error}</p>}
      {status && <p className="ok" role="status">{status}</p>}
      {saved.length > 0 && <div className="stack"><h3>Kayıtlı öneriler · {lessonLabel(lesson.id)}</h3>
        {saved.map((p) => (
          <details key={p.id}><summary>{PERIOD_LABEL[p.period]} öneri · {dateTr(p.date)}</summary>
            <p className="ai-text">{p.text}</p>
            {transferButtons(p.days ?? [], p.lessonId)}
            <div className="form-actions"><button type="button" onClick={() => copy(p.text)}><Copy size={16} />Kopyala</button><button type="button" className="ghost" onClick={() => db.remove('aiPrograms', p.id)}><Trash2 size={15} />Sil</button></div>
          </details>
        ))}
      </div>}
    </>
  );
  if (SUGGEST_LOCKED) return (
    <section className="card locked-feature" aria-label="Yapay zekâ antrenman önerisi">
      <div className="stack locked-content" aria-hidden="true" inert>{body}</div>
      <div className="locked-overlay" role="status"><span className="locked-icon"><Lock size={22} /></span><strong>Yapay zekâ antrenman önerisi</strong><span>Bu özellik şu an geliştirilmektedir.</span></div>
    </section>
  );
  return <section className="card stack">{body}</section>;
}
