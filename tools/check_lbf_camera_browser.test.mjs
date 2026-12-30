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

// The package tests run against both the live-site candidate and the owner's
// stamped dist/site. Set LBF_SITE_ROOT and LBF_MISSING_PACK=1 to exercise the
// latter before adding its optional sibling.
test('real scoped worker asks permission before fetching, infers locally and restarts offline',
 {...browserOptions,timeout:600000},async t=>{
 const expectedMissing=process.env.LBF_MISSING_PACK==='1';
 const requested=[],outside=[],errors=[];
 const {browser,url}=await openSite(t,{root:process.env.LBF_SITE_ROOT || process.cwd(),intercept:path=>{
  if(path.startsWith('/little-boyfriend/face-packs/'))requested.push(path.split('/').at(-1));
  return false;
 }});
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await context.route('**/*',route=>{
  if(route.request().url().startsWith(url))return route.continue();
  outside.push('external');return route.abort();
 });
 const page=await context.newPage();
 page.setDefaultTimeout(150000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.__lbfNoReload=true;
  localStorage.setItem('lbf.prefs',JSON.stringify({quality:'low',anticipate:false,sceneFrame:null}));
  const input=document.createElement('canvas');input.width=480;input.height=360;
  const paint=()=>{const x=input.getContext('2d');x.fillStyle='#16354b';x.fillRect(0,0,input.width,input.height)};
  paint();setInterval(paint,70);
  Object.defineProperty(navigator,'mediaDevices',{value:{
   getUserMedia:async()=>input.captureStream(15),enumerateDevices:async()=>[{kind:'videoinput'},{kind:'videoinput'}]
  }});
  window.probes=window.results=window.readyCount=window.busyFrames=window.peakBusy=0;
  window.Worker=class extends Worker{
   constructor(script,options){
    super(script,options);
    if(options?.type!=='classic')throw Error('expected classic worker');
    this.addEventListener('message',({data})=>{
     if(data.type==='capable')window.probes++;
     if(data.type==='ready')window.readyCount++;
     if(data.type==='result'){window.results++;window.busyFrames--;}
    });
   }
   postMessage(data,ports){
    if(data.type==='frame'){window.busyFrames++;window.peakBusy=Math.max(peakBusy,busyFrames);}
    return super.postMessage(data,ports);
   }
  };
 });
 let approvals=0;
 page.on('dialog',d=>{
  assert.match(d.message(),/13,399,448 bytes/);
  if(++approvals===1)return d.dismiss();
  return d.accept();
 });
 const controls=async()=>{
  await page.waitForFunction(()=>window.__lbf?.renderer?.haveCam && navigator.serviceWorker.controller);
  await page.click('#b-gear');
  await page.locator('#tabs button').filter({hasText:'Face'}).click();
  await page.click('[data-effect="1"]');
 };
 const track=async()=>{
  await page.click('#face-auto');
  await page.waitForFunction(()=>window.results>0||/unavailable|missing/.test(document.querySelector('#face-status')?.textContent));
  return page.textContent('#face-status');
 };
 await page.goto(url+base+'?test=1');
 await controls();
 if(process.env.LBF_SHOTS)await page.screenshot({path:process.env.LBF_SHOTS+'/face-controls.png'});
 assert.deepEqual(requested,[]);
 await page.click('#face-auto');
 await page.waitForFunction(()=>/cancelled|unavailable|missing/.test(document.querySelector('#face-status').textContent));
 assert.equal(approvals,1);assert.deepEqual(requested,[]);
 const first=await track();
 t.diagnostic(JSON.stringify({first,approvals,requested}));
 if(expectedMissing){
  assert.match(first,/unavailable/);
  assert.ok((await page.locator('#face-color').isVisible()));
  assert.equal(await page.evaluate(()=>__lbf.renderer.faceLook.automatic),false);
 }else{
  assert.equal(await page.evaluate(()=>readyCount),1);
  assert.equal(await page.evaluate(()=>peakBusy),1);
  assert.equal(requested.length,4);
  await page.click('#face-auto'); // manual
  const count=await page.evaluate(()=>results);
  await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,300)));
  assert.equal(await page.evaluate(()=>results),count);
  await context.setOffline(true);
  await page.reload();
  await controls();
  const second=await track();
  assert.equal(await page.evaluate(()=>readyCount),1,second);
  assert.equal(approvals,2);
  assert.equal(requested.length,4);
  // Keep the real worker and verified offline pack above. Here only the
  // detector is replaced. Valid late landmarks must never drive the pose
  // or be described as a missing face.
  if(await page.evaluate(()=>__lbf.renderer.faceLook.automatic))await page.click('#face-auto');
  await page.evaluate(()=>{
   window.late={frames:0,stopped:0,statuses:[]};
   window.Worker=class{
    postMessage({type,id},[bitmap]){
     bitmap.close();
     const frame=type==='frame';
     const data=frame?{type:'result',id,eyes:[.44,.43,.56,.43]}:
      {type:type==='probe'?'capable':'ready'};
     if(frame){
      late.frames++;
      late.statuses.push(document.querySelector('#face-status').textContent);
     }
     setTimeout(()=>this.onmessage?.({data}),frame?330:0);
    }
    terminate(){late.stopped++}
   };
  });
  await page.click('#face-auto');
  await page.waitForFunction(()=>late.stopped===1,{}, {timeout:30000});
  const slow=await page.evaluate(()=>({...late,automatic:__lbf.renderer.faceLook.automatic,
   samples:__lbf.renderer.faceSamples.length,message:document.querySelector('#face-status').textContent}));
  t.diagnostic(JSON.stringify(slow));
  assert.equal(slow.frames,3);assert.equal(slow.samples,0);assert.equal(slow.automatic,false);
  assert.match(slow.statuses[1],/Tracking is slow/);
  assert.doesNotMatch(slow.statuses.join(' '),/No face/);
  assert.match(slow.message,/took too long.*Manual placement/);
  assert.ok(await page.getByRole('button',{name:'Check automatic tracking'}).isVisible());
  assert.ok(await page.locator('#face-color').isVisible());
  assert.equal(requested.length,4);assert.equal(approvals,2);
  await page.getByRole('button',{name:'Remove download'}).click();
  await page.waitForFunction(()=>/removed/.test(document.querySelector('#face-status').textContent));
  assert.equal(await page.evaluate(async()=>(await caches.keys()).some(k=>k.startsWith('mbs-lbf-face-v1-'))),false);
  await page.click('[data-effect="0"]');
  assert.equal(await page.evaluate(()=>__lbf.renderer.faceLook.effect),0);
 }
 assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
 await context.close();
});

