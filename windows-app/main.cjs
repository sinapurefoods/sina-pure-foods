const { app, BrowserWindow, shell } = require('electron');

const kind = process.env.SINA_APP === 'daily' ? 'daily' : 'hesab';
const config = kind === 'daily'
  ? { name: 'Sina Pure Foods - Daily Ledger', url: 'https://daily-ledger.sinapurefoods.workers.dev/', partition: 'persist:sina-daily' }
  : { name: 'Sina Pure Foods - Daftar Hesab', url: 'https://sinapurefoods.github.io/sina-pure-foods/', partition: 'persist:sina-hesab' };

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 850, minWidth: 900, minHeight: 650,
    title: config.name,
    webPreferences: {
      partition: config.partition,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') && !url.includes('sinapurefoods')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });
  win.loadURL(config.url);
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
