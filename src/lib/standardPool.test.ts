import { describe, expect, it } from 'vitest';
import { meetPool } from './standardData';

describe('meetPool', () => {
  it('uzun kulvar yarışı 50 m tablosuyla açılır', () => {
    expect(meetPool('TÜRKİYE YILDIZ-GENÇ VE AÇIK YAŞ UZUN KULVAR MİLLİ TAKIM SEÇMESİ Revize 07.12.2026')).toBe('50m');
  });
  it('kısa kulvar yarışı 25 m tablosuyla açılır', () => {
    expect(meetPool('TÜRKİYE SPORTİVE KULÜPLER ARASI KISA KULVAR YILDIZ, GENÇ VE AÇIK YAŞ YÜZME ŞAMPİYONASI')).toBe('25m');
  });
  it('kulvarı yazmayan başlıkta karar vermez', () => {
    expect(meetPool('TÜRKİYE YAŞ GRUPLARI ŞAMPİYONASI')).toBeUndefined();
  });
});
