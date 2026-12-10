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

/** Onay `waitMs` içinde gelirse sonucu döner, hata gelirse fırlatır; gelmezse yazma kuyrukta sayılır. */
export function settleLocal<T>(server: Promise<T>, tracker: PendingTracker, waitMs = 1200): Promise<{ value?: T; queued: boolean }> {
  const done = tracker.begin();
  return new Promise((resolve, reject) => {
    let queued = false;
    const timer = setTimeout(() => { queued = true; resolve({ queued: true }); }, waitMs);
    server.then((value) => {
      clearTimeout(timer);
      done();
      if (!queued) resolve({ value, queued: false });
    }, (error: unknown) => {
      clearTimeout(timer);
      done();
      if (queued) tracker.fail(error instanceof Error ? error.message : String(error));
      else reject(error);
    });
  });
}

export function savedMessage(count: number, queued: boolean): string {
  return queued
    ? `${count} antrenman derecesi cihaza kaydedildi, internet gelince gönderilecek.`
    : `${count} antrenman derecesi kaydedildi.`;
}
