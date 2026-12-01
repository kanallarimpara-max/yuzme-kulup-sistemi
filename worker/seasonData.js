// Sezon eşitlemesi ve onaylı menü aynı Firestore okumalarını kullanır.
import { firestoreToken } from './push.js';
import { docFields } from './reminders.js';

const IN_LIMIT = 30;
export const safeId = (id) => typeof id === 'string' && /^[\w-]{1,180}$/.test(id);
export const typed = (v) => {
  if (Array.isArray(v)) return { arrayValue: { values: v.map(typed) } };
  if (typeof v === 'object') return { mapValue: { fields: typedFields(v) } };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v };
};
export const typedFields = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typed(v)]));
const rowOf = (d) => ({ ...docFields(d), id: d.name.split('/').pop(), updated: d.updateTime });

export async function seasonStore(env) {
  const base = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const url = `https://firestore.googleapis.com/v1/${base}`;
  const headers = { Authorization: `Bearer ${await firestoreToken(env)}`, 'Content-Type': 'application/json' };
  const post = (path, body) => fetch(url + path, { method: 'POST', headers, body: JSON.stringify(body) });

  /** Ham belge; yoksa null. */
  async function raw(path) {
    const res = await fetch(`${url}/${path}`, { headers });
    if (res.status === 404) return null;
    if (!res.ok) throw Error(`Firestore ${res.status}`);
    return res.json();
  }
  async function get(path) {
    const d = await raw(path);
    return d ? rowOf(d) : null;
  }
  /** Var olan belgeler, kimliğe göre. Çocuk sayısından bağımsız tek istek. */
  async function many(paths) {
    if (!paths.length) return {};
    const res = await post(':batchGet', { documents: paths.map((p) => `${base}/${p}`) });
    if (!res.ok) throw Error(`Firestore ${res.status}`);
    return Object.fromEntries((await res.json()).filter((r) => r.found).map((r) => [r.found.name.split('/').pop(), rowOf(r.found)]));
  }
  async function rows(name, field, value, only) {
    const groups = Array.isArray(value) ? Array.from({ length: Math.ceil(value.length / IN_LIMIT) }, (_, i) => value.slice(i * IN_LIMIT, (i + 1) * IN_LIMIT)) : [value];
    const found = await Promise.all(groups.map(async (v) => {
      const res = await post(':runQuery', { structuredQuery: {
        ...(only ? { select: { fields: only.map((fieldPath) => ({ fieldPath })) } } : {}),
        from: [{ collectionId: name }], where: { fieldFilter: { field: { fieldPath: field }, op: Array.isArray(v) ? 'IN' : 'EQUAL', value: typed(v) } },
      } });
      if (!res.ok) throw Error(`Firestore ${res.status}`);
      return (await res.json()).filter((r) => r.document).map((r) => rowOf(r.document));
    }));
    return found.flat();
  }
  /** Yazım sonucu; koşul tutmazsa null. */
  async function commit(writes) {
    const res = await post(':commit', { writes });
    if (res.ok) return res.json();
    const status = (await res.json().catch(() => null))?.error?.status;
    if (res.status === 409 || status === 'FAILED_PRECONDITION') return null;
    throw Error(`Firestore ${res.status}`);
  }
  return { base, raw, get, many, rows, commit };
}

/** Takvime bağlı hedefte güncel yarış adı ve tarihi geçerlidir. */
export const linkedTargets = (targets, clubRaces, official) => targets.map((t) => {
  const event = t.source === 'tyf' ? official.find((r) => r.id === t.eventId) : t.source === 'kulup' ? clubRaces.find((r) => r.id === t.eventId) : null;
  return { ...t, title: event?.title ?? t.title, start: event?.startDate ?? t.start, end: event?.endDate ?? t.end };
});
