import { describe, expect, it } from 'vitest';
import { dayDiff, mealClock, phaseAt, retrieve, sendOff } from './season';
import { bestRelay } from './seasonRelay';
import type { Student, SwimResult } from './types';
import library from '../data/seasonStudies.json';

import { criticalPace,measuredTimes,planHour,sessionPhase,taperFraction,raceEvents,seasonSessions,sessionNote,syncUntil,weeklyLoad } from './seasonCycle';
import type { Lesson, RaceEntry } from './types';
const main={id:'A',start:'2027-01-04',end:'2027-01-06',time:'09:00',finish:'17:00',title:'Hedef',priority:'A' as const};
import {dailyMeals,mealTime,menuOptions,restMeals} from './seasonMeals';
describe('Sezon uygulaması',()=>{
  it('eşitleme penceresi 14 günle sınırlıdır, sınır verilmezse bütün sezon hesaplanır',()=>{
    expect(syncUntil('2026-12-25')).toBe('2027-01-08');
    const lesson={startDate:'2026-12-01',endDate:'2027-03-31',weekdays:[1,2,3,4,5,6],startTime:'16:00',endTime:'18:00'} as Lesson;
    const goal={...main,start:'2027-03-20',end:'2027-03-21'};
    const run=(until?:string)=>seasonSessions(lesson,[goal],'2026-12-25',1000,90,75,'Serbest',25,0,0,until).map(s=>s.date);
    const near=run(syncUntil('2026-12-25'));
    expect(near.at(-1)).toBe('2027-01-08');
    expect(run().length).toBeGreaterThan(near.length);
    expect(run().slice(0,near.length)).toEqual(near);
  });
  it('ölçülen hızları çıkarırken havuz, tarih ve ölçüm türünü korur',()=>{
    const row={studentId:'s',stroke:'serbest',pool:'25m',date:'2026-12-10',kind:'yaris'} as SwimResult;
    const rows=[{...row,distance:200,timeMs:150000},{...row,distance:400,timeMs:330000},{...row,distance:100,timeMs:70000}];
    expect(measuredTimes(rows,'2027-01-01','s','serbest','25m')?.two).toBe(150000);
    expect(measuredTimes(rows,'2027-01-01','s','serbest','50m')).toBeNull();
    expect(measuredTimes(rows,'2027-05-01','s','serbest','25m')).toBeNull();
  });
  it('erken yarışlarda öğünü önceki güne yerleştirir ve ara seansı planlar',()=>{
    expect(mealTime('2027-01-01','02:30',-180)).toBe('2026-12-31 23:30');
    const plan=dailyMeals('2027-01-01','09:30',60,8,'race',true,true,true,'14:00',1);
    expect(plan.some(m=>m.label.includes('İki seans'))).toBe(true);
    expect(plan.flatMap(m=>m.foods)).toContain('Tofu');
    expect(plan.flatMap(m=>m.foods)).not.toContain('Yumurta');
  });
  it('yarış öncesi menüde yüksek lifli besin, bitkisel menüde hayvansal besin bulunmaz',()=>{
    const fibre=['Bulgur','Tam buğday makarnası','Tam tahıllı ekmek','Mercimek','Nohut','Fasulye','Armut','Elma','Renkli mevsim sebzeleri'];
    for(const plant of [true,false])for(const choice of [0,1,2]){
      const shown=[...dailyMeals('2027-01-01','09:30',60,8,'taper',false,plant,true,'16:00',choice),...dailyMeals('2027-01-01','09:30',60,8,'race',true,plant,false,'',choice),...restMeals('taper',plant,true,choice)].flatMap(m=>m.foods);
      expect(shown.filter(f=>fibre.includes(f))).toEqual([]);
      if(plant)expect([...shown,...dailyMeals('2027-01-01','09:30',60,8,'base',false,true,false,'',choice).flatMap(m=>m.foods)].filter(f=>['Yumurta','Tavuk','Balık','Yoğurt','Ayran'].includes(f))).toEqual([]);
      // Yapay zekâya sunulan seçenek ekrandaki öğünde aynen bulunur.
      const normal=dailyMeals('2027-01-01','09:30',60,8,'base',false,plant,false,'',choice).flatMap(m=>m.foods);
      expect(normal).toEqual(expect.arrayContaining(Object.values(menuOptions(plant,false)[choice])));
    }
    const foods=(minutes:number,easy:boolean)=>dailyMeals('2027-01-01','09:30',minutes,4,'taper',false,false,easy,'',0).flatMap(m=>m.foods);
    expect(foods(90,false)).toContain('Ayran');
    expect(foods(40,false)).not.toContain('Ayran');
    expect(foods(40,true)).toContain('Beyaz ekmek');
    expect(restMeals('taper',false,true).every(m=>m.foods.some(f=>['Pirinç','Patates','Makarna','Beyaz ekmek'].includes(f)))).toBe(true);
    expect(restMeals('base',false,false).every(m=>!m.when&&!m.label.includes('Seans'))).toBe(true);
  });
  it('her otomatik antrenman mesafe ve dinlenme gerekçesini setle aynı yazar',()=>{
    const lesson={startDate:'2026-10-01',endDate:'2027-01-08',startTime:'18:00',endTime:'20:00',weekdays:[0,1,2,3,4,5,6]} as Lesson;
    const seen=new Set<string>(),kinds=new Set<string>(),lands=new Set<string>();
    for(const pool of [25,50])for(const s of seasonSessions(lesson,[main],lesson.startDate,2000,90,75,'Serbest',pool,34,16)){
      const names=[...new Set(s.sets.map(x=>x.name))], rows=s.sets.filter(x=>x.name===names[1]), note=sessionNote(s);
      seen.add(names[1].split(' · ').at(-1)!);kinds.add(s.kind);lands.add(s.land);
      expect(names).toHaveLength(3);
      expect(s.sets.reduce((n,x)=>n+x.reps*x.distance,0)).toBe(s.meters);
      expect(note.includes('Kara bölümü')).toBe(s.land!=='');
      expect(note).toContain('Ana set '+rows.length+'×'+(s.kind==='tolerance'?50:pool)+' m, tekrarlar arasında '+rows[0].restMs/1000+' sn');
      expect(note.includes('hacim %'+Math.round(s.cut*100)+' azaltıldı')).toBe(s.cut>0&&s.phase!=='recovery');
      expect(note).not.toContain('undefined');
    }
    expect([...seen].sort()).toEqual(['EN1','EN2','EN3','SP1','SP2','SP3']);
    expect([...kinds].sort()).toEqual(['aerobic','critical','easy','pace','speed','sprint','starts','tolerance']);
    expect([...lands].sort()).toEqual(['','hareket','kuvvet']);
  });
  it('kuvvet günleri en az üç gün arayla gelir, eşitleme penceresi ilerleyince plan değişmez',()=>{
    const lesson={startDate:'2026-10-01',endDate:'2027-01-08',startTime:'18:00',endTime:'20:00',weekdays:[0,1,2,3,4,5,6]} as Lesson;
    const run=(from:string,l=lesson,base=2000)=>seasonSessions(l,[main],from,base,90,75,'Serbest',25,34,16);
    const strong=run(lesson.startDate).filter(s=>s.land==='kuvvet').map(s=>s.date);
    expect(strong.length).toBeGreaterThan(5);
    strong.slice(1).forEach((d,i)=>expect(dayDiff(d,strong[i])).toBeGreaterThanOrEqual(3));
    expect(run('2026-11-05')).toEqual(run(lesson.startDate).filter(s=>s.date>='2026-11-05'));
    // Ders kısaysa kara bölümü dersi uzatmaz ve uzun dinlenmeli set günü boş bırakmaz.
    const tight=run(lesson.startDate,{...lesson,endTime:'18:45'},2000);
    expect(tight.some(s=>s.land==='kuvvet')).toBe(false);
    const free=run(lesson.startDate).filter(s=>s.phase==='specific');
    const pace=free.find(s=>s.kind==='pace')!.minutes, slow=Math.max(...free.map(s=>s.minutes));
    expect(slow).toBeGreaterThan(pace);
    const end='18:'+String(pace);
    if(pace<60)expect(run(lesson.startDate,{...lesson,endTime:end}).filter(s=>s.phase==='specific').every(s=>s.fits)).toBe(true);
  });
  it('bitiş anı ve tam 48 saatte fazı değiştirir',()=>{
    expect(sessionPhase(main,main.end,'16:59')).toBe('race');
    expect(sessionPhase(main,main.end,'17:00')).toBe('recovery');
    expect(sessionPhase(main,'2027-01-08','16:59')).toBe('recovery');
    expect(sessionPhase(main,'2027-01-08','17:00')).toBe('past');
  });
  it('ileri tarihli yarış gününde ders saatini değil yarış saatini kullanır',()=>{
    const hour=(date:string,today='2026-12-01')=>planHour(date,today,'18:40','17:00',main);
    expect(hour(main.end)).toBe('09:00');
    expect(sessionPhase(main,main.end,hour(main.end))).toBe('race');
    expect(hour('2027-01-02')).toBe('17:00');
    expect(hour(main.end,main.end)).toBe('18:40'); // Yarış bugünse gerçek saat geçerlidir.
    expect(planHour('2027-01-02','2026-12-01','18:40','17:00')).toBe('17:00');
  });
  it('aynı gün yarışan iki programın ayaklarını karıştırmaz',()=>{
    const row={studentId:'s',rsvp:'katiliyor',startDate:main.start,endDate:main.end,meetTitle:'Hedef',events:[{date:main.start,name:'50 m serbest'}],raceDayId:'a'} as RaceEntry;
    const second={...row,raceDayId:'b',meetTitle:'Başka',events:[{...row.events[0],name:'200 m sırt'}]};
    expect(raceEvents(main,[row,second],'s',main.start)).toEqual(['50 m serbest']);
    expect(raceEvents({...main,raceDayId:'b'},[row,second],'s',main.start)).toEqual(['200 m sırt']);
  });
  it('yarış temposunu koruyup gerçek set metrelerini azaltır',()=>{
    const lesson={startDate:'2026-12-21',endDate:'2027-01-06',startTime:'10:00',weekdays:[0,1,2,3,4,5,6]} as Lesson;
    const result=seasonSessions(lesson,[main],lesson.startDate,1000,90,75,'Serbest',25);
    expect(result[0].meters).toBe(600);
    const race=result.find(s=>s.date===main.start)!;
    expect(result.find(s=>s.date==='2027-01-05')?.meters).toBe(400);
    expect(race.meters).toBe(400);expect(race.sets.reduce((n,s)=>n+s.reps*s.distance,0)).toBe(400);
    expect(taperFraction(10,'B')).toBe(0);expect(criticalPace(150,330)).toBe(90);
  });
  it('dört haftalık yükte kayıt bulunmayan haftaları sıfır kabul etmez',()=>{
    const h=['2027-01-22','2027-01-15','2027-01-08','2027-01-01'].map(date=>({date,minutes:50,effort:6}));
    expect(weeklyLoad(h,h[0].date).baseline).toBe(300);
    expect(weeklyLoad(h.slice(0,2),h[0].date).baseline).toBeNull();
  });
});

