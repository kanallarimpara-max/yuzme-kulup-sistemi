# Ders görevleri, müsaitlik tablosu ve borçlar: tasarım

Tarih: 08.12.2026. Kullanıcı tasarımı sohbette gördü ve tek açık soruyu yanıtladı (yardımcı ve stajyer farkı).

## Amaç

Yönetici ders açarken antrenörün boş ve dolu saatlerini tabloda görür. Bir derste istediği kadar baş antrenör, yardımcı antrenör ve stajyer olur, her görevin yetkisi ayrıdır. Antrenör maaşları ve elle girilen borçlar tek sayfada izlenir; ödemeler gelir gidere işlenir.

## Parçalar

1. **Yönetici menüsü:** Beceri karnesi, Ders analizi, Kronometre yöneticiden kalkar (yalnız antrenör).
2. **Müsaitlik tablosu (Ders saatleri formu):** şube seçilince antrenör başına gün × saat tablosu. Hücre: müsait (antrenörün işaretlediği), dolu (tarihleri çakışan başka dersi, ders adıyla), boş. Formdaki gün ve saatin kapladığı hücreler "bu ders" olarak anında boyanır. Ders kayıtları canlı dinlendiği için ders açılınca tablo dolu gösterir.
3. **Borçlar sayfası** (`/borclar`, Kulüp grubu, yalnız yönetici):
   - Her antrenörün her ders saati için maaşı ayrı satır (toplam, ödenen, kalan).
   - Elle girilen borçlar (açıklama, alacaklı, tutar, son tarih) ayrı satır.
   - Satırdaki düğme açılır pencere açar: toplam, ödenen, kalan ve "şimdi ödenen tutar".
   - Maaş ödemesi `salaries` kaydı (lessonId ile), diğer borç ödemesi `expenses` kaydı (debtId ile) olur; böylece Gelir gider'e kendiliğinden girer.
   - Gelir gider'e süre süzgeci: bugün, bu hafta, bu ay, son 3 ay, özel aralık, tümü.
4. **Ders görevleri:** derse istenen sayıda antrenör, her biri için görev (`bas`, `yardimci`, `stajyer`) ve ayrı maaş.
   - Baş antrenör görevi yalnız yöneticinin terfi verdiği kişiye verilir (`users.headCoach`). Alan yoksa baş antrenör sayılır (bugünkü antrenörler bozulmasın); yeni açılan antrenör `headCoach: false` ile başlar.
   - Aynı kişi farklı derslerde farklı görevde olabilir.
5. **Yetkiler:**
   - **Baş antrenör:** bugünkü bütün antrenör yetkileri.
   - **Yardımcı:** öğrenci performansını okur, hazır antrenmanları görür, yazılmış antrenmanla kulvar/kronometre sistemini kullanır, yoklama alır, ders analizini görüntüler.
   - **Stajyer:** okur (performans, antrenman, analiz) ve yoklama alır. Kulvar sistemi yok.
   - Yardımcı ve stajyer asla: yorum, beceri karnesi, ders analizi başlatma, antrenman derecesi, yeni antrenman.
   - Sınırlar ekranda ve Firestore kurallarında; ders analizi Worker'da da denetlenir.

## Veri

- `lessons.staff: { [uid]: 'bas' | 'yardimci' | 'stajyer' }`. `coachIds` bütün görevlileri tutmaya devam eder. `staff` yoksa `coachIds` herkesi baş antrenör sayılır.
- `lessonPay/{lessonId}_{uid}`: `{ clubId, lessonId, coachId, coachIds: [uid], coachPayKurus }`. Eski `lessonPay/{lessonId}` kayıtları okunmaya devam eder.
- `students.staffIds`: dersin `coachIds` kopyası; yardımcı ve stajyer öğrencileri bununla okur. Eski öğrenciler `coachId` ile okunmaya devam eder.
- `debts/{id}`: `{ clubId, title, creditor, amountKurus, dueDate, createdAt }`. Ödemeler `expenses` (debtId) içinde.
- `salaries.lessonId` (isteğe bağlı): ödemenin hangi ders maaşına ait olduğu.

## Kaçınılacaklar

- Antrenör başka antrenörün maaşını görür.
- Yardımcı veya stajyer kural düzeyinde yorum, beceri, derece, antrenman yazabilir.
- Mevcut antrenör, ders veya öğrenci kaydı bozulur.

## Kurucuya kalanlar

Tablo düzeni, pencere düzeni, süzgeç düğmeleri.
