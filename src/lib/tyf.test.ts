import { describe, expect, it } from 'vitest';
import { maskedNameMatches, matchAthletes, parseEventTitle, parseResultPages, type PdfItem } from './tyf';

// Tamamen kurgusal veri. Gerçek sporcu sonucu depoya konmaz.
const row = (y: number, rank: string, name: string, club: string, time: string, laps: string): PdfItem[] => [
  { x: 119, y: y + 2, text: name }, { x: 452, y: y + 2, text: time }, { x: 42, y, text: rank }, { x: 80, y, text: '4/1' },
  { x: 381, y, text: '2015' }, { x: 119, y: y - 8, text: club }, { x: 433, y: y - 6, text: laps },
];
const page: PdfItem[] = [
  { x: 125, y: 798, text: 'KURGUSAL ULUSAL MÜSABAKA' }, { x: 299, y: 786, text: '22.11.2026' }, { x: 220, y: 740, text: 'Kadınlar 100m Serbest' },
  { x: 35, y: 716, text: 'Sıra' }, { x: 381, y: 716, text: 'D.Yılı' },
  ...row(698, '1', 'Ze**ep Ş***n', 'Mavi Dalga Spor Kulübü', '1:21.86', '50m 38.75 100m 1:21.86'),
  ...row(674, '2', 'De*** K**a', 'Başka Spor Kulübü', '1:24.37', '50m 40.74 100m 1:24.37'),
  ...row(650, '', 'Ze**ep Ş***n', 'Mavi Dalga S.K.', 'DSQ', ''),
];

