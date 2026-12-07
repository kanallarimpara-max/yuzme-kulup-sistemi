# Akıllı saat verisi: tasarım

Tarih: 08.12.2026

## Amaç ve neden

Sporcular antrenmanda akıllı saat takıyor. Saatin uygulaması antrenman sonunda nabız, oksijen, süre ve mesafe içeren bir PDF verebiliyor. Antrenör bugün bu veriyi göremiyor; yapay zekâ analizleri yalnız derece ve yoklamaya bakıyor.

Hedef: veli, çocuğunun saatinden aldığı PDF'i o günün antrenmanına yükler. Sistem PDF'ten vücut verisini (nabız, oksijen, kalori vb.) okur. Mesafe ve set süreleri antrenörün oluşturduğu antrenmandan gelir. Bu iki kaynak birleşir ve antrenörün yapay zekâ analizlerinde kullanılır.

## Hedefler

- Her markanın PDF'i okunabilir (Garmin, Apple, Huawei, Samsung, Xiaomi, Polar, Suunto, Coros, bilinmeyen marka). Türkçe ve İngilizce.
- Yazı içeren PDF ve yalnız resim içeren PDF ikisi de okunur.
- Okunan değerleri veli kaydetmeden önce görür ve düzeltebilir.
- Antrenör sporcunun saat verisini antrenmanla yan yana görür.
- Üç analiz bu veriyi kullanır: ders analizi (grup ve sporcu), grup antrenman önerisi, performans analizi.

## Hedef olmayanlar

- Saat uygulamalarına (Garmin Connect, Apple Health vb.) doğrudan bağlanmak. Kart ve ücretli API gerektirir.
- FIT, GPX, TCX dosyaları. Yalnız PDF (ve sonraki adımda istenirse ekran görüntüsü).
- Tıbbi yorum. Yapay zekâ teşhis koymaz, yalnız antrenman yükü açısından değerlendirir.

## Kaçınılacaklar (çalışsa bile başarısızlık sayılır)

- Çocuğun adı, kulübü veya kimliği yapay zekâya gider.
- PDF dosyası sunucuda saklanır.
- Veli onaylamadan okunan değer analize girer.
- Saat verisi başka veliye veya başka kulübe görünür.

## Kısıtlar

- Yalnız ücretsiz servisler: Workers AI (mevcut model `@cf/mistralai/mistral-small-3.1-24b-instruct`, resim de okuyabilir), Firestore, istemcide `pdfjs-dist` (projede var).
- Arayüz Türkçe. Üç platform: web, APK, EXE.
- Bulanıklık efekti yok (Android emülatör testi).
- Yapay zekâ günlük kotası (`consumeAiQuota`) kullanılır.

## Yaklaşımlar

| Yol | Artı | Eksi |
| --- | --- | --- |
| **Yapay zekâ okur, veli onaylar (seçilen)** | Her marka ve dilde çalışır, resim PDF'i de okur | Kota harcar, nadiren yanlış okur (onay ekranı karşılar) |
| Yalnız kurallı okuyucu (anahtar kelime) | Kota yok, her seferinde aynı sonuç | Bilinmeyen düzende ve resim PDF'te okuyamaz |
| Karma (önce kural, olmazsa yapay zekâ) | Daha az kota | İki okuyucunun bakımı |

Kullanıcı birinci yolu seçti.

## Akış

1. **Veli** (rol `parent`) çocuğunun sayfasında "Saat verisi yükle" der. Gün seçer (varsayılan bugün). Çocuğun dersindeki o günün paylaşılan antrenmanı varsa otomatik eşleşir; yoksa yalnız gün ve ders kaydedilir.
2. İlk yüklemede **açık onay** kutusu: "Çocuğumun saatinden alınan nabız ve oksijen verisinin kulüp antrenörüyle paylaşılmasına ve adsız olarak yapay zekâ ile değerlendirilmesine izin veriyorum." Onay `healthConsent` olarak tarihle saklanır; veli ayarlardan geri çekebilir. Geri çekilince eski kayıtlar silinir.
3. **Tarayıcıda** `pdfjs-dist` ile metin çıkarılır. Metin çok kısaysa (yazısız PDF) ilk 2 sayfa resme çevrilir ve yazı **cihazda Tesseract.js ile tanınır** (08.12.2026 kullanıcı kararı; resim cihazdan çıkmaz). Her iki yolda çocukların adı metinden silinir.
4. Yalnız adı silinmiş metin **Worker** `POST /watch/read` ucuna gider (resim kabul edilmez). Uç velilere açıktır, kotayı kullanır, metinde 12.000 karakter sınırı vardır. Model JSON döner; Worker değerleri doğrular ve sınırlar.
5. **Onay ekranı:** okunan alanlar düzenlenebilir kutularda gösterilir. Okunamayan alan boş kalır. Yanında antrenmanın planlanan mesafe ve süresi görünür. Veli "Kaydet" der.
6. Kayıt `watchSessions` koleksiyonuna gider. PDF hiçbir yere yüklenmez.

