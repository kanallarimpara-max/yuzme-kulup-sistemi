// Onaylı menü uç noktalarını bellek içi Firestore ve taklit yapay zekâ ile dener: npm run test:worker
import assert from 'node:assert/strict';
import worker from './index.js';
import { resetPushCache } from './push.js';
import { trToday } from './reminders.js';

const PROJECT = 'menu-testi';
const BASE = `projects/${PROJECT}/databases/(default)/documents`;
const FS = `https://firestore.googleapis.com/v1/${BASE}`;
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
const pkcs8 = Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64');
const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
async function tokenFor(uid) {
  const now = Math.floor(Date.now() / 1000);
  const head = `${b64({ alg: 'RS256', kid: 'k1' })}.${b64({ aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`, sub: uid, iat: now - 10, exp: now + 600 })}`;
  return `${head}.${Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(head))).toString('base64url')}`;
}

const enc = (v) => Array.isArray(v) ? { arrayValue: { values: v.map(enc) } }
  : typeof v === 'object' ? { mapValue: { fields: encFields(v) } }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v };
const encFields = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, enc(v)]));
const dec = (v) => 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue
  : 'arrayValue' in v ? (v.arrayValue.values ?? []).map(dec) : Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, dec(x)]));

const TODAY = trToday(Date.now());
const day = (k, from = TODAY) => new Date(Date.parse(`${from}T12:00:00Z`) + k * 86400000).toISOString().slice(0, 10);
const SET = { name: 'Ana set', reps: 8, distance: 50, stroke: 'Serbest', intervalMs: 60000, restMs: 20000 };
const NUTRITION = { clubId: 'kulup1', allergens: [], plant: false, general: '', heavy: '', taper: '', preRace: '', afterRace: '', checkedAt: '2026-12-01', consentAt: '2026-12-01' };
const CHILD_STUDY = { id: 'PMC9', title: 'Nutritional intakes of adolescent swimmers', authors: 'Yazar', license: 'https://creativecommons.org/licenses/by/4.0/', notice: '', abstract: 'Adolescent swimmers reported their usual dietary intake before training.' };
const ADULT_STUDY = { ...CHILD_STUDY, id: 'PMC8', title: 'Elite collegiate swimmers nutrition' };
const ANSWER = { id: 'PMC9', sentence: 0, menu: 1, reason: 'Uzun aerobik set için karbonhidratlı ana öğün seçildi.' };

function fixture(today = TODAY) {
  const f = {
    date: today, docs: new Map(), ai: [], requests: 0, writes: 0, aiFault: '', quota: 0, conflict: false, answer: ANSWER, uid: 'c1', version: 0,
    reset() {
      f.docs = new Map(); f.ai = []; f.requests = 0; f.writes = 0; f.aiFault = ''; f.quota = 0; f.conflict = false; f.answer = ANSWER; f.uid = 'c1';
      f.put('users/c1', { role: 'coach', clubId: 'kulup1' });
      f.put('users/c2', { role: 'coach', clubId: 'kulup1' });
      f.put('users/admin1', { role: 'admin', clubId: 'kulup1' });
      f.put('users/p1', { role: 'parent', clubId: 'kulup1' });
      f.put('users/p2', { role: 'parent', clubId: 'kulup1' });
      f.put('lessons/l1', { clubId: 'kulup1', coachIds: ['c1'], startTime: '17:00', endTime: '18:30', weekdays: [0, 1, 2, 3, 4, 5, 6], startDate: '2020-01-01', endDate: '2099-01-01' });
      f.put('lessons/l2', { clubId: 'kulup1', coachIds: ['c1', 'c2'], startTime: '17:00', endTime: '18:30', weekdays: [1], startDate: '2020-01-01', endDate: '2099-01-01' });
      for (const [s, p] of [['s1', 'p1'], ['s2', 'p2']]) {
        f.put(`students/${s}`, { clubId: 'kulup1', lessonId: 'l1', coachId: 'c1', parentId: p, firstName: 'Çocuk', lastName: 'Deneme' });
        f.put(`athleteNutrition/${s}`, NUTRITION);
      }
      f.put('workouts/w1', { clubId: 'kulup1', lessonId: 'l1', coachId: 'c1', date: today, title: 'Antrenman', sets: [SET] });
      f.put(`seasonLoads/l1_${today}`, { clubId: 'kulup1', lessonId: 'l1', date: today, minutes: 75, effort: 6 });
      f.library([CHILD_STUDY]);
      return f;
    },
    put(path, row) { f.version += 1; f.docs.set(path, { row, updated: `2026-01-01T00:00:00.${String(f.version).padStart(6, '0')}Z` }); },
    set(path, patch) { f.put(path, { ...f.docs.get(path)?.row, ...patch }); },
    remove(path) { f.docs.delete(path); },
    library(studies) { f.put('seasonLibrary/current', { payload: JSON.stringify(studies) }); },
    fault(kind) {
      if (kind === 'long') f.set('workouts/w1', { sets: Array.from({ length: 45 }, (_, i) => ({ ...SET, distance: i % 2 ? 25 : 50 })) });
      else if (kind === 'badset') f.set('workouts/w1', { sets: [{ ...SET, reps: 1e12 }] });
      else if (kind === 'quota') f.quota = 99;
      else f.aiFault = kind;
    },
    raceAround(start, end) {
      f.put('seasonTargets/hedef', { clubId: 'kulup1', lessonId: 'l1', title: 'Yarış', start: day(start, today), end: day(end, today), time: '09:00', finish: '17:00', priority: 'A', source: 'ozel', eventId: '' });
    },
    onlyWorkout(id) {
      f.remove('workouts/w1');
      f.put(`workouts/${id}`, { clubId: 'kulup1', lessonId: 'l1', coachId: 'c1', date: today, title: 'Antrenman', sets: [SET] });
    },
    conflictNextCommit() { f.conflict = true; },
    as(uid) { return { prepare: (x) => f.call('prepare', { lessonId: 'l1', date: today, ...x }, uid), approve: (r) => f.call('approve', body(r), uid), today: (s = 's1') => f.call('today', { studentId: s }, uid) }; },
    prepare(x) { return f.as('c1').prepare(x); },
    approve(r) { return f.as('c1').approve(r); },
    today(s = 's1') { return f.as(s === 's2' ? 'p2' : 'p1').today(s); },
    async approveAll() {
      const r = (await f.prepare()).body;
      assert.equal((await f.approve(r)).status, 200);
      assert.ok((await f.today('s1')).body.menu);
      assert.ok((await f.today('s2')).body.menu);
      return r;
    },
    async call(path, data, uid) {
      f.requests = 0;
      const headers = { 'Content-Type': 'application/json', ...(uid ? { Authorization: `Bearer ${await tokenFor(uid)}` } : {}) };
      const res = await worker.fetch(new Request(`https://w.test/season/menu/${path}`, { method: 'POST', headers, body: JSON.stringify(data) }), f.env);
      return { status: res.status, body: await res.json() };
    },
  };
  const body = (r) => ({ lessonId: 'l1', date: today, versions: Object.fromEntries(r.children.filter((c) => !c.blocked).map((c) => [c.studentId, c.version])) });
  f.env = {
    FIREBASE_PROJECT_ID: PROJECT,
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'test@example.invalid', private_key: `-----BEGIN PRIVATE KEY-----\n${pkcs8}\n-----END PRIVATE KEY-----\n` }),
    AI: { run: async (_model, input) => {
      f.requests += 1;
      f.ai.push(JSON.stringify(input.messages[1].content));
      f.lastAi = JSON.parse(input.messages[1].content);
      if (f.aiFault === 'error') throw new Error('kapalı');
      if (f.aiFault === 'invalid') return { response: '{"menu":7}' };
      if (f.aiFault === 'dose') return { response: JSON.stringify({ ...ANSWER, reason: 'Antrenmandan önce 60 gram karbonhidrat verin.' }) };
      return { response: JSON.stringify(f.answer) };
    } },
  };
  return f.reset();
}

