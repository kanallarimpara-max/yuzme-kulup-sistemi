# Kulvar360 mimari rehberi (yapay zekâ ve geliştirici için)

Bu dosya projeyi baştan taramadan anlamak için yazıldı. Önce burayı oku, sonra yalnız değiştireceğin dosyayı aç.
Son güncelleme: 2026-12-21. Kodla çelişen bir satır görürsen kod doğrudur; bu dosyayı da düzelt.

## 1. Ürün tek paragrafta

Kulvar360, Türkiye'deki yüzme kulüpleri için yönetim uygulamasıdır. Kulüp yöneticisi ders saatlerini, aidatı ve gelir-gideri yönetir. Sekreter ön kayıt ve tahsilat yapar. Antrenör yoklama, derece, antrenman ve kronometre kullanır. Veli yalnız kendi çocuğunu görür. Süper admin sistem sahibidir: kulüp açar, kredi ve market yönetir, kulüp işi görmez. TYF (Türkiye Yüzme Federasyonu) sonuçları, barajları, takvimi ve Türkiye sıralaması otomatik çekilir. Ayrıca kulüpsüz "bireysel sporcu" ve "bireysel antrenör" paketleri vardır.

- Canlı web: https://yuzme-kulup-sistemi.web.app (Firebase projesi `yuzme-kulup-sistemi`)
- Depo: GitHub `kanallarimpara-max/yuzme-kulup-sistemi`, dal `main`
- Arayüz dili Türkçe. Kod içi yorumlar da Türkçe.

## 2. Değişmez kurallar (bozma)

1. **Yalnız ücretsiz servis.** Firebase Spark (Auth + Firestore + Hosting). Firebase Storage, Cloud Functions, Blaze YOK. Dosya: Cloudinary. Sunucu işi: Cloudflare Worker. Zamanlı iş: GitHub Actions.
2. **Tek kod tabanı.** React + TypeScript + Vite. Android = Capacitor, Windows = Electron. Her değişiklik üç platforma gider (web yayını + APK + EXE).
3. **Para kuruş tamsayı** (`...Kurus` alanları). Süre milisaniye (`...Ms`). 1 kredi = 1 TL = 100 kuruş (`src/lib/credits.ts`).
4. **Kredi hareketi defterdir.** Her bakiye değişimi `ledger` kaydı + `wallets` belgesi aynı `batch` içinde yazılır. Kurallar bunu doğrular.
5. **Sır repoya yazılmaz.** `.env` repoda yok; anahtarlar Worker secret veya GitHub secret'tır. Kişisel veri ve çocuk adı belgeye/commit'e yazılmaz.
6. **Veli yalnız kendi çocuğunu görür.** Antrenör yalnız kendi öğrencisini (yönetici tüm kulübü). Asıl koruma `firestore.rules` içindedir; arayüz kısıtı yetmez.
7. `eski-main` dalı ve `eski-depo` uzak deposu eski çalışmadır: dokunma, gönderme.
8. Windows'ta Türkçe dosyayı PowerShell `Get-Content/Set-Content` ile yazma (kodlama bozulur). Edit aracı veya Git Bash kullan.

## 3. Klasör haritası

