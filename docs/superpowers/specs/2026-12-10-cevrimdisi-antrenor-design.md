# İnternetsiz antrenör modu (kısa tasarım)

## Amaç ve neden
Havuzların çoğunda internet zayıf ya da yok. Antrenör internetsiz de çalışabilmeli:
- önceden yüklenmiş antrenmanı kronometre ekranında kullanabilmeli,
- antrenman derecesi girebilmeli.

İnternet gelince girilen dereceler, normal antrenman derecesi girilmiş gibi kendiliğinden yüklenmeli.

## Hedefler
- Firestore verisi cihazda kalıcı saklanır (IndexedDB). İnternetsiz açılışta da daha önce görülen sporcular, dersler ve antrenmanlar görünür.
- İnternetsiz girilen derece aynı `results` kaydı olarak cihaza yazılır. Bağlantı gelince Firestore kendisi gönderir. Ayrı kuyruk ve çift kayıt olmaz.
- Kaydet düğmesi internetsiz takılı kalmaz. Ekranda "kaydedildi, internet gelince gönderilecek" yazar.
- Ekranın üstünde çevrimdışı uyarısı ve bekleyen kayıt durumu görünür.
- Kronometre internetsiz tek cihazda çalışır: yönetim ekranı ile kronometre ekranı aynı cihazda olur.

## Hedef dışı
- İnternetsiz iki cihaz arası kronometre yönetimi (telefon tableti yönetemez, kullanıcı kararı 2026-12-10).
- Yapay zekâ analizi, saat PDF okuma, bildirim gibi Worker isteyen işler internetsiz çalışmaz.
- Daha önce cihazda hiç açılmamış veri internetsiz görünmez.

## Başarısızlık sayılanlar
- İnternetsiz girilen derecenin kaybolması ya da iki kez kaydedilmesi.
- Kaydet düğmesinin sonsuza kadar beklemesi.
- Bekleyen kayıt varken bunun antrenöre hiç gösterilmemesi.

## Kısıtlar
- Ücretsiz altyapı. Yeni servis eklenmez.
- Aynı kod Android (Capacitor), Windows (Electron) ve web'de çalışır.
- Güvenlik kuralları değişmez. Kayıt gönderilirken kurallar normal şekilde denetlenir.

## Değerlendirilen yollar
1. **Firestore kalıcı önbelleği (seçildi).** `persistentLocalCache` ve `persistentMultipleTabManager` ile `initializeFirestore`. Yazmalar cihazda kuyruğa girer ve kendiliğinden gönderilir. En az kod, çift kayıt riski yok.
2. **Kendi bekleme kutumuz.** Kontrol bizde olur, ama veri okumayı yine çözmek gerekir. Daha uzun kod ve çift gönderim riski var.
3. **Tam çevrimdışı uygulama.** İhtiyaçtan büyük.

Kullanıcı 1. yolu seçti.

## Kararlaşan ayrıntılar
- `src/lib/store.ts`: `getFirestore` yerine kalıcı önbellekli `initializeFirestore` kullanılır. Önbellek açılamazsa (örneğin gizli pencere) bellekte devam edilir.
- `FirestoreStore` içindeki `add`, `put` ve `batch` sunucu onayını sonsuz beklemez. Yazma cihaza alındıktan sonra döner: kısa süre içinde onay gelmezse "bekliyor" sayılır. Sonradan gelen hata (örneğin yetki reddi) antrenöre gösterilir.
- `add` belge kimliğini istemcide üretir. Böylece kimlik internetsiz de hemen döner.
- Çevrimdışı durum ve bekleyen yazma sayısı tek bir yerden okunur (`navigator.onLine` olayları ve Firestore'un bekleyen yazma bilgisi). Uygulamanın üst kısmında ince bir şerit gösterilir.
- Antrenman derecesi ekranı internetsiz kayıtta "N derece cihaza kaydedildi, internet gelince gönderilecek" yazar.
- Kronometre ekranında saat eşitlemesi internetsiz yapılamaz. Cihaz saati kullanılır, tek cihazda sorun olmaz.
- Kronometre ve derece ekranına kısa bir not eklenir: "İnternetsiz kullanmak için havuza gitmeden önce uygulamayı bir kez açın."

## Uygulayıcıya kalan
- Onay bekleme süresinin değeri, şeridin görünümü (mevcut tasarım değişkenleriyle), uyarı metinlerinin son hali.
- Testler: depo katmanının internetsiz dönüşü, bekleyen sayacın mantığı, derece ekranının mesajı.

`docs/MIMARI.md` ilgili bölümleri birlikte güncellenir.
