import test from 'node:test';
import assert from 'node:assert/strict';
import {controls} from '../apps/jump/selector.mjs';
import {lean,steer} from '../arcade/pyramid-jump/tilt.mjs';

test('screen-relative steering, calibration, gain, dead zone and strict inputs',()=>{
  const e={gamma:11,beta:-8};
  assert.deepEqual([0,90,180,270].map(a=>lean(e,a)),[11,-8,-11,8]);
  assert.equal(lean({gamma:0},0),0);
  for(const bad of [null,undefined,'0',NaN,Infinity])assert.equal(lean({beta:bad},90),null);
  assert.equal(steer(15),.5);
  assert.equal(steer(9,{deadZone:3},8),0);
  assert.equal(steer(18,{deadZone:3,invert:true,sensitivity:2},8),-14/30);
  assert.deepEqual(controls({v:1,buttons:1,invert:'true',angle:8,neutral:90,hand:'bad',sensitivity:0,deadZone:30}),controls(null));
});

function environment(t,api,angle=0) {
  const events=new EventTarget(), orientation=new EventTarget(), document=new EventTarget();
  const list=new Set(), timers=new Map();
  let index=0;
  Object.assign(document,{hidden:false,createElement:()=>({
    dataset:{},children:[],setAttribute(){},append(child){this.children.push(child)},
    remove(){this.removed=true},setPointerCapture(id){this.captured=id},
  })});
  orientation.angle=angle;
  const globals={document,screen:{orientation},DeviceOrientationEvent:api,
    addEventListener:(type,fn)=>{if(type==='deviceorientation')list.add(fn);events.addEventListener(type,fn)},
    removeEventListener:(type,fn)=>{if(type==='deviceorientation')list.delete(fn);events.removeEventListener(type,fn)},
    setTimeout:(cb,ms)=>{timers.set(++index,{cb,ms});return index},
    clearTimeout:id=>timers.delete(id),
  };
  for (const [k,value] of Object.entries(globals)) {
    const prev=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{configurable:true,value});
    t.after(()=>{if(prev)Object.defineProperty(globalThis,k,prev);else delete globalThis[k]});
  }
  const host=document.createElement('div');
  return {host,list,timers,document,orientation,events,
    advance(ms){for(const [id,timer] of timers)if(ms>=timer.ms){timers.delete(id);timer.cb()}},
    sample:(gamma,beta)=>events.dispatchEvent(Object.assign(new Event('deviceorientation'),{gamma,beta})),
  };
}
for (const type of ['missing','denied','silent','zero','buttons']) test(type+' motion and captured pointer cleanup',async t=>{
  const api=type==='missing'?undefined:{requestPermission:async()=>type==='denied'?'denied':'granted'};
  const dom=environment(t,api);
  const input=await import('../arcade/pyramid-jump/tilt.mjs?'+type);
  await input.askTilt();
  await input.tiltReady(dom.host,true);
  const samples=[], stop=input.subscribeTilt(x=>samples.push(x),{host:dom.host,settings:controls({v:1,buttons:type==='buttons',hand:'right'})});
  if(type==='silent'||type==='zero')assert.equal(dom.host.children.length,0);
  dom.sample(type==='zero'?0:null,null);
  dom.advance(1500);
  if(type==='zero') {
    assert.equal(dom.host.children.length,0);
    assert.equal(samples.at(-1).steerX,0);
  } else {
    assert.equal(dom.host.children.length,1);
    const pad=dom.host.children[0],[left,right]=pad.children;
    assert.equal(pad.dataset.hand,'right');
    const tap=pointerId=>({pointerId,preventDefault(){},button:0});
    left.onpointerdown(tap(77));assert.equal(left.captured,77);
    assert.equal(samples.at(-1).steerX,-1);
    stop.activate();
    assert.equal(samples.at(-1).active,true);
    right.onpointerdown(tap(88));assert.equal(samples.at(-1).steerX,0);
    dom.sample(18,7);assert.equal(samples.at(-1).steerX,0);
    left.onlostpointercapture(tap(77));assert.equal(samples.at(-1).steerX,1);
    right.onpointercancel(tap(88));assert.equal(samples.at(-1).active,false);
    left.onpointerdown(tap(1));dom.events.dispatchEvent(new Event('blur'));
    assert.equal(samples.at(-1).active,false);
    right.onpointerdown(tap(2));dom.document.hidden=true;dom.document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(samples.at(-1).active,false);
    stop(); assert.ok(pad.removed);
  }
  stop();
  assert.equal(dom.list.size,0);assert.equal(dom.timers.size,0);
});
test('rotation resets neutral and an abandoned calibration releases ownership',async t=>{
  const dom=environment(t,{});
  const input=await import('../arcade/pyramid-jump/tilt.mjs?rotate');
  const abort=new AbortController();
  const pending=input.calibrate(abort.signal);
  await Promise.resolve();
  dom.sample(6,0);
  const center=await pending;
  assert.deepEqual(center,{angle:0,neutral:6});
  let latest;
  const stop=input.subscribeTilt(v=>latest=v,{host:dom.host,settings:controls({v:1,...center})});
  dom.sample(6,15);assert.equal(latest.steerX,0);
  dom.orientation.angle=90;
  dom.sample(6,15);assert.equal(latest.steerX,.5);
  dom.orientation.angle=270;
  dom.sample(6,15);assert.equal(latest.steerX,-.5);
  stop();
  const cancelled=input.calibrate(abort.signal);
  await Promise.resolve();abort.abort();
  assert.equal(await cancelled,null);
  assert.equal(dom.list.size,0); assert.equal(dom.timers.size,0);
});
