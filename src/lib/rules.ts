// Arayüzden bağımsız iş kuralları. Para kuruş, süre milisaniye olarak tutulur.
import { lessonSlots, slotsOn, type LessonSlot } from './lessonSlots.ts';

export type IsoDate = string; // YYYY-MM-DD, yerel takvim günü

const pad = (n: number) => String(n).padStart(2, '0');
const parse = (d: IsoDate) => {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day, 12);
};
export const toIso = (d: Date): IsoDate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Haftanın günleri JS düzenindedir: 0 pazar, 1 pazartesi ... 6 cumartesi.
 * Gün listesinde bir gün iki kez varsa (sabah ve akşam seansı) o tarih iki seans sayılır.
 */
export function lessonDates(start: IsoDate, weekdays: number[], sessionCount: number): IsoDate[] {
  if (!weekdays.length || sessionCount <= 0) return [];
  const per = new Map<number, number>();
  for (const d of weekdays) per.set(d, (per.get(d) ?? 0) + 1);
  const out: IsoDate[] = [];
  const cursor = parse(start);
  while (out.length < sessionCount) {
    for (let i = 0; i < (per.get(cursor.getDay()) ?? 0) && out.length < sessionCount; i += 1) out.push(toIso(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

export const lessonEndDate = (start: IsoDate, weekdays: number[], sessionCount: number): IsoDate | null =>
  lessonDates(start, weekdays, sessionCount).at(-1) ?? null;

/** Ay sonuna denk gelen vadeyi hedef ayın son gününe çeker (31 Ocak -> 28 Şubat). */
export function addMonths(date: IsoDate, months: number): IsoDate {
  const [y, m, d] = date.split('-').map(Number);
  const last = new Date(y, m - 1 + months + 1, 0, 12).getDate();
  return toIso(new Date(y, m - 1 + months, Math.min(d, last), 12));
}

export type Discount = { type: 'percent' | 'amount'; value: number };

export function applyDiscount(priceKurus: number, discount?: Discount | null): number {
  if (!discount) return priceKurus;
  const off = discount.type === 'percent' ? Math.round((priceKurus * discount.value) / 100) : discount.value;
  return Math.max(0, priceKurus - off);
}

export type Installment = { no: number; dueDate: IsoDate; amountKurus: number };

/** Faiz toplam tutara bir kez uygulanır, yuvarlama farkı son taksite eklenir. */
export function buildInstallments(netKurus: number, count: number, interestPercent: number, firstDue: IsoDate) {
  const n = Math.max(1, Math.floor(count));
  const totalKurus = Math.round(netKurus * (1 + (n > 1 ? interestPercent : 0) / 100));
  const base = Math.floor(totalKurus / n);
  const installments: Installment[] = Array.from({ length: n }, (_, i) => ({
    no: i + 1,
    dueDate: addMonths(firstDue, i),
    amountKurus: i === n - 1 ? totalKurus - base * (n - 1) : base,
  }));
  return { totalKurus, installments };
}

export type PaidInstallment = Installment & { paidAt?: IsoDate; method?: string };

export function paymentSummary(installments: PaidInstallment[], today: IsoDate) {
  const totalKurus = installments.reduce((s, i) => s + i.amountKurus, 0);
  const paidKurus = installments.reduce((s, i) => s + (i.paidAt ? i.amountKurus : 0), 0);
  const next = installments.filter((i) => !i.paidAt).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;
  const daysToDue = next ? Math.round((parse(next.dueDate).getTime() - parse(today).getTime()) / 86400000) : null;
  const status: 'odendi' | 'gecikti' | 'bekliyor' = !next ? 'odendi' : (daysToDue as number) < 0 ? 'gecikti' : 'bekliyor';
  return { totalKurus, paidKurus, remainingKurus: totalKurus - paidKurus, next, daysToDue, status };
}

export type FinanceInput = {
  plans: Array<{ installments: PaidInstallment[] }>;
  expenses: Array<{ date: IsoDate; amountKurus: number }>;
  salaries: Array<{ date: IsoDate; amountKurus: number }>;
};

/** Kâr tahsilat esaslıdır: tahsil edilen - elle gider - ödenen maaş. */
export function financeSummary({ plans, expenses, salaries }: FinanceInput) {
  const items = plans.flatMap((p) => p.installments);
  const sum = (rows: Array<{ amountKurus: number }>) => rows.reduce((s, r) => s + r.amountKurus, 0);
  const revenueKurus = sum(items);
  const collectedKurus = sum(items.filter((i) => i.paidAt));
  const expenseKurus = sum(expenses);
  const salaryKurus = sum(salaries);
  const months = new Map<string, { month: string; collected: number; expense: number }>();
  const bucket = (date: IsoDate) => {
    const month = date.slice(0, 7);
    if (!months.has(month)) months.set(month, { month, collected: 0, expense: 0 });
    return months.get(month)!;
  };
  items.forEach((i) => { if (i.paidAt) bucket(i.paidAt).collected += i.amountKurus; });
  [...expenses, ...salaries].forEach((e) => { bucket(e.date).expense += e.amountKurus; });
  return {
    revenueKurus, collectedKurus, receivableKurus: revenueKurus - collectedKurus, expenseKurus, salaryKurus,
    profitKurus: collectedKurus - expenseKurus - salaryKurus,
    monthly: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)),
  };
}

export const redeemKurus = (credits: number, rateCredits: number, rateKurus: number) =>
  rateCredits > 0 ? Math.floor((credits * rateKurus) / rateCredits) : 0;

export type LedgerEntry = { delta: number; status?: 'posted' | 'pending' | 'rejected' };
export const creditBalance = (entries: LedgerEntry[]) =>
  entries.reduce((sum, e) => sum + ((e.status ?? 'posted') === 'posted' ? e.delta : 0), 0);

const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u' };
const CLUB_WORDS = new Set(['spor', 'sporlari', 'kulubu', 'kulup', 'sk', 'gsk', 'genclik', 'yuzme', 'ihtisas', 'dernegi']);

export const normalizeName = (value: string) =>
  value
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/[çğıöşü]/g, (c) => TR[c] ?? c)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');

const clubCore = (value: string) => {
  const words = normalizeName(value).split(' ').filter(Boolean);
  const core = words.filter((w) => !CLUB_WORDS.has(w));
  return (core.length ? core : words).join('');
};

const bigrams = (s: string) => Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2));

