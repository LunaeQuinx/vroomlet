// Renders the README pictures: npm run media (then tools/media.py assembles them)
const { app, BrowserWindow } = require('electron'), path = require('path'), fs = require('fs');
const out = path.join(__dirname, '..', 'test', 'out', 'media'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 800, height: 400, useContentSize: true, show: false, frame: false, webPreferences: { offscreen: true, backgroundThrottling: false } });
  w.webContents.on('console-message', e => console.log('page:', e.message));
  await w.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
  const js = c => w.webContents.executeJavaScript(c);
  const snap = async name => { await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(0))))'); await new Promise(r => setTimeout(r, 45)); fs.writeFileSync(path.join(out, name + '.png'), (await w.webContents.capturePage()).toPNG()); };
  await js(`document.body.style.background='#bfe3ee';
    const p=document.createElement('div');p.id='ptr';p.style.cssText='position:absolute;left:0;top:0;z-index:9;width:24px;height:30px;background:#fff;filter:drop-shadow(0 0 1px #3b2a35) drop-shadow(0 0 1px #3b2a35);clip-path:polygon(0 0,0 78%,20% 62%,36% 98%,52% 90%,37% 56%,66% 56%)';document.body.append(p);
    window.go=(x,y,n)=>{p.style.transform='translate('+x+'px,'+y+'px)';pet.setCursor({x,y});for(let i=0;i<n;i++)pet.step(1/60);pet.draw()};
    pet.settings({color:'red',size:1.5});go(230,190,240)`);
  // ---- story for the GIF, 20 frames a second
  let f = 0, x = 230, y = 190;
  const frame = async () => { await js(`go(${x},${y},3);0`); await snap('f' + String(f++).padStart(4, '0')); };
  const move = async (tx, ty, n) => { const sx = x, sy = y; for (let i = 1; i <= n; i++) { const k = i / n, e = k * k * (3 - 2 * k); x = sx + (tx - sx) * e; y = sy + (ty - sy) * e; await frame(); } };
  const hold = async n => { for (let i = 0; i < n; i++) await frame(); };
  await hold(8); await move(640, 130, 16); await hold(16); await move(520, 250, 10); await hold(8);
  await js('pet.happy();0'); await hold(22);
  await js('pet.dropCan(210,300);0'); await hold(48);
  await js('pet.remind();0'); await hold(44);
  await js('pet.st.remind=.2;pet.dizzy();0'); await hold(50);
  await js('pet.st.still=9;0'); await hold(30); await js('pet.st.still=20;0'); await hold(34);
  // ---- still tiles
  await js(`document.getElementById('ptr').style.display='none';pet.settings({color:'red',size:1.8});0`);
  const tile = async (name, code) => { await js(`pet.st.x=400/1.8;pet.st.z=270/Math.sin(.62)/1.8;pet.st.v=0;pet.st.h=.35;pet.st.near=true;pet.st.sleep=0;pet.st.still=0;pet.st.remind=0;${code};0`); await snap('t-' + name); };
  await tile('happy', 'go(430,300,30);pet.happy();go(430,300,30)');
  await tile('dizzy', 'go(430,300,60);pet.dizzy();go(430,300,113)');
  await tile('fuel', 'pet.settings({color:"red",size:1.8});go(430,300,120);pet.dropCan(495,285);let n=0;while(!(pet.cans[0].eaten>.12)&&n++<600)go(430,300,1)');
  await js('go(430,300,400);0');
  await tile('battery', 'pet.battery(.1,false);go(430,300,150)');
  await tile('break', 'pet.battery(1,true);pet.st.charge=0;go(430,300,330);pet.st.x=400/1.8;pet.st.z=310/Math.sin(.62)/1.8;pet.remind();go(430,330,100)');
  await tile('sleep', 'go(430,300,60);pet.st.still=20;go(430,300,190)');
  await tile('pickup', `pet.settings({color:'red',size:1.8,mode:'park'});go(400,235,200);pet.grab();for(let i=0;i<22;i++)go(400-i*3.4,235-i*.6,1)`);
  await js(`pet.release();pet.settings({color:'red',size:1.8});go(430,300,90);0`);
  for (const c of ['red', 'blue', 'mint', 'pink', 'yellow']) await tile('c-' + c, `pet.settings({color:'${c}',size:1.8});pet.st.still=0;go(430,300,130)`);
  // ---- exploring along a pretend taskbar
  await js(`(()=>{const b=document.createElement('div');b.style.cssText='position:absolute;left:0;right:0;bottom:0;height:46px;background:#eef6fa;border-top:1px solid #a9c9d6;display:flex;gap:12px;align-items:center;justify-content:center';
    for(const c of ['#4fb3ff','#ff8fc0','#ffc933','#4fd6a8','#ff9a3c']){const i=document.createElement('i');i.style.cssText='width:26px;height:26px;border-radius:7px;background:'+c;b.append(i)}document.body.append(b);
    pet.world({screens:[{x:0,y:0,width:800,height:354}],me:0,seed:5,start:{x:110,y:180}});pet.settings({color:'red',size:1.3,mode:'explore'});pet.st.h=0;pet.st.sleep=0;
    const y=354-17*1.3;pet.st.ex={path:[{x:150,y},{x:690,y}],wait:0,nap:false,road:true,hopT:.7,look:{x:0,z:40}}})()`);
  let e = 0; const roam = async n => { for (let i = 0; i < n; i++) { await js('for(let i=0;i<3;i++)pet.step(1/60);pet.draw();0'); await snap('e' + String(e++).padStart(4, '0')); } };
  await roam(75); await js("pet.st.ex={path:[],wait:1.6,nap:false,road:false,hopT:2,look:{x:-300,z:-60}};0"); await roam(30);
  await js("pet.st.ex={path:[{x:330,y:200}],wait:0,nap:false,road:false,hopT:2,look:{x:160,z:60}};0"); await roam(52);
  await js("pet.st.ex={path:[],wait:20,nap:true,road:false,hopT:2,look:{x:0,z:40}};0"); await roam(46);
  app.quit();
});
