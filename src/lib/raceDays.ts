// Kulüp takvimindeki yarışın gerçek günleri. Federasyon bazı yarışlarda (ör. il vizeleri) yalnız bir tarih aralığı verir;
// yönetici veya antrenör o aralıktan yarışın yapılacağı günleri seçer. Seçilen günler takvime ve sezon planına işlenir.

const MONTHS = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'];
/** Bu kadar güne kadar süren yarışın bütün günleri hazır seçili gelir; daha uzun aralık bir "yapılabilir aralık" sayılır. */
export const SHORT_RACE_DAYS = 5;

const next = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

export function rangeDays(start: string, end: string): string[] {
  const out: string[] = [];
  for (let d = start; d <= end && out.length < 400; d = next(d)) out.push(d);
  return out;
}

export function defaultPick(start: string, end: string): string[] {
  const all = rangeDays(start, end);
  return all.length <= SHORT_RACE_DAYS ? all : [];
}

/** Ay ay gruplanmış tarih yazısı: "10 - 12 EKİM 2026", "3 - 4, 10 EKİM 2026", "30 EYLÜL 2026, 1 EKİM 2026". */
function dateText(days: string[]): string {
  const months = new Map<string, string[]>();
  for (const d of days) months.set(d.slice(0, 7), [...(months.get(d.slice(0, 7)) ?? []), d]);
  return [...months.entries()].map(([key, list]) => {
    const runs: string[][] = [];
    for (const d of list) {
      const run = runs.at(-1);
      if (run && next(run.at(-1)!) === d) run.push(d); else runs.push([d]);
    }
    const text = runs.map((r) => (r.length === 1 ? `${Number(r[0].slice(8))}` : `${Number(r[0].slice(8))} - ${Number(r.at(-1)!.slice(8))}`)).join(', ');
    return `${text} ${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
  }).join(', ');
}

/** Kayda yazılacak alanlar. startDate/endDate seçilen ilk ve son gündür (sezon planı bunlarla çalışır). */
export function pickedFields(days: string[]) {
  const sorted = [...new Set(days)].sort();
  return { days: sorted, startDate: sorted[0], endDate: sorted.at(-1)!, dateText: dateText(sorted) };
}

export const raceOn = (race: { startDate: string; endDate: string; days?: string[] }, day: string) =>
  race.days?.length ? race.days.includes(day) : race.startDate <= day && race.endDate >= day;

/** Federasyon aralığı tek parça: "1 - 31 EKİM 2026", "1 EKİM - 31 ARALIK 2026", "20 ARALIK 2026 - 5 OCAK 2027". */
export function rangeText(start: string, end: string): string {
  const day = (iso: string) => Number(iso.slice(8));
  const month = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];
  if (start.slice(0, 7) === end.slice(0, 7)) return `${day(start)} - ${day(end)} ${month(end)} ${end.slice(0, 4)}`;
  if (start.slice(0, 4) === end.slice(0, 4)) return `${day(start)} ${month(start)} - ${day(end)} ${month(end)} ${end.slice(0, 4)}`;
  return `${day(start)} ${month(start)} ${start.slice(0, 4)} - ${day(end)} ${month(end)} ${end.slice(0, 4)}`;
}
