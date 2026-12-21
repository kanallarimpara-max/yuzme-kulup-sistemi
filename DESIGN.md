---
name: Kulvar360
description: Yüzme kulüpleri için yapay zekâ destekli antrenör ve kulüp uygulaması; arayüz bir yarış havuzunun tabanıdır.
colors:
  accent: "#27c4d8"
  accent-ink: "#032026"
  accent-text-day: "#0b7584"
  accent-text-night: "#4fd3e4"
  lane-day: "#0f1d2b"
  lane-night: "#04121a"
  on-lane: "#eef7f8"
  wall-glow: "#5fe0ee"
  tile-day: "#8fd3dc"
  grout-day: "#7fc8d2"
  tile-night: "#0d3944"
  grout-night: "#104552"
  deck-day: "#f3f8f8"
  deck-grout-day: "#e3eeef"
  deck-night: "#0b222b"
  deck-grout-night: "#0f2b35"
  rope-red: "#d83a34"
  rope-white: "#f4f7f6"
  rope-blue: "#1f5fa8"
  bg-day: "#eff5f6"
  panel-day: "#ffffff"
  bg-night: "#0a161d"
  panel-night: "#0f1f27"
  panel-2-night: "#162a33"
  text-day: "#0f1d2b"
  text-night: "#e7f1f3"
  muted-day: "#4f6a74"
  muted-night: "#8aa3ab"
  line-day: "#d6e3e6"
  line-night: "#1d323c"
  danger-day: "#c4232c"
  danger-night: "#f0626a"
  ok-day: "#157347"
  ok-night: "#6fd3a2"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, IBM Plex Sans, sans-serif"
    fontSize: "clamp(2.6rem, 4.6vw, 4.75rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, IBM Plex Sans, sans-serif"
    fontSize: "clamp(2rem, 4.4vw, 3.25rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, IBM Plex Sans, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.005em"
  section:
    fontFamily: "IBM Plex Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "IBM Plex Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  lead:
    fontFamily: "IBM Plex Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.05rem, 1.5vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "IBM Plex Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.35
  data:
    fontFamily: "IBM Plex Mono, ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "0.9375rem"
    fontWeight: 500
    fontFeature: "tnum"
rounded:
  plate: "6px"
  sm: "8px"
  md: "10px"
  lg: "14px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  gutter: "clamp(16px, 4vw, 56px)"
  section: "clamp(56px, 8vw, 104px)"
  lane: "72px"
components:
  button-plate:
    backgroundColor: "{colors.lane-day}"
    textColor: "{colors.on-lane}"
    rounded: "{rounded.plate}"
    padding: "10px 20px"
    height: "48px"
  button-plate-light:
    backgroundColor: "{colors.rope-white}"
    textColor: "{colors.lane-day}"
    rounded: "{rounded.plate}"
    padding: "10px 20px"
    height: "48px"
  button-deck:
    backgroundColor: "{colors.deck-day}"
    textColor: "{colors.text-day}"
    rounded: "{rounded.plate}"
    padding: "10px 18px"
    height: "48px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
    height: "40px"
  input:
    backgroundColor: "{colors.panel-day}"
    textColor: "{colors.text-day}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
    height: "40px"
  card:
    backgroundColor: "{colors.panel-day}"
    textColor: "{colors.text-day}"
    rounded: "{rounded.lg}"
    padding: "20px"
  lane-sample:
    backgroundColor: "{colors.lane-day}"
    textColor: "{colors.on-lane}"
    typography: "{typography.data}"
    rounded: "{rounded.plate}"
    padding: "8px 12px"
  wall-gap:
    backgroundColor: "{colors.rope-red}"
    textColor: "{colors.panel-day}"
    rounded: "{rounded.plate}"
    padding: "8px 12px"
---

# Design System: Kulvar360

## Overview

**Creative North Star: "Havuz Tabanı"**

