import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mapFace,smoothFace} from '../little-boyfriend/app/render.mjs';

test('landmarks round-trip source, center cover, mirror, orientation and roll within a pixel',()=>{
 let cases=0;
 for(const [sw,sh] of [[1280,720],[720,1280],[640,480],[480,640]]){
  for(const [w,h] of [[720,1280],[1280,720],[360,640],[640,360],[390,844]]){
   for(const mirror of [true,false])for(const roll of [-.61,0,.73]){
    const scale=Math.max(w/sw,h/sh),d=Math.min(w,h)*.23;
    const points=[-1,1].map(side=>[w*.48+side*d*.5*Math.cos(roll),h*.46+side*d*.5*Math.sin(roll)]);
    const raw=points.flatMap(([x,y])=>[.5+(x-w*.5)/scale/sw*(mirror?-1:1),.5+(y-h*.5)/scale/sh]);
    const p=mapFace(raw,sw,sh,w,h,mirror);
    assert.ok(p);
    for(const [i,side] of [-1,1].entries()){
     const x=w*p.x+side*p.size*.5*Math.cos(p.roll),y=h*p.y+side*p.size*.5*Math.sin(p.roll);
     assert.ok(Math.hypot(x-points[i][0],y-points[i][1])<1);
    }
    cases++;
   }
  }
 }
 assert.equal(cases,120);
 assert.equal(mapFace([0,0,.5,.5],1280,720,720,1280),null);
 assert.equal(mapFace([NaN,0,1,1],1280,720,720,1280),null);
 assert.equal(mapFace([.5,.5,.5,.5],1280,720,720,1280),null);
});
test('time smoothing handles missing faces and ignores stale pose history',()=>{
 const a={x:.25,y:.3,size:70,roll:.2},b={x:.65,y:.75,size:120,roll:.7};
 const c=smoothFace(a,b,20),d=smoothFace(a,b,100);
 for(const key of Object.keys(a)){
  assert.ok(a[key]<c[key]&&c[key]<d[key]&&d[key]<b[key]);
  assert.ok(Math.abs(smoothFace(c,b,80)[key]-d[key])<1e-8);
 }
 assert.equal(smoothFace(a,null,20),null);
 assert.equal(smoothFace(a,b,250),b);
});
