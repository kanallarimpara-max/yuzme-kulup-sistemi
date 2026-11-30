// Önbellekte yalnız TYF'nin yayımladığı sonuçlar bulunur; uygulamadaki öğrenci listesi bellekte kalır.
import { createHash } from 'node:crypto';

import { gzipSync, gunzipSync } from 'node:zlib';
import { pagesOf, jobClient, calendarOf } from './tyf-is.mjs';
import { parseResultList, RESULT_LIST_URL, poolFor, poolOfInfo } from '../src/lib/tyfToplu.ts';
import { normalizeMeetUrl, parseMeetPage } from '../src/lib/tyfLinks.ts';
import { liveRankMarks, archiveMarks } from '../src/lib/rankingSources.ts';
import { nationalRanks } from '../src/lib/nationalRanking.ts';

const call = await jobClient();
let state;
let indexVersion;
let publishPending = true;
let sourceSignature = '';
const watch = process.argv.includes('--watch');
const year = new Date().getUTCFullYear();
// Parçalar pasif yuvaya yazılır. Yalnız son yazım etkin yuvayı değiştirir.
const cacheCall = (id,payload) => call('/results/rank-cache',{id:year+'-'+id,payload});
// Durum yazılamazsa sıralama yine de sürer.
const report = body => call('/results/rank-status',body).then(()=>true,error=>{ console.error('Durum yazılamadı:',error.message); return false; });
let manifest;
let cache;
try {
  manifest = JSON.parse((await cacheCall('current')).payload ?? 'null');
  const chunks = [];
  for (let i=0;i<(manifest?.count ?? 0);i++) {
    const piece = await cacheCall(manifest.slot+'-'+i);
    if (!piece.payload) throw Error('Sonuç arşivinde parça eksik.');
    chunks.push(Buffer.from(piece.payload,'base64'));
  }
  cache = manifest ? JSON.parse(gunzipSync(Buffer.concat(chunks)).toString()) : {};
} catch(error) { await report({phase:'error'}); throw error; }
// Okuma kuralı değişince ilgili sürüm artırılır; bütün dosyalar bir kez yeniden okunur, bitene kadar yayın değişmez.
// archive-5: diskalifiye süreler alınmaz, havuz boyu hesap anında bulunur, ada yapışan sıra numarası atılır. live-4: eski sütun düzeni, bayraklar, kısaltmalar, uzun bloklar.
const archiveVersion = 'archive-5';
const liveVersion = 'live-4';
// Dakikada TYF'ye sorulacak en çok dosya sayısı. Değişmeyen dosya 304 yanıtıyla geçilir, indirilmez.
const LIMIT = {revised:40, active:10, archive:2, old:10};
const RETRY_MS = 5*60000;
const MAX_BYTES = 80_000_000;
// Geçerli derece sayısı son yayının bu oranının altına düşerse kaynak bozulmuş sayılır ve eski yayın kalır.
const MIN_KEEP = 0.8;
const retryAt = new Map();
let learned = false;

// Toplu PDF'lerin havuz boyu için resmî takvim. Yıl iki sezona yayılır. Okunamazsa son okunan takvim kullanılır.
async function refreshCalendar() {
  cache.calendar ??= {};
  for (const season of [(year-1)+'-'+year, year+'-'+(year+1)]) {
    try { cache.calendar[season] = (await calendarOf(season)).events.map(({title,startDate,endDate,pool,place})=>({title,startDate,endDate,pool,place})); }
    catch(error) { console.error('Takvim okunamadı ('+season+'), '+(cache.calendar[season] ? 'son kayıt kullanılıyor' : 'kayıt yok')+':',error.message); }
  }
}

/** Arşivi pasif yuvaya yazar. Yuva, 'current' kaydı değişince etkinleşir. */
async function storeCache() {
  const packed=gzipSync(JSON.stringify(cache));
  const partSize=330000;
  const slot=manifest?.slot==='a' ? 'b' : 'a';
  for(let i=0;i<packed.length;i+=partSize) {
    await cacheCall(slot+'-'+(i/partSize),packed.subarray(i,i+partSize).toString('base64'));
  }
  return {slot,count:Math.ceil(packed.length/partSize)};
}

