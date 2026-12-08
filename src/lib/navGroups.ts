/** Menü grupları. Her rol yalnız yetkili olduğu maddeleri görür; gruplama bunun üstüne yapılır. */
export const NAV_GROUPS: { id: string; label: string; paths: string[] }[] = [
  { id: 'dersler', label: 'Dersler ve sporcular', paths: ['/dersler', '/musaitlik', '/yoklama', '/ogrencilerim', '/ogrenciler', '/sporcularim', '/kayit', '/on-kayit-ayar', '/beceri', '/ders-analizi', '/doluluk'] },
  { id: 'antrenman', label: 'Antrenman', paths: ['/antrenman', '/kronometre/kontrol', '/derece', '/antrenman-pazari', '/antrenman-degerleri', '/beslenme', '/sezon-plani'] },
  { id: 'yaris', label: 'Yarış', paths: ['/takvim', '/yaris-gunu', '/canli-sonuclar', '/barajlar', '/performans', '/turkiye-siralamasi'] },
  { id: 'kulup', label: 'Kulüp', paths: ['/kulup', '/personel', '/kayit-ayarlari', '/finans', '/borclar'] },
  { id: 'platform', label: 'Platform', paths: ['/platform', '/sonuc-yukle', '/kredi-yonetimi'] },
  { id: 'iletisim', label: 'İletişim', paths: ['/mesajlar', '/sosyal', '/duyurular'] },
  { id: 'hesap', label: 'Hesap', paths: ['/kredilerim', '/market', '/ayarlar'] },
];

export type MenuEntry<T> = { kind: 'link'; item: T } | { kind: 'group'; id: string; label: string; items: T[] };

/**
 * Rolün menü maddelerini gruplar. Grupsuz maddeler (Panel gibi) en üstte kendi sıralarıyla kalır;
 * gruplar NAV_GROUPS sırasıyla gelir. Tek maddesi kalan grup düz bağlantı olur.
 */
export function buildMenu<T extends { to: string }>(items: T[]): MenuEntry<T>[] {
  const grouped = new Set(NAV_GROUPS.flatMap((g) => g.paths));
  const out: MenuEntry<T>[] = items.filter((i) => !grouped.has(i.to)).map((item) => ({ kind: 'link', item }));
  for (const g of NAV_GROUPS) {
    const members = g.paths.flatMap((p) => items.filter((i) => i.to === p));
    if (members.length === 1) out.push({ kind: 'link', item: members[0] });
    else if (members.length > 1) out.push({ kind: 'group', id: g.id, label: g.label, items: members });
  }
  return out;
}

/** Açık sayfanın bulunduğu grup; sayfa grupta değilse null. */
export function groupOf<T extends { to: string }>(menu: MenuEntry<T>[], pathname: string): string | null {
  const g = menu.find((e) => e.kind === 'group' && e.items.some((i) => i.to === pathname));
  return g && g.kind === 'group' ? g.id : null;
}