let active;
const docJson = (path) => ({ name: `${BASE}/${path}`, fields: encFields(active.docs.get(path).row), updateTime: active.docs.get(path).updated });
globalThis.fetch = async (url, init = {}) => {
  const target = String(url);
  active.requests += 1;
  if (target === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'x', expires_in: 3600 });
  if (!target.startsWith(FS)) {
    if (target.includes('googleapis.com')) return Response.json({ keys: [jwk] });
    throw new Error(`beklenmeyen istek: ${target}`);
  }
  if (target === `${FS}:batchGet`) {
    return Response.json(JSON.parse(init.body).documents.map((name) => {
      const path = name.slice(BASE.length + 1);
      return active.docs.has(path) ? { found: docJson(path) } : { missing: name };
    }).reverse());
  }
  if (target === `${FS}:runQuery`) {
    const q = JSON.parse(init.body).structuredQuery;
    const { field, op, value } = q.where.fieldFilter;
    const wanted = op === 'IN' ? value.arrayValue.values.map(dec) : [dec(value)];
    assert.ok(wanted.length <= 30);
    // Sıra güvenilmezdir: sonuç ters döner.
    const found = [...active.docs.keys()].filter((p) => p.startsWith(`${q.from[0].collectionId}/`) && wanted.includes(active.docs.get(p).row[field.fieldPath])).reverse();
    return Response.json(found.length ? found.map((p) => ({ document: docJson(p) })) : [{ readTime: 'x' }]);
  }
  if (target === `${FS}:commit`) {
    const { writes } = JSON.parse(init.body);
    if (writes[0].transform) { active.quota += 1; return Response.json({ writeResults: [{ transformResults: [{ integerValue: String(active.quota) }] }] }); }
    if (active.conflict) { active.conflict = false; return Response.json({ error: { status: 'FAILED_PRECONDITION' } }, { status: 400 }); }
    for (const w of writes) {
      const path = w.update.name.slice(BASE.length + 1); const old = active.docs.get(path); const pre = w.currentDocument ?? {};
      if ((pre.exists === false && old) || (pre.updateTime && pre.updateTime !== old?.updated)) return Response.json({ error: { status: 'FAILED_PRECONDITION' } }, { status: 400 });
    }
    for (const w of writes) { active.writes += 1; active.put(w.update.name.slice(BASE.length + 1), Object.fromEntries(Object.entries(w.update.fields).map(([k, v]) => [k, dec(v)]))); }
    return Response.json({ writeResults: writes.map(() => ({ updateTime: 'x' })) });
  }
  const path = decodeURIComponent(target.slice(FS.length + 1).split('?')[0]);
  return active.docs.has(path) ? Response.json(docJson(path)) : new Response('{}', { status: 404 });
};

