/**
 * Derste antrenör görevleri. Baş antrenör her şeyi yapar; yardımcı okur, yoklama alır ve kulvar sistemini kullanır;
 * stajyer yalnız okur ve yoklama alır. Görev haritası olmayan eski derste bütün antrenörler baş antrenördür.
 * Aynı kurallar firestore.rules (lessonRole) ve Worker /ai/session içinde de uygulanır.
 */
export type StaffRole = 'bas' | 'yardimci' | 'stajyer';
export const STAFF_LABEL: Record<StaffRole, string> = { bas: 'Baş antrenör', yardimci: 'Yardımcı antrenör', stajyer: 'Stajyer' };

type StaffLesson = { coachIds: string[]; staff?: Partial<Record<string, StaffRole>> };

export function lessonRole(lesson: StaffLesson, uid: string): StaffRole | null {
  if (lesson.staff) return lesson.staff[uid] ?? null;
  return lesson.coachIds.includes(uid) ? 'bas' : null;
}

/** Antrenörün bütün derslerindeki en geniş yetkisi. Ders dışı kütüphane antrenmanı için terfi (headCoach) bakılır. */
export function coachPowers(lessons: StaffLesson[], uid: string, headCoach = false) {
  const roles = lessons.map((l) => lessonRole(l, uid)).filter((r): r is StaffRole => Boolean(r));
  const head = roles.includes('bas') || (roles.length === 0 && headCoach);
  return { any: roles.length > 0, head, lane: head || roles.includes('yardimci') };
}

/** Baş antrenör görevi yöneticinin terfisiyle verilir; alanı olmayan eski antrenörler baş antrenör sayılır. */
export const canBeHead = (user: { headCoach?: boolean }) => user.headCoach !== false;
