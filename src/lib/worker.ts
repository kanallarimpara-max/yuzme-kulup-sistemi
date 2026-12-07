import { firebaseEnabled } from './store';
import type { LiveMeet } from './tyfLinks';
import type { Meal } from './nutrition';
import type { AiPlan } from './aiWorkout';
import type { WatchMetrics } from './types';
import { istanbulDate } from './format';
import { dayDiff } from './season';

const base = (import.meta.env.VITE_WORKER_URL ?? '').replace(/\/$/, '');
export const workerEnabled = Boolean(base && firebaseEnabled);

/** Sunucunun reddettiği istek. 409, bilgilerin bu sırada değiştiğini gösterir. */
export class WorkerError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function call(path: string, init: RequestInit = {}) {
  const [{ getApp }, { getAuth }] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const token = await getAuth(getApp()).currentUser?.getIdToken();
  if (!token) throw new Error('Oturum gerekli.');
  const res = await fetch(`${base}${path}`, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } })
    .catch(() => { throw new Error('Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.'); });
  if (!res.ok) throw new WorkerError((await res.json().catch(() => null))?.error ?? 'İşlem tamamlanamadı.', res.status);
  return res;
}

export type RankRefreshState = 'running' | 'fresh' | 'started' | 'queued';
/** Türkiye sıralaması için sunucudan yenileme kontrolü ister. Tekrarları sunucu eler. */
export async function refreshRanks(): Promise<RankRefreshState> {
  return (await (await call('/ranks/refresh', { method: 'POST' })).json()).state;
}

