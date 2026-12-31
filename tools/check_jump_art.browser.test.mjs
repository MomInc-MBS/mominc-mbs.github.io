import test from 'node:test';
import assert from 'node:assert/strict';
import {openSite,browserOptions} from './site-test.mjs';
import {join} from 'node:path';

const shot = (page,file) => process.env.JUMP_SHOTS ? page.screenshot({path:join(process.env.JUMP_SHOTS,file+'.png')}) : null;
const start = async(t,variant='denied') => {
  const {browser,url}=await openSite(t);
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  t.after(()=>ctx.close());
  await ctx.route('**/*',r=>r.request().url().startsWith(url) ? r.continue() : r.abort());
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(90000);
  await p.addInitScript(variant=>{
    if(variant==='blocked'){
      Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('denied','SecurityError')}});
    } else if(!localStorage.getItem('mbs-app-jump-look-v1')){
      localStorage.setItem('mbs-app-jump-look-v1',JSON.stringify({v:1,shapeId:'myr5',paletteId:4,eyes:3,trackId:'main-theme-one'}));
    }
    Object.defineProperty(window,'DeviceOrientationEvent',{value:{requestPermission:async()=>variant==='denied'?'denied':'granted'}});
    const metrics=window.jmQA={draws:0,bitmaps:[],decodes:0,tiles:0,urls:0,revokes:0,motions:new Set()};
    const add=window.addEventListener,remove=window.removeEventListener;
    window.addEventListener=function(type,fn,...args){if(type==='deviceorientation')metrics.motions.add(fn);return add.call(this,type,fn,...args)};
    window.removeEventListener=function(type,fn,...args){if(type==='deviceorientation')metrics.motions.delete(fn);return remove.call(this,type,fn,...args)};
    const objectURL=URL.createObjectURL,revoke=URL.revokeObjectURL,images=new Set();
    URL.createObjectURL=function(blob){const src=objectURL.call(this,blob);if(blob.type==='image/svg+xml'){metrics.urls++;images.add(src)} return src};
    URL.revokeObjectURL=function(src){if(images.delete(src))metrics.revokes++;return revoke.call(this,src)};
    const decode=HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode=function(){if(images.has(this.src))metrics.decodes++;return decode.call(this)};
    const toURL=HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL=function(...args){if(this.width===96&&this.height===96)metrics.tiles++;return toURL.apply(this,args)};
    const draw=CanvasRenderingContext2D.prototype.drawImage,seen=new WeakSet();
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      if(source instanceof HTMLCanvasElement&&source.width===600&&source.height===720&&args.at(-1)===240) {
        if(!seen.has(source)){seen.add(source);metrics.bitmaps.push(source.toDataURL())}
        metrics.draws++;
      }
      return draw.call(this,source,...args);
    };
  },variant);
  await p.goto(url+'/apps/jump/');
  await p.waitForSelector('.jm-custom',{timeout:120000});
  return {p,ctx,errors};
};

const proof=()=> {
  const svg=document.querySelector('.jm-proof svg').cloneNode(true);
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
  svg.setAttribute('width','600'); svg.setAttribute('height','720');
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      const c=document.createElement('canvas'); c.width=600;c.height=720;
      c.getContext('2d').drawImage(img,0,0);resolve(c.toDataURL());
    };
    img.onerror=()=>reject(Error('preview failed'));
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.outerHTML);
  });
};
const summary=p=>p.evaluate(()=>{const q=window.jmQA;return {frames:q.draws,bitmaps:q.bitmaps.length,tiles:q.tiles,urls:q.urls,revokes:q.revokes,decodes:q.decodes,motions:q.motions.size}});
const select=(p,id,value)=>p.selectOption('#jm-'+id,String(value));
const editor=(p,text)=>p.locator('.jm-actions').getByRole('button',{name:text}).click();
const enter=async p=>{
  const last=await summary(p);
  await p.evaluate(()=>{const b=document.querySelector('.jm-tile.is-go');b.click();b.click()});
  await p.waitForFunction(last=>window.jmQA.bitmaps.length>last.bitmaps&&window.jmQA.draws>=last.frames+3,last);
  assert.equal(await p.locator('canvas.jm-game').count(),1);
};
const exit=async p=>{
  await p.click('[aria-label="Exit to the pyramid"]');
  await p.waitForSelector('.jm-custom');
  assert.equal((await summary(p)).motions,0);
  assert.equal(await p.locator('.jm-steer').count(),0);
};

