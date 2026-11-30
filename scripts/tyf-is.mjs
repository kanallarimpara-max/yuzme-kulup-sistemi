import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { parseCalendarPages, validCalendar } from '../src/lib/tyfCalendar.ts';
const require = createRequire(import.meta.url);
const pdfjs = await import(pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href);

export async function pagesOf(data) {
  const task = pdfjs.getDocument({ data: new Uint8Array(data), verbosity: 0, isEvalSupported: false });
  const doc = await task.promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n += 1) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    pages.push(items.flatMap((i) => ('str' in i ? [{ x: i.transform[4], y: i.transform[5], w: i.width, text: i.str }] : [])));
  }
  await task.destroy();
  return pages;
}

/** TYF'nin "2026-2027" gibi bir sezon için yayımladığı resmî faaliyet takvimi. */
export async function calendarOf(season) {
  const open = async (url) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
    if (!res.ok) throw new Error(`Takvim indirilemedi: HTTP ${res.status}`);
    return res;
  };
  const html = await (await open(`https://www.tyf.gov.tr/haber/${season}-sezonu-yuzme-faaliyet-takvimi-yayinda.html`)).text();
  // Revize edilen takvim aynı sayfaya yeni adla eklenir; en son yüklenen dosya alınır.
  const links = [...new Set([...html.matchAll(/href="(https:\/\/dosya\.tyf\.gov\.tr\/public\/upload\/0\/(20\d\d-\d\d)\/[^"]*Faaliyet-Takvimi[^"]*\.pdf)"/gi)].map((m) => m[1]))];
  if (!links.length) throw new Error('Faaliyet takvimi bağlantısı bulunamadı.');
  const month = (link) => link.match(/\/(20\d\d-\d\d)\//)[1];
  const source = links.sort((a, b) => month(a).localeCompare(month(b))).at(-1);
  const events = parseCalendarPages(await pagesOf(await (await open(source)).arrayBuffer()));
  // Okuma bozulduysa (biçim değiştiyse) eksik takvim kullanılmaz.
  if (events.length < 10 || !validCalendar(events)) throw new Error(`Takvim şüpheli okundu: ${events.length} yarış.`);
  return { source, events };
}

export async function jobClient() {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: tokenUrl, ACTIONS_ID_TOKEN_REQUEST_TOKEN: tokenKey, WORKER_URL: worker } = process.env;
  if (!tokenUrl || !tokenKey || !worker) throw new Error('GitHub kimliği veya Worker adresi yok.');
  let id;
  let refreshAt = 0;
  return async (path, body) => {
    if (Date.now() >= refreshAt) {
      id = await (await fetch(`${tokenUrl}&audience=yuzme-kulup-worker`, { headers: { Authorization: `Bearer ${tokenKey}` } })).json();
      refreshAt = Date.now() + 120000;
    }
    const res = await fetch(`${worker.replace(/\/$/, '')}${path}`, {
      method: 'POST', headers: { Authorization: `Bearer ${id.value}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${path} başarısız: ${res.status} ${json.error ?? ''}`);
    return json;
  };
}
