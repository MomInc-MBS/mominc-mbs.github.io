import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {openSite,browserOptions} from './site-test.mjs';
const key='nitro-fuel-look-v1';
const draftKey='mbs-fuel-studio-v1';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/arcade-cosmetics-v1.json',import.meta.url))).storage[key];
const shots=async(p,name)=>{if(process.env.FUEL_SHOTS)await p.screenshot({path:join(process.env.FUEL_SHOTS,'fuel-'+name+'.png')})};
const dialog='.tub-designer';
const field=id=>'[data-field="'+id+'"]';
const checkDialog=async p=>{
  const bounds=await p.evaluate(()=>{
    const d=document.querySelector('.tub-designer');
    return [d,d.querySelector('[data-save]'),d.querySelector('[data-classic]'),d.querySelector('[data-cancel]')].map(node=>{
      const r=node.getBoundingClientRect();
      return r.width>=44&&r.height>=44&&r.x>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;
    });
  });
  assert.deepEqual(bounds,[true,true,true,true]);
};

async function open(t) {
  const gate={};
  const {browser,url}=await openSite(t,{intercept:(path,req,res)=>{
    if(!gate.wait||path!=='/arcade/tub-flight/index.html'||!req.url.includes('?mbs-rev='))return false;
    gate.wait(()=>{res.writeHead(404);res.end()});
    return true;
  }});
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  t.after(()=>ctx.close());
  await ctx.route('**/*',r=>{
    const requestURL=r.request().url();
    if(requestURL.startsWith(url))return r.continue();
    // The finite site pack also requests TV fonts. Keep this local test
    // offline by serving system fallback CSS for these stylesheets.
    if(new URL(requestURL).origin==='https://fonts.googleapis.com')
      return r.fulfill({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:'/* system fonts */'});
    return r.abort();
  });
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',err=>errors.push(String(err)));
  p.setDefaultTimeout(120000);
  await p.addInitScript(()=>{
    window.__fuelDebug=true;
    window.tubQA={reads:0,decodes:0,saved:0,clock:0};
    const stats=window.tubQA;
    const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
    Storage.prototype.getItem=function(k){if(k==='nitro-fuel-look-v1'||k==='mbs-fuel-studio-v1')stats.reads++;return get.call(this,k)};
    Storage.prototype.setItem=function(k,v){
      if(k==='nitro-fuel-look-v1'&&stats.deny)throw new DOMException('full','QuotaExceededError');
      if(k==='mbs-fuel-flight-v1')stats.saved++;
      return set.call(this,k,v);
    };
    const decode=HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode=function(){stats.decodes++;return decode.call(this)};
    // Hold only the flight's RAF callback for a repeatable pilot. Canvas
    // input, scoring, redraw, collisions and the modal all stay real.
    const raf=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
    window.requestAnimationFrame=fn=>{
      if(fn.name!=='tick'||!window.__fuel||__fuel.game.phase!=='running')return raf(fn);
      if(!stats.clock)stats.clock=performance.now();
      stats.tick=fn;return -701;
    };
    window.cancelAnimationFrame=id=>{if(id===-701)stats.tick=null;else cancel(id)};
    stats.fly=(target=0)=>{
      const g=__fuel.game,c=document.querySelector('.tub-screen canvas');
      const before=[stats.reads,stats.decodes],trace=[];
      for(let i=0;i<7000&&g.phase==='running';i++){
        const next=g.pipes.find(p=>p.x+44>69);
        if(target>0&&g.y>(next?.gap??210)+10&&g.velocity>0)c.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true}));
        const tick=stats.tick;stats.tick=null;
        if(!tick)throw Error('lost flight frame');
        stats.clock+=1000/60;tick(stats.clock);
        if(trace.at(-1)!==g.powder)trace.push(g.powder);
        if(target>0&&g.powder>=target)break;
      }
      return {score:g.score,powder:g.powder,phase:g.phase,trace,receipt:stats.saved,
        reads:stats.reads-before[0],decodes:stats.decodes-before[1]};
    };
  });
  return {ctx,p,url,errors,gate};
}

