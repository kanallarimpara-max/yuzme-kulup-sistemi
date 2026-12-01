import { dayDiff, phaseAt, SOURCES, type Phase, type Priority } from './season.ts';
import type { Lesson, RaceEntry, Workout, SwimResult } from './types';
import { sessionDates } from './rules.ts';

export type RaceTarget={id:string; title:string; start:string; end:string; priority:Priority; time:string; finish?:string; raceDayId?:string};
export const instant=(date:string,time:string)=>Date.parse(date+'T'+time+':00+03:00');
export function sessionPhase(t:RaceTarget,date:string,time:string):Phase {
  if(!t.finish) return phaseAt(t.start,t.end,date,t.priority);
  const hours=(instant(date,time)-instant(t.end,t.finish))/3600000;
  if(hours>=48) return 'past';
  if(hours>=0) return 'recovery';
  return phaseAt(t.start,t.end,date,t.priority);
}
/** Saat seçilmediyse bugün için şimdiki saat, yarış günü için yarışın saati, diğer günler için ders saati kullanılır. */
export function planHour(date:string,today:string,nowHour:string,lessonHour:string,target?:Pick<RaceTarget,'start'|'end'|'time'>) {
  if(date===today)return nowHour;
  return target&&date>=target.start&&date<=target.end?target.time:lessonHour;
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
  recovery:['Rahat giriş · EN1','Düşük şiddetli teknik, rahat hareket açıklığı · EN1','Rahat bitiriş · EN1']
};
export function measuredTimes(rows:SwimResult[],date:string,student:string,stroke:string,pool:string){
  const comparable=rows.filter(r=>r.studentId===student&&r.stroke===stroke&&r.pool===pool&&r.timeMs>0&&dayDiff(date,r.date)>=0&&dayDiff(date,r.date)<=56);
  const ordered=[...comparable].sort((a,b)=>b.date.localeCompare(a.date)||a.timeMs-b.timeMs);
  const base=ordered.find(r=>r.distance===400&&ordered.some(x=>x.distance===200&&(x.kind??'yaris')===(r.kind??'yaris')&&Math.abs(dayDiff(x.date,r.date))<=14));
  const two=base&&ordered.find(r=>r.distance===200&&(r.kind??'yaris')===(base.kind??'yaris')&&Math.abs(dayDiff(r.date,base.date))<=14);
  if(!base||!two||!criticalPace(two.timeMs/1000,base.timeMs/1000))return null;
  const race=ordered.filter(r=>r.kind!=='antrenman').sort((a,b)=>a.timeMs-b.timeMs);
  const time=(distance:number)=>race.find(r=>r.distance===distance)?.timeMs;
  if(!time(100))return null;
  return {two:two.timeMs,four:base.timeMs,hundred:time(100)!,fifty:time(50),short:time(25)};
}
export function zonePaces(css:number,race100:number,race50?:number,race25?:number) {
  // İlk iki hız oranı düzenlenebilir antrenör referansıdır. Sprint tempoları ölçüm varsa hesaplanır.
  return {EN1:css/0.85,EN2:css/0.95,EN3:css,SP1:race100,SP2:race50?race50*2:null,SP3:race25?race25*4:null};
}
/** Otomatik eşitleme yalnız bu kadar günü yazar; pencere her takvim kontrolünde ilerler.
 *  Bütün sezonu tek istekte hazırlamak ücretsiz Worker'ın işlemci sınırını aşar. */
