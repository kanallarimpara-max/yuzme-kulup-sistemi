import { useEffect, useMemo, useState } from 'react';
import { db, useCollection, type Scope } from './store';
import { initialSeen, menuBadges, SEEN_KEY, type Seen } from './menuBadges';
import type { Contact, Message, Notice, Post, PreReg, Student, SwimResult, User, WatchSession, Workout } from './types';

const SKIP: Scope = { skip: true };

/**
 * Menüde nokta yanacak sayfalar. Yalnız son görülmeden sonraki kayıtlar dinlenir (ücretsiz okuma kotası).
 * Açık sayfanın noktası yanarsa o an görülmüş sayılır.
 */
export function useMenuBadges(user: User, paths: string[], pathname: string): Set<string> {
  const uid = user.id;
  const [seen, setSeen] = useState<{ uid: string; value: Seen | null } | null>(null);
  useEffect(() => db.watch('menuSeen', { id: uid }, (rows) => setSeen({ uid, value: (rows[0] as Seen | undefined) ?? null })), [uid]);
  const loaded = seen?.uid === uid;
  const value = loaded ? seen.value : null;

  // İlk kez: eski içerik yanmasın diye her sayfa şimdi görülmüş sayılır.
  useEffect(() => {
    if (loaded && !value) void db.batch([{ name: 'menuSeen', id: uid, data: initialSeen(Date.now()) }]).catch(() => undefined);
  }, [loaded, value, uid]);

  const on = (path: string) => Boolean(value) && paths.includes(path);
  const after = (path: keyof typeof SEEN_KEY): [string, number] => ['createdAt', value?.[SEEN_KEY[path]] ?? Date.now()];
  const club = user.clubId ? { clubId: user.clubId } : {};

  const messages = useCollection<Message>('messages', on('/mesajlar') ? { contains: ['memberIds', uid], after: after('/mesajlar') } : SKIP);
  const notices = useCollection<Notice>('notices', on('/duyurular') ? { ...club, contains: ['recipientIds', uid], after: after('/duyurular') } : SKIP);
  const posts = useCollection<Post>('posts', on('/sosyal') ? { contains: ['audience', uid], after: after('/sosyal') } : SKIP);
  const myPosts = useCollection<Post>('posts', on('/sosyal') ? { eq: ['authorId', uid], contains: ['audience', uid] } : SKIP);
  const kids = useCollection<Student>('students', on('/sporcularim') ? { ...club, eq: ['parentId', uid] } : SKIP);
  const lessonIds = [...new Set(kids.map((s) => s.lessonId))].sort();
  const workouts = useCollection<Workout>('workouts', on('/sporcularim') && lessonIds.length ? { ...club, within: ['lessonId', lessonIds], after: after('/sporcularim') } : SKIP);
  const contacts = useCollection<Contact>('contacts', on('/mesajlar') ? { contains: ['memberIds', uid] } : SKIP);
  const prereg = useCollection<PreReg>('prereg', on('/kayit') ? { ...club, eq: ['status', 'yeni'] } : SKIP);
  const watch = useCollection<WatchSession>('watchSessions', on('/antrenman') && user.role === 'coach' ? { ...club, eq: ['coachId', uid], after: after('/antrenman') } : SKIP);
  const results = useCollection<SwimResult>('results', on('/performans') && user.role === 'parent' ? { ...club, eq: ['parentId', uid], after: after('/performans') } : SKIP);

  const badges = useMemo(
    () => menuBadges({ uid, seen: value, messages, notices, posts, myPosts, workouts, prereg, watch, results, contacts }),
    [uid, value, messages, notices, posts, myPosts, workouts, prereg, watch, results, contacts],
  );

  const current = pathname in SEEN_KEY ? SEEN_KEY[pathname as keyof typeof SEEN_KEY] : null;
  const lit = badges.has(pathname);
  useEffect(() => {
    if (current && lit) void db.batch([{ name: 'menuSeen', id: uid, data: { [current]: Date.now() } }]).catch(() => undefined);
  }, [current, lit, uid]);

  return badges;
}
