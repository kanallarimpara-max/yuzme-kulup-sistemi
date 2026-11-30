import { useEffect, useSyncExternalStore } from 'react';
import { refreshRanks, workerEnabled, type RankRefreshState } from './worker';

export type RankCheck = { state: RankRefreshState | 'failed'; at: number };

// Asıl sınır Worker'dadır (worker/rankRefresh.js). Bu süre, açık kalan uygulamanın boşuna sormasını önler.
const GAP_MS = 30 * 60000;
let current: RankCheck | null = null;
const listeners = new Set<() => void>();
const set = (next: RankCheck | null) => {
  current = next;
  listeners.forEach((l) => l());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useRankCheck = () => useSyncExternalStore(subscribe, () => current);

/** Oturum açılınca ve uygulamaya geri dönülünce kontrol ister. Ekranı bekletmez; yeni veri Firestore'dan kendiliğinden gelir. */
export function useRankRefresh(uid?: string) {
  useEffect(() => {
    if (!workerEnabled || !uid) return;
    let alive = true;
    let asked = 0;
    const ask = () => {
      if (document.visibilityState !== 'visible' || Date.now() - asked < GAP_MS) return;
      asked = Date.now();
      refreshRanks().then((state) => {
        if (alive) set({ state, at: Date.now() });
      }).catch(() => {
        if (!alive) return;
        asked = 0;
        set({ state: 'failed', at: Date.now() });
      });
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', ask);
      set(null);
    };
  }, [uid]);
}
