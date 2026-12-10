// İnternetsiz kayıt: Firestore yazmayı önce cihaza alır, bağlantı gelince kendisi gönderir.
// Sunucu onayı gecikirse ekran beklemez; yazma "kuyrukta" sayılır ve burada izlenir.

export type PendingTracker = {
  /** Bir yazma başladı; dönen işlev yazma bitince (onay ya da hata) çağrılır. */
  begin(): () => void;
  /** Kuyruktaki bir yazma sunucuda reddedildi. */
  fail(message: string): void;
  snapshot(): { pending: number; lastError: string | null };
  subscribe(fn: () => void): () => void;
  clearError(): void;
};

export function createPendingTracker(): PendingTracker {
  let pending = 0;
  let lastError: string | null = null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((fn) => fn());
  return {
    begin() {
      pending += 1;
      emit();
      let closed = false;
      return () => {
        if (closed) return;
        closed = true;
        pending -= 1;
        emit();
      };
    },
    fail(message) { lastError = message; emit(); },
    snapshot: () => ({ pending, lastError }),
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    clearError() { lastError = null; emit(); },
  };
}

/** Uygulama genelindeki tek izleyici. */
export const pendingWrites = createPendingTracker();

/** Sunucunun reddettiği kuyruktaki yazmanın Türkçe açıklaması. */
export function writeErrorText(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
  return code === 'permission-denied' ? 'yetkiniz olmadığı için sunucu kabul etmedi.' : 'sunucu kabul etmedi.';
}

/**
 * Onay `waitMs` içinde gelirse sonucu döner, hata gelirse fırlatır.
 * Gelmezse yazma kuyrukta sayılır (yalnız o zaman bekleyen sayısına girer) ve çağıran devam eder.
 */
export function settleLocal<T>(server: Promise<T>, tracker: PendingTracker, waitMs = 1200): Promise<{ value?: T; queued: boolean }> {
  return new Promise((resolve, reject) => {
    let done: (() => void) | null = null;
    const timer = setTimeout(() => { done = tracker.begin(); resolve({ queued: true }); }, waitMs);
    server.then((value) => {
      clearTimeout(timer);
      if (done) done();
      else resolve({ value, queued: false });
    }, (error: unknown) => {
      clearTimeout(timer);
      if (done) { done(); tracker.fail(writeErrorText(error)); } else reject(error);
    });
  });
}

/** Para, kredi ve hesap açılışı gibi işlemler sunucu onayını bekler; internetsizken hiç başlamaz. */
export function strictWrite<T>(start: () => Promise<T>, online: boolean): Promise<T> {
  // İnternetsizken yazma hiç başlatılmaz; başlasaydı kuyruğa girip sonradan gönderilirdi.
  if (!online) return Promise.reject(new Error('Bu işlem için internet bağlantısı gerekli.'));
  return start();
}

export function savedMessage(count: number, queued: boolean): string {
  return queued
    ? `${count} antrenman derecesi cihaza kaydedildi, internet gelince gönderilecek.`
    : `${count} antrenman derecesi kaydedildi.`;
}