test('held manual accessories survive JPEG and decoded video, tracking ages out and stale flips cannot reattach',
 {...browserOptions,timeout:480000},async t=>{
 const {page,errors}=await fixture(t);
 const report=await page.evaluate(async()=>{
  const r=__lbf.renderer;
  const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const wait=async fn=>{
   const limit=performance.now()+20000;
   while(!fn()){if(performance.now()>limit)throw Error('media wait '+fn);await raf()}
  };
  r.debug.setSize(180,320);
  r.setLook({intensity:0});
  await r.setMaterial('original');r.setFrame(null);
  const sample=image=>{
   const canvas=document.createElement('canvas');canvas.width=180;canvas.height=320;
   const x=canvas.getContext('2d',{willReadFrequently:true});
   x.drawImage(image,0,0,180,320);
   return x.getImageData(0,0,180,320).data;
  };
  const preview=()=>{r.frame(performance.now(),true);return sample(r.outputCanvas)};
  const frameRate=async()=>{
   const start=performance.now(),count=r.presented;
   while(performance.now()-start<1200)await raf();
   return Math.round(1000*(r.presented-count)/(performance.now()-start));
  };
  const baselineFps=await frameRate(),control=preview();
  const pixelError=(a,b,i)=>Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
  const results=[];
  const next=async(kind)=>{
   const index=saved.length;
   if(kind==='video'){
    document.querySelector('#b-rec').click();
    await wait(()=>__lbf.rec?.recording);
    const start=performance.now();
    while(performance.now()-start<500)await raf();
    document.querySelector('#b-rec').click();
   }else document.querySelector('#b-photo').click();
   await wait(()=>saved.length>index);
   const item=saved[index];finishSave();
   await wait(()=>!__lbf.busy());
   if(item.kind!==kind)throw Error('wrong media kind');
   if(kind==='photo'){
    const bitmap=await createImageBitmap(item.blob);
    try{return sample(bitmap)}finally{bitmap.close()}
   }
   const video=document.createElement('video'),url=URL.createObjectURL(item.blob);
   video.muted=true;video.src=url;
   try{await video.play();return sample(video)}finally{video.pause();URL.revokeObjectURL(url)}
  };
  for(let effect=1;effect<=3;effect++){
   document.querySelector('#b-gear').click();
   [...document.querySelectorAll('#tabs button')].find(b=>b.textContent==='Face').click();
   document.querySelector('[data-effect="'+effect+'"]').click();
   await raf();preview();
   document.querySelector('#face-hold').click();
   if(!r.faceFreeze)throw Error('could not hold '+effect);
   document.querySelector('#sheet-close').click();
   const picture=preview(),photo=await next('photo'),video=await next('video');
   let changed=0,jpeg=0,recording=0;
   for(let i=0;i<control.length;i+=4){
    if(pixelError(control,picture,i)<45)continue;
    changed++;
    jpeg+=pixelError(photo,picture,i);
    recording+=pixelError(video,picture,i);
   }
   results.push({effect,changed,jpeg:jpeg/changed,video:recording/changed});
   r.setFaceHold(false);
  }
  const manualFps=await frameRate();
  r.setFaceLook({...r.faceLook,automatic:true});
  const clock=performance.now(),capture={serial:r.faceSerial,time:clock,epoch:r.faceEpoch,sw:480,sh:360};
  const eyes=[.44,.43,.56,.43];
  if(!r.acceptFace(capture,eyes,clock))throw Error('missing pose');
  if(r.faceExpired(clock,clock+249)||!r.faceExpired(clock,clock+250))throw Error('bad sample lifetime');
  if(r.acceptFace(capture,eyes,clock+250))throw Error('accepted late pose');
  r.frame(clock,true);
  if(!r.poseOnPicture)throw Error('missing pose on camera');
  const holdFrame=r.frameId;
  r.setFaceHold(true);r.frame(clock+500,true);
  if(!r.faceFreeze||r.frameId!==holdFrame)throw Error('pose escaped during hold');
  r.setFaceHold(false);
  const live={...capture,epoch:r.faceEpoch,serial:r.faceSerial};
  r.acceptFace(live,eyes,clock);r.frame(clock+251,true);
  const expired=!r.poseOnPicture;
  r.setMirror(!r.mirror);
  const stale=r.acceptFace(live,eyes,clock+10);
  return {results,stale,expired,gl:r.gl.getError(),baselineFps,manualFps};
 });
 t.diagnostic(JSON.stringify(report));
 assert.equal(report.expired,true);assert.equal(report.stale,false);assert.equal(report.gl,0);
 for(const item of report.results){
  assert.ok(item.changed>100,JSON.stringify(item));
  assert.ok(item.jpeg<37&&item.video<45,JSON.stringify(item));
 }
 assert.deepEqual(errors,[]);
});

