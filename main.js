const { app, BrowserWindow, Tray, Menu, screen, nativeImage, powerMonitor } = require('electron');
const path = require('path'), fs = require('fs');
if (!app.requestSingleInstanceLock()) app.quit();

const file = path.join(app.getPath('userData'), 'settings.json');
let settings = { color: 'red', size: 1, parked: false, breakEvery: 60 };
try { Object.assign(settings, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch {}
let win, tray, displayId, last = {};

function apply(change) {
  Object.assign(settings, change);
  try { fs.writeFileSync(file, JSON.stringify(settings)); } catch {}
  win.webContents.send('settings', settings);
  tray.setContextMenu(menu());
}
const radio = (key, opts) => opts.map(([label, v]) => ({ label, type: 'radio', checked: settings[key] === v, click: () => apply({ [key]: v }) }));
const act = name => win.webContents.send('action', name);
function menu() {
  const items = [
    { label: 'Drop a fuel can', click: () => act('dropCan') },
    { label: 'Preview low battery look', click: () => act('showLow') }, { type: 'separator' },
    { label: 'Colour', submenu: radio('color', [['Cherry red', 'red'], ['Sky blue', 'blue'], ['Mint', 'mint'], ['Bubblegum', 'pink'], ['Sunny yellow', 'yellow']]) },
    { label: 'Size', submenu: radio('size', [['Small', 0.7], ['Medium', 1], ['Large', 1.4]]) },
    { label: 'Park (stop following)', type: 'checkbox', checked: settings.parked, click: i => apply({ parked: i.checked }) },
  ];
  items.push({ label: 'Break reminder', submenu: [...radio('breakEvery', [['Every 30 minutes', 30], ['Every hour', 60], ['Every 2 hours', 120], ['Off', 0]]), { type: 'separator' }, { label: 'Show me one now', click: () => act('remind') }] });
  if (app.isPackaged) items.push({ label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: i => app.setLoginItemSettings({ openAtLogin: i.checked }) });
  items.push({ type: 'separator' }, { label: 'Quit', click: () => app.quit() });
  return Menu.buildFromTemplate(items);
}

app.whenReady().then(() => {
  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  displayId = d.id;
  win = new BrowserWindow({
    ...d.workArea, transparent: true, frame: false, resizable: false, movable: false, focusable: false,
    skipTaskbar: true, hasShadow: false, show: false, alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true); // clicks always pass straight through to your apps
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'app', 'icon.png')).resize({ width: 32, height: 32 }));
  tray.setToolTip('Vroomlet: click for a fuel can, right-click for options');
  tray.on('click', () => act('dropCan'));
  tray.setContextMenu(menu());
  win.webContents.on('did-finish-load', () => { last = {}; win.webContents.send('settings', settings); win.showInactive(); });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  // counts only time spent at the PC; five minutes away counts as a break
  let worked = 0;
  setInterval(() => {
    if (powerMonitor.getSystemIdleTime() >= 300) { worked = 0; return; }
    worked += 10;
    if (settings.breakEvery && worked >= settings.breakEvery * 60) { worked = 0; act('remind'); }
  }, 10000);
  powerMonitor.on('resume', () => { worked = 0; });

  setInterval(() => {
    if (win.isDestroyed()) return;
    const p = screen.getCursorScreenPoint();
    // a parked car stays on its own screen (unless that screen is unplugged)
    const home = settings.parked && screen.getAllDisplays().find(d => d.id === displayId);
    const disp = home || screen.getDisplayNearestPoint(p), a = disp.workArea, b = win.getBounds();
    const moved = disp.id !== displayId;
    if (moved || a.x !== b.x || a.y !== b.y || a.width !== b.width || a.height !== b.height) { displayId = disp.id; win.setBounds(a); }
    if (!moved && p.x === last.x && p.y === last.y) return;
    last = p;
    win.webContents.send('cursor', { x: p.x - a.x, y: p.y - a.y, moved });
  }, 16);
});
app.on('window-all-closed', () => app.quit());
