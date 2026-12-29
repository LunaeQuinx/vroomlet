// Parks the car, then picks it up with pretend mouse input and drops it on the other screen if there is one.
const { app, screen, BrowserWindow, ipcMain } = require('electron'), fs = require('fs'), os = require('os'), path = require('path');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'vroomlet-')));
fs.writeFileSync(path.join(app.getPath('userData'), 'settings.json'), JSON.stringify({ parked: true, size: 1 }));
const wait = ms => new Promise(r => setTimeout(r, ms)), hovers = [];
let bad = 0; const check = (name, ok, info = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, info); };
app.whenReady().then(async () => {
  ipcMain.on('hover', (e, on) => hovers.push(on));
  const a = screen.getPrimaryDisplay(), b = screen.getAllDisplays().find(d => d.id !== a.id), mid = d => ({ x: d.workArea.x + (d.workArea.width >> 1), y: d.workArea.y + (d.workArea.height >> 1) });
  let p = mid(a); screen.getCursorScreenPoint = () => ({ x: Math.round(p.x), y: Math.round(p.y) });
  await wait(4000);
  const wins = BrowserWindow.getAllWindows(), win = wins.find(w => screen.getDisplayMatching(w.getBounds()).id === a.id), js = (c, w = win) => w.webContents.executeJavaScript(c);
  const pos = () => js('({...pet.where(),hop:pet.st.hop,held:!!pet.st.held})'), mouse = type => { const r = win.getBounds(); win.webContents.sendInputEvent({ type, x: Math.round(p.x - r.x), y: Math.round(p.y - r.y), button: 'left', clickCount: 1, modifiers: type === 'mouseUp' ? [] : ['leftButtonDown'] }); };
  const glide = async (to, ms) => { const f = p, n = Math.round(ms / 16); for (let i = 1; i <= n; i++) { p = { x: f.x + (to.x - f.x) * i / n, y: f.y + (to.y - f.y) * i / n }; await wait(16); } };
  // keep the real mouse out of the test
  await js("addEventListener('pointermove',e=>e.stopImmediatePropagation(),true);0");
  const home = await pos();
  await glide({ x: home.x + 300, y: home.y - 200 }, 300); await wait(200);
  check('clicks pass through away from the car', hovers.at(-1) !== true);
  await glide({ x: home.x, y: home.y - 25 }, 300); await wait(300);
  check('takes the mouse on the car', hovers.at(-1) === true);
  mouse('mouseDown'); await wait(300);
  check('picked up', (await pos()).held);
  const to = b ? mid(b) : { x: a.workArea.x + 300, y: a.workArea.y + 300 };
  await glide(to, 900); await wait(100); const air = await pos();
  check('follows the hand', Math.hypot(air.x - to.x, air.y - to.y - 25) < 5 && air.hop > 25, JSON.stringify(air));
  mouse('mouseUp'); await wait(1500); const down = await pos();
  check('lands and stays', !down.held && down.hop === 0 && Math.hypot(down.x - to.x, down.y - to.y - 25) < 5, b ? 'on screen 2' : '');
  await glide({ x: mid(a).x, y: mid(a).y }, 300); await wait(800); const still = await pos();
  check('does not chase', still.x === down.x && still.y === down.y); check('lets go of the mouse', hovers.at(-1) === false);
  const all = await Promise.all(wins.map(w => js('JSON.stringify(pet.where())', w))); check('windows agree', new Set(all).size === 1);
  app.exit(bad);
});
require('../main.js');
