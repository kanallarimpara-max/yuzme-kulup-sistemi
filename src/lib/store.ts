import { useEffect, useMemo, useState } from 'react';
import { pendingWrites, settleLocal, strictWrite } from './offline';

/** strict: sunucu onayı beklenir, internetsizken işlem başlamaz (para, kredi, hesap açılışı). */
export type WriteOptions = { strict?: boolean };
const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;
/** İnternetsizken yazma beklemeden kuyruğa alınır; varken onay kısa süre beklenir. */
const waitMs = () => (isOnline() ? 1200 : 0);

// Firebase ayarı varsa Firestore, yoksa tarayıcıda çalışan demo deposu kullanılır.
// Ekranlar yalnızca bu dosyadaki API'yi bilir.

export type Row = { id: string; clubId?: string; createdAt?: number };
/** `id` tek belge, `contains` dizi alanı filtresidir. Ücretsiz okuma kotası için geniş dinleme yapılmaz. */
export type Scope = { clubId?: string; id?: string; contains?: [field: string, value: string]; eq?: [field: string, value: string | boolean]; within?: [field: string, values: string[]]; after?: [field: string, value: number]; skip?: boolean };
type Listener = (rows: Row[]) => void;

export interface DataStore {
  watch(name: string, scope: Scope, listener: Listener): () => void;
  add<T extends object>(name: string, data: T, options?: WriteOptions): Promise<string>;
  put<T extends object>(name: string, id: string, data: T, options?: WriteOptions): Promise<void>;
  update(name: string, id: string, patch: object): Promise<void>;
  remove(name: string, id: string): Promise<void>;
  get<T extends Row>(name: string, id: string): Promise<T | null>;
  /** Tüm yazımlar birlikte olur veya hiçbiri olmaz. Alanlar mevcut belgeyle birleştirilir. */
  batch(ops: BatchOp[], options?: WriteOptions): Promise<void>;
  serverTime(uid: string): Promise<number>;
}

export type BatchOp = { name: string; id: string; data: Record<string, unknown> };
type Increment = { __inc: number };
/** Sunucudaki değeri okumadan artırır; aynı anda yapılan işlemlerde bakiye kaybolmaz. */
export const inc = (n: number): Increment => ({ __inc: n });
const isInc = (v: unknown): v is Increment => typeof v === 'object' && v !== null && '__inc' in v;

export const firebaseEnabled = Boolean(import.meta.env?.VITE_FIREBASE_PROJECT_ID);

/** Demo deposunun süzgeci; Firestore sorgusuyla aynı anlamdadır. */
export function matchesScope(r: Row, scope: Scope): boolean {
  const field = (name: string) => (r as unknown as Record<string, unknown>)[name];
  if (scope.skip) return false;
  if (scope.id && r.id !== scope.id) return false;
  if (scope.eq && field(scope.eq[0]) !== scope.eq[1]) return false;
  if (scope.within && !scope.within[1].includes(String(field(scope.within[0])))) return false;
  if (scope.clubId && r.clubId !== scope.clubId) return false;
  if (scope.contains) {
    const list = field(scope.contains[0]);
    if (!Array.isArray(list) || !list.includes(scope.contains[1])) return false;
  }
  if (scope.after) {
    const v = field(scope.after[0]);
    if (typeof v !== 'number' || v <= scope.after[1]) return false;
  }
  return true;
}

const KEY = 'yuzme-kulup:v1';
export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

class LocalStore implements DataStore {
  private data: Record<string, Row[]> = {};
  private listeners = new Set<{ name: string; scope: Scope; listener: Listener }>();
  private channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(KEY) : null;

  constructor() {
    this.load();
    if (this.channel) {
      this.channel.onmessage = () => {
        this.load();
        this.emit();
      };
    }
  }

  private load() {
    try {
      this.data = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    } catch {
      this.data = {};
    }
  }

