// TYF'nin "Yüzme / Sonuçlar" sayfasındaki toplu sonuç PDF'lerini (Splash Meet Manager) okur ve kulüp sporcularıyla eşleştirir.
// Saf fonksiyonlardır: GitHub'daki günlük iş ve testler aynı kodu kullanır.
import { classifyMatch, clubMatchScore, normalizeName, parseSwimTime, type Stroke } from './rules.ts';
import { parseEventTitle, resultKey, type PdfItem } from './tyf.ts';
import { normalizeSplits, type Split } from './splits.ts';

export const RESULT_LIST_URL = 'https://www.tyf.gov.tr/spor/yuzme/dosyalar/sonuclar.html';
const FILE_HOST = 'https://dosya.tyf.gov.tr/';

export type ResultFile = { id: string; url: string; title: string; month: string };
export type TopluRow = { name: string; birthYear: number; club: string; timeMs: number | null; lapsMs?: number[]; lapEvery?: number };
export type TopluEvent = { no: number; gender: 'K' | 'E'; distance: number; stroke: Stroke; date: string; rows: TopluRow[] };

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/** Dosya kimliği adresten türetilir; aynı dosya iki kez işlenmez. */
export const resultFileId = (url: string) => normalizeName(url.replace(FILE_HOST, '').replace(/\.pdf$/i, '')).replace(/ /g, '-').slice(0, 120);

