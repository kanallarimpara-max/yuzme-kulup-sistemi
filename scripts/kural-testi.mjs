// Firestore kurallarını yalnız yerel emülatörde, kurgusal veriyle dener: npm run test:rules
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, increment, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-yuzme-kural',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
});

const profile = (role, clubId) => ({ role, clubId, name: role, tag: `@${role}`, isPublic: false });
const seed = {
  rankCatalog: {current: {payload:'{}'}},
  rankPages: {top: {payload:'[]'}},
  rankStatus: {current: {state:'ok',checkedAt:1}},
  rankRefresh: {current: {attemptAt:1}},
  studentRanks: {s1: {payload:'[]'}, s2: {payload:'[]'}},
  users: {
    super1: { role: 'super', name: 'super', tag: '@s', isPublic: false },
    admin1: profile('admin', 'c1'), sec1: profile('secretary', 'c1'), coach1: profile('coach', 'c1'), coach2: profile('coach', 'c1'),
    coachY: { ...profile('coach', 'c1'), headCoach: false }, coachS: { ...profile('coach', 'c1'), headCoach: false },
    parentA: profile('parent', 'c1'), parentB: profile('parent', 'c1'), admin2: profile('admin', 'c2'), parentC: profile('parent', 'c2'),
  },
  clubs: { c1: { name: 'Kurgu Kulüp', slug: 'kurgu' } },
  lessons: { l1: { clubId: 'c1', name: 'Ders', coachIds: ['coach1'] }, lStaff: { clubId: 'c1', name: 'Görevli ders', coachIds: ['coach1', 'coachY', 'coachS'], staff: { coach1: 'bas', coachY: 'yardimci', coachS: 'stajyer' } } },
  sessionAnalyses: { lStaff: { clubId: 'c1', lessonId: 'lStaff', text: 'Analiz', at: 1, by: 'coach1' } },
  students: {
    s1: { clubId: 'c1', parentId: 'parentA', coachId: 'coach1', lessonId: 'l1' },
    sStaff: { clubId: 'c1', parentId: 'parentA', coachId: 'coach1', lessonId: 'lStaff', staffIds: ['coach1', 'coachY', 'coachS'] },
    sYard: { clubId: 'c1', parentId: 'parentA', coachId: 'coachY', lessonId: 'lStaff', staffIds: ['coach1', 'coachY', 'coachS'] },
    s2: { clubId: 'c1', parentId: 'parentB', coachId: 'coach2', lessonId: 'l1' },
    // Antrenörü coach1'den coach2'ye geçmiş sporcu: eski antrenörle onaylı ve bekleyen telafisi duruyor.
    sGecen: { clubId: 'c1', parentId: 'parentA', coachId: 'coach2', lessonId: 'l1' },
  },
  enrollments: {
    e1: { clubId: 'c1', parentId: 'parentA', studentId: 's1' },
    e3: { clubId: 'c1', parentId: 'parentA', studentId: 's1', installments: [{ no: 1, amountKurus: 100, dueDate: '2026-11-01' }], history: [] },
    e2: { clubId: 'c1', parentId: 'parentB', studentId: 's2' },
  },
  results: { r1: { clubId: 'c1', parentId: 'parentA', studentId: 's1' }, r2: { clubId: 'c1', parentId: 'parentB', studentId: 's2' }, rt: { clubId: 'c1', parentId: 'parentA', studentId: 's1', kind: 'antrenman', source: 'manuel' } },
  comments: { y1: { clubId: 'c1', parentId: 'parentA', studentId: 's1' }, y2: { clubId: 'c1', parentId: 'parentB', studentId: 's2' } },
  aiPrograms: { p1: { clubId: 'c1', coachId: 'coach1', lessonId: 'l1', period: 'gunluk', text: 'Program', date: '2026-11-24' } },
  attendance: { a1: { clubId: 'c1', lessonId: 'l1', marks: { s1: 'geldi', s2: 'gelmedi' } } },
  attendanceMarks: {
    m1: { clubId: 'c1', parentId: 'parentA', studentId: 's1', mark: 'geldi' },
    m2: { clubId: 'c1', parentId: 'parentB', studentId: 's2', mark: 'gelmedi' },
  },
  ledger: { k1: { userId: 'coach1', delta: 100 }, k2: { userId: 'coach2', delta: 50 } },
  creditRequests: { q1: { userId: 'coach1', status: 'bekliyor' } },
  expenses: { g1: { clubId: 'c1', amountKurus: 100 } },
  salaries: { p1: { clubId: 'c1', coachId: 'coach1' }, p2: { clubId: 'c1', coachId: 'coach2' } },
  notices: { n1: { clubId: 'c1', senderId: 'admin1', recipientIds: ['parentA'] }, n2: { clubId: 'c1', senderId: 'admin1', recipientIds: ['parentA', 'parentC'] } },
  chats: { sohbet1: { clubId: 'c1', memberIds: ['coach1', 'parentA'] }, baska: { clubId: 'c1', memberIds: ['coach2', 'parentB'] } },
  messages: { msg1: { chatId: 'sohbet1', memberIds: ['coach1', 'parentA'], senderId: 'coach1', kind: 'text', text: 'x' }, msg2: { chatId: 'baska', memberIds: ['coach2', 'parentB'], senderId: 'coach2', kind: 'text', text: 'y' } },
  prereg: { o1: { clubId: 'c1', parentId: 'parentA', status: 'yeni' } },
  products: { urun1: { name: 'Bone', priceCredits: 100, priceKurus: 10000 } },
  packages: { paket1: { name: 'Paket', credits: 500, priceKurus: 10000 } },
  branches: { sube1: { clubId: 'c1', name: 'Şube' } },
  models: { model1: { clubId: 'c1', name: 'Grup' } },
  lessonPay: { l1: { clubId: 'c1', coachIds: ['coach1'], coachPayKurus: 150000 } },
  healthConsents: { parentA: { at: '2026-12-08', version: 1 }, parentB: { at: '2026-12-01', version: 1 } },
  watchSessions: { 's2_2026-12-01': { clubId: 'c1', studentId: 's2', parentId: 'parentB', coachId: 'coach2', lessonId: 'l1', date: '2026-12-01', metrics: { avgHr: 140 }, source: 'metin', edited: false } },
  workouts: { w1: { clubId: 'c1', coachId: 'coach1', lessonId: 'l1', title: 'x', sets: [] }, w2: { clubId: 'c1', coachId: 'coach2', lessonId: 'l2', title: 'y', sets: [] }, w3: { clubId: 'c1', coachId: 'coach1', privateLessonId: 'l1', title: 'gizli', sets: [] } },
  parentAccess: { parentA: { clubId: 'c1', lessonIds: ['l1'] } },
  availability: { v1: { clubId: 'c1', coachId: 'coach1' } },
  raceDays: { 'c1_2026-9_coach1': { clubId: 'c1', coachId: 'coach1', meetId: '2026-9', meetUrl: 'u', title: 'Yarış', info: '', startDate: '2026-11-26', endDate: '2026-11-29', meetTime: '', meetPlace: '', scannedAt: 1, createdAt: 1 } },
  raceEntries: { 'c1_2026-9_coach1_s1': { clubId: 'c1', raceDayId: 'c1_2026-9_coach1', coachId: 'coach1', studentId: 's1', parentId: 'parentA', studentName: 'x', meetTitle: 'Yarış', startDate: '2026-11-26', endDate: '2026-11-29', meetTime: '', meetPlace: '', events: [], rsvp: 'bekliyor' } },
  clubRaces: { 'c1_yaris1': { clubId: 'c1', eventId: 'yaris1', title: 'Şampiyona', dateText: '22 - 26 ARALIK 2026', startDate: '2026-12-22', endDate: '2026-12-26', pool: '25M', category: '', place: 'ANTALYA', approvedBy: 'admin1', createdAt: 1 } },
  tyfCalendar: { current: { season: '2026-2027', payload: '[]' } },
  timers: { 'timer-coach2': { clubId: 'c1', lanes: [] } },
  posts: {
    post1: { authorId: 'parentA', isPublic: true, audience: ['parentA'], likes: [], comments: [{ userId: 'coach1', text: 'y', at: 1 }], caption: 'x', kind: 'foto', imageUrl: '' },
    post2: { authorId: 'parentA', isPublic: true, audience: ['parentA'], likes: [], comments: [], caption: 'x', kind: 'foto', imageUrl: '' },
    post3: { authorId: 'parentA', isPublic: true, audience: ['parentA'], likes: [], comments: [{ userId: 'coach1', text: 'a', at: 1 }, { userId: 'parentB', text: 'b', at: 2 }], caption: 'x', kind: 'foto', imageUrl: '' },
  },
  wallets: { coach1: { balance: 1000, held: 0 }, coach2: { balance: 50, held: 0 }, fakir: { balance: 10, held: 0 } },
  listings: { ilan1: { sellerId: 'coach2', title: 'Set', priceCredits: 50 }, ilan2: { sellerId: 'yenisatici', title: 'Set', priceCredits: 10 } },
  listingSets: { ilan1: { sellerId: 'coach2', sets: [] }, ilan2: { sellerId: 'yenisatici', sets: [] } },
};

const withTag = (f, uid, row, key = `${uid}etiket`) => batch(f, [['users', uid, { ...row, tag: `@${key}` }], ['tags', key, { uid }]]);
const tokenId = createHash('sha256').update('cihaz-token').digest('hex');
const batch = (f, ops) => {
  const b = writeBatch(f);
  ops.forEach(([name, id, data]) => b.set(doc(f, name, id), data, { merge: true }));
  return b.commit();
};

await env.clearFirestore();
await env.withSecurityRulesDisabled(async (ctx) => {
  const f = ctx.firestore();
  for (const [name, rows] of Object.entries(seed)) {
    for (const [id, row] of Object.entries(rows)) await setDoc(doc(f, name, id), row);
  }
  await setDoc(doc(f, 'seasonFamily', 's1'), { kit: ['Bone'], goal: '27.40', goalEvent: 'serbest/50/25m', makeup: '2027-01-07' });
  await setDoc(doc(f, 'seasonFamily', 's1', 'settings', 'meals'), { plant: true, special: 'Eski not' });
  await setDoc(doc(f, 'seasonFamily', 's1', 'goals', 'serbest_50_25m'), { time: '32.00' });
  await setDoc(doc(f, 'seasonMenus', 'm1'), { payload: '{}' });
  // sGecen: eski antrenörü coach1 ile biri onaylı, biri bekleyen iki telafi.
  for (const [date, status] of [['2027-02-01', 'onay'], ['2027-02-02', 'talep']]) await setDoc(doc(f, 'seasonFamily', 'sGecen', 'makeups', date), { date, time: '10:00', clubId: 'c1', coachId: 'coach1', status });
  await setDoc(doc(f, 'seasonMakeupSlots', 'coach1_2027-02-01_10:00'), { date: '2027-02-01', time: '10:00', clubId: 'c1', coachId: 'coach1', studentId: 'sGecen', active: true });
});

const as = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const q = (f, name, ...pairs) => query(collection(f, name), ...pairs.map(([k, v]) => where(k, '==', v)));
const ok = (label, run) => ({ label, run, allow: true });
const no = (label, run) => ({ label, run, allow: false });
const A = as('parentA'); const C = as('coach1'); const S = as('sec1'); const M = as('admin1'); const X = as('admin2'); const U = as(null); const Z = as('super1');

