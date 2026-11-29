export type Priority = 'A'|'B'|'C';
export type Phase = 'base'|'specific'|'taper'|'race'|'recovery'|'past';
export const phaseNames: Record<Phase,string>={base:'Genel hazırlık',specific:'Yarışa özgü hazırlık',taper:'Yük azaltma',race:'Yarış haftası',recovery:'Toparlanma',past:'Tamamlandı'};
export const dayDiff=(later:string,earlier:string)=>Math.round((Date.parse(later+'T12:00:00Z')-Date.parse(earlier+'T12:00:00Z'))/86400000);
export function phaseAt(start:string,end:string,date:string,priority:Priority):Phase {
  const left=dayDiff(start,date), after=dayDiff(date,end);
  if(after>2) return 'past';
  if(after>0) return 'recovery';
  if(left<=0 || (priority!=='C' && left<=6)) return 'race';
  if(priority==='A' && left<=14) return 'taper';
  if(left<=(priority==='C'?7:28)) return 'specific';
  return 'base';
}
export type Study={id:string;title:string;authors:string;year:string;journal:string;license:string;notice:string;abstract:string};
export type Library={checkedAt:string;studies:Study[]};
export const zones=['EN1','EN2','EN3','SP1','SP2','SP3'] as const;
export const zoneLabels=['Kolay aerobik','Sürdürülebilir aerobik tempo','Yoğun aerobik tempo','Hız dayanıklılığı','Yüksek hız','Kısa hız ve teknik'];
export const focuses=['teknik','tempo','çıkış ve dönüş'] as const;
const terms=(s:string)=>s.toLowerCase().match(/[a-z]{3,}/g)??[];
const queries:Record<Phase,string>={
  base:'aerobic endurance technique training volume swimming efficiency',specific:'race pace sprint interval training performance',taper:'taper tapering training load fatigue competition',race:'warm warmup sprint race performance starts turns',recovery:'recovery fatigue training load wellness',past:'recovery performance'
};
/** Seyrek TF-IDF vektörleri; yeni dizin geldiğinde sözcük ağırlıkları da güncellenir. */
export function retrieve(studies:Study[],phase:Phase,stroke:string) {
  const docs=studies.map(s=>terms(s.title+' '+s.title+' '+s.abstract));
  const freq=new Map<string,number>();
  docs.forEach(d=>new Set(d).forEach(t=>freq.set(t,(freq.get(t)??0)+1)));
  const vector=(words:string[])=>{
    const counts=new Map<string,number>();
    words.forEach(t=>counts.set(t,(counts.get(t)??0)+1));
    const v=new Map([...counts].map(([t,n])=>[t,(1+Math.log(n))*(1+Math.log((1+docs.length)/(1+(freq.get(t)??0))))]));
    const norm=Math.sqrt([...v.values()].reduce((a,b)=>a+b*b,0))||1;
    v.forEach((w,t)=>v.set(t,w/norm));return v;
  };
  const q=vector(terms(queries[phase]+' '+stroke));
  return docs.map((d,i)=>{const v=vector(d);return {study:studies[i],score:[...q].reduce((sum,[t,w])=>sum+w*(v.get(t)??0),0)};})
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.study);
}
export function sendOff(distance:number,pace100:number,rest:number) {
  return Math.ceil(distance*pace100/100+rest);
}
export function mealClock(time:string,hoursBefore:number) {
  const [h,m]=time.split(':').map(Number);
  const total=(h*60+m-hoursBefore*60+1440)%1440;
  return String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');
}
export const SOURCES={
  period:'https://doi.org/10.3389/fphys.2019.00363',
  taper:'https://doi.org/10.3389/fspor.2024.1353817',
  warm:'https://pubmed.ncbi.nlm.nih.gov/23579194/',
  load:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9205558/',
  food:'https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Sports-Nutrition-for-Busy-Families-and-Busy-Lifestyles.aspx',
};