| Yer | Ne var |
| --- | --- |
| `src/main.tsx` | Giriş. HashRouter, tema, oturum sağlayıcısı, service worker (yalnız web) |
| `src/App.tsx` | **Menü (`NAV`) + tüm sayfa yolları + `Shell` (yan menü, kilitler, reklam yeri)** |
| `src/pages/` | Ortak ekranlar (Chat, Social, Market, Performance, Season*, Settings...) |
| `src/pages/admin/` | Kulüp yöneticisi: ClubSetup, Lessons, Finance, Staff, Capacity, SetupGuide |
| `src/pages/secretary/` | Registrations (kayıt), StudentsPayments, PreRegDesign |
| `src/pages/coach/` | Attendance, MyStudents, ResultsEntry, RaceDay, SkillCards, WorkoutBuilder, WorkoutStore, Wallet, SessionAnalysis |
| `src/pages/parent/` | ParentToday (veli paneli: sıradaki dersler, cevap bekleyenler: yarış katılımı, dönem yenileme, taksit; son antrenman, son duyurular), ParentHome (Sporcularım: ders, yoklama, aidat ve makbuz, rapor, beceri, antrenmanlar), MonthlyReport, SkillSummary, WorkoutValues (Antrenman değerleri: saat PDF yükleme, WatchUpload) |
| `src/pages/super/` | OwnerDashboard, Platform, CreditAdmin, ResultUpload |
| `src/lib/` | İş mantığı, veri katmanı, yardımcılar (aşağıda) |
| `src/data/*.json` | Uygulamayla gelen yedek veri: barajlar, TYF takvimi, sezon makaleleri |
| `src/styles.css` | Tek CSS dosyası, tüm tasarım dili |
| `worker/` | Cloudflare Worker (AI, TYF, bildirim, dosya yükleme, zamanlı işler) + testleri |
| `scripts/` | Yardımcı betikler: devam/yedek, TYF çekiciler, emülatör verisi, kural testi, demo kulüp |
| `scripts/tanitim/`, `kulvar360-reels/`, `tanitim-videolari/` | Instagram/tanıtım içerik üretimi. **Uygulamayla ilgisi yok**, uygulama işinde açma |
| `electron/main.cjs` | Windows kabuğu (dış bağlantıyı tarayıcıda açar, başka sayfaya gitmez) |
| `electron/fullscreen.cjs` | Windows tam ekran: F12 aç/kapat, `#/kronometre/ekran` açılınca kendiliğinden tam ekran (görev çubuğu gizlenir), ekrandan çıkınca geri döner |
| `capacitor.config.ts`, `android-res/` | Android ayarı ve simgeler. `android/` klasörü CI'da üretilir, repoda yok |
| `.github/workflows/` | APK, EXE ve TYF zamanlı işleri |
| `firestore.rules` | **Tüm yetki modeli** (676 satır) |
| `docs/` | DURUM (güncel durum), SARTNAME (gereksinim), HARITA (modül → dosya), bu dosya |

Derleme çıktıları (`dist`, `release`, `build`, `output`, `indirilenler`) kaynak değildir.

## 4. Çalışma zamanı mimarisi

```
Tarayıcı / Android (Capacitor) / Windows (Electron)
        │  aynı React uygulaması (dist/)
        ├── Firebase Auth (e-posta + şifre)
        ├── Firestore (doğrudan istemciden; yetki = firestore.rules)
        ├── Cloudflare Worker (VITE_WORKER_URL) ── Workers AI, Firestore REST (servis hesabı), FCM
        └── Cloudinary (görsel/ses dosyaları, Worker üzerinden yükleme)
GitHub Actions ── TYF sitesini okur ── Worker'a yayınlar ── Firestore
```

- Sunucu yok; uygulama Firestore'a doğrudan yazar. Bu yüzden **her yeni koleksiyon veya alan için `firestore.rules` güncellenmeli ve `scripts/kural-testi.mjs` içine senaryo eklenmeli.**
- Worker yalnız Firebase oturum jetonuyla çalışır (GitHub işlerinden gelen uçlar GitHub OIDC jetonu kullanır).

## 5. Veri katmanı (`src/lib/store.ts`)

Ekranlar Firestore SDK'sını doğrudan kullanmaz. Tek API:

```ts
db.watch(name, scope, listener)   // canlı dinleme
db.add / put / update / remove / get
db.batch([{ name, id, data }])     // atomik, merge ile; inc(n) sunucuda artırır
useCollection<T>(name, scope)      // React kancası
useMerged(name, scopeA, scopeB)    // kuralların ayrı sorgu istediği iki listeyi birleştirir
```

