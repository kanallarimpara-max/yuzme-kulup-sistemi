import { dayDiff, type Phase } from './season';
import { isRaceResult, type SwimResult } from './types';

// Mesajlar çocuğa seslenir: çabaya, rutine ve kontrol edebileceği bir harekete odaklanır.
// Başka çocukla karşılaştırma, kilo, suçlama, derece baskısı ve tanı içermez. {ad} çocuğun adıdır.
const MESSAGES: Record<Phase | 'none', [string, string, string]> = {
  none: [
    '{ad}, bugün suda en sevdiğin hareketi düşün. Yüzmeyi sevmek de iyi bir hedeftir.',
    '{ad}, küçük bir teknik ayrıntı seç ve bugün onu dene. Merak etmek öğrenmenin başlangıcıdır.',
    '{ad}, bugün elinden geleni yapman yeterli. Zorlandığında antrenöründen yardım isteyebilirsin.',
  ],
  base: [
    '{ad}, şimdi sağlam bir temel kuruyorsun. Bugün tek bir harekete odaklan, onu sakin sakin tekrarla.',
    '{ad}, her düzgün tekrar bir şey öğretir. Antrenmandan sonra iyi yaptığın bir şeyi hatırla.',
    '{ad}, yeni bir şeyi öğrenirken hata yapmak normaldir. Dur, nefes al ve bir kez daha dene.',
  ],
  specific: [
    '{ad}, yarışta yapacağın ilk dönüşü gözünde canlandır. Sonra bugün antrenmanda dene.',
    '{ad}, kendine kısa bir odak sözü seç. “Güçlü it” gibi bir söz dönüşte sana yardım edebilir.',
    '{ad}, bugün nefes ritmini takip et. Dikkatin dağılırsa bir sonraki kulaca dön.',
  ],
  taper: [
    '{ad}, şimdi dinlenmek de antrenmanın bir parçası. Bildiğin düzeni sürdür.',
    '{ad}, yeni bir şey denemene gerek yok. Çalıştığın hareketlere güvenebilirsin.',
    '{ad}, heyecanlanmak normaldir. Omuzlarını gevşet, rahatça nefes alıp ver.',
  ],
  race: [
    '{ad}, bugün kontrol edebileceğin tek bir harekete odaklan. Bildiğin ısınma sana eşlik etsin.',
    '{ad}, sıranı beklerken rahat nefes al ve odak sözünü söyle. Nefesini tutma.',
    '{ad}, bir şey planladığın gibi gitmezse bir sonraki harekete dön. Her kulaç yeni bir başlangıçtır.',
  ],
  recovery: [
    '{ad}, yarışta iyi giden iki şeyi hatırla. Sonuç ne olursa olsun emeğin değerli.',
    '{ad}, şimdi dinlenme zamanı. Vücudunun nasıl hissettiğini antrenörüne ve ailene söyleyebilirsin.',
    '{ad}, yarıştan öğrendiğin bir şeyi seç. Hazır olduğunda antrenörünle konuş.',
  ],
  past: [
    '{ad}, yeni bir döneme başlıyorsun. Öğrenmek istediğin bir hareketi antrenörünle seç.',
    '{ad}, bugüne kadar öğrendiklerini düşün. Sıradaki küçük adım ne olsun?',
    '{ad}, yeni hedef için acele etmene gerek yok. Önce yüzmenin keyfini çıkar.',
  ],
};
const NEW_BEST = [
  '{ad}, yeni kişisel rekorunu kutlarız. Bu yarışta sana yardım eden bir hareketi hatırla.',
  '{ad}, yeni kişisel rekor güzel bir anı. Onu hazırlarken gösterdiğin çaba da çok değerli.',
  '{ad}, yeni kişisel rekorundan sonra da aynı sakin rutinle devam edebilirsin.',
];
const STREAK = [
  '{ad}, art arda {n} derse katıldın. Düzenli çalışman sana yeni şeyler öğretiyor.',
  '{ad}, art arda {n} derse katılman güzel bir rutin kurduğunu gösteriyor. Dinlenmek de bu rutinin parçası.',
  '{ad}, art arda {n} derse katıldın. Bugün geliştiğini fark ettiğin bir hareketi düşün.',
];

/** Çocuğa günün mesajı. Yeni rekor, sonra en az üç derslik devam serisi genel mesajdan önce gelir. */
export function motivation({ name, phase, date, streak, pb }: { name: string; phase: Phase | null; date: string; streak: number; pb: boolean }) {
  const list = pb ? NEW_BEST : streak >= 3 ? STREAK : MESSAGES[phase ?? 'none'];
  const index = ((dayDiff(date, '2026-01-01') % 3) + 3) % 3;
  return list[index].replace('{ad}', () => name).replace('{n}', String(streak));
}

const STAGE: Record<Phase, string> = {
  base: 'Temel dayanıklılık ve teknik çalışılıyor.',
  specific: 'Yarış temposu, çıkış ve dönüşler çalışılıyor.',
  taper: 'Antrenman azalıyor, dinlenme artıyor.',
  race: 'Bilinen düzen ve dinlenme öne çıkıyor.',
  recovery: 'Yarış bitti. Dinlenme ve rahat yüzme zamanı.',
  past: 'Son yarış tamamlandı. Yeni hedefi antrenör belirleyecek.',
};
/** Velinin göreceği kısa yarış durumu. */
export function raceSummary(phase: Phase | null, daysLeft: number | null) {
  if (!phase) return 'Henüz yarış hedefi yok.';
  if (phase === 'recovery' || phase === 'past') return STAGE[phase];
  if (daysLeft !== null && daysLeft > 0) return `Yarışa ${daysLeft} gün var. ${STAGE[phase]}`;
  return 'Yarış zamanı. Bilinen ısınma düzenini uygulayın.';
}

/** Bu ayki yarış derecesi, aynı branş ve havuzun önceki en iyisinden hızlı mı? */
export function newBest(results: SwimResult[], month: string) {
  const best = new Map<string, { before: number; now: number }>();
  for (const r of results) {
    if (!isRaceResult(r) || r.timeMs <= 0) continue;
    const key = [r.stroke, r.distance, r.pool ?? ''].join('/');
    const row = best.get(key) ?? { before: Infinity, now: Infinity };
    if (r.date < month) row.before = Math.min(row.before, r.timeMs);
    else if (r.date.startsWith(month)) row.now = Math.min(row.now, r.timeMs);
    best.set(key, row);
  }
  return [...best.values()].some((r) => r.before < Infinity && r.now < r.before);
}
