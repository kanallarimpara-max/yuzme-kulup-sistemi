# Dosya haritası

| Konu | Yer |
| --- | --- |
| Mimari rehber (önce bunu oku) | `docs/MIMARI.md` |
| Güncel durum ve sıradaki görev | `docs/DURUM.md` |
| Gelişim kilidi (menüde görünür, açılmaz) | `src/lib/devLock.ts` |
| Ürün gereksinimleri | `docs/SARTNAME.md` |
| Devam çıktısı | `scripts/devam.mjs` |
| Yedekleme | `scripts/yedekle.mjs` |
| İş kuralları ve testleri | `src/lib/rules.ts`, `src/lib/rules.test.ts` |
| Kronometre motoru | `src/lib/timer.ts` |
| Veri katmanı (demo + Firestore) | `src/lib/store.ts` |
| Oturum ve roller | `src/lib/session.tsx`, `src/lib/types.ts` |
| Menü ve sayfa yolları | `src/App.tsx`, menü grupları `src/lib/navGroups.ts`, yeni içerik noktası `src/lib/menuBadges.ts` + `src/lib/useMenuBadges.ts` (`menuSeen/{uid}`) |
| Ders görevleri (baş/yardımcı/stajyer), terfi | `src/lib/lessonRoles.ts`, `src/pages/coach/useCoachData.ts` (`roleOf`, `headFor`, `powers`), `src/pages/admin/Lessons.tsx`, `src/pages/admin/Staff.tsx`, kurallar `lessonRole`/`athleteHead` |
| Borçlar ve gelir gider süzgeci | `src/pages/admin/Debts.tsx` (`/borclar`), `src/pages/admin/Finance.tsx`, `src/lib/finance.ts` |
| Kayıt ve ödeme ayarları (indirim kodları, ön kayıt ödeme türleri, taksit hatırlatması saati ve kaç gün önce; Kulüp menüsü) | `src/pages/admin/RegistrationSettings.tsx` (`/kayit-ayarlari`), `src/lib/reminders.ts`, `worker/reminders.js` |
| Ders seansları (gün+saat listesi) | `src/lib/lessonSlots.ts` |
| Ders açarken antrenör haftası tablosu (müsait hücreye tıklayınca seans eklenir/kaldırılır: `pickSlot`) | `src/lib/coachGrid.ts`, `src/pages/admin/CoachWeekTable.tsx` |
| Kaydedilen ders analizi | `src/pages/coach/SessionAnalysis.tsx` → `sessionAnalyses/{lessonId}` |
| Veli paneli | `src/pages/parent/ParentToday.tsx` (Dashboard içinde), sıradaki ders `src/lib/parentToday.ts` |
| Sezon programı ve otomatik takvim eşitlemesi | `src/lib/seasonCycle.ts`, `src/pages/SeasonCycle.tsx`, `worker/seasonSync.js`, `scripts/sezon-esitle.mjs` |
| Kulüp yarış takvimi; federasyon aralık verdiğinde (ör. il vizesi, 1-31 Ekim) yarış günlerini seçme (`days`, `windowStart/windowEnd`; 5 günden uzun aralıkta seçici açılır, "Günleri değiştir") | `src/lib/raceDays.ts`, `src/pages/RaceCalendar.tsx`, `firestore.rules` (`clubRaces`, `pickedInWindow`); test: `raceDays.test.ts`, `scripts/kural-testi.mjs` |
| Onaylı menü: hazırlama, onay, veliye verme | `worker/seasonMenu.js`, `worker/seasonData.js`, `src/pages/SeasonMenuReview.tsx`, `src/lib/worker.ts`, test: `worker/season-menu-testi.mjs` |
| Menü yiyecekleri, alerjenler ve belge uyarıları | `src/lib/seasonMeals.ts`, `src/lib/nutrition.ts` (menü kuralı değişirse `MENU_RULES` artırılır) |
| Velinin sporcuya özel alerji girişi | `src/pages/ParentAllergens.tsx`, `src/pages/NutritionPage.tsx`; sahiplik ve alan sınırı: `firestore.rules` / `athleteNutrition`; test: `scripts/kural-testi.mjs` |
| Beslenme kaydı, sporcu yükü, lisans ve evrak takibi | `src/pages/SeasonStaffAthlete.tsx` |
| Sade veli sezon sayfası, motivasyon ve ısınma | `src/pages/SeasonParent.tsx`, `src/lib/seasonMotivation.ts`, `src/pages/SeasonRaceGuide.tsx` |
| Akıllı saat verisi: veli yükleme, okuma, özet | Menü Antrenman > Antrenman değerleri (`/antrenman-degerleri`, yalnız kulüp velisi): `src/pages/parent/WorkoutValues.tsx` → `src/pages/parent/WatchUpload.tsx`, `src/lib/watch.ts` (ad silme, 30 gün özeti), `src/lib/watchPdf.ts` (pdfjs, resimli PDF'te Tesseract.js yazı tanıma; dosyalar `scripts/tesseract-kopyala.mjs`), `src/lib/useWatchSummaries.ts`, `src/pages/WatchHistory.tsx`, `worker/watch.js`; örnek PDF: `node scripts/saat-ornek-pdf.mjs` |
| Antrenman sayfası: AI öneri, forma aktarma, yeni güne atama, veliden gizleme | `src/pages/coach/WorkoutBuilder.tsx`, `src/pages/coach/AiWorkoutSuggest.tsx`, `src/lib/aiWorkout.ts` |
| Antrenman açıklaması ve kaynak bağlantıları | `src/pages/WorkoutNote.tsx`, `sessionNote` (`src/lib/seasonCycle.ts`) |
| Makalelerde anlam araması | `worker/seasonVectors.js`, `embedLibrary` (`worker/season.js`) |
| Ekranlar | `src/pages/` |
| Sezon planı, aile rehberi ve bilimsel yayın dizini | `src/pages/SeasonPlan.tsx`, `src/pages/SeasonTraining.tsx`, `src/pages/SeasonAthlete.tsx`, `src/lib/season.ts`, `worker/season.js`, `scripts/sezon-yayinlari.mjs` |
| Türkiye ilk 100 sıralaması ve açılış kontrolü | `src/lib/nationalRanking.ts`, `src/lib/rankingSources.ts`, `src/lib/rankRefresh.ts`, `src/pages/NationalRanks.tsx`, `worker/rankRefresh.js`, `scripts/tyf-siralama.mjs` |

Yeni modül eklendikçe bu tabloya tek satır eklenir.
