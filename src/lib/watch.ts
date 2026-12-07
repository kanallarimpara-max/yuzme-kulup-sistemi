import type { WatchMetrics, WatchSession, Workout } from './types';

/** Aynı sporcunun aynı güne tek kaydı olur; ikinci yükleme öncekinin yerine geçer. */
export const watchSessionId = (studentId: string, date: string) => `${studentId}_${date}`;

const isLetter = (ch: string | undefined) => Boolean(ch && /\p{L}/u.test(ch));
const FOLD: Record<string, string> = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c' };
/** Saat PDF'leri Türkçe harfleri çoğu zaman basmaz ("Ayşe" → "Ayse"). Harf harf eşlendiği için konumlar korunur. */
const fold = (s: string) => s.toLocaleLowerCase('tr').replace(/[ışğüöç]/g, (c) => FOLD[c]);

/**
 * Yapay zekâya ad gitmez: velinin bütün çocuklarının ad ve soyadları metinden silinir.
 * Türkçe büyük-küçük harf (İ/i, I/ı) ve Türkçe harfsiz yazım gözetilir; ad başka bir kelimenin parçasıysa dokunulmaz.
 */
export function stripNames(text: string, names: string[]): string {
  let out = text;
  const words = [...new Set(names.flatMap((n) => n.split(/\s+/)).map((n) => n.trim()).filter((n) => n.length > 1))]
    .sort((a, b) => b.length - a.length);
  for (const word of words) {
    const needle = fold(word);
    let lower = fold(out);
    let at = lower.indexOf(needle);
    while (at >= 0) {
      const end = at + needle.length;
      if (!isLetter(lower[at - 1]) && !isLetter(lower[end])) {
        out = `${out.slice(0, at)}[ad]${out.slice(end)}`;
        lower = fold(out);
        at = lower.indexOf(needle, at + 4);
      } else {
        at = lower.indexOf(needle, end);
      }
    }
  }
  return out;
}

/** Yazısı olmayan (taranmış veya ekran görüntüsü) PDF sayfaları resim olarak okunur. */
export const needsImage = (text: string) => text.replace(/\s/g, '').length < 80;

export const workoutDistance = (w: Workout) => w.sets.reduce((sum, s) => sum + s.reps * s.distance, 0);

/** Saat mesafesi antrenmandan yüzde 30'dan fazla farklıysa veliye uyarı gösterilir. */
export function distanceMismatch(watchMetres: number | undefined, planMetres: number): boolean {
  if (!watchMetres || watchMetres <= 0 || planMetres <= 0) return false;
  return Math.abs(watchMetres - planMetres) / planMetres > 0.3;
}

type MetricKey = Exclude<keyof WatchMetrics, 'laps' | 'device'>;
/** Worker'daki aralıklarla aynı (worker/watch.js). */
export const WATCH_RANGES: Record<MetricKey, [number, number]> = {
  durationSec: [60, 18000], distanceM: [25, 20000], avgHr: [40, 230], maxHr: [40, 230], minHr: [40, 230],
  avgSpo2: [70, 100], minSpo2: [70, 100], calories: [1, 5000], avgStrokeRate: [5, 120], swolf: [10, 200], poolLengthM: [15, 100],
};

export type { MetricKey };

/** Onay formundaki yazıyı sayıya çevirir: virgül ondalıktır, süre dakika yazılır ve saniye saklanır. */
export function parseMetricInput(key: MetricKey, raw: string): number | undefined {
  const text = raw.trim().replace(',', '.');
  if (!text || !/^\d+(\.\d+)?$/.test(text)) return undefined;
  const n = Number(text);
  return key === 'durationSec' ? Math.round(n * 60) : n;
}

export function formatMetricInput(key: MetricKey, n: number | undefined): string {
  if (n === undefined) return '';
  const shown = key === 'durationSec' ? Math.round((n / 60) * 10) / 10 : n;
  return String(shown).replace('.', ',');
}

/** Velinin düzelttiği değerlerden yalnız geçerli olanlar kaydedilir. */
export function cleanMetrics(m: WatchMetrics): WatchMetrics {
  const out: WatchMetrics = {};
  for (const key of Object.keys(WATCH_RANGES) as MetricKey[]) {
    const n = m[key];
    const [min, max] = WATCH_RANGES[key];
    if (typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max) out[key] = n;
  }
  if (m.device) out.device = m.device.slice(0, 40);
  if (m.laps?.length) out.laps = m.laps.slice(0, 60);
  return out;
}

export type WatchSummary = {
  sessions: number; avgHr: number | null; maxHr: number | null; avgSpo2: number | null; minSpo2: number | null;
  /** 100 metre başına ortalama nabız; mesafe antrenmandan gelir. */
  hrPer100m: number | null;
  /** Son 3 kaydın ortalama nabzı önceki 3 kayda göre yüzde kaç değişti. */
  trendPercent: number | null;
};

const WINDOW_DAYS = 30;
const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (list: number[]) => (list.length ? round1(list.reduce((a, b) => a + b, 0) / list.length) : null);
const shiftDays = (iso: string, days: number) => new Date(Date.parse(`${iso}T12:00:00Z`) - days * 86400000).toISOString().slice(0, 10);
const nums = (list: (number | undefined)[]) => list.filter((n): n is number => typeof n === 'number' && Number.isFinite(n));

/** Yapay zekâ analizlerine giden saat özeti: son 30 gün, yalnız sayılar. */
export function watchSummary(sessions: WatchSession[], workouts: Workout[], today: string): WatchSummary | null {
  const from = shiftDays(today, WINDOW_DAYS);
  const recent = sessions.filter((s) => s.date >= from && s.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  if (!recent.length) return null;
  const metres = new Map(workouts.map((w) => [w.id, workoutDistance(w)]));
  const perHundred = nums(recent.map((s) => {
    const m = s.workoutId ? metres.get(s.workoutId) : undefined;
    return s.metrics.avgHr && m ? (s.metrics.avgHr / m) * 100 : undefined;
  }));
  const hr = nums(recent.map((s) => s.metrics.avgHr));
  const maxHr = nums(recent.map((s) => s.metrics.maxHr));
  const minSpo2 = nums(recent.map((s) => s.metrics.minSpo2));
  const last = mean(hr.slice(-3));
  const before = mean(hr.slice(-6, -3));
  return {
    sessions: recent.length,
    avgHr: mean(hr),
    maxHr: maxHr.length ? Math.max(...maxHr) : null,
    avgSpo2: mean(nums(recent.map((s) => s.metrics.avgSpo2))),
    minSpo2: minSpo2.length ? Math.min(...minSpo2) : null,
    hrPer100m: mean(perHundred),
    trendPercent: hr.length >= 6 && last !== null && before ? round1(((last - before) / before) * 100) : null,
  };
}
