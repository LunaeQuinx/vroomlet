// Runs an hour of exploring at high speed on two pretend screens and checks he behaves.
const { app, BrowserWindow } = require('electron'), path = require('path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 1000, height: 640, show: false, webPreferences: { offscreen: true } });
  w.webContents.on('console-message', e => console.log('page:', e.message));
  await w.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
  const r = JSON.parse(await w.webContents.executeJavaScript(`(()=>{
    const A={x:0,y:0,width:1536,height:816},B={x:1536,y:-637,width:1920,height:1032},st=pet.st;
    pet.settings({mode:'explore',size:1});pet.world({screens:[A,B],me:0,seed:7,start:{x:700,y:400}});
    let road=0,asleep=0,onB=0,off=0,worst=0,drive=0,jump=0,trips=0,prev=pet.where(),n=3600*60,last=null,stuck=0,maxStuck=0,crossings=0,was=false;
    for(let i=0;i<n;i++){pet.step(1/60);const p=pet.where();
      const out=Math.min(...[A,B].map(d=>Math.hypot(p.x-Math.min(d.x+d.width,Math.max(d.x,p.x)),p.y-Math.min(d.y+d.height,Math.max(d.y,p.y)))));
      if(out>0)off++;worst=Math.max(worst,out);jump=Math.max(jump,Math.hypot(p.x-prev.x,p.y-prev.y));prev=p;
      const b=p.x>1536;if(b!==was)crossings++;was=b;if(b)onB++;if(st.ex&&st.ex.road&&st.v>100)road++;if(st.sleep>.9)asleep++;if(st.v>50)drive++;
      const t=st.ex&&st.ex.path[0];if(t!==last){if(t)trips++;last=t;stuck=0}else if(t)maxStuck=Math.max(maxStuck,stuck++)}
    const pc=v=>+(v/n*100).toFixed(1);
    const res={trips,crossings,drivingPc:pc(drive),taskbarPc:pc(road),asleepPc:pc(asleep),screen2Pc:pc(onB),offScreenPc:pc(off),worstPxOff:Math.round(worst),maxStepPx:+jump.toFixed(1),longestTripS:Math.round(maxStuck/60)};
    // shake the mouse far away: he should come over, then wander off again
    pet.world({screens:[A],me:0,seed:3,start:{x:200,y:700}});for(let i=0;i<30;i++)pet.step(1/60);
    for(let i=0;i<40;i++){pet.setCursor({x:1200+(i%4<2?50:-50),y:200});pet.step(1/60)}
    pet.setCursor({x:1200,y:200});for(let i=0;i<240;i++)pet.step(1/60);const c=pet.where();res.cameWhenCalled=Math.hypot(c.x-1200,c.y-200)<110;
    for(let i=0;i<60*40;i++)pet.step(1/60);const e=pet.where();res.leftAgain=Math.hypot(e.x-1200,e.y-200)>110;
    pet.dropCan(300,300);let k=0;while(pet.cans.length&&k++<1200)pet.step(1/60);res.ateCan=!pet.cans.length;
    pet.remind();for(let i=0;i<300;i++)pet.step(1/60);const q=pet.where();res.cameToRemind=Math.hypot(q.x-1200,q.y-200)<110;
    // cans land on a random screen, fully on it, placed from the first moment, and he always gets them
    for(const mode of ['follow','explore','park']){pet.settings({mode,size:1});let good=0,first=0;
      for(let k=0;k<40;k++){pet.world({screens:[A,B],me:0,seed:k,start:{x:2600,y:-100}});pet.setCursor({x:1400,y:830});
        pet.dropCan();const c=pet.cans[0],placed=/translate/.test(c.el.style.transform)&&/width/.test(c.img.style.cssText),y=c.z*Math.sin(.62),there=[A,B].some(d=>c.x>d.x+50&&c.x<d.x+d.width-50&&y>d.y+80&&y<d.y+d.height-30);if(c.x<1536)first++;
        let j=0;while(pet.cans.length&&j++<1800)pet.step(1/60);if(placed&&there&&!pet.cans.length)good++;
        while(pet.cans.length)pet.cans.pop().el.remove()}
      res['cans_'+mode]=good+'/40';res['onScreen1_'+mode]=first}
    // chase him with the pointer while he drives: he should stop and be touchable; a resting pointer must not stop him
    pet.settings({mode:'explore',size:1});let caught=0,ignored=0;
    for(let k=0;k<30;k++){pet.world({screens:[A],me:0,seed:k,start:{x:200,y:500}});st.ex={path:[{x:1300,y:500}],wait:0,nap:false,road:false,hopT:9,look:{x:0,z:40}};st.shrug=0;
      pet.setCursor({x:900,y:100});for(let i=0;i<90;i++)pet.step(1/60);
      for(let i=0;i<90;i++){const p=pet.where(),gx=p.x-pet.cur.x,gy=p.y-25-pet.cur.y,g=Math.hypot(gx,gy),v=Math.min(g,15);if(g>1)pet.setCursor({x:pet.cur.x+gx/g*v,y:pet.cur.y+gy/g*v});pet.step(1/60)}
      if(pet.touching(pet.cur)&&st.v<60&&st.notice)caught++;
      pet.world({screens:[A],me:0,seed:k,start:{x:200,y:500}});st.notice=0;st.ex={path:[{x:1300,y:500}],wait:0,nap:false,road:false,hopT:9,look:{x:0,z:40}};pet.setCursor({x:700,y:475});pet.cur.idle=9;
      let stopped=false;for(let i=0;i<240;i++){pet.step(1/60);if(st.notice)stopped=true}if(!stopped&&pet.where().x>800)ignored++}
    res.caught=caught;res.ignoredRestingPointer=ignored;
    return JSON.stringify(res)})()`));
  console.log(JSON.stringify(r));
  const ok = r.trips > 100 && r.crossings > 4 && r.taskbarPc > 8 && r.asleepPc > 1 && r.worstPxOff < 25 && r.maxStepPx < 25 && r.longestTripS < 40 && r.cameWhenCalled && r.leftAgain && r.ateCan && r.cameToRemind && r.caught === 30 && r.ignoredRestingPointer === 30 && ['follow', 'explore', 'park'].every(m => r['cans_' + m] === '40/40' && r['onScreen1_' + m] > 8 && r['onScreen1_' + m] < 32);
  console.log(ok ? 'PASS explore' : 'FAIL explore'); app.exit(ok ? 0 : 1);
});
