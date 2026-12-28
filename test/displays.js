// Needs two screens. Checks which screen the car is on as a pretend mouse moves between them.
const { app, screen, BrowserWindow } = require('electron'), fs = require('fs'), os = require('os'), path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vroomlet-')); app.setPath('userData', dir);
const parked = process.argv.includes('--parked');
fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ parked, size: 0.7 }));
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const [a, b] = screen.getAllDisplays();
  if (!b) { console.log('only one screen, skipped'); return app.exit(); }
  const mid = d => ({ x: d.workArea.x + (d.workArea.width >> 1), y: d.workArea.y + (d.workArea.height >> 1) });
  let p = mid(a); screen.getCursorScreenPoint = () => p;
  await wait(2500);
  const win = BrowserWindow.getAllWindows()[0];
  const where = () => { const id = screen.getDisplayMatching(win.getBounds()).id; return id === a.id ? 'screen 1' : 'screen 2'; };
  const car = () => win.webContents.executeJavaScript('JSON.stringify([pet.st.x|0,pet.st.z|0])');
  const start = [where(), await car()]; p = mid(b); await wait(1500);
  const after = [where(), await car()]; p = mid(a); await wait(1500);
  const back = [where(), await car()];
  const ok = start[0] === 'screen 1' && back[0] === 'screen 1' && after[0] === (parked ? 'screen 1' : 'screen 2') && (!parked || start[1] === after[1] && after[1] === back[1]);
  console.log(parked ? 'parked   ' : 'following', JSON.stringify({ start, after, back }), ok ? 'PASS' : 'FAIL');
  app.exit(ok ? 0 : 1);
});
require('../main.js');