const checks = [];
const test = (name, run) => checks.push([name, run]);

test('tek analiz yapar ve kişisel veri göndermez', async (f) => {
  f.set('students/s1', { firstName: 'GIZLI' });
  f.set('workouts/w1', { title: 'GIZLI', description: 'GIZLI', sets: [{ ...SET, name: 'GIZLI', stroke: 'GIZLI' }] });
  f.set('athleteNutrition/s1', { allergens: ['sut'], general: 'GIZLI' });
  await f.prepare();
  const writes = f.writes;
  const r = await f.prepare();
  assert.equal(r.status, 200);
  assert.equal(r.body.ai, true);
  assert.equal(r.body.choice, 1);
  assert.equal(r.body.source.id, 'PMC9');
  assert.equal(r.body.quote, CHILD_STUDY.abstract);
  assert.equal(f.ai.length, 1);
  assert.equal(f.writes, writes);
  const sent = JSON.stringify(f.lastAi);
  assert.ok(!f.ai[0].includes('GIZLI'));
  for (const secret of ['s1', 's2', 'p1', 'c1', 'l1', 'w1', 'kulup1', 'sut', 'Çocuk', 'Deneme']) assert.ok(!sent.includes(`"${secret}"`), secret);
  assert.deepEqual(f.lastAi.sets, [{ reps: 8, distance: 50, stroke: 'diğer', swimSeconds: 60, restSeconds: 20 }]);
  assert.equal(f.lastAi.minutes, 75);
  assert.equal(f.lastAi.effort, 6);
});

