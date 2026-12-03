# Kulvar360 — Yüzme ucuz spor mu?

44 saniyelik, 1080×1920 / 30 FPS Türkçe Reels. Özgün 2D karakterler, gerçek ürün fotoğrafları, sentetik Türkçe erkek sesi ve özgün üretilmiş müzik. Ücretli API veya abonelik kullanılmadı.

## Dosyalar

- `output/Final_Reels_Kulvar360.mp4`: paylaşım sürümü.
- `output/Final_Reels_Kulvar360_HQ.mp4`: daha düşük sıkıştırmalı ana sürüm.
- `output/Final_Reels_Kulvar360.srt`: ayrı Türkçe altyazı; video içinde de gömülü.
- `data/products.json`: doğrulanan ad, kaynak, fiyat (kuruş), görsel yolu, zaman ve görsel hash.
- `data/timeline.json`: fiyat gösterimleri, toplam, konuşmalar, altyazı zamanları.
- `qa/report.md`: otomatik sonuçlar; `qa/visual-review.md`: görsel inceleme.
- `assets/app/reference-only-market.png`: mevcut uygulamanın demo ekranı, finalde kullanılmadı.

## Yeniden üretim

Komutları ana proje klasöründen çalıştırın:

```powershell
node kulvar360-reels/src/prepare.mjs
# edge-tts kurulu Python ile:
python kulvar360-reels/src/voice.py
node kulvar360-reels/src/render.mjs --preview
node kulvar360-reels/src/render.mjs
node kulvar360-reels/src/qa.mjs
```

Hazırlık komutu ürünleri tekrar indirip fiyatları ve toplamı günceller. `voice.py` için edge-tts bu bilgisayarda kullanıcı önbelleğine kuruldu; ses hizmetine yalnız reklam replikleri gönderilir. Yerel renderer Node.js, Playwright/Edge ve FFmpeg kullanır. Remotion kurulu değildir ve gerekmemiştir. Görsel üretim aracı mevcut olsa da ürünler yeniden çizilmemiştir. Bağlı ücretli AI video servisi kullanılmamıştır. Kaynak fiyatlar rakip mağazanın ürün sayfası fiyatlarıdır; Kulvar360 satış fiyatı olarak gösterilmez.

Video ve büyük medya dosyaları yerelde saklanır; Git sürümlemesine dahil değildir. Kaynak kod, fiyat verileri, metinler ve raporlar sürümlenir. Yayınlamadan önce fiyatları yeniden doğrulayın. Brief içindeki gerçek çekim tercihi yerine, ücretsiz alternatif olarak önceki kullanıcı onayına uygun animasyon karakterler kullanılmıştır. İlk repliğin doğal süresi nedeniyle giriş 7,45 saniye, ürünler 9–24, toplam 24–29, marka 29–39, final 39–44 saniyedir.
