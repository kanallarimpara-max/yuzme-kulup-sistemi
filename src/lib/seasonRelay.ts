import { isRaceResult, type Student, type SwimResult } from './types';

type Leg = { student: Student; result: SwimResult };
type Team = { time: number; legs: Leg[] };

export function bestRelay(students: Student[], results: SwimResult[], pool: string, distance: number, medley: boolean) {
  const strokes = medley ? ['sirt', 'kurbaga', 'kelebek', 'serbest'] : Array<string>(4).fill('serbest');
  const eligible = results.filter(r => r.pool === pool && r.distance === distance && r.timeMs > 0 && isRaceResult(r));
  const teams = new Map<number, Team>([[0, { time: 0, legs: [] }]]);
  for (const student of students) {
    const own = eligible.filter(r => r.studentId === student.id).sort((a, b) => a.timeMs - b.timeMs);
    // Her turda önceki takımlardan başla. Bir sporcu yalnız bir ayağı yüzebilir.
    for (const [mask, team] of [...teams]) {
      strokes.forEach((stroke, i) => {
        const bit = 1 << i;
        if (mask & bit) return;
        const result = own.find(r => r.stroke === stroke);
        if (!result) return;
        const time = team.time + result.timeMs;
        const next = mask | bit;
        if (time >= (teams.get(next)?.time ?? Infinity)) return;
        const legs = team.legs.slice();
        legs[i] = {student, result};
        teams.set(next, {time, legs});
      });
    }
  }
  return teams.get(15);
}
