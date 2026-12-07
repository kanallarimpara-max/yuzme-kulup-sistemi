# Antrenman önerisi taşıma planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:**
- Yapay zekâ antrenman önerisi Ders analizi'nden Antrenman sayfasına taşınır.
- Günlük ve haftalık öneri "Antrenman oluştur" formuna aktarılabilir.
- Kayıtlı antrenman yeni bir güne atanabilir.
- Antrenman velilerden gizlenebilir.

**Spec:** Sohbette onaylanan tasarım (2026-12-07). Özeti:
- Öneri seçilen ders grubuna göre yapılır. Ders süresi dersin saatinden gelir.
- Günlük ve haftalık öneri yapılı set döner ve her günü forma aktarılabilir. Aylık öneri metin olarak kalır.
- Formda "Velilerle paylaş" kutusu bulunur ve varsayılan olarak işaretlidir.
- Gizli antrenmanda `lessonId` yazılmaz, ders `privateLessonId` alanında tutulur. Veli sorgusu ve kurallar değişmez.
- Gizli antrenman için veliye bildirim gitmez.
- Antrenmanlarım listesinde "Yeni güne ata" (gün ve ders seçilir) ile gizle/paylaş seçenekleri bulunur.
- Ders analizi'nde stil tabloları ve yapay zekâ analizi kalır.

## Global Constraints

- Arayüz dili Türkçe olmalı.
- Sporcu adı ve kimliği yapay zekâya gönderilmez.
- Tek kod tabanı kullanılır. Yayın web, Worker, APK ve EXE olarak yapılır.

## Review Focus

- **Model çıktısı bozuk olursa:** Yapay zekâ bozuk ya da eksik JSON dönerse kullanıcıya anlaşılır bir hata gösterilmeli, uygulama çökmemeli.
- **Uç değerler:** Aşırı değerler (tekrar 0, mesafe 10.000) sınırlanmalı ya da set atılmalı.
- **Gizli antrenmanın yeni güne atanması:** Gizli antrenman yeni güne atanınca seçilen paylaşım durumu uygulanmalı.
- **Zamanlayıcı:** Gizli antrenman kronometre listesinde görünmeye devam etmeli.
- **Erişim:** Veli, gizli antrenmanı okuyamamalı. Bu kural testinde denetlenir.

### Task 1: Worker yapılı öneri
- **Dosyalar:** `worker/index.js` (`normalizePlan`, `planText`, `sessionAi`), `worker/worker-testi.mjs`.
- **İstek:** Günlük ve haftalık öneride `response_format: json_object` kullanılır. Yanıt `{ text, plan }` biçimindedir.
- **Hata:** Model çıktısı okunamazsa 502 döner.

### Task 2: İstemci yardımcıları
- **Dosyalar:** `src/lib/aiWorkout.ts` ve testi.
- **Fonksiyonlar:** `planToDrafts`, `lessonMinutes`, `lessonFields`, `workoutLesson`, `isShared`.

### Task 3: Arayüz
- **Antrenman:** `src/pages/coach/WorkoutBuilder.tsx` sayfasına öneri bölümü, forma aktarma, paylaşım kutusu, yeni güne atama ve gizle/paylaş eklenir.
- **Ders analizi:** `SessionAnalysis.tsx` sayfasından öneri bölümü çıkarılır.

### Task 4: Kurallar
- **Test:** `scripts/kural-testi.mjs` içine "veli gizli antrenmanı okuyamaz" senaryosu eklenir.

### Task 5: Doğrulama ve yayın
- **Doğrulama:** `npm test`, `npm run test:worker`, `npm run test:rules` ve `npm run build` çalıştırılır. Tarayıcıda antrenör hesabıyla denenir.
- **Yayın:** `firebase deploy --only hosting` çalıştırılır. Worker, Terminal panelinden `wrangler deploy` ile yayınlanır. APK ve EXE derlemeleri yapılır.
