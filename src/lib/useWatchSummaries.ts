import { useMemo } from 'react';
import { useCollection } from './store';
import { watchScope } from './access';
import { istanbulDate } from './format';
import { watchSummary, type WatchSummary } from './watch';
import type { User, WatchSession, Workout } from './types';

/** Antrenör ve yönetici ekranları için sporcu başına son 30 günün saat özeti. */
export function useWatchSummaries(user: User | null | undefined) {
  const sessions = useCollection<WatchSession>('watchSessions', watchScope(user));
  const staff = Boolean(user && !user.accountPlan && ['coach', 'admin'].includes(user.role));
  const workouts = useCollection<Workout>('workouts', staff && sessions.length ? { clubId: user!.clubId } : { skip: true });
  return useMemo(() => {
    const today = istanbulDate();
    const cache = new Map<string, WatchSummary | null>();
    const summaryOf = (studentId: string) => {
      if (!cache.has(studentId)) cache.set(studentId, watchSummary(sessions.filter((s) => s.studentId === studentId), workouts, today));
      return cache.get(studentId)!;
    };
    return { sessions, workouts, summaryOf };
  }, [sessions, workouts]);
}