- `Scope`: `{ clubId, id, eq: [alan, değer], within: [alan, dizi≤30], contains: [diziAlan, değer], skip }`.
- **Kulüp filtresi zorunlu:** Firestore kuralın izin vermeyeceği belgeyi içerebilecek sorguyu tümden reddeder. Sorguyu kuraldaki koşulla aynı şekilde yaz (ör. veli için `eq: ['parentId', uid]`). Bkz. `src/lib/access.ts`.
- `VITE_FIREBASE_PROJECT_ID` yoksa `LocalStore` (tarayıcı belleği + `src/lib/seed.ts` kurgusal veri) çalışır. Demo kipi budur.
- `notices`, `messages`, `calls` eklenince Worker'a kapalı uygulama bildirimi isteği gider (`PUSH_COLLECTIONS`). Kuyrukta kalan kayıt için bildirim gönderilmez.
- **İnternetsiz çalışma (2026-12-10):** Firestore kalıcı önbellekle açılır (`persistentLocalCache` + `persistentMultipleTabManager`, IndexedDB). Açılamazsa bellek önbelleğine düşer. Daha önce görülen veri internetsiz okunur. Yazmalar cihazda kuyruğa girer ve bağlantı gelince Firestore tarafından gönderilir.
  - `add`, `put`, `update`, `remove`, `batch` sunucu onayını en fazla ~1,2 sn bekler (`settleLocal`, `src/lib/offline.ts`). Onay gelmezse yazma "kuyrukta" sayılır ve çağıran devam eder. Bu sürede gelen hata çağırana fırlatılır. Sonradan gelen hata `pendingWrites` izleyicisine yazılır.
  - `add` belge kimliğini istemcide üretir. `PUSH_COLLECTIONS` bildirimi kayıt sunucuya ulaşınca gider (kuyruktaki kayıt için bağlantı gelince).
  - İnternetsizken onay beklenmez, yazma hemen kuyruğa alınır. Bekleyen sayısı yalnız gerçekten kuyrukta kalan yazmaları sayar.
  - **`{ strict: true }`** (`add`, `put`, `batch`): sunucu onayı beklenir, internetsizken işlem hiç başlamaz ve "Bu işlem için internet bağlantısı gerekli." hatası verilir. Kredi ve para işlemleri (`src/lib/credits.ts`), hesap açılışındaki profil ve etiket yazımı (`saveProfile`) ve bildirim jetonu bunu kullanır. Yeni para veya hesap akışı eklerken strict kullan.
  - Bekleyen yazmalar izleyicisi bellektedir. Sayfa yenilenince IndexedDB'deki kuyruktaki yazmalar yine gönderilir, ama sayaçta görünmez ve sonradan reddedilirlerse bildirilmez.
  - `useOffline` (`src/lib/useOffline.ts`) internet durumunu ve bekleyen sayıyı verir. `OfflineBar` (`src/App.tsx`) içerik alanının üstünde gösterilir. Tam ekran kronometrede gösterilmez.
  - Kronometre internetsiz yalnız tek cihazda çalışır. Kontrol ve ekran aynı cihazda olmalı. `syncClock` internetsizken eşitleme yapmaz, cihaz saati kullanılır.
  - Kulvar listesi tek kayıttadır (`timers/timer-{uid}`) ve bütünüyle yazılır. `useTimerDoc` ilk okuma gelmeden yazmayı reddeder (`laneWrite`), kontrol düğmeleri o ana kadar kapalıdır; yoksa boş liste kulvarları siler.
  - Tasarım: `docs/superpowers/specs/2026-12-10-cevrimdisi-antrenor-design.md`.

## 6. Oturum ve roller

