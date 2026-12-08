// Worker'ı Cloudflare hesabı olmadan, ağ çağrılarını taklit ederek dener: npm run test:worker
import assert from 'node:assert/strict';
import worker, { REMINDER_CRON, REPORT_CRON, normalizePlan, planText } from './index.js';
import { normalizeWatch } from './watch.js';
import { previousMonth, sendMonthlyReportNotices, sendPaymentReminders, trToday } from './reminders.js';
import { sameClubRecipients } from './push.js';
import { pickWrites, validResult } from './results.js';
import { MIN_GAP, refreshRanks, refreshState, saveRankStatus } from './rankRefresh.js';
import { embedStudies, similarity } from './seasonVectors.js';
import { activeMeets, listedMeets, meetCandidates } from './tyfMeets.js';

const PROJECT = 'test-projesi';
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const other = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
const enc = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const good = { aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`, sub: 'u1', iat: now - 10, exp: now + 600 };
async function token(payload = good, key = pair.privateKey, header = { alg: 'RS256', kid: 'k1' }) {
  const head = `${enc(header)}.${enc(payload)}`;
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head));
  return `${head}.${Buffer.from(sig).toString('base64url')}`;
}

const page = 'https://canli.tyf.gov.tr/live/2026/1005927/';
const requested = [];
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const str = (v) => ({ stringValue: v });
const list = (a) => ({ arrayValue: { values: a.map(str) } });
const fresh = { integerValue: String(Date.now()) };
const firestore = {
  'users/u1?mask.fieldPaths=role&mask.fieldPaths=accountPlan': {role:str('coach')},
  'notices/n1': { clubId: str('c1'), senderId: str('u1'), kind: str('duyuru'), createdAt: fresh, recipientIds: list(['u1', 'p1', 'p2']), title: str('GIZLI BASLIK'), body: str('GIZLI ICERIK') },
  'notices/baskasi': { senderId: str('u9'), createdAt: fresh, recipientIds: list(['p1']) },
  'notices/eski': { senderId: str('u1'), createdAt: { integerValue: String(Date.now() - 3600000) }, recipientIds: list(['p1']) },
  'notices/buyuk': { clubId: str('c1'), senderId: str('u1'), createdAt: fresh, recipientIds: list(Array.from({ length: 45 }, (_, i) => `k${String(i).padStart(2, '0')}`)) },
  'lessons/L1?mask.fieldPaths=staff&mask.fieldPaths=coachIds': { coachIds: list(['u1', 'u2']), staff: { mapValue: { fields: { u1: str('bas'), u2: str('yardimci') } } } },
  'lessons/L2?mask.fieldPaths=staff&mask.fieldPaths=coachIds': { coachIds: list(['u9', 'u1']), staff: { mapValue: { fields: { u9: str('bas'), u1: str('yardimci') } } } },
  'lessons/L3?mask.fieldPaths=staff&mask.fieldPaths=coachIds': { coachIds: list(['u1']) },
  'messages/m1': { senderId: str('u1'), createdAt: fresh, memberIds: list(['u1', 'p1']), text: str('GIZLI MESAJ') },
};
const logs = new Map();
const sent = [];
const removed = [];
let logVersion = 0;
let aiCount = 0;
const devices = () => ['p1', 'p2', ...Array.from({ length: 45 }, (_, i) => `k${String(i).padStart(2, '0')}`)].map((uid) => ({ uid, token: uid === 'p2' ? 'olu-token' : `tok-${uid}`, platform: uid === 'p1' ? 'android' : 'web' }));
async function googleApis(target, init = {}) {
  if (target === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'erisim', expires_in: 3600 });
  if (target.includes('fcm.googleapis.com')) {
    const { message } = JSON.parse(init.body);
    sent.push(message);
    return message.token === 'olu-token' ? new Response('{}', { status: 404 }) : Response.json({ name: 'ok' });
  }
  if (target === `${FS}:commit`) {
    aiCount += 1;
    return Response.json({ writeResults: [{ transformResults: [{ integerValue: String(aiCount) }] }] });
  }
  // Duyuru alıcılarının kulübü okunur; testte herkes c1 kulübündedir.
  if (target === `${FS}:batchGet`) {
    const docs = JSON.parse(init.body).documents;
    return Response.json(docs.map((name) => ({ found: { name, fields: { clubId: str('c1'), role: str('admin') } } })));
  }
  if (target === `${FS}:runQuery`) {
    const q = JSON.parse(init.body).structuredQuery;
    const wanted = q.where.fieldFilter.value.arrayValue.values.map((v) => v.stringValue);
    return Response.json(devices().filter((d) => wanted.includes(d.uid)).map((d) => ({ document: { name: `projects/x/databases/(default)/documents/pushTokens/${d.uid}`, fields: { uid: str(d.uid), token: str(d.token), platform: str(d.platform) } } })));
  }
  if (target.startsWith(`${FS}/pushLog?documentId=`)) {
    const id = new URL(target).searchParams.get('documentId');
    if (logs.has(id)) return new Response('{}', { status: 409 });
    logs.set(id, { next: 0, updateTime: `v${++logVersion}` });
    return Response.json({ fields: { next: { integerValue: '0' } }, updateTime: logs.get(id).updateTime });
  }
  if (target.startsWith(`${FS}/pushLog/`)) {
    const parsed = new URL(target);
    const id = decodeURIComponent(parsed.pathname.split('/').pop());
    if (init.method === 'PATCH') {
      if (parsed.searchParams.get('currentDocument.updateTime') !== logs.get(id)?.updateTime) return new Response('{}', { status: 400 });
      logs.set(id, { next: Number(JSON.parse(init.body).fields.next.integerValue), updateTime: `v${++logVersion}` });
      return Response.json({});
    }
    const row = logs.get(id);
    return row ? Response.json({ fields: { next: { integerValue: String(row.next) } }, updateTime: row.updateTime }) : new Response('{}', { status: 404 });
  }
  if (init.method === 'DELETE') {
    removed.push(target);
    return Response.json({});
  }
  if (target.startsWith(`${FS}/`)) {
    const row = firestore[target.slice(FS.length + 1)];
    return row ? Response.json({ fields: row }) : new Response('{}', { status: 404 });
  }
  return null;
}

globalThis.fetch = async (url, init) => {
  const target = String(url);
  requested.push(target);
  const google = await googleApis(target, init);
  if (google) return google;
  if (target.includes('googleapis.com')) return Response.json({ keys: [jwk] });
  if (target.startsWith('https://api.cloudinary.com/v1_1/bulut/')) {
    uploaded = { target, preset: init.body.get('upload_preset') };
    return Response.json({ secure_url: 'https://res.cloudinary.com/bulut/image/authenticated/s--x--/v1/abc.pdf' });
  }
  if (target === page) return new Response('<a href="StartList_1.pdf">b</a><a href="ResultList_7.pdf?v=2">s</a>');
  if (target === `${page}ResultList_7.pdf?v=2`) return new Response(new Uint8Array([37, 80, 68, 70]));
  throw new Error(`beklenmeyen istek: ${target}`);
};

let aiInput;
let aiModel;
let aiReply = ' Tavsiye ';
let uploaded = null;
const pkcs8 = Buffer.from(await crypto.subtle.exportKey('pkcs8', other.privateKey)).toString('base64');
const env = { FIREBASE_PROJECT_ID: PROJECT, FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'test@test.invalid', private_key: `-----BEGIN PRIVATE KEY-----\n${pkcs8}\n-----END PRIVATE KEY-----\n` }), AI: { run: async (model, input) => { aiModel = model; aiInput = input; return { response: aiReply }; } } };
const call = async (path, t, init = {}) => worker.fetch(new Request(`https://w.test${path}`, { ...init, headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}), 'Content-Type': 'application/json' } }), env);
const meetPath = `/tyf/meet?url=${encodeURIComponent(page)}`;
const valid = await token();
const notify = (collection, id, t = valid) => call('/push/notify', t, { method: 'POST', body: JSON.stringify({ collection, id }) });
const cloudinary = { CLOUDINARY_CLOUD_NAME: 'bulut', CLOUDINARY_UPLOAD_PRESET: 'gizli-ayar-adi' };
const upload = async (type, size = 10, t = valid) => {
  const body = new FormData();
  body.append('file', new File([new Uint8Array(size)], 'dosya', { type }));
  return worker.fetch(new Request('https://w.test/files/upload', { method: 'POST', body, headers: t ? { Authorization: `Bearer ${t}` } : {} }), env);
};

const seasonRequest = {method:'POST',body:JSON.stringify({phase:'specific',stroke:'freestyle',zone:'EN2',reps:6,distance:50,rest:20})};
const checks = [
  ['Oturumsuz sezon görevleri ve öğün isteği reddedilir',async()=>{
    for(const path of ['/season/job-sync','/season/sync','/season/meal','/season/embed','/season/menu/prepare','/season/menu/approve','/season/menu/today'])assert.equal((await call(path,null,{method:'POST',body:'{}'})).status,401);
  }],
  ['Sezon taslağı yalnız koça veya yöneticiye ve doğrulanmış alıntıyla döner', async () => {
    const key='users/u1?mask.fieldPaths=accountPlan&mask.fieldPaths=role';
    const quote='Swimmers performed better after race pace training.';
    firestore[key]={role:str('parent')};
    assert.equal((await call('/season/draft',valid,seasonRequest)).status,403);
    firestore[key]={role:str('coach')};
    firestore['seasonLibrary/current']={payload:str(JSON.stringify([{id:'PMC123',title:'Race pace training',abstract:quote}]))};
    const oldRun=env.AI.run;
    const answer={id:'PMC123',sentence:0,set:{distance:50,reps:3,rest:20},design:'Teknik için tasarım tercihi.',focus:'tempo',cue:'Tempoyu izle.',reason:'Kısa seti grubun deneyimine göre uygula.'};
    try {
      env.AI.run=async()=>({response:JSON.stringify(answer)});
      const response=await call('/season/draft',valid,seasonRequest);
      assert.equal(response.status,200);
      const draft=await response.json();
      assert.deepEqual(draft.set,{reps:3,distance:50,rest:20});
      assert.equal(draft.quote,quote);
      answer.sentence=400;
      assert.equal((await call('/season/draft',valid,seasonRequest)).status,422);
    } finally {env.AI.run=oldRun;delete firestore[key];delete firestore['seasonLibrary/current'];aiCount=0;}
  }],
  ['Anlam araması en yakın çalışmayı öne alır, vektör yoksa veya model hata verirse kelime araması sürer', async () => {
    const meaning=text=>Array.from({length:256},(_,i)=>i===(/turn/i.test(text)?1:2)?1:0.01);
    const ai={run:async(_,{text})=>({data:text.map(meaning)})};
    const studies=[{id:'PMC1',title:'Swim turn skills',abstract:'x'},{id:'PMC2',title:'Endurance',abstract:'y'}];
    const stored=await embedStudies(ai,studies);
    const scores=await similarity(ai,stored,studies,'turn speed');
    assert.ok(scores.PMC1>0.9&&scores.PMC2<0.2);
    assert.equal(await similarity(ai,stored,[...studies,{id:'PMC3'}],'turn'),undefined);
    assert.equal(await similarity({run:async()=>{throw Error('kapalı');}},stored,studies,'turn'),undefined);
    assert.equal(await similarity({run:async()=>({data:[[1,2]]})},stored,studies,'turn'),undefined);
    assert.equal(await similarity(ai,{...stored,model:'eski'},studies,'turn'),undefined);
    await assert.rejects(embedStudies({run:async()=>({})},studies));

    // Uç: vektör belgesi bozuk olsa da set üretilir.
    const key='users/u1?mask.fieldPaths=accountPlan&mask.fieldPaths=role',oldRun=env.AI.run;
    const quote='Swimmers performed better after race pace training.';
    firestore[key]={role:str('coach')};
    firestore['seasonLibrary/current']={payload:str(JSON.stringify([{id:'PMC123',title:'Race pace training',abstract:quote}]))};
    firestore['seasonVectors/current']={PMC123:str('bozuk')};
    env.AI.run=async()=>({response:JSON.stringify({id:'PMC123',sentence:0,set:{distance:50,reps:3,rest:20},design:'Teknik için tasarım tercihi.',focus:'tempo',cue:'Tempoyu izle.',reason:'Kısa seti uygula.'})});
    try {assert.equal((await call('/season/draft',valid,seasonRequest)).status,200);}
    finally {env.AI.run=oldRun;for(const k of [key,'seasonLibrary/current','seasonVectors/current'])delete firestore[k];aiCount=0;}
  }],
  ['Öğün örneği ekrandaki menüyle aynıdır, çocuk için yetişkin çalışması kullanılmaz', async () => {
    const key='users/u1?mask.fieldPaths=accountPlan&mask.fieldPaths=role';
    const ask=(body)=>call('/season/meal',valid,{method:'POST',body:JSON.stringify({phase:'race',load:'yogun',plant:true,junior:true,...body})});
    firestore[key]={role:str('parent')};
    assert.equal((await ask({easy:true})).status,403); // Veli öğün seçemez.
    firestore[key]={role:str('coach')};
    const abstract='Adolescent swimmers reported their usual dietary intake before training.';
    const put=title=>{firestore['seasonLibrary/current']={payload:str(JSON.stringify([{id:'PMC9',title,abstract}]))};};
    const oldRun=env.AI.run;let sent;
    try {
      env.AI.run=async(_,o)=>{sent=JSON.parse(o.messages[1].content);return {response:JSON.stringify({id:'PMC9',sentence:0,menu:1,reason:'Alışılmış öğünler izlendi.'})};};
      put('Nutritional intakes of adolescent swimmers');
      assert.equal((await ask({easy:'evet'})).status,400);
      assert.equal((await ask({easy:true})).status,200);
      assert.deepEqual(sent.menus,['Pirinç, Tofu, Muz','Patates, Tofu, Elma püresi','Makarna, Tofu, Muz']);
      assert.equal((await ask({})).status,200); // Alanı göndermeyen eski uygulama çalışmaya devam eder.
      assert.equal(sent.menus[0],'Bulgur, Mercimek, Muz');
      put('Elite collegiate swimmers nutrition');
      assert.equal((await ask({easy:true})).status,422);
    } finally {env.AI.run=oldRun;delete firestore[key];delete firestore['seasonLibrary/current'];aiCount=0;}
  }],
  ['TYF sonuç satırı denetlenir', () => {
    const r = { id: 'tyf-s1-2026-07-03-serbest-100', clubId: 'c1', studentId: 's1', stroke: 'serbest', distance: 100, timeMs: 76360, date: '2026-07-03', meet: 'Yarış' };
    assert.equal(validResult(r), true);
    assert.equal(validResult({ ...r, stroke: 'uçmak' }), false);
    assert.equal(validResult({ ...r, timeMs: 12.5 }), false);
    assert.equal(validResult({ ...r, id: '../users/x' }), false);
    assert.equal(validResult({ ...r, pool: '33m' }), false);
    assert.equal(validResult({ ...r, lapsMs: [36170, 76360], lapEvery: 50 }), true);
    assert.equal(validResult({ ...r, lapsMs: [36170, 76000], lapEvery: 50 }), false);
    assert.equal(validResult({ ...r, lapsMs: [36170, 76360], lapEvery: 100 }), false);
    assert.equal(validResult({ ...r, lapsMs: Array(61).fill(1) }), false);
  }],
  ['Aynı derecede ara süresi eksik kayıt ara süreleriyle tamamlanır', () => {
    const r = { id: 'x', clubId: 'c1', studentId: 's1', stroke: 'serbest', distance: 100, timeMs: 76360, date: '2026-07-03', meet: 'Yarış', lapsMs: [36170, 76360], lapEvery: 50 };
    const students = { s1: { clubId: 'c1', parentId: 'v1' } };
    assert.equal(pickWrites([r], students, { x: { timeMs: 76360 } }).length, 1);
    assert.equal(pickWrites([r], students, { x: { timeMs: 76360, lapsMs: [36170, 76360] } }).length, 0);
  }],
  ['TYF sonucu yalnız doğru kulübe ve daha iyiyse yazılır', () => {
    const base = { stroke: 'serbest', distance: 100, date: '2026-07-03', meet: 'Yarış' };
    const rows = [{ ...base, id: 'a', clubId: 'c1', studentId: 's1', timeMs: 70000 }, { ...base, id: 'b', clubId: 'c1', studentId: 's2', timeMs: 70000 }, { ...base, id: 'c', clubId: 'c1', studentId: 's3', timeMs: 70000 }, { ...base, id: 'd', clubId: 'c1', studentId: 's4', timeMs: 70000 }];
    const students = { s1: { clubId: 'c1', parentId: 'v1' }, s2: { clubId: 'c2', parentId: 'v2' }, s3: { clubId: 'c1', parentId: 'v3' }, s4: { clubId: 'c1', parentId: 'v4' } };
    const written = pickWrites(rows, students, { c: { timeMs: 65000 }, d: { timeMs: 75000 } });
    assert.deepEqual(written.map((r) => [r.id, r.parentId]), [['a', 'v1'], ['d', 'v4']]);
  }],
  ['TYF sonuç ucu GitHub kimliği olmadan çalışmaz', async () => {
    const res = await worker.fetch(new Request('https://w.test/results/athletes', { method: 'POST', body: '{}' }), { GITHUB_REPOSITORY: 'a/b', FIREBASE_SERVICE_ACCOUNT: 'x' });
    assert.equal(res.status, 401);
  }],
  ['duyuru bildirimi başka kulübe gitmez', () => {
    const profiles = { a: { clubId: 'c1' }, b: { clubId: 'c2' }, c: { clubId: 'c1' }, d: {} };
    assert.deepEqual(sameClubRecipients(['a', 'b', 'c', 'd', 'x'], profiles, 'c1', false), ['a', 'c']);
    assert.deepEqual(sameClubRecipients(['a', 'b'], profiles, 'c1', true), ['a', 'b']);
  }],
  ['oturumsuz istek reddedilir', async () => assert.equal((await call(meetPath)).status, 401)],
  ['süresi dolmuş token reddedilir', async () => assert.equal((await call(meetPath, await token({ ...good, exp: now - 1 }))).status, 401)],
  ['başka proje tokenı reddedilir', async () => assert.equal((await call(meetPath, await token({ ...good, aud: 'baska' }))).status, 401)],
  ['sahte imza reddedilir', async () => assert.equal((await call(meetPath, await token(good, other.privateKey))).status, 401)],
  ['imzasız token reddedilir', async () => assert.equal((await call(meetPath, `${enc({ alg: 'none', kid: 'k1' })}.${enc(good)}.`)).status, 401)],
  ['yarış PDF listesi gelir', async () => assert.deepEqual(await (await call(meetPath, valid)).json(), { links: [`${page}ResultList_7.pdf?v=2`] })],
  ['başka site çekilemez', async () => {
    const before = requested.length;
    assert.equal((await call(`/tyf/meet?url=${encodeURIComponent('https://evil.test/live/2026/1/')}`, valid)).status, 400);
    assert.ok(!requested.slice(before).some((u) => u.includes('evil.test')));
  }],
  ['başka PDF çekilemez', async () => assert.equal((await call(`/tyf/pdf?url=${encodeURIComponent('https://evil.test/live/2026/1/ResultList_1.pdf')}`, valid)).status, 400)],
  ['sonuç PDF indirilir', async () => {
    const res = await call(`/tyf/pdf?url=${encodeURIComponent(`${page}ResultList_7.pdf?v=2`)}`, valid);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Content-Type'), 'application/pdf');
  }],
  ['AI analizi döner', async () => {
    const res = await call('/ai/analyze', valid, { method: 'POST', body: JSON.stringify({ summary: { age: 12, trends: [] } }) });
    assert.deepEqual(await res.json(), { text: 'Tavsiye' });
    assert.ok(aiInput.messages[1].content.includes('"age":12'));
  }],
  ['ders analizi grubu saniyeyle gönderir', async () => {
    const group = { athleteCount: 1, athletes: [{ no: 1, age: 11, strokes: [{ stroke: 'kelebek', race: { distance: 50, bestMs: 41230, gapPercent: 6.1 } }] }] };
    const res = await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ lessonId: 'L1', task: 'analiz', group }) });
    assert.deepEqual(await res.json(), { text: 'Tavsiye' });
    assert.ok(aiInput.messages[1].content.includes('"bestSaniye":41.23'));
    assert.ok(aiInput.messages[1].content.includes('Bu ders grubunu analiz et'));
  }],
  ['yardımcı antrenör ders analizi başlatamaz', async () => {
    aiCount = 0;
    const res = await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ lessonId: 'L2', task: 'analiz', group: { athleteCount: 0 } }) });
    assert.equal(res.status, 403);
  }],
  ['antrenör ders seçmeden analiz başlatamaz', async () => {
    const res = await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ task: 'analiz', group: { athleteCount: 0 } }) });
    assert.equal(res.status, 400);
  }],
  ['görev yazılmamış eski derste antrenör baş antrenör sayılır', async () => {
    const res = await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ lessonId: 'L3', task: 'analiz', group: { athleteCount: 0 } }) });
    assert.equal(res.status, 200);
  }],
  ['haftalık program isteği süreyi ve isteği iletir', async () => {
    await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ lessonId: 'L1', task: 'program', period: 'haftalik', minutes: 999, daysPerWeek: 4, note: 'dönüşler', group: { athleteCount: 0 } }) });
    const text = aiInput.messages[1].content;
    assert.ok(text.includes('haftalık') && text.includes('180 dakika') && text.includes('haftada 4 gün') && text.includes('dönüşler'));
    assert.equal(aiInput.max_tokens, 2200);
  }],
  ['günlük program yapılı set döner ve metne çevrilir', async () => {
    aiReply = JSON.stringify({ gunler: [{ baslik: 'Kelebek günü', odak: 'kelebek', setler: [
      { ad: 'Isınma', tekrar: 1, mesafe: 200, stil: 'serbest', intervalSaniye: 240, dinlenmeSaniye: 30, amac: 'açılma' },
      { ad: 'Ana set', tekrar: 8, mesafe: 50, stil: 'kelebek', intervalSaniye: 70, dinlenmeSaniye: 15 }] }] });
    const res = await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ lessonId: 'L1', task: 'program', period: 'gunluk', minutes: 60, group: { athleteCount: 0 } }) });
    aiReply = ' Tavsiye ';
    const body = await res.json();
    assert.equal(aiInput.response_format.type, 'json_object');
    assert.equal(body.plan.days.length, 1);
    assert.deepEqual(body.plan.days[0].sets[1], { name: 'Ana set', reps: 8, distance: 50, stroke: 'kelebek', intervalSec: 70, restSec: 15, aim: '' });
    assert.ok(body.text.includes('Kelebek günü') && body.text.includes('8 x 50 m Kelebek') && body.text.includes('Toplam 600 m'));
  }],
  ['okunamayan program yanıtı anlaşılır hata verir', async () => {
    aiReply = 'bu json değil';
    const res = await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ lessonId: 'L1', task: 'program', period: 'gunluk', group: { athleteCount: 0 } }) });
    aiReply = ' Tavsiye ';
    assert.equal(res.status, 502);
  }],
  ['aylık program metin kalır', async () => {
    const res = await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ lessonId: 'L1', task: 'program', period: 'aylik', group: { athleteCount: 0 } }) });
    assert.equal(aiInput.response_format, undefined);
    assert.deepEqual(await res.json(), { text: 'Tavsiye' });
  }],
  ['program setleri sınırlanır, bozuk set atılır', async () => {
    const plan = normalizePlan({ gunler: [{ baslik: 'x', setler: [
      { ad: 'a', tekrar: 999, mesafe: 10000, stil: 'uçmak', intervalSaniye: 5, dinlenmeSaniye: -3 },
      { ad: 'b', tekrar: 0, mesafe: 100, stil: 'serbest', intervalSaniye: 90 }] }, { baslik: 'boş', setler: [] }] }, 7);
    assert.equal(plan.days.length, 1);
    assert.deepEqual(plan.days[0].sets, [{ name: 'a', reps: 50, distance: 2000, stroke: 'serbest', intervalSec: 10, restSec: 0, aim: '' }]);
    assert.equal(normalizePlan({ gunler: [] }, 7), null);
    assert.equal(normalizePlan(null, 7), null);
    assert.ok(planText(plan).includes('Toplam 100000 m'));
  }],
  ['aşırı büyük ders verisi reddedilir', async () => assert.equal((await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ group: 'x'.repeat(15000) }) })).status, 400)],
  ['takvim yayını kullanıcı oturumuyla yapılamaz', async () => assert.equal((await call('/calendar/publish', valid, { method: 'POST', body: '{}' })).status, 401)],
  ['takvim yayını kimliksiz yapılamaz', async () => assert.equal((await call('/calendar/publish', null, { method: 'POST', body: '{}' })).status, 401)],
  ['baraj yayını kullanıcı oturumuyla yapılamaz', async () => assert.equal((await call('/standards/publish', valid, { method: 'POST', body: '{}' })).status, 401)],
  ['aşırı büyük AI verisi reddedilir', async () => assert.equal((await call('/ai/analyze', valid, { method: 'POST', body: JSON.stringify({ summary: 'x'.repeat(5000) }) })).status, 400)],
  ['günlük AI hakkı aşılamaz', async () => {
    aiCount = 10;
    const res = await call('/ai/analyze', valid, { method: 'POST', body: JSON.stringify({ summary: { age: 12 } }) });
    assert.equal(res.status, 429);
  }],
  ['oturumsuz bildirim reddedilir', async () => assert.equal((await notify('notices', 'n1', null)).status, 401)],
  ['başkasının kaydıyla bildirim gönderilemez', async () => assert.equal((await notify('notices', 'baskasi')).status, 403)],
  ['izin verilmeyen koleksiyon reddedilir', async () => assert.equal((await notify('users', 'u1')).status, 400)],
  ['eski kayıtla bildirim gönderilmez', async () => {
    const before = sent.length;
    assert.deepEqual(await (await notify('notices', 'eski')).json(), { done: true, sent: 0 });
    assert.equal(sent.length, before);
  }],
  ['duyuru alıcılara gider, gönderene gitmez', async () => {
    const res = await (await notify('notices', 'n1')).json();
    assert.deepEqual(res, { done: true, sent: 1 });
    assert.deepEqual(sent.map((m) => m.token).sort(), ['olu-token', 'tok-p1']);
  }],
  ['bildirimde içerik sızmaz', async () => assert.ok(!JSON.stringify(sent).includes('GIZLI'))],
  ['geçersiz cihaz temizlenir', async () => assert.ok(removed.some((u) => u.endsWith('/pushTokens/p2')))],
  ['aynı istek bildirimi çoğaltmaz', async () => {
    const before = sent.length;
    assert.deepEqual(await (await notify('notices', 'n1')).json(), { done: true, sent: 0 });
    assert.equal(sent.length, before);
  }],
  ['mesaj bildirimi içeriksiz gider', async () => {
    sent.length = 0;
    await notify('messages', 'm1');
    assert.equal(sent.length, 1);
    assert.equal(sent[0].notification.title, 'Yeni mesaj');
    assert.ok(!JSON.stringify(sent[0]).includes('GIZLI'));
  }],
  ['büyük duyuru parçalanır ve herkese bir kez gider', async () => {
    sent.length = 0;
    const responses = [];
    for (let i = 0; i < 5; i += 1) {
      const r = await (await notify('notices', 'buyuk')).json();
      responses.push(r);
      if (r.done) break;
    }
    assert.equal(responses.length, 3);
    assert.equal(new Set(sent.map((m) => m.token)).size, 45);
    assert.equal(sent.length, 45);
  }],
  ['oturumsuz dosya yüklenemez', async () => assert.equal((await upload('image/png', 10, null)).status, 401)],
  ['Cloudinary ayarı yoksa yükleme kapalıdır', async () => assert.equal((await upload('image/png')).status, 503)],
  ['izinsiz dosya türü hak harcamadan reddedilir', async () => {
    Object.assign(env, cloudinary);
    aiCount = 0;
    for (const type of ['application/x-msdownload', 'text/html']) assert.equal((await upload(type)).status, 400);
    assert.equal(aiCount, 0);
  }],
  ['10 MB üstü dosya reddedilir', async () => assert.equal((await upload('image/png', 10_000_001)).status, 413)],
  ['dosya yüklenir, ayar adı istemciye sızmaz', async () => {
    const res = await upload('application/pdf');
    const raw = await res.text();
    assert.equal(res.status, 200);
    assert.deepEqual(JSON.parse(raw), { url: 'https://res.cloudinary.com/bulut/image/authenticated/s--x--/v1/abc.pdf' });
    assert.ok(!raw.includes(cloudinary.CLOUDINARY_UPLOAD_PRESET));
    assert.equal(uploaded.target, 'https://api.cloudinary.com/v1_1/bulut/image/upload');
    assert.equal(uploaded.preset, cloudinary.CLOUDINARY_UPLOAD_PRESET);
  }],
  ['ses dosyası doğru kaynağa gider', async () => {
    await upload('audio/webm');
    assert.equal(uploaded.target, 'https://api.cloudinary.com/v1_1/bulut/video/upload');
  }],
  ['günlük yükleme hakkı aşılamaz', async () => {
    aiCount = 30;
    uploaded = null;
    assert.equal((await upload('image/png')).status, 429);
    assert.equal(uploaded, null);
  }],
  ['Süren yarışın canlı bağlantısı ve tarihi yaklaşan yarışlar önce denenir, kayıtlılar denenmez', () => {
    const at = Date.parse('2026-11-26T09:00:00Z');
    const html = `<a href="${'https://canli.tyf.gov.tr/live/2026/'}1005890/">Canlı Sonuçlar</a>`
      + '<span data-section="yarisma_info" data-id="1005952"> x </span><td>26/11/2026 10:00</td>'
      + '<span data-section="yarisma_info" data-id="1005977"> x </span><td>07/12/2026 10:00</td>';
    const got = meetCandidates({ html, known: new Set(['https://canli.tyf.gov.tr/live/2026/1005445/']), at });
    assert.equal(got[0], 'https://canli.tyf.gov.tr/live/2026/1005890/');
    assert.equal(got[1], 'https://canli.tyf.gov.tr/live/2026/1005952/');
    assert.ok(!got.includes('https://canli.tyf.gov.tr/live/2026/1005445/'));
    assert.equal(new Set(got).size, got.length);
    assert.ok(got.length <= 1 + 4 + 3 + 6 + 4 + 2);
    assert.deepEqual(listedMeets(html), [{ id: 1005952, date: '2026-11-26' }, { id: 1005977, date: '2026-12-07' }]);
  }],
  ['İlk taramada bulunan yarışların hepsi birkaç turda içeri alınır, yeni numaralar her turda aranır', () => {
    const known = new Set();
    for (let turn = 0; turn < 12; turn++) {
      const got = meetCandidates({ html: '', known, at: Date.parse('2026-11-26T09:00:00Z') + turn * 60000 });
      assert.ok(got.some((u) => Number(u.match(/(\d+)\/$/)[1]) > 1005968), 'yeni numara aranmadı');
      got.forEach((u) => known.add(u));
    }
    for (const id of [1005445, 1005890, 1005968]) assert.ok(known.has(`https://canli.tyf.gov.tr/live/2026/${id}/`));
  }],
  ['Süren yarışlar bugünün tarihine göre seçilir, ileri tarihli yarış yer kaplamaz', () => {
    const index = [
      { key: 'a', url: 'https://canli.tyf.gov.tr/live/2026/1/', start: '2026-11-26', end: '2026-11-29' },
      { key: 'b', url: 'https://canli.tyf.gov.tr/live/2026/2/', start: '2026-12-04', end: '2026-12-06' },
      { key: 'c', url: 'https://canli.tyf.gov.tr/live/2026/3/', start: '2026-11-21', end: '2026-11-22' },
      { key: 'd', url: 'https://canli.tyf.gov.tr/live/2026/4/', start: '2026-11-24', end: '2026-11-26' },
    ];
    assert.deepEqual(activeMeets(index, Date.parse('2026-11-26T09:00:00Z')).map((e) => e.key), ['a', 'd']);
  }],
  ['Taksit hatırlatması: yalnız ödenmemiş ve zamanı gelen taksit, kapalı kulüp atlanır, daha önce gönderilen tekrar gitmez', async () => {
    const real = globalThis.fetch;
    const at = Date.parse('2026-11-26T06:00:00Z');
    assert.equal(trToday(at), '2026-11-26');
    const inst = (no, dueDate, paid) => ({ mapValue: { fields: { no: { integerValue: String(no) }, dueDate: str(dueDate), amountKurus: { integerValue: '150000' }, ...(paid ? { paidAt: str(paid) } : {}) } } });
    const enr = (id, clubId, parentId, items) => ({ document: { name: `x/enrollments/${id}`, fields: { clubId: str(clubId), studentId: str('s1'), parentId: str(parentId), installments: { arrayValue: { values: items } } } } });
    const written = []; const pushed = []; const queried = []; const existing = new Set(['odeme-e2-1-bugun']);
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url);
      if (u === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 't', expires_in: 3600 });
      if (u.includes('/clubs?')) return Response.json({ documents: [{ name: 'x/clubs/c1', fields: {} }, { name: 'x/clubs/kapali', fields: { reminderOff: { booleanValue: true } } }, { name: 'x/clubs/c2', fields: { reminderHour: { integerValue: '14' }, reminderDaysBefore: { integerValue: '7' } } }] });
      if (u.endsWith(':runQuery')) {
        const q = JSON.parse(init.body).structuredQuery;
        if (q.from[0].collectionId === 'enrollments') {
          queried.push(q.where.fieldFilter.value.arrayValue.values.map((v) => v.stringValue));
          return Response.json([
          enr('e1', 'c1', 'p1', [inst(1, '2026-11-01', '2026-11-01'), inst(2, '2026-11-28'), inst(3, '2026-12-28')]),
          enr('e2', 'c1', 'p2', [inst(1, '2026-11-26')]),
          enr('e3', 'kapali', 'p3', [inst(1, '2026-11-26')]),
          enr('e4', 'c1', 'p4', [inst(1, '2026-08-01')]),
          enr('e5', 'c2', 'p5', [inst(1, '2026-12-03')]),
        ].filter((r) => q.where.fieldFilter.value.arrayValue.values.some((v) => v.document === undefined && v.stringValue === r.document.fields.clubId.stringValue)));
        }
        return Response.json([{ document: { name: 'x/pushTokens/p1', fields: { uid: str('p1'), token: str('tok1'), platform: str('android') } } }]);
      }
      if (u.endsWith(':batchGet')) return Response.json([{ found: { name: 'x/students/s1', fields: { firstName: str('Ayşe'), lastName: str('Yılmaz') } } }]);
      if (u.endsWith(':batchWrite')) {
        const { writes } = JSON.parse(init.body);
        return Response.json({ status: writes.map((w) => { const id = w.update.name.split('/').pop(); if (existing.has(id)) return { code: 6 }; written.push(w.update); return {}; }) });
      }
      if (u.includes('fcm.googleapis.com')) { pushed.push(JSON.parse(init.body).message); return Response.json({}); }
      throw new Error('beklenmeyen istek ' + u);
    };
    try {
      const out = await sendPaymentReminders(env, at);
      assert.deepEqual(written.map((w) => w.name.split('/').pop()), ['odeme-e1-2-yaklasan']);
      assert.equal(written[0].fields.senderId.stringValue, 'sistem');
      assert.equal(written[0].fields.kind.stringValue, 'odeme');
      assert.match(written[0].fields.body.stringValue, /Ayşe Yılmaz · 2\/3\. taksit · 1\.500,00 TL · vade 28\.11\.2026/);
      assert.equal(out.written, 1);
      assert.equal(pushed.length, 1);
      assert.ok(!JSON.stringify(pushed[0]).includes('Ayşe'), 'kapalı uygulama bildiriminde ad olmamalı');
      assert.deepEqual(queried, [['c1']], 'yalnız saati gelen kulübün kayıtları okunur');
      assert.equal(REMINDER_CRON, '0 * * * *');
      written.length = 0; queried.length = 0;
      await sendPaymentReminders(env, Date.parse('2026-11-26T11:00:00Z'));
      assert.deepEqual(queried, [['c2']]);
      assert.deepEqual(written.map((w) => w.name.split('/').pop()), ['odeme-e5-1-yaklasan'], 'c2 vadeye 7 gün kala, 14:00 Türkiye saatinde');
      written.length = 0; queried.length = 0;
      await sendPaymentReminders(env, Date.parse('2026-11-26T03:00:00Z'));
      assert.deepEqual(queried, [], 'saati gelen kulüp yoksa kayıt okunmaz');
    } finally { globalThis.fetch = real; }
  }],
  ['Aylık rapor bildirimi: her veliye geçen ay için bir kez, iki çocuklu veliye tek bildirim', async () => {
    const real = globalThis.fetch;
    assert.equal(previousMonth('2027-01-01'), '2026-12');
    assert.equal(REPORT_CRON, '0 6 1 * *');
    const written = []; const existing = new Set(['rapor-p2-2026-11']);
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url);
      if (u === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 't', expires_in: 3600 });
      if (u.endsWith(':runQuery')) {
        const q = JSON.parse(init.body).structuredQuery;
        if (q.from[0].collectionId === 'students') return Response.json([['p1', 'c1'], ['p1', 'c1'], ['p2', 'c1'], ['', 'c1']].map(([p, c], i) => ({ document: { name: `x/students/s${i}`, fields: { parentId: str(p), clubId: str(c) } } })));
        return Response.json([]);
      }
      if (u.endsWith(':batchWrite')) {
        const { writes } = JSON.parse(init.body);
        return Response.json({ status: writes.map((w) => { const id = w.update.name.split('/').pop(); if (existing.has(id)) return { code: 6 }; written.push(w.update); return {}; }) });
      }
      throw new Error('beklenmeyen istek ' + u);
    };
    try {
      const out = await sendMonthlyReportNotices(env, Date.parse('2026-12-01T06:00:00Z'));
      assert.deepEqual(written.map((w) => w.name.split('/').pop()), ['rapor-p1-2026-11']);
      assert.equal(written[0].fields.title.stringValue, 'Kasım 2026 aylık raporu hazır');
      assert.equal(out.written, 1);
    } finally { globalThis.fetch = real; }
  }],
  ['Sıralama kontrolü: yakın zamanda yapıldıysa başlamaz, aynı anda gelen isteklerden yalnız biri başlatır', async () => {
    const at = Date.parse('2026-12-01T10:00:00Z');
    assert.equal(refreshState(at - 60000, 0, at), 'running');
    assert.equal(refreshState(at - MIN_GAP + 1, 0, at), 'fresh');
    assert.equal(refreshState(0, at - 60000, at), 'queued');
    assert.equal(refreshState(at - MIN_GAP, at - MIN_GAP, at), 'start');
    const real = globalThis.fetch;
    const reply = (body, status = 200) => Response.json(body, { status });
    const ask = async (extra = {}) => (await refreshRanks({ ...env, ...extra }, reply, at)).json();
    let claimed = false; let dispatched = 0; let stored = null; const writes = [];
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url);
      if (u === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 't', expires_in: 3600 });
      if (u.startsWith('https://api.github.com/')) { dispatched += 1; return new Response(null, { status: 204 }); }
      if (u.endsWith('/rankRefresh/current')) return stored ? Response.json(stored) : new Response('{}', { status: 404 });
      if (u.endsWith(':commit')) {
        writes.push(JSON.parse(init.body).writes[0]);
        if (claimed) return Response.json({ error: { status: 'ALREADY_EXISTS' } }, { status: 409 });
        claimed = true;
        return Response.json({});
      }
      if (init.method === 'PATCH') { writes.push(u); return Response.json({}); }
      throw new Error('beklenmeyen istek ' + u);
    };
    try {
      const key = { GITHUB_DISPATCH_TOKEN: 'deneme', GITHUB_REPOSITORY: 'ornek/depo' };
      const states = (await Promise.all([ask(key), ask(key), ask(key)])).map((r) => r.state).sort();
      assert.deepEqual(states, ['queued', 'queued', 'started']);
      assert.equal(dispatched, 1);
      assert.deepEqual(writes[0].currentDocument, { exists: false });
      claimed = false;
      stored = { updateTime: 'v1', fields: {} };
      assert.deepEqual(await ask(), { state: 'queued' });
      assert.deepEqual(writes.at(-1).currentDocument, { updateTime: 'v1' });
      assert.equal(dispatched, 1);
      assert.equal((await saveRankStatus(env, {}, { phase: 'error', updated: at }, reply, at)).status, 400);
      assert.equal((await saveRankStatus(env, {}, { phase: 'error' }, reply, at)).status, 200);
      assert.ok(writes.at(-1).endsWith('/rankStatus/current?updateMask.fieldPaths=state'));
    } finally { globalThis.fetch = real; }
  }],
  ['analiz istemleri saat verisini tıbbi yorum olmadan değerlendirir', async () => {
    aiCount = 0;
    await call('/ai/session', valid, { method: 'POST', body: JSON.stringify({ lessonId: 'L1', task: 'analiz', group: { athleteCount: 1, athletes: [{ no: 1, watch: { avgHr: 145 } }] } }) });
    assert.ok(aiInput.messages[0].content.includes('watch alanı'));
    assert.ok(aiInput.messages[1].content.includes('"avgHr":145'));
    await call('/ai/analyze', valid, { method: 'POST', body: JSON.stringify({ summary: { age: 12, watch: { avgHr: 150 } } }) });
    assert.ok(aiInput.messages[0].content.includes('watch alanı'));
  }],
  ['saat PDF metni okunur ve Türkçe yazımlar sayıya çevrilir', async () => {
    const key = 'users/u1?mask.fieldPaths=role&mask.fieldPaths=accountPlan';
    firestore[key] = { role: str('parent') };
    aiCount = 0;
    aiReply = JSON.stringify({ avgHr: 142, maxHr: '171', avgSpo2: '97%', durationSec: '1:02:00', distanceM: '1,5 km', calories: 300, device: 'Garmin', laps: [{ distanceM: 50, durationSec: 55, avgHr: 140 }, { distanceM: -5, durationSec: 10 }] });
    try {
      const res = await call('/watch/read', valid, { method: 'POST', body: JSON.stringify({ text: 'Ortalama nabız 142' }) });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.deepEqual(body.metrics, { avgHr: 142, maxHr: 171, avgSpo2: 97, durationSec: 3720, distanceM: 1500, calories: 300, device: 'Garmin', laps: [{ distanceM: 50, durationSec: 55, avgHr: 140 }] });
      assert.equal(aiInput.response_format.type, 'json_object');
      assert.ok(aiInput.messages[1].content.includes('Ortalama nabız 142'));
    } finally { aiReply = ' Tavsiye '; firestore[key] = { role: str('coach') }; }
  }],
  ['saat değerleri aralık dışındaysa atılır, hiç değer yoksa okunamadı döner', async () => {
    assert.deepEqual(normalizeWatch({ avgHr: 300, minSpo2: 50, swolf: 40, device: 'x'.repeat(80) }), { metrics: { swolf: 40, device: 'x'.repeat(40) } });
    assert.equal(normalizeWatch({ avgHr: 999 }), null);
    assert.deepEqual(normalizeWatch({ durationSec: '62 dk', distanceM: '1,5km' }), { metrics: { durationSec: 3720, distanceM: 1500 } });
    assert.deepEqual(normalizeWatch({ durationSec: '1 sa 5 dk', distanceM: '1,500 km' }), { metrics: { durationSec: 3900, distanceM: 1500 } });
    assert.deepEqual(normalizeWatch({ durationSec: '45 min', distanceM: '0,750 km' }), { metrics: { durationSec: 2700, distanceM: 750 } });
    assert.deepEqual(normalizeWatch({ distanceM: '1,400 m' }), { metrics: { distanceM: 1400 } });
    assert.equal(normalizeWatch(null), null);
    const key = 'users/u1?mask.fieldPaths=role&mask.fieldPaths=accountPlan';
    firestore[key] = { role: str('parent') };
    aiCount = 0;
    aiReply = 'bu json değil';
    try {
      assert.equal((await call('/watch/read', valid, { method: 'POST', body: JSON.stringify({ text: 'abc' }) })).status, 502);
    } finally { aiReply = ' Tavsiye '; firestore[key] = { role: str('coach') }; }
  }],
  ['saat okuma yalnız veliye açık ve isteği sınırlar', async () => {
    const key = 'users/u1?mask.fieldPaths=role&mask.fieldPaths=accountPlan';
    assert.equal((await call('/watch/read', valid, { method: 'POST', body: JSON.stringify({ text: 'abc' }) })).status, 403);
    firestore[key] = { role: str('parent') };
    aiCount = 0;
    try {
      const img = 'data:image/jpeg;base64,AAAA';
      for (const body of [{ text: 'a', images: [img] }, {}, { text: 'x'.repeat(12001) }, { images: [img] }, { text: 5 }]) {
        assert.equal((await call('/watch/read', valid, { method: 'POST', body: JSON.stringify(body) })).status, 400, JSON.stringify(body).slice(0, 40));
      }
    } finally { firestore[key] = { role: str('coach') }; }
  }],
  ['saat okumasına resim gönderilemez, yalnız adı silinmiş metin gider', async () => {
    const key = 'users/u1?mask.fieldPaths=role&mask.fieldPaths=accountPlan';
    firestore[key] = { role: str('parent') };
    aiCount = 0;
    try {
      assert.equal((await call('/watch/read', valid, { method: 'POST', body: JSON.stringify({ images: ['data:image/jpeg;base64,AAAA'] }) })).status, 400);
      aiReply = JSON.stringify({ avgHr: 150 });
      const res = await call('/watch/read', valid, { method: 'POST', body: JSON.stringify({ text: 'Avg HR 150' }) });
      assert.deepEqual(await res.json(), { metrics: { avgHr: 150 } });
      assert.equal(aiModel, '@cf/mistralai/mistral-small-3.1-24b-instruct');
      assert.equal(typeof aiInput.messages[1].content, 'string');
    } finally { aiReply = ' Tavsiye '; firestore[key] = { role: str('coach') }; }
  }],
];

let failed = 0;
for (const [label, run] of checks) {
  try {
    await run();
    console.log(`GEÇTİ  ${label}`);
  } catch (error) {
    failed += 1;
    console.log(`KALDI  ${label}: ${error.message}`);
  }
}
console.log(`\n${checks.length - failed}/${checks.length} Worker testi geçti.`);
process.exit(failed ? 1 : 0);
