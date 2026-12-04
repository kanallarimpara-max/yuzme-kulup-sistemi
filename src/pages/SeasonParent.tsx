import { useEffect, useState, type FormEvent } from 'react';
import { athleteRecordScope } from '../lib/access';
import { dateTr, istanbulDate } from '../lib/format';
import { formatSwimTime, parseSwimTime } from '../lib/rules';
import { dayDiff } from '../lib/season';
import { phaseTarget, raceEvents, sessionPhase } from '../lib/seasonCycle';
import { motivation, newBest, raceSummary } from '../lib/seasonMotivation';
import { useSession } from '../lib/session';
import { db, useCollection, type Row } from '../lib/store';
import type { Lesson, RaceEntry, Student, SwimResult } from '../lib/types';
import { menuLoader, todaySeasonMenu, type MenuState } from '../lib/worker';
import { MonthlyGoal, eventKey, eventLabel, goalIdOf, useAthleteProgress, type Family } from './SeasonAthlete';
import { MealList } from './SeasonMenuReview';
import { RefLink, useTargets } from './SeasonPlan';
import { SeasonRaceGuide } from './SeasonRaceGuide';

const BAG = ['Mayo', 'Bone', 'Gözlük', 'Havlu', 'Terlik', 'Matara', 'Atıştırmalık', 'Lisans'];

/** Velinin sade sezon sayfası: her zaman bugünü gösterir. Veli yalnız çanta ve okul saatlerini girer. */
export function SeasonParent({ child, lesson }: { child: Student; lesson: Lesson }) {
  const { user } = useSession();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  const today = istanbulDate(now);
  const hour = now.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
  const entries = useCollection<RaceEntry>('raceEntries', athleteRecordScope(user));
  const { targets } = useTargets(lesson);
  const progress = useAthleteProgress(child, today);
  const target = phaseTarget(targets, today, hour);
  const phase = target ? sessionPhase(target, today, hour) : null;
  const events = target ? raceEvents(target, entries, child.id, today) : [];
  const month = today.slice(0, 7);

  return <>
    <section className="card stack"><h2>Yarışa hazırlık</h2>
      <p>{raceSummary(phase, target ? dayDiff(target.start, today) : null)}</p>
      {target && <small>{target.title} · {dateTr(target.start)}{target.end !== target.start && ` – ${dateTr(target.end)}`}</small>}</section>
    {events.length > 0 && (phase === 'race' || phase === 'taper' || phase === 'specific') && <SeasonRaceGuide events={events} />}
    <section className="card stack"><h2>{child.firstName} için bugünün sözü</h2>
      <p><strong>{motivation({ name: child.firstName, phase, date: today, streak: progress.streak, pb: newBest(progress.own, month) })}</strong></p>
      <small>Kaygı çocuğun günlük yaşamını etkiliyorsa çocuk psikoloğuna danışın. Mesajlar genel öneridir. <RefLink url="https://pubmed.ncbi.nlm.nih.gov/31185808/">Genç yüzücülerde iç konuşma ve hedef belirleme çalışması</RefLink></small></section>
    <ParentMenu key={today} studentId={child.id} today={today} />
    <ParentProgress child={child} month={month} progress={progress} />
    <FamilyBag child={child} lesson={lesson} />
  </>;
}

export function ParentMenu({ studentId, today }: { studentId: string; today: string }) {
  const [state, setState] = useState<MenuState>({ kind: 'loading' });
  useEffect(() => {
    const loader = menuLoader(() => todaySeasonMenu(studentId), () => istanbulDate(), setState);
    const back = () => { if (document.visibilityState === 'visible') void loader.refresh(); };
    void loader.refresh();
    const timer = setInterval(() => void loader.refresh(), 60000);
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', back);
    return () => { clearInterval(timer); loader.stop(); document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back); };
  }, [studentId, today]);
  const menu = state.kind === 'ready' ? state.menu : null;
  return <section className="card stack"><h2>Onaylı öğün ve yarış atıştırmalıkları · {dateTr(today)}</h2>
    {state.kind === 'loading' ? <p className="muted">Menü yükleniyor…</p> : state.kind === 'error' ? <p role="status">Menü yüklenemedi.</p>
      : !menu ? <p>Antrenörünüz bugün için menüyü henüz onaylamadı. Onaylandığında burada görünecek.</p>
      : <>{menu.plan ? <p style={{ whiteSpace: 'pre-line' }}>{menu.plan}</p> : <MealList meals={menu.meals} date={today} />}
        <small>Etiketleri kontrol edin. Alerji planınız varsa ona uyun.</small></>}
  </section>;
}