const digest = s => createHash('sha256').update(s).digest('hex');
const get = (url,headers={}) => fetch(url,{cache:'no-store',headers:{'Cache-Control':'no-cache',...headers},signal:AbortSignal.timeout(25000)});

async function scan() {
  const sources = new Map();
  const {version} = await call('/results/rank-version',{});
  if (!state || indexVersion !== version) {
    state = await call('/results/athletes',{});
    indexVersion=version;
  }
  const list = await get(RESULT_LIST_URL);
  if (!list.ok) throw Error('TYF dosya listesi okunamadı.');
  const listed = parseResultList(await list.text());
  if (!listed.length) throw Error('TYF arşiv listesi boş.');
  const archive = listed.filter(f=>Number(f.month.slice(0,4))>=year);
  for (const f of archive) sources.set(f.url,{archive:f});
  const meets = state.meets.filter(m=>m.endDate >= year+'-01-01' || m.startDate >= year+'-01-01');
  let missingMeets=0;
  let failedMeets=0;
  meets.sort((a,b)=>b.startDate.localeCompare(a.startDate));
  const today=new Date(Date.now()+3*3600000).toISOString().slice(0,10);
  for (const m of meets) {
    const url=normalizeMeetUrl(m.url);
    if (!url) continue;
    let events=cache[url]?.events;
    const stale=!events || !m.version || cache[url].version!==m.version;
    // Henüz sonucu olmayan ya da açılamayan yarış sayfası her dakika değil, beş dakikada bir sorulur.
    if (stale && retryAt.get(url)>Date.now()) { if (!events) { missingMeets++; failedMeets++; } }
    else if (stale) {
      if (!m.version) retryAt.set(url,Date.now()+RETRY_MS);
      try {
        const response=await get(url);
        if (!response.ok) throw Error('TYF');
        const detail=parseMeetPage(await response.text(),url);
        const next=detail.sessions.flatMap(s=>s.events).filter(e=>e.resultUrl);
        // Daha önce sonucu olan yarışın bütün bağlantıları kaybolduysa sayfa biçimi değişmiş olabilir; eskisi kalır.
        if (events?.length && !next.length) throw Error('TYF');
        if (next.length || !events || detail.sessions.length) { events=next; cache[url]={version:m.version,events}; }
      } catch { missingMeets++; failedMeets++; retryAt.set(url,Date.now()+RETRY_MS); }
    }
    const pool=poolOfInfo(m.info);
    if (!pool) {missingMeets++;continue;}
    for (const event of events ?? []) sources.set(event.resultUrl.split('?')[0],{event,pool,active:m.startDate<=today && (m.endDate||m.startDate)>=today});
  }
  // Yeni yılın ilk sonucu yayımlanana kadar geçen sezonun sıralaması kalır.
  if (!sources.size && !failedMeets) return;
  const now=Date.now();
  const all = [...sources.entries()];
  const poolOf=(key,s)=>s.pool ?? poolFor(s.archive.title,[...new Set((cache[key]?.rows ?? []).map(r=>r.date))],meets,Object.values(cache.calendar).flat());
  const signatureOf = () => digest(JSON.stringify(all.map(([key,s])=>[key,poolOf(key,s),s.archive?.title]).sort((a,b)=>a[0].localeCompare(b[0]))));
  if (sourceSignature !== signatureOf()) publishPending=true;
  const minute = Math.floor(now / 60000);
  const active = all.filter(([,s])=>s.active);
  const old = all.filter(([,s])=>!s.active && !s.archive).sort(([a],[b])=>a.localeCompare(b));
  const archives = all.filter(([,s])=>s.archive).sort(([a],[b])=>a.localeCompare(b));
  const rotating = (list,count) => Array.from({length:Math.min(count,list.length)},(_,i)=>list[(minute*count+i)%list.length]);
  const parsingOf=s=>s.event ? digest(JSON.stringify([s.pool,s.event.gender,s.event.name])+liveVersion) : digest(archiveVersion);
  const revised = all.filter(([key,s])=>cache[key]?.version!==(s.event?.resultUrl ?? archiveVersion) || cache[key].parsing!==parsingOf(s));
  const ready = ([key])=>!(retryAt.get(key)>now);
  const queue = [...new Map([...revised.filter(ready).slice(0,LIMIT.revised),...rotating(active,LIMIT.active),...rotating(archives,LIMIT.archive),...rotating(old,LIMIT.old)].filter(ready)).entries()];
  let failures=0;
  let changed=0;
  for(let i=0;i<queue.length;i+=6) {
    await Promise.all(queue.slice(i,i+6).map(async ([key,s])=>{
      try {
        const url=s.event?.resultUrl ?? key;
        const version=s.event?.resultUrl ?? archiveVersion;
        const parsing=parsingOf(s);
        const old=cache[key]?.parsing===parsing ? cache[key] : null;
        // Aynı kurallarla okunmuş dosya yalnız değiştiyse indirilir.
        const response=await get(url,{...(old?.etag && {'If-None-Match':old.etag}),...(old?.modified && {'If-Modified-Since':old.modified})});
        if(response.status===304 && old) {
          if(old.version!==version) { old.version=version; learned=true; }
          return;
        }
        if(!response.ok) throw Error('TYF');
        if(Number(response.headers.get('content-length'))>MAX_BYTES) { await response.body?.cancel(); throw Error('PDF boyutu'); }
        const data=await response.arrayBuffer();
        if(data.byteLength>MAX_BYTES) throw Error('PDF boyutu');
        const etag=response.headers.get('etag') ?? '';
        const modified=response.headers.get('last-modified') ?? '';
        const hash=digest(Buffer.from(data));
        if(old?.hash===hash) {
          Object.assign(old,{version,etag,modified});
          learned=true;
          return;
        }
        const pages=await pagesOf(data);
        const rows=s.event ? liveRankMarks(pages,s.event,s.pool) : archiveMarks(pages);
        // Derecesi olan dosya birden boş okunursa biçimi değişmiş ya da dosya bozulmuştur; eski dereceler kalır.
        // Dosya aynı, yalnız okuma kuralı yeniyse yeni sonuç geçerlidir.
        if(!rows.length && cache[key]?.rows?.length && cache[key].hash!==hash) throw Error('PDF boş okundu');
        cache[key]={checked:now,version,hash,parsing,etag,modified,rows};
        changed++;
        publishPending=true;
      } catch { failures++; retryAt.set(key,now+RETRY_MS); }
    }));
  }
  console.log(new Date().toISOString()+' PDF kontrolü: '+queue.length+' adres, '+changed+' yeni veya değişmiş, '+failures+' geçici hata.');
  if (queue.length>=5 && failures===queue.length) throw Error('TYF dosyalarına ulaşılamadı; mevcut yayın korundu.');
  if (!publishPending) return;
  // Eski ve yeni kuralla okunan dosyalar karışırsa aynı sporcu iki kez sayılabilir. Okunamayan dosyalar yayını bekletmez.
  const waiting=manifest ? all.filter(([key,s])=>cache[key]?.rows && cache[key].parsing!==parsingOf(s) && !retryAt.has(key)).length : 0;
  if (waiting) {
    console.log('Yeni okuma kuralı: '+waiting+' dosya bekliyor; mevcut yayın korunuyor.');
    const next={...manifest,...await storeCache()};
    await cacheCall('current',JSON.stringify(next));
    manifest=next;
    return;
  }
  // Havuz boyu bilinmeyen dosyanın dereceleri hiçbir listeye girmez.
  const marks=all.flatMap(([key,s])=>{
    const pool=poolOf(key,s);
    return pool ? (cache[key]?.rows ?? []).map(r=>({...r,pool})) : [];
  }).filter(r=>r.date.startsWith(year+'-'));
  // Dosyalar okunuyor ama hepsi geçen yılın yarışıysa yeni sezon henüz başlamamıştır.
  if (!marks.length && !manifest && all.some(([key])=>cache[key]?.rows?.length)) return;
  if (!marks.length) throw Error('Sıralanabilir sonuç bulunamadı; mevcut yayın korundu.');
  if (marks.length < (manifest?.marks ?? 0)*MIN_KEEP) throw Error('Derece sayısı beklenmedik biçimde azaldı ('+manifest.marks+' → '+marks.length+'); mevcut yayın korundu.');
  // Yeni arşiv ve yayın özeti, sıralama sayfaları başarıyla yazıldıktan sonra etkinleşir.
  const stored=await storeCache();
  const {boards,personal}=nationalRanks(marks,state.athletes,Object.fromEntries(state.clubs.map(c=>[c.id,c.name])));
  // Aynı yarışın bütün doğum yılları tek belgededir; böylece dizin küçük kalır ve ekran tek belge okur.
  const races=new Map();
  for(const {group,rows} of boards) {
    const race={...group,ageGroup:''};
    const raceKey=JSON.stringify(race);
    if(!races.has(raceKey)) races.set(raceKey,{race,ages:[]});
    races.get(raceKey).ages.push({ageGroup:group.ageGroup,rows});
  }
  const pages=[];
  const groups=[...races.values()].map(({race,ages})=>{
    ages.sort((a,b)=>b.ageGroup.localeCompare(a.ageGroup,'tr'));
    const payload=JSON.stringify(ages);
    const id=digest(payload);
    pages.push({id,payload});
    return {group:race,id,ages:ages.map(a=>a.ageGroup)};
  });
  const publish=async(collection,items)=>{
    for(let i=0;i<items.length;i+=20) await call('/results/ranks',{collection,items:items.slice(i,i+20)});
  };
  const priorPages=new Set(manifest?.pages ?? []);
  const uniquePages=new Map(pages.map(p=>[p.id,p]));
  await publish('rankPages',[...uniquePages.values()].filter(p=>!priorPages.has(p.id)));
  const students=state.athletes.map(a=>({id:a.id,payload:JSON.stringify(personal.get(a.id)??[])}));

  await publish('studentRanks',students);
  // Sıralama değişmediyse güncelleme zamanı ilerlemez; yalnız kontrol zamanı yenilenir.
  const data=digest(JSON.stringify([groups,students]));
  const updated=manifest?.data===data ? manifest.updated : now;
  const used=all.filter(([key,s])=>cache[key]?.rows?.length && poolOf(key,s)).length;
  await publish('rankCatalog',[{id:'current',payload:JSON.stringify({version:2,groups,updated,used,total:sources.size,missingMeets})}]);
  const nextManifest={...stored,pages:[...uniquePages.keys()],marks:marks.length,data,updated};
  await cacheCall('current',JSON.stringify(nextManifest));
  manifest=nextManifest;
  sourceSignature=signatureOf();
  publishPending=false;
  learned=false;
  console.log('Sıralama: '+groups.length+' yarış, '+boards.length+' kategori, '+used+'/'+sources.size+' kaynak, '+failures+' geçici hata.');
  return updated;
}