  private commit() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      console.warn('Demo verisi tarayıcıya kaydedilemedi.');
    }
    this.channel?.postMessage('changed');
    this.emit();
  }

  private rows(name: string, scope: Scope) {
    return (this.data[name] ?? []).filter((r) => matchesScope(r, scope));
  }

  private emit() {
    this.listeners.forEach((l) => l.listener(this.rows(l.name, l.scope)));
  }

  isEmpty() {
    return Object.keys(this.data).length === 0;
  }

  seed(data: Record<string, Row[]>) {
    this.data = data;
    this.commit();
  }

  watch(name: string, scope: Scope, listener: Listener) {
    const entry = { name, scope, listener };
    this.listeners.add(entry);
    listener(this.rows(name, scope));
    return () => void this.listeners.delete(entry);
  }

  async add<T extends object>(name: string, data: T) {
    const id = newId();
    (this.data[name] ??= []).push({ ...data, id, createdAt: Date.now() });
    this.commit();
    return id;
  }

  async put<T extends object>(name: string, id: string, data: T) {
    const rows = (this.data[name] ??= []);
    const row = { ...data, id } as Row;
    const i = rows.findIndex((r) => r.id === id);
    if (i >= 0) rows[i] = row;
    else rows.push({ ...row, createdAt: Date.now() });
    this.commit();
  }

  async update(name: string, id: string, patch: object) {
    const rows = this.data[name] ?? [];
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) throw new Error('Kayıt bulunamadı');
    rows[i] = { ...rows[i], ...patch };
    this.commit();
  }

  async remove(name: string, id: string) {
    this.data[name] = (this.data[name] ?? []).filter((r) => r.id !== id);
    this.commit();
  }

  async get<T extends Row>(name: string, id: string) {
    return ((this.data[name] ?? []).find((r) => r.id === id) as T | undefined) ?? null;
  }

  async batch(ops: BatchOp[]) {
    for (const { name, id, data } of ops) {
      const rows = (this.data[name] ??= []);
      const i = rows.findIndex((r) => r.id === id);
      const before = (i >= 0 ? rows[i] : { id }) as Row & Record<string, unknown>;
      const next: Record<string, unknown> = { ...before };
      for (const [key, value] of Object.entries(data)) next[key] = isInc(value) ? Number(before[key] ?? 0) + value.__inc : value;
      if (i >= 0) rows[i] = next as Row;
      else rows.push(next as Row);
    }
    this.commit();
  }

  async serverTime() {
    return Date.now();
  }
}

const PUSH_COLLECTIONS = new Set(['notices', 'messages', 'calls']);

class FirestoreStore implements DataStore {
  private sdk = (async () => {
    const [{ getApp, getApps, initializeApp }, firestore] = await Promise.all([import('firebase/app'), import('firebase/firestore')]);
    const env = import.meta.env;
    const app = getApps().length ? getApp() : initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    });
    // Veri cihazda kalıcı saklanır (IndexedDB): internetsiz açılışta görülür, internetsiz yazma bağlantı gelince gönderilir.
    // Kalıcı önbellek açılamazsa (gizli pencere vb.) bellek önbelleğiyle devam edilir.
    let database: ReturnType<typeof firestore.getFirestore>;
    try {
      database = firestore.initializeFirestore(app, { localCache: firestore.persistentLocalCache({ tabManager: firestore.persistentMultipleTabManager() }) });
    } catch {
      database = firestore.getFirestore(app);
    }
    // Yalnız geliştirmede; yayın derlemesine girmez.
    if (import.meta.env.DEV && env.VITE_USE_EMULATOR === '1') firestore.connectFirestoreEmulator(database, '127.0.0.1', 8080);
    return { db: database, ...firestore };
  })();

  watch(name: string, scope: Scope, listener: Listener) {
    let stop = () => {};
    let closed = false;
    if (scope.skip) {
      listener([]);
      return () => {};
    }
    // Oturum kapanınca dinleyici izin hatası alır; ekran boş listeye düşer.
    // Hesap yeni açıldığında veya hesap değiştirildiğinde yetki birkaç saniye geç ulaşabilir;
    // Firestore hata alan dinleyiciyi kapattığı için artan aralıklarla birkaç kez yeniden bağlanılır.
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const denied = (error: Error) => {
      console.warn(`${name} okunamadı:`, error.message);
      listener([]);
      if (closed || tries >= RETRY_MS.length) return;
      timer = setTimeout(() => { if (!closed) void start(); }, RETRY_MS[tries++]);
    };
    const start = () => this.sdk.then((f) => {
      if (closed) return;
      stop();
      if (scope.id) {
        stop = f.onSnapshot(f.doc(f.db, name, scope.id), (d) => listener(d.exists() ? [{ ...d.data(), id: d.id }] : []), denied);
        return;
      }
      const ref = f.collection(f.db, name);
      // Kulüp filtresi hem veri izolasyonu hem de ücretsiz okuma kotası için zorunludur.
      const filters = [
        ...(scope.clubId ? [f.where('clubId', '==', scope.clubId)] : []),
        ...(scope.eq ? [f.where(scope.eq[0], '==', scope.eq[1])] : []),
        ...(scope.within ? [f.where(scope.within[0], 'in', scope.within[1].slice(0, 30))] : []),
        ...(scope.contains ? [f.where(scope.contains[0], 'array-contains', scope.contains[1])] : []),
        ...(scope.after ? [f.where(scope.after[0], '>', scope.after[1])] : []),
      ];
      stop = f.onSnapshot(f.query(ref, ...filters), (snap) => listener(snap.docs.map((d) => ({ ...d.data(), id: d.id }))), denied);
    });
    void start();
    return () => {
      closed = true;
      if (timer) clearTimeout(timer);
      stop();
    };
  }

  async add<T extends object>(name: string, data: T, options?: WriteOptions) {
    const f = await this.sdk;
    // Kimlik cihazda üretilir; internetsiz de hemen döner, kayıt bağlantı gelince gönderilir.
    const ref = f.doc(f.collection(f.db, name));
    const id = ref.id;
    const start = () => f.setDoc(ref, { ...data, createdAt: Date.now() });
    if (options?.strict) await strictWrite(start, isOnline());
    else {
      const write = start();
      // Bildirim kayıt sunucuya ulaşınca gider; kuyrukta bekleyen kayıt için de bağlantı gelince gider.
      if (PUSH_COLLECTIONS.has(name)) void write.then(() => import('./push')).then((p) => p.notifyPush(name, id)).catch(() => undefined);
      await settleLocal(write, pendingWrites, waitMs());
      return id;
    }
    // Bildirim hatası asıl kaydı etkilemez.
    if (PUSH_COLLECTIONS.has(name)) void import('./push').then((p) => p.notifyPush(name, id)).catch(() => undefined);
    return id;
  }

  async put<T extends object>(name: string, id: string, data: T, options?: WriteOptions) {
    const f = await this.sdk;
    const start = () => f.setDoc(f.doc(f.db, name, id), data);
    if (options?.strict) await strictWrite(start, isOnline());
    else await settleLocal(start(), pendingWrites, waitMs());
  }

  async update(name: string, id: string, patch: object) {
    const f = await this.sdk;
    await settleLocal(f.updateDoc(f.doc(f.db, name, id), patch as Record<string, unknown>), pendingWrites, waitMs());
  }

  async remove(name: string, id: string) {
    const f = await this.sdk;
    await settleLocal(f.deleteDoc(f.doc(f.db, name, id)), pendingWrites, waitMs());
  }

  async get<T extends Row>(name: string, id: string) {
    const f = await this.sdk;
    const snap = await f.getDoc(f.doc(f.db, name, id));
    return snap.exists() ? ({ ...snap.data(), id: snap.id } as T) : null;
  }

  async batch(ops: BatchOp[], options?: WriteOptions) {
    const f = await this.sdk;
    const batch = f.writeBatch(f.db);
    for (const { name, id, data } of ops) {
      const row = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, isInc(v) ? f.increment(v.__inc) : v]));
      batch.set(f.doc(f.db, name, id), row, { merge: true });
    }
    if (options?.strict) await strictWrite(() => batch.commit(), isOnline());
    else await settleLocal(batch.commit(), pendingWrites, waitMs());
  }

  async serverTime(uid: string) {
    const f = await this.sdk;
    const ref = f.doc(f.db, 'clockSync', uid);
    await f.setDoc(ref, { at: f.serverTimestamp() });
    const snap = await f.getDocFromServer(ref);
    return (snap.data()?.at as { toMillis(): number }).toMillis();
  }
}

