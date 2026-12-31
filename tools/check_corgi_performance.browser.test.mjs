import test from 'node:test';
import assert from 'node:assert/strict';
import {openSite,browserOptions} from './site-test.mjs';
import {readFileSync} from 'node:fs';

const seed=7419;
const quantile=(values,q)=>[...values].sort((a,b)=>a-b)[Math.floor(q*(values.length-1))];
async function pageFor(t){
  const {browser,url}=await openSite(t,{root:process.env.CORGI_TEST_ROOT||process.cwd()});
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'no-preference'});
  t.after(()=>ctx.close());
  await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(90000);
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'standalone',{get:()=>true});
    const request=window.requestAnimationFrame;
    const probe=window.hallProbe={frames:0,pending:0,peak:0,writes:0,created:0,released:0};
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='corgi-endless-v2')probe.writes++;
      return set.call(this,key,value);
    };
    // Count the app's registry callbacks independently from our own
    // sampling frames. A parked hall cannot requeue an empty callback.
    window.requestAnimationFrame=fn=>{
      if(!String(fn).includes('frames.delete'))return request(fn);
      probe.pending++;
      probe.peak=Math.max(probe.pending,probe.peak);
      return request(time=>{probe.pending--;probe.frames++;fn(time)});
    };
    for(const [method,counter] of [['createBuffer','created'],['deleteBuffer','released']]){
      const proto=WebGL2RenderingContext.prototype,original=proto[method];
      proto[method]=function(...args){probe[counter]++;return original.apply(this,args)};
    }
  });
  await p.goto(url+'/apps/corgi/');
  await p.waitForSelector('#start');
  await p.evaluate(async seed=>{
    const EL=await import('/tv/channels/corgi-endless.mjs');
    const save=EL.emptyStore();
    save.best.section=3;save.run=EL.newRun(seed);save.run.section=3;save.settings.sound=false;
    EL.saveStore(localStorage,save);
  },seed);
  await p.tap('#start');
  await p.waitForFunction(()=>window.__corgi?.endless?.info().calls>0);
  return {p,errors};
}
async function settle(p,n=3){
  await p.evaluate(n=>new Promise(resolve=>{
    const step=()=>--n<=0?resolve():requestAnimationFrame(step);
    requestAnimationFrame(step);
  }),n);
}