test('onaydan önce menü yok, sonra yalnız öğün ve plan var', async (f) => {
  assert.equal((await f.today()).body.menu, null);
  const r = (await f.prepare()).body;
  assert.equal((await f.today()).body.menu, null);
  const approved = await f.approve(r);
  assert.equal(approved.status, 200);
  assert.ok(approved.body.children.every((c) => c.approved));
  const t = (await f.today()).body;
  assert.equal(t.date, f.date);
  assert.deepEqual(Object.keys(t).sort(), ['date', 'menu']);
  assert.deepEqual(Object.keys(t.menu).sort(), ['meals', 'plan']);
  assert.ok(t.menu.meals.length);
  assert.equal(t.menu.plan, '');
});

test('alerjiye göre değişen menüyü yalnız antrenör açıklamasıyla görür', async (f) => {
  f.set('athleteNutrition/s1', { allergens: ['sut', 'gluten'] });
  const r = (await f.prepare()).body;
  const one = r.children.find((c) => c.studentId === 's1');
  assert.ok(one.changes.includes('Yoğurt yerine Muz'));
  assert.deepEqual(r.children.find((c) => c.studentId === 's2').changes, []);
  await f.approve(r);
  const text = JSON.stringify((await f.today()).body);
  for (const word of ['Yoğurt', 'ekmek', 'sut', 'gluten', 'yerine']) assert.ok(!text.includes(word), word);
});

const LESSON_CHANGES = [
  ['antrenman seti', (f) => f.set('workouts/w1', { sets: [{ ...SET, reps: 9 }] })],
  ['ikinci antrenman', (f) => f.put('workouts/w2', { clubId: 'kulup1', lessonId: 'l1', coachId: 'c1', date: f.date, sets: [SET] })],
  ['antrenmanın silinmesi', (f) => f.remove('workouts/w1')],
  ['ders yükü', (f) => f.set(`seasonLoads/l1_${f.date}`, { minutes: 30 })],
  ['zorluk', (f) => f.set(`seasonLoads/l1_${f.date}`, { effort: 9 })],
  ['yarış hedefi', (f) => f.raceAround(0, 0)],
  ['ders saati', (f) => f.set('lessons/l1', { startTime: '18:00' })],
];
for (const [name, change] of LESSON_CHANGES) test(`${name} değişince bütün onaylar düşer`, async (f) => {
  await f.approveAll();
  change(f);
  assert.equal((await f.today('s1')).body.menu, null);
  assert.equal((await f.today('s2')).body.menu, null);
});

test('bağlı kulüp yarışının tarihi değişince bütün onaylar düşer', async (f) => {
  f.put('clubRaces/yaris', { clubId: 'kulup1', title: 'Yarış', startDate: day(40), endDate: day(40) });
  f.put('seasonTargets/hedef', { clubId: 'kulup1', lessonId: 'l1', title: 'Yarış', start: day(40), end: day(40), time: '09:00', finish: '17:00', priority: 'A', source: 'kulup', eventId: 'yaris' });
  await f.approveAll();
  f.set('clubRaces/yaris', { startDate: day(1), endDate: day(1) });
  assert.equal((await f.today('s1')).body.menu, null);
  assert.equal((await f.today('s2')).body.menu, null);
});