- `src/lib/session.tsx`: `useSession()` → `{ user, club, ready, signIn, signOut, ... }`. Profil `users/{uid}`, benzersiz etiket `tags/{etiket}`.
- `src/lib/types.ts`: `Role = 'super' | 'admin' | 'secretary' | 'coach' | 'parent'`, `ROLE_LABEL`, bütün belge tipleri.
- Bireysel paketler: `user.accountPlan = 'athlete' | 'trainer'`, çalışma alanı `solo-<uid>`. Kilitli sayfalar `src/lib/individual.ts` (`packageLocked`).
- Gelişim sürecindeki sayfalar: `src/lib/devLock.ts` (`LOCKED` listesi). Süper admin hariç tüm rollerde menüde görünür, açılınca beyaz "gelişim sürecindedir" ekranı çıkar. Şu an: `/sezon-plani`, `/market`, `/beslenme`, `/barajlar` (barajlar 2026-12-21'de kullanıcı isteğiyle geçici kilitlendi). Tek anahtar `STANDARDS_HIDDEN` (`devLock.ts`): sayfayı kilitler, `visibleStandards` ile Performans, Ders analizi ve AI antrenman önerisi baraj verisi görmez; süper admin görür. Açılış ve bireysel paket metinleri baraj vaat etmez. Kilidi kaldırmak = listeden silmek + testi güncellemek.

### Rol → menü (kaynak: `NAV`, `src/App.tsx`)

| Rol | Menü |
| --- | --- |
| super | Panel, Mesajlar, Sosyal, Türkiye sıralamaları, Platform, Sonuç yükle, Kredi yönetimi, Market, Ayarlar |
| admin | Panel, Ders saatleri, Gelir gider, Borçlar, Dönem doluluğu, Personel, Kulüp ayarları, Öğrenciler, Yarış günü, Yarış takvimi, Sezon planı🔒, Canlı sonuçlar, Performans, Barajlar, Mesajlar, Sosyal, Duyurular, Türkiye sıralamaları, Market🔒, Ayarlar |
| secretary | Panel, Dönem doluluğu, Kayıt, Öğrenciler, Ön kayıt, Canlı sonuçlar, Mesajlar, Sosyal, Duyurular, Market🔒, Ayarlar |
| coach | Panel, Yoklama, Öğrencilerim, Antrenman derecesi, Yarış günü, Beceri karnesi, Yarış takvimi, Beslenme🔒, Sezon planı🔒, Canlı sonuçlar, Performans, Ders analizi, Barajlar, Antrenman, Dersler ve müsaitlik, Kronometre, Mesajlar, Sosyal, Duyurular, Türkiye sıralamaları, Kredilerim, Antrenman pazarı, Market🔒, Ayarlar |
| parent | Panel, Sporcularım, Yarış takvimi, Beslenme🔒, Sezon planı🔒, Canlı sonuçlar, Performans, Barajlar, Mesajlar, Sosyal, Duyurular, Türkiye sıralamaları, Market🔒, Ayarlar |

🔒 = `devLock` ile kilitli.

**Ders görevleri** (`src/lib/lessonRoles.ts`, testli). `lessons.staff = { uid: 'bas' | 'yardimci' | 'stajyer' }`; `coachIds` bütün görevlileri tutar. `staff` yoksa `coachIds` herkes baş antrenördür (eski dersler). Baş antrenör görevi yalnız `users.headCoach` terfisi olan antrenöre verilir (Personel ekranı; alan yoksa terfili sayılır, yeni antrenör `false` başlar). Öğrenci `staffIds` (dersin `coachIds` kopyası) ile yardımcı/stajyere okunur.
- **Baş antrenör:** her şey. **Yardımcı:** okur, yoklama alır, hazır antrenmanla kronometre/kulvar kullanır. **Stajyer:** okur ve yoklama alır.
- Yardımcı ve stajyer: yorum, derece, beceri karnesi, yeni antrenman, ders analizi başlatma yok; kaydedilmiş analizi (`sessionAnalyses/{lessonId}`) okur.
- Ekranda: `useCoachData` → `roleOf(lessonId)`, `headFor(student)`, `powers` ({ head, lane }); menüde `HEAD_ONLY` ve kronometre gizlenir (`src/App.tsx`). Kurallarda: `lessonRole`, `staffRole`, `athleteHead`, `workoutHead`. Worker `/ai/session` baş antrenör denetler.

**Menü grupları** (`src/lib/navGroups.ts`, testi `navGroups.test.ts`). Yukarıdaki liste rol filtresidir. Ekranda maddeler aşağı açılır gruplar hâlinde gösterilir:

- **Gruplar:** Dersler ve sporcular, Antrenman, Yarış, Kulüp, Platform, İletişim, Hesap.
- **Grupsuz maddeler:** Panel gibi gruba yazılmamış maddeler en üstte düz bağlantı olur.
- **Tek maddelik grup:** Rolde tek maddesi kalan grup açılır liste olmaz, düz bağlantı olur.
- **Hangi grup açık:** Aynı anda tek grup açıktır. Açık sayfanın grubu kendiliğinden açılır.
- **Telefon:** Alt çubukta Panel, Mesajlar ve Menü düğmesi bulunur (`QUICK`, `src/App.tsx`).
- **Yeni sayfa eklerken:** `NAV` listesine maddeyi ekle. Uygun grubun `paths` dizisine de yolunu yaz.
- **Yeni içerik noktası:** `src/lib/menuBadges.ts` (saf mantık, testli) ve `src/lib/useMenuBadges.ts`. Sayfanın son açılma zamanı `menuSeen/{uid}` belgesinde (yalnız sahibi, bilinen anahtarlar). Yalnız bu zamandan sonraki kayıtlar dinlenir (`Scope.after`, dizinler `firestore.indexes.json`). Nokta: Mesajlar, Duyurular, Sosyal (bana açık yeni gönderi, gönderime yorum), Sporcularım (veliye yeni antrenman), Kayıt (işlenmemiş ön kayıt), Antrenman (antrenöre saat verisi), Performans (veliye yeni derece). Sayfa açılınca söner. Bekleyen iş ise iş bitene kadar yanar: Kayıt noktası `status: 'yeni'` ön kayıt kaldıkça, Mesajlar noktası bana gelen `contacts` isteği `bekliyor` kaldıkça. Kapalı grup başlığı ve telefondaki Menü düğmesi de içindeki noktayı gösterir. Yeni kaynak eklerken `SEEN_KEY`, kural anahtar listesi ve kural testi birlikte güncellenir.

Oturumsuz yollar: `/` (Landing), `/giris`, `/bireysel-paketler`, `/on-kayit/:slug` (kulübe özel ön kayıt). `/kronometre/ekran` tam ekran sayaçtır (coach/admin).

## 7. Yeni sayfa veya özellik ekleme tarifi

1. Ekranı `src/pages/<rol>/Ad.tsx` olarak yaz (default export). Veriyi `useCollection` ile oku, `db.*` ile yaz.
2. `src/App.tsx`: import et, `<Route path="/yol" element={<Ad />} />` ekle, `NAV` dizisine `{ to, label, icon (lucide-react), roles }` ekle. **NAV'da olmayan yol açılmaz** (`Shell` Panel'e yönlendirir). Yolu `src/lib/navGroups.ts` içinde uygun grubun `paths` dizisine de yaz; yazılmazsa menünün üstünde düz bağlantı olarak görünür.
3. Yeni koleksiyon/alan → `firestore.rules` içine `match /koleksiyon/{id}` + doğrulama; `scripts/kural-testi.mjs` içine izin ve ret senaryosu.
4. Saf iş kuralını `src/lib/*.ts` içine yaz ve yanına `*.test.ts` (Vitest) ekle. Önce test, sonra kod.
5. `docs/HARITA.md` tablosuna tek satır ekle.
6. Doğrula (bölüm 11), yayınla (bölüm 12), yedekle (`node scripts/yedekle.mjs "..." "..."`).

