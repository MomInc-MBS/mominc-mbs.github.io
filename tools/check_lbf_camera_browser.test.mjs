import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {openSite,browserOptions} from './site-test.mjs';

const base='/little-boyfriend/app/';
async function fixture(t){
 const {browser,url}=await openSite(t,{intercept:(path,req,res)=>{
  if(path!==base+'store.mjs')return false;
  res.setHeader('Content-Type','text/javascript');
  const source=readFileSync('.'+path,'utf8').replace('export async function save(', 'async function unusedSave(');
  res.end(source+'\nexport const save = item => window.saveItemForTest(item);');return true;
 }});
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{
   localStorage.setItem('lbf.prefs',JSON.stringify({sceneFrame:null,quality:'low',anticipate:false,voiceOn:false}));
   window.media=[],window.saved=[],window.switches=0;
   const c=document.createElement('canvas');c.width=480;c.height=360;
   const x=c.getContext('2d');
   const paint=()=>{x.fillStyle='#306479';x.fillRect(0,0,c.width,c.height);};
   paint();setInterval(paint,66);
   let delay=true;
   Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
    async getUserMedia(options){
     if(!options.video)throw new DOMException('Muted fixture','NotAllowedError');
     const stream=c.captureStream(15);media.push(stream);
     if(delay){delay=false;await new Promise(r=>window.allowCamera=r);}
     return stream;
    },enumerateDevices:async()=>[{kind:'videoinput'},{kind:'videoinput'}]
   }});
   const reg=Object.assign(new EventTarget(),{update:async()=>{},active:{postMessage(){}}});
   const sw=Object.assign(new EventTarget(),{controller:reg.active,register:async()=>reg,ready:Promise.resolve(reg)});
   Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:sw});
   window.saveItemForTest=async item=>{saved.push(item);await new Promise(r=>window.finishSave=r);return 'synthetic'};
   window.hideFixture=hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
    document.dispatchEvent(new Event('visibilitychange'));
   };
   window.openTracks=()=>media.flatMap(s=>s.getTracks()).filter(t=>t.readyState==='live').length;
   const proto=WebGL2RenderingContext.prototype;
   window.calls={};
   for(const op of ['createTexture','deleteTexture','createFramebuffer','deleteFramebuffer','createProgram','deleteProgram','finish']){
    const fn=proto[op];calls[op]=0;
    proto[op]=function(...args){calls[op]++;return fn.apply(this,args)};
   }
 });
 await page.goto(url+base+'?test=1');
 await page.waitForFunction(()=>window.allowCamera&&window.__lbf?.showUpdate);
 await page.evaluate(()=>{hideFixture(true);allowCamera()});
 await page.waitForFunction(()=>!openTracks());
 assert.equal(await page.locator('#app video').count(),0);
 await page.evaluate(()=>hideFixture(false));
 await page.waitForFunction(()=>__lbf.cam?.video.readyState>=2&&__lbf.renderer.haveCam);
 return {page,context,errors};
}

