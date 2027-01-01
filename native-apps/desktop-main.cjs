const { app, BrowserWindow } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const edition = process.env.SINA_APP_EDITION === 'daily' ? 'daily' : 'main';
const root = path.join(__dirname, 'resources', edition);
const API_ORIGIN = 'https://sina-pure-api-2026.sinapurefoods.workers.dev';
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json', '.webp':'image/webp', '.jpg':'image/jpeg' };

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname.startsWith('/api/')) {
        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const body = chunks.length ? Buffer.concat(chunks) : undefined;
          const upstream = await fetch(API_ORIGIN + url.pathname + url.search, {
            method: req.method,
            headers: {
              ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {}),
              ...(req.headers['content-type'] ? { 'Content-Type': req.headers['content-type'] } : {})
            },
            body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
            cache: 'no-store'
          });
          const data = Buffer.from(await upstream.arrayBuffer());
          res.writeHead(upstream.status, {
            'Content-Type': upstream.headers.get('content-type') || 'application/json',
            'Cache-Control': 'no-store'
          });
          return res.end(data);
        } catch (error) {
          res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          return res.end(JSON.stringify({ error: 'تعذر الاتصال بخادم المزامنة', detail: String(error?.message || error) }));
        }
      }
      const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
      const file = path.resolve(root, '.' + requested);
      if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) { res.writeHead(403); return res.end('Forbidden'); }
      fs.readFile(file, (error, data) => {
        if (error) { res.writeHead(404); return res.end('Not found'); }
        res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

app.whenReady().then(async () => {
  const { server, port } = await startServer();
  const win = new BrowserWindow({ width: 1280, height: 850, minWidth: 900, minHeight: 650, autoHideMenuBar: true, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.on('closed', () => server.close());
  await win.loadURL(`http://localhost:${port}/index.html`);
});
app.on('window-all-closed', () => app.quit());