const CHILD_CHANGES = [
  ['alerji', (f) => f.set('athleteNutrition/s1', { allergens: ['soya'] })],
  ['bitkisel beslenme', (f) => f.set('athleteNutrition/s1', { plant: true })],
  ['diyetisyen planı', (f) => f.set('athleteNutrition/s1', { general: 'Yeni plan' })],
  ['rızanın geri alınması', (f) => f.set('athleteNutrition/s1', { consentAt: '' })],
  ['yarış programı', (f) => f.put('raceEntries/r1', { clubId: 'kulup1', studentId: 's1', raceDayId: 'x', startDate: day(1), endDate: day(1), events: [{ name: '50m Serbest' }] })],
  ['başka derse geçiş', (f) => f.set('students/s1', { lessonId: 'l2' })],
  ['başka antrenöre geçiş', (f) => f.set('students/s1', { coachId: 'c2' })],
];
for (const [name, change] of CHILD_CHANGES) test(`${name} yalnız ilgili onayı düşürür`, async (f) => {
  await f.approveAll();
  change(f);
  assert.equal((await f.today('s1')).body.menu, null);
  assert.ok((await f.today('s2')).body.menu);
});

test('antrenör dersten çıkarılınca onay geçmez', async (f) => {
  await f.approveAll();
  f.set('lessons/l1', { coachIds: ['c2'] });
  assert.equal((await f.today()).body.menu, null);
});

test('eski sürüm, eşzamanlı onay ve boş onay reddedilir', async (f) => {
  const old = (await f.prepare()).body;
  f.set('workouts/w1', { sets: [{ ...SET, reps: 9 }] });
  const stale = await f.approve(old);
  assert.equal(stale.status, 409);
  assert.equal(stale.body.error, 'Bilgiler değişti. Menüyü yeniden hazırlayın.');
  f.reset();
  const current = (await f.prepare()).body;
  f.conflictNextCommit();
  assert.equal((await f.approve(current)).status, 409);
  assert.equal((await f.today()).body.menu, null);
  assert.equal((await f.as('c1').approve({ children: [] })).status, 400);
  f.conflictNextCommit();
  assert.equal((await f.prepare({ choice: 2 })).status, 409);
});

test('tek çocuğun bilgisi değişirse diğerinin önceki onayı korunur', async (f) => {
  await f.approveAll();
  f.set('athleteNutrition/s1', { allergens: ['soya'] });
  const r = (await f.prepare()).body;
  assert.deepEqual(Object.fromEntries(r.children.map((c) => [c.studentId, c.approved])), { s1: false, s2: true });
  assert.equal((await f.approve({ children: r.children.filter((c) => c.studentId === 's1') })).status, 200);
  assert.ok((await f.today('s1')).body.menu);
  assert.ok((await f.today('s2')).body.menu);
});

test('seçenek değişince onay düşer, yapay zekâ gerekçesi kalkar', async (f) => {
  await f.approveAll();
  const r = (await f.prepare({ choice: 2 })).body;
  assert.equal(r.choice, 2);
  assert.equal(r.reason, 'Menü seçeneğini antrenör değiştirdi.');
  assert.equal(r.ai, false);
  assert.equal(r.source, undefined);
  assert.equal(r.quote, undefined);
  assert.equal((await f.today()).body.menu, null);
  assert.equal((await f.prepare()).body.choice, 2);
  assert.equal(f.ai.length, 1);
});

test('yapay zekâ hatası, bozuk yanıt, doz önerisi, dolu hak, uzun ve bozuk set kurallı menü verir', async (f) => {
  for (const fault of ['error', 'invalid', 'dose', 'quota', 'long', 'badset']) {
    f.reset();
    f.fault(fault);
    const r = (await f.prepare()).body;
    assert.equal(r.ai, false, fault);
    const expected = { error: /servisi yanıt veremedi/, invalid: /Yapay zekâ kullanılmadı/, dose: /Yapay zekâ kullanılmadı/, quota: /kullanım sınırına/, long: /setleri eksik veya geçersiz/, badset: /setleri eksik veya geçersiz/ };
    assert.match(r.note, expected[fault], fault);
    assert.ok(r.children[0].meals.length, fault);
    assert.equal(r.source, undefined, fault);
    if (['long', 'badset', 'quota'].includes(fault)) assert.equal(f.ai.length, 0, fault);
  }
});