## 8. Firestore koleksiyonları (gruplu)

Tipler `src/lib/types.ts`, `src/lib/credits.ts` ve ilgili `src/lib/*` dosyalarında; yetki `firestore.rules`.

| Grup | Koleksiyonlar |
| --- | --- |
| Kimlik | `users` (profil, rol, clubId), `tags` (benzersiz etiket), `parentAccess`, `pushTokens`, `socialPrefs`, `clockSync` |
| Kulüp yapısı | `clubs`, `branches` (şube), `models` (eğitim modeli), `lessons` (ders saati, `staff` görev haritası, `slots` seans listesi: gün+saat, aynı gün birden çok seans olabilir; `weekdays/startTime/endTime` seanslardan türetilir, `slots` yoksa eski düzen; bkz. `src/lib/lessonSlots.ts`. Yoklama aynı gün iki seansta `startTime` alanı ve saatli belge kimliği taşır), `lessonPay` (antrenör maaşı; yeni kayıt kişi başı `{lessonId}_{uid}`, eski `{lessonId}` okunur), `sessionAnalyses` (baş antrenörün kaydettiği adsız AI ders analizi), `availability`, `discounts`, `settings` |
| Öğrenci ve kayıt | `students`, `prereg` (ön kayıt), `enrollments` (taksitler + `history` yalnız eklenir), `renewals` (gelecek dönem devam yanıtı) |
| Ders içi | `attendance` (sınıf yoklaması), `attendanceMarks` (velinin okuduğu öğrenci kopyası), `results` (derece: `kind` antrenman/yarış, `source` manuel/tyf), `comments`, `skillCards`, `workouts` (veliden gizli antrenmanda ders `lessonId` yerine `privateLessonId` alanında; veli sorgusu ve kural `lessonId` ile çalıştığı için gizli kayıt veliye ulaşmaz), `timers` (kronometre) |
| Para | `expenses` (borç ödemesi `debtId` ile), `salaries` (maaş ödemesi, `lessonId` ile), `debts` (elle borç; Borçlar sayfası), `wallets` (bakiye), `ledger` (kredi defteri), `creditRequests` (yükleme/bozdurma), `packages`, `products`, `orders`, `listings` + `listingSets` + `purchases` + `sales` (antrenman pazarı; setler ayrı belgede, satın alınca açılır) |
| İletişim | `chats`, `messages`, `contacts` (iki taraflı istek), `calls`, `groupPeers`, `groupSignals` (WebRTC sinyali), `notices` (duyuru), `posts` (sosyal) |
| Yarış ve TYF | `tyfMeets`, `tyfCalendar`, `clubRaces`, `raceDays`, `raceEntries`, `standardSets` (barajlar), `rankCatalog`, `rankPages`, `rankStatus`, `studentRanks` |
| Sezon/beslenme | `seasonPlans/{lesson}`, `seasonTargets`, `seasonLoads`, `seasonFamily`, `seasonLibrary`, `athleteNutrition`, `aiPrograms`; iç içe `diary/{day}`, `makeups/{day}`, `months/{month}`, `goals/{event}` |
| Akıllı saat | `watchSessions/{öğrenci_gün}` (velinin onayladığı saat değerleri: nabız, oksijen, kalori, tur; PDF saklanmaz; veli yazar, antrenör kendi öğrencisini, yönetici kulübü okur), `healthConsents/{veliUid}` (sağlık verisi paylaşım onayı; geri çekilince istemci önce kayıtları siler) |
| Bireysel paket | `soloNotes`, `soloOffers`, `soloOrders`, `soloPreferences`, `soloRaceDays` |
| Platform | `appDesign` (uygulama adı/logo/renk), `ads` (reklam alanları) |

