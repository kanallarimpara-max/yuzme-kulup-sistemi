import type { Role } from './types';

/** Gelişim sürecindeki sayfalar. Menüde görünür, açılınca bilgilendirme gösterilir. Süper admin sistem sahibi olduğu için açık kalır. */
const LOCKED = ['/sezon-plani', '/market', '/beslenme', '/barajlar'];

export const DEV_LOCK_TEXT = 'Bu özelliğimiz şu an gelişim sürecindedir. Lütfen yöneticimizle iletişime geçin.';

export function devLocked(role: Role, path: string) {
  return role !== 'super' && LOCKED.includes(path);
}
