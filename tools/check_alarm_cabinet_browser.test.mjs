import test from 'node:test';
import assert from 'node:assert/strict';
import {openSite,browserOptions} from './site-test.mjs';
import {join} from 'node:path';

const cases = [[390,844],[320,480],[320,568],[360,640],[568,320],[844,390],[390,844,47,0,34,0],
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
 if (document.querySelector('.al.joined') && overlaps(stage,crt)) faults.push('CRT overlaps model');
 const tabs = [...document.querySelectorAll('.ms-rail .rl')].map(k=>k.getBoundingClientRect());
 const rail = r('.ms-rail');
 if(tabs.some((tab,i)=>tab.width<44 || tab.height<44 || (i && overlaps(tabs[i-1],tab)))) faults.push('rail targets');
 if(tabs[0].left < rail.left - .1 || (rail.width>=308 && tabs.at(-1).right>rail.right+.1)) faults.push('rail bounds');
 const clock = document.querySelector('.al-clock');
 if (clock.clientWidth && (parseFloat(getComputedStyle(clock).fontSize)<16 || clock.scrollWidth>clock.clientWidth)) faults.push('clock visibility');
 if (r('.ms-panel').height<64 || crt.width<266) faults.push('unusable editor');
 return {faults,stage:stage.toJSON(),crt:crt.toJSON(),keys:targets.map(k=>r(k).toJSON())};
};
async function open(browser,url,flat=false) {
 const ctx = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const p = await ctx.newPage(), errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.setDefaultTimeout(12000);
 if (flat) await p.addInitScript(()=>{
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type,...args) {
   return /^webgl/.test(type) ? null : get.call(this,type,...args);
  };
 });
 await p.goto(url+'/apps/alarm/');
 await p.waitForFunction(()=>typeof document.querySelector('#start')?.onclick==='function',null,{timeout:60000});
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
  await p.setViewportSize({width,height});
  await p.evaluate(([top,right,bottom,left])=>{
   const old = document.getElementById('test-safe');
   old?.remove();
   if (!top && !right && !bottom && !left) return;
   const css = document.createElement('style'); css.id='test-safe';
   css.textContent='#stage{--edge-t:'+Math.max(6,top)+'px!important;--edge-l:'+Math.max(8,left)+'px!important;padding-right:'+Math.max(8,right)+'px!important;padding-bottom:'+Math.max(8,bottom)+'px!important}';
   document.head.append(css);
  },[top,right,bottom,left]);
  await p.waitForTimeout(210);
  const measured=await p.evaluate(geometry);
  t.diagnostic(JSON.stringify({width,height,top,right,bottom,left,faults:measured.faults,crt:[measured.crt.width,measured.crt.height]}));
  assert.deepEqual(measured.faults,[],width+'x'+height);
  for(const box of [measured.crt,measured.stage,...measured.keys])
   assert.ok(box.top>=top-.1 && box.left>=left-.1 && box.right<=width-right+.1 && box.bottom<=height-bottom+.1);
  await screenshot(p,width+'-'+height+'-'+top);
 }
 await p.setViewportSize({width:320,height:480});
 await p.waitForSelector('.al.joined');
 await p.tap('[data-k="add"]');
 await p.fill('[data-k="title"]','Cabinet test');
 assert.equal(await p.evaluate(()=>window.MOM_APP_BUSY()),true);
 await p.tap('.al-expand');
 await p.waitForSelector('.al.expanded');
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
 await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowUp');
 assert.equal(await p.locator('.al-board .cell').count(),16);
 for (const id of ['brick','pong','match3','blocks','memory','odd','2048']){
  await p.tap('.al-sw > button');
  await p.tap('.al-swl [data-g="'+id+'"]');
  await p.waitForSelector(id==='2048'?'.al-board':'.al-gbox > *');
  assert.equal(await p.isVisible('.al-back'),true);
  assert.equal(await p.evaluate(()=>window.MOM_APP_BUSY()),true);
 }
 await p.tap('.al-back');await p.tap('#back');
 assert.deepEqual(errors,[]);
 await ctx.close();
});
test('flat fallback and three-second emergency hold for a synthetic occurrence',browserOptions,async t=>{
 const {url,browser}=await openSite(t);
 const {p,ctx,errors}=await open(browser,url,true);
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
 assert.ok(await p.evaluate(()=>window.MOM_APP_BUSY()));
 for (const [width,height] of [[320,480],[568,320]]){
  await p.setViewportSize({width,height});
  await p.waitForTimeout(210);
  const btn=await p.locator('.ms-stop').boundingBox();
  assert.ok(btn.width>=44 && btn.height>=44 && btn.x>=0 && btn.x+btn.width<=width && btn.y+btn.height<=height);
 }
 await p.tap('.chip.stg');
 await p.waitForSelector('.al-stop');
 await screenshot(p,'flat-hold');
 const playing=async()=>p.evaluate(async id=>(await import('/apps/alarm/remind.js')).lookup(JSON.parse(localStorage.getItem('adhd-alarm-state-v2')),id)?.status,occ);
 await p.focus('.al-stop');await p.keyboard.down('Space');await p.waitForTimeout(400);await p.keyboard.up('Space');
 assert.equal(await playing(),'ACTIVE');
 await p.keyboard.down('Enter');await p.waitForTimeout(3200);await p.keyboard.up('Enter');
 assert.equal(await playing(),'CANCELLED');
 assert.deepEqual(errors,[]);
 await ctx.close();
});
