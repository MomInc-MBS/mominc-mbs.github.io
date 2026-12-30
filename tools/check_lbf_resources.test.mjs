import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FrameTimer} from '../little-boyfriend/app/render.mjs';

test('delayed, disjoint, missing and stalled GPU queries never force a finish',()=>{
 const ext={GPU_DISJOINT_EXT:'bad',TIME_ELAPSED_EXT:7};
 let disjoint=false,available=false,deletes=0,reads=0;
 const gl={getExtension:()=>ext,beginQuery(){},endQuery(){},createQuery:()=>({}),deleteQuery:()=>deletes++,
  QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,getParameter:()=>disjoint,
  getQueryParameter:(_,k)=>k===1?available:(reads++,21e6)};
 const timer=new FrameTimer(gl);
 assert.equal(timer.begin(0),true);timer.end();
 assert.equal(timer.poll(100),null);assert.equal(timer.begin(200),false);assert.equal(reads,0);
 available=true;assert.equal(timer.poll(300),21);assert.equal(reads,1);assert.equal(deletes,1);
 timer.begin(500);timer.end();disjoint=true;
 assert.equal(timer.poll(600),null);assert.equal(deletes,2);assert.equal(reads,1);
 available=disjoint=false;timer.begin(700);timer.end();
 assert.equal(timer.poll(4000),null);assert.equal(deletes,3);assert.equal(timer.ext,null);
 const missing=new FrameTimer({getExtension:()=>null});
 assert.equal(missing.begin(100),false);assert.equal(missing.poll(200),null);
 const source=readFileSync(new URL('../little-boyfriend/app/render.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/\bgl\.finish\s*\(/);
});

test('motion permission granted after stopping never installs a hidden listener',async()=>{
 let done,registrations=0;
 globalThis.window={DeviceOrientationEvent:{},addEventListener:()=>registrations++,removeEventListener(){}};
 globalThis.document={hidden:false,createElement:()=>({getContext:()=>null})};
 globalThis.DeviceOrientationEvent={requestPermission:()=>new Promise(r=>done=r)};
 const {motion}=await import('../little-boyfriend/app/hw.mjs');
 const sensor=motion(),opening=sensor.start();
 sensor.stop();done('granted');
 assert.equal(await opening,false);assert.equal(registrations,0);
});
