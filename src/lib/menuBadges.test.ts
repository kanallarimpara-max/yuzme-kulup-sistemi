import { describe, expect, it } from 'vitest';
import { groupBadge, menuBadges, initialSeen, SEEN_KEY } from './menuBadges';

const base = { uid: 'me', messages: [], notices: [], posts: [], myPosts: [], workouts: [], prereg: [], watch: [], results: [], contacts: [] };
const seen = Object.fromEntries(Object.values(SEEN_KEY).map((k) => [k, 100]));

describe('menuBadges', () => {
  it('başkasından gelen yeni mesaj Mesajlar noktasını yakar, kendi mesajım yakmaz', () => {
    expect(menuBadges({ ...base, seen, messages: [{ senderId: 'me', createdAt: 200 }] }).has('/mesajlar')).toBe(false);
    expect(menuBadges({ ...base, seen, messages: [{ senderId: 'o', createdAt: 200 }] }).has('/mesajlar')).toBe(true);
    expect(menuBadges({ ...base, seen, messages: [{ senderId: 'o', createdAt: 50 }] }).has('/mesajlar')).toBe(false);
  });

  it('duyuru, ön kayıt, antrenman, saat verisi ve derece kendi sayfasını yakar', () => {
    const b = menuBadges({
      ...base, seen,
      notices: [{ senderId: 'o', createdAt: 150 }],
      prereg: [{ status: 'yeni', createdAt: 150 }, { status: 'kayitli', createdAt: 300 }],
      workouts: [{ createdAt: 150 }], watch: [{ createdAt: 150 }], results: [{ createdAt: 150 }],
    });
    expect([...b].sort()).toEqual(['/antrenman', '/duyurular', '/kayit', '/performans', '/sporcularim']);
  });

  it('kayıtlı ön kayıt ve eski kayıtlar yakmaz', () => {
    expect(menuBadges({ ...base, seen, prereg: [{ status: 'kayitli', createdAt: 300 }] }).size).toBe(0);
  });

  it('sosyalde bana açık yeni gönderi ya da gönderime başkasının yorumu yakar', () => {
    expect(menuBadges({ ...base, seen, posts: [{ authorId: 'me', createdAt: 300 }] }).has('/sosyal')).toBe(false);
    expect(menuBadges({ ...base, seen, posts: [{ authorId: 'o', createdAt: 300 }] }).has('/sosyal')).toBe(true);
    const mine = { authorId: 'me', createdAt: 10, comments: [{ userId: 'me', at: 300 }] };
    expect(menuBadges({ ...base, seen, myPosts: [mine] }).has('/sosyal')).toBe(false);
    expect(menuBadges({ ...base, seen, myPosts: [{ ...mine, comments: [{ userId: 'o', at: 300 }] }] }).has('/sosyal')).toBe(true);
  });

  it('görülme kaydı yokken hiçbir nokta yanmaz', () => {
    expect(menuBadges({ ...base, seen: null, messages: [{ senderId: 'o', createdAt: 999 }] }).size).toBe(0);
  });

  it('ilk kayıt bütün sayfaları şimdi görülmüş sayar', () => {
    expect(initialSeen(500)).toEqual(Object.fromEntries(Object.values(SEEN_KEY).map((k) => [k, 500])));
  });

  it('grup başlığı içindeki sayfalardan biri yanıyorsa yanar', () => {
    const b = new Set(['/mesajlar']);
    expect(groupBadge([{ to: '/sosyal' }, { to: '/mesajlar' }], b)).toBe(true);
    expect(groupBadge([{ to: '/sosyal' }], b)).toBe(false);
  });
  it('bekleyen ön kayıt, sayfa görülmüş olsa da işlenene kadar Kayıt noktasını yakar', () => {
    expect(menuBadges({ ...base, seen, prereg: [{ status: 'yeni', createdAt: 50 }] }).has('/kayit')).toBe(true);
    expect(menuBadges({ ...base, seen, prereg: [{ status: 'kayitli', createdAt: 50 }] }).has('/kayit')).toBe(false);
  });

  it('bana gelen bekleyen bağlantı isteği Mesajlar noktasını yakar; gönderdiğim ya da kabul edilen yakmaz', () => {
    const c = (fromId: string, toId: string, status: string) => ({ fromId, toId, status, createdAt: 50 });
    expect(menuBadges({ ...base, seen, contacts: [c('o', 'me', 'bekliyor')] }).has('/mesajlar')).toBe(true);
    expect(menuBadges({ ...base, seen, contacts: [c('me', 'o', 'bekliyor')] }).has('/mesajlar')).toBe(false);
    expect(menuBadges({ ...base, seen, contacts: [c('o', 'me', 'kabul')] }).has('/mesajlar')).toBe(false);
  });
});