test('başarısız analiz yalnız istenince yeniden denenir', async (f) => {
  f.fault('error');
  await f.prepare();
  f.aiFault = '';
  assert.equal((await f.prepare()).body.ai, false);
  assert.equal(f.ai.length, 1);
  assert.equal((await f.prepare({ retry: true })).body.ai, true);
  assert.equal(f.ai.length, 2);
  assert.equal((await f.prepare({ retry: true })).body.ai, true);
  assert.equal(f.ai.length, 3);
});

test('yük kaydı yoksa setlerin süresi kullanılır, zorluk tahmin edilmez', async (f) => {
  f.remove(`seasonLoads/l1_${f.date}`);
  f.put('workouts/w2', { clubId: 'kulup1', lessonId: 'l1', coachId: 'c1', date: f.date, sets: [{ ...SET, reps: 2, intervalMs: 120000, restMs: 0 }] });
  const r = (await f.prepare()).body;
  assert.match(r.note, /Zorluk kaydı yok\./);
  assert.equal(f.lastAi.effort, null);
  // 8×60 sn + 20 sn dinlenme + 2×120 sn = 740 sn, yukarı yuvarlanınca 13 dk.
  assert.equal(f.lastAi.minutes, 13);
  assert.equal(f.lastAi.sets.length, 2);
});

test('yarış çevresi yapay zekâsız, olağan boş gün menüsüz', async (f) => {
  f.remove('workouts/w1');
  const empty = (await f.prepare()).body;
  assert.equal(empty.needed, false);
  assert.deepEqual(empty.children, []);
  assert.equal(f.writes, 0);
  for (const [start, end, needed] of [[2, 3, true], [-3, -2, true], [0, 0, true], [-1, 1, true], [3, 4, false], [-4, -3, false]]) {
    f.reset();
    f.remove('workouts/w1');
    f.raceAround(start, end);
    const r = (await f.prepare()).body;
    assert.equal(r.needed, needed, `${start}/${end}`);
    assert.equal(f.ai.length, 0);
    if (needed) {
      assert.match(r.note, /Yarış dönemi kurallı menüsü\./);
      assert.doesNotMatch(r.note, /Yapay zekâ kullanılmadı|Zorluk kaydı yok/);
      assert.ok(r.children[0].meals.length);
      await f.approve(r);
      assert.ok((await f.today()).body.menu.meals.length);
    }
  }
});

test('yarış öncesi ve yarış günü düşük lifli, yarış sonrası toparlanma menüsü çıkar', async (f) => {
  for (const [start, end] of [[2, 2], [0, 0]]) {
    f.reset(); f.remove('workouts/w1'); f.raceAround(start, end);
    const text = JSON.stringify((await f.prepare()).body.children[0].meals);
    assert.ok(text.includes('Pirinç'));
    assert.ok(!/Bulgur|Tam |Renkli mevsim/.test(text));
  }
  f.reset(); f.remove('workouts/w1'); f.raceAround(-2, -2);
  f.set('athleteNutrition/s1', { afterRace: 'Toparlanma planı' });
  assert.equal((await f.prepare()).body.children.find((c) => c.studentId === 's1').plan, 'Toparlanma planı');
});

test('diğer alerjide plan kullanılır, plansız çocuk onayı engellemez', async (f) => {
  f.set('athleteNutrition/s1', { allergens: ['diger'], general: 'Uzman planı' });
  f.set('athleteNutrition/s2', { allergens: ['diger'] });
  const r = (await f.prepare()).body;
  const [one, two] = ['s1', 's2'].map((id) => r.children.find((c) => c.studentId === id));
  assert.equal(one.plan, 'Uzman planı');
  assert.deepEqual(one.meals, []);
  assert.equal(two.blocked, 'Diğer alerji için diyetisyen planı gerekli.');
  assert.deepEqual(two.meals, []);
  const forced = await f.approve({ children: [{ ...two, blocked: '' }] });
  assert.equal(forced.status, 409);
  assert.equal((await f.approve(r)).status, 200);
  assert.deepEqual((await f.today('s1')).body.menu, { meals: [], plan: 'Uzman planı' });
  assert.equal((await f.today('s2')).body.menu, null);
});

