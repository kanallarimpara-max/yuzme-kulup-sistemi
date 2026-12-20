import { describe, expect, it } from 'vitest';
import { laneWrite } from './useTimerDoc';

describe('kulvar kaydı', () => {
  it('kayıt okunmadan yazılmaz; boş liste var olan kulvarların üstüne yazılamaz', () => {
    expect(() => laneWrite(false, 'timer-u', 'c1', [])).toThrow('Kulvarlar yükleniyor');
  });
  it('okunduktan sonra yalnız kulvarları birleştirerek yazar', () => {
    expect(laneWrite(true, 'timer-u', 'c1', [])).toEqual({ name: 'timers', id: 'timer-u', data: { clubId: 'c1', lanes: [] } });
  });
});