Arayüz bir yarış havuzunun tabanından bakılarak kurulur. Fayans aqua zemin ve ince derz ızgarası yüzeyi, lacivert-siyah kulvar T çizgisi yapının omurgasını, kırmızı-beyaz-mavi halat şamandıraları bölüm sınırlarını taşır. Kategori varsayılanı olan koyu SaaS, telefon maketi ve özellik kartı ızgarası bilinçli olarak reddedilmiştir: içerik kartların içinde değil, kulvarların üstünde durur.

Başlıklar havuz tabanına boyanmış kulvar numaraları gibi dar ve kalındır; dereceler ve süreler eşit genişlikli Plex Mono ile yazılır, çünkü ürünün özü saniyenin yüzde biridir. Kulvar sonundaki duvar (lacivert pano) ürünün kanıt yüzeyidir: yapay zekâ seti, tempo saati, splitler ve barajlar orada durur. Gece teması ayrı bir dünya değil, aynı havuzun ışıkları kısılmış halidir.

Uygulama içi paneller aynı dünyanın sakin hâlidir: menü havuz duvarı gibi lacivert, içerik zemini havuz kenarı fayansı (52 px derz). Yoğunluk iş ekranlarında yüksek, açılış ve girişte ölçek cesurdur.

**Key Characteristics:**
- Fayans zemin + derz ızgarası (havuzda 26 px, havuz kenarında 52 px) her yüzeyin dokusudur.
- Kulvar T çizgisi ve halat şamandırası tek süs dilidir; ikisi de yapı taşır, dekorasyon değildir.
- Dar kalın Barlow Condensed başlık, Plex Sans gövde, Plex Mono derece.
- Duvar panosu: sönük barajlar arkada, sporcunun derecesi ve son split önde.
- Kartlarda bulanıklık yok; derinlik ton katmanı ve tek yumuşak gölgeyle verilir.

## Colors

Havuzun kendi malzemeleri: aqua fayans, lacivert boya, halat kırmızısı ve mavisi; tek dijital vurgu havuz suyu camgöbeği.

### Primary
- **Havuz Camgöbeği** (accent): Uygulama içi birincil düğme, seçili menü maddesi, odak halkası, imleç ve seçim rengi. Süper admin `appDesign.accent` ile değiştirebilir; yazı rengi (`--accent-ink`) parlaklığa göre otomatik seçilir. Açık zeminde metin olarak kullanılacaksa koyulaştırılmış hali (accent-text-day) kullanılır, saf camgöbeği beyaz üstünde metin olmaz.
- **Kulvar Laciverti** (lane-day / lane-night): T çizgileri, bölüm ve satır üst çizgileri, duvar panosu, giriş kartının başlık bloğu, açılıştaki dokunma plakası düğmesi. Açık temada en güçlü kontrast taşıyıcısıdır.

### Secondary
- **Halat Kırmızısı** (rope-red): Halatın uç şamandıraları, tempo saati ibresi, açılışta odak çerçevesi, SSS artı işareti ve "baraja kalan süre" plakası. Ekranda tek bir acil sayıyı işaret eder.
- **Halat Mavisi ve Beyazı** (rope-blue, rope-white): Halat ortası şamandıraları, tempo saati kadranı, koyu duvar üstündeki açık plaka düğmesi.

### Tertiary
- **Duvar Işığı** (wall-glow): Yalnız lacivert duvar üstünde: o anki set satırının süresi, sıradaki çıkış saati.