test('rıza, kontrol veya güvenli karşılık yoksa menü ve plan hazırlanmaz', async (f) => {
  f.set('athleteNutrition/s1', { consentAt: '', general: 'Plan' });
  f.remove('athleteNutrition/s2');
  let r = (await f.prepare()).body;
  const blocked = (id) => { const c = r.children.find((x) => x.studentId === id); assert.equal(c.plan, ''); assert.deepEqual(c.meals, []); return c.blocked; };
  assert.equal(blocked('s1'), 'Veli rızası kaydedilmedi.');
  assert.equal(blocked('s2'), 'Beslenme bilgisi kontrol edilmedi.');
  f.reset(); f.raceAround(1, 1);
  f.set('athleteNutrition/s1', { plant: true, allergens: ['soya'] });
  r = (await f.prepare()).body;
  assert.equal(blocked('s1'), 'Alerjiye uygun güvenli karşılık bulunamadı.');
});

test('yetişkin çalışması kaynak olmaz, uydurma kaynak kabul edilmez', async (f) => {
  f.library([ADULT_STUDY]);
  f.answer = { menu: 0, reason: 'Uzun set için karbonhidratlı öğün seçildi.' };
  const r = (await f.prepare()).body;
  assert.equal(r.ai, true);
  assert.equal(r.source, undefined);
  assert.match(r.note, /Bu seçim için araştırma kaynağı yok\./);
  assert.deepEqual(f.lastAi.evidence, []);
  f.reset();
  f.answer = { ...ANSWER, id: 'PMC999' };
  assert.equal((await f.prepare()).body.ai, false);
});

test('yetkisiz kişiler ve geçersiz istekler reddedilir', async (f) => {
  const r = (await f.prepare()).body;
  for (const uid of ['p1', 'admin1', 'c2']) {
    assert.equal((await f.as(uid).prepare()).status, 403, uid);
    assert.equal((await f.as(uid).approve(r)).status, 403, uid);
  }
  assert.equal((await f.as('p2').today('s1')).status, 403);
  assert.equal((await f.as('c1').today('s1')).status, 403);
  assert.equal((await f.as('p1').today('yok')).status, 403);
  for (const path of ['prepare', 'approve', 'today']) assert.equal((await f.call(path, {}, null)).status, 401);
  for (const date of [day(-1), day(61), '2026-13-40', 'bugün']) assert.equal((await f.prepare({ date })).status, 400, date);
  assert.equal((await f.prepare({ date: day(60) })).status, 200);
  for (const choice of [3, -1, '1', null]) assert.equal((await f.prepare({ choice })).status, 400);
  assert.equal((await f.prepare({ lessonId: '../users' })).status, 400);
  f.set('users/c1', { clubId: 'kulup2' });
  assert.equal((await f.prepare()).status, 403);
  f.set('users/p1', { clubId: 'kulup2' });
  assert.equal((await f.today()).status, 403);
});

test('yarınki onay bugün görünmez', async (f) => {
  const tomorrow = day(1);
  f.put('workouts/yarin', { clubId: 'kulup1', lessonId: 'l1', coachId: 'c1', date: tomorrow, sets: [SET] });
  const r = (await f.prepare({ date: tomorrow })).body;
  const versions = Object.fromEntries(r.children.map((c) => [c.studentId, c.version]));
  assert.equal((await f.call('approve', { lessonId: 'l1', date: tomorrow, versions }, 'c1')).status, 200);
  assert.equal((await f.today()).body.menu, null);
});

test('antrenörün sporcusu yoksa yapay zekâ hakkı harcanmaz', async (f) => {
  f.remove('students/s1'); f.remove('students/s2');
  const r = await f.prepare();
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.children, []);
  assert.equal(f.ai.length, 0);
  assert.equal(f.quota, 0);
});

