import { dayDiff, phaseAt, type Phase, type Priority } from './season';
import type { Lesson, RaceEntry, Workout } from './types';
import { sessionDates } from './rules';

export type RaceTarget={id:string; title:string; start:string; end:string; priority:Priority; time:string; finish?:string; raceDayId?:string};
export const instant=(date:string,time:string)=>Date.parse(date+'T'+time+':00+03:00');
export function sessionPhase(t:RaceTarget,date:string,time:string):Phase {
  if(!t.finish) return phaseAt(t.start,t.end,date,t.priority);
  const hours=(instant(date,time)-instant(t.end,t.finish))/3600000;
  if(hours>=48) return 'past';
  if(hours>=0) return 'recovery';
  return phaseAt(t.start,t.end,date,t.priority);
}
export function raceEvents(target:RaceTarget, entries:RaceEntry[], childId:string,date:string) {
  const own=entries.filter(e=>e.studentId===childId&&e.rsvp!=='katilmiyor');
  const canon=(s:string)=>s.toLocaleLowerCase('tr').replace(/[^\p{L}\d]+/gu,' ').trim();
  const matched=target.raceDayId?own.filter(e=>e.raceDayId===target.raceDayId):
    own.filter(e=>e.startDate===target.start&&e.endDate===target.end&&canon(e.meetTitle)===canon(target.title));
  if(!target.raceDayId && new Set(matched.map(e=>e.raceDayId)).size>1)return [];
  return [...new Set(matched.flatMap(e=>e.events.filter(v=>v.date===(date<target.start?target.start:date)).map(v=>v.name)))];
}
export function taperFraction(days:number,priority:Priority) {
  return priority==='A'&&days>=0&&days<=14 ? 0.4+0.2*(14-days)/14 : 0;
}
export function criticalPace(seconds200:number,seconds400:number) {
  if(seconds200<=0||seconds400<=seconds200*2) return null;
  const seconds100=(seconds400-seconds200)/2;
  return seconds100>=30&&seconds100<=600?seconds100:null;
}
export function phaseTarget(targets:RaceTarget[],date:string,time:string) {
  // Yarış ve toparlanma günlerini öncele. Kesişen hazırlık döngülerinde A hedefini koru.
  const candidates=targets.filter(t=>sessionPhase(t,date,time)!=='past');
  const order=(t:RaceTarget)=> {
    if(date>=t.start && date<=t.end)return 0;
    if(sessionPhase(t,date,time)==='recovery')return 1;
    return dayDiff(t.start,date)<=28?2+'ABC'.indexOf(t.priority):5;
  };
  return candidates.sort((a,b)=>order(a)-order(b)||a.start.localeCompare(b.start)||a.id.localeCompare(b.id))[0];
}
export function priorVolume(workouts:Workout[],start:string) {
  const days=new Map<string,number>();
  for(const w of workouts) {
    if(!w.date||dayDiff(start,w.date)<1||dayDiff(start,w.date)>28)continue;
    days.set(w.date,(days.get(w.date)??0)+w.sets.reduce((n,s)=>n+s.reps*s.distance,0));
  }
  return days.size?Math.round([...days.values()].reduce((a,b)=>a+b,0)/days.size/25)*25:0;
}

const phaseBlocks:Record<Exclude<Phase,'past'>,[string,string,string]> = {
  base:['Teknik drill ve kontrollü ayak çalışması · EN1','Aerobik devamlılık · EN2','Rahat yüzme · EN1'],
  specific:['Teknik ve dönüş · EN1','Kısa yarış temposu · SP1','Aktif toparlanma · EN1'],
  taper:['Akıcı teknik · EN1','Kısa yarış temposu ve çıkış · SP3','Rahat yüzme · EN1'],
  race:['Alışılmış su ısınması · EN1','Start, dönüş ve kısa yarış temposu · SP3','Rahat yüzme · EN1'],
  recovery:['Rahat giriş · EN1','Düşük şiddetli teknik · EN1','Rahat bitiriş · EN1']
};
export function seasonSessions(lesson:Lesson,targets:RaceTarget[],from:string,base:number,css:number,racePace:number,stroke:string,pool:number) {
  if(!Number.isFinite(base)||base<4*pool||!(css>0&&racePace>0)||![25,50].includes(pool))return [];
  return sessionDates(lesson).filter(d=>d>=from).flatMap(date=>{
    const target=phaseTarget(targets,date,lesson.startTime);
    if(!target)return [];
    const phase=sessionPhase(target,date,lesson.startTime);
    if(phase==='past')return [];
    const left=dayDiff(target.start,date);
    const cut=taperFraction(left,target.priority);
    const lengths=Math.max(3,Math.round(base*(phase==='recovery'?0.4:1-cut)/pool));
    const focused=phase==='specific'||phase==='taper'||phase==='race';
    const main=Math.max(1,Math.floor(lengths*(focused?0.18:0.55)));
    const warm=Math.max(1,Math.floor((lengths-main)/2));
    const reps=[warm,main,lengths-main-warm];
    const sets=phaseBlocks[phase].flatMap((name,i)=>{
      const speed=i===1&&focused?racePace:i===1&&phase==='base'?css:css*1.12;
      const rest=i===1&&focused?20:10;
      return Array.from({length:reps[i]},()=>({name,stroke,distance:pool,reps:1,intervalMs:Math.round(speed*pool*10),restMs:rest*1000}));
    });
    return [{date,phase,target,meters:lengths*pool,cut,sets}];
  });
}
export function weeklyLoad(history:{date:string;minutes:number;effort:number}[],date:string){
  const weeks=[0,0,0,0],counts=[0,0,0,0];
  for(const row of history){
    const days=dayDiff(date,row.date);
    if(days<0||days>=28)continue;
    const i=Math.floor(days/7);weeks[i]+=row.minutes*row.effort;counts[i]++;
  }
  const baseline=counts.slice(1).every(n=>n>0)?(weeks[1]+weeks[2]+weeks[3])/3:null;
  return {recent:weeks[0],baseline,counts};
}
