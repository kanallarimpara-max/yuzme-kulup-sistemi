# Menü grupları (kısa tasarım)

**Neden:** Menü 36 maddelik tek liste. Antrenör 24, yönetici 22 madde görüyor ve bu karışıklık yaratıyor (kullanıcı, 2026-12-07).

**Hedef:** Maddeler mantıklı gruplara ayrılsın. Gruba basınca aşağı doğru açılır liste çıksın. Listedeki madde bugünkü sayfayı açsın.

**Değişmeyenler:**
- Sayfalar, adresler ve rol yetkileri aynı kalır.
- Gelişim kilidi (`devLock`) ve paket kilidi aynen çalışır.

**Gruplar (kullanıcı onayladı):**
- **Panel:** grup değil, en üstte tek bağlantı.
- **Dersler ve sporcular:** Ders saatleri, Dersler ve müsaitlik, Yoklama, Öğrencilerim, Öğrenciler, Sporcularım, Kayıt, Ön kayıt, Beceri karnesi, Ders analizi, Dönem doluluğu.
- **Antrenman:** Antrenman, Kronometre, Antrenman derecesi, Antrenman pazarı, Beslenme, Sezon planı.
- **Yarış:** Yarış takvimi, Yarış günü, Canlı sonuçlar, Barajlar, Performans, Türkiye sıralamaları.
- **Kulüp:** Kulüp ayarları, Personel, Gelir gider.
- **İletişim:** Mesajlar, Sosyal, Duyurular.
- **Hesap:** Kredilerim, Market, Ayarlar.
- **Platform:** Platform, Sonuç yükle, Kredi yönetimi.

**Davranış (benim kararlarım, kullanıcı onayladı):**
- Aynı anda tek grup açık durur.
- Açık sayfanın grubu kendiliğinden açılır.
- Rolde tek maddesi kalan grup açılır liste olmaz, doğrudan bağlantı olur.
- Telefonda alt çubukta Panel, Mesajlar ve "Menü" düğmesi kalır. "Menü" gruplu listeyi açar.

**Yaklaşımlar:**
1. Saf gruplama fonksiyonu (`src/lib/navGroups.ts`) ve `App.tsx` içinde küçük bir menü bileşeni. Seçilen yol bu; test edilebilir ve NAV dokunulmadan kalır.
2. NAV maddelerine `group` alanı eklemek. Daha az dosya gerektirir ama gruplama mantığı arayüzle karışır ve test edilmesi zorlaşır.
3. Ayrı bir menü kütüphanesi. Gereksiz bağımlılık getirir.

**Kurucuya kalan:** İkonlar ve CSS ayrıntıları. Mevcut tasarım dili korunur.