// Kulüp ayrımı: başka kulübün yöneticisi (o kulübün en yetkili rolü) bu kulübe ait hiçbir kaydı okuyamaz, listeleyemez, ekleyemez.
const CLUB_DOCS = {
  students: 's1', enrollments: 'e1', expenses: 'g1', salaries: 'p1', lessonPay: 'l1', prereg: 'o1', availability: 'v1', attendance: 'a1',
  attendanceMarks: 'm1', results: 'r1', clubRaces: 'c1_yaris1', comments: 'y1', workouts: 'w1', timers: 'timer-coach2', aiPrograms: 'p1', notices: 'n1', chats: 'sohbet1', parentAccess: 'parentA',
};
const CLUB_LISTS = ['renewals', 'skillCards', 'raceDays', 'raceEntries', 'clubRaces', 'students', 'enrollments', 'discounts', 'expenses', 'salaries', 'lessonPay', 'prereg', 'availability', 'attendance', 'attendanceMarks', 'results', 'comments', 'workouts', 'timers', 'aiPrograms', 'chats'];
const CLUB_WRITES = ['students', 'enrollments', 'discounts', 'expenses', 'salaries', 'lessonPay', 'prereg', 'availability', 'attendance', 'attendanceMarks', 'results', 'comments', 'workouts', 'aiPrograms', 'chats', 'branches', 'models', 'lessons', 'notices'];
const crossClub = [
  ...Object.entries(CLUB_DOCS).map(([name, id]) => no(`başka kulüp yöneticisi ${name} kaydını okuyamaz`, () => getDoc(doc(X, name, id)))),
  ...CLUB_LISTS.map((name) => no(`başka kulüp yöneticisi ${name} listesini göremez`, () => getDocs(q(X, name, ['clubId', 'c1'])))),
  ...CLUB_WRITES.map((name) => no(`başka kulüp yöneticisi bu kulübe ${name} ekleyemez`, () => addDoc(collection(X, name), { clubId: 'c1', studentId: 's1', parentId: 'parentA', coachId: 'admin2', senderId: 'admin2', name: 'x', recipientIds: ['parentA'], memberIds: ['admin2'] }))),
  no('başka kulüp yöneticisi kulüp ayarlarını değiştiremez', () => updateDoc(doc(X, 'clubs', 'c1'), { name: 'Ele geçirildi' })),
  no('başka kulüp yöneticisi ön kayıt görünümünü değiştiremez', () => updateDoc(doc(X, 'clubs', 'c1'), { preRegLook: { title: 'x' } })),
  ok('yönetici kendi kulübünün giderlerini görür', () => getDocs(q(M, 'expenses', ['clubId', 'c1']))),
  ok('yardımcı antrenör derse kayıtlı öğrenciyi okur', () => getDoc(doc(as('coachY'), 'students', 'sStaff'))),
  ok('stajyer derse kayıtlı öğrenciyi okur', () => getDoc(doc(as('coachS'), 'students', 'sStaff'))),
  no('yardımcı başka dersteki öğrenciyi okuyamaz', () => getDoc(doc(as('coachY'), 'students', 's1'))),
  ok('yardımcı yoklama girer', () => setDoc(doc(as('coachY'), 'attendanceMarks', 'g-y1'), { clubId: 'c1', studentId: 'sStaff', parentId: 'parentA', mark: 'geldi' })),
  ok('stajyer yoklama girer', () => setDoc(doc(as('coachS'), 'attendanceMarks', 'g-s1'), { clubId: 'c1', studentId: 'sStaff', parentId: 'parentA', mark: 'geldi' })),
  no('yardımcı öğrenciye yorum giremez', () => setDoc(doc(as('coachY'), 'comments', 'y-yard'), { clubId: 'c1', coachId: 'coachY', parentId: 'parentA', studentId: 'sStaff', text: 'x' })),
  no('stajyer beceri karnesi işaretleyemez', () => setDoc(doc(as('coachS'), 'skillCards', 'sStaff'), { clubId: 'c1', studentId: 'sStaff', parentId: 'parentA', coachId: 'coach1', marks: {}, updatedAt: 1, updatedBy: 'coachS' })),
  no('yardımcı antrenman derecesi giremez', () => setDoc(doc(as('coachY'), 'results', 'k-yard'), { clubId: 'c1', parentId: 'parentA', studentId: 'sStaff', source: 'manuel', kind: 'antrenman' })),
  no('kayıtlı antrenörü olsa da yardımcı derece giremez', () => setDoc(doc(as('coachY'), 'results', 'k-yard2'), { clubId: 'c1', parentId: 'parentA', studentId: 'sYard', source: 'manuel', kind: 'antrenman' })),
  ok('kayıtlı antrenörü yardımcı olan öğrenciye baş antrenör derece girer', () => setDoc(doc(C, 'results', 'k-bas2'), { clubId: 'c1', parentId: 'parentA', studentId: 'sYard', source: 'manuel', kind: 'antrenman' })),
  ok('baş antrenör görevli derste yorum girer', () => setDoc(doc(C, 'comments', 'y-bas'), { clubId: 'c1', coachId: 'coach1', parentId: 'parentA', studentId: 'sStaff', text: 'x' })),
  no('yardımcı derse antrenman yazamaz', () => setDoc(doc(as('coachY'), 'workouts', 'w-yard'), { clubId: 'c1', coachId: 'coachY', lessonId: 'lStaff', title: 'x', sets: [] })),
  no('terfisiz antrenör ders dışı antrenman yazamaz', () => setDoc(doc(as('coachS'), 'workouts', 'w-staj'), { clubId: 'c1', coachId: 'coachS', title: 'x', sets: [] })),
  ok('baş antrenör görevli derse antrenman yazar', () => setDoc(doc(C, 'workouts', 'w-bas'), { clubId: 'c1', coachId: 'coach1', lessonId: 'lStaff', title: 'x', sets: [] })),
  ok('yardımcı yapılmış ders analizini okur', () => getDoc(doc(as('coachY'), 'sessionAnalyses', 'lStaff'))),
  no('yardımcı ders analizi kaydedemez', () => setDoc(doc(as('coachY'), 'sessionAnalyses', 'lStaff'), { clubId: 'c1', lessonId: 'lStaff', text: 'y', at: 2, by: 'coachY' })),
  ok('baş antrenör ders analizini kaydeder', () => setDoc(doc(C, 'sessionAnalyses', 'lStaff'), { clubId: 'c1', lessonId: 'lStaff', text: 'y', at: 2, by: 'coach1' })),
  no('antrenör kendine baş antrenör terfisi veremez', () => updateDoc(doc(as('coachY'), 'users', 'coachY'), { headCoach: true })),
  ok('yönetici antrenöre baş antrenör terfisi verir', () => updateDoc(doc(M, 'users', 'coachS'), { headCoach: true })),
  ok('yönetici borç ekler', () => setDoc(doc(M, 'debts', 'd1'), { clubId: 'c1', title: 'Malzeme', creditor: 'Mağaza', amountKurus: 5000, dueDate: '2026-12-30' })),
  ok('yönetici borçları görür', () => getDocs(q(M, 'debts', ['clubId', 'c1']))),
  no('başka kulüp yöneticisi borçları göremez', () => getDocs(q(X, 'debts', ['clubId', 'c1']))),
  no('antrenör borç ekleyemez', () => setDoc(doc(C, 'debts', 'd2'), { clubId: 'c1', title: 'Malzeme', creditor: 'Mağaza', amountKurus: 5000, dueDate: '2026-12-30' })),
  no('sekreter borçları göremez', () => getDocs(q(S, 'debts', ['clubId', 'c1']))),
  no('borca bilinmeyen alan yazılamaz', () => setDoc(doc(M, 'debts', 'd3'), { ...{ clubId: 'c1', title: 'Malzeme', creditor: 'Mağaza', amountKurus: 5000, dueDate: '2026-12-30' }, x: 1 })),
  no('sıfır tutarlı borç yazılamaz', () => setDoc(doc(M, 'debts', 'd4'), { ...{ clubId: 'c1', title: 'Malzeme', creditor: 'Mağaza', amountKurus: 5000, dueDate: '2026-12-30' }, amountKurus: 0 })),
  ok('yönetici kendi kulübünün öğrencilerini görür', () => getDocs(q(M, 'students', ['clubId', 'c1']))),
];

