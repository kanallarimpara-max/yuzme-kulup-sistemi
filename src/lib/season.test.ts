import { describe, expect, it } from 'vitest';
import { dayDiff, mealClock, phaseAt, retrieve, sendOff } from './season';
import { bestRelay } from './seasonRelay';
import type { Student, SwimResult } from './types';
import library from '../data/seasonStudies.json';

import { criticalPace,measuredTimes,sessionPhase,taperFraction,raceEvents,seasonSessions,syncUntil,weeklyLoad } from './seasonCycle';
import type { Lesson, RaceEntry } from './types';
const main={id:'A',start:'2027-01-04',end:'2027-01-06',time:'09:00',finish:'17:00',title:'Hedef',priority:'A' as const};
import {dailyMeals,mealTime} from './seasonMeals';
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
    expect(plan.flatMap(m=>m.foods)).toContain('Nohut');
    expect(plan.flatMap(m=>m.foods)).not.toContain('Yumurta');
  });
  it('bitiş anı ve tam 48 saatte fazı değiştirir',()=>{
    expect(sessionPhase(main,main.end,'16:59')).toBe('race');
    expect(sessionPhase(main,main.end,'17:00')).toBe('recovery');
    expect(sessionPhase(main,'2027-01-08','16:59')).toBe('recovery');
    expect(sessionPhase(main,'2027-01-08','17:00')).toBe('past');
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
