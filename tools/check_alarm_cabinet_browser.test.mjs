import test from 'node:test';
import assert from 'node:assert/strict';
import {openSite,browserOptions} from './site-test.mjs';
import {join} from 'node:path';

const cases = [[390,844],[320,475],[320,490],[320,480],[320,568],[370,568],[375,667],[360,640],[568,320],[568,320,6,47,21,47],[568,320,24,47,34,47],[844,390],[390,844,47,0,34,0],
 [844,390,0,47,21,47],[412,915,24,0,24,0],[430,932,59,0,34,0],[1366,1024]];
const screenshot = (p,name) => process.env.ALARM_UI_SHOTS ? p.screenshot({path:join(process.env.ALARM_UI_SHOTS,'cabinet-'+name+'.png')}) : null;
const geometry = () => {
 const r = s => document.querySelector(s).getBoundingClientRect();
 const stage = r('.al-stage'), crt = r('.al-crt');
 const targets = ['#back', ...[...document.querySelectorAll('.al-k')].map(k=>'[data-key="'+k.dataset.key+'"]')];
 if (!document.querySelector('.al-expand').hidden) targets.push('.al-expand');
 const overlaps = (a,b) => a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
 const visible = a => a.x >= -.1 && a.y >= -.1 && a.bottom <= innerHeight+.1 && a.right <= innerWidth+.1;
 const faults=[];
 for (const [i,sel] of targets.entries()) {
  const a = r(sel);
  if (!visible(a) || a.width<44 || a.height<44 || !document.querySelector(sel).ariaLabel) faults.push('size: '+sel);
  if (targets.slice(i+1).some(k=>overlaps(a,r(k)))) faults.push('overlap: '+sel);
 }
 if (!visible(crt) || !visible(stage)) faults.push('clipped');
 const tiny=!!document.querySelector('.al.tiny');
 if (!document.querySelector('.al.in-glass .al-crt .ms') || !overlaps(stage,crt)) faults.push('detached CRT');
 const {x,y,width:w,height:h} = stage;
 const {fov,position:{x:cx,y:cy,z:cz}}=window.activeCamera;
 const f=h/(2*Math.tan(fov*Math.PI/360));
 if (Math.abs(crt.width-.384*f/(cz-.115))>.1) faults.push('wrong glass lens');
 if (w===390 && h===844 && Math.abs(fov-15)>.001) faults.push('wrong full-width lens');
 // Painted centers measured independently on the inclined keyboard, in GLB local coordinates.
 const caps={up:[-.044,.28,.140154],down:[-.044,.235,.186850],prev:[.126,.275,.132104],next:[.126,.225,.186982]};
 const taps={};
 for (const [key,[px,py,pz]] of Object.entries(caps)) {
  const scale=f/(cz-pz-.00024414);
  const ink=[x+w/2+(px+.00028993-cx)*scale,y+h/2-(py-cy)*scale];
  const box = r('[data-key="'+key+'"]');
  if (document.elementFromPoint(...ink)?.dataset.key!==key || overlaps(box,crt)) faults.push('missed ink: '+key);
  if (ink[1]-box.top<6 || box.bottom-ink[1]<6) faults.push('ink too close to row edge: '+key);
  taps[key]=ink.map(Math.round);
 }
 const add = r('[data-k="add"]'), free=r('[data-k="free"]');
 if ([add,free].some(el=>el.width<44 || el.height<44 || el.bottom>crt.bottom+1 || el.right>crt.right+1)) faults.push('glass control fit');
 const tabs = [...document.querySelectorAll('.ms-rail .rl')].map(k=>k.getBoundingClientRect());
 const rail = r('.ms-rail');
 if(!tiny && tabs.some((tab,i)=>tab.width<44 || tab.height<44 || (i && overlaps(tabs[i-1],tab)))) faults.push('rail targets');
 if(!tiny && (tabs[0].left < rail.left - .1 || (rail.width>=308 && tabs.at(-1).right>rail.right+.1))) faults.push('rail bounds');
 const clock = document.querySelector('.al-clock');
 if (clock.clientWidth && (parseFloat(getComputedStyle(clock).fontSize)<16 || clock.scrollWidth>clock.clientWidth)) faults.push('clock visibility');
 if (r('.ms-panel').height<44) faults.push('unusable live panel');
 return {faults,taps,fov,stage:stage.toJSON(),crt:crt.toJSON(),keys:targets.map(k=>r(k).toJSON())};
};
// Test-only measurement. Keep the product scripts, model, camera and pack untouched.
async function watchCamera(p,alpha) {
 await p.evaluate(async alpha=>{
  const THREE=await import('/apps/alarm/vendor/three.module.min.js');
  const update=THREE.PerspectiveCamera.prototype.updateProjectionMatrix;
  THREE.PerspectiveCamera.prototype.updateProjectionMatrix=function(...args){
   window.activeCamera=this;
   return update.apply(this,args);
  };
  if(!alpha)return;
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(kind,options,...rest){
   if(this.closest('.al-stage') && /^webgl/.test(kind))options={...options,preserveDrawingBuffer:true};
   return get.call(this,kind,options,...rest);
  };
  const add=THREE.Scene.prototype.add;
  window.hiddenCables=0;
  THREE.Scene.prototype.add=function(...items) {
   if(items.length===1 && items[0]?.geometry?.type==='TubeGeometry') {
    window.hiddenCables++;
    return this;
   }
   return add.apply(this,items);
  };
 },alpha);
}
async function viewport(p,[width,height,top=0,right=0,bottom=0,left=0]){
  await p.setViewportSize({width,height});
  await p.evaluate(([top,right,bottom,left])=>{
   const old = document.getElementById('test-safe');
   old?.remove();
   if (!top && !right && !bottom && !left) return;
   const css = document.createElement('style'); css.id='test-safe';
   css.textContent='#stage{--edge-t:'+top+'px!important;--edge-l:'+Math.max(0,left)+'px!important;padding-right:'+Math.max(0,right)+'px!important;padding-bottom:'+bottom+'px!important}';
   document.head.append(css);
  },[top,right,bottom,left]);
  await p.waitForFunction(([w,h])=>{
   const stage=document.querySelector('.al-stage');
   return stage && stage.offsetWidth===Math.min(980,w) && stage.offsetHeight===h && window.activeCamera &&
     Math.abs(window.activeCamera.aspect-stage.clientWidth/stage.clientHeight)<.0001;
  },[width-left-right,height-top-bottom]);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
async function open(browser,url,flat=false,dpr=1,alpha=false) {
 const ctx = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:dpr});
 const p = await ctx.newPage(), errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.setDefaultTimeout(40000);
 if (flat) await p.addInitScript(()=>{
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type,...args) {
   return /^webgl/.test(type) ? null : get.call(this,type,...args);
  };
 });
 await p.goto(url+'/apps/alarm/');
 await p.waitForFunction(()=>typeof document.querySelector('#start')?.onclick==='function',null,{timeout:120000});
 if(!flat) await watchCamera(p,alpha);
 await p.tap('#start');
 await p.waitForFunction(()=>typeof window.MOM_APP_BUSY==='function',null,{timeout:30000});
 await p.waitForSelector(flat?'.al.flat':'.al:not(.flat)');
 return {ctx,p,errors};
}
test('live Alarm shell keeps one usable CRT through rotation, keyboard, editing, save and seven games',browserOptions,async t=>{
 const {url,browser}=await openSite(t);
 const {p,ctx,errors}=await open(browser,url);
 await p.evaluate(()=>{window.originalGlass=document.querySelector('.al-crt')});
 for (const [width,height,top=0,right=0,bottom=0,left=0] of cases) {
  await viewport(p,[width,height,top,right,bottom,left]);
  const measured=await p.evaluate(geometry);
  t.diagnostic(JSON.stringify({width,height,top,right,bottom,left,fov:measured.fov,faults:measured.faults,crt:[measured.crt.width,measured.crt.height]}));
  await screenshot(p,width+'-'+height+'-'+top+(right?'-inset':''));
  assert.deepEqual(measured.faults,[],width+'x'+height);
  for(const box of [measured.crt,measured.stage,...measured.keys])
   assert.ok(box.top>=top-.1 && box.left>=left-.1 && box.right<=width-right+.1 && box.bottom<=height-bottom+.1);
  // Tap the physical key ink, not selectors or programmatic click().
  const {next,prev,up,down}=measured.taps;
  const tab=()=>p.getAttribute('.ms-rail [aria-selected=true]','data-k');
  const scroll=()=>p.evaluate(()=>document.querySelector('.ms-panel').scrollTop);
  await p.touchscreen.tap(...next);
  await p.waitForFunction(()=>document.querySelector('.ms-rail [aria-selected=true]').dataset.k==='tab:devices');
  await p.waitForTimeout(120);
  const start=await scroll();
  await p.touchscreen.tap(...down);
  await p.waitForTimeout(90);
  const moved=await scroll();
  if (width===390&&!top) {
   await p.mouse.move(...down);
   await p.mouse.down();await p.waitForTimeout(470);
   assert.ok(await p.locator('[data-key=down].pressed').count());
   await screenshot(p,'pressed');
   await p.mouse.up();
  }
  const high=await scroll();
  await p.touchscreen.tap(...up);
  await p.waitForTimeout(100);
  const low=await scroll();
  const span=await p.evaluate(()=>{const el=document.querySelector('.ms-panel');return el.scrollHeight-el.clientHeight});
  if(span>0) assert.ok(moved>start && low<high,'up/down '+[start,moved,high,low,span]);
  await p.touchscreen.tap(...prev);
  assert.equal(await tab(),'tab:clock');
  t.diagnostic(JSON.stringify({width,height,taps:measured.taps,scroll:[start,moved,high,low],max:span}));
  await p.tap('.al-expand');
  await p.waitForSelector('.al.expanded');
  const expanded=await p.locator('.al-crt').boundingBox();
  assert.ok(expanded.width>=266 && expanded.height>=Math.min(220,height-Math.max(6,top)-Math.max(8,bottom)-54));
  assert.ok(await p.evaluate(()=>document.querySelector('.ms-panel').clientHeight>=64 && document.querySelector('.al-crt')===window.originalGlass));
  await p.tap('.al-expand');
  await p.waitForSelector('.al.in-glass');
  await p.waitForTimeout(120);
 }
 await p.setViewportSize({width:320,height:480});
 await p.waitForSelector('.al.in-glass');
 await p.tap('[data-k="add"]');
 await p.waitForSelector('.al.expanded');
 await p.fill('[data-k="title"]','Cabinet test');
 for(const width of [390,409,412,430,431]){
  await p.setViewportSize({width,height:Math.round(width*2.1)});
  await p.waitForTimeout(180);
  assert.ok(await p.isVisible('.al.expanded .ms-edit'),'edit auto-expanded at '+width);
 }
 assert.equal(await p.evaluate(()=>window.MOM_APP_BUSY()),true);
 await p.setViewportSize({width:568,height:320});
 await p.waitForTimeout(250);
 assert.equal(await p.inputValue('[data-k="title"]'),'Cabinet test');
 assert.equal(await p.evaluate(()=>document.querySelector('.al-crt')===window.originalGlass),true);
 await p.locator('[data-k="tab:sound"]').click();
 await p.locator('.snd-b').first().click();
 await p.locator('[data-k="save"]').click();
 await p.waitForSelector('.rem');
 await p.tap('#back');
 await p.tap('#start');
 await p.waitForSelector('.al:not(.flat) .rem');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('adhd-alarm-state-v2')).reminders[0].title),'Cabinet test');
 await p.tap('[data-k="free"]');
 await p.waitForSelector('.al-board');
 for(const width of [390,412,430]){
  await p.setViewportSize({width,height:Math.round(width*2.1)});
  await p.waitForTimeout(180);
  assert.ok(await p.isVisible('.al.expanded .al-board'),'game auto-expanded at '+width);
 }
 await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowUp');
 assert.equal(await p.locator('.al-board .cell').count(),16);
 for (const id of ['brick','pong','match3','blocks','memory','odd','2048']){
  await p.tap('.al-sw > button');
  await p.tap('.al-swl [data-g="'+id+'"]');
  await p.waitForSelector(id==='2048'?'.al-board':'.al-gbox > *');
  assert.equal(await p.isVisible('.al-back'),true);
  assert.equal(await p.evaluate(()=>window.MOM_APP_BUSY()),true);
 }
 await p.tap('.al-back');
 await p.waitForSelector('.al.in-glass.compact .rem');
 await p.tap('#back');
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await ctx.setOffline(true);
 await p.reload();
 await p.waitForFunction(()=>typeof document.querySelector('#start')?.onclick==='function');
 await p.tap('#start');
 await p.waitForSelector('.al.in-glass.compact .rem');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('adhd-alarm-state-v2')).reminders[0].title),'Cabinet test');
 assert.deepEqual(errors,[]);
 await ctx.close();
});
for (const flat of [true,false]) test((flat?'flat fallback':'WebGL')+' and three-second emergency hold for a synthetic occurrence',browserOptions,async t=>{
 const {url,browser}=await openSite(t);
 const {p,ctx,errors}=await open(browser,url,flat);
 if(!flat) {
  const loss=await p.evaluate(()=>{
   const canvas=document.querySelector('.al-stage canvas');
   window.loss=canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');
   window.loss?.loseContext();
   return !!window.loss;
  });
  assert.ok(loss);
  await p.waitForSelector('.al.flat');
  await p.evaluate(()=>window.loss.restoreContext());
  await p.waitForSelector('.al.in-glass');
 }
 await p.tap('#back');
 const occ=await p.evaluate(async()=>{
  const R=await import('/apps/alarm/remind.js');
  const now=Date.now(), rem=R.blank();
  rem.time=new Date(now).toTimeString().slice(0,5);
  rem.sound.stage=R.SOUNDS.map(s=>s.id);rem.sound.volume=0;rem.vibrate.strength=0;
  rem.confirmed={rev:1,at:now};rem.recur.kind='daily';
  const saved=R.saveReminder(R.emptyState(),rem,now-65000);
  if (!saved.ok) throw Error(JSON.stringify(saved));
  const {state}=R.tick(saved.state,now);
  state.outbox=[];
  R.save(state);
  return R.ranked(state)[0]?.occId;
 });
 assert.ok(occ);
 await p.tap('#start');
 await p.waitForSelector('.ms-stop:not([hidden])');
 if(!flat) {
  await p.waitForSelector('.al.expanded');
  for(const width of [412,430,390]) {
   await p.setViewportSize({width,height:Math.round(width*2.1)});
   await p.waitForTimeout(180);
   assert.ok(await p.isVisible('.al.expanded .ms-stop'),'ringing auto-expanded at '+width);
  }
  await p.tap('.al-expand');
  await p.waitForSelector('.al.in-glass');
  const hit=await p.locator('.ms-stop').evaluate(b=>{
   const r=b.getBoundingClientRect();
   return r.height>=44 && r.width>=44 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  assert.ok(hit,'Stop reachable on the live glass');
  await screenshot(p,'ringing');
 }
 assert.ok(await p.evaluate(()=>window.MOM_APP_BUSY()));
 for (const [width,height] of [[320,480],[568,320]]){
  await p.setViewportSize({width,height});
  await p.waitForTimeout(210);
  const btn=await p.locator('.ms-stop').boundingBox();
  assert.ok(btn.width>=44 && btn.height>=44 && btn.x>=0 && btn.x+btn.width<=width && btn.y+btn.height<=height);
 }
 await p.tap('.chip.stg');
 await p.waitForSelector('.al-stop');
 await screenshot(p,flat?'flat-hold':'webgl-hold');
 const playing=async()=>p.evaluate(async id=>(await import('/apps/alarm/remind.js')).lookup(JSON.parse(localStorage.getItem('adhd-alarm-state-v2')),id)?.status,occ);
 await p.focus('.al-stop');await p.keyboard.down('Space');await p.waitForTimeout(400);await p.keyboard.up('Space');
 assert.equal(await playing(),'ACTIVE');
 await p.keyboard.down('Enter');await p.waitForTimeout(3200);await p.keyboard.up('Enter');
 assert.equal(await playing(),'CANCELLED');
 assert.deepEqual(errors,[]);
 await ctx.close();
});

// Measure the real antialiased alpha, including partial coverage, before DOM overlays.
function scan() {
 const canvas=document.querySelector('.al-stage canvas');
 const rect=canvas.getBoundingClientRect();
 const gl=canvas.getContext('webgl2');
 const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
 const pixels=new Uint8Array(w*h*4);
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 const dx=rect.width/w,dy=rect.height/h;
 let left=w,right=w,top=h,bottom=h,minButton=Infinity;
 const buttons=['#back','.al-expand'].map(s=>document.querySelector(s).getBoundingClientRect());
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(!pixels[(y*w+x)*4+3])continue;
  left=Math.min(left,x);right=Math.min(right,w-1-x);
  bottom=Math.min(bottom,y);top=Math.min(top,h-1-y);
  if((h-y)*dy>128)continue;
  const l=rect.left+x*dx,t=rect.top+(h-1-y)*dy;
  for(const b of buttons)minButton=Math.min(minButton,Math.max(l-b.right,b.left-l-dx,t-b.bottom,b.top-t-dy));
 }
 const clear=[left*dx,right*dx,top*dy,bottom*dy];
 return {dpr:devicePixelRatio,stage:[rect.width,rect.height],viewport:Array.from(gl.getParameter(gl.VIEWPORT)),buffer:[w,h],fov:window.activeCamera.fov,
  cleared:window.hiddenCables,gap:clear,button:minButton,cabinet:[(w-left-right)*dx,(h-top-bottom)*dy]};
}
test('cable-free raster preserves at least two CSS px and one px at the toolbar at five DPRs',
 {...browserOptions,timeout:600000},async t=>{
 const {url,browser}=await openSite(t);
 for(const dpr of [1,1.1,1.25,1.5,2.75]) {
  const {p,ctx,errors}=await open(browser,url,false,dpr,true);
  try {
   for(const dims of cases) {
    await viewport(p,dims);
    const r=await p.evaluate(scan);
    t.diagnostic(JSON.stringify({dims,...r}));
    assert.equal(r.cleared,13);
    assert.deepEqual(r.viewport,[0,0,...r.buffer]);
    assert.ok(r.cabinet[0]>100 && r.cabinet[1]>200);
    assert.ok(Math.min(...r.gap)>=2-1e-6,'edge '+JSON.stringify(r));
    assert.ok(r.button>=1-1e-6,'toolbar '+JSON.stringify(r));
    const geometryAtDpr=await p.evaluate(geometry);
    assert.deepEqual(geometryAtDpr.faults,[],JSON.stringify(dims));
   }
   assert.deepEqual(errors,[]);
  } finally {await ctx.close()}
 }
});