export const SYNC_DAYS=14;
export const syncUntil=(from:string)=>new Date(Date.parse(from+'T12:00:00Z')+SYNC_DAYS*86400000).toISOString().slice(0,10);
export function seasonSessions(lesson:Lesson,targets:RaceTarget[],from:string,base:number,css:number,racePace:number,stroke:string,pool:number,sprint50?:number,sprint25?:number,until='9999-12-31') {
  if(!Number.isFinite(base)||base<4*pool||!(css>0&&racePace>0)||![25,50].includes(pool))return [];
  return sessionDates(lesson).filter(d=>d>=from&&d<=until).flatMap(date=>{
    const target=phaseTarget(targets,date,lesson.startTime);
    if(!target)return [];
    const phase=sessionPhase(target,date,lesson.startTime);
    if(phase==='past')return [];
    const left=dayDiff(target.start,date);
    const cut=taperFraction(date<=target.end?Math.max(0,left):left,target.priority);
    const lengths=Math.max(3,Math.round(base*(phase==='recovery'?0.4:1-cut)/pool));
    const focused=phase==='specific'||phase==='taper'||phase==='race';
    const main=Math.max(1,Math.floor(lengths*(focused?0.18:0.55)));
    const warm=Math.max(1,Math.floor((lengths-main)/2));
    const reps=[warm,main,lengths-main-warm];
    const paces=zonePaces(css,racePace,sprint50,sprint25);
    const variant=Math.floor(dayDiff(date,lesson.startDate)/7)%3;
    const sets=phaseBlocks[phase].flatMap((name,i)=>{
      let speed=paces.EN1;
      let rest=10;
      if(i===1&&phase==='base'){
        speed=paces.EN2;
        name='Aerobik temel · EN2';
      }else if(i===1&&focused){
        speed=paces.SP1;rest=20;name='Kısa tekrarlarla yarış temposu · SP1';
        if(phase==='specific'&&variant===1){
          speed=paces.EN3;name='Ölçülen kritik hızda kontrollü tempo · EN3';
        }else if(phase==='specific'&&variant===2&&paces.SP2){
          speed=paces.SP2;rest=60;name='Kısa yüksek hızlı tekrar ve toparlanma · SP2';
        }else if(phase!=='specific'&&pool===25&&paces.SP3){
          speed=paces.SP3;rest=90;name='Kısa çıkış hızı ve tam toparlanma · SP3';
        }
      }
      return Array.from({length:reps[i]},()=>({name,stroke,distance:pool,reps:1,intervalMs:Math.round(speed*pool*10),restMs:rest*1000}));
    });
    const minutes=Math.ceil(sets.reduce((sum,s)=>sum+s.intervalMs+s.restMs,0)/60000);
    const available=(instant(date,lesson.endTime)-instant(date,lesson.startTime))/60000;
    const units=phase==='recovery'?2:phase==='specific'?7:phase==='base'?5:4;
    return [{date,phase,target,meters:lengths*pool,cut,sets,minutes,effort:units,fits:minutes<=Math.min(240,available)}];
  });
}
/** Açıklama metni değişince artırılır; eşitleme önceden yazılmış yakın dersleri de yeniler. */
export const NOTE_VERSION=2;
/** Otomatik antrenmanın ana setini açıklar. Araştırma bulgusu ile planlama varsayımını ayrı ayrı yazar. */
export function sessionNote(s:ReturnType<typeof seasonSessions>[number]) {
  // Isınma ve bitiriş setleri adlarıyla ayrılır; ana set ortadaki bloktur.
  const names=[...new Set(s.sets.map(x=>x.name))];
  const main=s.sets.filter(x=>x.name===names[1]);
  const zone=names[1].split(' · ').at(-1)!;
  const why:Record<string,[string,string?]>={
    EN1:['Yarış sonrasında hacim olağan seansın %40’ına iner ve tempo rahat tutulur. Bu oran bir planlama varsayımıdır; dinlenme veya hafif yüzmeyi sporcunun durumuna göre antrenör seçer.'],
    EN2:['Amaç, tekniği koruyarak sürdürülebilir tempoda yüzmektir. Üst düzey yüzücülerin 25 haftalık kayıtlarında antrenmanın çoğu düşük ve orta şiddetteydi. Bu bulgu, çocuklar için doz önerisi değildir. Kuvvet dayanıklılığı bölümünü yaşa uygun olarak antrenör ekler.',SOURCES.period],
    EN3:['Tempo, girilen 200 ve 400 m ölçümlerinden hesaplanan kritik hızdır. Kan laktatı ölçülmemiştir.',SOURCES.critical],
    SP1:['Kısa tekrarla yarış temposunu teknik bozulmadan korumak amaçlanır. Yaklaşık 13 yaşındaki 18 yüzücüde 20×25 m yarış temposu seti, 5×50 m sete göre daha yüksek hız ve daha düşük algılanan zorluk gösterdi. Çalışma tek seansın etkisini ölçtü; uzun vadeli gelişimi göstermez.',SOURCES.pace],
    SP2:['Uzun dinlenme, yüksek hızdaki tekrarların kalitesini korumak içindir. Bu doz için doğrudan bir araştırma kullanılmadı.'],
    SP3:['Uzun dinlenme, her kısa tekrara dinç başlamak içindir. Bu doz için doğrudan bir araştırma kullanılmadı.'],
  };
  const [text,source]=why[zone];
  const lines=[s.meters+' m · '+s.target.priority+' yarışı · Antrenörün onayladığı grup temposu.',
    'Ana set '+main.length+'×'+main[0].distance+' m, tekrarlar arasında '+main[0].restMs/1000+' sn dinlenme. '+text,
    'Tekrar sayısı ders hacminden, mesafe havuz boyundan hesaplandı. Dinlenme süresi planlama varsayımıdır; antrenör gruba göre değiştirir.'];
  if(source)lines.push('Kaynak: '+source);
  if(s.cut>0&&s.phase!=='recovery')lines.push('Yarış yaklaştığı için hacim %'+Math.round(s.cut*100)+' azaltıldı. %40–60 aralığı planlama kuralıdır. Üst düzey yüzücülerle yapılan bir çalışmada hacim azaltmaya aşırı yorgun giren grup aynı gelişimi göstermedi; bu yüzden önce yorgunluğu kontrol edin.','Kaynak: '+SOURCES.taper);
  return lines.join('\n');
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