const program = (coachId, extra = {}) => ({ clubId: 'c1', coachId, lessonId: 'l1', period: 'haftalik', text: 'Plan', date: '2026-11-24', ...extra });
const race = (by, extra = {}) => ({ clubId: 'c1', eventId: 'yaris2', title: 'Milli Takım Seçmesi', dateText: '17 - 20 ARALIK 2026', startDate: '2026-12-17', endDate: '2026-12-20', pool: '50M', category: 'Yıldız', place: 'ANTALYA', approvedBy: by, createdAt: Date.now(), ...extra });
const payLog = (by, extra = {}) => ({ at: 1, byId: by, byName: 'x', no: 1, action: 'tahsilat', ...extra });
const paid = [{ no: 1, amountKurus: 100, dueDate: '2026-11-01', paidAt: '2026-11-20', method: 'Nakit' }];
const entry = (extra = {}) => ({ clubId: 'c1', raceDayId: 'c1_2026-9_coach1', coachId: 'coach1', studentId: 's1', parentId: 'parentA', studentName: 'x', meetTitle: 'Yarış', startDate: '2026-11-26', endDate: '2026-11-29', meetTime: '', meetPlace: '', events: [{ no: '1', name: '50 m', heat: 1, heats: 2, lane: 3, entryTime: '', date: '2026-11-26' }], rsvp: 'bekliyor', ...extra });
const target = {clubId:'c1',lessonId:'l1',title:'Test',priority:'A',source:'ozel',eventId:'',start:'2026-12-11',end:'2026-12-12',time:'09:00'};
const load = {clubId:'c1',lessonId:'l1',date:'2026-12-01',minutes:45,effort:4};
const makeDay='2027-01-07';
const booking={date:makeDay,time:'16:00',clubId:'c1',coachId:'coach1',status:'talep'};
const diary={date:makeDay,effort:6,minutes:55,recovery:'iyi'};
const diaryRef=f=>doc(f,'seasonFamily','s1','diary',makeDay);
const goalRef=f=>doc(f,'seasonFamily','s1','goals','serbest_50_25m');
const mealRef=f=>doc(f,'seasonFamily','s1','settings','meals');
const family=f=>doc(f,'seasonFamily','s1');
const N={clubId:'c1',allergens:['sut'],plant:false,general:'',heavy:'',taper:'',preRace:'',afterRace:'',checkedAt:'2026-12-01',consentAt:'2026-12-01'};
const nutrition=f=>doc(f,'athleteNutrition','s1');
const seasonConfig={clubId:'c1',lessonId:'l1',coachId:'coach1',active:true,from:makeDay,base:1000,pool:25,css:90,race:75,sprint50:0,sprint25:0,stroke:'Serbest'};
const buyer=env.authenticatedContext('newTrainer',{email:'coach@example.test'}).firestore();
const athlete=as('personalSwimmer');
const individualStudent={clubId:'solo-newTrainer',parentId:'',coachId:'newTrainer',lessonId:'solo-newTrainer',firstName:'Test',lastName:'Sporcu',gender:'K',birthYear:2012,federationClub:'Kurgu'};
const order={plan:'trainer',name:'Test',email:'coach@example.test',amount:12345,status:'pending',createdAt:1};
const checks = [
  ok('platform bireysel fiyatları kuruş olarak yayımlar',()=>setDoc(doc(Z,'soloOffers/current'),{trainer:12345,athlete:100,instructions:'Test'})),
  ok('misafir satış koşullarını görür',()=>getDoc(doc(U,'soloOffers/current'))),
  no('başvuran fiyatı düşüremez',()=>setDoc(doc(buyer,'soloOrders/newTrainer'),{...order,amount:1})),
  ok('başvuran kendi fiyatı doğrulanmış siparişini açar',()=>setDoc(doc(buyer,'soloOrders/newTrainer'),order)),
  no('başvuran kendi paketini açamaz',()=>updateDoc(doc(buyer,'soloOrders/newTrainer'),{status:'active'})),
  no('başka veli siparişi okuyamaz',()=>getDoc(doc(A,'soloOrders/newTrainer'))),
  ok('süper yönetici bireysel antrenör paketini atomik açar',()=>{
    const b=writeBatch(Z);
    b.set(doc(Z,'users/newTrainer'),{...profile('coach','solo-newTrainer'),name:'Test',tag:'@soloabc',accountPlan:'trainer'});
    b.set(doc(Z,'tags/soloabc'),{uid:'newTrainer'});
    b.set(doc(Z,'lessons/solo-newTrainer'),{clubId:'solo-newTrainer',coachIds:['newTrainer']});
    b.set(doc(Z,'sales/solo-newTrainer'),{amountKurus:12345});
    b.update(doc(Z,'soloOrders/newTrainer'),{status:'active'});return b.commit();
  }),
  no('ödenmiş başvuru ikinci kez onaylanamaz',()=>updateDoc(doc(Z,'soloOrders/newTrainer'),{status:'active'})),
  ok('antrenör öğrencisini elle kaydeder',()=>setDoc(doc(buyer,'students/manualStudent'),individualStudent)),
  ok('antrenör kendine özel not ekler',()=>setDoc(doc(buyer,'soloNotes/myNote'),{owner:'newTrainer',studentId:'manualStudent',text:'Test'})),
  no('yönetici özel antrenör notunu okuyamaz',()=>getDoc(doc(Z,'soloNotes/myNote'))),
  no('bireysel antrenör yoklama yazamaz',()=>setDoc(doc(buyer,'attendance/manual'),{clubId:'solo-newTrainer',lessonId:'solo-newTrainer',marks:{}})),
  ok('sporcu hesabı etkinleştirilir',()=>{
    const b=writeBatch(Z);b.set(doc(Z,'users/personalSwimmer'),{...profile('parent','solo-personalSwimmer'),tag:'@personal',accountPlan:'athlete'});b.set(doc(Z,'tags/personal'),{uid:'personalSwimmer'});return b.commit();
  }),
  ok('sporcu kendi profilini tamamlar',()=>setDoc(doc(athlete,'students/personalSwimmer'),{...individualStudent,clubId:'solo-personalSwimmer',lessonId:'',coachId:'',parentId:'personalSwimmer'})),
  no('bireysel sporcu başka öğrenciyi sahiplenemez',()=>setDoc(doc(athlete,'students/s1'),{...individualStudent,clubId:'solo-personalSwimmer',lessonId:'',coachId:'',parentId:'personalSwimmer'})),
  ok('sporcu kendi hedefini kaydeder',()=>setDoc(doc(athlete,'soloPreferences/personalSwimmer/items/target'),{title:'Yarış'})),
  no('antrenör başka sporcunun özel hedefini okuyamaz',()=>getDoc(doc(buyer,'soloPreferences/personalSwimmer/items/target'))),
  no('bireysel sporcu mesajları listeleyemez',()=>getDocs(query(collection(athlete,'messages'),where('memberIds','array-contains','personalSwimmer')))),
  ok('antrenör aylık hedef yazar',()=>setDoc(doc(C,'seasonFamily/s1/months/2026-12'),{text:'Teknik çalışma'})),
  ok('veli kendi çocuğunun aylık hedefini görür',()=>getDoc(doc(A,'seasonFamily/s1/months/2026-12'))),
  no('veli aylık hedefi değiştiremez',()=>updateDoc(doc(A,'seasonFamily/s1/months/2026-12'),{text:'Başka hedef'})),
  ok('Atanan antrenör takvim eşitlemesini açar',()=>setDoc(doc(C,'seasonPlans','l1'),seasonConfig)),
  no('Veli arka plan sezon planını etkinleştiremez',()=>setDoc(doc(A,'seasonPlans','l1'),seasonConfig)),
  ...[['Veli',A],['Antrenör',C],['Yönetici',M]].flatMap(([who,f])=>[
    no(who+' yeni telafi açamaz',()=>setDoc(doc(f,'seasonFamily','s1','makeups',makeDay),booking)),
    no(who+' tek başına telafi saati açamaz',()=>setDoc(doc(f,'seasonMakeupSlots','coach1_'+makeDay+'_16:00'),{date:makeDay,time:'16:00',clubId:'c1',coachId:'coach1',studentId:'s1',active:true})),
  ]),
  no('Yönetici onaylı eski telafiyi ve saatini iptal edemez',()=>{
    const b=writeBatch(M);
    b.update(doc(M,'seasonFamily','sGecen','makeups','2027-02-01'),{status:'iptal'});
    b.set(doc(M,'seasonMakeupSlots','coach1_2027-02-01_10:00'),{date:'2027-02-01',time:'10:00',clubId:'c1',coachId:'coach1',studentId:'sGecen',active:false});
    return b.commit();
  }),
  ...[['Veli',A],['Çocuğun antrenörü',as('coach2')],['Yönetici',M]].flatMap(([who,f])=>[
    ok(who+' eski telafiyi okur',()=>getDoc(doc(f,'seasonFamily','sGecen','makeups','2027-02-02'))),
    no(who+' eski telafiyi değiştiremez',()=>updateDoc(doc(f,'seasonFamily','sGecen','makeups','2027-02-02'),{status:'iptal'})),
  ]),
  ok('Sporcunun antrenörü yük yazar',()=>setDoc(diaryRef(C),diary)),
  ok('Yönetici yük yazar',()=>setDoc(diaryRef(M),diary)),
  ok('Sporcunun antrenörü yük günlüğünü görür',()=>getDocs(collection(C,'seasonFamily','s1','diary'))),
  ok('Yönetici yük günlüğünü görür',()=>getDocs(collection(M,'seasonFamily','s1','diary'))),
  no('Veli yük kaydını okuyamaz',()=>getDocs(collection(A,'seasonFamily','s1','diary'))),
  no('Veli yük kaydı yazamaz',()=>setDoc(diaryRef(A),diary)),
  no('Aynı kulüpteki başka antrenör yük günlüğünü göremez',()=>getDocs(collection(as('coach2'),'seasonFamily','s1','diary'))),
  no('Sekreter yük ve ağrı bilgisini göremez',()=>getDocs(collection(S,'seasonFamily','s1','diary'))),
  ok('Antrenör eski beslenme tercihlerini okur',()=>getDoc(mealRef(C))),
  ok('Yönetici eski beslenme tercihlerini okur',()=>getDoc(mealRef(M))),
  no('Veli eski beslenme tercihlerini okuyamaz',()=>getDoc(mealRef(A))),
  no('Sekreter beslenme planını göremez',()=>getDoc(mealRef(S))),
  no('Kişisel beslenme planı başka kulüpten okunamaz',()=>getDoc(mealRef(X))),
  ...[['Veli',A],['Antrenör',C],['Yönetici',M]].map(([who,f])=>no(who+' eski beslenme tercihini değiştiremez',()=>setDoc(mealRef(f),{plant:true,special:''}))),
  ok('Antrenör iki branşta ayrı hedef saklar',async()=>{for(const event of ['serbest_50_25m','sirt_100_50m'])await setDoc(doc(C,'seasonFamily','s1','goals',event),{time:'32.00'});return getDoc(goalRef(C));}),
  ok('Yönetici hedefi yazar',()=>setDoc(goalRef(M),{time:'31.50'})),
  ok('Yönetici hedefi okur',()=>getDoc(goalRef(M))),
  ok('Veli hedefi okur',()=>getDoc(goalRef(A))),
  no('Veli hedefi yazamaz',()=>setDoc(goalRef(A),{time:'30.00'})),
  no('Başka veli branş hedefini okuyamaz',()=>getDoc(goalRef(as('parentB')))),
  ok('Sporcunun antrenörü beslenme bilgisini yazar',()=>setDoc(nutrition(C),N)),
  ok('Sporcunun antrenörü beslenme bilgisini okur',()=>getDoc(nutrition(C))),
  ok('Yönetici beslenme bilgisini yazar',()=>setDoc(nutrition(M),N)),
  ok('Yönetici beslenme bilgisini okur',()=>getDoc(nutrition(M))),
  ok('Antrenör henüz girilmemiş beslenme kaydını açar',()=>getDoc(doc(as('coach2'),'athleteNutrition','s2'))),
  ...[['Başka veli',as('parentB')],['Sekreter',S],['Başka antrenör',as('coach2')],['Başka kulüp',X]].flatMap(([who,f])=>[
    no(who+' beslenme bilgisini okuyamaz',()=>getDoc(nutrition(f))),
    no(who+' beslenme bilgisini yazamaz',()=>setDoc(nutrition(f),N)),
  ]),
  ok('Veli kendi çocuğunun alerjisini okur',()=>getDoc(nutrition(A))),
  ok('Veli kendi çocuğunun alerjisini günceller',()=>updateDoc(nutrition(A),{allergens:['gluten']})),
  no('Veli diyetisyen planını değiştiremez',()=>updateDoc(nutrition(A),{general:'Veli planı'})),
  no('Veli bitkisel beslenme alanını değiştiremez',()=>updateDoc(nutrition(A),{plant:true})),
  no('Veli başka sporcuya alerji yazamaz',()=>setDoc(doc(A,'athleteNutrition','s2'),N)),
  no('Veli bütün alerji kayıtlarını listeleyemez',()=>getDocs(collection(A,'athleteNutrition'))),
  ok('Veli ikinci çocuğuna bağımsız alerji kaydı açar',()=>setDoc(doc(A,'athleteNutrition','sGecen'),{...N,allergens:['yumurta']})),
  no('Veli yeni kayıtta diyetisyen planı uyduramaz',()=>setDoc(doc(as('parentB'),'athleteNutrition','s2'),{...N,general:'Sahte plan'})),
  ok('Veli yeni kayıtta alerji girebilir',()=>setDoc(doc(as('parentB'),'athleteNutrition','s2'),N)),
  no('Rızasız alerji kaydedilemez',()=>setDoc(nutrition(C),{...N,consentAt:''})),
  no('Rızasız bitkisel beslenme kaydedilemez',()=>setDoc(nutrition(C),{...N,allergens:[],plant:true,consentAt:''})),
  ...['general','heavy','taper','preRace','afterRace'].map(k=>no('Rızasız '+k+' planı kaydedilemez',()=>setDoc(nutrition(C),{...N,allergens:[],consentAt:'',[k]:'Plan'}))),
  no('Bilinmeyen alerjen kaydedilemez',()=>setDoc(nutrition(C),{...N,allergens:['cilek']})),
  no('Başka kulüp kimliğiyle beslenme kaydı yazılamaz',()=>setDoc(nutrition(C),{...N,clubId:'c2'})),
  no('1000 karakterden uzun plan kaydedilemez',()=>setDoc(nutrition(C),{...N,general:'x'.repeat(1001)})),
  no('Kontrol tarihi olmadan beslenme kaydı yazılamaz',()=>setDoc(nutrition(C),{...N,checkedAt:''})),
  ok('Rıza geri alınınca boş sağlık bilgisi kaydedilir',()=>setDoc(nutrition(C),{...N,allergens:[],consentAt:''})),
  no('Beslenme kaydı silinemez',()=>deleteDoc(nutrition(M))),
  ...[['Veli',A],['Antrenör',C],['Yönetici',M]].flatMap(([who,f])=>[
    no(who+' menü kaydını doğrudan okuyamaz',()=>getDoc(doc(f,'seasonMenus','m1'))),
    no(who+' menü kaydını doğrudan yazamaz',()=>setDoc(doc(f,'seasonMenus','m1'),{payload:'{}'})),
  ]),
  no('Başka kulüp yük geçmişini okuyamaz',()=>getDocs(q(X,'seasonLoads',['clubId','c1'],['lessonId','l1']))),
  ok('Antrenör kendi dersine sezon hedefi ekler',()=>setDoc(doc(C,'seasonTargets','t1'),target)),
  no('Diğer antrenör sezon hedefini değiştiremez',()=>setDoc(doc(as('coach2'),'seasonTargets','t1'),target)),
  no('Diğer kulüp hedefi okuyamaz',()=>getDoc(doc(X,'seasonTargets','t1'))),
  ok('Veli kendi kulübündeki dersin hedefini görür',()=>getDocs(q(A,'seasonTargets',['clubId','c1'],['lessonId','l1']))),
  ok('Yönetici ders yükü yazar',()=>setDoc(doc(M,'seasonLoads','l1_2026-12-01'),load)),
  no('Veli ders yükü yazamaz',()=>setDoc(doc(A,'seasonLoads','l1_2026-12-01'),load)),
  ok('Veli çanta ve okul saatlerini yazar, eski alanlar kalır',async()=>{
    await setDoc(family(A),{kit:['Mayo'],schoolStart:'08:30',school:'15:30'},{merge:true});
    if((await getDoc(family(A))).data().goal!=='27.40')throw Error('Eski hedef silindi');
  }),
  ok('Yönetici aile kaydını okur',()=>getDoc(family(M))),
  ok('Antrenör aile kaydını okur',()=>getDoc(family(C))),
  ...['license','paper'].map(k=>no('Veli '+k+' tarihini yazamaz',()=>setDoc(family(A),{[k]:'2027-01-01'},{merge:true}))),
  ...[['Antrenör',C],['Yönetici',M]].flatMap(([who,f])=>[
    ...['license','paper'].map(k=>ok(who+' '+k+' tarihini yazar',()=>setDoc(family(f),{[k]:who==='Antrenör'?'2027-01-01':'2027-02-01'},{merge:true}))),
    no(who+' okul saatini değiştiremez',()=>setDoc(family(f),{school:'16:00'},{merge:true})),
    no(who+' çantayı değiştiremez',()=>setDoc(family(f),{kit:['Terlik']},{merge:true})),
  ]),
  ...[['Veli',A],['Antrenör',C],['Yönetici',M]].map(([who,f])=>no(who+' eski hedef alanını değiştiremez',()=>setDoc(family(f),{goal:'20.00'},{merge:true}))),
  no('Veli eski alanları silerek kaydı değiştiremez',()=>setDoc(family(A),{kit:['Bone']})),
  ok('Çocuğun antrenörü boş aile kaydında lisans girer',()=>setDoc(doc(as('coach2'),'seasonFamily','s2'),{license:'2027-01-01',createdAt:1},{merge:true})),
  no('Veli başka çocuğun aile planını okuyamaz',()=>getDoc(doc(A,'seasonFamily','s2'))),
  no('Veli başka çocuğun aile planına yazamaz',()=>setDoc(doc(A,'seasonFamily','s2'),{kit:[]})),
  no('Yönetici yayın dizinine yazamaz',()=>setDoc(doc(M,'seasonLibrary','current'),{payload:'[]'})),
  no('Antrenör anlam vektörlerini okuyamaz',()=>getDoc(doc(C,'seasonVectors','current'))),
  no('Yönetici anlam vektörlerine yazamaz',()=>setDoc(doc(M,'seasonVectors','current'),{model:'x'})),
  // Taksit makbuzu ve düzeltme geçmişi
  ok('sekreter tahsilatı geçmişe yazarak işler', () => updateDoc(doc(S, 'enrollments', 'e3'), { installments: paid, history: [payLog('sec1')] })),
  no('geçmişe yazmadan taksit değiştirilemez', () => updateDoc(doc(S, 'enrollments', 'e3'), { installments: [] })),
  no('geçmiş başkası adına yazılamaz', () => updateDoc(doc(S, 'enrollments', 'e3'), { installments: [], history: [payLog('sec1'), payLog('admin1', { action: 'iptal', reason: 'yanlış' })] })),
  no('gerekçesiz düzeltme yapılamaz', () => updateDoc(doc(S, 'enrollments', 'e3'), { installments: [], history: [payLog('sec1'), payLog('sec1', { action: 'iptal' })] })),
  no('eski geçmiş kaydı silinemez', () => updateDoc(doc(S, 'enrollments', 'e3'), { installments: [], history: [payLog('sec1', { action: 'iptal', reason: 'yanlış işlem' })] })),
  ok('gerekçeli düzeltme geçmişin sonuna eklenir', () => updateDoc(doc(S, 'enrollments', 'e3'), { installments: [], history: [payLog('sec1'), payLog('sec1', { action: 'iptal', reason: 'kardeşe işlendi' })] })),
  ok('sekreter veliye ödeme bildirimi gönderir', () => addDoc(collection(S, 'notices'), { clubId: 'c1', senderId: 'sec1', kind: 'odeme', title: 'Ödeme', body: 'x', recipientIds: ['parentA'], readBy: [] })),
  no('sekreter genel duyuru gönderemez', () => addDoc(collection(S, 'notices'), { clubId: 'c1', senderId: 'sec1', kind: 'duyuru', title: 'x', body: 'x', recipientIds: ['parentA'], readBy: [] })),
  no('sekreter ödeme bildirimini topluca gönderemez', () => addDoc(collection(S, 'notices'), { clubId: 'c1', senderId: 'sec1', kind: 'odeme', title: 'x', body: 'x', recipientIds: ['parentA', 'parentB'], readBy: [] })),
  // Devam yanıtı
  ok('veli kendi çocuğu için devam yanıtı verir', () => setDoc(doc(A, 'renewals', 's1'), { clubId: 'c1', studentId: 's1', parentId: 'parentA', lessonId: 'l1', status: 'devam', updatedAt: 1, updatedBy: 'parentA' })),
  no('veli başkasının çocuğu için yanıt veremez', () => setDoc(doc(A, 'renewals', 's2'), { clubId: 'c1', studentId: 's2', parentId: 'parentB', lessonId: 'l1', status: 'devam', updatedAt: 1, updatedBy: 'parentA' })),
  ok('sekreter devam yanıtı girer', () => setDoc(doc(S, 'renewals', 's2'), { clubId: 'c1', studentId: 's2', parentId: 'parentB', lessonId: 'l1', status: 'ayrilacak', updatedAt: 1, updatedBy: 'sec1' })),
  ok('yönetici devam yanıtlarını görür', () => getDocs(q(M, 'renewals', ['clubId', 'c1']))),
  no('antrenör devam yanıtlarını listeleyemez', () => getDocs(q(C, 'renewals', ['clubId', 'c1']))),
  no('başka kulüp yöneticisi devam yanıtlarını göremez', () => getDocs(q(X, 'renewals', ['clubId', 'c1']))),
  // Beceri karnesi
  ok('antrenör kendi öğrencisinin becerisini işaretler', () => setDoc(doc(C, 'skillCards', 's1'), { clubId: 'c1', studentId: 's1', parentId: 'parentA', coachId: 'coach1', marks: { 'yuz-sokma': 'bagimsiz' }, updatedAt: 1, updatedBy: 'coach1' })),
  no('antrenör başkasının öğrencisini işaretleyemez', () => setDoc(doc(C, 'skillCards', 's2'), { clubId: 'c1', studentId: 's2', parentId: 'parentB', coachId: 'coach2', marks: {}, updatedAt: 1, updatedBy: 'coach1' })),
  ok('yönetici beceri karnesini düzenler', () => setDoc(doc(M, 'skillCards', 's2'), { clubId: 'c1', studentId: 's2', parentId: 'parentB', coachId: 'coach2', marks: { 'takla-donus': 'destekle' }, updatedAt: 1, updatedBy: 'admin1' })),
  no('veli beceri işaretleyemez', () => setDoc(doc(A, 'skillCards', 's1'), { clubId: 'c1', studentId: 's1', parentId: 'parentA', coachId: 'coach1', marks: {}, updatedAt: 1, updatedBy: 'parentA' })),
  ok('veli çocuğunun beceri karnesini görür', () => getDocs(q(A, 'skillCards', ['clubId', 'c1'], ['parentId', 'parentA']))),
  no('veli başka çocuğun beceri karnesini göremez', () => getDoc(doc(A, 'skillCards', 's2'))),
  // Yarış günü programı ve yarışa özel duyuru
  ok('antrenör yarış programı ve sporcu kaydını birlikte açar', () => batch(C, [['raceDays', 'c1_2026-8_coach1', { clubId: 'c1', coachId: 'coach1', meetId: '2026-8', meetUrl: 'u', title: 'Yarış', info: '', startDate: '2026-11-26', endDate: '2026-11-29', meetTime: '08.15', meetPlace: 'Giriş', scannedAt: 1, createdAt: 1 }], ['raceEntries', 'c1_2026-8_coach1_s1', entry({ raceDayId: 'c1_2026-8_coach1' })]])),
  no('antrenör başkasının öğrencisini programa ekleyemez', () => setDoc(doc(C, 'raceEntries', 'c1_2026-9_coach1_s2'), entry({ studentId: 's2', parentId: 'parentB' }))),
  no('başkası adına yarış programı açılamaz', () => setDoc(doc(C, 'raceDays', 'c1_2026-7_coach2'), { clubId: 'c1', coachId: 'coach2', meetId: '2026-7', meetUrl: 'u', title: 'x', info: '', startDate: '2026-11-26', endDate: '2026-11-26', meetTime: '', meetPlace: '', scannedAt: 1, createdAt: 1 })),
  no('veli onaylı olarak kayıt açılamaz', () => setDoc(doc(C, 'raceEntries', 'c1_2026-9_coach1_s9'), entry({ rsvp: 'katiliyor' }))),
  ok('veli çocuğunun yarış programını görür', () => getDocs(q(A, 'raceEntries', ['clubId', 'c1'], ['parentId', 'parentA']))),
  no('veli başka çocuğun yarış programını göremez', () => getDocs(q(as('parentB'), 'raceEntries', ['clubId', 'c1'], ['parentId', 'parentA']))),
  ok('veli katılımı onaylar', () => updateDoc(doc(A, 'raceEntries', 'c1_2026-9_coach1_s1'), { rsvp: 'katiliyor', rsvpAt: 2 })),
  no('veli yarış listesini değiştiremez', () => updateDoc(doc(A, 'raceEntries', 'c1_2026-9_coach1_s1'), { events: entry().events })),
  no('antrenör veli yanıtını değiştiremez', () => updateDoc(doc(C, 'raceEntries', 'c1_2026-9_coach1_s1'), { rsvp: 'katilmiyor' })),
  ok('antrenör start listesi değişince programı günceller', () => updateDoc(doc(C, 'raceEntries', 'c1_2026-9_coach1_s1'), { events: [], meetTime: '09.00' })),
  no('veli yarış günü programlarını listeleyemez', () => getDocs(q(A, 'raceDays', ['clubId', 'c1']))),
  ok('antrenör kendi yarışına özel duyuru gönderir', () => addDoc(collection(C, 'notices'), { clubId: 'c1', senderId: 'coach1', kind: 'yaris', raceDayId: 'c1_2026-9_coach1', title: 'Buluşma', body: '08.15', recipientIds: ['parentA'], readBy: [] })),
  no('başkasının yarış programına duyuru bağlanamaz', () => addDoc(collection(as('coach2'), 'notices'), { clubId: 'c1', senderId: 'coach2', kind: 'yaris', raceDayId: 'c1_2026-9_coach1', title: 'x', body: 'x', recipientIds: ['parentA'], readBy: [] })),
  no('kaynak arşivine istemciden erişilemez', () => getDoc(doc(Z,'rankSourceCache','2026-current'))),
  ok('sistem sahibi ulusal tabloyu okur', () => getDoc(doc(Z,'rankPages','top'))),
  no('kulüp yöneticisi ulusal tabloyu okuyamaz', () => getDoc(doc(M,'rankPages','top'))),
  no('antrenör kategori dizinini göremez', () => getDoc(doc(C,'rankCatalog','current'))),
  no('veli özel sıralamaları listeleyemez', () => getDocs(collection(A,'studentRanks'))),
  ok('veli kendi çocuğunun sırasını okur', () => getDoc(doc(A,'studentRanks','s1'))),
  no('veli başka çocuğun sırasını göremez', () => getDoc(doc(A,'studentRanks','s2'))),
  ok('antrenör kendi sporcusunun sırasını görür', () => getDoc(doc(C,'studentRanks','s1'))),
  no('antrenör başka antrenörün sporcusunu göremez', () => getDoc(doc(C,'studentRanks','s2'))),
  ok('yönetici kendi kulübünün sporcu sırasını görür', () => getDoc(doc(M,'studentRanks','s1'))),
  no('diğer kulüp sporcu sırasını göremez', () => getDoc(doc(X,'studentRanks','s1'))),
  no('sekreter sporcu sırasını göremez', () => getDoc(doc(S,'studentRanks','s1'))),
  ok('veli sıralamanın güncelleme durumunu okur', () => getDoc(doc(A,'rankStatus','current'))),
  no('oturumsuz kişi güncelleme durumunu okuyamaz', () => getDoc(doc(U,'rankStatus','current'))),
  no('sekreter güncelleme durumunu okuyamaz', () => getDoc(doc(S,'rankStatus','current'))),
  no('güncelleme durumu listelenemez', () => getDocs(collection(A,'rankStatus'))),
  no('sistem sahibi bile durumu istemciden değiştiremez', () => setDoc(doc(Z,'rankStatus','current'),{state:'ok'})),
  no('güncelleme kilidi istemciden okunamaz', () => getDoc(doc(Z,'rankRefresh','current'))),
  no('güncelleme kilidi istemciden yazılamaz', () => setDoc(doc(M,'rankRefresh','current'),{requestedAt:0})),
  no('istemci sırayı değiştiremez', () => setDoc(doc(Z,'studentRanks','s1'),{payload:'[]'})),
  ok('herkes TYF takvimini okur', () => getDoc(doc(U, 'tyfCalendar', 'current'))),
  no('kulüp yöneticisi TYF takvimini değiştiremez', () => setDoc(doc(M, 'tyfCalendar', 'current'), { payload: '[]' })),
  ok('antrenör kulüp takvimine yarış ekler', () => setDoc(doc(C, 'clubRaces', 'c1_yaris2'), race('coach1'))),
  ok('yönetici kulüp takvimine yarış ekler', () => setDoc(doc(M, 'clubRaces', 'c1_yaris3'), race('admin1', { eventId: 'yaris3' }))),
  no('veli kulüp takvimine yarış ekleyemez', () => setDoc(doc(A, 'clubRaces', 'c1_yaris4'), race('parentA', { eventId: 'yaris4' }))),
  no('sekreter kulüp takvimine yarış ekleyemez', () => setDoc(doc(S, 'clubRaces', 'c1_yaris4'), race('sec1', { eventId: 'yaris4' }))),
  no('başkası adına onay yazılamaz', () => setDoc(doc(C, 'clubRaces', 'c1_yaris4'), race('admin1', { eventId: 'yaris4' }))),
  no('belge adı kulüp ve yarışla eşleşmeli', () => setDoc(doc(C, 'clubRaces', 'baska'), race('coach1', { eventId: 'yaris4' }))),
  no('fazladan alan yazılamaz', () => setDoc(doc(C, 'clubRaces', 'c1_yaris4'), race('coach1', { eventId: 'yaris4', gizli: 1 }))),
  ok('yarış günleri federasyon aralığından seçilerek eklenir', () => setDoc(doc(C, 'clubRaces', 'c1_vize1'), race('coach1', { eventId: 'vize1', days: ['2026-10-10', '2026-10-11'], windowStart: '2026-10-01', windowEnd: '2026-10-31', startDate: '2026-10-10', endDate: '2026-10-11' }))),
  no('yarış günü tarih biçiminde olmalı', () => setDoc(doc(C, 'clubRaces', 'c1_vize2'), race('coach1', { eventId: 'vize2', days: ['10 Ekim'] }))),
  ok('başka antrenör yarış günlerini değiştirebilir', () => updateDoc(doc(as('coach2'), 'clubRaces', 'c1_yaris1'), { days: ['2026-12-23'], startDate: '2026-12-23', endDate: '2026-12-23', dateText: '23 ARALIK 2026' })),
  no('federasyon aralığı dışındaki gün eklenemez', () => setDoc(doc(C, 'clubRaces', 'c1_vize3'), race('coach1', { eventId: 'vize3', days: ['2026-11-02'], windowStart: '2026-10-01', windowEnd: '2026-10-31', startDate: '2026-11-02', endDate: '2026-11-02' }))),
  no('yarış günü sonradan aralık dışına taşınamaz', () => updateDoc(doc(C, 'clubRaces', 'c1_yaris1'), { days: ['2027-01-05'], startDate: '2027-01-05', endDate: '2027-01-05', dateText: '5 OCAK 2027' })),
  no('seçilen günle başlangıç tarihi uyuşmalı', () => updateDoc(doc(C, 'clubRaces', 'c1_yaris1'), { days: ['2026-12-24'], startDate: '2026-12-22', endDate: '2026-12-24', dateText: 'x' })),
  no('veli yarış günlerini değiştiremez', () => updateDoc(doc(A, 'clubRaces', 'c1_yaris1'), { days: ['2026-12-24'] })),
  no('gün değiştirirken yarış adı değiştirilemez', () => updateDoc(doc(C, 'clubRaces', 'c1_yaris1'), { days: ['2026-12-24'], title: 'Başka' })),
  ok('veli kendi kulübünün yarış takvimini görür', () => getDocs(q(A, 'clubRaces', ['clubId', 'c1']))),
  no('başka kulübün velisi bu kulübün yarış takvimini göremez', () => getDocs(q(as('parentC'), 'clubRaces', ['clubId', 'c1']))),
  no('veli takvimden yarış silemez', () => deleteDoc(doc(A, 'clubRaces', 'c1_yaris1'))),
  no('başka kulüp yöneticisi takvimden yarış silemez', () => deleteDoc(doc(X, 'clubRaces', 'c1_yaris1'))),
  no('yarış tarihi sonradan değiştirilemez', () => updateDoc(doc(M, 'clubRaces', 'c1_yaris1'), { startDate: '2026-01-01' })),
  ok('antrenör takvimden yarış çıkarır', () => deleteDoc(doc(C, 'clubRaces', 'c1_yaris2'))),
  ok('antrenör kendi AI programını kaydeder', () => addDoc(collection(C, 'aiPrograms'), program('coach1'))),
  no('antrenör başkası adına AI programı kaydedemez', () => addDoc(collection(C, 'aiPrograms'), program('coach2'))),
  no('veli AI programı kaydedemez', () => addDoc(collection(A, 'aiPrograms'), program('parentA'))),
  no('geçersiz süreli program kaydedilemez', () => addDoc(collection(C, 'aiPrograms'), program('coach1', { period: 'yillik' }))),
  ok('antrenör kendi programlarını okur', () => getDocs(q(C, 'aiPrograms', ['clubId', 'c1'], ['coachId', 'coach1']))),
  no('başka antrenör programı okuyamaz', () => getDoc(doc(as('coach2'), 'aiPrograms', 'p1'))),
  no('veli AI programını okuyamaz', () => getDoc(doc(A, 'aiPrograms', 'p1'))),
  ok('kulüp yöneticisi programı okur', () => getDoc(doc(M, 'aiPrograms', 'p1'))),
  no('başka kulüp yöneticisi programı okuyamaz', () => getDoc(doc(X, 'aiPrograms', 'p1'))),
  no('AI programı değiştirilemez', () => updateDoc(doc(C, 'aiPrograms', 'p1'), { text: 'x' })),
  ok('oturumsuz kulüp okur', () => getDoc(doc(U, 'clubs', 'c1'))),
  ok('oturumsuz ders okur', () => getDocs(q(U, 'lessons', ['clubId', 'c1']))),
  no('oturumsuz öğrenci okuyamaz', () => getDocs(q(U, 'students', ['clubId', 'c1']))),
  no('oturumsuz kullanıcı listesi okuyamaz', () => getDocs(collection(U, 'users'))),

  ok('veli kendi çocuğunu okur', () => getDocs(q(A, 'students', ['clubId', 'c1'], ['parentId', 'parentA']))),
  no('veli tüm kulübü sorgulayamaz', () => getDocs(q(A, 'students', ['clubId', 'c1']))),
  no('veli başka çocuğu okuyamaz', () => getDoc(doc(A, 'students', 's2'))),
  ok('veli kendi ödemesini okur', () => getDocs(q(A, 'enrollments', ['clubId', 'c1'], ['parentId', 'parentA']))),
  no('veli başka ödemeyi okuyamaz', () => getDoc(doc(A, 'enrollments', 'e2'))),
  ok('veli kendi sonucunu okur', () => getDocs(q(A, 'results', ['clubId', 'c1'], ['parentId', 'parentA']))),
  no('veli kulüp sonuçlarını okuyamaz', () => getDocs(q(A, 'results', ['clubId', 'c1']))),
  no('veli başka sonucu okuyamaz', () => getDoc(doc(A, 'results', 'r2'))),
  ok('veli kendi yorumunu okur', () => getDocs(q(A, 'comments', ['clubId', 'c1'], ['parentId', 'parentA']))),
  no('veli başka yorumu okuyamaz', () => getDoc(doc(A, 'comments', 'y2'))),
  ok('veli kendi yoklamasını okur', () => getDocs(q(A, 'attendanceMarks', ['clubId', 'c1'], ['parentId', 'parentA']))),
  no('veli sınıf yoklamasını okuyamaz', () => getDoc(doc(A, 'attendance', 'a1'))),
  no('veli başka yoklamayı okuyamaz', () => getDoc(doc(A, 'attendanceMarks', 'm2'))),
  no('veli gider okuyamaz', () => getDocs(q(A, 'expenses', ['clubId', 'c1']))),
  no('veli rolünü yükseltemez', () => updateDoc(doc(A, 'users', 'parentA'), { role: 'admin' })),
  no('veli kulübünü değiştiremez', () => updateDoc(doc(A, 'users', 'parentA'), { clubId: 'c2' })),
  ok('veli profil görünürlüğünü değiştirir', () => updateDoc(doc(A, 'users', 'parentA'), { isPublic: true })),
  no('veli kendine kredi yazamaz', () => addDoc(collection(A, 'ledger'), { userId: 'parentA', delta: 9999 })),
  ok('veli ön kayıt gönderir', () => addDoc(collection(A, 'prereg'), { clubId: 'c1', parentId: 'parentA', status: 'yeni' })),
  no('veli başkası adına ön kayıt gönderemez', () => addDoc(collection(A, 'prereg'), { clubId: 'c1', parentId: 'parentB', status: 'yeni' })),
  ok('veli kendine gelen duyuruyu okur', () => getDocs(query(collection(A, 'notices'), where('clubId', '==', 'c1'), where('recipientIds', 'array-contains', 'parentA')))),
  no('başka kulübün duyurusu alıcı listesinde olsa da okunamaz', () => getDoc(doc(as('parentC'), 'notices', 'n2'))),
  no('başka kulübün duyuruları sorgulanamaz', () => getDocs(query(collection(as('parentC'), 'notices'), where('clubId', '==', 'c1'), where('recipientIds', 'array-contains', 'parentC')))),
  no('kulüp süzgeci olmadan duyuru sorgulanamaz', () => getDocs(query(collection(A, 'notices'), where('recipientIds', 'array-contains', 'parentA')))),
  ok('kendi kulübünün duyurusu okunur', () => getDoc(doc(A, 'notices', 'n2'))),
  no('yönetici başka kulüp adına duyuru yazamaz', () => addDoc(collection(X, 'notices'), { clubId: 'c1', senderId: 'admin2', kind: 'duyuru', title: 'x', body: 'x', recipientIds: ['parentA'], readBy: [] })),
  no('yeni kullanıcı kendini admin yapamaz', () => withTag(as('yeni'), 'yeni', profile('admin', 'c1'))),
  ok('yeni kullanıcı veli profili açar', () => withTag(as('yeni2'), 'yeni2', profile('parent', 'c1'))),
  no('alınmış etiket tekrar kullanılamaz', () => withTag(as('yeni3'), 'yeni3', profile('parent', 'c1'), 'yeni2etiket')),
  ok('tam etiketle kişi bulunur', () => getDoc(doc(A, 'tags', 'yeni2etiket'))),
  no('etiketler listelenemez', () => getDocs(collection(A, 'tags'))),

  ok('antrenör kendi öğrencisini okur', () => getDocs(q(C, 'students', ['clubId', 'c1'], ['coachId', 'coach1']))),
  no('antrenör tüm öğrencileri sorgulayamaz', () => getDocs(q(C, 'students', ['clubId', 'c1']))),
  no('antrenör başka öğrenciyi okuyamaz', () => getDoc(doc(C, 'students', 's2'))),
  ok('antrenör kendi maaşını okur', () => getDocs(q(C, 'salaries', ['clubId', 'c1'], ['coachId', 'coach1']))),
  no('antrenör başka maaşı okuyamaz', () => getDoc(doc(C, 'salaries', 'p2'))),
  ok('antrenör yoklama yazar', () => setDoc(doc(C, 'attendance', 'a2'), { clubId: 'c1', marks: {} })),
  ok('antrenör veli kopyasını yazar', () => setDoc(doc(C, 'attendanceMarks', 'm3'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', mark: 'izinli' })),
  ok('antrenör kendi cüzdanını okur', () => getDocs(q(C, 'ledger', ['userId', 'coach1']))),
  no('antrenör başka cüzdanı okuyamaz', () => getDoc(doc(C, 'ledger', 'k2'))),
  no('antrenör kendine kredi yazamaz', () => addDoc(collection(C, 'ledger'), { userId: 'coach1', delta: 9999 })),

  ok('sekreter kulüp öğrencilerini okur', () => getDocs(q(S, 'students', ['clubId', 'c1']))),
  ok('sekreter ön kayıtları okur', () => getDocs(q(S, 'prereg', ['clubId', 'c1']))),
  ok('sekreter ders gruplarını okur', () => getDocs(q(S, 'chats', ['clubId', 'c1']))),
  no('sekreter gider okuyamaz', () => getDocs(q(S, 'expenses', ['clubId', 'c1']))),

  ok('admin kulüp giderini okur', () => getDocs(q(M, 'expenses', ['clubId', 'c1']))),
  ok('admin antrenör profili açar', () => withTag(M, 'coach3', profile('coach', 'c1'))),
  no('admin başka kulübe personel açamaz', () => withTag(M, 'coach4', profile('coach', 'c2'))),
  no('admin kendine süper rol veremez', () => updateDoc(doc(M, 'users', 'admin1'), { role: 'super' })),
  no('başka kulüp admini öğrenci okuyamaz', () => getDocs(q(X, 'students', ['clubId', 'c1']))),
  no('başka kulüp admini gider okuyamaz', () => getDocs(q(X, 'expenses', ['clubId', 'c1']))),

  ok('süper admin kredi yazar', () => addDoc(collection(Z, 'ledger'), { userId: 'coach1', delta: 10 })),
  ok('antrenör krediyle ürün alır', () => batch(C, [['orders', 'o-ok', { userId: 'coach1', productId: 'urun1', productName: 'x', pay: 'kredi', credits: 100, kurus: 0, status: 'Ödendi' }], ['wallets', 'coach1', { balance: increment(-100), op: 'o-ok' }]])),
  no('aynı siparişle iki kez düşülemez', () => batch(C, [['orders', 'o-ok', { userId: 'coach1', productId: 'urun1', productName: 'x', pay: 'kredi', credits: 100, kurus: 0, status: 'Ödendi' }], ['wallets', 'coach1', { balance: increment(-100), op: 'o-ok' }]])),
  no('ürün fiyatından az ödenemez', () => batch(C, [['orders', 'o-az', { userId: 'coach1', productId: 'urun1', productName: 'x', pay: 'kredi', credits: 1, kurus: 0, status: 'Ödendi' }], ['wallets', 'coach1', { balance: increment(-1), op: 'o-az' }]])),
  no('bakiye düşmeden kredili sipariş açılamaz', () => setDoc(doc(C, 'orders', 'o-bedava'), { userId: 'coach1', productId: 'urun1', pay: 'kredi', credits: 100, status: 'Ödendi' })),
  no('sipariş bahanesiyle bakiye artırılamaz', () => batch(C, [['orders', 'o-art', { userId: 'coach1', productId: 'urun1', productName: 'x', pay: 'kredi', credits: 100, kurus: 0, status: 'Ödendi' }], ['wallets', 'coach1', { balance: increment(100), op: 'o-art' }]])),
  no('bakiyeden fazla ürün alınamaz', () => batch(as('fakir'), [['orders', 'o-fakir', { userId: 'fakir', productId: 'urun1', productName: 'x', pay: 'kredi', credits: 100, kurus: 0, status: 'Ödendi' }], ['wallets', 'fakir', { balance: increment(-100), op: 'o-fakir' }]])),
  no('antrenör bakiyesini doğrudan yazamaz', () => updateDoc(doc(C, 'wallets', 'coach1'), { balance: 999999 })),
  no('başkasının cüzdanı okunamaz', () => getDoc(doc(C, 'wallets', 'coach2'))),
  ok('bozdurma tutarı bloke edilir', () => batch(C, [['creditRequests', 'b-ok', { userId: 'coach1', type: 'bozdurma', credits: 100, kurus: 10000, status: 'bekliyor' }], ['wallets', 'coach1', { held: increment(100), op: 'b-ok' }]])),
  no('bozdurma tutarı krediden farklı olamaz (1 kredi = 1 TL)', () => batch(C, [['creditRequests', 'b-oran', { userId: 'coach1', type: 'bozdurma', credits: 100, kurus: 500, status: 'bekliyor' }], ['wallets', 'coach1', { held: increment(100), op: 'b-oran' }]])),
  no('bloke olmadan bozdurma açılamaz', () => setDoc(doc(C, 'creditRequests', 'b-no'), { userId: 'coach1', type: 'bozdurma', credits: 100, kurus: 500, status: 'bekliyor' })),
  no('bakiyeden fazla bozdurulamaz', () => batch(C, [['creditRequests', 'b-cok', { userId: 'coach1', type: 'bozdurma', credits: 99999, kurus: 500, status: 'bekliyor' }], ['wallets', 'coach1', { held: increment(99999), op: 'b-cok' }]])),
  no('antrenör talebini kendi onaylayamaz', () => updateDoc(doc(C, 'creditRequests', 'q1'), { status: 'onaylandi' })),
  no('satın almadan setler okunamaz', () => getDoc(doc(C, 'listingSets', 'ilan1'))),
  no('alıcı satıcıya eksik ödeyemez', () => batch(C, [['purchases', 'coach1_ilan1', { buyerId: 'coach1', listingId: 'ilan1', sellerId: 'coach2' }], ['wallets', 'coach1', { balance: increment(-1), op: 'coach1_ilan1' }], ['wallets', 'coach2', { balance: increment(1), op: 'coach1_ilan1' }]])),
  no('satıcıya fazla kredi yazılamaz', () => batch(C, [['purchases', 'coach1_ilan1', { buyerId: 'coach1', listingId: 'ilan1', sellerId: 'coach2' }], ['wallets', 'coach1', { balance: increment(-50), op: 'coach1_ilan1' }], ['wallets', 'coach2', { balance: increment(5000), op: 'coach1_ilan1' }]])),
  ok('antrenör antrenman satın alır', () => batch(C, [['purchases', 'coach1_ilan1', { buyerId: 'coach1', listingId: 'ilan1', sellerId: 'coach2' }], ['wallets', 'coach1', { balance: increment(-50), op: 'coach1_ilan1' }], ['wallets', 'coach2', { balance: increment(50), op: 'coach1_ilan1' }]])),
  ok('satın alınca setler okunur', () => getDoc(doc(C, 'listingSets', 'ilan1'))),
  no('aynı ilan iki kez satın alınamaz', () => batch(C, [['purchases', 'coach1_ilan1', { buyerId: 'coach1', listingId: 'ilan1', sellerId: 'coach2' }], ['wallets', 'coach1', { balance: increment(-50), op: 'coach1_ilan1' }], ['wallets', 'coach2', { balance: increment(50), op: 'coach1_ilan1' }]])),
  ok('satıcının ilk cüzdanı satışla açılır', () => batch(C, [['purchases', 'coach1_ilan2', { buyerId: 'coach1', listingId: 'ilan2', sellerId: 'yenisatici' }], ['wallets', 'coach1', { balance: increment(-10), op: 'coach1_ilan2' }], ['wallets', 'yenisatici', { balance: increment(10), held: increment(0), op: 'coach1_ilan2' }]])),
  ok('grup üyesi aramaya katılır', () => setDoc(doc(C, 'groupPeers', 'sohbet1_coach1'), { chatId: 'sohbet1', memberIds: ['coach1', 'parentA'], uid: 'coach1', session: 's1', lastSeen: 1 })),
  no('grup dışı kişi aramaya katılamaz', () => setDoc(doc(as('parentB'), 'groupPeers', 'sohbet1_parentB'), { chatId: 'sohbet1', memberIds: ['coach1', 'parentA'], uid: 'parentB', session: 's2', lastSeen: 1 })),
  no('grup dışı kişi aramayı göremez', () => getDoc(doc(as('parentB'), 'groupPeers', 'sohbet1_coach1'))),
  ok('grup üyesi sinyal gönderir', () => setDoc(doc(C, 'groupSignals', 's1_s3'), { chatId: 'sohbet1', memberIds: ['coach1', 'parentA'], from: 'coach1', to: 'parentA', fromSession: 's1', toSession: 's3', offer: '{}' })),
  no('başkası adına sinyal gönderilemez', () => setDoc(doc(as('parentB'), 'groupSignals', 's9'), { chatId: 'sohbet1', memberIds: ['coach1', 'parentB'], from: 'coach1', to: 'parentB', offer: '{}' })),
  no('sinyal alıcısı teklifi değiştiremez', () => updateDoc(doc(A, 'groupSignals', 's1_s3'), { offer: 'x' })),
  ok('sinyal alıcısı yanıt yazar', () => updateDoc(doc(A, 'groupSignals', 's1_s3'), { answer: '{}' })),
  ok('kullanıcı saatini eşitler', () => setDoc(doc(C, 'clockSync', 'coach1'), { at: serverTimestamp() })),
  no('saat kaydı elle yazılamaz', () => setDoc(doc(C, 'clockSync', 'coach1'), { at: new Date(0) })),
  no('başkasının saat kaydı yazılamaz', () => setDoc(doc(C, 'clockSync', 'coach2'), { at: serverTimestamp() })),
  ok('kullanıcı cihazını bildirime kaydeder', () => setDoc(doc(C, 'pushTokens', tokenId), { uid: 'coach1', token: 'cihaz-token', platform: 'web', updatedAt: 1 })),
  no('cihaz kaydı okunamaz', () => getDoc(doc(C, 'pushTokens', tokenId))),
  no('cihaz kayıtları listelenemez', () => getDocs(collection(Z, 'pushTokens'))),
  no('başkası adına cihaz kaydedilemez', () => setDoc(doc(A, 'pushTokens', tokenId), { uid: 'coach1', token: 'cihaz-token', platform: 'web', updatedAt: 1 })),
  no('token ile uyuşmayan kayıt açılamaz', () => setDoc(doc(C, 'pushTokens', 'uydurma'), { uid: 'coach1', token: 'cihaz-token', platform: 'web', updatedAt: 1 })),
  no('başkasının cihaz kaydı silinemez', () => deleteDoc(doc(A, 'pushTokens', tokenId))),
  ok('kullanıcı kendi cihaz kaydını siler', () => deleteDoc(doc(C, 'pushTokens', tokenId))),
  no('bildirim günlüğü yazılamaz', () => setDoc(doc(Z, 'pushLog', 'notices_n1'), { next: 0 })),
  // Saldırı senaryoları
  no('başka kulübün öğrencisi kendi kulübüne çekilemez', () => updateDoc(doc(X, 'students', 's1'), { clubId: 'c2' })),
  no('başka kulübün ödemesi kendi kulübüne çekilemez', () => updateDoc(doc(X, 'enrollments', 'e1'), { clubId: 'c2' })),
  no('başka kulübün dersi ele geçirilemez', () => updateDoc(doc(X, 'lessons', 'l1'), { clubId: 'c2' })),
  no('başka kulübün şubesi ele geçirilemez', () => setDoc(doc(X, 'branches', 'sube1'), { clubId: 'c2', name: 'x' })),
  no('başka kulübün modeli ele geçirilemez', () => setDoc(doc(X, 'models', 'model1'), { clubId: 'c2', name: 'x' })),
  no('başka kulübün gideri ele geçirilemez', () => updateDoc(doc(X, 'expenses', 'g1'), { clubId: 'c2' })),
  no('başka kulübün maaşı ele geçirilemez', () => updateDoc(doc(X, 'salaries', 'p1'), { clubId: 'c2' })),
  no('başka kulübün sonucu ele geçirilemez', () => updateDoc(doc(X, 'results', 'r1'), { clubId: 'c2' })),
  no('başka kulübün yoklaması ele geçirilemez', () => updateDoc(doc(X, 'attendance', 'a1'), { clubId: 'c2' })),
  no('oturumsuz kişi antrenör maaşını göremez', () => getDoc(doc(U, 'lessonPay', 'l1'))),
  no('veli antrenör maaşını göremez', () => getDoc(doc(A, 'lessonPay', 'l1'))),
  no('ders kaydına maaş yazılamaz', () => setDoc(doc(M, 'lessons', 'l9'), { clubId: 'c1', name: 'x', coachIds: [], coachPayKurus: 100 })),
  ok('admin antrenör maaşını görür', () => getDoc(doc(M, 'lessonPay', 'l1'))),
  ok('dersin antrenörü kendi maaşını görür', () => getDocs(query(collection(C, 'lessonPay'), where('coachIds', 'array-contains', 'coach1')))),
  no('dersin dışındaki antrenör maaşı göremez', () => getDoc(doc(as('coach2'), 'lessonPay', 'l1'))),
  no('yabancı kişi ders grubuna kendini ekleyemez', () => updateDoc(doc(as('parentB'), 'chats', 'sohbet1'), { memberIds: ['coach1', 'parentA', 'parentB'] })),
  no('yabancı kişi başka iki kişinin sohbetini açamaz', () => setDoc(doc(as('parentB'), 'chats', 'dm-coach1-parentB'), { name: '', direct: true, memberIds: ['coach1', 'parentB'] })),
  no('sohbette olmayan kişi mesaj gönderemez', () => addDoc(collection(as('parentB'), 'messages'), { chatId: 'sohbet1', memberIds: ['parentB', 'coach1'], senderId: 'parentB', kind: 'text', text: 'x' })),
  ok('sohbet üyesi mesaj gönderir', () => addDoc(collection(A, 'messages'), { chatId: 'sohbet1', memberIds: ['coach1', 'parentA'], senderId: 'parentA', kind: 'text', text: 'x' })),
  no('mesaj alıcıları değiştirilemez', () => addDoc(collection(A, 'messages'), { chatId: 'sohbet1', memberIds: ['parentA'], senderId: 'parentA', kind: 'text', text: 'x' })),
  no('mesajda zararlı bağlantı olamaz', () => addDoc(collection(A, 'messages'), { chatId: 'sohbet1', memberIds: ['coach1', 'parentA'], senderId: 'parentA', kind: 'image', url: 'javascript:alert(1)' })),
  no('sohbetsiz kişi arama başlatamaz', () => addDoc(collection(as('parentB'), 'calls'), { chatId: 'sohbet1', memberIds: ['parentB', 'coach1'], callerId: 'parentB', calleeId: 'coach1', status: 'caliyor', offer: '{}' })),
  no('başkası adına duyuru gönderilemez', () => addDoc(collection(C, 'notices'), { clubId: 'c1', senderId: 'admin1', kind: 'duyuru', title: 'x', body: 'x', recipientIds: ['parentA'], readBy: [] })),
  no('kişi isteğine üçüncü kişi eklenemez', () => setDoc(doc(as('parentB'), 'contacts', 'c-x'), { fromId: 'parentB', toId: 'coach1', memberIds: ['parentB', 'coach1', 'parentA'], status: 'bekliyor' })),
  no('başkasının gönderi yorumu silinemez', () => updateDoc(doc(as('parentB'), 'posts', 'post1'), { comments: [] })),
  no('başkası adına yorum yazılamaz', () => updateDoc(doc(as('parentB'), 'posts', 'post1'), { comments: [{ userId: 'coach1', text: 'y', at: 1 }, { userId: 'coach1', text: 'sahte', at: 2 }] })),
  no('başkası adına beğeni eklenemez', () => updateDoc(doc(as('parentB'), 'posts', 'post1'), { likes: ['coach1', 'parentA'] })),
  no('başkası gönderiyi başka yazara aktaramaz', () => updateDoc(doc(as('coach1'), 'posts', 'post1'), { authorId: 'coach1' })),
  no('kulübe kendini ekleyen kişi antrenman okuyamaz', () => getDocs(q(as('yeni2'), 'workouts', ['clubId', 'c1']))),
  no('veli müsaitlik saatlerini okuyamaz', () => getDocs(q(A, 'availability', ['clubId', 'c1']))),
  no('veli kronometreyi okuyamaz', () => getDocs(q(A, 'timers', ['clubId', 'c1']))),
  no('başka kulübe kronometre yazılamaz', () => setDoc(doc(as('coach1'), 'timers', 'timer-coach1'), { clubId: 'c2', lanes: [] })),
  no('sonuç başka velinin kaydına bağlanamaz', () => setDoc(doc(C, 'results', 'r-yanlis'), { clubId: 'c1', parentId: 'parentB', studentId: 's1' })),
  no('antrenör yarış derecesi giremez', () => setDoc(doc(C, 'results', 'k-y1'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'manuel', kind: 'yaris' })),
  no('antrenör türsüz derece giremez', () => setDoc(doc(C, 'results', 'k-y2'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'manuel' })),
  no('antrenör TYF kaydı oluşturamaz', () => setDoc(doc(C, 'results', 'k-y3'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'tyf', kind: 'antrenman' })),
  ok('antrenör antrenman derecesi girer', () => setDoc(doc(C, 'results', 'k-a1'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'manuel', kind: 'antrenman' })),
  no('antrenör antrenman derecesini yarışa çeviremez', () => updateDoc(doc(C, 'results', 'rt'), { kind: 'yaris' })),
  no('antrenör yarış derecesini değiştiremez', () => updateDoc(doc(C, 'results', 'r1'), { timeMs: 1 })),
  no('antrenör yarış derecesini silemez', () => deleteDoc(doc(C, 'results', 'r1'))),
  no('admin elle yarış derecesi giremez', () => setDoc(doc(M, 'results', 'k-y4'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'manuel', kind: 'yaris' })),
  ok('admin canlı TYF sonucunu yazar', () => setDoc(doc(M, 'results', 'k-y5'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'tyf', kind: 'yaris' })),
  ok('süper admin PDF sonucunu kulübün sporcusuna yazar', () => setDoc(doc(Z, 'results', 'k-y6'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'tyf', kind: 'yaris' })),
  no('süper admin sonucu yanlış kulübe yazamaz', () => setDoc(doc(Z, 'results', 'k-y7'), { clubId: 'c2', parentId: 'parentA', studentId: 's1', source: 'tyf', kind: 'yaris' })),
  no('süper admin sonucu yanlış veliye bağlayamaz', () => setDoc(doc(Z, 'results', 'k-y8'), { clubId: 'c1', parentId: 'parentB', studentId: 's1', source: 'tyf', kind: 'yaris' })),
  no('admin antrenman derecesini TYF diye yazamaz', () => setDoc(doc(M, 'results', 'k-y9'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'tyf', kind: 'antrenman' })),
  no('veli derece giremez', () => setDoc(doc(A, 'results', 'k-v1'), { clubId: 'c1', parentId: 'parentA', studentId: 's1', source: 'manuel', kind: 'antrenman' })),
  no('kimse TYF yarış listesine yazamaz', () => setDoc(doc(M, 'tyfMeets', 'x'), { title: 'x' })),
  ok('TYF yarış listesi okunur', () => getDocs(collection(A, 'tyfMeets'))),
  no('kimse baraj listesine yazamaz', () => setDoc(doc(M, 'standardSets', 'current'), { payload: 'x' })),
  ok('baraj listesi okunur', () => getDoc(doc(A, 'standardSets', 'current'))),
  no('antrenör başkasının öğrencisine yorum yazamaz', () => setDoc(doc(C, 'comments', 'y-yanlis'), { clubId: 'c1', coachId: 'coach1', parentId: 'parentB', studentId: 's2' })),
  no('tüm kullanıcılar listelenemez', () => getDocs(collection(A, 'users'))),
  ok('admin taksit hatırlatmasını kapatabilir', () => updateDoc(doc(M, 'clubs', 'c1'), { reminderOff: true })),
  no('sekreter taksit hatırlatmasını kapatamaz', () => updateDoc(doc(S, 'clubs', 'c1'), { reminderOff: false })),
  no('başka kulüp yöneticisi taksit hatırlatmasını kapatamaz', () => updateDoc(doc(X, 'clubs', 'c1'), { reminderOff: false })),
  no('admin kulüp adresini değiştiremez', () => updateDoc(doc(M, 'clubs', 'c1'), { slug: 'baska' })),
  no('ürün ucuza TL siparişi verilemez', () => addDoc(collection(C, 'orders'), { userId: 'coach1', productId: 'urun1', productName: 'x', pay: 'tl', credits: 0, kurus: 1, status: 'Ödeme bekliyor' })),
  no('dekont zararlı bağlantı olamaz', () => addDoc(collection(C, 'creditRequests'), { userId: 'coach1', type: 'yukleme', credits: 500, kurus: 100, receiptUrl: 'javascript:alert(1)', status: 'bekliyor', packageId: 'paket1' })),
  no('paketten fazla kredi talep edilemez', () => addDoc(collection(C, 'creditRequests'), { userId: 'coach1', type: 'yukleme', credits: 999999, kurus: 100, receiptUrl: 'https://res.cloudinary.com/x/image/upload/a.jpg', status: 'bekliyor', packageId: 'paket1' })),
  no('veli başka etiketle profil açamaz', () => setDoc(doc(as('sahte'), 'users', 'sahte'), { ...profile('parent', 'c1'), tag: '@admin1' })),
  ok('veli çocuğunun dersindeki antrenmanı görür', () => getDocs(query(collection(A, 'workouts'), where('clubId', '==', 'c1'), where('lessonId', 'in', ['l1'])))),
  no('veli başka dersin antrenmanını göremez', () => getDocs(query(collection(A, 'workouts'), where('clubId', '==', 'c1'), where('lessonId', 'in', ['l2'])))),
  no('veli velilerden gizli antrenmanı okuyamaz', () => getDoc(doc(A, 'workouts', 'w3'))),
  ok('veli sorgusu gizli antrenmanı getirmez', async () => { const r = await getDocs(query(collection(A, 'workouts'), where('clubId', '==', 'c1'), where('lessonId', 'in', ['l1']))); if (r.docs.some((d) => d.id === 'w3')) throw new Error('gizli antrenman veliye göründü'); }),
  ok('antrenör velilerden gizli antrenman kaydeder', () => addDoc(collection(C, 'workouts'), { clubId: 'c1', coachId: 'coach1', privateLessonId: 'l1', title: 'g', sets: [] })),
  ok('antrenör kendi antrenmanını velilerle paylaşır', () => setDoc(doc(C, 'workouts', 'w3'), { clubId: 'c1', coachId: 'coach1', lessonId: 'l1', title: 'gizli', sets: [] })),
  no('antrenör başkasının antrenmanını gizleyemez', () => setDoc(doc(C, 'workouts', 'w2'), { clubId: 'c1', coachId: 'coach1', privateLessonId: 'l2', title: 'y', sets: [] })),
  ok('kişi isteği gönderilir', () => setDoc(doc(as('coach2'), 'contacts', 'contact-coach2-parentB'), { fromId: 'coach2', toId: 'parentB', memberIds: ['coach2', 'parentB'], status: 'bekliyor' })),
  no('istek kabul edilmeden özel sohbet açılamaz', () => setDoc(doc(as('coach2'), 'chats', 'dm-coach2-parentB'), { name: '', direct: true, memberIds: ['coach2', 'parentB'] })),
  no('istek sahibi kendi isteğini kabul edemez', () => updateDoc(doc(as('coach2'), 'contacts', 'contact-coach2-parentB'), { status: 'kabul' })),
  ok('alıcı kabul edince sohbet açılır', () => batch(as('parentB'), [['contacts', 'contact-coach2-parentB', { status: 'kabul' }], ['chats', 'dm-coach2-parentB', { name: '', direct: true, memberIds: ['coach2', 'parentB'] }]])),
  ok('özel sohbette mesaj gönderilir', () => addDoc(collection(as('coach2'), 'messages'), { chatId: 'dm-coach2-parentB', memberIds: ['coach2', 'parentB'], senderId: 'coach2', kind: 'text', text: 'merhaba' })),
  ok('arama başlatılır', () => setDoc(doc(as('coach2'), 'calls', 'arama1'), { chatId: 'dm-coach2-parentB', memberIds: ['coach2', 'parentB'], callerId: 'coach2', calleeId: 'parentB', status: 'caliyor', offer: '{}' })),
  no('arayan yanıtı sahteleyemez', () => updateDoc(doc(as('coach2'), 'calls', 'arama1'), { status: 'bagli', answer: '{}' })),
  ok('aranan aramayı açar', () => updateDoc(doc(as('parentB'), 'calls', 'arama1'), { status: 'bagli', answer: '{}' })),
  ok('kullanıcı kendi adına beğenir', () => updateDoc(doc(as('parentB'), 'posts', 'post1'), { likes: ['parentB'] })),
  ok('yorumsuz gönderiye ilk yorum yazılır', () => updateDoc(doc(as('parentB'), 'posts', 'post2'), { comments: [{ userId: 'parentB', text: 'ilk', at: 1 }] })),
  ok('kullanıcı kendi adına yorum yazar', () => updateDoc(doc(as('parentB'), 'posts', 'post1'), { comments: [{ userId: 'coach1', text: 'y', at: 1 }, { userId: 'parentB', text: 'güzel', at: 2 }] })),
  ok('yazar gönderisini gizler', () => updateDoc(doc(A, 'posts', 'post1'), { isPublic: false })),
  ok('antrenör kredi paketi talep eder', () => addDoc(collection(C, 'creditRequests'), { userId: 'coach1', type: 'yukleme', packageId: 'paket1', credits: 500, kurus: 10000, receiptUrl: 'https://res.cloudinary.com/x/image/upload/a.jpg', status: 'bekliyor' })),
  ok('doğru fiyatla TL siparişi verilir', () => addDoc(collection(C, 'orders'), { userId: 'coach1', productId: 'urun1', productName: 'Bone', pay: 'tl', credits: 0, kurus: 10000, status: 'Ödeme bekliyor' })),
  ok('admin antrenöre şube atar', () => updateDoc(doc(M, 'users', 'coach2'), { branchIds: ['sube1'] })),
  no('admin antrenörün rolünü değiştiremez', () => updateDoc(doc(M, 'users', 'coach2'), { role: 'admin' })),
  no('başka kulüp admini şube atayamaz', () => updateDoc(doc(X, 'users', 'coach2'), { branchIds: [] })),
  no('başka kulüp admini personel çıkaramaz', () => deleteDoc(doc(X, 'users', 'sec1'))),
  no('admin veli hesabını silemez', () => deleteDoc(doc(M, 'users', 'parentB'))),
  no('admin kendini silemez', () => deleteDoc(doc(M, 'users', 'admin1'))),
  ok('admin personeli kulüpten çıkarır', () => deleteDoc(doc(M, 'users', 'coach3'))),
  no('çıkarılan personel kulüp verisini okuyamaz', () => getDocs(q(as('coach3'), 'attendance', ['clubId', 'c1']))),
  ok('süper admin tüm öğrencileri okur', () => getDocs(collection(Z, 'students'))),
  ok('süper admin tasarım yazar', () => setDoc(doc(Z, 'appDesign', 'main'), { appName: 'Kurgu' })),
  ok('oturumsuz tasarım okur', () => getDoc(doc(U, 'appDesign', 'main'))),
  no('kulüp admini tasarım yazamaz', () => setDoc(doc(M, 'appDesign', 'main'), { appName: 'x' })),
  ok('süper admin kulüp açar', () => setDoc(doc(Z, 'clubs', 'c3'), { name: 'Yeni', slug: 'yeni' })),
  ok('süper admin kulüp admini açar', () => withTag(Z, 'admin3', profile('admin', 'c3'))),
  no('kulüp admini kulüp açamaz', () => setDoc(doc(M, 'clubs', 'c4'), { name: 'x', slug: 'x' })),
  no('kulüp admini başka admin açamaz', () => withTag(M, 'admin4', profile('admin', 'c1'))),
  // Yorum silme, engelleme ve kişisel tercihler
  no('başkasının yorumu, gönderi sahibi olmadan silinemez', () => updateDoc(doc(C, 'posts', 'post3'), { comments: [{ userId: 'coach1', text: 'a', at: 1 }] })),
  ok('kişi kendi yorumunu siler', () => updateDoc(doc(as('parentB'), 'posts', 'post3'), { comments: [{ userId: 'coach1', text: 'a', at: 1 }] })),
  ok('gönderi sahibi gönderisindeki yorumu siler', () => updateDoc(doc(A, 'posts', 'post3'), { comments: [] })),
  ok('kişi kendi tercihlerini kaydeder', () => setDoc(doc(A, 'socialPrefs', 'parentA'), { blocked: ['parentB'], hiddenPosts: [], hiddenKinds: ['madalya'] })),
  no('kişi kendini engelleyemez', () => setDoc(doc(A, 'socialPrefs', 'parentA'), { blocked: ['parentA'], hiddenPosts: [], hiddenKinds: [] })),
  no('başkasının tercihleri okunamaz', () => getDoc(doc(as('parentB'), 'socialPrefs', 'parentA'))),
  no('başkasının tercihleri yazılamaz', () => setDoc(doc(as('parentB'), 'socialPrefs', 'parentA'), { blocked: [], hiddenPosts: [], hiddenKinds: [] })),
  no('engellenen kişi yorum yapamaz', () => updateDoc(doc(as('parentB'), 'posts', 'post3'), { comments: [{ userId: 'parentB', text: 'selam', at: 3 }] })),
  ok('engellenmeyen kişi yorum yapar', () => updateDoc(doc(C, 'posts', 'post3'), { comments: [{ userId: 'coach1', text: 'tebrikler', at: 4 }] })),
  ok('süper admin uygunsuz gönderiyi siler', () => deleteDoc(doc(Z, 'posts', 'post3'))),
  // Mesaj sabitleme, geri alma ve grup
  ok('sohbet üyesi mesajı başa sabitler', () => updateDoc(doc(A, 'chats', 'sohbet1'), { pinnedId: 'msg1' })),
  no('üye olmayan mesaj sabitleyemez', () => updateDoc(doc(as('parentB'), 'chats', 'sohbet1'), { pinnedId: 'msg1' })),
  no('başka sohbetin mesajı sabitlenemez', () => updateDoc(doc(A, 'chats', 'sohbet1'), { pinnedId: 'msg2' })),
  no('sabitlerken sohbet üyeleri değiştirilemez', () => updateDoc(doc(A, 'chats', 'sohbet1'), { pinnedId: null, memberIds: ['parentA', 'parentB'] })),
  ok('sohbet üyesi sabitlemeyi kaldırır', () => updateDoc(doc(A, 'chats', 'sohbet1'), { pinnedId: null })),
  no('başkasının mesajı geri alınamaz', () => deleteDoc(doc(A, 'messages', 'msg1'))),
  ok('gönderen mesajını geri alır', () => deleteDoc(doc(C, 'messages', 'msg1'))),
  ok('antrenör kulübünde grup açar', () => setDoc(doc(C, 'chats', 'grup-antrenor'), { clubId: 'c1', name: 'Performans', direct: false, memberIds: ['coach1', 'parentA'], createdBy: 'coach1', createdAt: 1 })),
  no('antrenör başkası adına grup açamaz', () => setDoc(doc(C, 'chats', 'grup-sahte'), { clubId: 'c1', name: 'X', direct: false, memberIds: ['coach1'], createdBy: 'coach2', createdAt: 1 })),
  no('antrenör başka kulüpte grup açamaz', () => setDoc(doc(C, 'chats', 'grup-c2'), { clubId: 'c2', name: 'X', direct: false, memberIds: ['coach1'], createdBy: 'coach1', createdAt: 1 })),
  no('veli grup açamaz', () => setDoc(doc(A, 'chats', 'grup-veli'), { clubId: 'c1', name: 'X', direct: false, memberIds: ['parentA'], createdBy: 'parentA', createdAt: 1 })),
  // Personel düzenleme ve geçici şifre
  ok('yönetici personelin adını düzenler', () => updateDoc(doc(M, 'users', 'coach2'), { name: 'Yeni Ad' })),
  ok('yönetici antrenörü sekreter yapar', () => updateDoc(doc(M, 'users', 'coach2'), { role: 'secretary' })),
  no('yönetici personeli yönetici yapamaz', () => updateDoc(doc(M, 'users', 'coach2'), { role: 'admin' })),
  no('yönetici velinin adını değiştiremez', () => updateDoc(doc(M, 'users', 'parentB'), { name: 'X' })),
  no('başka kulüp yöneticisi personel düzenleyemez', () => updateDoc(doc(X, 'users', 'coach2'), { name: 'X' })),
  ok('yönetici sekreteri yeniden antrenör yapar', () => updateDoc(doc(M, 'users', 'coach2'), { role: 'coach', name: 'coach' })),
  no('kullanıcı kendi rolünü değiştiremez', () => updateDoc(doc(C, 'users', 'coach1'), { role: 'admin' })),
  ok('kullanıcı geçici şifre uyarısını kapatır', () => updateDoc(doc(C, 'users', 'coach1'), { tempPassword: false })),
  // Akıllı saat verisi: veli onayıyla kendi çocuğuna yazar; antrenör kendi öğrencisini, yönetici kulübünü okur.
  ...(() => {
    const watch = (over = {}) => ({ clubId: 'c1', studentId: 's1', parentId: 'parentA', coachId: 'coach1', lessonId: 'l1', date: '2026-12-08', metrics: { avgHr: 142, laps: [{ distanceM: 50, durationSec: 55 }] }, source: 'metin', edited: false, ...over });
    const B = as('parentB'); const C2 = as('coach2');
    return [
      ok('onaylı veli çocuğunun saat verisini kaydeder', () => setDoc(doc(A, 'watchSessions', 's1_2026-12-08'), watch({ workoutId: 'w1' }))),
      no('veli başka çocuğa saat verisi yazamaz', () => setDoc(doc(A, 'watchSessions', 's2_2026-12-08'), watch({ studentId: 's2', coachId: 'coach2' }))),
      no('veli saat verisinde antrenörü değiştiremez', () => setDoc(doc(A, 'watchSessions', 's1_2026-12-07'), watch({ date: '2026-12-07', coachId: 'coach2' }))),
      no('saat verisi kimliği gün ile uyuşmalı', () => setDoc(doc(A, 'watchSessions', 's1_2026-12-09'), watch())),
      no('saat verisine fazladan alan yazılamaz', () => setDoc(doc(A, 'watchSessions', 's1_2026-12-06'), watch({ date: '2026-12-06', pdfUrl: 'https://x' }))),
      no('saat verisi kaynağı yalnız metin veya resim', () => setDoc(doc(A, 'watchSessions', 's1_2026-12-05'), watch({ date: '2026-12-05', source: 'x' }))),
      no('antrenör saat verisi yazamaz', () => setDoc(doc(C, 'watchSessions', 's1_2026-12-04'), watch({ date: '2026-12-04' }))),
      ok('antrenör kendi öğrencisinin saat verisini okur', () => getDoc(doc(C2, 'watchSessions', 's2_2026-12-01'))),
      ok('antrenör kendi öğrencilerinin saat verisini sorgular', () => getDocs(q(C2, 'watchSessions', ['clubId', 'c1'], ['coachId', 'coach2']))),
      no('başka antrenör saat verisini okuyamaz', () => getDoc(doc(C, 'watchSessions', 's2_2026-12-01'))),
      ok('yönetici kulübün saat verisini okur', () => getDocs(q(M, 'watchSessions', ['clubId', 'c1']))),
      no('başka kulüp yöneticisi saat verisini okuyamaz', () => getDoc(doc(X, 'watchSessions', 's2_2026-12-01'))),
      no('veli başka çocuğun saat verisini okuyamaz', () => getDoc(doc(A, 'watchSessions', 's2_2026-12-01'))),
      ok('veli kendi saat verilerini sorgular', () => getDocs(q(B, 'watchSessions', ['clubId', 'c1'], ['parentId', 'parentB']))),
      no('antrenör saat verisini silemez', () => deleteDoc(doc(C2, 'watchSessions', 's2_2026-12-01'))),
      ok('veli kendi saat verisini siler', () => deleteDoc(doc(B, 'watchSessions', 's2_2026-12-01'))),
      no('veli başkasının sağlık onayını okuyamaz', () => getDoc(doc(A, 'healthConsents', 'parentB'))),
      no('sağlık onayına fazladan alan yazılamaz', () => setDoc(doc(A, 'healthConsents', 'parentA'), { at: '2026-12-08', version: 1, x: 1 })),
      ok('veli sağlık onayını geri çeker', () => deleteDoc(doc(B, 'healthConsents', 'parentB'))),
      no('onayı olmayan veli saat verisi yazamaz', () => setDoc(doc(B, 'watchSessions', 's2_2026-12-08'), watch({ studentId: 's2', parentId: 'parentB', coachId: 'coach2' }))),
      ok('kullanıcı kendi menü görülme kaydını yazar', () => setDoc(doc(B, 'menuSeen', 'parentB'), { mesajlar: 1, sporcularim: 2 }, { merge: true })),
      ok('kullanıcı kendi menü görülme kaydını okur', () => getDoc(doc(B, 'menuSeen', 'parentB'))),
      no('başkasının menü görülme kaydı okunamaz', () => getDoc(doc(A, 'menuSeen', 'parentB'))),
      no('başkasının menü görülme kaydı yazılamaz', () => setDoc(doc(A, 'menuSeen', 'parentB'), { mesajlar: 1 })),
      no('menü görülme kaydına bilinmeyen alan yazılamaz', () => setDoc(doc(B, 'menuSeen', 'parentB'), { x: 1 })),
      no('menü görülme değeri sayı olmalı', () => setDoc(doc(B, 'menuSeen', 'parentB'), { mesajlar: 'dün' })),
      ok('veli sağlık onayı verir', () => setDoc(doc(B, 'healthConsents', 'parentB'), { at: '2026-12-08', version: 1 })),
    ];
  })(),
  ...crossClub,
];

let failed = 0;
for (const c of checks) {
  try {
    await (c.allow ? assertSucceeds(c.run()) : assertFails(c.run()));
    console.log(`GEÇTİ  ${c.label}`);
  } catch (error) {
    failed += 1;
    console.log(`KALDI  ${c.label}: ${error.message}`);
  }
}
console.log(`\n${checks.length - failed}/${checks.length} kural testi geçti.`);
await env.cleanup();
process.exit(failed ? 1 : 0);