// Compare the transformed interior of the actual game canvas to both
// editor samples. The enlarged print is supersampled at four times scale.
async function compare(p,t) {
  const result=await p.evaluate(()=>{
    const stats=tubQA,g=__fuel.game;
    const pixels=sel=>{
      const c=document.querySelector(sel);
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return (x,y)=>Array.from(data.slice((y*c.width+x)*4,(y*c.width+x)*4+3));
    };
    const raw=pixels('.tub-screen canvas'),small=pixels('.tub-small'),large=pixels('.tub-large');
    const r=Math.max(-.2,Math.min(.3,g.velocity/1300)),s=Math.sin(r),c=Math.cos(r);
    let tiny=0,big=0,count=0,identical=0;
    const colors=[];
    for(let y=-22;y<=22;y++)for(let x=-21;x<22;x++){
      const dx=x+.5,dy=y+Math.floor(g.y)-g.y+.5;
      const u=dx*c+dy*s,v=-dx*s+dy*c;
      if(Math.abs(u)>=15.5||v<=-17.5||v>=19.5)continue;
      const a=raw(82+x,Math.floor(g.y)+y),b=small(32+x,32+y),d=large(4*(32+x)+2,4*(32+y)+2);
      count++;if(a.every((q,i)=>q===b[i]))identical++;
      for(let i=0;i<3;i++){tiny+=Math.abs(a[i]-b[i]);big+=Math.abs(a[i]-d[i]);}
      colors.push(a.join(','));
    }
    return {count,identical,error:tiny/count/3,largeError:big/count/3,powder:g.powder,tilt:r,colors:new Set(colors).size,
      lid:small(17,14),saved:stats.saved};
  });
  t.diagnostic(JSON.stringify(result));
  // The upright interior contains precisely 30 × 36 sample centers.
  assert.ok(result.count>=1080&&result.identical/result.count>.98&&result.error<1,JSON.stringify(result));
  assert.ok(result.largeError<30&&result.colors>12,JSON.stringify(result));
}

test('design, real flight, two previews, restart and offline replay preserve the same tub',{...browserOptions,timeout:600000},async t=>{
  const {p,ctx,url,errors}=await open(t);
  await p.goto(url+'/apps/fuel/');
  await p.tap('#fx-reduced');
  const studio=JSON.stringify({version:1,label:{...fixture.label,artData:'data:image/png;base64,AAAA'},words:['other'],scoops:['unrelated']});
  await p.evaluate(([draftKey,studio])=>localStorage.setItem(draftKey,studio),[draftKey,studio]);
  await p.tap('#open-settings');await p.tap('#settings [data-tub-editor]');
  await p.tap('[data-import]');assert.equal(await p.inputValue(field('title')),'MOON FUEL');
  await p.tap('[data-cancel]');await p.tap('#close-settings');
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),null);
  await p.tap('#menu [data-tub-editor]');await p.tap('[data-import]');
  await p.fill(field('title'),'BLAST');
  for(const [id,value] of [['textureId','site:checker'],['colorId','6'],['icon','bolt']])await p.selectOption(field(id),value);
  for(const [id,value] of [['lid','#00ffe1'],['trim','#f014ff'],['primary','#fff03b']])await p.fill(field(id),value);
  await checkDialog(p);await shots(p,'editor');
  await p.tap('[data-save]');await p.waitForSelector(dialog,{state:'detached'});
  const text=await p.evaluate(key=>localStorage.getItem(key),key),look=JSON.parse(text);
  assert.equal(look.body.textureId,'site:checker');assert.equal(look.lid,'#00ffe1');
  assert.equal(look.label.title,'BLAST');assert.equal(look.label.artData,undefined);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),draftKey),studio);
  await p.reload();
  await p.tap('#start');await p.waitForSelector('[data-design]');
  await shots(p,'ready');
  await p.tap('[data-design]');await compare(p,t);
  await p.tap('[data-cancel]');
  await p.tap('.tub-screen canvas');
  for(const target of [3,9]){
    const state=await p.evaluate(n=>tubQA.fly(n),target);t.diagnostic(JSON.stringify(state));
    assert.equal(state.phase,'running');assert.equal(state.powder,target);
    assert.equal(state.reads,0);assert.equal(state.decodes,0);assert.equal(state.receipt,0);
    if(target>8)assert.ok(state.score>=8);
    await shots(p,'play-'+target);
    await p.tap('[data-pause]');await p.tap('[data-edit]');
    await compare(p,t);
    await p.setViewportSize({width:568,height:320});
    await checkDialog(p);await shots(p,'landscape');
    const sample=await p.locator('.tub-small').boundingBox();
    assert.ok(sample.width>=40,'landscape preview matches a playable flight scale');
    await p.tap('[data-cancel]');
    await p.setViewportSize({width:390,height:844});
    await p.tap('[data-resume]');
  }
  assert.equal((await p.evaluate(()=>tubQA.fly())).phase,'crashed');
  await p.tap('[data-retry]');await p.tap('[data-design]');
  await compare(p,t);await p.tap('[data-cancel]');
  assert.equal(await p.evaluate(()=>localStorage.getItem('mbs-fuel-flight-v1')),null);
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await ctx.setOffline(true);await p.reload();
  await p.tap('#start');await p.tap('[data-design]');
  assert.equal(await p.inputValue(field('title')),'BLAST');await compare(p,t);
  await p.setViewportSize({width:320,height:480});await checkDialog(p);
  await p.tap('[data-classic]');await p.tap('[data-save]');
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),null);
  await p.tap('[data-design]');await p.fill(field('title'),'QUOTA');
  await p.evaluate(()=>tubQA.deny=true);
  await p.tap('[data-save]');assert.match(await p.textContent('.tub-feedback'),/Could not save/);
  await p.tap('[data-cancel]');
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),null);
  await p.evaluate(key=>{tubQA.deny=false;localStorage.setItem(key,'{')},key);
  await p.tap('[data-design]');assert.match(await p.textContent('.tub-feedback'),/unavailable/);
  await p.keyboard.press('Escape');
  await p.waitForSelector(dialog,{state:'detached'});
  assert.deepEqual(errors,[]);
});