export function similarity(a: string, b: string): number {
  if (a === b) return a ? 1 : 0;
  const x = bigrams(a);
  const y = bigrams(b);
  if (!x.length || !y.length) return 0;
  const pool = [...y];
  let hits = 0;
  for (const g of x) {
    const i = pool.indexOf(g);
    if (i >= 0) {
      hits += 1;
      pool.splice(i, 1);
    }
  }
  return (2 * hits) / (x.length + y.length);
}

export const clubMatchScore = (a: string, b: string) => similarity(clubCore(a), clubCore(b));

/** 0.92 üstü otomatik, 0.72-0.92 arası insan onayı, altı eşleşmez. */
export function classifyMatch(score: number): 'auto' | 'review' | 'none' {
  if (score >= 0.92) return 'auto';
  return score >= 0.72 ? 'review' : 'none';
}

/** "1:02.34", "62.34" ve "00:01:02.34" biçimlerini milisaniyeye çevirir. */
export function parseSwimTime(value: string): number | null {
  const m = value.trim().replace(',', '.').match(/^(?:(\d+):)?(?:(\d+):)?(\d{1,2})(?:\.(\d{1,3}))?$/);
  if (!m) return null;
  const parts = [m[1], m[2]].filter((p) => p !== undefined).map(Number);
  const hours = parts.length === 2 ? parts[0] : 0;
  const minutes = parts.length ? parts[parts.length - 1] : 0;
  const seconds = Number(m[3]);
  if (parts.length && seconds >= 60) return null;
  const fraction = m[4] ? Number(m[4].padEnd(3, '0')) : 0;
  return (hours * 3600 + minutes * 60 + seconds) * 1000 + fraction;
}

export function formatSwimTime(ms: number): string {
  const cs = Math.round(ms / 10);
  const min = Math.floor(cs / 6000);
  const sec = Math.floor((cs % 6000) / 100);
  const rest = cs % 100;
  return `${min ? `${min}:${pad(sec)}` : sec}.${pad(rest)}`;
}

const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const timesOverlap = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  minutes(aStart) < minutes(bEnd) && minutes(bStart) < minutes(aEnd);

/** Dersin kapsadığı tam saat dilimleri: 17:30-19:00 -> 17, 18. */
export function hourSlots(start: string, end: string): number[] {
  const first = Math.floor(minutes(start) / 60);
  const last = Math.ceil(minutes(end) / 60);
  return Array.from({ length: Math.max(0, last - first) }, (_, i) => first + i);
}

