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
export type Study={id:string;title:string;authors:string;year:string;journal:string;license:string;notice:string;abstract:string;method?:string};
export type Library={checkedAt:string;studies:Study[]};
export const zones=['EN1','EN2','EN3','SP1','SP2','SP3'] as const;
export const zoneLabels=['Kolay aerobik','Sürdürülebilir aerobik tempo','Yoğun aerobik tempo','Hız dayanıklılığı','Yüksek hız','Kısa hız ve teknik'];
export const focuses=['teknik','tempo','çıkış ve dönüş'] as const;
const terms=(s:string)=>s.toLowerCase().match(/[a-z]{3,}/g)??[];
const queries:Record<Phase,string>={
  base:'aerobic endurance technique training volume swimming efficiency',specific:'race pace sprint interval training performance',taper:'taper tapering training load fatigue competition',race:'warm warmup sprint race performance starts turns',recovery:'recovery fatigue training load wellness',past:'recovery performance'
};
type Vector=Record<string,number>;
export type StudyIndex={idf:Vector;documents:Record<string,Vector>};
function vector(words:string[],idf:Vector):Vector {
  const counts=new Map<string,number>();
  for(const word of words)if(Object.hasOwn(idf,word))counts.set(word,(counts.get(word)??0)+1);
  const values=[...counts].map(([word,n])=>[word,(1+Math.log(n))*idf[word]] as const);
  const norm=Math.hypot(...values.map(([,weight])=>weight))||1;
  return Object.fromEntries(values.map(([word,w])=>[word,Math.round(w/norm*100000)/100000]));
}
export function indexStudies(studies:Study[]):StudyIndex {
  const docs=studies.map(s=>terms([s.title,s.title,s.abstract,s.method??''].join(' ')));
  const freq=new Map<string,number>();
  for(const words of docs)for(const t of new Set(words))freq.set(t,1+(freq.get(t)??0));
  const idf=Object.fromEntries([...freq].map(([word,n])=>[word,1+Math.log((docs.length+1)/(n+1))]));
  return {idf,documents:Object.fromEntries(studies.map((s,i)=>[s.id,vector(docs[i],idf)]))};
}
/** Kelime aramasında ve anlam vektöründe aynı sorgu kullanılır. */
export function searchText(phase:Phase,stroke:string,zone='') {
  const extra:Record<string,string>={EN1:'technique aerobic recovery',EN2:'endurance critical swimming speed',EN3:'threshold oxygen uptake',SP1:'lactate tolerance race pace',SP2:'sprint lactate production',SP3:'peak speed start turn sprint'};
  return queries[phase]+' '+stroke+' '+(extra[zone]??'');
}
/** semantic: çalışma kimliğine göre anlam benzerliği. Verilmezse yalnız kelime eşleşmesi kullanılır. */
export function retrieve(studies:Study[],phase:Phase,stroke:string,index=indexStudies(studies),zone='',semantic?:Record<string,number>) {
  const q=Object.entries(vector(terms(searchText(phase,stroke,zone)),index.idf));
  const eligible=studies.filter(study=>{
    if(!zone)return true;
    // Uyku, soğuk uygulama ve yükselti çalışmaları bir yüzme setinin mesafesine veya dinlenmesine dayanak olmaz.
    if(/nutrition|nutrient|legume|airway|clinical assessment|sleep|cryostim|water therapy|altitude/i.test(study.title))return false;
    return !(['EN1','EN2'].includes(zone)&&/sprint interval|high.intensity|highly.intense|plyometric|heavy resistance|post.activation|potentiation/i.test(study.title));
  });
  return eligible.map(study=>({study,score:q.reduce((n,[t,w])=>n+w*(index.documents[study.id]?.[t]??0),0)+(semantic?.[study.id]??0)}))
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
  strength:'https://doi.org/10.1542/peds.2020-1011',
  pace:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10537129/',
  critical:'https://ojs.ub.uni-konstanz.de/cpa/article/download/2156/2012',
  period:'https://doi.org/10.3389/fphys.2019.00363',
  taper:'https://doi.org/10.3389/fspor.2024.1353817',
  warm:'https://pubmed.ncbi.nlm.nih.gov/23579194/',
  load:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9205558/',
  food:'https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Sports-Nutrition-for-Busy-Families-and-Busy-Lifestyles.aspx',
};
