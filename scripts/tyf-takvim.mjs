// TYF sezon faaliyet takvimini okur, src/data/calendar.json dosyasına yazar.
// GitHub işinde (WORKER_URL ve GitHub kimliği varsa) sonucu Worker'a da gönderir: node scripts/tyf-takvim.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { calendarOf } from './tyf-is.mjs';

const SEASON = '2026-2027';

const { source, events } = await calendarOf(SEASON);

mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/calendar.json', `${JSON.stringify({ season: SEASON, source, events }, null, 1)}\n`);
console.log(`Takvim okundu: ${events.length} yarış (${events.filter((e) => !e.international).length} yurt içi).`);

const { ACTIONS_ID_TOKEN_REQUEST_URL: tokenUrl, ACTIONS_ID_TOKEN_REQUEST_TOKEN: tokenKey, WORKER_URL: worker } = process.env;
if (tokenUrl && tokenKey && worker) {
  const id = await (await fetch(`${tokenUrl}&audience=yuzme-kulup-worker`, { headers: { Authorization: `Bearer ${tokenKey}` } })).json();
  const sent = await fetch(`${worker.replace(/\/$/, '')}/calendar/publish`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${id.value}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ season: SEASON, source, events }),
  });
  const body = await sent.json().catch(() => ({}));
  if (!sent.ok) throw new Error(`Yayın başarısız: ${sent.status} ${body.error ?? ''}`);
  console.log(body.changed ? 'Takvim güncellendi.' : 'Takvimde değişiklik yok.');
}