describe('Sezon planı', () => {
  it('hedef önemini, yarışın son gününü ve iki toparlanma gününü uygular', () => {
    const phase = (date:string, priority:'A'|'B'|'C'='A') => phaseAt('2027-01-04','2027-01-06',date,priority);
    expect(dayDiff('2027-01-04','2026-12-21')).toBe(14);
    expect(phase('2026-12-21')).toBe('taper');
    expect(phase('2026-12-21','B')).toBe('specific');
    expect(phase('2026-12-21','C')).toBe('base');
    expect(phase('2027-01-06')).toBe('race');
    expect(phase('2027-01-08')).toBe('recovery');
    expect(phase('2027-01-09')).toBe('past');
  });
  it('çıkış ve gece yarısını aşan öğün saatini hesaplar', () => {
    expect(sendOff(25,75,15)).toBe(34);
    expect(mealClock('02:15',4)).toBe('22:15');
  });
  it('pakette bulunan lisanslı yayınlardan kaynak getirir', () => {
    expect(library.studies.every(s=>s.license.startsWith('https://creativecommons.org/licenses/by/'))).toBe(true);
    expect(retrieve(library.studies,'taper','freestyle')).toHaveLength(3);
    expect(retrieve(library.studies,'specific','freestyle',undefined,'SP1').some(s=>s.id==='PMC10537129')).toBe(true);
    for(const zone of ['EN1','EN2','EN3','SP1','SP2','SP3'])for(const phase of ['base','specific','taper','race','recovery'] as const){
      const found=retrieve(library.studies,phase,'freestyle',undefined,zone);
      expect(found.length).toBeGreaterThan(0);
      expect(found.some(s=>/sleep|cryostim|altitude|nutrition/i.test(s.title))).toBe(false);
    }
  });
  it('karışık bayrakta dört farklı sporcu ile en düşük toplamı bulur', () => {
    const swimmers=['a','b','c','d'].map(id=>({id} as Student));
    const result=(studentId:string,stroke:SwimResult['stroke'],timeMs:number,pool='25m',kind='yaris')=>({studentId,stroke,timeMs,pool,kind,distance:50} as SwimResult);
    const results=[result('a','sirt',29000),result('a','kurbaga',30000),result('b','sirt',31000),result('b','kurbaga',55000),
      result('c','kelebek',33000),result('d','serbest',27000),result('b','kurbaga',25000,'50m'),result('b','kurbaga',22000,'25m','antrenman')];
    const team=bestRelay(swimmers,results,'25m',50,true);
    expect(team?.time).toBe(121000);
    expect(team?.legs.map(l=>l.student.id)).toEqual(['b','a','c','d']);
    expect(bestRelay(swimmers.slice(1),results,'25m',50,true)).toBeUndefined();
  });
});
