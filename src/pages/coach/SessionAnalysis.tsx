import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { db, useCollection } from '../../lib/store';
import { athleteRecordScope } from '../../lib/access';
import { formatSwimTime, lessonsAt } from '../../lib/rules';
import { dateTr, istanbulDate, STROKE_LABEL } from '../../lib/format';
import { useStandards } from '../../lib/useStandards';
import { standardsHidden, visibleStandards } from '../../lib/devLock';
import { aiGroupPayload, athleteProfile, groupSummary, STROKES, type EventBest } from '../../lib/sessionAnalysis';
import { aiSession, workerEnabled } from '../../lib/worker';
import type { SwimResult } from '../../lib/types';

type SavedAnalysis = { id: string; clubId: string; lessonId: string; text: string; at: number; by: string };
import { useCoachData } from './useCoachData';
import { useWatchSummaries } from '../../lib/useWatchSummaries';


const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}%${Math.abs(n).toLocaleString('tr-TR')}`;
const tone = (n: number | null) => (n === null ? '' : n <= 0 ? 'good' : n <= 8 ? 'warn' : 'bad');

function Cell({ best, kind }: { best: EventBest | null; kind: string }) {
  if (!best) return null;
  return (
    <div className="analysis-cell">
      <small>{kind} · {best.distance} m</small>
      <strong>{formatSwimTime(best.bestMs)}</strong>
      {best.gapPercent !== null && <span className={`badge ${tone(best.gapPercent)}`} title={best.basis === 'baraj' ? 'Katılım barajına uzaklık' : 'Kendi serbestine göre beklenen süreye uzaklık'}>{pct(best.gapPercent)}{best.basis === 'serbest' ? ' S' : ''}</span>}
    </div>
  );
}

export default function SessionAnalysis() {
  const { user, clubId, lessons, students, branchName, roleOf } = useCoachData();
  const saved = useCollection<SavedAnalysis>('sessionAnalyses', clubId ? { clubId } : { skip: true });
  const results = useCollection<SwimResult>('results', athleteRecordScope(user));
  const { standards: allStandards } = useStandards();
  const standards = visibleStandards(user?.role, allStandards);
  const { summaryOf } = useWatchSummaries(user);
  const [now, setNow] = useState(() => new Date());
  const [picked, setPicked] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [analysisText, setAnalysisText] = useState({ lessonId: '', text: '' });
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const { todays, actives, time } = lessonsAt(lessons, now);
  const auto = actives[0] ?? todays.find((l) => l.startTime > time) ?? todays[0] ?? lessons[0];
  const lesson = lessons.find((l) => l.id === picked) ?? auto;
  const roster = useMemo(() => (lesson ? students.filter((s) => s.lessonId === lesson.id) : []).sort((a, b) => a.firstName.localeCompare(b.firstName, 'tr')), [students, lesson]);
  const season = now.getFullYear();
  const profiles = useMemo(() => roster.map((s) => athleteProfile(s, results, standards, season)), [roster, results, standards, season]);
  const group = useMemo(() => groupSummary(profiles), [profiles]);
  if (!user) return null;

  if (!lesson) return <div className="page"><h1>Ders analizi</h1><section className="card"><p className="muted">Size atanmış ders yok.</p></section></div>;
  const state = actives.some((l) => l.id === lesson.id) ? 'Şu an aktif ders' : todays.some((l) => l.id === lesson.id) ? 'Bugünkü ders' : 'Seçili ders';
  const hasData = profiles.some((p) => p.untested.length < STROKES.length);
  const name = (id: string) => { const s = roster.find((x) => x.id === id); return s ? `${s.firstName} ${s.lastName}` : ''; };
  // Yapay zekâ "Sporcu 3" der; ekranda gerçek adla gösterilir.
  const withNames = (text: string) => text.replace(/Sporcu\s+(\d+)/g, (m, n) => { const p = profiles[Number(n) - 1]; return p ? name(p.studentId) : m; });

  const ask = async () => {
    setBusy(true);
    setError('');
    try {
      const text = await aiSession({ lessonId: lesson.id, task: 'analiz', group: aiGroupPayload(profiles, summaryOf) });
      setAnalysisText({ lessonId: lesson.id, text });
      // Metin "Sporcu N" biçiminde, adsız saklanır; yardımcı ve stajyer bu kaydı okur.
      if (user.role === 'coach') await db.put('sessionAnalyses', lesson.id, { clubId, lessonId: lesson.id, text, at: Date.now(), by: user.id }).catch(() => setError('Analiz kaydedilemedi; yalnız bu ekranda görünür.'));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const record = saved.find((a) => a.lessonId === lesson.id);
  const shownAnalysis = analysisText.lessonId === lesson.id ? withNames(analysisText.text) : record ? withNames(record.text) : '';
  const canRun = roleOf(lesson.id) === 'bas';

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Ders analizi</h1><p className="page-meta">{state}</p></div>
        <label>Ders<select value={lesson.id} onChange={(e) => setPicked(e.target.value)}>{lessons.map((l) => <option key={l.id} value={l.id}>{l.startTime}-{l.endTime} · {l.name}{branchName(l.branchId) ? ` · ${branchName(l.branchId)}` : ''}</option>)}</select></label>
      </header>
      <section className="stats">
        <article><span>Sporcu</span><strong>{roster.length}</strong></article>
        <article><span>En güçlü stil</span><strong>{group.strongest ? STROKE_LABEL[group.strongest] : '—'}</strong></article>
        <article><span>En eksik stil</span><strong>{group.weakest ? STROKE_LABEL[group.weakest] : '—'}</strong></article>
        <article><span>Derecesi olmayan</span><strong>{group.noData}</strong></article>
      </section>

      <section className="card stack">
        <h2>Grubun stilleri</h2>
        <p className="muted">{standardsHidden(user?.role) ? 'Yüzde, sporcunun kendi serbestine göre beklenen süreye uzaklıktır (S).' : 'Yüzde, yaşa uygun katılım barajına uzaklıktır; eksi değer barajı geçtiğini gösterir. Baraj olmayan yaşta sporcunun kendi serbestine göre hesaplanır (S).'} Yarış derecesi yoksa antrenman derecesi kullanılır.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Stil</th><th>Ortalama</th><th>Ölçülen</th><th>Hiç ölçülmeyen</th></tr></thead>
          <tbody>{group.strokes.map((s) => (
            <tr key={s.stroke}><td>{STROKE_LABEL[s.stroke]}{s.stroke === group.strongest && <span className="badge good"> güçlü</span>}{s.stroke === group.weakest && <span className="badge bad"> eksik</span>}</td>
              <td>{s.average === null ? '—' : <span className={`badge ${tone(s.average)}`}>{pct(s.average)}</span>}</td><td>{s.measured}</td><td>{s.missing}</td></tr>
          ))}</tbody>
        </table></div>
      </section>

      <section className="card stack">
        <h2>Sporcular</h2>
        {roster.length === 0 ? <p className="muted">Bu derste öğrenci yok.</p> : <div className="table-wrap"><table className="analysis-table">
          <thead><tr><th>Sporcu</th><th>Güçlü</th><th>Eksik</th>{STROKES.map((s) => <th key={s}>{STROKE_LABEL[s]}</th>)}<th>Antrenman / yarış</th><th>Ort. nabız (30 gün)</th></tr></thead>
          <tbody>{profiles.map((p) => (
            <tr key={p.studentId}>
              <td><strong>{name(p.studentId)}</strong><small className="muted"> {p.age} yaş</small></td>
              <td>{p.strongest ? STROKE_LABEL[p.strongest] : '—'}</td>
              <td>{p.weakest ? STROKE_LABEL[p.weakest] : p.untested.length === STROKES.length ? 'Derece yok' : '—'}</td>
              {p.strokes.map((s) => <td key={s.stroke}>{!s.race && !s.training ? <span className="muted">Ölçülmedi</span> : <><Cell best={s.race} kind="Yarış" /><Cell best={s.training} kind="Antrenman" /></>}</td>)}
              <td>{p.raceTrainingGap === null ? '—' : `%${p.raceTrainingGap.toLocaleString('tr-TR')} yavaş`}</td>
              <td>{(() => { const w = summaryOf(p.studentId); return w?.avgHr ? <>{w.avgHr.toLocaleString('tr-TR')}<small className="muted"> {w.sessions} kayıt</small></> : '—'; })()}</td>
            </tr>
          ))}</tbody>
        </table></div>}
      </section>

      {!workerEnabled ? <section className="card"><p className="muted">Yapay zekâ bu ortamda kapalı.</p></section> : <section className="card stack">
        <h2><Sparkles size={18} /> Yapay zekâ analizi</h2>
        <p className="muted">Bu dersin sporcularını stil stil değerlendirir. Ad ve kimlik gönderilmez.</p>
        {canRun ? <div><button className="primary" disabled={!hasData || busy} onClick={ask}>{busy ? 'Analiz ediliyor…' : 'Dersi analiz et'}</button></div>
          : <p className="muted">Ders analizini yalnız baş antrenör başlatır. Yapılan son analiz aşağıda görünür.</p>}
        {canRun && !hasData && <p className="muted">Analiz için bu dersteki sporculara derece girilmeli.</p>}
        {!shownAnalysis && !canRun && <p className="muted">Bu ders için henüz analiz yapılmadı.</p>}
        {record && analysisText.lessonId !== lesson.id && <small className="muted">Son analiz: {dateTr(istanbulDate(new Date(record.at)))}</small>}
        {shownAnalysis && <div><p className="ai-text">{shownAnalysis}</p><small className="muted">Yapay zekâ önerisidir, antrenör değerlendirmesinin yerini tutmaz.</small></div>}
        {user.role === 'coach' && <p className="muted">Antrenman önerisi artık <Link to="/antrenman">Antrenman</Link> sayfasında. Oradan forma aktarabilirsin.</p>}
      </section>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
