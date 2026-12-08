import { useMemo, useState } from 'react';
import { CalendarCog, CalendarPlus, CalendarX, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useSession } from '../lib/session';
import { db, useCollection } from '../lib/store';
import { toIso } from '../lib/rules';
import { useRaceCalendar } from '../lib/useRaceCalendar';
import { SHORT_RACE_DAYS, defaultPick, pickedFields, raceOn, rangeDays, rangeText } from '../lib/raceDays';
import type { CalendarEvent } from '../lib/tyfCalendar';
import type { ClubRace } from '../lib/types';

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const titleCase = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/(^|[\s(,-])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('tr-TR'))
  .replace(/ (Ve|İle|De) /g, (w) => w.toLocaleLowerCase('tr-TR')).replace(/\b(Tyf|Eyof|Comen)\b/g, (w) => w.toLocaleUpperCase('tr-TR'));
const monthKey = (iso: string) => iso.slice(0, 7);
const monthLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
const shiftMonth = (key: string, by: number) => {
  const d = new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
type Race = Pick<ClubRace, 'title' | 'dateText' | 'startDate' | 'endDate' | 'pool' | 'category' | 'place' | 'days' | 'windowStart' | 'windowEnd'> & { id: string };
/** Gün seçimi açık olan yarış: federasyon aralığı ve şimdilik seçilen günler. */
type Picking = { eventId: string; start: string; end: string; days: string[]; event?: CalendarEvent };
const WEEKDAY = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const weekday = (iso: string) => WEEKDAY[new Date(`${iso}T12:00:00Z`).getUTCDay()];

/** Ay görünümü: kulüp takvimindeki yarış günleri işaretlenir. */
function MonthGrid({ month, races, today, onMonth }: { month: string; races: Race[]; today: string; onMonth: (m: string) => void }) {
  const first = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  return (
    <section className="card stack">
      <div className="cal-head">
        <button aria-label="Önceki ay" onClick={() => onMonth(shiftMonth(month, -1))}><ChevronLeft size={18} /></button>
        <h2>{monthLabel(month)}</h2>
        <button aria-label="Sonraki ay" onClick={() => onMonth(shiftMonth(month, 1))}><ChevronRight size={18} /></button>
      </div>
      <div className="cal-grid" role="grid" aria-label={`${monthLabel(month)} yarış takvimi`}>
        {DAYS.map((d) => <span key={d} className="cal-day-name">{d}</span>)}
        {cells.map((day, i) => {
          if (!day) return <span key={`b${i}`} />;
          const on = races.filter((r) => raceOn(r, day));
          return (
            <span key={day} className={`cal-cell${on.length ? ' has-race' : ''}${day === today ? ' today' : ''}`} title={on.map((r) => titleCase(r.title)).join('\n') || undefined}>
              {Number(day.slice(8))}
            </span>
          );
        })}
      </div>
    </section>
  );
}

/** Federasyonun verdiği aralıktan yarışın yapılacağı günler seçilir. */
function DayPicker({ pick, busy, onToggle, onSave, onCancel }: { pick: Picking; busy: boolean; onToggle: (day: string) => void; onSave: () => void; onCancel: () => void }) {
  const all = rangeDays(pick.start, pick.end);
  const months = all.reduce<Record<string, string[]>>((acc, d) => ({ ...acc, [monthKey(d)]: [...(acc[monthKey(d)] ?? []), d] }), {});
  return (
    <div className="race-pick stack">
      <p><strong>Yarış hangi günlerde?</strong> <span className="muted">Federasyon aralığı: {rangeText(pick.start, pick.end)}. Yarışın yapılacağı günlere dokunun.</span></p>
      {Object.entries(months).map(([key, list]) => (
        <div key={key} className="stack">
          {Object.keys(months).length > 1 && <small className="muted">{monthLabel(key)}</small>}
          <div className="day-pick" role="group" aria-label={`${monthLabel(key)} yarış günleri`}>
            {list.map((d) => {
              const on = pick.days.includes(d);
              return <button key={d} type="button" aria-pressed={on} className={on ? 'primary' : ''} onClick={() => onToggle(d)}><strong>{Number(d.slice(8))}</strong><small>{weekday(d)}</small></button>;
            })}
          </div>
        </div>
      ))}
      <div className="toolbar">
        <button className="primary" disabled={busy || pick.days.length === 0} onClick={onSave}>{pick.days.length ? `${pick.days.length} günü kaydet` : 'Gün seçin'}</button>
        <button disabled={busy} onClick={onCancel}>Vazgeç</button>
      </div>
    </div>
  );
}

function RaceRow({ race, today, children, extra }: { race: Race; today: string; children?: React.ReactNode; extra?: React.ReactNode }) {
  const past = race.endDate < today;
  const now = raceOn(race, today);
  const window = race.days?.length && race.windowStart && race.windowEnd && (race.windowStart !== race.startDate || race.windowEnd !== race.endDate)
    ? rangeText(race.windowStart, race.windowEnd) : '';
  return (
    <li className={`race-row${past ? ' past' : ''}`}>
      <div className="race-date"><strong>{race.dateText}</strong>{now && <em className="badge good">Sürüyor</em>}{past && <em className="badge">Geçti</em>}</div>
      <div className="race-body">
        <strong>{titleCase(race.title)}</strong>
        <small><MapPin size={13} /> {titleCase(race.place) || 'Yer belirtilmedi'} · {race.pool}</small>
        {race.category && <small>{race.category}</small>}
        {window && <small className="muted">Federasyon aralığı: {window}</small>}
      </div>
      {children}
      {extra}
    </li>
  );
}

export default function RaceCalendar() {
  const { user } = useSession();
  const staff = user?.role === 'admin' || user?.role === 'coach';
  const clubId = user?.clubId ?? '';
  const today = toIso(new Date());
  const { events, source } = useRaceCalendar();
  const chosen = useCollection<ClubRace>('clubRaces', clubId ? { clubId } : { skip: true });
  const [tab, setTab] = useState<'kulup' | 'tyf'>('kulup');
  const [showIntl, setShowIntl] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [month, setMonth] = useState(monthKey(today));
  const [busy, setBusy] = useState('');
  const [picking, setPicking] = useState<Picking | null>(null);

  const clubRaces = useMemo(() => [...chosen].sort((a, b) => a.startDate.localeCompare(b.startDate)), [chosen]);
  const added = useMemo(() => new Set(chosen.map((r) => r.eventId)), [chosen]);
  const list = useMemo(() => events.filter((e) => (showIntl || !e.international) && (showPast || e.endDate >= today)), [events, showIntl, showPast, today]);
  const upcoming = clubRaces.filter((r) => showPast || r.endDate >= today);
  const byMonth = (rows: Race[]) => rows.reduce<Record<string, Race[]>>((acc, r) => ({ ...acc, [monthKey(r.startDate)]: [...(acc[monthKey(r.startDate)] ?? []), r] }), {});

  // Kısa yarış (en çok SHORT_RACE_DAYS gün) doğrudan eklenir; daha uzun aralıkta önce yarış günleri seçilir.
  const add = async (e: CalendarEvent, days?: string[]) => {
    if (!user || !clubId) return;
    if (!days && rangeDays(e.startDate, e.endDate).length > SHORT_RACE_DAYS) {
      setPicking({ eventId: e.id, start: e.startDate, end: e.endDate, days: defaultPick(e.startDate, e.endDate), event: e });
      return;
    }
    setBusy(e.id);
    try {
      await db.put('clubRaces', `${clubId}_${e.id}`, {
        clubId, eventId: e.id, title: e.title, pool: e.pool, category: e.category, place: e.place, approvedBy: user.id, createdAt: Date.now(),
        ...(days ? { ...pickedFields(days), windowStart: e.startDate, windowEnd: e.endDate } : { dateText: e.dateText, startDate: e.startDate, endDate: e.endDate }),
      });
      setPicking(null);
    } finally {
      setBusy('');
    }
  };
  const editDays = (r: ClubRace) => {
    const start = r.windowStart ?? r.startDate;
    const end = r.windowEnd ?? r.endDate;
    setPicking({ eventId: r.eventId, start, end, days: r.days?.length ? r.days : rangeDays(r.startDate, r.endDate) });
  };
  const savePick = async () => {
    if (!picking) return;
    if (picking.event) return add(picking.event, picking.days);
    setBusy(picking.eventId);
    try {
      await db.update('clubRaces', `${clubId}_${picking.eventId}`, { ...pickedFields(picking.days), windowStart: picking.start, windowEnd: picking.end });
      setPicking(null);
    } finally {
      setBusy('');
    }
  };
  const toggleDay = (day: string) => setPicking((p) => p && { ...p, days: p.days.includes(day) ? p.days.filter((d) => d !== day) : [...p.days, day] });
  const pickerFor = (eventId: string) => picking?.eventId === eventId
    ? <DayPicker pick={picking} busy={busy === eventId} onToggle={toggleDay} onSave={savePick} onCancel={() => setPicking(null)} /> : undefined;
  const drop = async (eventId: string) => {
    setBusy(eventId);
    try {
      await db.remove('clubRaces', `${clubId}_${eventId}`);
    } finally {
      setBusy('');
    }
  };

  const grouped = (rows: Race[], action?: (r: Race) => React.ReactNode, extra?: (r: Race) => React.ReactNode) => Object.entries(byMonth(rows)).map(([key, items]) => (
    <section key={key} className="stack">
      <h3 className="race-month">{monthLabel(key)}</h3>
      <ul className="race-list">{items.map((r) => <RaceRow key={r.id} race={r} today={today} extra={extra?.(r)}>{action?.(r)}</RaceRow>)}</ul>
    </section>
  ));

  if (user?.accountPlan === "athlete") return <div className="page"><h1>TYF yarış takvimi</h1><MonthGrid month={month} races={events} today={today} onMonth={setMonth}/>{grouped(events)}</div>;
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Yarış takvimi</h1>
          <p className="muted">{staff ? 'TYF faaliyet takviminden kulübünüzün katılacağı yarışları seçin. Seçtikleriniz velilerin takviminde görünür.' : 'Kulübünüzün katılacağı yarışlar.'}</p></div>
      </header>

      {staff && <div className="segmented" role="tablist" aria-label="Takvim">
        <button role="tab" aria-selected={tab === 'kulup'} className={tab === 'kulup' ? 'primary' : ''} onClick={() => setTab('kulup')}>Kulüp takvimi ({clubRaces.length})</button>
        <button role="tab" aria-selected={tab === 'tyf'} className={tab === 'tyf' ? 'primary' : ''} onClick={() => setTab('tyf')}>TYF faaliyet takvimi</button>
      </div>}

      {(tab === 'kulup' || !staff) && <>
        <MonthGrid month={month} races={clubRaces} today={today} onMonth={setMonth} />
        <section className="card stack">
          <div className="race-tools"><h2>Katılacağımız yarışlar</h2><label className="check"><input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> Geçmiş yarışları göster</label></div>
          {upcoming.length === 0
            ? <p className="muted">{staff ? 'Henüz yarış seçilmedi. "TYF faaliyet takvimi" sekmesinden yarış ekleyin.' : 'Kulübünüz henüz takvime yarış eklemedi.'}</p>
            : grouped(upcoming, staff ? (r) => {
              const c = r as ClubRace;
              const span = rangeDays(c.windowStart ?? c.startDate, c.windowEnd ?? c.endDate).length;
              return <div className="toolbar">
                {span > 1 && <button disabled={busy === c.eventId} onClick={() => editDays(c)}><CalendarCog size={16} />Günleri değiştir</button>}
                <button disabled={busy === c.eventId} onClick={() => drop(c.eventId)}><CalendarX size={16} />Çıkar</button>
              </div>;
            } : undefined, staff ? (r) => pickerFor((r as ClubRace).eventId) : undefined)}
        </section>
      </>}

      {staff && tab === 'tyf' && <section className="card stack">
        <div className="race-tools">
          <h2>TYF 2026-2027 faaliyet takvimi</h2>
          <div className="toolbar">
            <label className="check"><input type="checkbox" checked={showIntl} onChange={(e) => setShowIntl(e.target.checked)} /> Uluslararası ve milli takım yarışları</label>
            <label className="check"><input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> Geçmiş yarışlar</label>
          </div>
        </div>
        {list.length === 0 ? <p className="muted">Gösterilecek yarış yok.</p> : grouped(list, (r) => {
          const e = r as CalendarEvent;
          return added.has(e.id)
            ? <button disabled={busy === e.id} onClick={() => drop(e.id)}><CalendarX size={16} />Takvimden çıkar</button>
            : <button className="primary" disabled={busy === e.id || picking?.eventId === e.id} onClick={() => add(e)}><CalendarPlus size={16} />Takvime ekle</button>;
        }, (r) => pickerFor((r as CalendarEvent).id))}
        <p className="muted">Kaynak: <a href={source} target="_blank" rel="noreferrer">TYF faaliyet takvimi (PDF)</a>. Takvim günde dört kez kendiliğinden güncellenir.</p>
      </section>}
    </div>
  );
}
