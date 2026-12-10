import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { attachFullscreen, isTimerScreen } = require('./fullscreen.cjs') as {
  attachFullscreen: (win: FakeWin) => void;
  isTimerScreen: (url: string) => boolean;
};

type Handler = (...args: unknown[]) => void;
type FakeWin = { full: boolean; isFullScreen(): boolean; setFullScreen(on: boolean): void; webContents: { on(name: string, fn: Handler): void } };

function fakeWindow() {
  const handlers: Record<string, Handler> = {};
  const win: FakeWin = {
    full: false,
    isFullScreen() { return this.full; },
    setFullScreen(on) { this.full = on; },
    webContents: { on(name, fn) { handlers[name] = fn; } },
  };
  attachFullscreen(win);
  const key = (k: string, type = 'keyDown') => { let prevented = false; handlers['before-input-event']({ preventDefault: () => { prevented = true; } }, { type, key: k }); return prevented; };
  const go = (url: string) => handlers['did-navigate-in-page']({}, url);
  return { win, key, go };
}

describe('Windows tam ekran', () => {
  it('kronometre ekranı adresini tanır', () => {
    expect(isTimerScreen('file:///C:/app/dist/index.html#/kronometre/ekran')).toBe(true);
    expect(isTimerScreen('file:///C:/app/dist/index.html#/kronometre/kontrol')).toBe(false);
  });

  it('F12 tam ekranı açar ve kapatır, tuş sayfaya gitmez', () => {
    const { win, key } = fakeWindow();
    expect(key('F12')).toBe(true);
    expect(win.full).toBe(true);
    key('F12', 'keyUp');
    expect(win.full).toBe(true);
    key('F12');
    expect(win.full).toBe(false);
    expect(key('a')).toBe(false);
  });

  it('kronometre ekranı açılınca tam ekrana geçer, çıkınca eski haline döner', () => {
    const { win, go } = fakeWindow();
    go('file:///x/index.html#/kronometre/ekran');
    expect(win.full).toBe(true);
    go('file:///x/index.html#/kronometre/kontrol');
    expect(win.full).toBe(false);
  });

  it('kullanıcı F12 ile tam ekran yaptıysa sayfa değişince kapatılmaz', () => {
    const { win, key, go } = fakeWindow();
    key('F12');
    go('file:///x/index.html#/panel');
    expect(win.full).toBe(true);
  });
});
