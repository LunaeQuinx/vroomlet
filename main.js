const { app, BrowserWindow, Tray, Menu, screen, nativeImage, powerMonitor, ipcMain, shell } = require('electron');
const path = require('path'), fs = require('fs');
if (!app.requestSingleInstanceLock()) app.quit();

const file = path.join(app.getPath('userData'), 'settings.json');
let settings = { color: 'red', size: 1, mode: 'follow', breakEvery: 60 };
try { Object.assign(settings, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch {}
if (settings.parked) settings.mode = 'park'; // from versions before 1.2
delete settings.parked;
let wins = [], tray, ready = false;
const send = (name, value) => { for (const w of wins) if (!w.isDestroyed()) w.webContents.send(name, value); };
const act = name => ready && send('action', name);

function apply(change) {
  Object.assign(settings, change);
  try { fs.writeFileSync(file, JSON.stringify(settings)); } catch {}
  send('settings', settings);
  tray.setContextMenu(menu());
}
const radio = (key, opts) => opts.map(([label, v]) => ({ label, type: 'radio', checked: settings[key] === v, click: () => apply({ [key]: v }) }));
function menu() {
  const items = [
    ...radio('mode', [['Follow my mouse', 'follow'], ['Explore by himself', 'explore'], ['Park', 'park']]), { type: 'separator' },
    { label: 'Drop a fuel can', click: () => act('dropCan') },
    { label: 'Preview low battery look', click: () => act('showLow') }, { type: 'separator' },
    { label: 'Colour', submenu: radio('color', [['Cherry red', 'red'], ['Sky blue', 'blue'], ['Mint', 'mint'], ['Bubblegum', 'pink'], ['Sunny yellow', 'yellow']]) },
    { label: 'Size', submenu: radio('size', [['Small', 0.7], ['Medium', 1], ['Large', 1.4]]) },
  ];
  items.push({ label: 'Break reminder', submenu: [...radio('breakEvery', [['Every 30 minutes', 30], ['Every hour', 60], ['Every 2 hours', 120], ['Off', 0]]), { type: 'separator' }, { label: 'Show me one now', click: () => act('remind') }] });
  if (app.isPackaged) items.push({ label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: i => app.setLoginItemSettings({ openAtLogin: i.checked }) });
  items.push({ type: 'separator' }, { label: 'Buy me a coffee ☕', click: () => shell.openExternal('https://buymeacoffee.com/lunaequinx') }, { label: 'Quit', click: () => app.quit() });
  return Menu.buildFromTemplate(items);
}

// One click-through window per screen, so the car can drive from one to the next
let current = '', battery;
const layout = () => JSON.stringify(screen.getAllDisplays().map(d => d.workArea));
async function openWindows() {
  const old = wins; let start = screen.getCursorScreenPoint();
  if (ready) { try { start = await old[0].webContents.executeJavaScript('pet.where()'); } catch {} }
  ready = false; current = layout();
  const a = screen.getDisplayNearestPoint({ x: Math.round(start.x), y: Math.round(start.y) }).workArea;
  start = { x: Math.min(a.x + a.width - 60, Math.max(a.x + 60, start.x)), y: Math.min(a.y + a.height - 40, Math.max(a.y + 90, start.y)) };
  const screens = JSON.parse(current), seed = Date.now() | 0, mine = current;
  const next = screens.map(area => {
    const w = new BrowserWindow({
      ...area, transparent: true, frame: false, resizable: false, movable: false, focusable: false,
      skipTaskbar: true, hasShadow: false, show: false, alwaysOnTop: true,
      webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
    });
    w.setAlwaysOnTop(true, 'screen-saver');
    w.setIgnoreMouseEvents(true); // clicks always pass straight through to your apps
    w.setBounds(area); // again, now that it knows which screen's zoom level applies
    return w;
  });
  wins = next;
  for (const w of old) w.destroy();
  await Promise.all(next.map(w => w.loadFile(path.join(__dirname, 'app', 'index.html')).catch(() => {})));
  if (wins !== next || mine !== current || next.some(w => w.isDestroyed())) return;
  send('settings', settings);
  next.forEach((w, me) => { w.webContents.send('world', { screens, me, seed, start }); w.showInactive(); });
  if (battery) send('battery', battery);
  ready = true;
}

app.whenReady().then(() => {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'app', 'icon.png')).resize({ width: 32, height: 32 }));
  tray.setToolTip('Vroomlet: click for a fuel can, right-click for options');
  tray.on('click', () => act('dropCan'));
  tray.setContextMenu(menu());
  openWindows();
  let timer;
  const rebuild = () => { clearTimeout(timer); timer = setTimeout(() => { if (layout() !== current) openWindows(); }, 700); };
  for (const e of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(e, rebuild);
  ipcMain.on('hover', (e, on) => BrowserWindow.fromWebContents(e.sender)?.setIgnoreMouseEvents(!on));
  ipcMain.on('grab', () => { if (settings.mode !== 'follow') act('grab'); });
  ipcMain.on('release', () => act('release'));
  ipcMain.on('battery', (e, b) => { battery = b; if (ready && e.sender === wins[0]?.webContents) send('battery', b); });

  // counts only time spent at the PC; five minutes away counts as a break
  let worked = 0;
  setInterval(() => {
    if (powerMonitor.getSystemIdleTime() >= 300) { worked = 0; return; }
    worked += 10;
    if (settings.breakEvery && worked >= settings.breakEvery * 60) { worked = 0; act('remind'); }
  }, 10000);
  powerMonitor.on('resume', () => { worked = 0; });

  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), dt = (now - last) / 1000; last = now;
    if (ready) send('tick', { ...screen.getCursorScreenPoint(), dt });
  }, 1000 / 60);
});
app.on('window-all-closed', () => {}); // windows are replaced when screens change; Quit is in the tray menu