test('seeded hall frame budget, parked menu, one loop after resume and stable section resources',{...browserOptions,timeout:900000},async t=>{
  const {p,errors}=await pageFor(t);
  // Warm the pursuer too. Its buffers upload on the first visible pose.
  await p.evaluate(()=>__corgi.endless.chaseFrom(12,0));
  await settle(p,48);
  const report=await p.evaluate(async()=>{
    const g=__corgi,e=g.endless;
    const stats={section:e.run.section,seed:e.run.seed,dark:e.layout.dark,intervals:[],calls:[],before:e.info(),probe:{...hallProbe}};
    let prior;
    for(let i=0;i<81;i++){
      const now=await new Promise(resolve=>requestAnimationFrame(resolve));
      if(prior!==undefined){stats.intervals.push(now-prior);stats.calls.push(e.info().calls)}
      prior=now;
    }
    stats.after=e.info();
    stats.created=hallProbe.created-stats.probe.created;
    stats.released=hallProbe.released-stats.probe.released;
    stats.steps=hallProbe.frames-stats.probe.frames;
    return stats;
  });
  const evidence={seed:report.seed,section:report.section,dark:report.dark,frames:report.steps,
    p50:quantile(report.intervals,.5),p95:quantile(report.intervals,.95),
    medianDraws:quantile(report.calls,.5),p95Draws:quantile(report.calls,.95),steadyBuffers:report.created,
    before:report.before,after:report.after};
  t.diagnostic(JSON.stringify(evidence));
  assert.equal(report.seed,seed);
  assert.equal(report.section,3);assert.ok(report.steps>=79);
  assert.equal(report.before.geometries,report.after.geometries);
  assert.equal(report.created,0);
  await p.tap('#back');
  await p.waitForSelector('#menu:not([hidden])');await settle(p,4);
  const state=await p.evaluate(async()=>{
    const input=document.querySelector('#look');
    const before={...hallProbe};
    for(let i=0;i<100;i++){input.value=String(.5+i%15/10);input.dispatchEvent(new Event('input'))}
    const writes=hallProbe.writes-before.writes;
    input.dispatchEvent(new Event('change'));
    await new Promise(resolve=>setTimeout(resolve,750));
    return {parked:hallProbe.frames-before.frames,remaining:hallProbe.pending,writes,flushed:hallProbe.writes-before.writes};
  });
  t.diagnostic(JSON.stringify(state));
  {
    assert.equal(state.parked,0);assert.equal(state.remaining,0);
    assert.equal(state.writes,0);assert.equal(state.flushed,1);
  }
  await p.tap('#start');await p.waitForSelector('#stage:not([hidden])');
  await settle(p,5);
  const cycles=await p.evaluate(async()=>{
    const e=__corgi.endless,ctl=e.locker;
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    hallProbe.peak=0;
    for(let i=0;i<12;i++){
      ctl.pause();ctl.pause();ctl.resume();ctl.resume();
      await next();await next();
    }
    return {peak:hallProbe.peak,pending:hallProbe.pending};
  });
  t.diagnostic(JSON.stringify(cycles));
  assert.equal(cycles.peak,1);assert.equal(cycles.pending,1);
  const rows=await p.evaluate(async()=>{
    const rows=[],e=__corgi.endless;
    for(let i=0;i<22;i++){
      const section=i%2?3:1;
      e.setSection(section);
      e.chaseFrom(12,0);
      for(let j=0;j<4;j++)await new Promise(resolve=>requestAnimationFrame(resolve));
      const info=e.info();rows.push({section,g:info.geometries,t:info.textures,p:info.programs,b:hallProbe.created-hallProbe.released});
    }
    return rows;
  });
  t.diagnostic(JSON.stringify(rows));
  for(const section of [1,3]){
    const subset=rows.filter(row=>row.section===section);
    for(const name of ['g','t','p','b'])assert.ok(subset.at(-1)[name]<=subset[0][name],name+': '+JSON.stringify(subset));
  }
  assert.deepEqual(errors,[]);
});

test('a pending slider edit merges with a newer saved run and flushes on hide',{...browserOptions,timeout:300000},async t=>{
  const {p,errors}=await pageFor(t);
  await p.tap('#back');await p.waitForSelector('#menu:not([hidden])');
  const run=await p.evaluate(async()=>{
    const e=__corgi.endless,el=document.querySelector('#ambience');
    const set=id=>{const b=document.querySelector('[data-comfort='+id+']');return value=>{b.value=value;b.dispatchEvent(new Event('change'))}};
    set('motion')('still');set('scares')('text');set('quietStartles')('true');set('contrast')('true');
    el.value='.25';el.dispatchEvent(new Event('input'));
    // Simulate a new section save between the edit and the final flush.
    e.setSection(4);
    window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
    const latest=JSON.parse(localStorage.getItem('corgi-endless-v2'));
    return {section:latest.run.section,settings:latest.settings};
  });
  assert.equal(run.section,4);assert.equal(run.settings.ambience,.25);
  assert.equal(run.settings.motion,'still');assert.equal(run.settings.scares,'text');
  assert.equal(run.settings.quietStartles,true);assert.equal(run.settings.contrast,true);
  await p.tap('#start');await p.waitForSelector('#stage:not([hidden])');await settle(p,5);
  assert.equal(await p.locator('#cc[data-still][data-dim][data-high]').count(),1);
  const counts=await p.evaluate(async()=>{
    const change=hidden=>{
      Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    };
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    change(true);await next();await next();
    const a=hallProbe.frames;
    await next();await next();const paused=hallProbe.frames-a;
    change(false);await next();await next();return {paused,pending:hallProbe.pending};
  });
  assert.equal(counts.paused,0);assert.equal(counts.pending,1);assert.deepEqual(errors,[]);
});
