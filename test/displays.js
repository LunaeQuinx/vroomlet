// Moves a pretend mouse between two screens and follows the car. With one screen, or with
// --fake, it splits that screen into two pretend ones at different heights.
require('./shield');
const { app, screen, BrowserWindow } = require('electron'), fs = require('fs'), os = require('os'), path = require('path');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'vroomlet-')));
const parked = process.argv.includes('--parked'), roam = process.argv.includes('--explore'), out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(app.getPath('userData'), 'settings.json'), JSON.stringify({ mode: roam ? 'explore' : parked ? 'park' : 'follow', size: 1 }));
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  if (process.argv.includes('--fake') || screen.getAllDisplays().length < 2) {
    const w = screen.getPrimaryDisplay().workArea, half = w.width >> 1, h = Math.round(w.height * 0.62);
    const fake = [{ x: w.x, y: w.y + w.height - h, width: half, height: h }, { x: w.x + half, y: w.y, width: w.width - half, height: h }].map((workArea, id) => ({ id, workArea, scaleFactor: 1 }));
    screen.getAllDisplays = () => fake.filter(d => !d.gone);
    screen.getDisplayNearestPoint = p => { const off = ({ workArea: r }) => Math.hypot(p.x - Math.min(r.x + r.width, Math.max(r.x, p.x)), p.y - Math.min(r.y + r.height, Math.max(r.y, p.y))); return screen.getAllDisplays().sort((m, n) => off(m) - off(n))[0]; };
  }
  const [a, b] = screen.getAllDisplays().sort((m, n) => m.workArea.x - n.workArea.x);
  const mid = d => ({ x: d.workArea.x + (d.workArea.width >> 1), y: d.workArea.y + (d.workArea.height >> 1) });
  let p = mid(a); screen.getCursorScreenPoint = () => p;
  await wait(4000);
  const wins = BrowserWindow.getAllWindows();
  if (roam) { // both windows must agree on a car that is choosing its own way
    let apart = 0, same = 0; const t0 = Date.now(), from = await wins[0].webContents.executeJavaScript('pet.where()'); let far = 0;
    while (Date.now() - t0 < 15000) { const [m, n] = await Promise.all(wins.map(w => w.webContents.executeJavaScript('({...pet.where(),t:pet.st.t})'))); if (m.t === n.t) { same++; apart = Math.max(apart, Math.hypot(m.x - n.x, m.y - n.y)); } far = Math.max(far, Math.hypot(m.x - from.x, m.y - from.y)); }
    const ok = same > 50 && apart === 0 && (far > 100 || await wins[0].webContents.executeJavaScript('pet.st.ex?.nap||pet.st.sleep>0')); /* a nap is fine */ console.log('exploring', JSON.stringify({ same, apart, far: far | 0 }), ok ? 'PASS' : 'FAIL'); return app.exit(ok ? 0 : 1);
  }
  if (!parked) console.log('screens', JSON.stringify([a, b].map(d => ({ ...d.workArea, zoom: d.scaleFactor }))), 'windows', JSON.stringify(wins.map(w => w.getBounds())));
  const look = () => Promise.all(wins.map(w => w.webContents.executeJavaScript(`({...pet.where(),t:pet.st.t,seen:document.getElementById('car').style.display!=='none'})`)));
  const go = async (to, ms) => {
    p = to; let prev = (await look())[0], jump = 0, apart = 0, both = 0, lost = 0, last = Date.now(); const from = prev, t0 = Date.now(), t = prev.t;
    while (Date.now() - t0 < ms) {
      const [m, n] = await look();
      if (m.t > prev.t) jump = Math.max(jump, Math.hypot(m.x - prev.x, m.y - prev.y) / Math.max(m.t - prev.t, 0.016)); prev = m;
      if (m.t === n.t) apart = Math.max(apart, Math.hypot(m.x - n.x, m.y - n.y));
      if (m.seen && n.seen) both++;
      const on = [a, b].some(({ workArea: r }) => m.x >= r.x - 20 && m.x <= r.x + r.width + 20 && m.y >= r.y - 20 && m.y <= r.y + r.height + 20);
      if (!on) lost += Date.now() - last; last = Date.now();
    }
    return { msOffScreen: lost, from: from.x | 0, to: prev.x | 0, fastest: jump | 0, windowsDisagreeBy: apart, seenOnBoth: both, simSpeed: +((prev.t - t) / (Date.now() - t0) * 1000).toFixed(2) };
  };
  const there = await go(mid(b), 4000), back = await go(mid(a), 4000);
  const ok = parked ? there.from === there.to && back.to === there.from
    : there.to > b.workArea.x && back.to < b.workArea.x && Math.max(there.fastest, back.fastest) < 3500 && there.windowsDisagreeBy === 0 && back.windowsDisagreeBy === 0 && there.seenOnBoth > 0;
  console.log(parked ? 'parked' : 'following', JSON.stringify({ there, back }), ok ? 'PASS' : 'FAIL');
  if (!parked) {
    const corner = d => ({ x: d.workArea.x + d.workArea.width - 100, y: d.workArea.y + d.workArea.height - 40 });
    await go(corner(a), 2500); const t = await go(corner(b), 5000), u = await go(corner(a), 5000);
    console.log('corners', JSON.stringify([t, u]), Math.max(t.msOffScreen, u.msOffScreen) < 150 /* a short drift past a corner is fine */ ? 'PASS' : 'FAIL');
  }
  if (!parked) { // stop with the car sitting across the join
    p = { x: b.workArea.x + 78, y: Math.max(a.workArea.y, b.workArea.y) + 130 }; await wait(3000);
    const spot = await wins[0].webContents.executeJavaScript('pet.where()'); console.log('car', JSON.stringify(spot), 'join at', b.workArea.x);
    for (const w of wins) { const r = w.getBounds(), left = r.x === a.workArea.x; const y = Math.round(spot.y - r.y - 110);
      fs.writeFileSync(path.join(out, left ? 'join-1.png' : 'join-2.png'), (await w.webContents.capturePage({ x: left ? r.width - 200 : 0, y, width: 200, height: 160 })).toPNG()); }
  }
  if (b.scaleFactor === 1 && 'id' in b && b.id === 1) { // unplug the second screen while the car is on it
    p = mid(b); await wait(2500); b.gone = true; p = mid(a); screen.emit('display-removed', {}, b); await wait(4000);
    const left = BrowserWindow.getAllWindows(), at = await left[0].webContents.executeJavaScript('pet.where()');
    console.log('unplugged', left.length, 'window, car at', JSON.stringify(at), left.length === 1 && at.x < b.workArea.x ? 'PASS' : 'FAIL');
  }
  app.exit(ok ? 0 : 1);
});
require('../main.js');
