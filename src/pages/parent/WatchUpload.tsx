import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, Upload, Watch } from 'lucide-react';
import { db, listOnce, useCollection } from '../../lib/store';
import { dateTr, istanbulDate } from '../../lib/format';
import { cleanMetrics, distanceMismatch, formatMetricInput, parseMetricInput, watchSessionId, workoutDistance, type MetricKey } from '../../lib/watch';
import { prepareWatchRequest } from '../../lib/watchPdf';
import { readWatch, workerEnabled } from '../../lib/worker';
import type { Student, User, WatchMetrics, WatchSession, Workout } from '../../lib/types';

const CONSENT_VERSION = 1;
const CONSENT_TEXT = 'Çocuğumun saatinden alınan nabız ve oksijen verisinin kulüp antrenörüyle paylaşılmasına ve adsız olarak yapay zekâ ile değerlendirilmesine izin veriyorum.';

type Field = MetricKey;
const FIELDS: [Field, string][] = [
  ['avgHr', 'Ortalama nabız'], ['maxHr', 'En yüksek nabız'], ['minHr', 'En düşük nabız'],
  ['avgSpo2', 'Ortalama oksijen (%)'], ['minSpo2', 'En düşük oksijen (%)'], ['calories', 'Kalori (kcal)'],
  ['durationSec', 'Süre (dk)'], ['distanceM', 'Saatin mesafesi (m)'], ['avgStrokeRate', 'Kulaç / dk'], ['swolf', 'SWOLF'], ['poolLengthM', 'Havuz (m)'],
];
// Form yazıyı olduğu gibi tutar ("97," yazılırken virgül kaybolmaz); sayıya kayıtta çevrilir.
type Draft = { read: WatchMetrics; inputs: Partial<Record<Field, string>>; source: WatchSession['source'] };
const draftOf = (read: WatchMetrics, source: WatchSession['source']): Draft => ({ read, source, inputs: Object.fromEntries(FIELDS.map(([k]) => [k, formatMetricInput(k, read[k])])) });
const metricsOf = (d: Draft): WatchMetrics => ({ ...(d.read.laps ? { laps: d.read.laps } : {}), ...(d.read.device ? { device: d.read.device } : {}), ...Object.fromEntries(FIELDS.flatMap(([k]) => { const n = parseMetricInput(k, d.inputs[k] ?? ''); return n === undefined ? [] : [[k, n]]; })) });