describe('TYF sonuç PDF ayrıştırma', () => {
  it('olay başlığını çözer, bayrağı atlar', () => {
    expect(parseEventTitle('Erkekler 200m Karışık')).toEqual({ distance: 200, stroke: 'karisik', gender: 'E' });
    expect(parseEventTitle('Kadınlar 4 x 50m Serbest')).toBeNull();
  });
  it('sporcu, kulüp, derece ve lapları ayırır', () => {
    const event = parseResultPages([page])!;
    expect([event.gender, event.distance, event.stroke, event.date]).toEqual(['K', 100, 'serbest', '2026-11-22']);
    expect(event.rows).toHaveLength(3);
    expect(event.rows[0]).toMatchObject({ rank: 1, maskedName: 'Ze**ep Ş***n', birthYear: 2015, club: 'Mavi Dalga Spor Kulübü', timeMs: 81860, lapsMs: [38750, 81860] });
    expect(event.rows[2]).toMatchObject({ rank: null, timeMs: null, status: 'DSQ' });
  });
  it('sayfa sonundaki DSQ listesi ne satır olur ne üstteki dereceyi siler', () => {
    const list = [...page.slice(0, 5), ...row(698, '1', 'Ze**ep Ş***n', 'Mavi Dalga Spor Kulübü', '1:21.86', ''),
      { x: 31.2, y: 678, text: 'DSQ' }, { x: 56.6, y: 678, text: 'De*** K**a' }, { x: 153, y: 678, text: 'Başka Spor Kulübü' }];
    const { rows } = parseResultPages([list])!;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ timeMs: 81860, status: '' });
  });
  it('önceki grubun diskalifiye notunu ad sanmaz', () => {
    const items = [...page.slice(0, 5), { x: 133, y: 688, text: '(15:16 - SW 4.4 - Hatalı çıkış)' }, ...row(660, '1', 'Ze**ep Ş***n', 'Mavi Dalga Spor Kulübü', '1:21.86', '')];
    expect(parseResultPages([items])!.rows[0]).toMatchObject({ maskedName: 'Ze**ep Ş***n', club: 'Mavi Dalga Spor Kulübü', timeMs: 81860 });
  });
  it('farklı uzunluktaki uzun yarış bloklarını ve son satırdaki ara süreyi kaybetmez', () => {
    const head: PdfItem[] = [{ x: 220, y: 740, text: 'Kadınlar 400m Serbest' }, { x: 299, y: 786, text: '22.11.2026' }, { x: 35, y: 716, text: 'Sıra' }, { x: 381, y: 716, text: 'D.Yılı' }];
    // Kısa blok: ad 700, doğum yılı 693. Uzun blok: ad 680, doğum yılı 643; orta nokta (668) adın altında kalır.
    const items: PdfItem[] = [...head,
      { x: 119, y: 700, text: 'Ad* K***u' }, { x: 452, y: 700, text: '5:00.00' }, { x: 42, y: 693, text: '1' }, { x: 381, y: 693, text: '2012' }, { x: 119, y: 691, text: 'Kurgu SK' },
      { x: 119, y: 680, text: 'Ec* K***u' }, { x: 452, y: 680, text: '6:00.00' }, { x: 119, y: 671, text: 'Kurgu SK' }, { x: 426, y: 671, text: '100m 1:20.00' }, { x: 426, y: 662, text: '200m 2:50.00' },
      { x: 42, y: 643, text: '2' }, { x: 381, y: 643, text: '2012' }, { x: 426, y: 630, text: '300m 4:25.00' }, { x: 426, y: 615, text: '400m 6:00.00' }];
    const { rows } = parseResultPages([items])!;
    expect(rows.map((r) => [r.rank, r.maskedName, r.timeMs])).toEqual([[1, 'Ad* K***u', 300000], [2, 'Ec* K***u', 360000]]);
    expect(rows[1].lapsMs).toEqual([80000, 170000, 265000, 360000]);
    // Tek sporculu sayfada son ara süre, adın doğum yılına uzaklığından daha aşağıdadır.
    const single: PdfItem[] = [...head, { x: 119, y: 640, text: 'Ad* K***u' }, { x: 452, y: 640, text: '6:00.00' }, { x: 119, y: 631, text: 'Kurgu SK' }, { x: 426, y: 631, text: '100m 1:20.00' },
      { x: 42, y: 604, text: '1' }, { x: 381, y: 604, text: '2012' }, { x: 426, y: 598, text: '200m 2:50.00' }, { x: 426, y: 581, text: '300m 4:25.00' }, { x: 426, y: 564, text: '400m 6:00.00' }];
    expect(parseResultPages([single])!.rows[0].lapsMs).toEqual([80000, 170000, 265000, 360000]);
  });
  it('ad ve kulüp başındaki katılım kısaltmasını atar', () => {
    const items = [...page.slice(0, 5), ...row(698, '1', '(Fd) Ze**ep Ş***n', '(Tk) Mavi Dalga Spor Kulübü', '1:21.86', '')];
    expect(parseResultPages([items])!.rows[0]).toMatchObject({ maskedName: 'Ze**ep Ş***n', club: 'Mavi Dalga Spor Kulübü' });
  });
  it('sütunları solda olan eski PDF düzenini okur', () => {
    const old = (y: number, rank: string, name: string, time: string): PdfItem[] => [
      { x: 111, y: y + 4, text: name }, { x: 42, y, text: rank }, { x: 80, y, text: '4' }, { x: 354, y, text: '2015' }, { x: 417, y, text: time }, { x: 111, y: y - 5, text: 'Kurgu SK' },
    ];
    const items: PdfItem[] = [{ x: 219, y: 783, text: 'Kadınlar 100m Serbest' }, { x: 299, y: 767, text: '17.07.2026' }, { x: 35, y: 744, text: 'Sıra' }, { x: 354, y: 744, text: 'D.Yılı' }, { x: 420, y: 744, text: 'Derece' },
      ...old(724, '1', 'Ada Kurgu', '1:13.38'), ...old(699, '2', 'Ece Kurgu', '1:14.69')];
    // Sütun yeri başlığı olmayan sonraki sayfada da geçerlidir.
    expect(parseResultPages([items, old(780, '3', 'Su Kurgu', '1:15.25')])!.rows.map((r) => [r.rank, r.maskedName, r.birthYear, r.club, r.timeMs])).toEqual([
      [1, 'Ada Kurgu', 2015, 'Kurgu SK', 73380], [2, 'Ece Kurgu', 2015, 'Kurgu SK', 74690], [3, 'Su Kurgu', 2015, 'Kurgu SK', 75250]]);
  });
  it('yıldızlı adı harf harf eşleştirir', () => {
    expect(maskedNameMatches('Ze**ep Ş***n', 'Zeynep Şahin')).toBe(true);
    expect(maskedNameMatches('Ze**ep Ş***n', 'Zeynep Şahinoğlu')).toBe(false);
    expect(maskedNameMatches('Ze**ep Ş***n', 'Zehrap Kahin')).toBe(false);
  });
  it('yalnız kendi kulübünü ve doğru sporcuyu alır', () => {
    const event = parseResultPages([page])!;
    const zeynep = { id: 's1', firstName: 'Zeynep', lastName: 'Şahin', birthYear: 2015, gender: 'K' as const };
    const matches = matchAthletes(event, 'Mavi Dalga SK', [zeynep, { ...zeynep, id: 's2', birthYear: 2014 }, { ...zeynep, id: 's3', gender: 'E' }]);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ confidence: 'auto', athlete: { id: 's1' } });
  });
  it('aynı desene uyan iki sporcuyu insan onayına bırakır', () => {
    const event = parseResultPages([page])!;
    const a = { id: 'a', firstName: 'Zeynep', lastName: 'Şahin', birthYear: 2015, gender: 'K' as const };
    expect(matchAthletes(event, 'Mavi Dalga SK', [a, { ...a, id: 'b', lastName: 'Şakin' }])[0].confidence).toBe('review');
  });
});
