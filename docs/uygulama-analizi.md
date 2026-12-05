# Uygulama analizi: profiller ve sayfalar (5.12.2026)

Kaynak: `src/App.tsx`, `src/lib/types.ts`, `src/pages/` kodu. Canlı ekranlar açılmadı, çünkü yerel sürüm gerçek Firebase'e bağlı ve giriş şifre istiyor.

## 1. Roller ve menüler

| Rol | Menü sayısı | Sayfalar |
| --- | --- | --- |
| Süper admin | 9 | Panel, Mesajlar, Sosyal, Türkiye sıralamaları, Platform, Sonuç yükle, Kredi yönetimi, Market, Ayarlar |
| Kulüp yöneticisi | 22 | Panel, Ders saatleri, Gelir gider, Dönem doluluğu, Personel, Kulüp ayarları, Öğrenciler, Yarış günü, Beceri karnesi, Yarış takvimi, Sezon planı, Canlı sonuçlar, Performans, Ders analizi, Barajlar, Kronometre, Mesajlar, Sosyal, Duyurular, Türkiye sıralamaları, Market, Ayarlar |
| Sekreter | 11 | Panel, Dönem doluluğu, Kayıt, Öğrenciler, Ön kayıt, Canlı sonuçlar, Mesajlar, Sosyal, Duyurular, Market, Ayarlar |
| Antrenör | 24 | Panel, Yoklama, Öğrencilerim, Antrenman derecesi, Yarış günü, Beceri karnesi, Yarış takvimi, Beslenme, Sezon planı, Canlı sonuçlar, Performans, Ders analizi, Barajlar, Antrenman, Dersler ve müsaitlik, Kronometre, Mesajlar, Sosyal, Duyurular, Türkiye sıralamaları, Kredilerim, Antrenman pazarı, Market, Ayarlar |
| Veli | 14 | Panel, Sporcularım, Yarış takvimi, Beslenme, Sezon planı, Canlı sonuçlar, Performans, Barajlar, Mesajlar, Sosyal, Duyurular, Türkiye sıralamaları, Market, Ayarlar |
| Bireysel sporcu / antrenör paketi | Veli veya antrenör menüsü | Kulüp paketine ait sayfalar menüde "🔒" ile görünür, açılınca "kulüp paketinde açılır" yazar |

Menüde olmayan bir adres yazılırsa uygulama Panel'e döner (`Shell`, `src/App.tsx:137`).

## 2. Profiller: asıl eksik

**Kişi profili sayfası yok.** Profil bilgisi üç yere dağılmış:

- **Ayarlar** (`src/pages/Settings.tsx`): ad, etiket, rol, kulüp, e-posta yalnız okunur. Ad değişikliği için "kulüp yöneticine yaz" deniyor, ama yöneticinin de bunu yapacağı bir ekran yok.
- **Sosyal > Profilim** (`src/pages/Social.tsx:101`): fotoğraf yerine adın baş harfi, gönderi ve bağlantı sayısı, "profilim açık" kutusu, engellenenler.
- **Kullanıcı tipinde** (`src/lib/types.ts:17`) `bio` ve `avatarUrl` alanları var. Ama hiçbir ekran bunları ne gösteriyor ne de değiştirtiyor.

**Başkasının profili açılamıyor.** Mesajlarda, sosyal akışta ve yorumlarda kişi adına dokununca bir şey olmuyor. Süper admin "Tüm profiller" listesinden yalnız sohbet açabiliyor (`Chat.tsx:286`).

**Sporcu profili sayfası da yok.** Bir çocuğun bilgisi birçok sayfaya bölünmüş:

- Veli tarafında: Sporcularım, Performans, Barajlar, Türkiye sıralaması, Beslenme, Sezon planı.
- Antrenör tarafında: Öğrencilerim yalnız bir tablo ve yorum kutusu (`coach/MyStudents.tsx`). Sporcunun dereceleri, yoklaması, barajı, sıralaması ve velisi tek ekranda görünmüyor.

## 3. Sayfa bazında gözlemler

