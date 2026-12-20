import type { Standard } from './rules';

// Barajlar tek belgeye sığsın ve uygulama güncellemesi gerekmesin diye sıkıştırılmış tutulur.
export type TitledStandard = Standard & { title: string; when: string; source: string };
type PackedRow = [number, 'katilim' | 'harcirah', '25m' | '50m', 'K' | 'E', number, number | null, Standard['stroke'], number, number];
/**
 * born, rows ile aynı sırada doğum yıllarıdır. Eski uygulama sürümleri yalnız rows okur; satır biçimi bu yüzden
 * değişmez, ayrı alan onları bozmaz.
 */
export type PackedStandards = { sources: Array<[string, string, string]>; rows: PackedRow[]; born?: Array<[number | null, number] | null> };

export function packStandards(list: TitledStandard[]): PackedStandards {
  const sources: Array<[string, string, string]> = [];
  const index = new Map<string, number>();
  const rows = list.map((s): PackedRow => {
    const key = `${s.title}\n${s.when}\n${s.source}`;
    if (!index.has(key)) {
      index.set(key, sources.length);
      sources.push([s.title, s.when, s.source]);
    }
    return [index.get(key)!, s.kind!, s.pool!, s.gender, s.age, s.maxAge ?? null, s.stroke, s.distance, s.timeMs];
  });
  return list.some((s) => s.born) ? { sources, rows, born: list.map((s) => s.born ?? null) } : { sources, rows };
}

export function unpackStandards(packed: PackedStandards): TitledStandard[] {
  return packed.rows.map(([src, kind, pool, gender, age, maxAge, stroke, distance, timeMs], i) => {
    const [title, when, source] = packed.sources[src];
    const born = packed.born?.[i];
    return { title, when, source, kind, pool, gender, age, ...(maxAge === null ? {} : { maxAge }), ...(born ? { born } : {}), stroke, distance, timeMs } as TitledStandard;
  });
}

const STROKES = new Set(['serbest', 'sirt', 'kurbaga', 'kelebek', 'karisik']);

/** Bozuk veya eksik reglaman çıktısı canlı barajların yerine geçemez. */
export function validPacked(value: unknown): value is PackedStandards {
  const p = value as PackedStandards;
  if (!p || !Array.isArray(p.sources) || !Array.isArray(p.rows) || p.rows.length < 100 || p.rows.length > 20000 || p.sources.length > 100) return false;
  if (!p.sources.every((s) => Array.isArray(s) && s.length === 3 && s.every((x) => typeof x === 'string' && x.length < 400))
    || !p.sources.every((s) => s[2].startsWith('https://dosya.tyf.gov.tr/'))) return false;
  const year = (y: unknown) => Number.isInteger(y) && (y as number) >= 1900 && (y as number) <= 2100;
  if (p.born !== undefined && (!Array.isArray(p.born) || p.born.length !== p.rows.length
    || !p.born.every((b) => b === null || (Array.isArray(b) && b.length === 2 && year(b[1]) && (b[0] === null || (year(b[0]) && b[0] <= b[1])))))) return false;
  return p.rows.every((r) => Array.isArray(r) && r.length === 9 && Number.isInteger(r[0]) && r[0] >= 0 && r[0] < p.sources.length
    && (r[1] === 'katilim' || r[1] === 'harcirah') && (r[2] === '25m' || r[2] === '50m') && (r[3] === 'K' || r[3] === 'E')
    && Number.isInteger(r[4]) && r[4] > 0 && r[4] < 100 && (r[5] === null || (Number.isInteger(r[5]) && r[5] >= r[4]))
    && STROKES.has(r[6]) && Number.isInteger(r[7]) && r[7] >= 25 && r[7] <= 1500 && Number.isInteger(r[8]) && r[8] > 5000 && r[8] < 3600000);
}
