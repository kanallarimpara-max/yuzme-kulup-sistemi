import { describe, expect, it } from 'vitest';
import { devLocked } from './devLock';

describe('gelişim sürecindeki sayfalar', () => {
  it('sezon planı, market ve beslenme kulüp rollerinde kilitli', () => {
    for (const role of ['admin', 'secretary', 'coach', 'parent'] as const) {
      expect(devLocked(role, '/sezon-plani')).toBe(true);
      expect(devLocked(role, '/market')).toBe(true);
      expect(devLocked(role, '/beslenme')).toBe(true);
    }
  });
  it('barajlar geçici olarak kulüp rollerinde kilitli', () => {
    for (const role of ['admin', 'secretary', 'coach', 'parent'] as const) expect(devLocked(role, '/barajlar')).toBe(true);
    expect(devLocked('super', '/barajlar')).toBe(false);
  });
  it('süper admin marketi yönetmeye devam eder', () => {
    expect(devLocked('super', '/market')).toBe(false);
  });
  it('diğer sayfalar açık kalır', () => {
    expect(devLocked('coach', '/yoklama')).toBe(false);
    expect(devLocked('parent', '/panel')).toBe(false);
  });
});