Kurallardaki yardımcılar: `isSuper()`, `inClub(clubId)`, `hasRole(clubId, roles)`, `isStaff(clubId)`, `isMember()`, `onlyChanges(fields)`, `safeFileUrl(url)` (yalnız `res.cloudinary.com`). İndeks dosyası boş; bileşik sorgu ekleme, tek alan eşitliği kullan.

## 9. Cloudflare Worker (`worker/`)

`worker/index.js` yönlendirici. `wrangler.toml`: Workers AI bağlaması, cron `* * * * *` (TYF canlı yarış), `0 * * * *` (saat başı taksit hatırlatma; her kulüp `clubs.reminderHour` saatinde ve `reminderDaysBefore` gün kala işlenir, varsayılan 09:00 ve 3 gün; `reminderClubs` / `src/lib/reminders.ts`), `0 6 1 * *` (aylık rapor bildirimi).

| Uç | Dosya | İş |
| --- | --- | --- |
| `POST /ai/analyze`, `/ai/session` | `index.js` | Performans ve ders analizi (günlük AI kotası). `/ai/session` program görevinde günlük ve haftalık öneri yapılı plan da döner (`normalizePlan`, `planText`); aylık yalnız metin |
| `POST /watch/read` | `watch.js` | Saat PDF okuma: yalnız kulüp velisi, AI kotası, yalnız adı silinmiş metin (`mistral-small-3.1`); resim kabul edilmez. Resimli PDF'te yazı tarayıcıda Tesseract.js ile tanınır (dosyalar `public/tesseract`, `scripts/tesseract-kopyala.mjs` derlemede kopyalar). `normalizeWatch` aralık dışı değeri atar |
| `GET /tyf/meet`, `/tyf/meet-detail`, `/tyf/pdf` | `index.js`, `tyfMeets.js` | Yalnız TYF adreslerini okuyan vekil |
| `POST /push/notify` | `push.js` | FCM bildirimi; metinde içerik/ad yok |
| `POST /files/upload` | `files.js` | Cloudinary yükleme (preset adı Worker secret) |
| `POST /ranks/refresh` | `rankRefresh.js` | Sıralama kontrol isteği |
| `POST /season/*` | `season*.js` | Sezon eşitleme, onaylı menü (hazırla/onayla/bugün), makale vektörleri |
| `POST /standards/publish`, `/calendar/publish`, `/results/*` | `standards.js`, `calendar.js`, `results.js` | GitHub işlerinin yayın uçları (OIDC) |

İstemci tarafı çağrılar: `src/lib/worker.ts`. Test: `npm run test:worker` (ağ taklitli, Cloudflare gerekmez).

## 10. GitHub Actions

| İş | Zaman | Ne yapar |
| --- | --- | --- |
| `android.yml` | elle veya `v*` etiketi | test + build + `cap add android` + debug APK (artefakt `yuzme-kulup-android`) |
| `windows.yml` | elle veya `v*` etiketi | test + `npm run windows` → taşınabilir EXE (artefakt `yuzme-kulup-windows`) |
| `barajlar.yml` | günde 4 | TYF barajları, takvim, sezon eşitleme → Worker |
| `sonuclar.yml` | 2 saatte bir / yarım saatte bir | TYF toplu sonuç PDF'leri ve Türkiye ilk 100 sıralaması |
| `sezon-yayinlari.yml` | günlük | bilimsel yayın dizini ve vektörler |

APK debug imzalıdır; imza her derlemede farklı olabilir, eski sürüm silinip kurulur.

## 11. Komutlar ve doğrulama

```bash
node scripts/devam.mjs        # durum + sıradaki görev + son commitler
npm run dev                   # 5173, .env'deki gerçek Firebase'e bağlanır
npm run build                 # tsc --noEmit + vite build (dist/)
npx vitest run                # birim testleri (src/**/*.test.ts)
npm run test:worker           # Worker testleri
npm run test:rules            # Firestore kuralları, emülatörde (Java 21 gerekir)
npm run e2e                   # emülatör + kurgusal veri, 5175 portu
```

