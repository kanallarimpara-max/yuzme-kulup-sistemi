import { useSession } from '../../lib/session';
import { useCollection } from '../../lib/store';
import { studentScope } from '../../lib/access';
import { WatchUpload } from './WatchUpload';
import type { Student, Workout } from '../../lib/types';

/** Antrenman > Antrenman değerleri: velinin akıllı saat PDF'ini yüklediği sayfa. */
export default function WorkoutValues() {
  const { user } = useSession();
  const clubId = user?.clubId ?? '';
  const students = useCollection<Student>('students', studentScope(user));
  const mine = user ? students.filter((s) => s.parentId === user.id) : [];
  const lessonIds = [...new Set(mine.map((s) => s.lessonId))].sort();
  const workouts = useCollection<Workout>('workouts', lessonIds.length ? { clubId, within: ['lessonId', lessonIds] } : { skip: true });
  if (!user) return null;
  return (
    <div className="stack">
      <header className="page-head"><div><h1>Antrenman değerleri</h1><p className="page-meta">Sporcunun akıllı saatinden aldığın antrenman PDF'ini buradan yükle. Nabız ve oksijen değerleri antrenörün analizlerine eklenir.</p></div></header>
      {mine.length === 0
        ? <section className="card"><p className="muted">Kaydınız tamamlandığında saat verisi buradan yüklenebilir.</p></section>
        : <WatchUpload user={user} students={mine} workouts={workouts} />}
    </div>
  );
}
