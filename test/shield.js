// Keeps your real mouse out of a test: pretend input reports screen position 0,0 and real input does not.
// Errors go to the console instead of a popup.
const { app } = require('electron');
process.on('uncaughtException', e => { console.log('ERROR', e.stack); process.exit(9); });
app.on('web-contents-created', (e, w) => w.on('dom-ready', () => w.executeJavaScript(
  "for(const t of ['pointerdown','pointerup','lostpointercapture','pointermove'])addEventListener(t,e=>{if(t==='pointermove'||e.screenX||e.screenY)e.stopImmediatePropagation()},true);0")));