## Okunacak alanlar

Hepsi isteğe bağlı; okunamayan alan yazılmaz.

| Alan | Birim | Geçerli aralık |
| --- | --- | --- |
| `durationSec` | saniye | 60 – 18000 |
| `distanceM` | metre | 25 – 20000 |
| `avgHr`, `maxHr`, `minHr` | atım/dk | 40 – 230 |
| `avgSpo2`, `minSpo2` | % | 70 – 100 |
| `calories` | kcal | 1 – 5000 |
| `avgStrokeRate` | kulaç/dk | 5 – 120 |
| `swolf` | sayı | 10 – 200 |
| `poolLengthM` | metre | 15 – 100 |
| `laps` | en çok 60 satır: `{ distanceM, durationSec, avgHr?, stroke? }` | |
| `device` | metin, en çok 40 karakter (ör. "Garmin") | |

Saat mesafesi ve süresi yalnız bilgi için saklanır. **Analizde mesafe ve set süreleri antrenmandan gelir** (kullanıcının isteği). Saat mesafesi antrenmandan çok farklıysa (±%30) onay ekranında uyarı çıkar.

## Veri modeli

`watchSessions/{id}`:

```
clubId, studentId, parentId, lessonId, date (YYYY-MM-DD),
workoutId? (eşleşen paylaşılan antrenman),
metrics: { ...yukarıdaki alanlar },
source: 'metin' | 'resim', edited: boolean (veli değiştirdiyse), createdAt
```

Yetki (`firestore.rules`):
- Veli: kendi çocuğu için oluşturur, okur, siler. `parentAccess` ile çocuk eşleşmesi denetlenir.
- Antrenör: kendi kulübünde, kendi derslerindeki öğrencilerin kayıtlarını okur. Yazamaz.
- Yönetici: kulübünün kayıtlarını okur.
- Başka herkes: yok.

Onay: `users/{veli}.healthConsent = { at, version }`.

## Antrenör tarafı

- **Antrenmanlarım** satırında: o antrenmana kaç sporcunun saat verisi geldiği ("3 saat verisi"). Açılınca sporcu başına ortalama ve en yüksek nabız, oksijen, kalori.
- **Ders analizi > Sporcular** tablosuna "Ort. nabız (son 30 gün)" sütunu.
- **Performans** sayfasında sporcunun son saat kayıtları: tarih, antrenman adı, mesafe (antrenmandan), ortalama ve en yüksek nabız, oksijen.

## Yapay zekâ analizlerine giden veri

Ad ve kimlik yok, yalnız sayısal özet. Son 30 gün, sporcu başına:

```
watch: { sessions, avgHr, maxHr, avgSpo2, minSpo2,
         hrPer100m (ort. nabız / antrenman mesafesi * 100),
         trend: son 3 kaydın ort. nabzı önceki 3'e göre % değişim }
```

- `aiGroupPayload` her sporcuya `watch` ekler (ders analizi ve grup önerisi).
- Performans `aiAnalysis` özetine `watch` eklenir.
- Worker istemlerine bir cümle eklenir: "Nabız ve oksijen verisi varsa antrenman yükü ve toparlanma açısından değerlendir; tıbbi yorum yapma."

## Hata durumları

- Okunamayan PDF: "Bu dosyadan veri okunamadı. Değerleri elle girebilirsin." Onay ekranı boş açılır.
- Kota doldu: mevcut 429 mesajı, elle giriş açık kalır.
- Şifreli veya 10 MB üstü PDF: tarayıcıda reddedilir.
- Aynı gün ikinci yükleme: önceki kaydın üzerine yazılır mı sorulur.

## Test

- Worker: `/watch/read` için metin, resim, bozuk JSON, sınır dışı değer, velinin kendi kotası (worker-testi).
- Birim: ad silme, metin/resim kararı, `hrPer100m` ve trend hesabı, analiz özetine ekleme.
- Kural: veli başka çocuğa yazamaz; antrenör yazamaz; başka kulüp okuyamaz.
- Tarayıcı: veli hesabıyla örnek PDF yükleme, onay, kayıt; antrenör hesabıyla görme.
- Örnek PDF'ler: Türkçe ve İngilizce iki yazılı ve bir resim PDF'i, sahte verili, `scripts/` altında üretilir.

## Benim kararlarım (kontrol et)

1. Yüklemeyi **veli** yapar (sistemde sporcu hesabı yok).
2. **PDF saklanmaz**, yalnız okunan sayılar.
3. Saat verisini **antrenör ve kulüp yöneticisi** görür.
4. Antrenman gizliyse (veliden gizli) yükleme gün ve derse bağlanır, antrenmana değil.
5. Onay geri çekilince eski saat kayıtları silinir.
6. Analizler **son 30 günü** kullanır.

## Kurucuya kalanlar

Bileşen ve dosya adları, onay ekranının düzeni, istem metninin tam hali, örnek PDF'lerin içeriği.
