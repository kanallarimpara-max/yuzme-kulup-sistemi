import { describe, expect, it } from 'vitest';
import { dayDiff, mealClock, phaseAt, retrieve, sendOff } from './season';
import { bestRelay } from './seasonRelay';
import type { Student, SwimResult } from './types';
import library from '../data/seasonStudies.json';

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