export type AvailabilitySlot = { coachId: string; branchId: string; weekday: number; hour: number };
export type LessonTime = {
  id?: string; coachIds: string[]; weekdays: number[]; startTime: string; endTime: string; startDate: string; endDate: string; slots?: LessonSlot[];
};
export type CoachFit = 'uygun' | 'musait-degil' | 'cakisiyor';

export function coachFit(coachId: string, branchId: string, lesson: LessonTime, slots: AvailabilitySlot[], others: LessonTime[]): CoachFit {
  const mine = lessonSlots(lesson);
  const busy = others.some((o) =>
    o.id !== lesson.id && o.coachIds.includes(coachId) && o.startDate <= lesson.endDate && lesson.startDate <= o.endDate &&
    lessonSlots(o).some((a) => mine.some((b) => a.weekday === b.weekday && timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime))));
  if (busy) return 'cakisiyor';
  const free = mine.every((m) => hourSlots(m.startTime, m.endTime).every((hour) =>
    slots.some((s) => s.coachId === coachId && s.branchId === branchId && s.weekday === m.weekday && s.hour === hour)));
  return free ? 'uygun' : 'musait-degil';
}

type DatedLesson = { id: string; weekdays: number[]; startTime: string; endTime: string; startDate: string; endDate: string; slots?: LessonSlot[] };

/**
 * Sistem saatine göre bugünkü seanslar; şu an süren varsa `active` olur.
 * Aynı gün iki seansı olan ders iki kez döner; her kopyada startTime/endTime o seansın saatidir.
 */
export function lessonsAt<T extends DatedLesson>(lessons: T[], now: Date) {
  const today = toIso(now);
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const todays = lessons
    .filter((l) => l.startDate <= today && l.endDate >= today)
    .flatMap((l) => slotsOn(l, now.getDay()).map((s): T => ({ ...l, startTime: s.startTime, endTime: s.endTime })))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const actives = todays.filter((l) => l.startTime <= time && time < l.endTime);
  return { today, time, todays, actives, active: actives[0] ?? null };
}

