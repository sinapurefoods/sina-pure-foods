const { app, BrowserWindow } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const edition = process.env.SINA_APP_EDITION === 'daily' ? 'daily' : 'main';
const root = path.join(__dirname, 'resources', edition);
const API_ORIGIN = 'https://sina-pure-api-2026.sinapurefoods.workers.dev';
// Firebase browserLocalPersistence is origin-scoped; keep a stable localhost port per app edition.
const APP_PORT = edition === 'daily' ? 47832 : 47831;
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
    server.listen(APP_PORT, '127.0.0.1', () => resolve({ server, port: APP_PORT }));
  });
}

app.whenReady().then(async () => {
  const { server, port } = await startServer();
  const win = new BrowserWindow({ width: 1280, height: 850, minWidth: 900, minHeight: 650, autoHideMenuBar: true, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.on('closed', () => server.close());
  await win.loadURL(`http://localhost:${port}/index.html`);
  // Windows-only keyboard navigation layer. Native inputs keep their normal arrow-key behavior.
  await win.webContents.executeJavaScript(`(()=>{
    if(window.__sinaWindowsKeysInstalled)return;window.__sinaWindowsKeysInstalled=true;
    const editable=el=>!!el&&(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||el.isContentEditable);
    const visible=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!el.disabled};
    const candidates=()=>Array.from(document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[onclick],[role="button"],[tabindex]')).filter(el=>visible(el)&&!el.closest('[aria-hidden="true"],.hidden'));
    const focusable=el=>{if(!el.hasAttribute('tabindex')&&!/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName))el.setAttribute('tabindex','0');return el};
    document.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      const active=document.activeElement;
      if(e.key==='Escape'){
        const modal=document.querySelector('.md');if(modal){e.preventDefault();const cancel=modal.querySelector('[id$="Cancel"],[data-close],button');if(cancel)cancel.click();else modal.remove();return}
        const nav=document.querySelector('nav.o');if(nav){e.preventDefault();nav.classList.remove('o');return}
        const back=document.querySelector('[data-back],#homeBack,#laborMenuBack,#reportBack,#daysBack');if(back&&!back.disabled){e.preventDefault();back.click()}return;
      }
      if(editable(active))return;
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
      const items=candidates();if(!items.length)return;
      e.preventDefault();const current=items.includes(active)?active:null;
      if(!current){focusable(items[0]).focus();return}
      const a=current.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;
      const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
      let best=null,bestScore=Infinity;
      for(const el of items){if(el===current)continue;const r=el.getBoundingClientRect(),dx=r.left+r.width/2-ax,dy=r.top+r.height/2-ay,forward=dx*dir[0]+dy*dir[1];if(forward<=2)continue;const side=Math.abs(dx*dir[1]-dy*dir[0]),score=forward+side*2.4;if(score<bestScore){bestScore=score;best=el}}
      if(best)focusable(best).focus();
    },true);
    document.addEventListener('keydown',e=>{
      if(e.key!=='Enter'||e.altKey||e.ctrlKey||e.metaKey||editable(document.activeElement))return;
      const el=document.activeElement;if(el&&el.matches('[onclick],[role="button"],[tabindex]')&&!el.matches('button,a,input,select,textarea')){e.preventDefault();el.click()}
    },true);
    document.addEventListener('focusin',e=>{const el=e.target;if(el&&el.matches('[onclick],[role="button"]'))focusable(el)});
  })()`);
});
app.on('window-all-closed', () => app.quit());