/** Sonuçlar sayfasındaki PDF bağlantılarını başlıklarıyla birlikte, sayfadaki sırayla (en yeni önce) çıkarır. */
export function parseResultList(html: string): ResultFile[] {
  const out = new Map<string, ResultFile>();
  for (const m of html.matchAll(/<a\s+href="(https:\/\/dosya\.tyf\.gov\.tr\/[^"]+?\.pdf)"[^>]*>([^<]{3,400})<\/a>/gi)) {
    const url = m[1];
    const title = decode(m[2]);
    if (out.has(url) || !title) continue;
    out.set(url, { id: resultFileId(url), url, title, month: url.match(/\/(\d{4}-\d{2})\//)?.[1] ?? '' });
  }
  return [...out.values()];
}

type Line = { y: number; cells: PdfItem[]; text: string };

const linesOf = (page: PdfItem[]): Line[] => {
  const rows = new Map<number, PdfItem[]>();
  for (const item of page) {
    if (!item.text.trim()) continue;
    const y = Math.round(item.y);
    rows.set(y, [...(rows.get(y) ?? []), item]);
  }
  return [...rows.entries()].sort((a, b) => b[0] - a[0]).map(([y, cells]) => {
    const sorted = cells.sort((a, b) => a.x - b.x);
    return { y, cells: sorted, text: sorted.map((c) => c.text.trim()).join(' ') };
  });
};

const TIME = /^(?:\d+:)?\d{1,2}[.,]\d{2}$/;

/** Üstündeki sporcunun ya da takımın diskalifiye gerekçesi: "SW 4.4 - Başlama işareti verilmeden ...". */
export const isPenaltyLine = (text: string) => /^\(?SW\s*\d/i.test(text);
const OUT = /^(?:disk\p{L}*\.?|DSQ|DSK|DNS|DNF|DQ|SW\s*\d.*)$/iu;

/** "16" gibi iki haneli doğum yılını tam yıla çevirir. */
export function fullBirthYear(text: string, now = new Date()) {
  const n = Number(text);
  if (text.length === 4) return n;
  const yy = now.getFullYear() % 100;
  return n <= yy + 1 ? 2000 + n : 1900 + n;
}

/** Toplu sonuç PDF'inin bütün sayfalarından bireysel yarışları çıkarır. Bayrak yarışları atlanır. */
export function parseTopluPages(pages: PdfItem[][], now = new Date()): TopluEvent[] {
  const events = new Map<number, TopluEvent>();
  let current: TopluEvent | null = null;
  let ybX = 0;
  let timeX = 0;
  // Bazı dosyalarda doğum yılı (YB) yerine yaş yazar; TYF yaşı yarış yılı eksi doğum yılıdır.
  let ageColumn = false;
  // Başlıktaki ara süre sütunları: her sütunda o bölümün kendi süresi yazar.
  let splitHead: Array<{ m: number; x: number }> = [];
  // Satırın altındaki "150m: 1:47.90 38.08" ayrıntısı son okunan sporcuya aittir.
  let last: (TopluRow & { splits?: Split[] }) | null = null;
  for (const page of pages) {
    for (const line of linesOf(page)) {
      const head = line.text.match(/^Yarış\s+(\d+)\b/i);
      if (head) {
        const no = Number(head[1]);
        const title = parseEventTitle(line.text.replace(/^Yarış\s+\d+\s*,?/i, ''));
        current = title ? (events.get(no) ?? { no, ...title, date: '', rows: [] }) : null;
        if (current) events.set(no, current);
        last = null;
        continue;
      }
      if (!current) continue;
      const date = line.text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\b/);
      if (date && !current.date) {
        current.date = `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}`;
        continue;
      }
      const yb = line.cells.find((c) => /^(YB|Yaş)$/i.test(c.text.trim()));
      if (yb) {
        ybX = yb.x;
        ageColumn = /^Yaş$/i.test(yb.text.trim());
        timeX = line.cells.find((c) => /Zaman/i.test(c.text))?.x ?? 0;
        splitHead = line.cells.filter((c) => /^\d{2,4}m$/.test(c.text.trim())).map((c) => ({ m: parseInt(c.text, 10), x: c.x }));
        last = null;
        continue;
      }
      if (!ybX || !timeX) continue;
      const detail = line.cells.filter((c) => /^\d{2,4}m:$/.test(c.text.trim()));
      if (detail.length && last) {
        // Etiketin hemen sağındaki süre toplam süredir.
        for (const label of detail) {
          const total = line.cells.find((c) => c.x > label.x && TIME.test(c.text.trim()));
          const ms = total ? parseSwimTime(total.text) : null;
          if (ms) (last.splits ??= []).push({ m: parseInt(label.text, 10), ms });
        }
        continue;
      }
      // Diskalifiye olan sporcunun süresi basılmış olabilir; geçerli derece sayılmaz.
      if (isPenaltyLine(line.text)) {
        if (last) {
          last.timeMs = null;
          delete last.splits;
        }
        continue;
      }
      const year = line.cells.find((c) => Math.abs(c.x - ybX) <= 8 && (ageColumn ? /^\d{1,2}$/ : /^(\d{2}|\d{4})$/).test(c.text.trim()));
      if (!year) continue;
      const name = line.cells.filter((c) => c.x < ybX - 4 && !/^\d+\.?$/.test(c.text.trim())).map((c) => c.text.trim()).join(' ').replace(/,/g, ' ').replace(/\s+/g, ' ').trim()
        // Bazı dosyalarda sıra numarası adla aynı hücrededir: "1. Ad Soyad".
        .replace(/^\d+\.\s*/, '');
      const club = line.cells.filter((c) => c.x > ybX + 6 && c.x < timeX - 15).map((c) => c.text.trim()).join(' ').trim();
      const time = line.cells.find((c) => c.x >= timeX - 18 && c.x <= timeX + 25 && TIME.test(c.text.trim()));
      if (!name || !club) continue;
      const birthYear = ageColumn ? Number((current.date || now.toISOString()).slice(0, 4)) - Number(year.text) : fullBirthYear(year.text.trim(), now);
      const row: TopluRow & { splits?: Split[] } = { name, birthYear, club, timeMs: time && !line.cells.some((c) => OUT.test(c.text.trim())) ? parseSwimTime(time.text) : null };
      if (splitHead.length && row.timeMs) {
        const parts = line.cells.filter((c) => c.x >= splitHead[0].x - 20 && TIME.test(c.text.trim())).map((c) => parseSwimTime(c.text) ?? 0);
        if (parts.length === splitHead.length && parts.every((ms) => ms > 0)) {
          let sum = 0;
          row.splits = parts.map((ms, i) => ({ m: splitHead[i].m, ms: (sum += ms) }));
        }
      }
      current.rows.push(row);
      last = row;
    }
  }
  for (const event of events.values()) {
    event.rows = event.rows.map((r) => {
      const { splits, ...row } = r as TopluRow & { splits?: Split[] };
      const laps = splits ? normalizeSplits(splits, event.distance, row.timeMs) : null;
      return laps ? { ...row, ...laps } : row;
    });
  }
  return [...events.values()].filter((e) => e.rows.length && e.date);
}

export function uniquePerWorkspace<T extends {clubId:string}>(candidates:T[]) {
  const groups=new Map<string,T[]>();
  for (const candidate of candidates) {
    const workspace=candidate.clubId.startsWith('solo-')?candidate.clubId:'clubs';
    const group=groups.get(workspace)??[];
    group.push(candidate);
    groups.set(workspace,group);
  }
  return [...groups.values()].filter(group=>group.length===1).flat();
}
export type TopluAthlete = { federationClub?: string; id: string; clubId: string; parentId?: string; firstName: string; lastName: string; birthYear: number; gender: 'K' | 'E' };
export type TopluResult = {
  id: string; clubId: string; studentId: string; stroke: Stroke; distance: number; timeMs: number; date: string; meet: string; pool?: '25m' | '50m';
  lapsMs?: number[]; lapEvery?: number;
};

const nameKey = (s: string) => normalizeName(s).split(' ').filter(Boolean).sort().join(' ');

/** Tam ad, doğum yılı, cinsiyet ve kulüp birlikte tutmalı; aynı kulüpte iki aday varsa hiçbiri yazılmaz. */
export function matchTopluEvents(events: TopluEvent[], athletes: TopluAthlete[], clubNames: Record<string, string>, meet: string, pool?: '25m' | '50m'): TopluResult[] {
  const byKey = new Map<string, TopluAthlete[]>();
  for (const a of athletes) {
    const key = `${nameKey(`${a.firstName} ${a.lastName}`)}|${a.birthYear}|${a.gender}`;
    byKey.set(key, [...(byKey.get(key) ?? []), a]);
  }
  const best = new Map<string, TopluResult>();
  for (const event of events) {
    for (const row of event.rows) {
      if (!row.timeMs) continue;
      const candidates = (byKey.get(`${nameKey(row.name)}|${row.birthYear}|${event.gender}`) ?? [])
        .filter((a) => (clubNames[a.clubId] || a.federationClub) && classifyMatch(clubMatchScore(row.club, clubNames[a.clubId] || a.federationClub || '')) === 'auto');
      for (const a of uniquePerWorkspace(candidates)) {
      const id = resultKey(a.id, event);
      const prev = best.get(id);
      if (prev && prev.timeMs <= row.timeMs) continue;
      best.set(id, { id, clubId: a.clubId, studentId: a.id, stroke: event.stroke, distance: event.distance, timeMs: row.timeMs, date: event.date, meet, ...(pool ? { pool } : {}),
        ...(row.lapsMs ? { lapsMs: row.lapsMs, lapEvery: row.lapEvery } : {}) });
      }
    }
  }
  return [...best.values()];
}

export type MeetHint = { title: string; info: string; startDate: string; endDate?: string };

export type CalendarHint = { title: string; startDate: string; endDate: string; pool: string; place: string };

/** Takvimdeki yarış: adı başlıkta tam geçmeli, başlığın kalan sözcükleri (şehir) takvimin yer sütununda bulunmalı. */
function calendarMatches(title: string, dates: string[], e: CalendarHint) {
  const name = normalizeName(e.title);
  if (!name || !dates.length || !dates.every((d) => e.startDate <= d && d <= e.endDate) || !title.startsWith(`${name} `)) return false;
  const places = new Set(normalizeName(e.place).split(' '));
  const city = title.slice(name.length).split(' ').filter((w) => w && !/^\d+$/.test(w));
  return city.length > 0 && city.every((w) => places.has(w));
}

/** "Ankara | ... | 50 Metre Havuz" bilgisindeki havuz boyu. Yoksa ya da iki farklı boy geçiyorsa boş kalır. */
export function poolOfInfo(info: string): '25m' | '50m' | undefined {
  const found = new Set([...info.matchAll(/\b(25|50)\s*Metre/gi)].map((m) => m[1]));
  return found.size === 1 ? (found.has('25') ? '25m' : '50m') : undefined;
}

/**
 * Havuz boyu PDF'te yazmaz: başlıktaki "uzun/kısa kulvar" ya da PDF'in bütün günlerini kapsayan
 * aynı şehirdeki canlı sonuç kaydı ve adı, şehri tutan resmî faaliyet takvimi satırı kullanılır.
 * Bilgi yoksa ya da uyan kayıtlar çelişiyorsa tahmin edilmez, boş kalır.
 */
export function poolFor(title: string, dates: string[], meets: MeetHint[], calendar: CalendarHint[] = []): '25m' | '50m' | undefined {
  const t = normalizeName(title);
  const short = /\bkisa kulvar\b/.test(t);
  const long = /\buzun kulvar\b/.test(t);
  if (short && long) return undefined;
  if (short || long) return short ? '25m' : '50m';
  const found = new Set<'25m' | '50m' | undefined>();
  for (const m of meets) {
    const city = normalizeName(m.info.split('|')[0] ?? '');
    const sameDays = dates.length > 0 && dates.every((d) => m.startDate <= d && d <= (m.endDate || m.startDate));
    if (!city || !sameDays || !` ${t} `.includes(` ${city} `)) continue;
    found.add(poolOfInfo(m.info));
  }
  for (const e of calendar) {
    if (calendarMatches(t, dates, e)) found.add(/^25\s*M$/i.test(e.pool) ? '25m' : /^50\s*M$/i.test(e.pool) ? '50m' : undefined);
  }
  return found.size === 1 ? [...found][0] : undefined;
}

/** Yarış adını ilk sayfanın en üstündeki satırlardan ("... MÜSABAKASI" + "NİĞDE, 3. - 5.7.2026") alır. */
export function topluTitle(pages: PdfItem[][]): string {
  const lines = linesOf(pages[0] ?? []);
  const stop = lines.findIndex((l) => /^(Yarış\s+\d+|\d+\s*-\s*\d+\.\s*GÜN)/i.test(l.text));
  return lines.slice(0, stop > 0 ? Math.min(stop, 3) : 2).map((l) => l.text).join(' ').replace(/\s+/g, ' ').trim().slice(0, 200);
}
