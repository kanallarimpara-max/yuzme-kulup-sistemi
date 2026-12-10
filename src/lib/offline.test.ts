import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPendingTracker, savedMessage, settleLocal, strictWrite, writeErrorText } from './offline';

afterEach(() => { vi.useRealTimers(); });

describe('settleLocal', () => {
  it('onay süre içinde gelirse kuyrukta sayılmaz ve bekleyen düşer', async () => {
    const t = createPendingTracker();
    const r = await settleLocal(Promise.resolve('ok'), t, 50);
    expect(r).toEqual({ value: 'ok', queued: false });
    expect(t.snapshot().pending).toBe(0);
  });

  it('süre içinde gelen hata fırlatılır', async () => {
    const t = createPendingTracker();
    await expect(settleLocal(Promise.reject(new Error('izin yok')), t, 50)).rejects.toThrow('izin yok');
    expect(t.snapshot()).toEqual({ pending: 0, lastError: null });
  });

  it('onay gecikirse kuyrukta döner, onay gelince bekleyen düşer', async () => {
    vi.useFakeTimers();
    const t = createPendingTracker();
    let ack!: () => void;
    const server = new Promise<void>((r) => { ack = r; });
    const p = settleLocal(server, t, 100);
    await vi.advanceTimersByTimeAsync(100);
    expect(await p).toEqual({ queued: true });
    expect(t.snapshot().pending).toBe(1);
    ack();
    await vi.runAllTimersAsync();
    expect(t.snapshot().pending).toBe(0);
  });

  it('kuyruktan sonra gelen hata izleyiciye yazılır', async () => {
    vi.useFakeTimers();
    const t = createPendingTracker();
    let fail!: (e: Error) => void;
    const p = settleLocal(new Promise<void>((_, rej) => { fail = rej; }), t, 100);
    await vi.advanceTimersByTimeAsync(100);
    await p;
    fail(new Error('reddedildi'));
    await vi.runAllTimersAsync();
    expect(t.snapshot()).toEqual({ pending: 0, lastError: 'sunucu kabul etmedi.' });
  });

  it('abone bekleyen değişince haber alır, hata temizlenebilir', async () => {
    const t = createPendingTracker();
    const seen: number[] = [];
    const stop = t.subscribe(() => seen.push(t.snapshot().pending));
    const done = t.begin();
    done();
    t.fail('x');
    t.clearError();
    stop();
    t.begin();
    expect(seen).toEqual([1, 0, 0, 0]);
    expect(t.snapshot().lastError).toBeNull();
  });
});

describe('bekleyen sayısı yalnız gerçekten kuyrukta kalanı sayar', () => {
  it('süre içinde onaylanan ya da reddedilen yazma sayaca hiç girmez', async () => {
    const t = createPendingTracker();
    const seen: number[] = [];
    t.subscribe(() => seen.push(t.snapshot().pending));
    await settleLocal(Promise.resolve(1), t, 50);
    await settleLocal(Promise.reject(new Error('x')), t, 50).catch(() => undefined);
    expect(seen).toEqual([]);
  });
});

describe('strictWrite', () => {
  it('internet yokken sunucu onayı gereken işlemi Türkçe hatayla durdurur', async () => {
    const start = vi.fn(() => Promise.resolve('yazildi'));
    await expect(strictWrite(start, false)).rejects.toThrow('Bu işlem için internet bağlantısı gerekli.');
    expect(start).not.toHaveBeenCalled();
  });
  it('internet varken sunucu sonucunu bekler', async () => {
    await expect(strictWrite(() => Promise.resolve('ok'), true)).resolves.toBe('ok');
  });
});

describe('writeErrorText', () => {
  it('Firebase hata kodunu Türkçe metne çevirir', () => {
    expect(writeErrorText({ code: 'permission-denied', message: 'Missing or insufficient permissions.' })).toBe('yetkiniz olmadığı için sunucu kabul etmedi.');
    expect(writeErrorText(new Error('boom'))).toBe('sunucu kabul etmedi.');
  });
});

describe('savedMessage', () => {
  it('çevrimiçi ve çevrimdışı metinleri', () => {
    expect(savedMessage(3, false)).toBe('3 antrenman derecesi kaydedildi.');
    expect(savedMessage(3, true)).toBe('3 antrenman derecesi cihaza kaydedildi, internet gelince gönderilecek.');
  });
});
