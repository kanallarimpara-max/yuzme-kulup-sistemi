import { describe, expect, it } from 'vitest';
import { distanceMismatch, needsImage, stripNames, watchSessionId, watchSummary, workoutDistance } from './watch';
import type { WatchSession, Workout } from './types';

const workout = (id: string, metres: number): Workout => ({ id, clubId: 'c1', coachId: 'u1', title: 'x', sets: [{ name: 'a', reps: 1, distance: metres, stroke: 'Serbest', intervalMs: 60000, restMs: 0 }] });
const session = (date: string, avgHr?: number, workoutId?: string): WatchSession => ({
  id: watchSessionId('s1', date), clubId: 'c1', studentId: 's1', parentId: 'p1', coachId: 'u1', lessonId: 'l1', date,
  ...(workoutId ? { workoutId } : {}), metrics: avgHr ? { avgHr, maxHr: avgHr + 20, avgSpo2: 97 } : {}, source: 'metin', edited: false,
});

describe('saat verisi yardımcıları', () => {
  it('kayıt kimliği sporcu ve günden oluşur', () => {
    expect(watchSessionId('s1', '2026-12-08')).toBe('s1_2026-12-08');
  });

  it('bütün çocukların adları Türkçe harf ve büyük harf farkı gözetmeden silinir', () => {
    expect(stripNames('ELİF Yılmaz 45 dk', ['Elif', 'Yılmaz', 'Can'])).toBe('[ad] [ad] 45 dk');
    expect(stripNames(' Işıl ışıl', ['IŞIL'])).toBe(' [ad] [ad]');
    expect(stripNames('Canlı kayıt, Can', ['Can'])).toBe('Canlı kayıt, [ad]');
    expect(stripNames('Athlete: Ayse Kaya, OZGUR', ['Ayşe', 'Kaya', 'Özgür'])).toBe('Athlete: [ad] [ad], [ad]');
  });

  it('yazısı olmayan PDF resim yoluna gider', () => {
    expect(needsImage('  \n ')).toBe(true);
    expect(needsImage('Ortalama nabız 142 '.repeat(10))).toBe(false);
  });

  it('antrenman mesafesi setlerden hesaplanır', () => {
    expect(workoutDistance({ ...workout('w', 0), sets: [{ name: 'a', reps: 4, distance: 100, stroke: 'Serbest', intervalMs: 1, restMs: 0 }, { name: 'b', reps: 2, distance: 50, stroke: 'Sırt', intervalMs: 1, restMs: 0 }] })).toBe(500);
  });

  it('saat mesafesi yüzde 30 dan fazla saparsa uyarır', () => {
    expect(distanceMismatch(1400, 1000)).toBe(true);
    expect(distanceMismatch(1200, 1000)).toBe(false);
    expect(distanceMismatch(undefined, 1000)).toBe(false);
    expect(distanceMismatch(800, 0)).toBe(false);
  });
});

describe('saat verisi özeti', () => {
  it('kayıt yoksa özet yoktur', () => {
    expect(watchSummary([], [], '2026-12-08')).toBeNull();
  });

  it('son 30 günün dışındaki kayıt sayılmaz', () => {
    expect(watchSummary([session('2026-11-07', 150)], [], '2026-12-08')).toBeNull();
    expect(watchSummary([session('2026-11-08', 150)], [], '2026-12-08')?.sessions).toBe(1);
  });

  it('nabız ortalaması ve 100 metre başına nabız antrenman mesafesinden hesaplanır', () => {
    const s = watchSummary([session('2026-12-07', 140, 'w1'), session('2026-12-08', 150, 'w1')], [workout('w1', 1000)], '2026-12-08');
    expect(s).toMatchObject({ sessions: 2, avgHr: 145, maxHr: 170, avgSpo2: 97, minSpo2: null, hrPer100m: 14.5, trendPercent: null });
  });

  it('antrenmanı olmayan kayıtta 100 metre başına nabız hesaplanmaz', () => {
    const s = watchSummary([session('2026-12-08', 150)], [], '2026-12-08');
    expect(s?.hrPer100m).toBeNull();
    expect(JSON.stringify(s)).not.toMatch(/NaN|Infinity/);
  });

  it('son üç kaydın nabzı önceki üçe göre yüzde değişim olarak verilir', () => {
    const list = ['01', '02', '03'].map((d) => session(`2026-12-${d}`, 150)).concat(['04', '05', '06'].map((d) => session(`2026-12-${d}`, 135)));
    expect(watchSummary(list, [], '2026-12-08')?.trendPercent).toBe(-10);
  });
});