- Ekranda denemek için `.claude/launch.json` içindeki `e2e` yapılandırması kullanılır. Hesaplar `src/lib/seed.ts` (`admin@demo.test`, `sekreter@demo.test`, `antrenor@demo.test`, `veli@demo.test`, `super@demo.test`); emülatör şifresi `scripts/emulator-veri.mjs` içindedir. Gerçek hesap şifresi hiçbir yere yazılmaz.
- Bitti demeden önce: build 0 hata, tüm Vitest testleri yeşil, kural veya Worker değiştiyse ilgili test yeşil.

## 12. Yayın

| Hedef | Komut | Not |
| --- | --- | --- |
| Web | `npm run build` sonra `npx firebase deploy --only hosting` | Doğrulama: canlı `index.html` içindeki `assets/index-*.js` adı yereldeki ile aynı mı |
| Kurallar | `npx firebase deploy --only firestore:rules` | Önce `npm run test:rules` |
| Worker | `cd worker && npx wrangler deploy` | Wrangler oturumu yalnız uygulamanın Terminal panelinde görünür |
| Android | `gh workflow run android.yml --ref main` | `gh run download <id>` ile APK |
| Windows | `gh workflow run windows.yml --ref main` | EXE yaklaşık 135 MB |
| Yedek | `node scripts/yedekle.mjs "ne yapıldı" "sıradaki tek görev"` | `docs/DURUM.md` günceller, commit + push |

## 13. Tasarım dili

- Tek dosya: `src/styles.css`. Görsel dünya "havuz tabanı" (2026-12-21): fayans aqua zemin ve derz ızgarası, lacivert kulvar T çizgisi (`--lane`), kırmızı-beyaz-mavi kulvar halatı (`--rope-*`). Uygulama içinde ölçülü: menü havuz duvarı gibi lacivert, içerik zemininde hafif fayans derzi, menü markasının altında halat şeridi. Yön sözleşmesi `.impeccable/surfaces/`, ürün notu `PRODUCT.md`.
- Açılış (`Landing.tsx`) ve giriş (`Login.tsx`) sınıfları `pool-*`, `pl-*`, `wall-*`, `deck-*` önekli. `.lane` kronometre ekranına aittir, açılışta kullanma.
- Yazı: IBM Plex Sans; derece ve sayılar IBM Plex Mono (`--mono`); başlıklar ve h1 Barlow Condensed (`--display`). Fontlar `src/assets/fonts` içinde, dış istek yok.
- Renkler CSS değişkeni: `--bg --panel --panel-2 --line --text --muted --accent --danger --ok`; kronometre durumları `--state-swim/rest/pause`. Varsayılan koyu, `:root[data-theme="light"]` açık tema (`src/lib/theme.tsx`).
- Yeni renk yazma, değişken kullan. Yaygın sınıflar: `.card`, `.ghost`, `.icon`, `.shell`, `.sidebar`, `.content`.
- Kartlarda `backdrop-filter` (bulanıklık) kullanma: Android CI testini çökertti.
- İkonlar `lucide-react`. Kullanıcı arayüzünde emoji kullanılmaz (tek istisna paket kilidi 🔒).
- Uygulama kimliği ve logo süper admin `appDesign` belgesinden gelir (`src/lib/design.tsx`); kulüp logosu varsa o öne çıkar.

## 14. Alan bilgisi (yüzme)

- Stiller: serbest, sırt, kurbağa, kelebek, karışık (`Stroke`, `src/lib/rules.ts`). Havuz 25 m / 50 m.
- Derece düşerse gelişmedir (eksi fark iyi haber). Baraj yalnız yarış derecesiyle geçilir (`isRaceResult`).
- Ara süreler (`lapsMs`) toplam (kümülatif) tutulur (`src/lib/splits.ts`).
- Haftanın günleri JS düzeni: 0 pazar ... 6 cumartesi. Tarih `YYYY-MM-DD` yerel gün.
- TYF verisi: `src/lib/tyf*.ts` okuyucular, `scripts/tyf-*.mjs` çekiciler. Okuyucu değişirse gerçek PDF ile denenmeli.
- Baraj sütunu sporcuya yaşla değil, reglamanın yazdığı doğum yıllarıyla eşlenir (`born`, `standardFits` in `src/lib/rules.ts`). TYF her reglamanda yaşı başka yıla göre yazar: 17-20 Aralık 2026 seçmesinde 13 yaş 2014, 22-26 Aralık şampiyonasında 2013 doğumludur. "19+" sütunu "2008 ve önce" gibi okunur; reglamandaki "Açık Yaş (2014-)" kategorisi bundan ayrıdır. Canlı pakette doğum yılları ayrı `born` alanındadır, eski uygulama sürümleri onu okumaz.