| Sayfa | Durum | Sorun |
| --- | --- | --- |
| Panel (`Dashboard.tsx`) | Her rol aynı 4 kartı görüyor: bugünkü ders, öğrenci, ders saati, şube | Velide "Şube" sayısı anlamsız. Sekreter bekleyen ön kaydı ve geciken taksiti görmüyor. Yöneticide gelir ve doluluk özeti yok. |
| Sporcularım (`parent/ParentHome.tsx`) | Her çocuk için tek uzun kart | Katılım, aidat, makbuz, aylık rapor, beceri karnesi, antrenman, yarış programı ve duyurular alt alta. Telefonda çok kayma gerekiyor, sekme yok. |
| Öğrencilerim (`coach/MyStudents.tsx`) | Tablo + yorum | Satıra dokununca sporcu detayı açılmıyor. Yorum dışında bir şey yapılamıyor. |
| Ayarlar (`Settings.tsx`) | Hesap, tema, bildirim, şifre, destek, çıkış | Fotoğraf, kısa tanıtım ve ad düzenleme yok. |
| Sosyal (`Social.tsx`) | Akış, Keşfet, Profilim | Yalnız baş harf görünüyor. Profil sekmesi ayarlarla çakışıyor. |
| Bireysel panel (`IndividualPanel.tsx`) | Bağlantı listesi ve katlanır kartlar | Antrenör paneli 5 bağlantıdan ibaret. Sporcu panelinde "Kilitli özellikler" emoji ile duruyor. |

## 4. Menü düzeni

- Antrenörde 24, yöneticide 22 madde var. Gruplama yok, hepsi tek liste.
- Adlar birbirine karışıyor:
  - "Öğrenciler" (yönetici, sekreter) ile "Öğrencilerim" (antrenör)
  - "Ders saatleri" ile "Dersler ve müsaitlik"
  - "Antrenman", "Antrenman derecesi" ve "Antrenman pazarı"
- Aynı ikon farklı sayfalarda kullanılmış:
  - Takvim ikonu: Yarış takvimi, Beslenme, Sezon planı
  - Madalya ikonu: Antrenman derecesi, Türkiye sıralamaları
  - Kişiler ikonu: Öğrenciler, Öğrencilerim
- Erişim boşlukları (bilerek mi, sorulmalı):
  - Yönetici Beslenme'yi görmüyor.
  - Sekreter Yarış takvimi'ni ve Barajlar'ı görmüyor.
  - Süper admin Duyurular'ı görmüyor.

## 5. Önerilen değişiklikler (öncelik sırasıyla)

1. **Profilim sayfası (`/profil`), tüm roller.** İçerik:
   - Fotoğraf yükleme: mevcut Cloudinary `uploadFile`.
   - Kısa tanıtım (`bio`).
   - Rol ve kulüp bilgisi.
   - Açık/gizli profil seçimi.
   - Gönderilerim.

   Ayarlar yalnız güvenlik ve tercihler için kalır. Sosyal'deki "Profilim" sekmesi buraya taşınır.
2. **Başkasının profili.** Adına dokununca kısa kart açılır: fotoğraf, ad, rol, kulüp, tanıtım, "Mesaj gönder" düğmesi. Gizli profilde yalnız ad ve rol görünür.
3. **Sporcu profili (`/sporcu/:id`).** Antrenör, yönetici ve veli için tek ekran. İçerik:
   - Kimlik ve ders
   - Yoklama
   - En iyi dereceler ve grafik
   - Barajlar
   - Türkiye sıralaması
   - Beceri karnesi
   - Antrenör yorumları
   - Aidat: yalnız veli, yönetici ve sekreter görür

   Sporcularım ve Öğrencilerim buraya bağlanır. Bunun için Firestore kurallarında okuma izinleri yeniden test edilmeli.
4. **Panel rol başına.** İçerik:
   - Veli: çocuk kartları, bugünkü ders, sonraki taksit, yaklaşan yarış.
   - Sekreter: yeni ön kayıt, geciken taksit.
   - Yönetici: aylık gelir-gider, doluluk.
5. **Menüyü gruplamak.** Örnek gruplar: Kulüp, Sporcular, Antrenman, Yarış, İletişim, Hesap. Ayrıca karışan adlar ve tekrar eden ikonlar düzeltilir.

## 6. Dikkat edilecekler

- Her değişiklik üç platforma gider: web, Android, Windows. Testler: `npm run test:rules` ve `npm run e2e`.
- Fotoğraf yükleme Cloudinary imzasız. Profil fotoğrafı herkese açık bağlantı olur; çocuk fotoğrafı için uygun değil. Sporcu profilinde fotoğraf olmamalı.
- Veli yalnız kendi çocuğunu görür. Sporcu profili bu kuralı bozmamalı.
