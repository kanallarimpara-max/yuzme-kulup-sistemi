import { useSession } from '../../lib/session';
import { useCollection, useMerged } from '../../lib/store';
import { studentScope } from '../../lib/access';
import { coachPowers, lessonRole } from '../../lib/lessonRoles';
import type { Branch, Lesson, Student } from '../../lib/types';

/**
 * Antrenör yalnız görevli olduğu dersleri ve öğrencilerini, yönetici tüm kulübü görür.
 * Yardımcı ve stajyer öğrenciyi staffIds ile okur; yetkiler `powers` ve `roleOf` ile (src/lib/lessonRoles.ts).
 */
export function useCoachData() {
  const { user } = useSession();
  const clubId = user?.clubId ?? '';
  const isCoach = user?.role === 'coach';
  const allLessons = useCollection<Lesson>('lessons', { clubId });
  const allStudents = useMerged<Student>('students', studentScope(user), isCoach && user ? { clubId, contains: ['staffIds', user.id] } : { skip: true });
  const branches = useCollection<Branch>('branches', { clubId });
  const lessons = isCoach ? allLessons.filter((l) => l.coachIds.includes(user.id)) : allLessons;
  const students = isCoach ? allStudents.filter((s) => s.coachId === user.id || s.staffIds?.includes(user.id)) : allStudents;
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? '';
  const roleOf = (lessonId: string) => {
    if (!isCoach) return 'bas' as const;
    const l = lessons.find((x) => x.id === lessonId);
    return l ? lessonRole(l, user.id) : null;
  };
  /** Öğrenci üzerinde yorum, derece, beceri yetkisi (firestore.rules athleteHead ile aynı). */
  const headFor = (s: Student) => {
    if (!isCoach) return true;
    const l = allLessons.find((x) => x.id === s.lessonId);
    return l?.staff ? l.staff[user.id] === 'bas' : s.coachId === user.id;
  };
  const powers = isCoach ? coachPowers(lessons, user.id, user.headCoach !== false) : { any: true, head: true, lane: true };
  return { user, clubId, lessons, students, branches, branchName, roleOf, headFor, powers };
}
