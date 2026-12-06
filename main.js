const { app, BrowserWindow, session } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 480,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    title: 'PEP单词卡片',
    backgroundColor: '#eef3fb',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: false,
      nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required',
      spellcheck: false
    }
  });

  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'index.html'));

  // 页面加载完成后注入本地MP3播放拦截（不修改HTML源码）
  win.webContents.on('did-finish-load', () => {
    win.webContents.executeJavaScript(`
      (function() {
        if (window.__offlineHooked) return;
        window.__offlineHooked = true;
        var origSpeak = window.speak;
        if (typeof origSpeak === 'function') {
          window.speak = function(text) {
            if (!text) return;
            try {
              var fileSafe = String(text).replace(/[\\\\/:*?"<>|]/g, '_');
              var audio = new Audio('audio/' + fileSafe + '.mp3');
              audio.play().catch(function() { origSpeak(text); });
            } catch (e) { origSpeak(text); }
          };
        }
      })();
    `);
  });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => {
    callback(true);
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
