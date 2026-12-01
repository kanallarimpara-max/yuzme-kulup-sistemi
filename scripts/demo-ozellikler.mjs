// Kurulu demo kulübüne sonradan eklenen özelliklerin kurgusal verilerini ekler (kurulum: scripts/demo-kulup.mjs).
// Yalnız eksik kayıtları yazar: var olan kayıt değişmez ve silinmez. Hesap açmaz, sistem sahibi hesabını kullanmaz.
// Gerçek sistem:  node scripts/demo-ozellikler.mjs            (yalnız demo hesapların ortak şifresi sorulur)
// Deneme:         node scripts/demo-ozellikler.mjs --emulator (e2e sunucusu ve demo kulüp hazırken, DEMO_PASSWORD ile)
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

const EMULATOR = process.argv.includes('--emulator');
const CLUB = 'kulvar360-demo';
const KEYS = ['yonetici', 'sekreter', 'antrenor1', 'antrenor2', ...Array.from({ length: 8 }, (_, i) => `veli${i + 1}`)];
const ROLE = { yonetici: 'admin', sekreter: 'secretary', antrenor1: 'coach', antrenor2: 'coach' };

const env = EMULATOR ? {} : Object.fromEntries(readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const config = EMULATOR
  ? { apiKey: 'demo', authDomain: 'demo', projectId: 'demo-yuzme-e2e', appId: 'demo' }
  : { apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID };

const askHidden = (q) => new Promise((resolve) => {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = (s) => rl.output.write(s.includes(q) ? q : '*');
  rl.question(q, (a) => { rl.close(); process.stdout.write('\n'); resolve(a.trim()); });
});

async function session(key, password) {
  const app = initializeApp(config, key);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (EMULATOR) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  const { user } = await signInWithEmailAndPassword(auth, `${key}@kulvar360.test`, password).catch((e) => { throw new Error(`${key} hesabına girilemedi (${e.code})`); });
  return { key, db, user, uid: user.uid };
}

const added = {};
let kept = 0;
// Bazı kurallar olmayan belgeyi okutmaz; yazan hesap kendi var olan kaydını her zaman okuyabilir.
const read = (s, path) => getDoc(doc(s.db, path)).then((d) => d.data(), (e) => { if (e.code === 'permission-denied') return undefined; throw e; });
/** Kayıt yoksa yazar, varsa dokunmaz. Yazan hesap okuyamıyorsa reader verilir. Geçerli kaydı döndürür. */
async function ensure(s, path, data, reader = s) {
  const old = await read(reader, path);
  if (old) { kept += 1; return old; }
  await setDoc(doc(s.db, path), data).catch((e) => { throw new Error(`${path} yazılamadı: ${e.code}`); });
  const name = path.split('/').at(-2);
  added[name] = (added[name] ?? 0) + 1;
  return data;
}
/** Kayıt bu çalıştırmada açıldıysa true döner; ardından gelen güncelleme yalnız o zaman yapılır. */
async function created(s, path, data) {
  if (await read(s, path)) { kept += 1; return false; }
  await ensure(s, path, data);
  return true;
}
const all = async (items, run) => { for (let i = 0; i < items.length; i += 8) await Promise.all(items.slice(i, i + 8).map(run)); };
const list = async (s, name) => (await getDocs(query(collection(s.db, name), where('clubId', '==', CLUB)))).docs.map((d) => ({ ...d.data(), id: d.id }));

// ---- Tarihler (Türkiye) ----
const DAY = 86400000;
const today = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
const day = (k) => new Date(Date.parse(`${today}T12:00:00Z`) + k * DAY).toISOString().slice(0, 10);
const weekday = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();
// Aynı kayıt her çalıştırmada aynı değeri alır.
const rnd = (text) => { let h = 7; for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return ((h * 16807) % 2147483647) / 2147483647; };

async function main() {
  console.log(`Demo kulübüne özellik verisi ekleme ${EMULATOR ? '(EMÜLATÖR)' : '(GERÇEK SİSTEM)'}`);
  const password = EMULATOR ? process.env.DEMO_PASSWORD : await askHidden('Demo hesapların ortak şifresi: ');
  if (!password) throw new Error('Şifre girilmedi.');

  // Yazmadan önce bütün hesaplar denetlenir: hepsi demo kulübünde ve beklenen rolde olmalı.
  const acc = {};
  for (const key of KEYS) {
    acc[key] = await session(key, password);
    const me = await read(acc[key], `users/${acc[key].uid}`);
    if (me?.clubId !== CLUB || me.role !== (ROLE[key] ?? 'parent')) throw new Error(`${key} hesabı demo kulübünde veya beklenen rolde değil. Hiçbir şey yazılmadı.`);
    acc[key].name = me.name;
  }
  const { yonetici: A, sekreter: S, antrenor1: C1, antrenor2: C2 } = acc;
  const byUid = Object.fromEntries(Object.values(acc).map((a) => [a.uid, a]));
  const [allLessons, allStudents] = [await list(A, 'lessons'), await list(A, 'students')];
  // Yalnız demo kurulumunun kişi ve dersleri kullanılır.
  const lessons = allLessons.filter((l) => ['demo-l1', 'demo-l2', 'demo-l3'].includes(l.id) && byUid[l.coachIds[0]]);
  const students = allStudents.filter((s) => s.id.startsWith('demo-s') && byUid[s.parentId] && byUid[s.coachId] && lessons.some((l) => l.id === s.lessonId));
  if (lessons.length !== 3 || !students.length) throw new Error('Demo dersleri veya öğrencileri bulunamadı. Hiçbir şey yazılmadı.');
  const coachOf = (l) => byUid[l.coachIds[0]];
  const roster = (l) => students.filter((s) => s.lessonId === l.id);
  const [minik, gelisim, takim] = ['demo-l1', 'demo-l2', 'demo-l3'].map((id) => lessons.find((l) => l.id === id));
  const everyone = Object.values(acc).map((a) => a.uid);
  const own = (s) => ({ clubId: CLUB, studentId: s.id, parentId: s.parentId });
  console.log(`12 hesap doğrulandı, ${students.length} öğrenci bulundu.`);

  // ---- Yoklama, geçmiş antrenman ve ders yükü ----
  const workouts = await list(A, 'workouts');
  for (const l of lessons) {
    const c = coachOf(l);
    const dates = Array.from({ length: 28 }, (_, i) => day(i - 28)).filter((d) => l.weekdays.includes(weekday(d)) && d >= l.startDate && d <= l.endDate);
    await all(dates, async (date) => {
      const id = `${l.id}_${date}`;
      const mine = roster(l).filter((s) => s.coachId === c.uid);
      const marks = Object.fromEntries(mine.map((s) => { const r = rnd(id + s.id); return [s.id, r < 0.85 ? 'geldi' : r < 0.93 ? 'izinli' : 'gelmedi']; }));
      const saved = await ensure(c, `attendance/${id}`, { clubId: CLUB, lessonId: l.id, coachId: c.uid, date, marks });
      for (const s of mine) if (saved.marks?.[s.id]) await ensure(c, `attendanceMarks/${id}_${s.id}`, { ...own(s), lessonId: l.id, date, mark: saved.marks[s.id] });
      const recent = date >= day(-7);
      await ensure(c, `seasonLoads/${id}`, { clubId: CLUB, lessonId: l.id, date, effort: l === minik ? 3 : recent ? 7 : 5, minutes: l === takim ? 80 : 50, createdAt: Date.now() });
      if (date >= day(-14) && !workouts.some((w) => w.lessonId === l.id && w.date === date)) {
        const reps = { 'demo-l1': 6, 'demo-l2': 12, 'demo-l3': 24 }[l.id];
        await ensure(c, `workouts/demo2-w-${id}`, { clubId: CLUB, coachId: c.uid, lessonId: l.id, date, title: 'Teknik ve dayanıklılık', description: 'Demo antrenmanı. Isınmadan sonra setler sırayla yapılır.', sets: [
          { name: 'Isınma', reps: 4, distance: 50, stroke: 'Serbest', intervalMs: 80000, restMs: 15000 },
          { name: 'Ana set', reps, distance: 50, stroke: 'Serbest', intervalMs: 70000, restMs: 20000 },
          { name: 'Gevşeme', reps: 2, distance: 50, stroke: 'Sırt', intervalMs: 90000, restMs: 0 },
        ] });
      }
    });
  }
  console.log('Yoklama, antrenman ve yük tamam.');

  // ---- Dereceler: bayrak takımı, kişisel rekor, ara derece ve sezon ölçümleri ----
  const base = (s) => (1 + (2026 - s.birthYear - 15) * -0.07) * (s.gender === 'K' ? 1.04 : 1);
  const FIFTY = { serbest: 31000, sirt: 36000, kurbaga: 41000, kelebek: 35000 };
  await all(students, async (s) => {
    const c = byUid[s.coachId];
    const time = (ms, key) => Math.round(ms * base(s) * (1 + rnd(s.id + key) * 0.01));
    const race = (stroke, distance, timeMs, date, more = {}) => ensure(A, `results/demo2-r-${s.id}-${stroke}${distance}`, { ...own(s), stroke, distance, timeMs, date, pool: '25m', source: 'tyf', kind: 'yaris', meet: 'Demo Kulüp Yarışı (örnek)', ...more });
    for (const [stroke, ms] of Object.entries(FIFTY)) await race(stroke, 50, time(ms * 0.96, stroke), day(-4));
    const hundred = time(31000 * 2.15 * 0.95, '100');
    await race('serbest', 100, hundred, today, { lapEvery: 25, lapsMs: [0.23, 0.485, 0.745, 1].map((f) => Math.round(hundred * f)) });
    if (s.lessonId !== minik.id) for (const [distance, f] of [[25, 0.5], [50, 1.04], [100, 2.25], [200, 4.9], [400, 10.3]]) {
      await ensure(c, `results/demo2-t-${s.id}-${distance}`, { ...own(s), stroke: 'serbest', distance, timeMs: time(31000 * f, `t${distance}`), date: day(-3), pool: '25m', source: 'manuel', kind: 'antrenman' });
    }
  });
  console.log('Dereceler tamam.');

  // ---- Beceri karnesi, yorum, aile bilgileri, hedef, günlük ve dönem yanıtı ----
  const SKILLS = ['yuz-sokma', 'nefes-verme', 'yuzustu-suzulme', 'sirtustu-durma', 'kenardan-atlama', 'bacak-vurusu', 'yan-nefes', '25m-kesintisiz', '25m-sirt', '25m-kurbaga', '25m-kelebek', 'takla-donus', 'start-dalis', '100m-karisik', '400m-kesintisiz'];
  const NOTES = ['Dönüşten sonra duvardan daha güçlü itiyor.', 'Nefes ritmi daha düzenli, serbestte ilerleme var.', 'Derslere düzenli katılıyor, teknik çalışmaya dikkat ediyor.', 'Çıkışta tepki hızına çalışmaya devam edeceğiz.'];
  await all(students.map((s, i) => [s, i]), async ([s, i]) => {
    const c = byUid[s.coachId]; const p = byUid[s.parentId];
    const done = { 'demo-l1': 6, 'demo-l2': 10, 'demo-l3': 13 }[s.lessonId];
    await ensure(c, `skillCards/${s.id}`, { ...own(s), coachId: c.uid, updatedAt: Date.now(), updatedBy: c.uid,
      marks: Object.fromEntries(SKILLS.slice(0, done + 2).map((k, n) => [k, n < done ? 'bagimsiz' : n === done ? 'destekle' : 'calisiyor'])) });
    await ensure(c, `comments/demo2-y-${s.id}`, { ...own(s), coachId: c.uid, text: NOTES[i % NOTES.length], date: day(-1) });
    await ensure(p, `seasonFamily/${s.id}`, { kit: ['Mayo', 'Bone', 'Gözlük', 'Havlu'], school: i % 2 ? '15:30' : '16:15', license: i % 3 ? day(160) : day(12), paper: i % 4 ? day(90) : day(-2), createdAt: Date.now() });
    await ensure(p, `seasonFamily/${s.id}/settings/meals`, { plant: i % 5 === 4, special: '' });
    await ensure(p, `seasonFamily/${s.id}/goals/serbest_50_25m`, { time: (31 * 0.94 * base(s)).toFixed(2) });
    for (const ago of [1, 3, 5]) await ensure(p, `seasonFamily/${s.id}/diary/${day(-ago)}`, { date: day(-ago), minutes: s.lessonId === takim.id ? 80 : 50, effort: s.lessonId === minik.id ? 3 : 5, recovery: ago === 3 && i % 3 === 0 ? 'yorgun' : 'iyi' });
    if (i % 3 !== 2) await ensure(p, `renewals/${s.id}`, { ...own(s), lessonId: s.lessonId, status: i % 5 === 4 ? 'ayrilacak' : 'devam', updatedAt: Date.now(), updatedBy: p.uid });
  });
  console.log('Karne, yorum ve aile bilgileri tamam.');

  // ---- Yarış takvimi, start programı, veli onayı ve sezon hedefleri ----
  const raceId = `${CLUB}_demo-kupa`;
  const cup = await ensure(C1, `clubRaces/${raceId}`, { clubId: CLUB, eventId: 'demo-kupa', title: 'Demo Kış Kupası (örnek yarış)', dateText: '', startDate: day(11), endDate: day(12), pool: '25m', category: 'Demo kategorisi', place: 'Demo Havuzu', note: 'Deneme için eklenen kurgusal yarıştır.', approvedBy: C1.uid, createdAt: Date.now() });
  const dayId = `${CLUB}_demo-kupa_${C1.uid}`;
  const meet = { startDate: cup.startDate, endDate: cup.endDate, meetTime: '08.15', meetPlace: 'Havuzun ana girişi' };
  await ensure(C1, `raceDays/${dayId}`, { clubId: CLUB, coachId: C1.uid, meetId: 'demo-kupa', meetUrl: '', title: cup.title, info: 'Kurgusal yarış', ...meet, scannedAt: Date.now(), createdAt: Date.now() });
  const racers = roster(takim).filter((s) => s.coachId === C1.uid);
  for (const [i, s] of racers.entries()) {
    const g = s.gender === 'K' ? 'Kadın' : 'Erkek';
    const id = `raceEntries/${dayId}_${s.id}`;
    const fresh = await created(C1, id, { ...own(s), raceDayId: dayId, coachId: C1.uid, studentName: `${s.firstName} ${s.lastName}`, meetTitle: cup.title, ...meet, rsvp: 'bekliyor', createdAt: Date.now(), events: [
      { no: '1', name: `50m Serbest · ${g}`, heat: 1, heats: 2, lane: (i % 6) + 1, entryTime: '', date: cup.startDate },
      { no: '5', name: `50m Sırtüstü · ${g}`, heat: 2, heats: 2, lane: (i % 6) + 1, entryTime: '', date: cup.startDate },
      { no: '9', name: `100m Serbest · ${g}`, heat: 1, heats: 1, lane: (i % 6) + 1, entryTime: '', date: cup.endDate },
    ] });
    // Bir kısmı yanıtsız kalır; veli onayı uygulamadan denenebilir.
    if (fresh && i % 3 !== 0) await updateDoc(doc(byUid[s.parentId].db, id), { rsvp: i % 3 === 1 ? 'katiliyor' : 'katilmiyor', rsvpAt: Date.now() });
  }
  const targets = await list(A, 'seasonTargets');
  const goals = [
    [takim, `${takim.id}_kulup_${raceId}`, { title: cup.title, start: cup.startDate, end: cup.endDate, source: 'kulup', eventId: raceId, priority: 'A', raceDayId: dayId }],
    [gelisim, `${gelisim.id}_demo2`, { title: 'Demo Gelişim Yarışı (örnek)', start: day(24), end: day(24), source: 'ozel', eventId: '', priority: 'A', raceDayId: '' }],
    [minik, `${minik.id}_demo2`, { title: 'Demo Minikler Şenliği (örnek)', start: day(60), end: day(60), source: 'ozel', eventId: '', priority: 'C', raceDayId: '' }],
  ];
  const profiles = {
    [takim.id]: { base: 2400, css: 85, race: 72, sprint50: 32, sprint25: 14.5 },
    [gelisim.id]: { base: 1200, css: 105, race: 92, sprint50: 41, sprint25: 19 },
  };
  for (const [l, id, data] of goals) {
    const c = coachOf(l);
    // Derste kullanıcının girdiği hedef varsa plana karışılmaz.
    if (targets.some((t) => t.lessonId === l.id && t.id !== id)) { console.log(`${l.name}: başka hedef var, sezon planına dokunulmadı.`); continue; }
    await ensure(c, `seasonTargets/${id}`, { clubId: CLUB, lessonId: l.id, time: '09:00', finish: '17:00', createdAt: Date.now(), ...data });
    // Minikler dersinde otomatik plan açılmaz; antrenör kendi ölçümleriyle oluşturmayı deneyebilir.
    if (!profiles[l.id] || !(await created(c, `seasonPlans/${l.id}`, { clubId: CLUB, coachId: c.uid, lessonId: l.id, active: true, from: today, pool: 25, stroke: 'Serbest', ...profiles[l.id] }))) continue;
    if (EMULATOR) continue;
    const res = await fetch(`${env.VITE_WORKER_URL.replace(/\/$/, '')}/season/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await c.user.getIdToken()}` }, body: JSON.stringify({ lessonId: l.id }) }).catch(() => null);
    const body = await res?.json().catch(() => null);
    console.log(`${l.name}: ${res?.ok ? `${body?.count} ders için otomatik antrenman hazır` : 'antrenmanlar şimdi hazırlanamadı, zamanlanmış görev tamamlayacak'}`);
  }
  console.log('Yarış ve sezon planı tamam.');

  // ---- Telafi: bir bekleyen talep, bir onaylı randevu ----
  const sunday = Array.from({ length: 7 }, (_, i) => day(i + 1)).find((d) => weekday(d) === 0);
  for (const [i, s] of racers.slice(0, 2).entries()) {
    const path = `seasonFamily/${s.id}/makeups`; const p = byUid[s.parentId];
    if (!(await getDocs(collection(p.db, path))).empty) { kept += 1; continue; }
    const time = `${11 + i}:00`;
    await ensure(p, `${path}/${sunday}`, { date: sunday, time, clubId: CLUB, coachId: s.coachId, status: 'talep' });
    if (!i) continue;
    const b = writeBatch(C1.db);
    b.update(doc(C1.db, path, sunday), { status: 'onay' });
    b.set(doc(C1.db, 'seasonMakeupSlots', `${C1.uid}_${sunday}_${time}`), { clubId: CLUB, coachId: C1.uid, studentId: s.id, date: sunday, time, active: true });
    await b.commit();
  }

  // ---- Ön kayıt, ödeme geçmişi, gider, maaş ve duyurular ----
  for (const [key, firstName, lastName, gender] of [['veli6', 'Can', 'Polat', 'E'], ['veli7', 'Duru', 'Aydın', 'K']]) {
    await ensure(acc[key], `prereg/demo2-on-${key}`, { clubId: CLUB, modelId: 'demo-m1', branchId: 'demo-b1', firstName, lastName, birthYear: 2018, gender, studentPhone: '', parentName: acc[key].name, parentEmail: `${key}@kulvar360.test`, parentPhone: '0500 000 00 00', address: 'Demo adresi', paymentMethod: 'Nakit', parentId: acc[key].uid, status: 'yeni', createdAt: Date.now() }, S);
  }
  const payer = racers[0];
  const log = { byId: S.uid, byName: S.name, no: 1 };
  if (payer) await ensure(S, 'enrollments/demo2-odeme', { ...own(payer), lessonId: payer.lessonId, coachId: payer.coachId, listKurus: 120000, netKurus: 120000, totalKurus: 120000, createdAt: Date.now(),
    installments: [{ no: 1, dueDate: day(-10), amountKurus: 60000, paidAt: day(-9), method: 'EFT / Havale' }, { no: 2, dueDate: day(5), amountKurus: 60000 }],
    history: [
      { ...log, at: Date.now() - 9 * DAY, action: 'tahsilat', after: { paidAt: day(-9), method: 'Nakit' } },
      { ...log, at: Date.now() - 8 * DAY, action: 'duzeltme', reason: 'Ödeme yöntemi düzeltildi', before: { paidAt: day(-9), method: 'Nakit' }, after: { paidAt: day(-9), method: 'EFT / Havale' } },
    ] });
  for (const [i, [title, category, amountKurus]] of [['Havuz kulvar kirası', 'Havuz kirası', 1800000], ['Yarış ulaşımı', 'Ulaşım', 320000]].entries()) await ensure(A, `expenses/demo2-g${i}`, { clubId: CLUB, title, category, date: today, amountKurus });
  for (const c of [C1, C2]) await ensure(A, `salaries/demo2-${c.key}`, { clubId: CLUB, coachId: c.uid, date: today, amountKurus: 1600000, note: 'Aylık ders ücreti (demo)' });
  const notice = (s, id, data) => ensure(s, `notices/demo2-${id}`, { clubId: CLUB, senderId: s.uid, readBy: [], createdAt: Date.now(), ...data });
  await notice(A, 'duyuru', { kind: 'duyuru', title: 'Sezon planı yayında', body: 'Sezon planı sayfasından antrenman, öğün ve yarış hazırlığını inceleyebilirsiniz.', recipientIds: everyone.filter((u) => u !== A.uid) });
  await notice(C2, 'ders', { kind: 'ders', title: 'Ekipman hatırlatması', body: 'Yarınki ders için palet ve bone getirelim.', recipientIds: [...new Set(roster(gelisim).map((s) => s.parentId))] });
  if (racers.length) await notice(C1, 'yaris', { kind: 'yaris', title: cup.title, body: 'Start programı hazır. Katılım yanıtınızı verin.', date: cup.startDate, raceDayId: dayId, recipientIds: [...new Set(racers.map((s) => s.parentId))] });
  if (payer) await notice(S, 'odeme', { kind: 'odeme', title: 'Taksit hatırlatması', body: 'Yaklaşan bir taksitiniz var.', recipientIds: [payer.parentId] });
  console.log('Telafi, ön kayıt, finans ve duyurular tamam.');

  // ---- Kişi istekleri, özel mesaj, antrenör grubu, sosyal akış ve kronometre ----
  const connect = async (from, to, accept) => {
    const [x, y] = [from.uid, to.uid].sort();
    const path = `contacts/contact-${x}-${y}`;
    if (await created(from, path, { fromId: from.uid, toId: to.uid, memberIds: [from.uid, to.uid], status: 'bekliyor', createdAt: Date.now() }) && accept) await updateDoc(doc(to.db, path), { status: 'kabul' });
    return (await read(to, path))?.status === 'kabul' ? [x, y] : null;
  };
  let direct = null;
  for (const key of ['veli1', 'veli2', 'veli3', 'veli4', 'yonetici']) { const m = await connect(acc[key], C1, true); if (key === 'veli1') direct = m; }
  await connect(acc.veli5, C2, false);
  const say = (s, id, chatId, memberIds, text, ago) => ensure(s, `messages/demo2-${id}`, { chatId, memberIds, senderId: s.uid, kind: 'text', text, createdAt: Date.now() - ago * 60000 });
  if (direct) {
    const chatId = `dm-${direct[0]}-${direct[1]}`;
    const chat = await ensure(acc.veli1, `chats/${chatId}`, { name: 'Özel sohbet', direct: true, memberIds: direct, createdAt: Date.now() });
    await say(acc.veli1, 'ozel-1', chatId, chat.memberIds, 'Merhaba hocam, yarış için ne getirelim?', 50);
    await say(C1, 'ozel-2', chatId, chat.memberIds, 'Merhaba, sezon planındaki yarış çantası listesini kullanabilirsiniz.', 40);
  }
  const groupId = 'demo2-yaris-grubu';
  const group = await ensure(C1, `chats/${groupId}`, { clubId: CLUB, name: 'Demo yarış grubu', createdBy: C1.uid, memberIds: [...new Set([C1.uid, C2.uid, ...racers.map((s) => s.parentId)])], createdAt: Date.now() });
  await say(C1, 'grup-1', groupId, group.memberIds, 'Yarış günü 08.15’te havuzun ana girişinde buluşuyoruz.', 30);
  if (!group.pinnedId) await updateDoc(doc(C1.db, 'chats', groupId), { pinnedId: 'demo2-grup-1' });
  // Gönderiler yalnız demo hesaplara görünür, gerçek kulüplerin akışına çıkmaz.
  for (const [s, id, kind, caption] of [[C1, 'derece', 'derece', 'Takımımız bu hafta kişisel derecelerini geliştirdi. (Demo paylaşımı)'], [A, 'madalya', 'madalya', 'Kulüp yarışına katılan herkese teşekkürler. (Demo paylaşımı)']]) {
    const path = `posts/demo2-${id}`;
    if (!(await created(s, path, { authorId: s.uid, imageUrl: '', caption, kind, isPublic: false, audience: everyone, likes: [], comments: [], createdAt: Date.now() }))) continue;
    await updateDoc(doc(acc.veli1.db, path), { likes: [acc.veli1.uid] });
    await updateDoc(doc(acc.veli2.db, path), { comments: [{ userId: acc.veli2.uid, text: 'Tebrikler!', at: Date.now() }] });
  }
  for (const c of [C1, C2]) await ensure(c, `timers/timer-${c.uid}`, { clubId: CLUB, lanes: [1, 2, 3].map((k) => ({ id: `demo-${k}`, name: `Kulvar ${k}`, workoutId: null, clock: { status: 'idle', startedAt: null, offsetMs: 0 } })) });

  console.log(`\nEklenen kayıtlar: ${Object.values(added).reduce((a, b) => a + b, 0)}`);
  for (const [name, count] of Object.entries(added)) console.log(`  ${name}: ${count}`);
  console.log(`Dokunulmayan mevcut kayıtlar: ${kept}\nTamamlandı.`);
  process.exit(0);
}
main().catch((e) => { console.error('HATA:', e.message); console.error('Yazılan kayıtlar:', JSON.stringify(added)); process.exit(1); });