/** Dersin 1., 2., 3. seans tarihleri. */
export function sessionDates(l: Pick<DatedLesson, 'weekdays' | 'startDate' | 'endDate'>): IsoDate[] {
  const days = new Set(l.weekdays);
  const out: IsoDate[] = [];
  const cursor = parse(l.startDate);
  while (toIso(cursor) <= l.endDate && out.length < 400) {
    if (days.has(cursor.getDay())) out.push(toIso(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

/** Dersin bütün seansları tarih ve saatle (aynı gün iki seans iki satır). */
export function lessonSessions(l: Pick<DatedLesson, 'weekdays' | 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'slots'>) {
  return sessionDates(l).flatMap((date) => slotsOn(l, parse(date).getDay()).map((s) => ({ date, startTime: s.startTime, endTime: s.endTime })));
}

export type SessionState = 'kayitli' | 'girilmedi' | 'bekliyor';

/** Bitmiş seansta kayıt yoksa "girilmedi", süren veya gelecek seansta "bekliyor" olur. */
export function sessionState(date: IsoDate, endTime: string, hasMark: boolean, now: Date): SessionState {
  if (hasMark) return 'kayitli';
  const today = toIso(now);
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return date < today || (date === today && endTime <= time) ? 'girilmedi' : 'bekliyor';
}

export type DatedResult = Result & { date: IsoDate };
export type EventTrend = { stroke: Stroke; distance: number; bestMs: number; firstMs: number; lastMs: number; count: number; changePercent: number };

/** Sporcunun derecelerinden açıklanabilir gelişim özeti ve tavsiye üretir. */
export function analyzeAthlete(results: DatedResult[]) {
  const groups = new Map<string, DatedResult[]>();
  results.forEach((r) => groups.set(`${r.stroke}-${r.distance}`, [...(groups.get(`${r.stroke}-${r.distance}`) ?? []), r]));
  const trends: EventTrend[] = [...groups.values()].map((list) => {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const firstMs = sorted[0].timeMs;
    const lastMs = sorted[sorted.length - 1].timeMs;
    return {
      stroke: sorted[0].stroke, distance: sorted[0].distance, firstMs, lastMs, count: sorted.length,
      bestMs: Math.min(...sorted.map((r) => r.timeMs)),
      changePercent: Math.round(((firstMs - lastMs) / firstMs) * 1000) / 10,
    };
  });
  const measured = trends.filter((t) => t.count >= 2);
  const improving = measured.filter((t) => t.changePercent > 0).sort((a, b) => b.changePercent - a.changePercent);
  const declining = measured.filter((t) => t.changePercent < 0).sort((a, b) => a.changePercent - b.changePercent);
  // Ekranda stil adı Türkçe karakterleriyle yazılır.
  const name: Record<Stroke, string> = { serbest: 'serbest', sirt: 'sırtüstü', kurbaga: 'kurbağalama', kelebek: 'kelebek', karisik: 'karışık' };
  const advice: string[] = [];
  if (!results.length) advice.push('Analiz için en az bir derece girilmeli.');
  else if (!measured.length) advice.push('Gelişim ölçmek için aynı mesafe ve stilde ikinci bir derece girilmeli.');
  if (improving[0]) advice.push(`En hızlı gelişim ${improving[0].distance} m ${name[improving[0].stroke]}: %${improving[0].changePercent}. Bu branşta yarış temposu çalışmaları sürdürülebilir.`);
  if (declining[0]) advice.push(`${declining[0].distance} m ${name[declining[0].stroke]} son ölçümde %${Math.abs(declining[0].changePercent)} geriledi. Teknik ve toparlanma gözden geçirilmeli.`);
  const untested = (Object.keys(EVENTS) as Stroke[]).filter((s) => !trends.some((t) => t.stroke === s));
  if (results.length && untested.length) advice.push(`Henüz ölçülmeyen stiller: ${untested.map((x) => name[x]).join(', ')}.`);
  return { trends, advice };
}

export type Stroke = 'serbest' | 'kelebek' | 'sirt' | 'kurbaga' | 'karisik';
export const EVENTS: Record<Stroke, number[]> = {
  serbest: [50, 100, 200, 400, 800, 1500],
  kelebek: [50, 100, 200],
  sirt: [50, 100, 200],
  kurbaga: [50, 100, 200],
  karisik: [100, 200, 400],
};

export type Standard = {
  title: string;
  gender: 'K' | 'E';
  age: number;
  maxAge?: number;
  /** Reglamandaki doğum yılları; varsa eşleme yaşla değil bununla yapılır. */
  born?: [number | null, number];
  stroke: Stroke;
  distance: number;
  timeMs: number;
  pool?: '25m' | '50m';
  kind?: 'katilim' | 'harcirah';
  when?: string;
  source?: string;
};
export type Result = { stroke: Stroke; distance: number; timeMs: number; pool?: '25m' | '50m' };

/**
 * Baraj bu sporcuya mı ait. Reglaman doğum yılını yazmışsa ona bakılır; yazmamışsa yaş, barajın ait olduğu
 * yarışın yılına göre hesaplanır.
 */
export function standardFits(standard: Pick<Standard, 'gender' | 'age' | 'maxAge' | 'born' | 'when'>, athlete: { gender: 'K' | 'E'; birthYear: number }, seasonYear: number) {
  if (standard.gender !== athlete.gender) return false;
  if (standard.born) return athlete.birthYear <= standard.born[1] && (standard.born[0] === null || athlete.birthYear >= standard.born[0]);
  const age = Number(standard.when?.match(/20\d{2}/)?.[0] ?? seasonYear) - athlete.birthYear;
  return age >= standard.age && age <= (standard.maxAge ?? standard.age);
}

/** Barajın sütun başlığı: "13 yaş · 2014", "16-18 yaş · 2009-2011", "19+ yaş · 2008 ve önce". */
export function standardAgeText(s: Pick<Standard, 'age' | 'maxAge' | 'born'>) {
  const age = s.maxAge === 99 ? `${s.age}+` : s.maxAge && s.maxAge !== s.age ? `${s.age}-${s.maxAge}` : String(s.age);
  if (!s.born) return `${age} yaş`;
  const [from, to] = s.born;
  return `${age} yaş · ${from === null ? `${to} ve önce` : from === to ? to : `${from}-${to}`}`;
}

export function passedStandards(
  results: Result[],
  standards: Standard[],
  athlete: { gender: 'K' | 'E'; birthYear: number },
  seasonYear: number,
) {
  return standards.flatMap((standard) => {
    if (!standardFits(standard, athlete, seasonYear)) return [];
    // 25 m ve 50 m havuz dereceleri birbirinin barajını geçmiş sayılmaz.
    const times = results
      .filter((r) => r.stroke === standard.stroke && r.distance === standard.distance && (!standard.pool || r.pool === standard.pool))
      .map((r) => r.timeMs);
    if (!times.length) return [];
    const bestMs = Math.min(...times);
    return bestMs <= standard.timeMs ? [{ standard, bestMs }] : [];
  });
}