test('saved editor proof equals the first live bitmap after a rapid start, restart and offline launch',{...browserOptions,timeout:300000},async t=>{
  const {p,ctx,errors}=await start(t);
  await p.locator('.jl-doctor').evaluate(img=>img.decode());
  await p.locator('.jm-tile.is-go').tap({trial:true});
  await shot(p,'jump-menu');
  assert.equal(await p.locator('.jm-tile').count(),6);
  await p.tap('.jm-custom');
  assert.equal(await p.inputValue('#jm-eyes'),'3');
  assert.equal(await p.inputValue('#jm-bodyColor'),'4');
  await p.getByRole('button',{name:'Lock Eyes'}).tap();
  await editor(p,'Shuffle');
  assert.equal(await p.inputValue('#jm-eyes'),'3');
  await editor(p,'Reset');
  await select(p,'eyes',4);
  await select(p,'horns','curved');await select(p,'pupil','slit');
  await select(p,'ears','pointed');await select(p,'expression','fangs');
  await select(p,'bodyColor',6);await select(p,'trimColor',8);
  await select(p,'bodyPattern',47);await select(p,'trimPattern','site:checker');
  await p.evaluate(()=>document.querySelector('.jm-fields').scrollTop=0);
  await shot(p,'jump-custom');
  const expected=await p.evaluate(proof);
  assert.ok(expected.length>8000);
  const base=await p.evaluate(()=>{
    const d=document.querySelector('#jm-bodyPattern');
    d.value=''; d.dispatchEvent(new Event('input'));
    const e=document.querySelector('#jm-trimPattern');
    e.value=''; e.dispatchEvent(new Event('input'));
    return true;
  });
  assert.ok(base);
  assert.ok((await p.evaluate(proof))!==expected,'patterns change visible pixels');
  await select(p,'bodyPattern',47);await select(p,'trimPattern','site:checker');
  await p.evaluate(()=>{
    document.querySelector('.jm-actions button:last-child').click();
    const button=document.querySelector('.jm-tile.is-go');
    button.click();button.click();
  });
  await p.waitForFunction(()=>window.jmQA.draws>3);
  assert.equal(await p.locator('canvas.jm-game').count(),1);
  assert.ok(await p.evaluate(expected=>window.jmQA.bitmaps[0]===expected,expected),'freshly selected pattern reaches the first game draw');
  await p.waitForSelector('.jm-steer');
  for(const b of await p.locator('.jm-steer button').all()){
    const r=await b.boundingBox();assert.ok(r.width>=44&&r.height>=44&&r.x>=0&&r.x+r.width<=390&&r.y+r.height<=844);
  }
  await p.waitForFunction(()=>document.querySelector('.jm-lab').hidden && !document.querySelector('.jm-call'));
  await shot(p,'jump-play');
  const before=await summary(p);
  await p.waitForFunction(n=>window.jmQA.draws>=n+8,before.frames);
  const after=await summary(p);
  assert.equal(after.tiles,before.tiles);assert.equal(after.decodes,before.decodes);
  assert.equal(after.bitmaps,1);assert.equal(after.urls,after.revokes);
  t.diagnostic(JSON.stringify({before,after,bitmap:expected.length}));
  await exit(p);
  await p.tap('.jm-custom');
  await select(p,'eyes',1);await editor(p,'Cancel');
  await p.tap('.jm-custom');
  assert.equal(await p.inputValue('#jm-eyes'),'4');
  assert.ok((await p.evaluate(proof))===expected);
  await editor(p,'Cancel');
  await p.tap('.jm-tile.is-go');
  await p.waitForFunction(()=>window.jmQA.bitmaps.length===2);
  assert.ok(await p.evaluate(v=>window.jmQA.bitmaps[1]===v,expected));
  await p.waitForSelector('.jm-steer');await exit(p);
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await ctx.setOffline(true);await p.reload();
  await p.waitForSelector('.jm-custom');
  await p.tap('.jm-custom');
  assert.equal(await p.inputValue('#jm-bodyPattern'),'47');
  assert.equal(await p.inputValue('#jm-trimPattern'),'site:checker');
  assert.ok((await p.evaluate(proof))===expected);
  await editor(p,'Cancel');await enter(p);
  assert.ok(await p.evaluate(v=>window.jmQA.bitmaps[0]===v,expected));
  assert.deepEqual(errors,[]);
});
test('steering controls fit 320 and landscape and a blocked store still plays',{...browserOptions,timeout:280000},async t=>{
  const {p,errors}=await start(t,'blocked');
  await p.setViewportSize({width:320,height:480});
  await p.tap('.jm-input');
  await select(p,'buttons','true');await select(p,'hand','left');
  await shot(p,'jump-steering');
  await editor(p,'Save');
  assert.match(await p.textContent('.jm-status'),/unavailable/);
  await enter(p);
  await p.waitForSelector('.jm-steer[data-hand=left]');
  const left=p.locator('.jm-steer button').first();
  const r=await left.boundingBox();
  await p.mouse.move(r.x+8,r.y+10);await p.mouse.down();
  assert.equal(await left.getAttribute('aria-pressed'),'true');
  await p.waitForFunction(()=>document.querySelector('.jm-lab').hidden&&!document.querySelector('.jm-call'));
  await p.mouse.up();
  assert.equal(await left.getAttribute('aria-pressed'),'false');
  await exit(p);
  await p.setViewportSize({width:568,height:320});
  await p.tap('.jm-custom');
  const box=await p.locator('.jm-sheet-editor').boundingBox();
  assert.ok(box.y>=0&&box.y+box.height<=320);
  await shot(p,'jump-landscape');await editor(p,'Cancel');
  await enter(p);await p.waitForSelector('.jm-steer');await exit(p);
  assert.deepEqual(errors,[]);
});

