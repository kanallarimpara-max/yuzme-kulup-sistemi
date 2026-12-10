// Windows tam ekran: F12 ile aç/kapat; kronometre ekranı açılınca kendiliğinden tam ekran.
// Tam ekranda görev çubuğu da gizlenir.

const isTimerScreen = (url) => {
  try {
    return new URL(url).hash.split('?')[0] === '#/kronometre/ekran';
  } catch {
    return false;
  }
};

function attachFullscreen(win) {
  // Yalnız kronometre ekranının açtığı tam ekran, ekrandan çıkınca kapatılır.
  let autoEntered = false;

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.key !== 'F12') return;
    event.preventDefault();
    win.setFullScreen(!win.isFullScreen());
    autoEntered = false;
  });

  win.webContents.on('did-navigate-in-page', (_event, url) => {
    if (isTimerScreen(url)) {
      if (!win.isFullScreen()) {
        win.setFullScreen(true);
        autoEntered = true;
      }
    } else if (autoEntered) {
      win.setFullScreen(false);
      autoEntered = false;
    }
  });
}

module.exports = { attachFullscreen, isTimerScreen };