/** Velinin akıllı saat PDF'ini yüklediği bölüm. PDF tarayıcıda okunur, hiçbir yere yüklenmez. */
export function WatchUpload({ user, students, workouts }: { user: User; students: Student[]; workouts: Workout[] }) {
  const sessions = useCollection<WatchSession>('watchSessions', { clubId: user.clubId, eq: ['parentId', user.id] });
  const [consent, setConsent] = useState<boolean | null>(null);
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [date, setDate] = useState(istanbulDate());
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [replace, setReplace] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let live = true;
    db.get('healthConsents', user.id).then((c) => live && setConsent(Boolean(c))).catch(() => live && setConsent(false));
    return () => { live = false; };
  }, [user.id]);

  const student = students.find((s) => s.id === studentId) ?? students[0];
  if (!student || consent === null) return null;
  const workout = workouts.find((w) => w.lessonId === student.lessonId && w.date === date);
  const plan = workout ? workoutDistance(workout) : 0;
  const mine = sessions.filter((s) => s.studentId === student.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  const reset = () => { setDraft(null); setReplace(false); setFile(null); };

  const giveConsent = async () => {
    setError('');
    try { await db.put('healthConsents', user.id, { at: istanbulDate(), version: CONSENT_VERSION }); setConsent(true); } catch { setError('Onay kaydedilemedi.'); }
  };
  const withdraw = async () => {
    setError('');
    try {
      // Önce kayıtlar silinir; yarıda kalırsa onay durur ve veli yeniden deneyebilir.
      // Ekrandaki liste henüz yüklenmemiş olabilir; kulüp filtresi olmadan güncel liste okunur.
      const fresh = await listOnce<WatchSession>(db, 'watchSessions', { eq: ['parentId', user.id] });
      for (const id of new Set([...fresh, ...sessions].map((s) => s.id))) await db.remove('watchSessions', id);
      await db.remove('healthConsents', user.id);
      setConsent(false); reset(); setStatus('Onay geri çekildi, saat verileri silindi.');
    } catch { setError('Silme tamamlanamadı. Yeniden deneyin.'); }
  };

  const read = async () => {
    if (!file) return;
    setBusy(true); setError(''); setStatus(''); setReplace(false);
    try {
      const names = students.flatMap((s) => [s.firstName, s.lastName]).concat(user.name);
      const prepared = await prepareWatchRequest(file, names);
      const r = await readWatch({ text: prepared.text });
      setDraft(draftOf(r.metrics, prepared.ocr ? 'resim' : 'metin'));
    } catch (err) {
      setDraft(draftOf({}, 'metin'));
      setError(`${(err as Error).message || 'Bu dosyadan veri okunamadı.'} Değerleri elle girebilirsin.`);
    } finally { setBusy(false); }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const id = watchSessionId(student.id, date);
    if (sessions.some((s) => s.id === id) && !replace) { setReplace(true); return; }
    const metrics = cleanMetrics(metricsOf(draft));
    if (!Object.keys(metrics).some((k) => k !== 'device' && k !== 'laps')) { setError('En az bir değer girin.'); return; }
    const edited = FIELDS.some(([k]) => metrics[k] !== draft.read[k]);
    try {
      await db.put('watchSessions', id, {
        clubId: student.clubId, studentId: student.id, parentId: user.id, coachId: student.coachId, lessonId: student.lessonId, date,
        ...(workout ? { workoutId: workout.id } : {}), metrics, source: draft.source, edited,
      });
      reset(); setError(''); setStatus(`${student.firstName} için ${dateTr(date)} saat verisi kaydedildi.`);
    } catch { setError('Kaydedilemedi, bağlantını kontrol et.'); }
  };

  return (
    <section className="card stack" aria-labelledby="saat-baslik">
      <h2 id="saat-baslik"><Watch size={18} /> Akıllı saat verisi</h2>
      {!consent ? <>
        <p className="muted">Saatin verdiği antrenman PDF'ini yüklersen nabız ve oksijen değerleri antrenörün analizlerine eklenir. PDF'in kendisi saklanmaz, yalnız okunan sayılar kaydedilir.</p>
        <label className="check"><input type="checkbox" onChange={(e) => e.target.checked && giveConsent()} /><span>{CONSENT_TEXT}</span></label>
      </> : <>
        <div className="form-grid">
          {students.length > 1 && <label>Sporcu<select value={student.id} onChange={(e) => { setStudentId(e.target.value); reset(); }}>{students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>}
          <label>Antrenman günü<input type="date" max={istanbulDate()} value={date} onChange={(e) => { setDate(e.target.value); setReplace(false); }} /></label>
          <label>Saat PDF'i<input type="file" accept="application/pdf,.pdf" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setDraft(null); }} /></label>
        </div>
        <p className="muted">{workout ? `Antrenman: ${workout.title} · ${plan} m. Mesafe ve set süreleri bu antrenmandan alınır.` : 'Bu güne paylaşılmış antrenman yok; kayıt gün ve derse bağlanır.'}</p>
        <small className="muted">Resim olarak kaydedilmiş PDF'lerde yazı bu cihazda tanınır; ilk seferde tanıma dosyaları iner ve birkaç saniye sürebilir. Yapay zekâya yalnız adı silinmiş yazı gider.</small>
        <div className="form-actions">
          <button type="button" className="primary" disabled={!file || busy || !workerEnabled} onClick={read}><Upload size={16} />{busy ? 'Okunuyor…' : 'PDF\'i oku'}</button>
          <button type="button" onClick={() => { setDraft(draftOf({}, 'metin')); setError(''); }}>Elle gir</button>
        </div>
        {draft && <form className="stack" onSubmit={save}>
          <h3>Değerleri kontrol et</h3>
          <div className="form-grid">{FIELDS.map(([key, label]) => (
            <label key={key}>{label}<input inputMode="decimal" value={draft.inputs[key] ?? ''} aria-invalid={Boolean(draft.inputs[key]?.trim()) && parseMetricInput(key, draft.inputs[key]!) === undefined} onChange={(e) => setDraft({ ...draft, inputs: { ...draft.inputs, [key]: e.target.value } })} /></label>
          ))}</div>
          {draft.read.laps?.length ? <small className="muted">{draft.read.laps.length} tur okundu{draft.read.device ? ` · ${draft.read.device}` : ''}.</small> : null}
          {distanceMismatch(metricsOf(draft).distanceM, plan) && <p className="help-note">Saatin mesafesi ({metricsOf(draft).distanceM} m) antrenmandan ({plan} m) çok farklı. Doğru günü seçtiğini kontrol et; analizde antrenmanın mesafesi kullanılır.</p>}
          {replace && <p className="help-note">Bu güne ait kayıt var. Kaydet'e yeniden basarsan eskisinin yerine geçer.</p>}
          <div className="form-actions"><button className="primary">{replace ? 'Evet, değiştir' : 'Kaydet'}</button><button type="button" className="ghost" onClick={reset}>Vazgeç</button></div>
        </form>}
        {error && <p className="error" role="alert">{error}</p>}
        {status && <p className="ok" role="status">{status}</p>}
        {mine.length > 0 && <ul className="simple-list" aria-label="Son saat kayıtları">{mine.map((s) => (
          <li key={s.id}><span>{dateTr(s.date)}<small>{[s.metrics.avgHr && `Ort. nabız ${s.metrics.avgHr}`, s.metrics.maxHr && `En yüksek ${s.metrics.maxHr}`, s.metrics.avgSpo2 && `Oksijen %${s.metrics.avgSpo2}`].filter(Boolean).join(' · ') || 'Değer var'}</small></span>
            <button type="button" className="ghost" onClick={() => db.remove('watchSessions', s.id).catch(() => setError('Silinemedi.'))}><Trash2 size={15} />Sil</button></li>
        ))}</ul>}
        <details><summary>Onayı geri çek</summary><p className="muted">Bütün saat verileri silinir ve yeni yükleme yapılamaz.</p><button type="button" className="ghost" onClick={withdraw}>Onayı geri çek ve verileri sil</button></details>
      </>}
      {!consent && error && <p className="error" role="alert">{error}</p>}
      {!consent && status && <p className="ok" role="status">{status}</p>}
    </section>
  );
}
