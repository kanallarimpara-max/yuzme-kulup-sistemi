# İnternetsiz Antrenör Modu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Antrenör internetsiz derece girebilsin, kronometreyi tek cihazda kullanabilsin. Kayıtlar internet gelince kendiliğinden gönderilsin.

**Architecture:** Firestore kalıcı önbelleğe (IndexedDB) geçer. Depo yazmaları sunucu onayını sonsuz beklemez: kısa sürede onay gelmezse "kuyrukta" sayılıp döner. Bekleyen yazmalar ve geç gelen hatalar küçük bir izleyicide tutulur. Üst şerit ve derece ekranı bu izleyiciyi okur.

**Tech Stack:** React + TypeScript + Vite, Firebase JS SDK (firestore), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-cevrimdisi-antrenor-design.md`

## Global Constraints

- Ücretsiz altyapı, yeni servis yok.
- Aynı kod Android (Capacitor), Windows (Electron) ve web'de çalışır.
- Güvenlik kuralları (`firestore.rules`) değişmez.
- Arayüz dili Türkçe. Metinler kısa ve net.
- Demo deposu (`LocalStore`) davranışı değişmez.
- `docs/MIMARI.md` güncel tutulur.

## Review Focus

1. Sunucu onayından önce, bekleme süresi içinde gelen hata (ör. yetki reddi) çağırana fırlatılmalı, "kuyrukta" sayılmamalı.
2. Bekleme süresinden sonra gelen hata kaybolmamalı, izleyicide görünmeli.
3. Onay geldiğinde bekleyen sayısı düşmeli; aynı yazma iki kez sayılmamalı.
4. Kalıcı önbellek açılamazsa (gizli pencere, ikinci sekme) uygulama bellek önbelleğiyle çalışmaya devam etmeli.
5. İnternetsiz `syncClock` eşitlemeyi "yapıldı" diye işaretlememeli; internet gelince yeniden denenmeli.

---

### Task 1: Çevrimdışı yazma izleyicisi

**Files:**
- Create: `src/lib/offline.ts`
- Test: `src/lib/offline.test.ts`

**Interfaces:**
- Produces:
  - `settleLocal<T>(server: Promise<T>, tracker: PendingTracker, waitMs?: number): Promise<{ value?: T; queued: boolean }>`. Varsayılan `waitMs = 1200`.
  - `createPendingTracker(): PendingTracker`
  - `type PendingTracker = { begin(): () => void; fail(message: string): void; snapshot(): { pending: number; lastError: string | null }; subscribe(fn: () => void): () => void; clearError(): void }`
  - `export const pendingWrites: PendingTracker` (uygulama geneli tek örnek)
  - `savedMessage(count: number, queued: boolean): string`

- [ ] **Step 1: Failing tests**

```ts
import { describe, expect, it, vi } from 'vitest';
import { createPendingTracker, savedMessage, settleLocal } from './offline';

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
    expect(t.snapshot().pending).toBe(0);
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
    ack(); await vi.runAllTimersAsync();
    expect(t.snapshot().pending).toBe(0);
    vi.useRealTimers();
  });
  it('kuyruktan sonra gelen hata izleyiciye yazılır', async () => {
    vi.useFakeTimers();
    const t = createPendingTracker();
    let fail!: (e: Error) => void;
    const p = settleLocal(new Promise<void>((_, rej) => { fail = rej; }), t, 100);
    await vi.advanceTimersByTimeAsync(100); await p;
    fail(new Error('reddedildi')); await vi.runAllTimersAsync();
    expect(t.snapshot()).toEqual({ pending: 0, lastError: 'reddedildi' });
    vi.useRealTimers();
  });
});