/** İzin hatasından sonra yeniden bağlanma bekleme süreleri (ms). */
const RETRY_MS = [1500, 4000, 10000];

export const localStore = firebaseEnabled ? null : new LocalStore();
export const db: DataStore = localStore ?? new FirestoreStore();

export function useCollection<T extends Row>(name: string, scope: Scope = {}): T[] {
  const [rows, setRows] = useState<T[]>([]);
  useEffect(() => db.watch(name, scope, (next) => setRows(next as T[])), [name, scope.clubId, scope.id, scope.skip, scope.contains?.join('|'), scope.eq?.join('|'), scope.within?.flat().join('|'), scope.after?.join('|')]);
  return rows;
}

/** Kuralların ayrı sorgu istediği iki listeyi tekrarsız birleştirir. */
export function useMerged<T extends Row>(name: string, first: Scope, second: Scope): T[] {
  const a = useCollection<T>(name, first);
  const b = useCollection<T>(name, second);
  return useMemo(() => [...new Map([...a, ...b].map((r) => [r.id, r])).values()], [a, b]);
}

/** Bir sorgunun o anki sonucunu bir kez okur ve dinleyiciyi kapatır. İzin hatasında boş liste döner. */
export function listOnce<T extends Row>(store: Pick<DataStore, 'watch'>, name: string, scope: Scope): Promise<T[]> {
  return new Promise((resolve) => {
    let done = false;
    let stop: (() => void) | undefined;
    stop = store.watch(name, scope, (rows) => {
      if (done) return;
      done = true;
      resolve(rows as T[]);
      // Dinleyici ilk sonucu watch dönmeden verebilir; kapatma bir sonraki adıma bırakılır.
      queueMicrotask(() => stop?.());
    });
  });
}
