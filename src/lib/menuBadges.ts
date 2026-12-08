/**
 * Menüdeki "yeni bir şey var" noktası. Her sayfanın en son ne zaman açıldığı menuSeen/{uid} belgesinde tutulur
 * (telefon ve bilgisayar aynı kaydı görür). Sayfa açılınca o anın zamanı yazılır ve nokta söner.
 * Bekleyen iş (işlenmemiş ön kayıt, cevaplanmamış bağlantı isteği) ise görülse de iş bitene kadar yanar.
 */
export const SEEN_KEY = {
  '/mesajlar': 'mesajlar', '/duyurular': 'duyurular', '/sosyal': 'sosyal', '/sporcularim': 'sporcularim',
  '/kayit': 'kayit', '/antrenman': 'antrenman', '/performans': 'performans',
} as const;
export type SeenKey = (typeof SEEN_KEY)[keyof typeof SEEN_KEY];
export type Seen = Partial<Record<SeenKey, number>>;

type At = { createdAt?: number };
export type BadgeInput = {
  uid: string;
  seen: Seen | null;
  messages: (At & { senderId: string })[];
  notices: (At & { senderId: string })[];
  /** Bana açık gönderiler. */
  posts: (At & { authorId: string })[];
  /** Benim gönderilerim; başkasının yeni yorumu için. */
  myPosts: (At & { authorId: string; comments?: { userId: string; at: number }[] })[];
  workouts: At[];
  prereg: (At & { status: string })[];
  watch: At[];
  results: At[];
  /** Bağlantı istekleri; bana gelen ve bekleyen istek cevaplanana kadar noktayı yakar. */
  contacts?: (At & { fromId: string; toId: string; status: string })[];
};

/** Hiç kayıt yokken eski içerik yanmasın diye bütün sayfalar şimdi görülmüş sayılır. */
export const initialSeen = (now: number): Record<SeenKey, number> =>
  Object.fromEntries(Object.values(SEEN_KEY).map((k) => [k, now])) as Record<SeenKey, number>;

/** Yeni içeriği olan sayfaların yolları. */
export function menuBadges(i: BadgeInput): Set<string> {
  const out = new Set<string>();
  if (!i.seen) return out;
  const seen = i.seen;
  const newer = (key: SeenKey, rows: At[]) => rows.some((r) => (r.createdAt ?? 0) > (seen[key] ?? Infinity));
  if (newer('mesajlar', i.messages.filter((m) => m.senderId !== i.uid))) out.add('/mesajlar');
  if ((i.contacts ?? []).some((c) => c.toId === i.uid && c.status === 'bekliyor')) out.add('/mesajlar');
  if (newer('duyurular', i.notices.filter((n) => n.senderId !== i.uid))) out.add('/duyurular');
  const comments = i.myPosts.flatMap((p) => (p.comments ?? []).filter((c) => c.userId !== i.uid).map((c) => ({ createdAt: c.at })));
  if (newer('sosyal', [...i.posts.filter((p) => p.authorId !== i.uid), ...comments])) out.add('/sosyal');
  if (newer('sporcularim', i.workouts)) out.add('/sporcularim');
  if (i.prereg.some((p) => p.status === 'yeni')) out.add('/kayit');
  if (newer('antrenman', i.watch)) out.add('/antrenman');
  if (newer('performans', i.results)) out.add('/performans');
  return out;
}

export const groupBadge = (items: { to: string }[], badges: Set<string>) => items.some((i) => badges.has(i.to));