describe('saat PDF dosyası denetimi', () => {
  it('10 MB üstü dosya okunmadan reddedilir', async () => {
    const { prepareWatchRequest } = await import('./watchPdf');
    const big = new File([new Uint8Array(11_000_000)], 'saat.pdf', { type: 'application/pdf' });
    await expect(prepareWatchRequest(big, [])).rejects.toThrow('Dosya en fazla 10 MB olabilir.');
  });

  it('PDF olmayan dosya reddedilir', async () => {
    const { prepareWatchRequest } = await import('./watchPdf');
    await expect(prepareWatchRequest(new File(['x'], 'a.png', { type: 'image/png' }), [])).rejects.toThrow('Yalnız PDF yüklenebilir.');
  });
});

describe('velinin onayladığı değerler', () => {
  it('aralık dışı ve boş değerler kayda girmez, turlar ve cihaz korunur', async () => {
    const { cleanMetrics } = await import('./watch');
    expect(cleanMetrics({ avgHr: 142, maxHr: 400, avgSpo2: Number.NaN, calories: 0, device: 'Garmin', laps: [{ distanceM: 50, durationSec: 55 }] }))
      .toEqual({ avgHr: 142, device: 'Garmin', laps: [{ distanceM: 50, durationSec: 55 }] });
  });
});

describe('saat verisi sorgu kapsamı', () => {
  const u = (role: string, extra = {}) => ({ id: 'u1', clubId: 'c1', role, name: 'x', tag: '@x', isPublic: false, ...extra }) as never;
  it('her rol yalnız kuralın izin verdiği kayıtları sorgular', async () => {
    const { watchScope } = await import('./access');
    expect(watchScope(u('coach'))).toEqual({ clubId: 'c1', eq: ['coachId', 'u1'] });
    expect(watchScope(u('admin'))).toEqual({ clubId: 'c1' });
    expect(watchScope(u('parent'))).toEqual({ clubId: 'c1', eq: ['parentId', 'u1'] });
    expect(watchScope(u('secretary'))).toEqual({ skip: true });
    expect(watchScope(u('coach', { accountPlan: 'trainer' }))).toEqual({ skip: true });
    expect(watchScope(null)).toEqual({ skip: true });
  });
});

describe('onay geri çekmede güncel kayıt listesi', () => {
  it('dinleyici ilk sonucu hemen verse de bir kez okunur ve dinleyici kapanır', async () => {
    const { listOnce } = await import('./store');
    let open = 0;
    const store = { watch: (_n: string, _s: object, listener: (rows: { id: string }[]) => void) => { open += 1; listener([{ id: 'a' }, { id: 'b' }]); return () => { open -= 1; }; } };
    await expect(listOnce(store as never, 'watchSessions', { eq: ['parentId', 'p1'] })).resolves.toEqual([{ id: 'a' }, { id: 'b' }]);
    expect(open).toBe(0);
  });
});

describe('onay formundaki sayı girişi', () => {
  it('virgüllü ondalık okunur, süre dakikadan saniyeye çevrilir, geçersiz yazı boş sayılır', async () => {
    const { parseMetricInput, formatMetricInput } = await import('./watch');
    expect(parseMetricInput('durationSec', '45,5')).toBe(2730);
    expect(parseMetricInput('avgSpo2', '97,5')).toBe(97.5);
    expect(parseMetricInput('avgHr', ' 142 ')).toBe(142);
    expect(parseMetricInput('avgHr', 'abc')).toBeUndefined();
    expect(parseMetricInput('avgHr', '')).toBeUndefined();
    expect(formatMetricInput('durationSec', 2730)).toBe('45,5');
    expect(formatMetricInput('avgSpo2', 97.5)).toBe('97,5');
    expect(formatMetricInput('avgHr', undefined)).toBe('');
  });
});

describe('resimli PDF telefonda yazıya çevrilir', () => {
  const long = (s: string) => `${s} `.repeat(12);
  it('yazılı PDF de yazı tanıma çalışmaz, ad silinir', async () => {
    const { fromPdfText } = await import('./watchPdf');
    let called = 0;
    const r = await fromPdfText(long('Elif ortalama nabız 142'), ['Elif'], async () => { called += 1; return ''; });
    expect(called).toBe(0);
    expect(r.ocr).toBe(false);
    expect(r.text).not.toContain('Elif');
  });

  it('yazısız PDF de tanınan yazıdan ad silinir ve resim yapay zekâya gitmez', async () => {
    const { fromPdfText } = await import('./watchPdf');
    const r = await fromPdfText('  ', ['Ayşe', 'Kaya'], async () => long('AYSE KAYA Avg HR 140 bpm'));
    expect(r).toEqual({ text: long('[ad] [ad] Avg HR 140 bpm').slice(0, 12000), ocr: true });
    expect(Object.keys(r)).not.toContain('images');
  });

  it('tanıma da yazı bulamazsa okunamadı hatası verir', async () => {
    const { fromPdfText } = await import('./watchPdf');
    await expect(fromPdfText('', [], async () => ' ')).rejects.toThrow('Bu dosyadan yazı okunamadı.');
  });
});