describe('savedMessage', () => {
  it('çevrimiçi ve çevrimdışı metinleri', () => {
    expect(savedMessage(3, false)).toBe('3 antrenman derecesi kaydedildi.');
    expect(savedMessage(3, true)).toBe('3 antrenman derecesi cihaza kaydedildi, internet gelince gönderilecek.');
  });
});
```

- [ ] **Step 2:** `npx vitest run src/lib/offline.test.ts` → FAIL (modül yok).
- [ ] **Step 3:** `src/lib/offline.ts` yaz. `settleLocal`: `begin()` ile sayacı artır, `server` ile `waitMs` zamanlayıcısını yarıştır; sunucu sonucu her durumda `done()` çağırır; zamanlayıcı önce biterse `{queued:true}` döner ve sonraki ret `fail(message)` ile yazılır.
- [ ] **Step 4:** Aynı komut → PASS.
- [ ] **Step 5:** Commit `feat: cevrimdisi yazma izleyicisi`.

### Task 2: Firestore kalıcı önbellek ve beklemeyen yazmalar

**Files:**
- Modify: `src/lib/store.ts` (`FirestoreStore.sdk`, `add`, `put`, `update`, `remove`, `batch`)
- Modify: `src/lib/clock.ts` (`syncClock`)
- Test: `src/lib/offline.test.ts` (clock testi ayrı dosyada: `src/lib/clock.test.ts` mevcutsa ona ekle)

**Interfaces:**
- Consumes: `settleLocal`, `pendingWrites` (Task 1).
- Produces: `DataStore` imzası değişmez. `add` kimliği istemcide üretir (`doc(collection(db, name))`).

- [ ] **Step 1: Failing test** (`src/lib/clock.test.ts`): `navigator.onLine` false iken `syncClock('u1')` `db.serverTime`'ı çağırmaz ve sonraki çevrimiçi çağrıda çağırır. `db.serverTime` `vi.spyOn` ile izlenir.
- [ ] **Step 2:** `npx vitest run src/lib/clock.test.ts` → FAIL.
- [ ] **Step 3:**
  - `syncClock`: `navigator.onLine === false` ise erken dön, `syncedFor` ayarlanmaz.
  - `sdk`: `firestore.initializeFirestore(app, { localCache: firestore.persistentLocalCache({ tabManager: firestore.persistentMultipleTabManager() }) })` try içinde; hata olursa `firestore.getFirestore(app)`.
  - `add`: `const ref = f.doc(f.collection(f.db, name)); await settleLocal(f.setDoc(ref, {...data, createdAt: Date.now()}), pendingWrites); return ref.id;` Push bildirimi yalnız `queued === false` iken tetiklenir.
  - `put`, `update`, `remove`, `batch`: sunucu sözü `settleLocal(..., pendingWrites)` ile sarılır.
- [ ] **Step 4:** `npx vitest run` → tümü PASS; `npx tsc --noEmit` → hata yok.
- [ ] **Step 5:** Commit `feat: firestore kalici onbellek, internetsiz yazma`.

### Task 3: Üst şerit, derece ekranı ve notlar

**Files:**
- Create: `src/lib/useOffline.ts` (hook)
- Modify: `src/App.tsx` (`ShellBody`, `ErrorToast`'un yanına `<OfflineBar />`)
- Modify: `src/pages/coach/ResultsEntry.tsx` (submit mesajı, not)
- Modify: `src/pages/TimerControl.tsx` (not)
- Modify: `src/styles.css` (`.offline-bar`)
- Modify: `docs/MIMARI.md`

**Interfaces:**
- Consumes: `pendingWrites`, `savedMessage` (Task 1).
- Produces: `useOffline(): { online: boolean; pending: number; lastError: string | null; clearError(): void }` (`online`/`offline` pencere olayları + `pendingWrites.subscribe`).

- [ ] **Step 1:** `OfflineBar` metinleri:
  - Çevrimdışı: "İnternet yok. Kayıtlar cihazda tutuluyor" + bekleyen varsa " · N kayıt gönderilmeyi bekliyor".
  - Çevrimiçi ve bekleyen > 0: "N kayıt gönderiliyor…".
  - `lastError`: "Bekleyen bir kayıt sunucuda reddedildi: …" ve kapat düğmesi.
  - Hiçbiri yoksa hiçbir şey gösterilmez.
- [ ] **Step 2:** `ResultsEntry.submit`: `db.add` hemen döner; mesaj `savedMessage(parsed.length, !navigator.onLine || pendingWrites.snapshot().pending > 0)`.
- [ ] **Step 3:** Derece ve kronometre yönetim ekranına not: "İnternetsiz kullanmak için havuza gitmeden önce bu ekranı internetteyken bir kez açın." (`help-note` sınıfı).
- [ ] **Step 4:** Doğrulama: `npm test`, `npm run build` geçer. Tarayıcıda (preview) antrenör girişiyle DevTools ağ kesme ile: derece gir → mesaj ve şerit; ağı aç → şerit kaybolur, kayıt Firestore'da.
- [ ] **Step 5:** `docs/MIMARI.md` depo bölümüne kalıcı önbellek ve `offline.ts` notu. Commit `feat: cevrimdisi serit ve derece mesaji`.
