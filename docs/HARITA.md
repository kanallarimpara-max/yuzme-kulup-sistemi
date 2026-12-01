# Dosya haritası

| Konu | Yer |
| --- | --- |
| Güncel durum ve sıradaki görev | `docs/DURUM.md` |
| Ürün gereksinimleri | `docs/SARTNAME.md` |
| Devam çıktısı | `scripts/devam.mjs` |
| Yedekleme | `scripts/yedekle.mjs` |
| İş kuralları ve testleri | `src/lib/rules.ts`, `src/lib/rules.test.ts` |
| Kronometre motoru | `src/lib/timer.ts` |
| Veri katmanı (demo + Firestore) | `src/lib/store.ts` |
| Oturum ve roller | `src/lib/session.tsx`, `src/lib/types.ts` |
| Menü ve sayfa yolları | `src/App.tsx` |
| Sezon programı ve otomatik takvim eşitlemesi | `src/lib/seasonCycle.ts`, `src/pages/SeasonCycle.tsx`, `worker/seasonSync.js`, `scripts/sezon-esitle.mjs` |
| Sporcu yük günlüğü, öğün planı, ısınma ve telafi | `src/pages/SeasonDaily.tsx`, `src/lib/seasonMeals.ts`, `src/pages/SeasonRaceGuide.tsx`, `src/pages/SeasonMakeup.tsx` |
| Antrenman açıklaması ve kaynak bağlantıları | `src/pages/WorkoutNote.tsx`, `sessionNote` (`src/lib/seasonCycle.ts`) |
| Makalelerde anlam araması | `worker/seasonVectors.js`, `embedLibrary` (`worker/season.js`) |
| Ekranlar | `src/pages/` |
| Sezon planı, aile rehberi ve bilimsel yayın dizini | `src/pages/SeasonPlan.tsx`, `src/pages/SeasonTraining.tsx`, `src/pages/SeasonAthlete.tsx`, `src/lib/season.ts`, `worker/season.js`, `scripts/sezon-yayinlari.mjs` |
| Türkiye ilk 100 sıralaması ve açılış kontrolü | `src/lib/nationalRanking.ts`, `src/lib/rankingSources.ts`, `src/lib/rankRefresh.ts`, `src/pages/NationalRanks.tsx`, `worker/rankRefresh.js`, `scripts/tyf-siralama.mjs` |

Yeni modül eklendikçe bu tabloya tek satır eklenir.