### Neutral
- **Fayans Aqua** (tile-day / tile-night) ve **Derz** (grout-day / grout-night): Açılıştaki havuz bölümleri ve giriş zemini.
- **Havuz Kenarı** (deck-day / deck-night, deck-grout): Açılışın bilgi bölümleri ve uygulama içerik zemini.
- **Zemin ve Panel** (bg / panel / panel-2): Uygulama zemini ve kartlar. Koyu temada `--bg` ve `--panel` süper admin tarafından ezilebilir; eski varsayılanlar (#0c1016, #12171f) yeni değerlere eşlenir.
- **Metin** (text, muted, line): Gövde metni lacivert (açık) veya buz beyazı (koyu); ikincil metin ve çizgiler aynı mavi-gri aileden.
- **Durum** (ok, danger ve `--good-*`, `--warn-*`, `--bad-*` rozet çiftleri): yalnız durum bildirir, süs olarak kullanılmaz.

### Named Rules
**Havuz Malzemesi Kuralı.** Yeni renk icat edilmez. Her renk havuzda bir karşılığa sahiptir: fayans, derz, kulvar boyası, halat, duvar ışığı. Mor, pembe veya degrade vurgu bu dünyaya ait değildir.

**Tek Kırmızı Sayı Kuralı.** Halat kırmızısı dolgu olarak ekranda tek bir sayıyı (baraja kalan süre gibi) işaretler; birden fazla kırmızı plaka aynı görünümde durmaz.

## Typography

**Display Font:** Barlow Condensed 600/700 (`--display`, yedek Arial Narrow)
**Body Font:** IBM Plex Sans 400/500/600 (`--sans`, yedek Segoe UI, system-ui)
**Label/Mono Font:** IBM Plex Mono 400/500 (`--mono`), tabular rakamlar

**Character:** Dar ve kalın başlık havuz tabanına boyanmış numara gibi okunur; Plex Sans tarafsız ve teknik kalır, Plex Mono süreleri hizalı bir skorbord gibi dizer. Fontların tamamı `src/assets/fonts` altından sunulur; dış font isteği yoktur.

### Hierarchy
- **Display** (700, clamp(2.6rem, 4.6vw, 4.75rem), 0.95): Açılış ana başlığı; iki kulvara bölünür, her satır kendi T çizgisine akar.
- **Headline** (700, clamp(2rem, 4.4vw, 3.25rem), 1): Açılış bölüm başlıkları ve son çağrı.
- **Title** (700, 2.125rem, 1.05): Uygulama içi sayfa başlığı (h1) ve giriş kartındaki ad (2.25rem). Kulvar numaraları, duvar sayıları (2.4 ile 2.75rem) ve satır başlıkları (1.45 ile 2.1rem) aynı ailededir.
- **Section** (Plex Sans 600, 1.125rem): Uygulama içi kart ve bölüm başlığı (h2). Uygulama içinde h2/h3 dar başlığa geçmez.
- **Body** (400, 1rem, 1.5): Gövde. Açılış paragrafları 60 ile 70ch arasında sınırlanır.
- **Lead** (400, clamp(1.05rem, 1.5vw, 1.25rem), 1.55): Ana başlığın altındaki tek cümle.
- **Label** (500, 0.875rem): Form etiketleri; büyük harf ve harf aralığı açılmaz.
- **Data** (Plex Mono 500, tabular-nums): Her derece, split, baraj, takvim hücresi, kronometre ve tur tablosu.

### Named Rules
**Saniye Mono Kuralı.** Ölçülmüş her süre ve derece Plex Mono tabular rakamla yazılır. Duvar panosundaki büyük vurgu sayıları tek istisnadır ve dar başlık fontuyla, yine tabular rakamla yazılır.

**Dar Başlık Sınırı Kuralı.** Barlow Condensed yalnız başlıklar, kulvar numaraları ve duvar sayıları içindir; gövde metni, düğme ve etiket asla dar fonta geçmez.

## Layout

Açılış yatay kulvarlardan oluşur: her kulvar en az 72 px yüksekliktedir, solunda boyalı numara, sağında duvara uzanan 12 px kalınlıkta T çizgisi vardır. Başlık, tek cümle ve eylemler kulvarların içine yerleşir. Hero iki sütundur: su (esnek) ve duvar panosu (320 ile 400 px). 960 px altında duvar suyun altına iner ve üst menü gizlenir; 640 px altında T çizgisi metnin altına kayar, eylem düğmeleri tam genişlik olur.

Bölümler 1200 px içerik genişliğinde, yatay boşluk clamp(16px, 4vw, 56px), dikey boşluk clamp(56px, 8vw, 104px). Havuz bölümleri (fayans) ile havuz kenarı bölümleri (açık fayans) sırayla değişir; aralarındaki sınır her zaman bir halattır.

Liste içeriği kart ızgarasında değil, kulvar satırlarında durur: üstte 7 px (ana satır) veya 4 px (yan özellik) lacivert çizgi, numara, metin ve sağda örnek değer. Uygulama içinde 250 px lacivert menü ve 52 px derzli içerik zemini; formlar 16 px aralıklı dikey yığın.

## Elevation & Depth

Sistem büyük ölçüde düzdür; derinlik ton katmanıyla verilir (fayans, derz, lacivert duvar). Koyu temada kart gölgesi yoktur (`--shadow-card: none`), açık temada yalnız 1 px'lik iz bırakır. Gölge yalnız iki yerde anlam taşır: açılır yüzeyler ve suyun üstünde yüzen giriş kartı. Halatların altındaki 2 ile 3 px gölge, halatın suda yüzdüğünü söyler.

### Shadow Vocabulary
- **Kart izi** (`box-shadow: 0 1px 2px rgba(17, 26, 36, .05)`): Açık tema kartları.
- **Açılır yüzey** (`--shadow-pop`: açık `0 12px 32px rgba(17, 26, 36, .14)`, koyu `0 16px 40px rgba(0, 0, 0, .5)`): Menü, iletişim kutusu, açılır panel.
- **Yüzen blok** (`box-shadow: 0 24px 60px rgba(4, 18, 26, .35), 0 2px 6px rgba(4, 18, 26, .2)`): Giriş kartı.
- **Halat** (`box-shadow: 0 2px 3px rgba(4, 18, 26, .25)`): Kulvar halatı.

### Named Rules
**Bulanıklık Yok Kuralı.** `backdrop-filter` hiçbir kartta, kaplamada veya menüde kullanılmaz; Android CI emülatörünü çökertti. Kilitli içerik gri tonlama, opaklık ve yarı saydam panel degradesiyle gösterilir.

## Shapes

Köşeler havuz fayansı kadar yumuşaktır: plaka düğmeler ve örnek değer kutuları 6 px, form alanları 8 px, uygulama düğmeleri 10 px, kartlar 14 px, giriş kartı 12 px. Halatlar 4 px yuvarlatılmış ince bantlardır (7 px yükseklik; menüde 5 px). Kulvar T çizgisi köşesizdir: 12 px kalın yatay çizgi ve duvar önünde 44 px'lik dik kol. Yuvarlak tek biçim tempo saatidir.

## Components

### Buttons
Duvardaki dokunma plakası gibi: düz, ağır, kenarlıklı.
- **Shape:** Plaka köşesi (6 px), 2 px kenarlık, 48 px yükseklik (üst barda 40 px).
- **Plaka (açılış birincil):** `--plate` dolgu, `--plate-ink` yazı; açık temada lacivert üstünde buz beyazı, koyu temada tersi. Hero içinde `0 6px 14px` yumuşak gölge alır.
- **Açık plaka:** Lacivert duvar üstünde halat beyazı dolgu, lacivert yazı.
- **Deck (ikincil):** Havuz kenarı rengi, 2 px lacivert kenarlık.
- **Uygulama birincil:** Camgöbeği dolgu, 10 px köşe, 40 px yükseklik; hover yüzde 12 beyaza, basış yüzde 14 siyaha karışır ve 0.98 ölçeğe iner.
- **Hover / Focus:** Plaka hover'da fayansa doğru yüzde 16 karışır. Açılışta odak 3 px halat kırmızısı çerçeve (3 px boşluk), uygulamada 2 px `--focus` çerçeve.

### Cards / Containers
- **Corner Style:** 14 px.
- **Background:** `--panel`, 1 px `--line` kenarlık.
- **Shadow Strategy:** Kart izi (açık) veya hiç (koyu).
- **Internal Padding:** 20 px.
- Açılış sayfası kart kullanmaz; yerine kulvar satırı kullanır.

### Inputs / Fields
- **Style:** `--field` zemin, 1 px `--line-strong` kenarlık, 8 px köşe, 40 px yükseklik; 820 px altında yazı 1rem (iPhone yakınlaştırmasını önler).
- **Focus:** Kenarlık `--focus` olur, çevresinde yüzde 22 camgöbeği 3 px halka.
- **Error / Disabled:** Hata `--danger` kenarlık; pasif yüzde 55 opaklık.

### Navigation
- **Açılış üst barı:** Havuz kenarı zemini, altında 3 px lacivert çizgi, yapışkan. Bağlantılar 6 px köşe, hover'da derz rengi zemin. 960 px altında gizlenir.
- **Uygulama menüsü:** Açık temada da lacivert (menü kendi koyu değişkenlerini yeniden tanımlar). Seçili madde yüzde 16 camgöbeği zemin ve yüzde 35 camgöbeği iç çizgi; marka altında 5 px halat.

### Kulvar (imza bileşeni)
Numara (dar başlık, yüzde 80 opak) + içerik + duvara uzanan T çizgisi; kulvarlar arasında halat. Açılışta T çizgileri duvardan geriye boyanır (0.9 s, 60 ms basamaklı gecikme; hareket azaltma tercihinde kapalı). Giriş ekranında aynı kulvarlar kartın arkasında yüzde 45 numara opaklığıyla durur.

### Duvar panosu (imza bileşeni)
Lacivert pano, 10 px köşeli ince çizgili bölmeler: yapay zekâ seti (o anki satır duvar ışığında), dönen tempo saati (60 s, kırmızı ibre), splitler (eskiler söner, son split 2.75rem parlar), önceki dereceler sönük ve bugünkü derece önde, halat kırmızısı "kazanılan süre" plakası. Altında her zaman "Örnek ekran" notu durur.

### Kulvar satırı ve örnek değer
Üstte 7 px lacivert çizgi, büyük yarı saydam numara, başlık ve açıklama, sağda lacivert zeminli Plex Mono örnek değer kutusu.

## Do's and Don'ts

### Do:
- **Do** her yeni yüzeyi havuz malzemesinden kur: fayans + derz zemin, lacivert kulvar çizgisi, halat sınırı.
- **Do** her süre ve dereceyi Plex Mono tabular rakamla yaz.
- **Do** açılış ve pazarlama yüzeylerindeki örnek veriyi görünür biçimde "Örnek" olarak etiketle; sporcu adları kurgusal, barajlar kaynaklı olsun.
- **Do** ikonlarda yalnız lucide-react kullan.
- **Do** açılış ve giriş sınıflarında `pl-*`, `pool-*`, `wall-*`, `deck-*` öneklerini kullan; genel `.lane` sınıfı kronometre ekranına aittir.
- **Do** gece temasını aynı havuzun kısık ışıklı hali olarak tasarla, ayrı palet icat etme.
- **Do** dönen ve boyanan her hareketi `prefers-reduced-motion: reduce` altında durdur.

### Don't:
- **Don't** kart, kaplama veya menüde `backdrop-filter` kullanma.
- **Don't** dış font, CDN veya Google Fonts isteği ekleme; fontlar yerelden gelir.
- **Don't** arayüzde emoji kullanma (paket kilidi tek istisna).
- **Don't** açılışta özellik kartı ızgarası, telefon maketi veya koyu SaaS hero kullanma; içerik kulvar satırına yerleşir.
- **Don't** dar başlık fontunu gövde metni, düğme veya etikette kullanma.
- **Don't** saf camgöbeğini açık zeminde metin rengi yapma; `--accent-text` kullan.
- **Don't** aynı görünümde birden fazla halat kırmızısı dolgu plakası kullanma.
