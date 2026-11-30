import { classifyMatch, clubMatchScore, normalizeName, parseSwimTime, toIso, type Stroke } from './rules.ts';
import { normalizeSplits, type Split } from './splits.ts';

export type PdfItem = { x: number; y: number; text: string };
export type TyfRow = {
  rank: number | null; maskedName: string; birthYear: number; club: string; timeMs: number | null; status: string;
  /** Toplam (kümülatif) ara süreler; okunamazsa boş. */
  lapsMs: number[]; lapEvery?: number;
};
export type TyfEvent = { gender: 'K' | 'E'; distance: number; stroke: Stroke; date: string; meet: string; rows: TyfRow[] };

const STROKES: Array<[RegExp, Stroke]> = [
  [/serbest/i, 'serbest'], [/s[ıi]rt/i, 'sirt'], [/kurba/i, 'kurbaga'], [/kelebek/i, 'kelebek'], [/kar[ıi][sş][ıi]k/i, 'karisik'],
];
const TIME = /^(?:\d+:)?\d{1,2}[.,]\d{2}$/;
const STATUS = /^(DSQ|DNS|DNF|DQ|SW|KTL|GİRMEDİ|DİSKALİFİYE)/i;

/** Ad ve kulüp başındaki "(Fd)", "(Tk)" gibi katılım kısaltmaları kimliğin parçası değildir. */
export const withoutCode = (text: string) => text.trim().replace(/^\((?:Fd|Tk|Td)\)\s*/i, '');

/** "Kadınlar 100m Serbest" başlığını çözer. Bayrak yarışları bireysel derece olmadığı için atlanır. */
export function parseEventTitle(title: string) {
  if (/\d\s*x\s*\d/i.test(title)) return null;
  const distance = title.match(/(\d{2,4})\s*m/i);
  const stroke = STROKES.find(([re]) => re.test(title))?.[1];
  const gender = /kad[ıi]n|k[ıi]z|bayan/i.test(title) ? 'K' : /erkek/i.test(title) ? 'E' : null;
  return distance && stroke && gender ? { distance: Number(distance[1]), stroke, gender: gender as 'K' | 'E' } : null;
}

/** "50m 34.92 | 100m 1:12.69" biçimindeki toplam ara süreler. Mesafe ile süre ayrı satıra düşse de okunur. */
export const splitsFrom = (texts: string[]): Split[] => {
  const joined = texts.join(' ').replace(/\|/g, ' ');
  return [...joined.matchAll(/(\d{2,4})m\s+((?:\d+:)?\d{1,2}[.,]\d{2})/g)]
    .map((m) => ({ m: Number(m[1]), ms: parseSwimTime(m[2]) ?? 0 })).filter((x) => x.ms > 0);
};

/** PDF sayfalarındaki konumlu metinden sporcu satırlarını çıkarır. */
export function parseResultPages(pages: PdfItem[][]): TyfEvent | null {
  let header: ReturnType<typeof parseEventTitle> = null;
  let date = '';
  let meet = '';
  const rows: TyfRow[] = [];
  // Temmuz 2026 ve öncesindeki PDF'lerde doğum yılı ve derece sütunları daha soldadır.
  let yearX = 381;

  for (const page of pages) {
    const items = page.filter((i) => i.text.trim()).sort((a, b) => b.y - a.y || a.x - b.x);
    const tableTop = items.find((i) => /^Sıra$/i.test(i.text.trim()))?.y ?? Infinity;
    yearX = items.find((i) => Math.abs(i.y - tableTop) < 3 && /^D\.\s*Yılı$/i.test(i.text.trim()))?.x ?? yearX;
    const [yearFrom, yearTo, timeFrom] = yearX < 360 ? [yearX - 14, yearX + 25, yearX + 40] : [360, 420, 430];
    for (const item of items) {
      if (item.y <= tableTop) continue;
      if (!meet && item.y > tableTop + 40) meet = item.text.trim();
      const d = item.text.match(/(\d{2})\.(\d{2})\.(\d{4})/);
      if (d && !date) date = `${d[3]}-${d[2]}-${d[1]}`;
      header ??= parseEventTitle(item.text);
    }
    const body = items.filter((i) => i.y < tableTop);
    const anchors = body.filter((i) => i.x > yearFrom && i.x < yearTo && /^(19|20)\d{2}$/.test(i.text.trim()));
    // Doğum yılı sporcu bloğunun ortasına yazılır; uzun yarışlarda ad ve derece bloğun en üstünde, ara süreler altındadır.
    // Blok, adla derecenin aynı satırda olduğu yerde başlar. Derecesi olmayan sporcuda komşu doğum yıllarının orta noktası kullanılır.
    const times = body.filter((i) => i.x >= timeFrom && TIME.test(i.text.trim()));
    const starts = body.filter((i) => i.x > 100 && i.x < 340 && times.some((t) => i.y >= t.y - 2 && i.y <= t.y + 5)).map((i) => i.y);
    const startOf = (index: number) => {
      const [above, own] = [anchors[index - 1]?.y ?? Infinity, anchors[index]?.y ?? Infinity];
      const found = starts.filter((y) => y >= own - 2 && y < above);
      return found.length ? Math.max(...found) : undefined;
    };
    anchors.forEach((anchor, index) => {
      const prev = anchors[index - 1];
      const next = anchors[index + 1];
      const start = startOf(index);
      const nextStart = startOf(index + 1);
      const middle = prev ? (prev.y + anchor.y) / 2 : Math.min(tableTop, anchor.y + 200);
      const top = start !== undefined ? start + 1 : middle;
      const bottom = nextStart !== undefined ? nextStart + 1 : next ? (anchor.y + next.y) / 2 : anchor.y - Math.max(30, Math.min(Math.max(top, middle) - anchor.y, 200));
      const band = body.filter((i) => i.y < top && i.y > bottom);
      const nameCells = band.filter((i) => i.x > 100 && i.x < 340).sort((a, b) => b.y - a.y);
      if (!nameCells.length) return;
      // Derece ad satırındadır; aşağıdaki satırlara kayan ara süre değerleri derece sanılmasın diye en üstteki alınır.
      const timeCell = band.filter((i) => i.x >= timeFrom && TIME.test(i.text.trim())).sort((a, b) => b.y - a.y)[0];
      // TYF diskalifiyeleri sayfa sonunda ayrı listeler; o listedeki DSQ üstteki sporcunun derecesini silmemeli.
      const statusCell = band.find((i) => i.x >= timeFrom && STATUS.test(i.text.trim()));
      const rankCell = band.find((i) => i.x < 70 && /^\d+$/.test(i.text.trim()));
      // Ad derece satırında ya da hemen üstündedir. Önceki grubun diskalifiye notu bloğun üstüne düşerse ad sanılmaz.
      const nameY = timeCell && nameCells.filter((i) => i.y >= timeCell.y - 2 && i.y <= timeCell.y + 8).at(-1)?.y;
      const at = Math.max(0, nameCells.findIndex((i) => i.y === nameY));
      rows.push({
        rank: rankCell ? Number(rankCell.text) : null,
        maskedName: withoutCode(nameCells[at].text),
        birthYear: Number(anchor.text),
        club: withoutCode(nameCells[at + 1]?.text ?? ''),
        timeMs: timeCell ? parseSwimTime(timeCell.text) : null,
        status: statusCell?.text.trim() ?? '',
        lapsMs: [],
        splits: splitsFrom(band.filter((i) => i.x >= 400).sort((a, b) => b.y - a.y || a.x - b.x).map((i) => i.text)),
      } as TyfRow & { splits: Split[] });
    });
  }
  if (!header) return null;
  const distance = header.distance;
  const clean = rows.map((r) => {
    const { splits, ...row } = r as TyfRow & { splits: Split[] };
    const laps = normalizeSplits(splits, distance, row.timeMs);
    return laps ? { ...row, ...laps } : row;
  });
  return { ...header, date: date || toIso(new Date()), meet, rows: clean };
}