## 15. Bilinen açıklar ve dikkat

- Cloudinary yüklemeleri bağlantıyı bilen herkese açık: çocuk fotoğrafı ve gerçek dekont için uygun değil.
- App Check / hız sınırı yok (toplu sahte hesap riski).
- Profil sayfası yok, `bio` ve `avatarUrl` kullanılmıyor; sporcu profil sayfası yok. Ayrıntı ve öneriler: `docs/uygulama-analizi.md`.
- `docs/DURUM.md` içindeki eski tablolarda "yayınlanmadı" yazan satırlar tarihidir; web, kurallar ve Worker yayındadır.

## 16. Nereye bakmalı (hızlı dizin)

| Değiştirmek istediğin | Dosya |
| --- | --- |
| Menü adı, sırası, rol görünürlüğü | `src/App.tsx` → `NAV` |
| Sayfayı kilitlemek / açmak | `src/lib/devLock.ts` (+ `devLock.test.ts`) |
| Bireysel paket kilitleri | `src/lib/individual.ts` |
| Ders tarihleri, taksit, faiz, indirim | `src/lib/rules.ts` |
| Kayıt formu ve tahsilat | `src/pages/secretary/Registrations.tsx`, `StudentsPayments.tsx` |
| Borçlar, maaş satırları, gelir gider süzgeci | `src/lib/finance.ts` (`salaryRows`, `debtRows`, `periodRange`, `financeInRange`), `src/pages/admin/Debts.tsx`, `src/pages/admin/Finance.tsx` |
| Kayıt ve ödeme ayarları (indirim kodları, ön kayıt ödeme türleri, taksit hatırlatması saati ve kaç gün önce; Kulüp menüsü) | `src/pages/admin/RegistrationSettings.tsx` (`/kayit-ayarlari`), `src/lib/reminders.ts`, `worker/reminders.js` |
| Ders görevleri ve yetkiler | `src/lib/lessonRoles.ts`, `src/pages/coach/useCoachData.ts`, `firestore.rules` (`lessonRole`, `athleteHead`) |
| Ders seansları (gün+saat listesi, sabah/akşam) | `src/lib/lessonSlots.ts`, `src/lib/rules.ts` (`lessonsAt`, `coachFit`, `lessonSessions`) |
| Kulüp yarış takvimi; federasyon aralık verdiğinde (ör. il vizesi, 1-31 Ekim) yarış günlerini seçme (`days`, `windowStart/windowEnd`; 5 günden uzun aralıkta seçici açılır, "Günleri değiştir") | `src/lib/raceDays.ts`, `src/pages/RaceCalendar.tsx`, `firestore.rules` (`clubRaces`, `pickedInWindow`); test: `raceDays.test.ts`, `scripts/kural-testi.mjs` |
| Ders açarken antrenör haftası tablosu (müsait hücreye tıklayınca seans eklenir/kaldırılır: `pickSlot`) | `src/lib/coachGrid.ts`, `src/pages/admin/CoachWeekTable.tsx`, `src/pages/admin/Lessons.tsx` |
| Kronometre | `src/lib/timer.ts`, `src/pages/TimerDisplay.tsx`, `TimerControl.tsx`, `useTimerDoc.ts`, `src/lib/clock.ts` |
| Kredi, market, pazar | `src/lib/credits.ts`, `src/pages/Market.tsx`, `coach/Wallet.tsx`, `coach/WorkoutStore.tsx`, `super/CreditAdmin.tsx` |
| Sohbet, arama | `src/pages/Chat.tsx`, `src/lib/call.ts`, `src/lib/groupCall.ts` |
| Bildirim | `src/lib/push.ts`, `worker/push.js`, `worker/reminders.js` |
| PDF çıktıları | `src/lib/pdf.ts` (jsPDF + DejaVu font) |
| Barajlar | `src/lib/standards.ts`, `standardSet.ts`, `useStandards.ts`, `src/data/standards.json` |
| Panel kartları | `src/pages/Dashboard.tsx` (süper admin: `super/OwnerDashboard.tsx`, bireysel: `IndividualPanel.tsx`) |
| Ayarlar | `src/pages/Settings.tsx` |
| Tema/renk | `src/styles.css`, `src/lib/theme.tsx`, `src/lib/design.tsx` |
| Modül bazlı ayrıntılı eşleme | `docs/HARITA.md` |