test('two complete material cycles retain only active targets and recover the GL context',{...browserOptions,timeout:480000},async t=>{
 const {page,errors}=await fixture(t);
 const report=await page.evaluate(async()=>{
  const r=__lbf.renderer;
  r.debug.setSize(108,192);
  const mats=r.listMaterials().filter(m=>m.status==='ship');
  const problems=[];
  let peakTargets=0,peakBytesAt720=0;
  for(let n=0;n<2;n++)for(const mat of mats){
   if(await r.setMaterial(mat.id)!==mat.id)problems.push('fallback '+mat.id);
   r.frame(performance.now(),true);
   const all=Array.from(r.matCache.values()),targets=all.flatMap(m=>m.passes.filter(p=>p.target));
   if(all.length>3||all.some(m=>m!==r.matActive&&m.passes.some(p=>p.target)))problems.push('inactive '+mat.id);
   if(targets.length!==(r.matActive?.passes.length??0)||new Set(targets.map(p=>p.target.tex)).size!==targets.length)problems.push('targets '+JSON.stringify({id:mat.id,want:r.matActive?.passes.length,live:targets.length,unique:new Set(targets.map(p=>p.target.tex)).size,frame:r.frameId}));
   peakTargets=Math.max(peakTargets,targets.length);
   peakBytesAt720=Math.max(peakBytesAt720,targets.reduce((sum,p)=>sum+4*Math.round(p.scale*720)*Math.round(p.scale*1280),0));
   if(r.gl.getError()!==r.gl.NO_ERROR)problems.push('GL '+mat.id);
  }
  await Promise.all([r.setMaterial(mats[1].id),r.setMaterial(mats[1].id),r.setMaterial('original')]);
  if(r.stats().material!=='original')problems.push('stale compile');
  return {count:mats.length,peakTargets,peakBytesAt720,problems,calls};
 });
 t.diagnostic(JSON.stringify(report));
 assert.equal(report.count,16);assert.deepEqual(report.problems,[]);assert.equal(report.calls.finish,0);
 assert.ok(report.calls.deleteFramebuffer>0&&report.calls.deleteProgram>0);
 await page.evaluate(()=>{window.lose=__lbf.renderer.gl.getExtension('WEBGL_lose_context');lose.loseContext()});
 await page.waitForFunction(()=>__lbf.renderer.lost);
 await page.evaluate(()=>lose.restoreContext());
 await page.waitForFunction(()=>!__lbf.renderer.lost);
 assert.equal(await page.evaluate(()=>__lbf.renderer.gl.getError()),0);
 assert.deepEqual(errors,[]);
});

test('twenty lifecycle changes and one deferred update after the recording is saved',{...browserOptions,timeout:480000},async t=>{
 const {page,errors}=await fixture(t);
 for(let n=0;n<20;n++){
  await page.evaluate(()=>hideFixture(true));
  assert.equal(await page.evaluate(()=>openTracks()),0);
  await page.setViewportSize(n%2?{width:390,height:844}:{width:844,height:390});
  await page.evaluate(()=>hideFixture(false));
  await page.waitForFunction(()=>__lbf.cam?.video.readyState>=2);
  assert.equal(await page.evaluate(()=>openTracks()),1);
 }
 await page.click('#b-rec');
 await page.waitForFunction(()=>__lbf.rec?.recording);
 const dimensions=await page.evaluate(()=>{const r=__lbf.renderer;r.setQuality('high');return [r.w,r.h]});
 assert.deepEqual(dimensions,await page.evaluate(()=>[__lbf.renderer.w,__lbf.renderer.h]));
 await page.evaluate(()=>__lbf.showUpdate({postMessage:s=>{if(s==='SKIP_WAITING')switches++}}));
 await page.click('#update-btn');
 await page.waitForFunction(()=>__lbf.renderer.presented>5);
 await page.click('#b-rec');
 await page.waitForFunction(()=>saved.length===1);
 assert.equal(await page.evaluate(()=>__lbf.busy()&&switches===0),true);
 const result=await page.evaluate(async()=>{
  const item=saved[0],v=document.createElement('video'),url=URL.createObjectURL(item.blob);
  v.src=url;v.muted=true;
  try{await v.play();return [item.kind,v.videoWidth,v.videoHeight,item.blob.size,switches]}finally{v.pause();URL.revokeObjectURL(url)}
 });
 assert.deepEqual(result.slice(0,3),['video',...dimensions]);assert.ok(result[3]>0);assert.equal(result[4],0);
 await page.evaluate(()=>finishSave());
 await page.waitForFunction(()=>switches===1);
 await page.evaluate(()=>{hideFixture(true);window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))});
 assert.deepEqual(await page.evaluate(()=>[openTracks(),switches]),[0,1]);
 t.diagnostic(JSON.stringify({cycles:20,result}));
 assert.deepEqual(errors,[]);
});