test('guest story starts in the real sponsor, keeps the saved design and grants one eight-pipe receipt',{...browserOptions,timeout:600000},async t=>{
  const {p,url,errors,gate}=await open(t);
  await p.goto(url+'/apps/fuel/');
  await p.tap('#fx-reduced');
  await p.tap('#menu [data-tub-editor]');
  await p.fill(field('title'),'SPOOK');await p.selectOption(field('textureId'),'47');
  await p.tap('[data-save]');
  await p.goto(url+'/arcade/tub-flight/').catch(e=>{if(!String(e).includes('ERR_ABORTED'))throw e});
  await p.waitForURL('**/tv/?ch=mominc&ad=fuel');
  assert.equal(await p.evaluate(()=>sessionStorage.getItem('mbs-fuel-entry-v1')),null);
  assert.equal(await p.locator('.tub-flight').count(),0);
  const power=p.locator('#power');
  await power.waitFor({state:'visible'});
  if(await p.locator('#tv').getAttribute('data-state')==='off'){
    // The guest TV starts unplugged. Use the actual keyboard orbit and
    // loose-wire controls. No injected hotwire flag or sponsor receipt.
    const scene=p.locator('.off3d');
    await p.waitForSelector('#tv[data-off3d=on]',{timeout:30000});
    if(!await p.evaluate(()=>window.MBS_OFF3D?.hot)){
      await scene.press('ArrowRight');await scene.press('ArrowRight');
      const wire=p.locator('.off3d-wire').first();
      await wire.waitFor({state:'visible',timeout:20000});
      await shots(p,'wires');await wire.press('Enter');
      await scene.press('ArrowRight');await scene.press('ArrowRight');
    }
    await p.locator('.off3d-power').tap({timeout:30000});
  }
  await p.waitForFunction(()=>document.querySelector('#tv').dataset.state==='on',{},{timeout:20000});
  await shots(p,'guest-ad');
  await p.locator('aside[data-sponsor="fuel"] a').first().tap({timeout:30000});
  await p.waitForSelector('[data-arcade] [data-design]');
  assert.equal(await p.evaluate(()=>sessionStorage.getItem('mbs-fuel-entry-v1')),'ad');
  await p.tap('[data-arcade] [data-design]');
  assert.equal(await p.inputValue(field('title')),'SPOOK');
  await compare(p,t);await shots(p,'sponsor');
  await p.tap('[data-cancel]');
  await p.tap('[data-arcade] .tub-screen canvas');
  assert.equal(await p.evaluate(()=>__fuel.game.flaps),1);
  await p.tap('[data-arcade] [data-pause]');await p.tap('[data-arcade] [data-edit]');
  await compare(p,t);await p.tap('[data-cancel]');
  // Hold an actual finite-only response. Neither this wait nor the 404
  // that follows may reveal the game or grant access. Retry with real bytes.
  // The initial guest redirect can warm this asset. Evict just this
  // fixture's entry so the second visit has to fetch it.
  const evicted=await p.evaluate(async()=>{
    const manifest=await (await fetch('/tv/game-packs/fuel.json')).json();
    const {revision}=manifest.assets.find(a=>a.url==='/arcade/tub-flight/index.html');
    const files=await caches.open('mbs-game-files-v1');
    return files.delete('/.mbs-game-file/'+revision);
  });
  t.diagnostic(JSON.stringify({evicted}));
  const block=new Promise(resolve=>{gate.wait=resolve});
  await p.goto(url+'/arcade/tub-flight/');
  const fail=await Promise.race([block,new Promise((_,reject)=>{
    const timer=setTimeout(()=>reject(Error('no finite download')),20000);timer.unref();
  })]);
  await p.waitForSelector('#mbs-game-loading');
  assert.equal(await p.evaluate(()=>!!window.__fuel),false);
  assert.equal(await p.locator('.tub-screen canvas').count(),0);
  gate.wait=null;fail();
  await p.waitForSelector('#mbs-game-loading button:not([hidden])');
  assert.equal(await p.evaluate(()=>!!window.__fuel),false);
  assert.equal(await p.evaluate(()=>localStorage.getItem('mbs-fuel-flight-v1')),null);
  await shots(p,'missing-file');
  await p.tap('#mbs-game-loading button');
  await p.waitForFunction(()=>document.querySelector('#mbs-game-loading button')?.hidden!==false);
  await p.waitForFunction(()=>document.querySelector('[data-design], #mbs-game-loading button:not([hidden])'));
  if(!await p.locator('[data-design]').count())throw Error(await p.textContent('#mbs-game-loading'));
  await p.waitForSelector('[data-design]',{timeout:20000});
  assert.equal(await p.locator('#mbs-game-loading').count(),0);
  await shots(p,'story');await p.tap('[data-design]');
  await compare(p,t);
  assert.equal(await p.inputValue(field('textureId')),'47');
  await p.tap('[data-cancel]');await p.tap('.tub-screen canvas');
  assert.equal(await p.evaluate(()=>__fuel.game.flaps),1);
  const first=await p.evaluate(()=>tubQA.fly(4));
  assert.equal(first.powder,4);assert.equal(first.receipt,0);
  await p.tap('[data-pause]');await p.tap('[data-edit]');
  await compare(p,t);await p.fill(field('title'),'FINISH');await p.tap('[data-save]');
  await p.tap('[data-resume]');
  const finish=await p.evaluate(()=>tubQA.fly(10));
  t.diagnostic(JSON.stringify({first,finish}));
  assert.equal(finish.receipt,1);assert.equal(finish.score,8);
  assert.equal(finish.powder,8);assert.equal(finish.phase,'complete');
  assert.equal(finish.reads,0);assert.equal(finish.decodes,0);
  await p.waitForURL('**/tv/?ch=fuel');
  const receipt=await p.evaluate(()=>JSON.parse(localStorage.getItem('mbs-fuel-flight-v1')));
  assert.equal(receipt.pipes,8);assert.ok(receipt.completedAt>0);
  assert.equal(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).label.title,key),'FINISH');
  assert.deepEqual(errors,[]);
});
