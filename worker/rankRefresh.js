// Uygulama açılınca istenen Türkiye sıralaması kontrolü. Worker TYF'ye gitmez ve PDF okumaz; bu işi GitHub'daki sıralama işi yapar.
// Kilit (rankRefresh/current) istemciye kapalıdır. Ekranın okuduğu özet rankStatus/current belgesindedir.
import { firestoreToken } from './push.js';

/** Bu süre içinde kontrol yapıldıysa ya da istendiyse yeni kontrol başlatılmaz. */
export const MIN_GAP = 30 * 60000;
const RUNNING = 3 * 60000;

const root = (env) => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const ints = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }]));

/** attemptAt: işin son kontrol denemesi, requestedAt: uygulamadan gelen son istek. */
export function refreshState(attemptAt, requestedAt, now) {
  if (now - attemptAt < RUNNING) return 'running';
  if (now - attemptAt < MIN_GAP) return 'fresh';
  if (now - requestedAt < MIN_GAP) return 'queued';
  return 'start';
}

/** GitHub'daki işi hemen başlatır. Anahtar tanımlı değilse ya da GitHub yanıt vermezse iş kendi saatinde çalışır. */
async function dispatch(env) {
  if (!env.GITHUB_DISPATCH_TOKEN || !env.GITHUB_REPOSITORY) return false;
  const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPOSITORY}/actions/workflows/sonuclar.yml/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_DISPATCH_TOKEN}`, Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json', 'User-Agent': 'cloudflare-worker', 'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ ref: 'main', inputs: { tek_tarama: 'true' } }),
  }).catch(() => null);
  return Boolean(res?.ok);
}

export async function refreshRanks(env, json, now = Date.now()) {
  if (!env.FIREBASE_SERVICE_ACCOUNT) return json({ error: 'Servis ayarlanmadı.' }, 503);
  const headers = { Authorization: `Bearer ${await firestoreToken(env)}`, 'Content-Type': 'application/json' };
  const res = await fetch(`${root(env)}/rankRefresh/current`, { headers });
  if (!res.ok && res.status !== 404) return json({ error: 'Güncelleme durumu okunamadı.' }, 502);
  const saved = res.ok ? await res.json() : null;
  const at = (key) => Number(saved?.fields?.[key]?.integerValue ?? 0);
  const state = refreshState(at('attemptAt'), at('requestedAt'), now);
  if (state !== 'start') return json({ state });
  // Belge okunduktan sonra değiştiyse yazım reddedilir: aynı anda giriş yapanlardan yalnız biri işi başlatır.
  const claim = await fetch(`${root(env)}:commit`, {
    method: 'POST', headers,
    body: JSON.stringify({ writes: [{
      update: { name: `${root(env).split('/v1/')[1]}/rankRefresh/current`, fields: ints({ requestedAt: now }) },
      updateMask: { fieldPaths: ['requestedAt'] },
      currentDocument: saved ? { updateTime: saved.updateTime } : { exists: false },
    }] }),
  });
  if (!claim.ok) {
    const reason = (await claim.json().catch(() => null))?.error?.status;
    return ['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED'].includes(reason)
      ? json({ state: 'queued' }) : json({ error: 'Kontrol başlatılamadı.' }, 502);
  }
  return json({ state: (await dispatch(env)) ? 'started' : 'queued' });
}

/** Yalnız GitHub işi çağırır (kimlik results.js içinde denetlenir). Hata bildirimi son başarılı tarihleri değiştirmez. */
export async function saveRankStatus(env, auth, body, json, now = Date.now()) {
  const updated = body?.updated;
  if (!['attempt', 'ok', 'error'].includes(body?.phase)
    || (updated !== undefined && !(body.phase === 'ok' && Number.isInteger(updated) && updated > 1_600_000_000_000 && updated <= now + 300000))) {
    return json({ error: 'Geçersiz durum.' }, 400);
  }
  const [target, row] = body.phase === 'attempt' ? ['rankRefresh', { attemptAt: now }]
    : body.phase === 'error' ? ['rankStatus', { state: 'error' }]
      : ['rankStatus', { state: 'ok', checkedAt: now, ...(updated === undefined ? {} : { updatedAt: updated }) }];
  const mask = Object.keys(row).map((k) => `updateMask.fieldPaths=${k}`).join('&');
  const saved = await fetch(`${root(env)}/${target}/current?${mask}`, {
    method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: ints(row) }),
  });
  return saved.ok ? json({ saved: true }) : json({ error: 'Durum kaydedilemedi.' }, 502);
}
