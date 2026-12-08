import { describe, expect, it } from 'vitest';
import { discountKey } from './discountCode';

describe('discountKey', () => {
  it('i/İ/ı/I farkı aynı koda iner (Türkçe büyük harf tuzağı)', () => {
    expect(discountKey('ilk')).toBe('ILK');
    expect(discountKey('ILK')).toBe('ILK');
    expect(discountKey('ılk')).toBe('ILK');
    expect(discountKey(' İlk10 ')).toBe('ILK10');
  });
  it('diğer Türkçe harfler korunur', () => {
    expect(discountKey('kardeş')).toBe('KARDEŞ');
  });
});
