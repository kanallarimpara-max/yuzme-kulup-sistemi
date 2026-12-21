# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Tek kod tabanı; aynı arayüz Android (Capacitor WebView) ve Windows (Electron) içinde de çalışır.

## Users

- Antrenör: havuz başında telefon veya tabletle çalışır; antrenman yazar, kronometre çalıştırır, derece girer, ders analizine bakar.
- Kulüp yöneticisi: kulübü açtırır, satın alma kararını verir; şube, ders, personel ve finansı yönetir.
- Açılış sayfasında karar veren ikisi birlikte: antrenör (çoğunlukla Instagram'dan gelir) ve kulüp yöneticisi.
- Uygulama içinde ayrıca sekreter, veli, bireysel sporcu ve bireysel antrenör, sistem sahibi olarak süper admin vardır.

## Product Purpose

Kulvar360 Türkiye'deki yüzme kulüpleri için yapay zekâ destekli antrenman ve kulüp uygulamasıdır. Başarı: antrenör havuz başındaki işini (antrenman, kronometre, analiz) bu uygulamayla yapar, kulüp de yönetimi aynı yere taşır.

## Positioning

Aidat programı değil, AI antrenör aracı. Öne çıkanlar: yapay zekâ ile antrenman oluşturma, bireysel ve grup ders analizi (baraja ve serbeste uzaklık), çok kulvarlı kronometre ve kulvar programları, performans analizi. TYF sonuçları, barajlar, takvim ve Türkiye sıralaması kendiliğinden çekilir. Aidat, kayıt ve finans sonda, yan özellik olarak anlatılır.

## Operating Context

Kapalı havuz: ıslak eller, parlak floresan ışık, gürültü, tribün. Kronometre ekranı havuz kenarındaki büyük ekranda gösterilir. Yarışlarda TYF canlı sonuçları izlenir. Yönetici ofiste masaüstünde çalışır.

## Capabilities and Constraints

- Arayüz dili Türkçe. Para kuruş olarak tutulur.
- Yalnız ücretsiz, kart gerektirmeyen servisler; dış font veya CDN isteği yok, fontlar `src/assets/fonts` içinde.
- Kartlarda `backdrop-filter` kullanılmaz: Android CI emülatörünü çökertti.
- Koyu ve açık tema var; uygulama adı, logo ve ana renk süper admin `appDesign` belgesinden gelebilir.
- Yalnız yayında olan özellik tanıtılır; kilitli özellik reklamı yapılmaz.

## Brand Commitments

- Ad: Kulvar360. Logo `public/icon.svg`.
- İkonlar lucide-react; arayüzde emoji yok (tek istisna paket kilidi).

## Evidence on Hand

- Gerçek müşteri yorumu, kulüp sayısı veya istatistik yok; uydurulmaz.
- Örnek yarış sonuçları kurgusal adlarla gösterilebilir, kurgusal olduğu belli olmalı. Çocuk adı veya fotoğrafı kullanılmaz.
- 2 haftalık ücretsiz deneme teklifi gerçektir (SSS'de yazıyor).

## Product Principles

- Antrenörün işiyle başla: antrenman, analiz, baraj.
- Gösterilen her sayı resmi kaynaktan doğrulanabilir olmalı.
- Havuz başında tek elle, hızlı kullanılabilir.
- Veli yalnız kendi çocuğunu görür; gizlilik anlatının parçası.