function ParentProgress({ child, month, progress }: { child: Student; month: string; progress: ReturnType<typeof useAthleteProgress> }) {
  const { races, events, attended, streak, family } = progress;
  return <section className="card stack"><h2>Aylık gelişim ve kişisel hedef</h2>
    <MonthlyGoal child={child} month={month}/><p>Bu ay {attended} derse katıldı · Son {streak} derse art arda katıldı</p>
    {streak >= 3 && <strong>Rozet · Düzenli katılım</strong>}
    {newBest(races, month) && <strong>Rozet · Yeni kişisel rekor</strong>}
    {events.size === 0 ? <p>Henüz yarış derecesi yok.</p>
      : <ul className="simple-list">{[...events.values()].map((best) => <GoalRow key={eventKey(best)} child={child} best={best} family={family} />)}</ul>}
  </section>;
}
function GoalRow({ child, best, family }: { child: Student; best: SwimResult; family?: Family }) {
  const id = goalIdOf(best);
  const saved = useCollection<Row & { time: string }>(`seasonFamily/${child.id}/goals`, { id }).find((g) => g.id === id);
  const raw = saved?.time ?? (family?.goalEvent === eventKey(best) ? family.goal : '');
  const goal = raw ? parseSwimTime(raw) : null;
  return <li><span>{eventLabel(best)}<small>En iyi yarış {formatSwimTime(best.timeMs)} · {dateTr(best.date)}</small></span>
    <span>{goal ? <>Hedef <strong>{formatSwimTime(goal)}</strong></> : <small>Hedef girilmedi</small>}</span></li>;
}

function FamilyBag({ child, lesson }: { child: Student; lesson: Lesson }) {
  const record = useCollection<Family>('seasonFamily', { id: child.id })[0];
  const [change, setChange] = useState<Partial<Pick<Family, 'kit' | 'school' | 'schoolStart'>>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const values = { ...record, ...change };
  const kit = values.kit ?? [];
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await db.batch([{ name: 'seasonFamily', id: child.id, data: change }]);
      setChange({});
      setMessage('Kaydedildi.');
    } catch {
      setMessage('Kaydedilemedi. Bağlantınızı kontrol edip yeniden deneyin.');
    } finally {
      setBusy(false);
    }
  }
  return <form className="card stack" onSubmit={save}><h2>Yarış çantası ve okul saatleri</h2>
    <fieldset><legend>Çantaya koyulanlar</legend><div className="form-grid">{BAG.map((item) => <label className="check" key={item}>
      <input type="checkbox" checked={kit.includes(item)} onChange={(e) => setChange({ ...change, kit: e.target.checked ? [...kit, item] : kit.filter((x) => x !== item) })} />{item}</label>)}</div></fieldset>
    <div className="form-grid">
      <label>Okul girişi<input type="time" value={values.schoolStart ?? ''} onChange={(e) => setChange({ ...change, schoolStart: e.target.value })} /></label>
      <label>Okul çıkışı<input type="time" value={values.school ?? ''} onChange={(e) => setChange({ ...change, school: e.target.value })} /></label>
    </div>
    {values.school && values.school >= lesson.startTime && <p role="status">Okul çıkışı, {lesson.startTime} dersiyle çakışıyor. Antrenörle konuşun.</p>}
    <button className="primary" disabled={busy || !Object.keys(change).length}>Kaydet</button>{message && <p role="status">{message}</p>}
  </form>;
}