export type MenuReview = {
  date: string; needed: boolean; choice: number; reason: string; ai: boolean; note: string; quote?: string;
  input?: { workouts: number; minutes: number; effort: number | null };
  source?: { id: string; title: string; authors: string; license: string; notice: string };
  children: { studentId: string; version: string; approved: boolean; meals: Meal[]; plan: string; changes: string[]; blocked: string }[];
};
export type TodayMenu = { date: string; menu: null | { meals: Meal[]; plan: string } };
const MENU_DAYS = 60;
const postMenu = async (path: string, body: object) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try { return await (await call(`/season/menu/${path}`, { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json(); }
  catch (error) { if (controller.signal.aborted) throw new Error('Menü servisi zamanında yanıt vermedi. Yeniden deneyin.'); throw error; }
  finally { clearTimeout(timer); }
};

export function menuPreparationMessage(next: MenuReview): string {
  if (!next.needed) return next.note || 'Bu tarih için kayıtlı antrenman veya yarış bulunamadı.';
  const ready = next.children.filter(c => !c.blocked).length;
  if (!ready) return 'İşlem tamamlandı ancak menüler hazırlanamadı. Aşağıdaki sporcu bazlı eksik bilgileri kontrol edin.';
  return `${next.ai ? 'Yapay zekâ yeniden analiz etti.' : 'Kurallı menü hazırlandı; yapay zekâ analizi kullanılmadı.'} ${ready} sporcu için menü onayınızı bekliyor. Aynı antrenmana uygun olduğu için yiyecekler aynı kalabilir.`;
}

const queues = new Map<string, Promise<unknown>>();
/** Aynı anahtarın işleri sırayla çalışır. Böylece kayıt ve ekran aynı menü için iki kez yapay zekâ hakkı harcamaz. */
export function inOrder<T>(key: string, run: () => Promise<T>): Promise<T> {
  const next = (queues.get(key) ?? Promise.resolve()).catch(() => undefined).then(run);
  queues.set(key, next);
  const clear = () => { if (queues.get(key) === next) queues.delete(key); };
  next.then(clear, clear);
  return next;
}

export const prepareSeasonMenu = (input: { lessonId: string; date: string; choice?: 0 | 1 | 2 | number; retry?: boolean }): Promise<MenuReview> =>
  inOrder(`${input.lessonId}/${input.date}`, () => postMenu('prepare', input));
export const approveSeasonMenu = (input: { lessonId: string; date: string; versions: Record<string, string> }): Promise<MenuReview> =>
  inOrder(`${input.lessonId}/${input.date}`, () => postMenu('approve', input));
export const todaySeasonMenu = (studentId: string): Promise<TodayMenu> => postMenu('today', { studentId });

export type MenuState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; menu: TodayMenu['menu'] };
/** Veli menüsü: yenilemede eski menü hemen gizlenir. Yalnız son isteğin, istendiği güne ait yanıtı gösterilir. */
export function menuLoader(load: () => Promise<TodayMenu>, today: () => string, show: (state: MenuState) => void) {
  let turn = 0;
  return {
    async refresh() {
      const mine = turn += 1;
      const asked = today();
      show({ kind: 'loading' });
      const result = await load().catch(() => null);
      if (mine !== turn) return;
      show(!result ? { kind: 'error' } : { kind: 'ready', menu: result.date === asked && today() === asked ? result.menu : null });
    },
    stop() { turn += 1; },
  };
}

const inMenuRange = (today: string, day: string) => day >= today && dayDiff(day, today) <= MENU_DAYS;
/** Antrenörün sezon sayfasında hazırlanan günler: bugün, yarın ve uygunsa seçili gün. */
export function menuDays(today: string, picked: string): string[] {
  const tomorrow = new Date(Date.parse(`${today}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
  return [...new Set([today, tomorrow, ...(inMenuRange(today, picked) ? [picked] : [])])];
}

/** Antrenman kaydedildikten sonra menüleri hazırlar. Menü hatası kaydı etkilemez; sonuç antrenöre yazılır. */
export async function prepareAfterSave(lessonId: string, dates: string[], run = prepareSeasonMenu): Promise<string> {
  const saved = 'Antrenman kaydedildi.';
  const today = istanbulDate();
  const days = [...new Set(dates)].filter((d) => inMenuRange(today, d));
  if (!lessonId || !days.length || (run === prepareSeasonMenu && !workerEnabled)) return saved;
  const results = await Promise.allSettled(days.map((date) => run({ lessonId, date })));
  if (results.some((r) => r.status === 'rejected')) return `${saved} Menü hazırlanamadı; sezon sayfasında yeniden deneyin.`;
  return results.some((r) => r.status === 'fulfilled' && r.value.needed) ? `${saved} Menü sezon sayfasında onayınızı bekliyor.` : saved;
}

export async function syncSeasonPlan(lessonId:string):Promise<{count:number}> {
  return (await call('/season/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lessonId})})).json();
}

export async function seasonDraft(body: object):Promise<{set:{reps:number;distance:number;rest:number};focus:string;cue:string;reason:string;quote:string;source:import('./season').Study}> {
  return (await call('/season/draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
}

export async function liveMeet(url: string): Promise<LiveMeet & { url: string }> {
  return (await call(`/tyf/meet-detail?url=${encodeURIComponent(url)}`)).json();
}

export async function meetPdf(url: string) {
  return (await call(`/tyf/pdf?url=${encodeURIComponent(url)}`)).arrayBuffer();
}

export async function pushNotify(collection: string, id: string): Promise<{ done: boolean; retry?: boolean }> {
  const res = await call('/push/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ collection, id }) });
  return res.json();
}

/** Dosya Worker üzerinden yüklenir; oturum, tür, boyut ve günlük hak orada denetlenir. */
export async function signedUpload(file: File): Promise<string> {
  if (file.size > 10_000_000) throw new Error('Dosya en fazla 10 MB olabilir.');
  const body = new FormData();
  body.append('file', file);
  return (await (await call('/files/upload', { method: 'POST', body })).json()).url as string;
}

/** Yapay zekâya ad, kulüp veya kimlik gönderilmez; yalnız sayısal özet gider. */
export async function aiAnalysis(summary: object): Promise<string> {
  const res = await call('/ai/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ summary }) });
  return (await res.json()).text;
}

export type SessionAiRequest = { task: 'analiz' | 'program'; period?: 'gunluk' | 'haftalik' | 'aylik'; minutes?: number; daysPerWeek?: number; pool?: '25m' | '50m'; note?: string; group: object };

/** Dersteki sporcular numarayla gider; ad ve kimlik gönderilmez. */
export async function aiSession(request: SessionAiRequest): Promise<string> {
  return (await aiProgram(request)).text;
}

/** Günlük ve haftalık programda Worker forma aktarılabilir yapılı planı da döner. */
export async function aiProgram(request: SessionAiRequest): Promise<{ text: string; plan: AiPlan | null }> {
  const res = await call('/ai/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
  const body = await res.json();
  return { text: String(body.text ?? '').replace(/\*\*|^#+\s*/gm, ''), plan: Array.isArray(body.plan?.days) ? body.plan as AiPlan : null };
}

/** Saat PDF'inden değer okutur. Metinde ad silinmiştir; PDF'in kendisi gönderilmez. */
export async function readWatch(body: { text: string } | { images: string[] }): Promise<{ metrics: WatchMetrics; source: 'metin' | 'resim' }> {
  const res = await call('/watch/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.json();
}
