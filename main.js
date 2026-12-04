// Meme Overlay — transparent always-on-top window + web remote for the phone
const { app, BrowserWindow, Tray, Menu, screen, shell, nativeImage } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const QRCode = require('qrcode');
const { dictionaries, pickLang } = require('./i18n');

const PORT = 4747;
const MIME = {
  '.gif': 'image/gif', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime'
};
const VIDEO = new Set(['.mp4', '.webm', '.mov']);
const MAX_UPLOAD = 150 * 1024 * 1024;

let overlay, qrWin, tray, gifDir, token, displayId;
let S = dictionaries.en; // UI strings, switched to the OS language once the app is ready

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => showQR());

// ---------- helpers ----------
function loadToken() {
  const f = path.join(app.getPath('userData'), 'token.txt');
  try { return fs.readFileSync(f, 'utf8').trim(); } catch {}
  const t = crypto.randomBytes(4).toString('hex');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, t);
  return t;
}

function lanIPs() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list || []) if (i.family === 'IPv4' && !i.internal) out.push(i.address);
  }
  return out;
}

function remoteURLs() { return lanIPs().map(ip => `http://${ip}:${PORT}/?t=${token}`); }

function ensureGifDir() {
  gifDir = path.join(app.getPath('documents'), 'Meme Overlay');
  fs.mkdirSync(gifDir, { recursive: true });
  const demoDir = path.join(__dirname, 'demo');
  if (listMedia().length === 0 && fs.existsSync(demoDir)) {
    for (const f of fs.readdirSync(demoDir)) fs.copyFileSync(path.join(demoDir, f), path.join(gifDir, f));
  }
}

function listMedia() {
  return fs.readdirSync(gifDir)
    .filter(f => !f.startsWith('.') && MIME[path.extname(f).toLowerCase()])
    .sort((a, b) => a.localeCompare(b))
    .map(name => ({ name, video: VIDEO.has(path.extname(name).toLowerCase()) }));
}

// Безопасно превращает имя от клиента в путь внутри папки
function safeMediaPath(name) {
  if (!name) return null;
  const base = path.basename(String(name));
  if (!MIME[path.extname(base).toLowerCase()]) return null;
  const full = path.join(gifDir, base);
  return full;
}

// ---------- пресеты (хранятся в папке с гифками, presets.json) ----------
const EFFECTS = ['normal', 'fill', 'rise', 'star'];
const SIZES_OK = ['s', 'm', 'l', 'full'];
const POSITIONS = ['center', 'random', 'br', 'bl', 'tr'];
const presetsFile = () => path.join(gifDir, 'presets.json');

function loadPresets() {
  try { const a = JSON.parse(fs.readFileSync(presetsFile(), 'utf8')); return Array.isArray(a) ? a : []; } catch { return []; }
}

function cleanPreset(p) {
  if (!p || typeof p !== 'object') return null;
  const title = String(p.title || '').trim().slice(0, 60);
  const name = p.name ? path.basename(String(p.name)) : '';
  if (!title || !name) return null;
  return {
    id: String(p.id || crypto.randomBytes(4).toString('hex')).slice(0, 20),
    title, name,
    effect: EFFECTS.includes(p.effect) ? p.effect : 'normal',
    duration: Math.max(0, Math.min(120, Number(p.duration) || 0)),
    size: SIZES_OK.includes(p.size) ? p.size : 'm',
    position: POSITIONS.includes(p.position) ? p.position : 'center',
    sound: !!p.sound, stack: !!p.stack
  };
}

// ---------- окна ----------
function targetDisplay() {
  return screen.getAllDisplays().find(d => d.id === displayId) || screen.getPrimaryDisplay();
}

function placeOverlay() {
  const b = targetDisplay().bounds;
  overlay.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height });
}

function createOverlay() {
  const isMac = process.platform === 'darwin';
  overlay = new BrowserWindow({
    transparent: true, frame: false, hasShadow: false, resizable: false, movable: false,
    focusable: false, skipTaskbar: true, alwaysOnTop: true, fullscreenable: false, show: false,
    backgroundColor: '#00000000',
    ...(isMac ? { type: 'panel' } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      autoplayPolicy: 'no-user-gesture-required',
      backgroundThrottling: false
    }
  });
  placeOverlay();
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlay.setIgnoreMouseEvents(true); // клики проходят сквозь окно
  overlay.loadFile('overlay.html');
  overlay.once('ready-to-show', () => overlay.showInactive());
}

function bringOverlayToFront() {
  if (!overlay || overlay.isDestroyed()) return;
  overlay.setAlwaysOnTop(true, 'screen-saver');
  if (!overlay.isVisible()) overlay.showInactive();
  overlay.moveTop();
}

async function showQR() {
  const urls = remoteURLs();
  const codes = await Promise.all(urls.map(async u => ({ url: u, img: await QRCode.toDataURL(u, { margin: 1, width: 320 }) })));
  if (!qrWin || qrWin.isDestroyed()) {
    qrWin = new BrowserWindow({
      width: 420, height: 560, title: S.qrWindowTitle, resizable: true,
      webPreferences: { preload: path.join(__dirname, 'preload.js') }
    });
    qrWin.setMenuBarVisibility(false);
    await qrWin.loadFile('qr.html');
  }
  qrWin.webContents.send('qr', { codes, gifDir, lang: S === dictionaries.ru ? 'ru' : 'en', strings: { title: S.qrWindowTitle, heading: S.qrHeading, hint: S.qrHint, noNetwork: S.qrNoNetwork, gifFolder: S.qrGifFolder } });
  qrWin.show(); qrWin.focus();
}

function buildTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 18, height: 18 });
  tray = new Tray(icon);
  tray.setToolTip('Meme Overlay');
  refreshTrayMenu();
}

function refreshTrayMenu() {
  const displays = screen.getAllDisplays();
  const current = targetDisplay().id;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: S.menuShowQR, click: showQR },
    { label: S.menuOpenFolder, click: () => shell.openPath(gifDir) },
    { type: 'separator' },
    {
      label: S.menuDisplay,
      submenu: displays.map((d, i) => ({
        label: S.menuDisplayItem(i + 1, d.size.width, d.size.height, d.id === screen.getPrimaryDisplay().id),
        type: 'radio', checked: d.id === current,
        click: () => { displayId = d.id; placeOverlay(); refreshTrayMenu(); }
      }))
    },
    {
      label: S.menuTestEffects,
      submenu: [[S.effectNormal, 'normal'], [S.effectFill, 'fill'], [S.effectRise, 'rise'], [S.effectStar, 'star']].map(([label, effect]) => ({
        label, click: () => { const m = listMedia(); if (m.length) showMedia({ name: m[Math.floor(Math.random() * m.length)].name, duration: 4, effect }); }
      }))
    },
    { type: 'separator' },
    { label: S.menuQuit, click: () => app.quit() }
  ]));
}

function showMedia(opts) {
  const full = safeMediaPath(opts.name);
  if (!full || !fs.existsSync(full)) return false;
  bringOverlayToFront();
  overlay.webContents.send('show', {
    src: pathToFileURL(full).href,
    video: VIDEO.has(path.extname(full).toLowerCase()),
    duration: Number(opts.duration) || 0,
    size: opts.size || 'm',
    position: opts.position || 'center',
    sound: !!opts.sound,
    stack: !!opts.stack,
    effect: EFFECTS.includes(opts.effect) ? opts.effect : 'normal'
  });
  return true;
}

// ---------- HTTP-сервер для телефона ----------
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function json(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function startServer() {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const p = url.pathname;

      if (p === '/' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        return fs.createReadStream(path.join(__dirname, 'remote.html')).pipe(res);
      }

      // всё остальное — только с правильным токеном из QR-кода
      if ((url.searchParams.get('t') || req.headers['x-token']) !== token) return json(res, 403, { code: 'badToken', error: S.errBadToken });

      if (p === '/api/list' && req.method === 'GET') return json(res, 200, listMedia());

      if (p.startsWith('/media/') && req.method === 'GET') {
        const full = safeMediaPath(decodeURIComponent(p.slice(7)));
        if (!full || !fs.existsSync(full)) { res.writeHead(404); return res.end(); }
        const stat = fs.statSync(full);
        const type = MIME[path.extname(full).toLowerCase()];
        const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
        if (range) { // нужно для превью видео в Safari
          const start = range[1] ? +range[1] : 0;
          const end = range[2] ? Math.min(+range[2], stat.size - 1) : stat.size - 1;
          res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
          return fs.createReadStream(full, { start, end }).pipe(res);
        }
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'max-age=3600' });
        return fs.createReadStream(full).pipe(res);
      }

      if (p === '/api/presets' && req.method === 'GET') return json(res, 200, loadPresets());

      if (p === '/api/presets' && req.method === 'PUT') {
        const list = JSON.parse((await readBody(req, 200000)).toString() || '[]');
        if (!Array.isArray(list)) return json(res, 400, { code: 'needList', error: S.errNeedList });
        const clean = list.slice(0, 200).map(cleanPreset).filter(Boolean);
        fs.writeFileSync(presetsFile(), JSON.stringify(clean, null, 2));
        return json(res, 200, clean);
      }

      if (p === '/api/show' && req.method === 'POST') {
        const body = JSON.parse((await readBody(req, 10000)).toString() || '{}');
        return showMedia(body) ? json(res, 200, { ok: true }) : json(res, 404, { code: 'fileNotFound', error: 'File not found' });
      }

      if (p === '/api/hide' && req.method === 'POST') {
        overlay.webContents.send('hide');
        return json(res, 200, { ok: true });
      }

      if (p === '/api/upload' && req.method === 'POST') {
        let full = safeMediaPath(url.searchParams.get('name'));
        if (!full) return json(res, 400, { code: 'badType', error: S.errBadType });
        const buf = await readBody(req, MAX_UPLOAD);
        const ext = path.extname(full), stem = full.slice(0, -ext.length);
        for (let i = 2; fs.existsSync(full); i++) full = `${stem} (${i})${ext}`;
        fs.writeFileSync(full, buf);
        return json(res, 200, { ok: true, name: path.basename(full) });
      }

      json(res, 404, { error: 'not found' });
    } catch (e) {
      json(res, 500, { error: String(e.message || e) });
    }
  });
  server.on('error', e => console.error('Server error:', e.message));
  server.listen(PORT, '0.0.0.0', () => console.log(S.logRemote, remoteURLs().join('  ')));
}

// ---------- запуск ----------
app.whenReady().then(async () => {
  S = dictionaries[pickLang(app.getLocale())];
  if (process.platform === 'darwin' && app.dock) app.dock.hide(); // нужно, чтобы быть поверх полноэкранного Keynote/PowerPoint
  token = loadToken();
  ensureGifDir();
  createOverlay();
  buildTray();
  startServer();
  screen.on('display-added', refreshTrayMenu);
  screen.on('display-removed', () => { placeOverlay(); refreshTrayMenu(); });
  if (!process.env.MEME_NO_QR) await showQR();
});

app.on('window-all-closed', e => e.preventDefault && e.preventDefault()); // живём в трее
