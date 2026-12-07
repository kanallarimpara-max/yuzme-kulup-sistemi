import { describe, expect, it } from 'vitest';
import { matchesScope } from './store';

describe('matchesScope', () => {
  it('after yalnız alanı verilen değerden büyük kaydı alır', () => {
    expect(matchesScope({ id: 'a', createdAt: 200 }, { after: ['createdAt', 100] })).toBe(true);
    expect(matchesScope({ id: 'a', createdAt: 100 }, { after: ['createdAt', 100] })).toBe(false);
    expect(matchesScope({ id: 'a' }, { after: ['createdAt', 100] })).toBe(false);
  });
});
