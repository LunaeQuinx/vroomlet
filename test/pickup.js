// Parks the car, then picks it up with pretend mouse input and drops it on the other screen if there is one.
require('./shield');
const { app, screen, BrowserWindow, ipcMain } = require('electron'), fs = require('fs'), os = require('os'), path = require('path');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'vroomlet-')));
fs.writeFileSync(path.join(app.getPath('userData'), 'settings.json'), JSON.stringify({ mode: 'park', size: 1 }));
const wait = ms => new Promise(r => setTimeout(r, ms)), hovers = [], on = new Map(), hand = () => [...on].find(([, v]) => v)?.[0];
const log = []; let bad = 0; const check = (name, ok, info = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, info); };
app.whenReady().then(async () => {
  ipcMain.on('hover', (e, v) => { hovers.push(v); on.set(e.sender, v); log.push([Date.now() % 100000, e.sender.id, v]); });
  const a = screen.getPrimaryDisplay(), b = screen.getAllDisplays().find(d => d.id !== a.id), mid = d => ({ x: d.workArea.x + (d.workArea.width >> 1), y: d.workArea.y + (d.workArea.height >> 1) });
  const ipc = []; for (const k of ['grab', 'release']) ipcMain.on(k, () => ipc.push([Date.now() % 100000, k]));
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
  // exploring: catch him with a normal hand movement, whatever he is busy with
  const send = (ch, v) => wins.forEach(w => w.webContents.send(ch, v)); // to every window at once, like main.js
  send('settings', { color: 'red', size: 1, mode: 'explore', breakEvery: 0 });
  const shake = async () => { const x = p.x; for (let i = 0; i < 12; i++) { p = { x: x + (i % 4 < 2 ? 40 : -40), y: p.y }; await wait(50); } };
  for (const [name, busy] of [['wandering', () => {}], ['called over', shake], ['reminding', () => send('action', 'remind')], ['fetching fuel', () => send('action', 'dropCan')]]) {
    let got = 0; const n = 5;
    for (let i = 0; i < n; i++) {
      p = { x: mid(a).x, y: a.workArea.y + 60 }; await wait(1500);
      await busy();
      await wait(500);
      const t0 = Date.now(); let ready = false;
      while (Date.now() - t0 < 6000 && !ready) { // a hand closing in on him, up to 1500 px a second
        const c = await pos(), dx = c.x - p.x, dy = c.y - 25 - p.y, d = Math.hypot(dx, dy), k = Math.min(1, 24 / (d || 1));
        p = { x: p.x + dx * k + (d < 1 ? Math.random() * 2 - 1 : 0), y: p.y + dy * k }; await wait(16); ready = !!hand();
      }
      await wait(250); // the moment before a finger presses
      const w = wins.find(w => { const r = w.getBounds(); return p.x >= r.x && p.x < r.x + r.width && p.y >= r.y && p.y < r.y + r.height; }), r = w.getBounds(), ev = type => w.webContents.sendInputEvent({ type, x: Math.round(p.x - r.x), y: Math.round(p.y - r.y), button: 'left', clickCount: 1, modifiers: type === 'mouseUp' ? [] : ['leftButtonDown'] });
      if (hand() === w.webContents) { ev('mouseDown'); await wait(250); if ((await pos()).held) got++; else console.log('  pressed but not held', JSON.stringify(ipc.slice(-6)), Date.now() % 100000, await js(`JSON.stringify({v:pet.st.v|0,notice:pet.st.notice,touch:pet.touching(pet.cur),held:pet.st.held})`, w)); ev('mouseUp'); await wait(500); }
      else console.log('  no hand', ready, JSON.stringify(log.slice(-6)), Date.now() % 100000, w.webContents.id, await js(`JSON.stringify({v:pet.st.v|0,notice:pet.st.notice,called:pet.st.called,remind:pet.st.remind,dizzy:pet.st.dizzy,cans:pet.cans.length,idle:pet.cur.idle,touch:pet.touching(pet.cur),dx:pet.where().x-pet.cur.x|0,dy:pet.where().y-pet.cur.y|0,mode:pet.st.ex&&1})`));
    }
    check('exploring, ' + name, got === n, got + '/' + n);
  }
  app.exit(bad);
});
require('../main.js');
