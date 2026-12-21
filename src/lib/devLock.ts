import type { Role } from './types';

/** Barajlar geçici olarak gizli (2026-12-21, kullanıcı isteği). false yapınca sayfa, performans ve ders analizi barajları geri gelir. */
const STANDARDS_HIDDEN = true;

/** Gelişim sürecindeki sayfalar. Menüde görünür, açılınca bilgilendirme gösterilir. Süper admin sistem sahibi olduğu için açık kalır. */
const LOCKED = ['/sezon-plani', '/market', '/beslenme', ...(STANDARDS_HIDDEN ? ['/barajlar'] : [])];

export const DEV_LOCK_TEXT = 'Bu özelliğimiz şu an gelişim sürecindedir. Lütfen yöneticimizle iletişime geçin.';

export function devLocked(role: Role, path: string) {
  return role !== 'super' && LOCKED.includes(path);
}

/** Baraj verisi kulüp rollerinde gösterilmez ve hesaba katılmaz; süper admin görmeye devam eder. */
export const standardsHidden = (role?: Role) => STANDARDS_HIDDEN && role !== 'super';

// Aynı boş liste döner; useMemo bağımlılıkları her çizimde değişmez.
const NONE: never[] = [];
export function visibleStandards<T>(role: Role | undefined, list: T[]): T[] {
  return standardsHidden(role) ? NONE : list;
}