test('valid motion including neutral suppresses the pad and releases its listener on exit',{...browserOptions,timeout:250000},async t=>{
  const {p,errors}=await start(t,'granted');
  await p.tap('.jm-input');
  await select(p,'invert',true);
  await editor(p,'Save');
  await p.reload();await p.waitForSelector('.jm-input');
  await p.tap('.jm-input');
  assert.equal(await p.inputValue('#jm-invert'),'true');
  await editor(p,'Cancel');
  await p.evaluate(()=>{
    window.jmKeys=0;
    window.addEventListener('keydown',()=>window.jmKeys++);
    window.tiltInterval=setInterval(()=>{
      if(jmQA.motions.size)window.dispatchEvent(Object.assign(new Event('deviceorientation'),{gamma:0,beta:0}));
    },70);
  });
  await enter(p);
  await p.waitForFunction(()=>window.jmQA.motions.size===1);
  await p.evaluate(()=>new Promise(resolve=>setTimeout(resolve,1150)));
  assert.equal(await p.locator('.jm-steer').count(),0);
  await p.evaluate(()=>{
    clearInterval(tiltInterval);
    window.dispatchEvent(Object.assign(new Event('deviceorientation'),{gamma:18,beta:0}));
  });
  assert.equal(await p.evaluate(()=>window.jmKeys),0);
  await exit(p);
  await enter(p); // silent motion must reveal real buttons
  await p.waitForSelector('.jm-steer');
  assert.equal((await summary(p)).motions,1);
  await exit(p);
  assert.deepEqual(errors,[]);
});