test('unavailable or silent workers and a revoked camera leave manual controls accessible',
 {...browserOptions,timeout:240000},async t=>{
 const {page,errors}=await fixture(t);
 await page.click('#b-gear');
 await page.locator('#tabs button').filter({hasText:'Face'}).click();
 await page.click('[data-effect="2"]');
 await page.evaluate(()=>{window.Worker=undefined});
 await page.click('#face-auto');
 assert.match(await page.textContent('#face-status'),/manual placement/i);
 await page.evaluate(()=>{window.Worker=class{postMessage(_m,[bitmap]){bitmap.close()}terminate(){window.closedWorker=true}}});
 await page.click('#face-auto');
 await page.waitForFunction(()=>window.closedWorker===true,{},{timeout:12000});
 assert.match(await page.textContent('#face-status'),/Adjust placement manually/i);
 assert.equal(await page.evaluate(()=>__lbf.renderer.faceLook.automatic),false);
 await page.evaluate(()=>__lbf.cam.stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));
 assert.equal(await page.evaluate(()=>openTracks()),0);
 assert.equal(await page.isVisible('#face-color'),true);
 await page.click('[data-effect="0"]');
 await page.getByRole('button',{name:'Credits & licence'}).click();
 assert.ok(await page.locator('#face-credits').isVisible());
 assert.match(await page.textContent('#face-credits'),/Apache License/);
 await page.getByRole('button',{name:'Close credits'}).click();
 assert.deepEqual(errors,[]);
});
