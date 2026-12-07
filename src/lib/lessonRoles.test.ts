import { describe, expect, it } from 'vitest';
import { canBeHead, coachPowers, lessonRole } from './lessonRoles';

const l1 = { coachIds: ['a', 'b', 'c'], staff: { a: 'bas', b: 'yardimci', c: 'stajyer' } as const };
const old = { coachIds: ['a', 'b'] };

describe('lessonRole', () => {
  it('görev haritası varsa ondan okur', () => {
    expect(lessonRole(l1, 'b')).toBe('yardimci');
    expect(lessonRole(l1, 'x')).toBeNull();
  });
  it('görev yazılmamış eski derste herkes baş antrenördür', () => {
    expect(lessonRole(old, 'b')).toBe('bas');
  });
});

describe('coachPowers', () => {
  it('bir derste baş, başka derste yardımcı olan yazabilir ve kulvar kullanır', () => {
    const p = coachPowers([l1, { coachIds: ['b'], staff: { b: 'bas' } as const }], 'b');
    expect(p).toEqual({ any: true, head: true, lane: true });
  });
  it('yalnız stajyer: okur ve yoklama alır, kulvar ve yazma yok', () => {
    expect(coachPowers([l1], 'c')).toEqual({ any: true, head: false, lane: false });
  });
  it('yalnız yardımcı: kulvar var, yazma yok', () => {
    expect(coachPowers([l1], 'b')).toEqual({ any: true, head: false, lane: true });
  });
  it('hiç dersi olmayan antrenör terfi aldıysa kendi antrenman kütüphanesini yazabilir', () => {
    expect(coachPowers([], 'z', true)).toEqual({ any: false, head: true, lane: true });
    expect(coachPowers([], 'z', false)).toEqual({ any: false, head: false, lane: false });
  });
});

describe('canBeHead', () => {
  it('alan yoksa (eski antrenör) baş olabilir, false ise terfi gerekir', () => {
    expect(canBeHead({})).toBe(true);
    expect(canBeHead({ headCoach: false })).toBe(false);
    expect(canBeHead({ headCoach: true })).toBe(true);
  });
});
