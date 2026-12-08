import { describe, expect, it } from 'vitest';
import { buildMenu, groupOf } from './navGroups';

const item = (to: string) => ({ to });

describe('menü grupları', () => {
  // Antrenörün bugünkü menüsü (NAV sırasıyla).
  const coach = ['/panel', '/yoklama', '/ogrencilerim', '/derece', '/yaris-gunu', '/beceri', '/takvim', '/beslenme', '/sezon-plani',
    '/canli-sonuclar', '/performans', '/ders-analizi', '/barajlar', '/antrenman', '/musaitlik', '/kronometre/kontrol', '/mesajlar',
    '/sosyal', '/duyurular', '/turkiye-siralamasi', '/kredilerim', '/antrenman-pazari', '/market', '/ayarlar'].map(item);

  it('antrenör 24 madde yerine 6 başlık görür, panel tek bağlantı kalır', () => {
    const menu = buildMenu(coach);
    expect(menu.map((e) => (e.kind === 'link' ? e.item.to : e.id))).toEqual(['/panel', 'dersler', 'antrenman', 'yaris', 'iletisim', 'hesap']);
  });

  it('grup sırası eski listeye değil, grup tanımına göredir (yönetici)', () => {
    const admin = ['/panel', '/dersler', '/finans', '/doluluk', '/personel', '/kulup', '/ogrenciler', '/yaris-gunu', '/beceri', '/takvim',
      '/sezon-plani', '/canli-sonuclar', '/performans', '/ders-analizi', '/barajlar', '/kronometre/kontrol', '/mesajlar', '/sosyal',
      '/duyurular', '/turkiye-siralamasi', '/market', '/ayarlar'].map(item);
    expect(buildMenu(admin).map((e) => (e.kind === 'link' ? e.item.to : e.id))).toEqual(
      ['/panel', 'dersler', 'antrenman', 'yaris', 'kulup', 'iletisim', 'hesap']);
  });

  it('kayıt ve ödeme ayarları kulüp grubunda, personelden sonra', () => {
    const kulup = buildMenu(['/panel', '/kulup', '/personel', '/kayit-ayarlari', '/finans', '/borclar'].map(item)).find((e) => e.kind === 'group' && e.id === 'kulup');
    expect(kulup?.kind === 'group' && kulup.items.map((i) => i.to)).toEqual(['/kulup', '/personel', '/kayit-ayarlari', '/finans', '/borclar']);
  });

  it('süper adminde platform iletişimden önce gelir', () => {
    const sup = ['/panel', '/mesajlar', '/sosyal', '/turkiye-siralamasi', '/platform', '/sonuc-yukle', '/kredi-yonetimi', '/market', '/ayarlar'].map(item);
    expect(buildMenu(sup).map((e) => (e.kind === 'link' ? e.item.to : e.id))).toEqual(['/panel', '/turkiye-siralamasi', 'platform', 'iletisim', 'hesap']);
  });

  it('antrenman, kronometre ve antrenman derecesi aynı grupta', () => {
    const antrenman = buildMenu(coach).find((e) => e.kind === 'group' && e.id === 'antrenman');
    expect(antrenman?.kind === 'group' && antrenman.items.map((i) => i.to)).toEqual(
      ['/antrenman', '/kronometre/kontrol', '/derece', '/antrenman-pazari', '/beslenme', '/sezon-plani']);
  });

  it('rolde tek maddesi kalan grup düz bağlantı olur', () => {
    const menu = buildMenu(['/panel', '/takvim', '/mesajlar', '/sosyal'].map(item));
    expect(menu).toEqual([
      { kind: 'link', item: { to: '/panel' } },
      { kind: 'link', item: { to: '/takvim' } },
      { kind: 'group', id: 'iletisim', label: 'İletişim', items: [{ to: '/mesajlar' }, { to: '/sosyal' }] },
    ]);
  });

  it('gruba yazılmamış yeni sayfa kaybolmaz, düz bağlantı olur', () => {
    const menu = buildMenu(['/panel', '/yeni-sayfa', '/mesajlar', '/sosyal'].map(item));
    expect(menu[1]).toEqual({ kind: 'link', item: { to: '/yeni-sayfa' } });
  });

  it('açık sayfanın grubu bulunur', () => {
    const menu = buildMenu(coach);
    expect(groupOf(menu, '/kronometre/kontrol')).toBe('antrenman');
    expect(groupOf(menu, '/panel')).toBeNull();
  });
});
