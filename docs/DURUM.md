# Proje durumu

## Sıradaki tek görev

Kullanici onaylarsa yayina al: web + Android + Windows (tasarim + baraj gizleme birlikte)

## Modüller

| Modül | Durum |
| --- | --- |
| Devam ve yedek düzeni | Tamam |
| Firebase | Proje, Auth ve Firestore (europe-west3) hazır. Kurallar ve site yayında (https://yuzme-kulup-sistemi.web.app) |
| Güvenlik kuralları | 159 senaryo emülatörde geçiyor (`npm run test:rules`, JAVA_HOME = LOCALAPPDATA/yuzme-tools/jdk-21*) |
| Rollerin uçtan uca testi | `npm run e2e` emülatörde 5175 portunda açar. Tüm roller ve ana yazma akışları gerçek kurallarla denendi |
| Süper admin | Kulüp ve admin açma, tasarım, satış, reklam, kredi, paket, market, tüm profillerle sohbet çalışıyor |
| Kulüp admini | Kulüp, şube, model, ders, duyuru, finans, maaş, personel, şube atama, çıkarma, indirim çalışıyor |
| Sekreter ve ön kayıt | Ön kayıt, görünüm, forma aktar (atomik), taksit, tahsilat, PDF çalışıyor |
| Antrenör | Dersler, müsaitlik, yoklama, PDF, öğrenciler, yorum, derece, performans, maaş, antrenman, satış çalışıyor |
| Kronometre | Çok kulvar, uzaktan kontrol, ses, sunucu saati eşitleme çalışıyor |
| Kredi ve market | Bakiye `wallets`, atomik işlem ve kurallarla korunuyor, Worker gerekmez |
| Veli | Yalnız kendi çocuğunun verisi, ödeme, antrenman, devam, yarış, baraj, performans, TYF bağlantısı |
| Sohbet ve sosyal | Etiket, istek, grup, medya, sesli arama, grup araması (6 kişi), sosyal akış. Sesli işlevler iki gerçek cihazda denenmedi |
| Worker (`worker/`) | AI, TYF otomatik çekim, kapalı uygulama bildirimi yazıldı, testlerle doğrulandı. Yayında |
| Paketler | Web ve PWA yayında. APK ve EXE GitHub Actions ile elle derlenir (`gh workflow run android.yml` / `windows.yml`). Windows exe bu PC'de Uygulama Denetimine takılabilir |
| Gelişim kilidi | Sezon planı, market ve beslenme süper admin dışında kilitli (`src/lib/devLock.ts`) |

## Kullanıcıdan beklenenler

- Ücretsiz Cloudflare ve Cloudinary hesabı.
- Firebase servis hesabı anahtarı (yalnız `wrangler secret`, repoya yazılmaz) ve FCM web anahtarı.
- GitHub workflow izni: gh auth refresh -h github.com -s workflow. Sonra .git/info/exclude içinden android.yml satırı silinip commit edilir, GitHub vars girilir.
- Açık yayın onayı: firebase deploy --only firestore:rules,hosting. Sonra ilk süper admin kurulur.

## Bilinen riskler

- Cloudinary imzasız yüklemede dekont ve sohbet fotoğrafı bağlantıyı bilen herkese açıktır. Gerçek dekont alınmadan imzalı yükleme Worker'a taşınmalı.
- Toplu sahte hesap ve ön kayıt için App Check veya hız sınırı yok.
- İlk süper admin için kurulum adımı henüz yazılmadı; kurallar istemciden süper admin açılmasına izin vermez.
- Windows Akıllı Uygulama Denetimi imzasız exe dosyasını engelliyor. Güvenlik ayarı değiştirilmez; ücretsiz seçenek PWA kurulumudur.

## Son kayıtlar

- 2026-12-21: Barajlar gecici olarak tamamen gizlendi: tek anahtar STANDARDS_HIDDEN (devLock.ts); Performans gecilen baraj kutusu ve tablosu, Ders analizi baraj yuzdesi, AI antrenman onerisi baraj verisi kulup rollerinde kapali, super admin gorur; bireysel paket metninden baraj cikti. Testler 274/274. Canliya alinmadi.
- 2026-12-21: Barajlar sayfasi kullanici istegiyle gecici kilitlendi (devLock /barajlar, super admin acik, test eklendi); acilis sayfasindan baraj vaadi cikarildi (duvar ornegi gelisim/derece gecmisi oldu). Testler 273/273. Canliya alinmadi.
- 2026-12-21: Tasarim: havuz tabani temasi (fayans, kulvar T cizgisi, halat), yeni acilis ve giris sayfasi, uygulama ici lacivert menu ve Barlow Condensed basliklar; Barajlar sayfasi yarisin kendi havuz tablosuyla acilir (uzun kulvar secmesinde 50 m). Testler 272/272, derleme temiz. Canliya alinmadi.
- 2026-12-21: YAYINDA: barajlar dogum yiliyla eslesir + kronometre kulvar silme duzeltmesi. Worker eaf573bc, web index-rls39KI9, canli baraj verisi 2060 satir dogum yilli, surum-2026-12-21-barajlar (APK + EXE, acilis testleri gecti)
- 2026-12-21: Barajlar: sutunlar sporcuya dogum yiliyla eslenir (17-20 Aralik secmesinde 2014 dogumlu 13 yas, 19+ = 2008 ve once); TYF listesi yeniden okundu, testler eklendi
- 2026-12-21: Kronometre: kulvarlar yuklenmeden basilan dugme kulvarlari silmiyor (useTimerDoc ilk okumayi bekler, test eklendi); canliya alinmadi
- 2026-12-16: icerik: Tribun kronometresi fotografli surum (ifadeli AI fotolar, gercek Canli sonuclar/Barajlar/Performans ekranlari), onaya gonderildi
- 2026-12-16: Instagram: Tribun kronometresi konusan karakter Reels AI etiketiyle paylasildi (16.12, gunun 3. gonderisi); Gecer mi 1344 izlenme
- 2026-12-16: icerik: Tribun kronometresi merak donguluyle yeniden kuruldu (kanca, slot tabela, KACTI, ses efekti); onaya gonderildi
- 2026-12-16: icerik: konusan karakterli Tribun kronometresi Reels (SadTalker+Edge TTS, yerel), onaya gonderildi
- 2026-12-16: Instagram: Hoca vs Veli 1. bolum (kacti) AI etiketiyle paylasildi
- 2026-12-16: Instagram: Gecer mi? serisi yapildi, seri-gecti paylasildi (16.12)
- 2026-12-13: Instagram: Sonuclar Reels paylasildi; secme baraj gonderisi hatali, kullanici sildi
- 2026-12-10: Internetsiz antrenor modu yayinda: web (index-d81nmrnw), Android APK run 48518378963, Windows run 48518384419
- 2026-12-10: Internetsiz antrenor modu: kalici onbellek, internetsiz derece, tek cihaz kronometre, serit; inceleme duzeltmeleri
- 2026-12-08: Instagram: ozur Reels son aciklama, etiketler ve story metni
- 2026-12-08: Instagram: ozur Reels 20,5 sn, her sahne tek tam uygulama ekrani, kronometre tablet + yonetici telefon
- 2026-12-08: Instagram: ozur Reels kronometre tablet cercevesinde, tum kareler tam
- 2026-12-08: Instagram: ozur Reels kareleri tam sigacak sekilde (panel kart + telefon cercevesi)
- 2026-12-08: Instagram: ozur Reels taslagi (ozur-reels.mjs, ozur-muzik.mjs), paylasilmadi
- 2026-12-08: Instagram: ozur Reels taslak metni ve AI konumlandirma notu
- 2026-12-08: Instagram 8.12: CEYAK'a yorum+DM; 18.40'ta hesap askıya alındı (doğrulama selfie'si), tüm işler durduruldu
- 2026-12-08: Instagram 8.12: nokta kartı paylaşıldı; ELON ve Amanos'a kişisel DM, Amanos'a yorum
- 2026-12-08: Instagram 8.12: taksit Reels'i (hızlı) paylaşıldı, açıklama sadeleştirildi; Isparta olumlu dönüş (yarın görüşme), takip etti; Turhal'a yorum+DM, ELON'a yorum; takipçi 50
- 2026-12-08: Instagram 8.12: yarış günü kartı yeniden paylaşıldı (profilde doğrulandı); Dragon (Kırşehir) ve Isparta Yüzücü Noktası'na yorum ve kişisel DM; aramadan yeni adaylar
- 2026-12-08: Instagram 8.12: hızlı beceri karnesi Reels'i eskisinin yerine, veli kartı paylaşıldı; İlkiz Su ve Çarşamba Süre Yüzme'ye kişisel DM, Osmaniye Yedi Ocak'a yorum
- 2026-12-08: Instagram 8.12: sıralama kartı paylaşıldı, 4 yeni kart ve 3 yeni havuz Reels'i hazır, 9 kulübe kişisel mesaj, yorum ve takip kaydı
- 2026-12-08: Menü noktası: bekleyen iş bitene kadar yanar. Kayıt noktası işlenmemiş ön kayıt kaldıkça (sayfa görülse de), Mesajlar noktası gelen bağlantı isteği cevaplanana kadar yanar; nokta daha büyük ve belirgin yanıp söner. 249 test. Web yayında.
- 2026-12-08: Taksit hatırlatması: yönetici Kayıt ve ödeme ayarlarında saati (06:00-22:00) ve vadeden kaç gün önce (yok, 1-7, 10, 14) seçer. Worker saat başı çalışır, yalnız saati gelen kulübün kayıtlarını okur (reminderClubs). Kural: reminderHour 0-23, reminderDaysBefore 0-14, yalnız yönetici (557/557). 247 test, 62+38 worker. Web, kurallar, Worker yayında.
- 2026-12-08: Yarış takvimi: federasyon aralık verdiğinde (il vizesi, 1-31 Ekim gibi) yönetici/antrenör yarış günlerini seçer (5 günden uzun aralıkta gün seçici, Günleri değiştir); takvim ve sezon planı yalnız seçilen günleri kapatır. Kural: günler aralık dışına çıkamaz, aralık değişmez (552/552). 245 test, 62+38 worker. Web ve kurallar yayında.
- 2026-12-08: Tam test turu (tüm roller): indirim kodu i/İ/I eşleşme hatası düzeltildi (discountKey, 2 test); Personel/Kayıt ayarları/Öğrenciler eski başarı mesajı temizleniyor; Duyurular gönderilen bildirimi belirtiyor; yoklama raporunda saat yalnız farklı saatli derste; antrenman ders günü değilse uyarı; Seans ekle sıradaki güne geçer, telefonda seans satırı düzeni. Web yayında. 240 test, 544 kural, 62+38 worker.
- 2026-12-08: İndirim kodları, ön kayıt ödeme türleri ve taksit hatırlatması Personel ekranından yeni Kayıt ve ödeme ayarları sayfasına (/kayit-ayarlari, Kulüp menüsü) taşındı; Personel ekranı form + liste. Web yayında.
- 2026-12-08: Ders seansları: bir derste gün gün farklı saat ve aynı gün birden çok seans (sabah+akşam), tablodan seans ekle/kaldır, yoklama seans başına, rapor seans sütunlu; Gelir giderde Kalan borç kartı. Web yayında, 237 test.
- 2026-12-08: Ders formu: antrenör haftası tablosunda müsait hücreye tıklayınca gün/saat forma yazılır, antrenör eklenir (pickSlot, 3 test). Web yayında.
- 2026-12-08: Görev yetkileri tamam: athleteHead kuralı (kayıtlı antrenör yardımcıysa yazamaz) 544/544, headFor ekranda; tarayıcıda Borçlar ödeme, gelir gider süzgeci, ders tablosu, yardımcı/stajyer kısıtları denendi; MIMARI/HARITA güncel
- 2026-12-08: Görev ekran kısıtları: derece, beceri, antrenman yazma/atama yalnız baş antrenör; ders analizi kaydı (sessionAnalyses) ve görüntüleme; stajyere kronometre yok; menü gizleme; students staffIds dizini. YAYINLANMADI.
- 2026-12-08: Öğrencilerim: yorum girişi yalnız baş antrenöre (yardımcı/stajyer okur). YAYINLANMADI.
- 2026-12-08: Ders görevleri altyapısı: lessonRoles (7 test), ders formunda görev+kişi başı maaş, terfi (headCoach), öğrenci staffIds, kurallar (staffRole, yoklama, workoutHead, sessionAnalyses, debts) 542/542, Worker /ai/session baş antrenör denetimi 62/62. YAYINLANMADI.
- 2026-12-08: Yönetici menüsünden beceri/analiz/kronometre kalktı; ders açarken antrenör haftası tablosu (coachGrid); Borçlar sayfası (ders saati başına maaş, elle borç, ödeme penceresi) ve gelir gider süre süzgeci; kural testleri henüz çalışmadı
- 2026-12-08: Veli paneli (sıradaki dersler, cevap bekleyenler, son antrenman/duyurular), Sporcularım sadeleşti, menüde yeni içerik noktası (menuSeen, Scope.after, dizinler); 201 test, 518 kural testi
- 2026-12-08: Saat PDF yükleme ana sayfadan Antrenman > Antrenman değerleri sayfasına taşındı (/antrenman-degerleri, yalnız kulüp velisi)
- 2026-12-08: Resimli saat PDF'i cihazda Tesseract.js ile okunur, Worker yalnız adı silinmiş metin alır; 189 test, 59 Worker testi
- 2026-12-08: Saat verisi son inceleme düzeltmeleri: onay formunda virgüllü ondalık (parseMetricInput), Worker birimli süre ve km okuma, onay geri çekmede güncel liste (listOnce); 186 test, 59 Worker testi
- 2026-12-08: Saat verisi Task 8: Türkçe harfsiz ad silme düzeltmesi (Ayşe/Ayse) + örnek PDF betiği + MIMARI/HARITA; tarayıcıda veli onay/elle giriş/değiştir ve antrenör Performans/Ders analizi doğrulandı; 184/59/512 test
- 2026-12-08: Saat verisi Task 7: analizlere watch özeti (aiGroupPayload watchOf, Performans aiAnalysis, Worker WATCH_RULE istem cümlesi) + 2 test; 184 test, 59 Worker testi
- 2026-12-08: Saat verisi Task 6: antrenör ekranları (Antrenmanlarım N saat verisi, Ders analizi ort. nabız sütunu, Performans saat tablosu WatchHistory) + watchScope testi
- 2026-12-08: Saat verisi Task 5: veli ekranı WatchUpload.tsx (onay, PDF oku, değer düzeltme, aynı gün değiştirme, sil, onayı geri çek) + cleanMetrics testi
- 2026-12-08: Saat verisi Task 4: src/lib/watchPdf.ts (pdfjs metin, yazısızsa JPEG sayfa, ad silme, 10 MB/PDF denetimi) + worker.ts readWatch + 2 test
- 2026-12-08: Saat verisi Task 3: firestore.rules healthConsents + watchSessions (onaylı veli kendi çocuğu, antrenör kendi öğrencisi, yönetici kulübü) + 21 kural testi, 512/512
- 2026-12-08: Saat verisi Task 2: Worker /watch/read (worker/watch.js, normalizeWatch, metin mistral, resim llama-4-scout) + 4 Worker testi
- 2026-12-08: Saat verisi Task 1: src/lib/watch.ts (ad silme, resim kararı, mesafe uyarısı, 30 gün özeti) + 10 test
- 2026-12-08: Akıllı saat verisi uygulama planı: docs/superpowers/plans/2026-12-08-saat-verisi.md (8 görev)
- 2026-12-08: Akıllı saat verisi tasarım belgesi: docs/superpowers/specs/2026-12-08-saat-verisi-design.md (yapay zekâ okur + veli onaylar)
- 2026-12-07: AI antrenman önerisi bölümüne kilit katmanı: içerik gri ve soluk (bulanıklık yok), ortada kilit simgesi ve 'Bu özellik şu an geliştirilmektedir.'
- 2026-12-07: AI antrenman önerisi geçici kilitlendi (SUGGEST_LOCKED, AiWorkoutSuggest.tsx): tıklayana 'Bu özellik şu an geliştirilmektedir.' yazar, istek gitmez
- 2026-12-07: Antrenman önerisi Antrenman sayfasına taşındı: AI günlük/haftalık yapılı plan forma aktarılır, süre ders saatinden; Antrenmanlarım'da yeni güne ata ve veliden gizle/paylaş (privateLessonId). 169 test, 54 Worker, 491 kural testi geçti, build temiz
- 2026-12-07: Menü gruplandı: 7 açılır grup (Dersler ve sporcular, Antrenman, Yarış, Kulüp, Platform, İletişim, Hesap), telefonda Panel/Mesajlar/Menü; src/lib/navGroups.ts + 7 test, 164 test geçti, build temiz
- 2026-12-07: Instagram 7.12 günü kapandı: 14 DM, 2 kart, 5 Reels, 7 yorum; yanıt yok
- 2026-12-07: Instagram: Başkent Çankaya gönderisine yorum (17.49)
- 2026-12-07: Instagram: Yeşilovaspor geri takip etti, DM gönderildi (17.37); Dolphin geri takip; bugün 14 DM
- 2026-12-07: Instagram: Sportik ve Nova gönderilerine yorum; Sportik'e önceki temas nedeniyle ikinci DM atılmadı
- 2026-12-07: Instagram: Zafer Koleji, Iceman ve Alpha Swim gönderilerine yorum
- 2026-12-07: Instagram: degrade-kisauzun kartı paylaşıldı; Yeşilovaspor takip isteği
- 2026-12-07: Instagram: ODTÜ (16.26) ve Zafer Koleji (16.31) DM, Bluecoach yorum, Ankara Yüzme İl Temsilciliği takip
- 2026-12-07: Instagram: degrade-donus kartı paylaşıldı (16.19), Bluecoach DM (16.20)
- 2026-12-07: Instagram: 7.12 öğleden sonra 10 kulübe tanıtım DM'i (UA, Arenaswim, Atılım, Dolphin, Athletic Performance, Alpha Swim, Nova, Performans Akademi ve öncesi), takip ve yorum; degrade-start kartı paylaşıldı.
- 2026-12-07: Instagram: 5 özellik Reels serisi paylaşıldı (kronometre tablette, müsaitlik, antrenör, kurulum, başarı); ekranlar tam telefon/tablet ekranı, hepsi ızgaradan kaldırıldı. Orka Swim Team DM. ozellik-reels.mjs tablet ve sabit ekran desteği aldı.
- 2026-12-05: AI ve geliştirici için mimari rehber eklendi: docs/MIMARI.md (mimari, veri modeli, roller, kurallar, Worker, yayın, tasarım, değişiklik dizini); AGENTS.md ve HARITA bağlandı, DURUM'daki eski yayın satırları düzeltildi
- 2026-12-05: Beslenme de tüm rollerde 'gelişim sürecinde' ekranıyla kilitlendi; 157 test geçti, web canlıda. Yeni Android ve Windows derlemesi başlatıldı.
- 2026-12-05: Sezon planı ve market tüm kulüp rollerinde (yönetici, sekreter, antrenör, veli) 'gelişim sürecinde' ekranıyla kilitlendi; süper admin açık. 157 test geçti, web canlıda. Android ve Windows derlemesi tetiklendi.
- 2026-12-05: Uygulama analizi yazildi: docs/uygulama-analizi.md (profil sayfasi yok, bio/avatar kullanilmiyor, sporcu profili yok, menu 24 madde)
- 2026-12-05: Güncel uygulama ve menü yeniden analiz düzeltmesi canlıda. Hosting, Firestore kuralları ve Worker yayını tamamlandı; canlı HTML ve üç JS modülü yerel derlemeyle aynı, menü servisi oturumsuz istekte 401 veriyor. Worker sürümü 1ded90fb-756a-4cee-8086-6d0174c826bd.
- 2026-12-05: Menü hazırlama düğmesi başarılı önceki analizden sonra da yeniden çalışıyor; eksik antrenman, kota, servis hatası ve aynı menü sonucu açıklanıyor. 154 birim testi, Worker testleri ve 38 menü testi geçti; üretim derlemesi hazır.
- 2026-12-04: Instagram 4.12 aksam takvimi tamamlandi: 4 post + 4 Reels (Reels izgaradan kaldirildi), 5 kulube DM, SDC Yuzme Akademi deneme istedi
- 2026-12-04: Instagram 4.12 aksam: tekrar denetimi (ozellik-5/7 yerine 6/8), ozellik-mesaj Reels, ozellik-6 ve degrade-canta gonderileri; Sinop ve Balikesir'e tanitim DM; SDC Yuzme Akademi deneme istedi
- 2026-12-04: Instagram: degrade sezon, kurbagalama, kural15 paylasildi; hesap tekrar dogrulamaya dustu
- 2026-12-04: Instagram: izgara sadelestirildi (24 Reels izgaradan kaldirildi, 11 farkli tarzdaki gonderi silindi); degrade-paket.mjs ile 6 gonderi degrade tarza cevrildi
- 2026-12-04: Veli kendi sporcusunun alerjilerini Beslenme ekranından kaydedebilir; her çocuk ayrı, veli diyetisyen planına müdahale edemez. Güvenlik alan bazında sınırlandı; personel güncellemesi değişmeyen alanları ezmez. 486 kural, 36 menü ve 12 birim testi geçti. Hosting ve Firestore kuralları canlıya alındı; canlı modül doğrulandı.
- 2026-12-04: Beslenme değişiklikleri Firebase Hosting ve Cloudflare Worker üzerinden canlıya alındı. Canlı HashRouter sayfası 200, yeni beslenme modülü yerel derlemeyle birebir aynı; menü uç noktası oturumsuz isteği 401 ile reddediyor. Worker sürümü 2519aff5-acc4-4341-87f5-fe4b789cf6e7.
- 2026-12-04: Beslenme ayrı antrenör/veli ekranına taşındı; AI durumu ve menü hazırlama görünür, diyetisyen/alerji formu bağlı, yarış arası atıştırmalıkları ve onay sonrası veli yenilemesi eklendi. Bireysel yarış kayıtları menüyü etkiliyor; build, 36 menü testi ve 38 ilgili birim testi geçti.
- 2026-12-04: Instagram: dogrulama kaydi eklendi
- 2026-12-04: Instagram: hesap dogrulamaya dustu, paylasim durdu
- 2026-12-04: Instagram: mesaj ve tyf ozellik Reels'i eklendi
- 2026-12-04: Instagram: canli, ders, finans, veli Reels paylasildi; kayit guncellendi
- 2026-12-04: Instagram: canli ve ders Reels paylasildi; finans ve veli ozellik Reels'i eklendi
- 2026-12-04: Instagram: gelisim Reels paylasildi
- 2026-12-04: Instagram: grafik ve setler Reels paylasildi; gelisim ekrani duzeltildi; canli ve ders ozellik Reels'i eklendi
- 2026-12-04: Instagram: aidat, baraj, onkayit ozellik Reels'i, metre Reels ve tanitim postu paylasildi; onkayit ekranindaki localhost adresi duzeltildi
- 2026-12-03: Instagram: ozellik-reels.mjs (gercek ekranli 6 ozellik Reels), yoklama Reels, canta postu ve antrenor Reels paylasildi; yorumlar Instagram kisitlamasi nedeniyle durduruldu
- 2026-12-03: Instagram: hayalet-yaris Reels ve sozluk postu paylasildi, 35 yorum yapildi, agresif plan ve Emre 50 m sablonu (emre-50.mjs) eklendi
- 2026-12-03: Instagram: rekor Reels, 15 metre postu ve kurbagalama carousel'i paylasildi
- 2026-12-03: Kusbakisi havuz tarzinda 8 Reels (hayalet-yaris, havuz-reels), 4 post ve 2 carousel (gonderi-paket) uretildi; paylasilmadi
- 2026-12-03: Instagram: 4 uygulama tanitim Reels'i paylasildi (tanitim-5.mjs), on kayit paylasilmadi; kullanici tarzi begenmedi
- 2026-12-03: Instagram: Emre Sakçı 'Pekin'den gümüş' 5 karelik 4:5 carousel paylaşıldı (scripts/tanitim/gumus-carousel.mjs)
- 2026-12-03: Emre Sakçı gümüş Reels'i kullanıcı isteğiyle Instagram'dan silindi
- 2026-12-03: Instagram: 'Pekin'den gümüş' Reels paylaşıldı (Emre Sakçı 100 m kurbağalama 55,78, scripts/tanitim/gumus-reels.mjs). Kaynaklar SwimSwam ve Olympics.com programı
- 2026-12-03: 'Yüzme ucuz spor' Reels dosyaları kullanıcı isteğiyle silindi (mayo-reels.mjs, mayo-ses.py, video ve ses kayıtları)
- 2026-12-03: 'Yüzme ucuz spor' Reels içeriği kullanıcı isteğiyle bırakıldı; Market fiyatı bekleyen görev kaldırıldı
- 2026-12-03: 'Yüzme ucuz spor' animasyon Reels'ine Türkçe seslendirme eklendi (scripts/tanitim/mayo-ses.py, edge-tts): arkadaş, yüzücü velisi ve diğer veli konuşuyor, ağızlar sesin yüksekliğine göre oynuyor, 'Alt tarafı…' yankısı, altyazılar ses süresine göre
- 2026-12-03: Sesli 35 saniyelik animasyon Reels tamamlandı: animasyon-reels.mjs, üç karakter, Türkçe seslendirme, gerçek ürün fotoğrafları, 03.12.2026 doğrulanan fiyatlar ve temsili market sahnesi. Çıktı: tanitim-videolari/sosyal-medya/yukleme/Kulvar360-Animasyon-Reels.mp4; 1080x1920, 24fps. Instagram yayını yapılmadı.
- 2026-12-03: 'Yüzme ucuz spor' Reels'i tamamen çizim animasyona çevrildi (scripts/tanitim/mayo-reels.mjs): üç karakter, bekleme alanı, kamera yakınlaşmaları, ağız ve tepki hareketleri, çizim ürün kartları, toplam sayacı, Market telefon ekranı, kasa sesi, ortam sesi ve müzik. 30 sn
- 2026-12-03: 'Alt tarafı bir mayo' Reels grafik bölümü hazırlandı (scripts/tanitim/mayo-reels.mjs): sezon fişi, 54.989,50 TL toplam, 'Ucuz?' ve Kulvar360 Market son karesi. Kısa el ilanı seçenekleri (el-ilani-kisa.mjs) de eklendi
- 2026-12-03: 'Her kulvarın bir hedefi var / Her hedefin bir kulvarı var' A5 el ilanı hazırlandı (scripts/tanitim/el-ilani-hedef.mjs, output/pdf/Kulvar360-Her-Kulvarin-Hedefi-A5.pdf). Havuz yukarıdan, 4 kulvarda sporcu, veli, antrenör ve kulüp hedefi, 5. kulvar boş ve QR dokunma panelinde; QR üç boyutta çözümlendi, değerler örnek
- 2026-12-03: Kulüpteki rollerden oluşan bir rakamı ile Instagram el afişi hazırlandı
- 2026-12-03: Her kulvarın hedefi farklı temalı Instagram el afişi hazırlandı
- 2026-12-03: Kısa metinli 'Kolda değil, cepte.' A5 el ilanı hazırlandı (scripts/tanitim/el-ilani-kol.mjs, output/pdf/Kulvar360-Kolda-Degil-Cepte-A5.pdf). Kola yazılan seri-kulvar fikri, tek başlık ve Instagram QR'ı (üç boyutta çözümlenerek doğrulandı). Kalem yazı tipi Permanent Marker (Apache 2.0) yerel kaynak klasöründe
- 2026-12-03: Mayo bir kişilik temalı tek yüzlü Instagram el afişi hazırlandı
- 2026-12-03: Cebindeki yüzme kulübü temalı tek yüzlü Instagram el afişi hazırlandı
- 2026-12-03: Herkese bir kulvar: sporcu, veli, antrenör ve kulüp yöneticisine yönelik çift yüzlü A5 el ilanı hazırlandı (scripts/tanitim/el-ilani.mjs, output/pdf/Kulvar360-Herkese-Kulvar-A5.pdf). Yalnız canlıdaki özellikler, demo ekranı örnek verili, QR Instagram profilini açıyor (çözümlenerek doğrulandı)
- 2026-12-03: Instagram profiline yönlendiren tek yüzlü A5 yarış el afişi hazırlandı
- 2026-12-03: Doldurulabilir yarış kartı ve altı panelli A4 Havuz Kenarı kulüp tanıtımı hazırlandı
- 2026-12-03: Performans analizi, antrenman üretimi ve yarış beslenmesini anlatan görselli A5 afiş hazırlandı
- 2026-12-03: Yarış, sezon planı ve kulüp yönetimini anlatan çift yüzlü A5 tanıtım afişi hazırlandı
- 2026-12-03: Yarışta dağıtım için QR kodlu tek yüz A5 Kulvar360 afişi hazırlandı
- 2026-12-02: Veliye çocuk bazında aylık antrenman günleri ve tam yoklama geçmişi eklendi
- 2026-12-02: Bireysel sporcu ve antrenör paketleri, satış onayı, özel öğrenci takibi ve aylık veli hedefi eklendi
- 2026-12-02: Veli sezon ekranı ve antrenör onaylı menüler güncel ana sürüme birleştirildi
- 2026-12-01: 'Yarış sabahı veli grubu' Reels'i paylaşıldı ve profilde doğrulandı (DgaxGYdzxo-, 19 gönderi, 32 takipçi)
- 2026-12-01: Instagram analizi yazıldı: 23.58 Reels'i 51 paylaşım ve 10 takiple açık ara en iyi sonuç, takipçi 31
- 2026-12-01: Film serisinin 2. bölümü 'Aidat günü finali' Instagram'da paylaşıldı ve doğrulandı (Dgae_RUzxOD). 5 kulüp mesajsız takip edildi, yeni mesaj gönderilmedi
- 2026-12-01: Yarış filmi 1 Aralık'ta 9 yeni kulüp hesabına tek tek gönderildi (Kayseri ile günlük sınır 10). Tekirdağ Yüzme Kulübü mesaj isteklerini kabul etmiyor
- 2026-12-01: Yarış filmi yalnız Kayseri Su Sporları'na gönderildi. 200-300 kulübe toplu gönderim spam olacağı için yapılmadı
- 2026-12-01: Instagram: 'Yüzme tarihinin en garip finali' karakterli tanıtım filmi paylaşıldı ve profilde doğrulandı (DgaabsrzUi-, 17 gönderi, 30 takipçi). İlk izlenmeler ve profil notu docs/instagram-veri-plani.md içinde
- 2026-12-01: Instagram: 'Kulübün bu listede mi?' kaydırmalı gönderisi paylaşıldı ve profilde doğrulandı (DgaWEYVjfiC, 20 gönderi, 24 takipçi). 245 satırlık liste TYF duyurusundan; kulüplere mesaj gönderilmedi
- 2026-12-01: Instagram: 'Yüzme kulübü grubu, saat 23.58' uygulama tanıtım Reels'i paylaşıldı ve profilde doğrulandı (DgaT3QkztvK). Ekranlar kurgusal demo verisiyle çekildi
- 2026-12-01: Instagram: üç yeni Reels (veli mizahı, Kim kazandı, son set) paylaşıldı ve profilde doğrulandı, biyografi yenilendi. Dört kulübün takip durumu docs/instagram-veri-plani.md içinde (telefon numarası yok)
- 2026-12-01: Instagram: 'Dünya rekorunu gerçek sürede izle' Reels'i ve 'Altınla gümüş arası 0,06 saniye' gönderisi paylaşıldı, profilde doğrulandı. Yeni içerik yönü ve takvim docs/instagram-veri-plani.md içinde. Eski günlük görev açık, kullanıcı durdurmalı
- 2026-12-01: YEREL DAL veli-sayfasi, YAYINDA DEĞİL. Veli sezon sayfası sadeleşti. Antrenman kaydedilince menü hazırlanıyor, antrenör gerekçeyi görüp onaylıyor, veli yalnız bugünün onaylı ve güncel menüsünü görüyor. Alerji ve diyetisyen planı rızayla antrenör veya yöneticide; hedef, yük, lisans ve evrak kulüpte; telafi kapalı. 151 birim, 50 Worker, 35 menü, 456 kural ve sezon eşitleme testi geçti. Antrenör, veli, yönetici ve sekreter 375 pikselde yerelde denendi; yapay zekâ yanıtı taklitti. Demo aracı yeni düzene geçti (448 kayıt, ikinci çalıştırma 0), canlıda çalıştırılmadı. Gerçek yapay zekâ, canlı hesaplar ve APK/exe denenmedi. Yayın ayrı onay ister; önce etkin telafi randevuları kontrol edilir. Eski APK/exe güncellenene kadar onaysız menü gösterir
- 2026-12-01: Veli sayfası tasarımı onaylandı, 7 görevlik uygulama planı yazıldı (docs/superpowers/plans/2026-12-01-veli-sayfasi.md). Uygulama kodu değişmedi
- 2026-12-01: Veli sayfası ve onaylı menü tasarımı yazıldı, kullanıcı onayı bekliyor (docs/superpowers/specs/2026-12-01-veli-sayfasi-design.md). Kod değişmedi. Demo aracı canlıda hiç veri yazmadan kapatıldı
- 2026-12-01: Makale dizini canlıda yenilendi: 46613280470 numaralı iş başarılı, 31 lisansı doğrulanmış çalışma, günlükte 'Anlam vektörleri hazır.' satırı var. Set taslağı canlı hesapla denenmedi
- 2026-12-01: Demo kulübüne yeni özelliklerin örnek verisini ekleyen araç (scripts/demo-ozellikler.mjs). Yalnız eksik kayıtları yazar. Emülatörde 451 kayıt ekledi, ikinci çalıştırmada hiçbir kayıt değişmedi, yanlış kulüpte yazmadan durdu. Antrenör ve veli ekranları yerelde denendi. Canlıda henüz çalıştırılmadı
- 2026-12-01: Sezon planı eksikleri web ve Worker'da yayında (Worker 6e4a847f, önceki 19884727). APK ve exe surum-2026-12-01-sezon sürümünde, özetleri ve CI açılışları doğrulandı. Kontrol edilen APK'ların imzaları farklı, eski APK'nın üzerine kurulmaz. 123 birim, 50 Worker, kural ve eşitleme testleri geçti. Makale işi Europe PMC yavaşlığında 30 dakikada iptal oldu, sınır 90 dakikaya çıkarıldı. Wrangler oturumu yalnız uygulamanın Terminal panelinde çalışıyor
- 2026-12-01: YEREL DAL sezon-eksikleri, YAYINDA DEĞİL. Eklenenler: kuvvet ve esneklik kara bölümleri, beş tür yarışa özgü set, branşa göre kara ısınması, besinden tuz, dönemlere göre psikoloji ipuçları, bge-m3 anlam araması (seasonVectors, 8 makalelik parçalar, hata olursa kelime araması), 29 makale. 123 birim, 50 Worker, 397 kural ve eşitleme testi geçti. Gerçek yapay zekâ denenmedi (yerel workerd açılmıyor). Çocuklara otomatik kalori kısıtlaması ve karbonhidrat yüklemesi bilerek yok; kullanıcının 4/4 koşulu bu yüzden karar bekliyor
- 2026-12-01: YEREL DAL sezon-eksikleri, YAYINDA DEĞİL. Otomatik setlere gerekçe ve kaynak, antrenman listelerinde açıklama, USRPT kaynağı, düşük lifli yarış menüsü, dinlenme günü menüsü, ekranla aynı yapay zekâ menüsü, ileri tarihli yarış gününde doğru saat, 30 gün kala lisans uyarısı. 122 birim, 49 Worker ve eşitleme testi geçti; kural dosyası değişmedi. Yayın sırası Worker, web, push, APK/exe, sezon-yayinlari.yml
- 2026-12-01: Türkiye ilk 100 canlı geçişi doğrulandı: 86 yarış, 838 kategori, 1686/1749 kaynak, 0 hata; geçiş boyunca eski yayın korundu. APK ve exe surum-2026-12-01-ilk100 sürümünde, özetleri ve açılışları doğrulandı
- 2026-12-01: Türkiye ilk 100 tamamlandı, kurallar, Worker ve web yayında: doğum yılına göre gruplar, girişte tekil kontrol ve 30 dakika sınırı, adsız listeler, değişmeyen PDF'in indirilmemesi, %20 azalma ve boş veri koruması, resmî takvimden havuz boyu. TYF okuyucu: eski sütun düzeni, bayraklar, (Fd)/(Tk) kısaltmaları, diskalifiye notu ve süreleri, uzun yarış blokları. 1.611 PDF'te tam denetim: 46.100 resmî bireysel sıra ve 67.466 derece doğrulandı. 119 birim, 48 Worker, 395 kural ve sezon eşitleme testi geçti
- 2026-11-30: Sezon yayın taraması Europe PMC yavaşlığında geçici hataları üç kez yeniden dener, görev sınırı 30 dakika
- 2026-11-30: Sezon planı tamamlandı ve web, kurallar, Worker yayında: çok branşlı yarış ısınması, öğün planı, kişisel yük günlüğü, telafi randevusu, takvime bağlı antrenman eşitlemesi. Eşitleme 14 günlük pencereyle çalışır (ücretsiz Worker işlemci sınırı), veli listesinde bugünkü ders önce ve setler birleşik, antrenör değişince eski telafiyi yönetici iptal eder, eşitleme gecikirse doğru mesaj çıkar. 108 birim, 47 Worker, 388 kural ve eşitleme testi geçti; antrenör ve veli emülatörde denendi, yönetici ekranı elle denenmedi
- 2026-11-30: Instagram: Türkiye Finali dört günün birincileri gönderisi hazır, PAYLAŞILMADI (Claude in Chrome bağlı değil). 42 TYF sonuç PDF'i, 71 birincilik, 23 kulüp, 8 görsel (scripts/tanitim/final-genel.mjs, final-genel-veri.json; sporcu adı yok). Paylaşmadan önce kulüp hesapları profilden doğrulanmalı. Çalışma kopyasındaki sezon değişiklikleri başka bir çalışmaya aittir, bu kayda alınmadı.
- 2026-11-29: Sezon setleri, ölçülen tempo, kademeli yük, yarış kimliği ve branş hedefleri eklendi
- 2026-11-29: Sezon planı yayında; günlük tarama, 25 CC BY makale ve Android/Windows sürüm dosyaları doğrulandı
- 2026-11-29: Uygun makalelerin yöntem paragrafı araştırma bağlamına eklendi
- 2026-11-29: Set taslaklarının dayanağı yayındaki numaralı cümleden doğrulandı ve canlı modelle sınandı
- 2026-11-29: Sezon planı, kaynaklı set üretimi ve aile hazırlık ekranı eklendi
- 2026-11-28: Web, kurallar ve Worker yayında. Canlı denemede dört turda 82 PDF/tur kontrol edildi. Antrenör, yönetici ve veli kişisel sırası emülatörde doğrulandı; 350 kural testi geçti. Android ve Windows açılış testi ve surum-2026-11-28-siralama paket özetleri doğrulandı.
- 2026-11-28: Sıralama: dakikalık TYF PDF içerik denetimi, düzeltilen ve kaldırılan dereceler için yeniden hesaplama; antrenör ve kulüp yöneticisine yetkili sporcu sıralama menüsü.
- 2026-11-27: Türkiye sıralaması yayında. Son aktarımda 1617 kaynaktan 1326'sı derece verdi, 79 kategori. 95 birim, 349 kural, 45 Worker testi. Android ve Windows açılış testleri ve surum-2026-11-27-siralama paket özetleri doğrulandı.
- 2026-11-27: İki federasyon sporcusuna uyan maskeli canlı sonuç ayrı sporcu sayılmaz ve profile atanmaz. 95 test geçti.
- 2026-11-27: Sıra numarası basılmayan TYF toplu sonuçlarında bayrak satırları da okunuyor; Niğde PDF'inde 78 takım derecesi doğrulandı.
- 2026-11-27: TYF sıralamasının kaynak arşivi istemciye kapalı Firestore alanına alındı. GitHub sonuç önbelleği kaldırıldı.
- 2026-11-27: Türkiye sıralaması: TYF canlı ve toplu sonuçlarından yıllık bireysel ve bayrak listeleri; tam tablo sistem sahibine, kişisel sıra ebeveyne özel. 94 birim, 348 kural, 45 Worker testi geçti.
- 2026-11-27: Yakınlaştırmalı Android APK ve Windows EXE b25c37d kaydından üretildi, iki açılış testi geçti. surum-2026-11-27-yakinlastirma sürümü yayımlandı; yerel dosyalar ile sürüm SHA-256 özetleri eşleşti.
- 2026-11-27: Canlı sonuçlarda iki parmakla yakınlaştırma web üzerinde yayınlandı; canlı JavaScript dosyası yerel derlemeyle birebir doğrulandı.
- 2026-11-27: Canlı sonuç ve start listesi PDF'lerinde iki parmakla yakınlaştırma ve uzaklaştırma eklendi; dokunma benzetimi, 90 test ve derleme geçti.
- 2026-11-27: Instagram: Turkiye Finali sampiyonlari gonderisi silindi, yeni tasarimla (8 gorsel: kapak, altin kursusu, kiz/erkek 11-12 yas kartlari, bayrak, kapanis) yeniden paylasildi; 15 kulup resmi hesabi aciklamada etiketli
- 2026-11-27: Instagram: Turkiye Finali 1-2. gun sampiyonlari kaydirmali gonderi paylasildi (scripts/tanitim/final-sampiyonlar.mjs; TYF resmi sonuc PDF'lerinden 39 altin, kulup siralamasi, 11-12 yas oldugu icin sporcu adi yok; PDF'lerde rekor isareti yok)
- 2026-11-27: Instagram buyume: Turkiye Finali Reels'i uretildi ve paylasildi (scripts/tanitim/final-reels.mjs, 15 sn, konum Ankara, #turkiyefinali), TYF gonderisine tebrik yorumu, telefondan paylasim icin 2 hikaye gorseli (tanitim-videolari/sosyal-medya/hikaye)
- 2026-11-27: Instagram: 27 Kas yeni tanitim gonderisi paylasildi (profilde 11 gonderi). Kayseri Su Sporlari yanit verdi: musabakadalar, donunce iletisime gececekler
- 2026-11-27: Surum surum-2026-11-27 yayinlandi (commit 9d81e12): Android APK + Windows exe GitHub surumunde, yerel kopya tanitim-videolari/uygulamalar/2026-11-27
- 2026-11-27: Veri dinleyicisi izin hatasinda kalici bos kalmiyor: hesap yeni acildiginda veya hesap degistirildiginde yetki gec ulasirsa 1,5 / 4 / 10 sn sonra yeniden baglanir, sayfa kapaninca durur (emulatorde denendi). Web yayinda
- 2026-11-26: Veliye aylik rapor: Sporcularim ekraninda her cocuk icin Aylik rapor (son 6 ay secilir, varsayilan gecen ay): devam orani (izinli haric), ayin en iyi dereceleri ve onceki en iyiye gore fark (yaris/antrenman ayri), beceri karnesi ve siradaki hedef, antrenor yorumlari, odenen/kalan/geciken; Turkce PDF indirme. Worker her ayin 1'inde 09:00'da veliye 'Ekim 2026 aylik raporu hazir' bildirimi yazar (tek kimlik, tekrar gitmez). 90 birim, 45 Worker testi; web ve Worker yayinda
- 2026-11-26: Taksit hatirlatma: Worker her sabah 09:00 (TR) vadeye 1-3 gun kala, vade gunu, 1-6 ve 7-30 gun gecikmede veliye birer kez bildirim yazar (sabit kimlik, tekrar gitmez) ve kapali uygulamaya iceriksiz uyari gonderir; kulup Personel ve kayit ayarlarindan kapatabilir (reminderOff). Ogrenciler ekraninda Odeme durumu suzgeci (Gecikenler / 7 gun icinde), geciken ozet satiri ve elle Hatirlat dugmesi. 86 birim, 44 Worker, 337 kural testi; web, kurallar ve Worker yayinda
- 2026-11-26: Tum platformlar kaydedildi: web yayinda, GitHub surumu surum-2026-11-26 (Android APK + Windows exe, commit 5f98af3), yerel kopya tanitim-videolari/uygulamalar/2026-11-26
- 2026-11-26: Kulup ayarlari egitim modelleri: bilgi kutucuklari kaldirildi; model adinda ture gore koyu gri ornek metin, ogrenci sayisi bos baslar ve ornek sayi gosterir; denetim: bos/uzun/ayni ad, yalniz rakam, 1-100 tam sayi, cift tiklama ve kayit hatasi mesaji; duzenlemede ayni kurallar. Web yayinda
- 2026-11-26: Canli sonuclar: yaris sonucuna basinca dogrudan TYF resmi listesi (PDF) gosterilir; uygulamanin kendi urettigi tablo, arama, Yalniz kulubum ve Resmi liste/Tabloya don dugmesi kaldirildi; PDF telefonda daha net cizilir. Web yayinda
- 2026-11-26: Instagram haftalik paket basladi: biyografi guncellendi, 10 yeni kulube onayli deneme mesaji, 13 resmi hesap takip edildi (TYF dahil), gunluk 19:00 paylasim gorevi kuruldu; Heybeliada sunum istedi
- 2026-11-26: Tasarim gecisleri (typeset, layout, colorize, polish): baslik ustu etiketler kaldirildi, bilgi tasiyanlar basligin altina (page-meta); govde 16px, yazi olcegi 12/13/14/15/16/18/28, h3 tanimli, agirlik en cok 600; bosluklar 4px duzeninde, kose yaricaplari tek olcekte; yan serit vurgular tam kenarlikla; beyaz yazili dolu zeminler 4.5:1 (danger/ok-fill), acik temada odak rengi koyu camgobegi, yoklama secimleri anlam renginde ton. 82 test gecti, web yayinda
- 2026-11-26: Sosyal medya kiti yeni duz logo ve uygulamayla ayni sade tasarimla yeniden uretildi (kit.mjs, motor.mjs logoSvg duz); Instagram profil fotografi yeni logoyla degisti; haftalik paket taslagi docs/sosyal-medya-haftalik-paket.md
- 2026-11-26: Tasarim yenilendi (unslop): duz yeni logo ve tum ikonlar, IBM Plex Sans/Mono yazi tipleri (pakete gomulu), notr koyu/acik palet tek camgobegi vurgu, parlama/gradyan/bulaniklik kaldirildi, menude sakin secili durum, rakamlar mono, rozetler etiket, panel basligi gunun tarihi, tanitimda kulvar ve canli sonuc karti. Duzen ve islevler ayni; 82 test gecti, web yayinda
- 2026-11-26: Gorsel iyilestirme (yalniz styles.css): yeni token'lar (--field, --line-strong, --label, --accent-soft, --radius*, --shadow-*), acik temada beyaz form alanlari ve guclu kenarlik, kartlara olculu golge; menude secili sayfa dolu vurgu yerine yumusak ton (ana eylem one cikar); govde satir yuksekligi 1.5, sabit baslik olcegi (h1 1.75/1.5rem, h2 1.125rem), etiketler daha okunur; buton/alan hover-active-focus-hata durumlari, tablo basligi ve satir vurgusu, secim/imlec/kaydirma cubugu marka renginde. Yerlesim, kirilim, bosluk olculeri degismedi. 82 test gecti, web yayinda
- 2026-11-26: 26 kulubun resmi Instagram hesabina deneme programi mesaji gonderildi (kullanici onayli metin); liste docs/sosyal-medya-profili.md
- 2026-11-26: 6 yeni ozellik: (1) kulup acilis rehberi: yonetici panelinde kurulum adimlari ve siradaki isin dugmesi (or. Ilk dersi olustur), sistem sahibinde Kurulum sutunu ve siralamasi; (2) Donem dolulugu ekrani (/doluluk): mevcut, donemi biten, devam/ayrilacak/yanitsiz, bekleyen basvuru, degerlendirme; veliye 45 gun kala devam sorusu (renewals); (3) taksit makbuzu PDF ve duzeltme gecmisi: tahsilat/duzeltme/iptal gerekceyle, kim yaptiysa sona eklenir, kural silmeyi engeller, veliye odeme bildirimi; (4) yuzme beceri karnesi (/beceri, skillCards) 15 beceri 3 duzey, veli ekraninda ozet; (5) TYF start listesinden yaris gunu programi (/yaris-gunu): seri/kulvar, bulusma, veli katilim onayi ayri; (6) yarisa ozel duyuru (raceDayId). 334 kural, 82 birim, 43 Worker testi; web ve kurallar yayinda
- 2026-11-26: Canli sonuclar: yalniz bugun suren yarislar listelenir, son 2 saatte sonuc/start listesi gelenler Canli etiketiyle en ustte. Ara sureler (lap): canli sonuc PDF'i (satira yayilan blok ve kirilan ara sure duzeltildi, 200m+ derece okunmuyordu), toplu sonuc PDF'inin iki bicimi okunur; toplam sure olarak lapsMs + lapEvery kaydedilir, dereceyle tutarsizsa yazilmaz. Worker diziyi denetler ve yazar, ayni derecede ara suresi eksik kayit tamamlanir; PARSER_VERSION 3 ile eski dosyalar yeniden taranir. Performans ekraninda brans bazli Yaris ara sureleri tablosu (en hizli/yavas bolum). 78 birim, 43 Worker testi gecti; web ve Worker yayinda
- 2026-11-26: Giris sayfasi kartlarindaki bulaniklik (backdrop-filter) kaldirildi; Android test emulatoru bu efektle cokuyordu. Yari saydam gorunum kaldi
- 2026-11-26: Duzenleme 2. kisim: 1 kredi = 1 TL (oran alani kalkti, paket ve urun fiyati otomatik, bozdurma kuralda kontrol), sosyal: yorum silme, onayli gonderi silme, engelleme (kuralda yorum engeli), ilgilenmiyorum ve icerik turu tercihi, super admin moderasyonu; mesajlar: geri alma, basa sabitleme, toplu mesaj, antrenor/yonetici/sekreter grup olusturma, alfabetik kisi listesi, en fazla 3 kisi onerisi; super admin kulup tablosu siralama; personel duzenleme ve e-posta dogrulama; sube/model duzenleme, 7 model turu ve aciklamalari; ders saatlerinde on kosul yonlendirmesi; onemli islemlerde onay penceresi. 296 kural, 74 birim, 42 Worker testi gecti; web ve kurallar yayinda
- 2026-11-26: Duzenleme 1. kisim: giris sayfasina Guvenlik, Hakkimizda, SSS ve destek e-postasi (super admin tasarimdan girer); kartlara hafif cam gorunumu. Sol alttaki etiket/tema/bildirim/cikis kaldirildi, Ayarlar sayfasi (hesap bilgileri, tema, bildirim, sifre degistirme, destek, onayli cikis). Tum sifre alanlarina goster/gizle dugmesi. Gecici sifreyle acilan personele kapatilabilir sifre degistirme onerisi. Kurallar: tempPassword alani, yonetici personel adi/rolunu duzenleyebilir
- 2026-11-26: Yaris takvimi: TYF 2026-2027 faaliyet takvimi PDF'i okunuyor (28 yaris, 10 yurt ici), gunde 4 kez barajlar.yml ile Worker /calendar/publish uzerinden tyfCalendar/current belgesine yaziliyor. Yonetici ve antrenor /takvim ekraninda yarislari kulup takvimine ekler (clubRaces), ayni kulubun velisi ay gorunumu ve listede gorur. Kurallar: yalniz admin/antrenor ekler-cikarir, baska kulup goremez (266 kural, 74 birim, 42 Worker testi). Web, kurallar ve Worker yayinda
- 2026-11-26: Canli sonuclar anlik: Worker artik dakikada bir TYF'yi tarar (Canli Sonuclar baglantisi, tarihi yaklasan yarislar, en yeni numaralar, geriye dogru tarama). 2026'da acik 63 canli sonuc sayfasi bulundu ve hepsi uygulamaya alindi, bugun suren 7 yaris canli. Surum artik start listelerini de izler, ozet tek belgede (tyfIndex/meets) tutulur, Firestore okuma hakki korunur. Sonuc PDF isi 2 saatte bir, baraj isi gunde 4 kez. 40 Worker, 70 birim testi gecti
- 2026-11-26: Canli sonuc hatasi duzeltildi: Worker yeni yarislari ararken acilmamis yarislar 12 deneme hakkini dolduruyor, suren UGL Turkiye Finali (1005890) hic denenmiyordu. TYF sayfasindaki dogrudan canli sonuc baglantisi artik once denenir, kalanlar her turda kaydirilir; aktif yaris sorgusu bitis tarihine gore siralanir. Worker yayinlandi, 39 Worker testi gecti
- 2026-11-25: Instagram: duzeltilmis Kulupler Arasi Kisa Kulvar baraj gonderisi (tam yaris adi, notsuz) ve 26-29 Kasim Arena 11-12 Yas UGL Turkiye Finali katilim barajlari (25 m ve 50 m, TYF reglamani Revize 03.11.2026) paylasildi; profilde 11 gonderi
- 2026-11-25: Demo kulup kurulum araci (scripts/demo-kulup.mjs): 4 personel, 8 veli, 16 ogrenci, 4 ders, taksitler, yoklama, antrenman ve yaris dereceleri, yorum, antrenman, duyuru, gider, maas, ders grubu mesajlari; her kayit ilgili rolun hesabiyla yazilir, emulatorde dogrulandi. Performans analizinde stil adlari Turkce yazildi, web yayinlandi
- 2026-11-25: TYF baraj gonderisi duzeltildi: yildizli not kaldirildi, yarisin tam adi yazildi (Turkiye Sportive Kulupler Arasi Kisa Kulvar Yildiz, Genc ve Acik Yas Yuzme Sampiyonasi)
- 2026-11-25: Instagram 2. tur: 9 ozellik gorseli uretildi (icerik.mjs), tum videolarin 10 MB alti kopyalari hazir. Deneme programi, veli 1, TYF barajlari, antrenor 2 paylasildi; profilde 7 gonderi
- 2026-11-25: Instagram isletme hesabina cevrildi. Bu haftanin icerik paketi uretildi: deneme programi, TYF Kulupler Arasi Kisa Kulvar barajlari, veli kontrol listesi, antrenor ipuclari (scripts/tanitim/icerik.mjs). 11 yuzme kulubu hesabi bulundu, mesaj taslagi hazir
- 2026-11-25: Instagram @kulvar.360 kuruldu: profil fotografi ve biyografi; tanitim gorseli, yonetici ve antrenor Reels videolari kullanici onayiyla paylasildi (3 gonderi). Kayit docs/sosyal-medya-profili.md
- 2026-11-25: Sosyal medya kullanici adi kulvar360app secildi (Instagram'da kulvar360 Kahramanmarasta bir yuzme dersi hesabina ait). Instagram, TikTok ve YouTube kayit sayfalari uygulama ici tarayicida acildi
- 2026-11-25: Sosyal medya kiti: profil fotografi, YouTube, Facebook, X ve LinkedIn kapaklari, tanitim gonderisi ve hikaye gorseli (scripts/tanitim/kit.mjs), profil aciklamalari ve 5 haftalik paylasim takvimi docs/sosyal-medya-profili.md
- 2026-11-25: Yoneticinin elle yaris derecesi girisi kaldirildi, kurallar elle yaris derecesini reddeder (yalniz TYF kaynakli). Super admin icin Sonuc yukle ekrani: TYF toplu sonuc PDF'i yuklenir, adi, dogum yili, cinsiyeti ve kulubu tutan sporculara yaris derecesi yazilir. Nigde ornek PDF'iyle emulatorde denendi: 8 derece 2 kulube dogru yazildi, ikinci yuklemede tekrar yazmadi. 70 test, 249 kural, 37 Worker testi gecti
- 2026-11-25: Elle TYF sonuc aktarim ekrani (TYF aktarim menusu) kaldirildi; yaris dereceleri artik TYF Sonuclar sayfasindan her sabah otomatik gelir. 69 test, 37 Worker testi gecti, web yayinlandi
- 2026-11-25: Kulup ayrimi icin 56 yeni kural testi: baska kulubun yoneticisi 17 kulube ozel kaydi okuyamaz, 16 listeyi goremez, 19 tureden kayit ekleyemez, kulup ayarlarini degistiremez. 244/244 kural testi gecti
- 2026-11-25: Yeni APK ve Windows programi uretildi: kulube ozel duyurular, canli sonuclarda sonuc ve start listesi gecisi. TYF Sonuclari isi canlida calisti: 15 dosyanin 13'u okundu, 2'si taranmis goruntu
- 2026-11-25: Kulup ayrimi: duyurular yalniz kendi kulubune gider ve okunur (kural, ekran ve telefon bildirimi). TYF Yuzme/Sonuclar sayfasindaki toplu sonuc PDF'leri her gun GitHub isinde okunur, kulup sporcularinin yaris dereceleri kendiliginden kaydedilir. Canli sonuclarda sonuc ve start listesi ayri sekmeyle gosterilir. 68 test, 188 kural, 37 Worker testi gecti; kurallar, site ve Worker yayinlandi
- 2026-11-25: Sosyal medya serisi (13 dikey video, her birinde ayni rolun iki ozelligi, paylasim metinleri docs/sosyal-medya-paylasimlari.md) ve Turkiye Sampiyonasi icin 1 dakikalik yatay reklam filmi (karekodlu kapanis) uretildi. Android alt menu gezinme tuslarinin ustune alindi, cikis dugmesi duzeltildi; web yayinlandi, yeni APK ve exe CI'da uretildi
- 2026-11-25: Tanitim videolarindan sistem sahibi ve yoneticinin yaris derecesi sahnesi cikarildi. Rol videolari rol adiyla acilir, her rolun kendi rengi, vurusa gore gecisler, isik ve halka efektleri, hikaye cubugu var; muzikte 808 bas, drop oncesi sessizlik ve vokal kesitler eklendi. Turkce buyuk harfler duzeltildi
- 2026-11-25: Tanitim videolarindaki butun yazilar duzgun Turkceyle yeniden yazildi, her sahneye aciklama satiri eklendi, seslendirme kaldirildi. Ana film (4:39) ve yonetici, sekreter, antrenor, veli videolari uretildi. Ekran yazilari docs/tanitim-metinleri.md
- 2026-11-24: Kulvar360 logosu uygulama simgesi oldu: site, sekme simgesi, telefona kurulan web uygulamasi, bildirim, Android uyarlanabilir simge ve Windows program simgesi. Simgeler scripts/ikon-uret.mjs ile uretilir
- 2026-11-24: Uygulamanin adi Kulvar360 yapildi: site basligi, giris ve tanitim ekrani, telefona kurulan web uygulamasi, Android ve Windows paket adi. Uygulama kimligi ve site adresi degismedi. 60 test gecti, web yayinlandi
- 2026-11-24: Marka adi Kulvar360 secildi: film, 5 rol videosu ve seslendirme metinleri yeni adla uretildi
- 2026-11-24: Tanitim filminde sahne gecis parlamasi yumusatildi, film yeniden uretildi (3:44)
- 2026-11-24: Tanitim videolari yeniden uretildi: cihaz cerceveli (telefon, tablet, dizustu) hareketli sahneler, projeye ozgu telifsiz enerjik muzik, seslendirmesiz. Seslendirme metinleri sureleriyle docs/seslendirme-metinleri.md icinde, her video icin altyazi dosyasi
- 2026-11-24: Antrenor icin Ders analizi eklendi: aktif ders saatindeki sporcularin stil bazli guclu ve eksik yonleri yaris ve antrenman derecelerine gore, yapay zeka grup analizi ve gunluk haftalik aylik program onerisi, programlar kaydedilir. 183 kural, 60 test, 33 Worker testi gecti, yayinlandi
- 2026-11-24: Tum roller 168 sayfa, form ve dugme denetiminden gecti. Baraj sayfasi bos acilma hatasi duzeltildi, tanitim filmi ve 5 rol videosu uretildi, son surum yayinlandi. 173 kural, 56 test, 30 Worker testi gecti
- 2026-11-24: Karanlik ve aydinlik mod eklendi, cihaz ayarini izler, secim saklanir. Tum sayfalar iki temada kontrast testinden gecti
- 2026-11-24: Canli sonuc gercek Worker'da duzeltildi: TYF cekimi yonlendirme hatasi giderildi, yeni yarislar 30 dakikada bir, aktif yarislar dakikada bir kontrol edilir, admin acikken dereceler otomatik islenir
- 2026-11-24: Antrenor yapilan yorumlari gorur, sosyal paylasim hata mesajlari ve fotograf kucultme duzeltildi, barajlar her gun TYF sayfasindan otomatik guncellenir. 173 kural, 55 test, 30 Worker testi gecti
- 2026-11-24: Kronometre kontrolune canli kulvar panosu, sonraki cikis ve bitis saati, dokunma kilidi ve kulvar basina cikis sesi eklendi. Iki cihazla denendi, 53 test gecti
- 2026-11-24: Telefon alt menusundeki kaydirma cubugu kaldirildi, deneme sunucusu suresi uzatildi
- 2026-11-24: Yoklama telefon tarih ve saatine baglandi: ders disinda Suan dersiniz gorunmuyor, ders saatinde otomatik acilir, altta kaydet. Rapor ogrenci sayfasinda 1. 2. ders tablosu ve Yoklama girilmedi. 52 test gecti
- 2026-11-24: Canli sonuclar uygulama icine alindi: TYF yarislari otomatik bulunur, tablo, kulup filtresi, resmi liste. Yaris derecesi yalniz admin, antrenor yalniz antrenman derecesi. Baraj yalniz yaris derecesiyle. 171 kural, 51 test gecti
- 2026-11-24: Windows paketi CI'da acildi ve giris ekrani dogrulandi. Android acilis testinde emulator disk alani ve APK kaydi duzeltildi
- 2026-11-24: Sesli arama, grup aramasi ve kayit iki kullaniciyla denendi. Android mikrofon izni eklendi, cevapsiz ve kopuk arama uyarisi, AI kisa Turkce yanit, 18 gercek TYF dosyasi dogrulandi, Android ve Windows acilis testi CI'a eklendi
- 2026-11-23: Tum roller gercek kullanici senaryosuyla denendi. Para girisi, kronometre, veli paneli, bos kredi ekrani, baglanti, arama uyarisi, sifre yenileme, gorsel yukleme ve mobil menu duzeltildi
- 2026-11-23: Super admin sistem sahibi ekrani, tanitim sayfasi, ilk yorum kural hatasi duzeltmesi ve Windows is akisi eklendi. Web yayinlandi, tum roller emulatorde gezildi, 160/160 kural testi gecti
- 2026-11-23: AI modeli Turkce icin mistral-small-3.1 yapildi ve yayinlandi, bu model canli yanitla henuz dogrulanmadi cunku oturum kapandi
- 2026-11-23: Canli denendi: super admin girisi, gorsel ve PDF yukleme (Cloudinary PDF teslimi acildi, imzasiz 401), AI analiz. Kaldirilmis AI modeli llama-3.3 ile degistirildi
- 2026-11-23: Firestore kurallari ve site kullanici onayiyla yayinlandi. 37 test, kural testleri ve build gecti. Canli giris henuz denenmedi
- 2026-11-23: GitHub Actions APK derleme sonucu kontrol edildi
- 2026-11-23: APK is akisi GitHub'a eklendi, Firebase Android kaydi ve depo ayarlari tamamlandi
- 2026-11-23: Ilk super admin hesabi ve profil kaydi canli Firebase'de olusturuldu, sifre yalniz kullanicida. Giris henuz denenmedi cunku canli kurallar yayinlanmadi
- 2026-11-23: FCM web bildirim anahtari olusturuldu ve yerel ayara eklendi, build gecti. Gercek bildirim henuz denenmedi
- 2026-11-23: Firebase servis anahtari Worker secret olarak kaydedildi, indirilen kopya silindi. AI, bildirim ve yukleme kotasi gercek oturumla henuz denenmedi
- 2026-11-23: Dosya yukleme API secret gerektirmeden Worker uzerinden kuruldu. Cloudinary ozel yukleme gercekte denendi: imzali adres 200, imzasiz 401. 29 Worker testi, 37 test, build gecti
- 2026-11-23: Cloudinary ve Firebase anahtarlarini gizli kaydeden kurulum araclari eklendi. Worker secret listesi hala bos
- 2026-11-23: Dosyalar Worker imzasiyla ozel yukleniyor, gunluk 30 yukleme siniri eklendi, Worker yayinlandi. 27 Worker testi, 37 test, build gecti. Cloudinary anahtarlari henuz Worker'a girilmedi
- 2026-11-23: Cloudflare hesabi acildi, Worker yayinda ve oturumsuz istekleri 401 ile reddediyor. Servis anahtari henuz eklenmedi, AI ve bildirim kapali
- 2026-11-23: Site guvenlik basliklari yerel sunucuda dogrulandi: satir ici script engelleniyor, giris ekrani ihlalsiz aciliyor
- 2026-11-23: Tum roller gercek kurallarla emulatorde gezildi, on kayit basari mesaji hatasi duzeltildi, e2e komutu eklendi. 37 test, 22 Worker testi, 159/159 kural testi, build gecti
- 2026-11-23: Electron, site guvenlik basliklari, AI gunluk kotasi, atomik kayit ve yoklama, personel sube atama ve kulupten cikarma, antrenor dersler ekrani eklendi
- 2026-11-23: Guvenlik denetimi: 36 gercek acik kapatildi (kulupler arasi yazma, acik maas, sohbet ele gecirme, sahte kayit, kullanici listeleme). Benzersiz etiket, lessonPay, parentAccess eklendi. 37 test, 151/151 kural testi gecti
- 2026-11-23: Kapali uygulama bildirimi yazildi: FCM, Worker gonderimi, web service worker, Android eklentisi, cihaz kaydi kurallari. APK is akisi gercek Firebase ayarlarini alacak sekilde duzeltildi (yerelde, workflow izni bekliyor). 37 test, 21 Worker testi, 93/93 kural testi, build gecti. Gercek cihazda bildirim denenmedi
- 2026-11-23: Cloudflare Worker yazildi: Firebase oturumu dogrulamali AI analiz ve TYF yarisindan otomatik PDF cekme, ekranlara baglandi. 37 test, 11 Worker testi, build, 85/85 kural testi gecti. Worker yayinlanmadi, gercek AI cagrilmadi
- 2026-11-23: Kronometre sunucu saatiyle esitlendi, sunucusuz grup sesli arama eklendi (en fazla 6 kisi). 33 test, build, 85/85 kural testi gecti; arama iki gercek cihazda denenmedi
- 2026-11-23: Kredi harcama Worker gerektirmeden atomik islem + Firestore kurallariyla yazildi (wallets, listingSets). Secili ogrenci bildirimi, super admin istek beklemeden sohbet, antrenor paneli kisi sayisi ve logo eklendi. 31 test, build, 75/75 kural testi gecti
- 2026-11-23: Super admin: kulup+admin acma, uygulama tasarimi. Reklam gosterimi, veli TYF canli sonuc, kurulabilir web uygulamasi (PWA) eklendi. tsc, 31 test, build, 56/56 kural testi gecti. Yayin izin denetiminde durdu
- 2026-11-23: Veli verisi kapatildi (sonuc, yorum, yoklama yalniz kendi cocugu). Kural testi eklendi: 49/49 emulatorde gecti, JDK kullanici klasorunde (LOCALAPPDATA/yuzme-tools), test icin JAVA_HOME oraya ayarlanir
- 2026-11-23: Firestore (default) europe-west3 konumunda yeniden kuruldu. Sorgular rol bazli kurallarla uyumlu yapildi (lib/access.ts), on kayit oturum sirasi ve enrollments.parentId duzeltildi. tsc, 31 test ve build gecti; kurallar henuz yayinlanmadi ve emulatorde test edilmedi
- 2026-11-23: E-posta/sifre girisi ve Firestore acildi. DIKKAT: veritabani CLI ile otomatik nam5 (ABD) konumunda olustu, bos
- 2026-11-23: Firebase projesi yuzme-kulup-sistemi ve web uygulamasi olusturuldu, yerel .env yazildi (repoya girmez)
- 2026-11-23: Firebase CLI projeye eklendi
- 2026-11-23: Paketleme durumu ve kalan eksikler kaydedildi
- 2026-11-23: TYF sonuç aktarımı, resmi barajlar ve Firestore kuralları eklendi
- 2026-11-23: TYF sonuç aktarımı, resmi barajlar, Firestore kuralları ve APK iş akışı eklendi
- 2026-11-23: Etiketli sohbet, grup, medya, sesli arama altyapısı ve sosyal akış eklendi
- 2026-11-23: Finans, maaş, personel, indirim kodu ve veli ekranı eklendi
- 2026-11-23: Süper admin, kredi, dekont, bozdurma, market ve antrenman pazarı eklendi
- 2026-11-23: Antrenör yoklama, derece, yorum, antrenman, performans ve rol koruması eklendi
- 2026-11-23: Sekreter ön kayıt, kayıt, taksit, tahsilat ve Türkçe PDF akışı eklendi
- 2026-11-23: Kulüp ayarları, eğitim modeli, müsaitlikli ders açma ve hedefli bildirim eklendi
- 2026-11-23: Giriş, rol menüsü, panel ve çok kulvarlı kronometre çalışır hale getirildi
- 2026-11-23: Proje altyapısı, iş kuralları ve kronometre motoru testlerle eklendi
- 2026-11-22: Şartname, devam ve yedek düzenini kur
- 2026-11-23: Yeni gizli depo ve devam düzeni kuruldu.
