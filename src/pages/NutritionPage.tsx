import { useEffect, useState } from 'react';
import { useSession } from '../lib/session';
import { useCollection } from '../lib/store';
import { studentScope, athleteRecordScope } from '../lib/access';
import { istanbulDate } from '../lib/format';
import type { Lesson, Student, RaceEntry } from '../lib/types';
import { CoachMenu, useTargets } from './SeasonPlan';
import { NutritionForm } from './SeasonStaffAthlete';
import { ParentMenu } from './SeasonParent';
import { ParentAllergens } from './ParentAllergens';

export default function NutritionPage() {
  const { user } = useSession();
  const [picked, setPicked] = useState('');
  const [allergySaves, setAllergySaves] = useState(0);
  const [today, setToday] = useState(istanbulDate());
  useEffect(() => { const timer = setInterval(() => setToday(istanbulDate()), 15000); return () => clearInterval(timer); }, []);
  const lessons = useCollection<Lesson>('lessons', user?.clubId ? { clubId: user.clubId } : { skip: true });
  const students = useCollection<Student>('students', studentScope(user));
  const allowed = lessons.filter(l => user?.role !== 'coach' || l.coachIds.includes(user.id));
  const lesson = allowed.find(l => l.id === picked) ?? allowed[0];
  const child = students.find(s => s.id === picked) ?? students[0];
  return <div className="page"><header className="page-head"><h1>Beslenme ve yarış günü menüsü</h1></header>
    {user?.role === 'parent' ? <>
      {students.length > 1 && <label>Sporcu<select value={child?.id ?? ''} onChange={e => setPicked(e.target.value)}>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>}
      {child ? <><ParentAllergens key={child.id} child={child} onSaved={() => setAllergySaves(n => n + 1)} /><ParentMenu key={child.id + today + allergySaves} studentId={child.id} today={today} /></> : <p>Kayıtlı sporcu bulunamadı.</p>}
    </> : lesson ? <>
      <label>Ders<select value={lesson.id} onChange={e => setPicked(e.target.value)}>{allowed.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
      <CoachNutrition key={lesson.id} lesson={lesson} students={students.filter(s => s.lessonId === lesson.id)} />
    </> : <p>Menü hazırlamak için size atanmış bir ders gerekli.</p>}
  </div>;
}
function CoachNutrition({ lesson, students }: { lesson: Lesson; students: Student[] }) {
  const { user } = useSession();
  const [date, setDate] = useState(istanbulDate());
  const [selected, setSelected] = useState('');
  const [saves, setSaves] = useState(0);
  const { targets } = useTargets(lesson);
  const entries = useCollection<RaceEntry>('raceEntries', athleteRecordScope(user));
  const child = students.find(s => s.id === selected) ?? students[0];
  return <>
    <p>Yapay zekâ kayıtlı antrenman setlerini, süreyi, zorluğu ve yarış dönemini değerlendirir. Menü alerji bilgilerine ve varsa diyetisyenin planına göre uyarlanır. Veli ancak sizin onayınızdan sonra görür.</p>
    <label>Menü tarihi<input type="date" min={istanbulDate()} value={date} onChange={e => setDate(e.target.value)} /></label>
    <CoachMenu lesson={lesson} students={students} date={date} entries={entries} targets={targets} saves={saves} />
    {child && <section className="card stack"><h2>Diyetisyen planı ve alerji bilgileri</h2>
      <label>Sporcu<select value={child.id} onChange={e => setSelected(e.target.value)}>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>
      <NutritionForm key={child.id} child={child} onSaved={() => setSaves(n => n + 1)} />
    </section>}
  </>;
}