/** TYF'nin yıldızlı adını kayıtlı adla harf harf karşılaştırır: "Ay** Y***z" = "Ayşe Yılmaz". */
export function maskedNameMatches(masked: string, fullName: string) {
  const a = masked.trim().toLocaleLowerCase('tr-TR').split(/\s+/);
  const b = fullName.trim().toLocaleLowerCase('tr-TR').split(/\s+/);
  if (a.length !== b.length) return false;
  return a.every((word, w) => {
    const target = [...b[w]];
    const pattern = [...word];
    return pattern.length === target.length && pattern.every((c, i) => c === '*' || c === target[i]);
  });
}

export type Athlete = { id: string; firstName: string; lastName: string; birthYear: number; gender: 'K' | 'E' };
export type TyfMatch = { row: TyfRow; athlete: Athlete; confidence: 'auto' | 'review'; clubScore: number };

/** Kulüp, doğum yılı, cinsiyet ve ad deseni birlikte tutmalı. Birden çok aday varsa insan onayına düşer. */
export function matchAthletes(event: TyfEvent, clubName: string, athletes: Athlete[]): TyfMatch[] {
  const out: TyfMatch[] = [];
  for (const row of event.rows) {
    const clubScore = clubMatchScore(row.club, clubName);
    const clubClass = classifyMatch(clubScore);
    if (clubClass === 'none' || row.timeMs === null) continue;
    const candidates = athletes.filter((a) => a.gender === event.gender && a.birthYear === row.birthYear && maskedNameMatches(row.maskedName, `${a.firstName} ${a.lastName}`));
    if (!candidates.length) continue;
    out.push({ row, athlete: candidates[0], clubScore, confidence: clubClass === 'auto' && candidates.length === 1 ? 'auto' : 'review' });
  }
  return out;
}

export const resultKey = (studentId: string, e: Pick<TyfEvent, 'date' | 'stroke' | 'distance'>) =>
  normalizeName(`tyf ${studentId} ${e.date} ${e.stroke} ${e.distance}`).replace(/ /g, '-');

/** Bayrak ve start listesi gibi tabloya çevrilemeyen resmi PDF'i uygulamanın içinde çizer. */
export async function drawPdf(data: ArrayBuffer, host: HTMLElement) {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data }).promise;
  host.replaceChildren();
  for (let n = 1; n <= doc.numPages; n += 1) {
    const page = await doc.getPage(n);
    // Telefonun yüksek çözünürlüklü ekranında da yazılar net okunsun
    const viewport = page.getViewport({ scale: Math.max(1.6, Math.min(3, (window.devicePixelRatio || 1) * 1.2)) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.setAttribute('aria-label', `Resmi liste sayfa ${n}`);
    host.append(canvas);
    await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
  }
}

/** Tarayıcıda PDF'in bütün sayfalarındaki metni konumuyla okur. */
export async function readPdfPages(data: ArrayBuffer): Promise<PdfItem[][]> {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: PdfItem[][] = [];
  for (let n = 1; n <= doc.numPages; n += 1) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    pages.push(items.flatMap((i) => ('str' in i ? [{ x: i.transform[4], y: i.transform[5], text: i.str }] : [])));
  }
  return pages;
}

/** Tarayıcıda seçilen canlı sonuç PDF'ini okur. */
export async function readResultPdf(data: ArrayBuffer): Promise<TyfEvent | null> {
  return parseResultPages(await readPdfPages(data));
}
