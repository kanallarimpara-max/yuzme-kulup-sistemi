import { useCallback, useEffect, useState } from 'react';
import { syncClock } from '../lib/clock';
import { useSession } from '../lib/session';
import { db, useCollection } from '../lib/store';
import type { TimerDoc, TimerLane, Workout } from '../lib/types';

/**
 * Kulvar listesi tek kayıtta tutulur. Kayıt okunmadan yazılırsa boş liste var olan kulvarların üstüne yazılır ve
 * kulvarlar silinir; bu yüzden ilk okuma gelmeden yazma reddedilir.
 */
export function laneWrite(loaded: boolean, id: string, clubId: string, lanes: TimerLane[]) {
  if (!loaded) throw new Error('Kulvarlar yükleniyor, birazdan yeniden dene.');
  return { name: 'timers', id, data: { clubId, lanes } };
}

export function useTimerDoc() {
  const { user } = useSession();
  const clubId = user?.clubId ?? '';
  const id = `timer-${user?.id ?? 'none'}`;
  const docs = useCollection<TimerDoc>('timers', { clubId });
  const workouts = useCollection<Workout>('workouts', { clubId });
  // Aynı sorgunun ilk sonucu gelince kayıt okunmuş sayılır; internetsizken cihazdaki kopya da sayılır.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setLoaded(false); return db.watch('timers', { clubId }, () => setLoaded(true)); }, [clubId]);
  const current = docs.find((d) => d.id === id);
  const lanes = current?.lanes ?? [];
  const touchLocked = current?.touchLocked === true;
  useEffect(() => {
    if (!user?.id) return;
    const uid = user.id;
    void syncClock(uid);
    // İnternetsiz açıldıysa bağlantı gelince saat yeniden eşitlenir.
    const retry = () => { void syncClock(uid); };
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [user?.id]);
  // Birleştirerek yazılır; kulvar kaydı başka cihazın koyduğu dokunma kilidini silmez.
  const save = useCallback(async (next: TimerLane[]) => db.batch([laneWrite(loaded, id, clubId, next)]), [loaded, id, clubId]);
  const setTouchLocked = useCallback((on: boolean) => db.batch([{ name: 'timers', id, data: { clubId, touchLocked: on } }]), [id, clubId]);
  return { lanes, workouts, save, touchLocked, setTouchLocked, loaded };
}