test('elle, kaynaklı ve otomatik antrenman aynı akışı kullanır', async (f) => {
  for (const id of ['manual', 'draft', `season_l1_c1_${f.date}`]) {
    f.reset();
    f.onlyWorkout(id);
    const r = (await f.prepare()).body;
    assert.equal(r.needed, true);
    assert.equal(r.ai, true);
  }
});

test('40 çocukta alt istek sınırı aşılmaz, başka kulübün ve antrenörün çocuğu girmez', async (f) => {
  for (let i = 3; i <= 40; i += 1) {
    f.put(`students/s${i}`, { clubId: 'kulup1', lessonId: 'l1', coachId: 'c1', parentId: `p${i}` });
    f.put(`athleteNutrition/s${i}`, NUTRITION);
  }
  f.put('students/yabanci', { clubId: 'kulup2', lessonId: 'l1', coachId: 'c1', parentId: 'p9' });
  f.put('students/digeri', { clubId: 'kulup1', lessonId: 'l1', coachId: 'c2', parentId: 'p9' });
  resetPushCache();
  const prepared = await f.prepare();
  assert.equal(prepared.body.children.length, 40);
  assert.ok(f.requests <= 25, `hazırlama ${f.requests}`);
  assert.equal((await f.approve(prepared.body)).status, 200);
  assert.ok(f.requests <= 25, `onay ${f.requests}`);
  assert.ok((await f.today()).body.menu);
  assert.ok(f.requests <= 25, `okuma ${f.requests}`);
});

test('yalnız yarış kaydı olan sporcunun atıştırmalığı onaydan sonra görünür', async (f) => {
  f.remove('workouts/w1');
  f.put('raceEntries/e1', { clubId: 'kulup1', studentId: 's1', startDate: f.date, endDate: f.date, meetTime: '10:00', rsvp: 'katiliyor', events: [] });
  const r = (await f.prepare()).body;
  assert.equal(r.needed, true);
  const child = r.children.find(c => c.studentId === 's1');
  assert.ok(child.meals.some(m => m.label.includes('Yarış aralarında')));
  assert.ok(child.meals.some(m => m.label.includes('Son yarıştan sonra') && m.when === ''));
  assert.equal((await f.today()).body.menu, null);
  assert.equal((await f.approve(r)).status, 200);
  assert.ok((await f.today()).body.menu.meals.some(m => m.label.includes('Yarış aralarında')));
  f.set('raceEntries/e1', { rsvp: 'katilmiyor' });
  assert.equal((await f.today()).body.menu, null);
});

test('başarılı menü elle yeniden hazırlanır ve eski onay kaldırılır', async (f) => {
  const first = (await f.prepare()).body;
  await f.approve(first);
  assert.ok((await f.today()).body.menu);
  const count = f.ai.length;
  const same = (await f.prepare({ retry: true })).body;
  assert.equal(f.ai.length, count + 1);
  assert.equal(same.choice, first.choice);
  assert.ok(same.children.every(c => !c.approved));
  assert.equal((await f.today()).body.menu, null);
  f.answer = { ...ANSWER, menu: 2 };
  const different = (await f.prepare({ retry: true })).body;
  assert.equal(different.choice, 2);
  assert.equal(different.input.workouts, 1);
  assert.equal(different.input.minutes, 75);
});
test('antrenman yoksa nedenini döner ve yapay zekâ kullanmaz', async (f) => {
  f.remove('workouts/w1');
  const result = (await f.prepare({ retry: true })).body;
  assert.equal(result.needed, false);
  assert.match(result.note, /antrenman/);
  assert.equal(f.ai.length, 0);
});

let failed = 0;
for (const [name, run] of checks) {
  active = fixture();
  try { await run(active); console.log(`GEÇTİ  ${name}`); } catch (error) { failed += 1; console.log(`KALDI  ${name}: ${error.message.split('\n')[0]}`); }
}
console.log(`\n${checks.length - failed}/${checks.length} menü testi geçti.`);
process.exit(failed ? 1 : 0);
