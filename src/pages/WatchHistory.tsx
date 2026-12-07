import { Watch } from 'lucide-react';
import { dateTr } from '../lib/format';
import { workoutDistance } from '../lib/watch';
import type { WatchSession, Workout } from '../lib/types';

const val = (n: number | undefined, prefix = '') => (n === undefined ? '—' : `${prefix}${n}`);

/** Sporcunun son saat kayıtları. Mesafe antrenmandan gelir; antrenmanı yoksa saatin ölçtüğü mesafe gösterilir. */
export function WatchHistory({ sessions, workouts }: { sessions: WatchSession[]; workouts: Workout[] }) {
  const list = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  return (
    <section className="card stack">
      <h2><Watch size={18} /> Saat verisi</h2>
      {list.length === 0 ? <p className="muted">Veli henüz saat verisi yüklemedi.</p> : <div className="table-wrap"><table>
        <thead><tr><th>Tarih</th><th>Antrenman</th><th>Mesafe</th><th>Ort. nabız</th><th>En yüksek</th><th>Oksijen</th><th>Kalori</th></tr></thead>
        <tbody>{list.map((s) => {
          const w = s.workoutId ? workouts.find((x) => x.id === s.workoutId) : undefined;
          return <tr key={s.id}>
            <td>{dateTr(s.date)}</td>
            <td>{w?.title ?? <span className="muted">Eşleşen antrenman yok</span>}</td>
            <td>{w ? `${workoutDistance(w)} m` : s.metrics.distanceM ? <span className="muted">{s.metrics.distanceM} m (saat)</span> : '—'}</td>
            <td>{val(s.metrics.avgHr)}</td><td>{val(s.metrics.maxHr)}</td><td>{val(s.metrics.avgSpo2, '%')}</td><td>{val(s.metrics.calories)}</td>
          </tr>;
        })}</tbody>
      </table></div>}
    </section>
  );
}
