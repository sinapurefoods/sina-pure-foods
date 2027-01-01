const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('node:path');
const pkg = require('./package.json');

const target = pkg.sinaTarget === 'daily' ? 'daily' : 'main';
const appUrls = {
  main: 'https://sinapurefoods.github.io/sina-pure-foods/',
  daily: 'https://sinapurefoods.github.io/sina-pure-foods/daily-app/'
};
const startUrl = appUrls[target];
const appOrigin = new URL(startUrl).origin;
const allowedAuthHosts = new Set([
  'accounts.google.com',
  'sina-pure.firebaseapp.com',
  'sina-pure.firebaseapp.com',
  'www.googleapis.com',
  'apis.google.com',
  'www.gstatic.com',
  'securetoken.googleapis.com'
]);

app.setAppUserModelId(target === 'daily'
  ? 'com.sinapurefoods.daily.desktop'
  : 'com.sinapurefoods.ledger.desktop');

function isTrustedAuthUrl(raw) {
  try { return allowedAuthHosts.has(new URL(raw).hostname); }
  catch (_) { return false; }
}

function createWindow() {
  const partition = target === 'daily' ? 'persist:sina-daily' : 'persist:sina-main';
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#081321',
    title: target === 'daily' ? 'دفتر اليومية - سينا بيور فودز' : 'دفتر حساب - سينا بيور فودز',
    webPreferences: {
      partition,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isTrustedAuthUrl(url)) return { action: 'allow' };
    shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    try {
      const next = new URL(url);
      if (next.origin === appOrigin || isTrustedAuthUrl(url)) return;
      event.preventDefault();
      shell.openExternal(url).catch(() => {});
    } catch (_) {
      event.preventDefault();
    }
  });

  win.loadURL(startUrl);
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