await refreshCalendar();
const CHECK_REPORT_MS = 5*60000;
let published;
let reported = 0;
let lastPhase = '';
const until=Date.now()+(process.env.RANK_WATCH_MINUTES === '3' ? 3 : 30)*60000;
do {
  await report({phase:'attempt'});
  try {
    published = (await scan()) ?? published;
    process.exitCode=0;
    // Ekranı dinleyenlerin okuma kotası için değişiklik yoksa beş dakikada bir yazılır.
    if (published || lastPhase!=='ok' || Date.now()-reported>=CHECK_REPORT_MS) {
      if (await report({phase:'ok',...(published && {updated:published})})) { published=undefined; reported=Date.now(); lastPhase='ok'; }
    }
  } catch(error) {
    console.error('Sıralama kontrolü tamamlanamadı:',error.message);
    process.exitCode=1;
    if (lastPhase!=='error' && await report({phase:'error'})) lastPhase='error';
  }
  if (!watch) break;
  await new Promise(resolve=>setTimeout(resolve,60000-Date.now()%60000));
} while(Date.now()<until);

// Öğrenilen dosya imzaları sonraki çalışmada indirmeyi önler. Yayına alınmamış değişiklik varsa arşive dokunulmaz.
if (learned && !publishPending && manifest) {
  await cacheCall('current',JSON.stringify({...manifest,...await storeCache()}));
}

