import { writeFileSync } from 'node:fs';
const api = 'https://www.ebi.ac.uk/europepmc/webservices/rest/';
const MAX=45; // Worker daha büyük dizini kabul etmez.
const topics = [
  // Yeni yayınlar arasında kaybolmasın diye kısa yarış temposu ayrı ve ilk sırada aranır.
  'TITLE_ABS:"ultra-short race pace" OR TITLE_ABS:USRPT',
  'TITLE_ABS:"critical speed" OR TITLE_ABS:"aerobic training" OR TITLE:"aerobic performance"',
  'TITLE:start OR TITLE:turn OR TITLE:turns OR TITLE:underwater',
  'TITLE_ABS:taper* OR TITLE_ABS:periodization',
  'TITLE_ABS:"warm-up" OR TITLE_ABS:"warm up"',
  'TITLE_ABS:"race pace" OR TITLE_ABS:"interval training" OR TITLE_ABS:"sprint training"',
  'TITLE_ABS:"training load" OR TITLE_ABS:"stroke technique"',
  'TITLE_ABS:nutrition OR TITLE_ABS:hydration',
  '(TITLE_ABS:adolescent* OR TITLE_ABS:youth OR TITLE_ABS:junior OR TITLE_ABS:"young swimmers") AND (TITLE_ABS:nutrition OR TITLE_ABS:dietary OR TITLE_ABS:hydration OR TITLE_ABS:carbohydrate)',
  'TITLE_ABS:shoulder OR TITLE_ABS:biomechanics OR TITLE_ABS:"lactate threshold"',
];
// Europe PMC bazen çok yavaştır. Zaman aşımı gövde okunurken de olabildiği için metin burada okunur ve geçici hatada yeniden denenir.
async function read(url) {
  for (let attempt=1;;attempt++) {
    let permanent=false;
    try {
      const res=await fetch(url,{signal:AbortSignal.timeout(60000)});
      if (res.ok) return await res.text();
      permanent=res.status<500&&res.status!==429;
      throw Error('Europe PMC yanıtı '+res.status);
    } catch (error) {
      if (permanent||attempt>=4) throw error;
      console.log('Yeniden deneniyor ('+attempt+'/3): '+(error.name==='TimeoutError'?'zaman aşımı':error.message));
      await new Promise(resolve=>setTimeout(resolve,attempt*5000));
    }
  }
}
const plain = s=>s.replace(/<\/?[a-z][\w:.-]*(?:\s+[^<>]*?)?\s*\/?>/gi,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
// Makalenin yöntem bölümünden yalnız düz metin bir paragraf al. Tablo, şekil ve alıntılar kapsam dışıdır.
function methodExcerpt(xml) {
  const body=xml.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]??'';
  const heading=/<title\b[^>]*>\s*(?:(?:materials|subjects|participants)\s+and\s+)?methods(?: and materials)?\s*<\/title>/i.exec(body);
  if(!heading) return '';
  const section=body.slice(heading.index+heading[0].length).split('</sec>')[0];
  for(const match of section.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    if(/<(?:table|fig|disp-quote|ext-link)|ethic|consent|registration number/i.test(match[1])) continue;
    const para=plain(match[1]);
    if(para.length>=100&&para.length<=1600) return para;
  }
  return '';
}
const studies=new Map();
for (const topic of topics) {
  const query='(TITLE:swimmers OR TITLE:"competitive swimming" OR ((TITLE:swimming OR TITLE:"front crawl") AND ABSTRACT:swimmers)) AND ('+topic+') AND OPEN_ACCESS:Y AND LICENSE:"cc by" AND SRC:MED NOT (PUB_TYPE:"Retracted Publication" OR PUB_TYPE:"Retraction of Publication" OR PUB_TYPE:Preprint)';
  const url=new URL('search',api);
  url.search=new URLSearchParams({query,resultType:'core',format:'json',pageSize:'15',sort:'P_PDATE_D desc'}).toString();
  const hits=JSON.parse(await read(url)).resultList.result;
  let used=0;
  for (const h of hits) {
    if (used>=4 || studies.size>=MAX) break;
    if (!/^PMC\d+$/.test(h.pmcid) || h.license!=='cc by' || !h.abstractText || !h.authorString || !h.pubTypeList?.pubType.includes('Journal Article') ||
        h.pubTypeList.pubType.some(t=>/review|editorial|comment|letter|meta.analysis/i.test(t)) ||
        /retract|review|opportunities, challenges|protocol for|artistic swim|para.swim|open.water|caffeine|diabetes|supplement|water polo|hypoxi|animal|fish|fin swimming|methylation|body composition|cerebral palsy|apnea|breath.hold/i.test(h.title)) continue;
    if (studies.has(h.pmcid)) {used++;continue;}
    const xml=await read(new URL(h.pmcid+'/fullTextXML',api));
    const permissions=xml.match(/<permissions\b[^>]*>([\s\S]*?)<\/permissions>/i)?.[1] ?? '';
    const license=permissions.match(/https?:\/\/creativecommons\.org\/licenses\/by\/(\d\.\d)\//i);
    if (!license || /<related-article[^>]+(?:retraction-forward|expression-of-concern-forward)/i.test(xml)) continue;
    const abstract=plain(h.abstractText);
    if (abstract.length<160 || abstract.length>12000) continue;
    studies.set(h.pmcid,{id:h.pmcid,title:plain(h.title),authors:h.authorString,year:h.pubYear,journal:h.journalInfo?.journal?.title ?? '',license:'https://creativecommons.org/licenses/by/'+license[1]+'/',notice:plain(permissions.match(/<copyright-statement[^>]*>([\s\S]*?)<\/copyright-statement>/i)?.[1]??''),abstract});
    const method=methodExcerpt(xml);
    if(method) studies.get(h.pmcid).method=method;
    used++;
  }
}
if (studies.size<5) throw Error('Doğrulanan yayın sayısı yetersiz; son başarılı dizin korunur.');
const library={checkedAt:new Date().toISOString(),studies:[...studies.values()]};
if(process.argv.includes('--bundle')) {
  writeFileSync('src/data/seasonStudies.json',JSON.stringify(library,null,2)+'\n');
} else {
  const {jobClient}=await import('./tyf-is.mjs');
  const job=await jobClient();
  await job('/season/publish',library);
  try {
    for(let i=0;i<library.studies.length;i+=8) await job('/season/embed',{first:i===0,studies:library.studies.slice(i,i+8)});
    console.log('Anlam vektörleri hazır.');
  } catch(error) {
    // Dizin yayımlandı. Vektörler tamamlanana kadar set araması kelime eşleşmesini kullanır.
    console.log('::warning::Anlam vektörleri tamamlanamadı: '+error.message);
  }
}
console.log(studies.size+' lisansı doğrulanmış yüzme çalışması.');
