import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {framePlan,cabinetProfile,keyRects,KEYS} from '../apps/alarm/computer.js';
import {Box3, Matrix4, Vector3, Quaternion} from '../apps/alarm/vendor/three.module.min.js';

test('all transformed GLB vertices fit with thin 3 CSS pixel framing, with centered projected key targets',()=>{
 const b=readFileSync(new URL('../apps/alarm/model/console.glb',import.meta.url));
 assert.equal(b.readUInt32LE(0),0x46546c67);
 const size=b.readUInt32LE(12), glb=JSON.parse(b.subarray(20,20+size));
 const positions=[], box=new Box3();
 function visit(index,parent) {
  const node=glb.nodes[index];
  const local=node.matrix?new Matrix4().fromArray(node.matrix):
   new Matrix4().compose(new Vector3(...(node.translation||[0,0,0])),new Quaternion(...(node.rotation||[0,0,0,1])),new Vector3(...(node.scale||[1,1,1])));
  const world=parent.clone().multiply(local);
  if(node.mesh!=null) for (const primitive of glb.meshes[node.mesh].primitives) {
   const a=glb.accessors[primitive.attributes.POSITION], view=glb.bufferViews[a.bufferView];
   assert.equal(a.componentType,5126);
   assert.equal(a.type,'VEC3');
   for(let i=0;i<a.count;i++){
    const at=28+size+(view.byteOffset||0)+(a.byteOffset||0)+(view.byteStride||12)*i;
    const p=new Vector3(b.readFloatLE(at),b.readFloatLE(at+4),b.readFloatLE(at+8)).applyMatrix4(world);
    box.expandByPoint(p);positions.push(p);
   }
  }
  for(const child of node.children||[])visit(child,world);
 }
 glb.scenes[glb.scene||0].nodes.forEach(i=>visit(i,new Matrix4()));
 assert.equal(positions.length,181946);
 const profile=cabinetProfile(box,visit=>positions.forEach(visit),positions.length);
 for (const [w,h] of [[390,844],[390,763],[320,475],[320,490],[320,480],[320,568],[360,640],[375,667],[390,830],[390,763],[320,466],[320,554],[360,626],[568,306],[320,518],[375,653],[412,867],[430,839],[474,293],[474,262],[750,369],[420,839],[402,867],[980,1010],[310,140],[310,225],[350,260],[380,357],[380,324],[420,366],[402,370],[244,252],[338,309],[444,700],[980,956],[310,412],[720,320]]){
  const c=framePlan(w,h,profile),f=h/(2*Math.tan(c.fov*Math.PI/360));
  assert.ok(c.fov>=15 && c.fov<=31);
  assert.ok(Math.abs(f-c.f)<1e-7);
  if(w===390 && h===844) assert.equal(c.fov,15);
  if(w===320 && h===490) assert.ok(c.gap>3 && c.gap<16);
  if(w===320 && h===568) assert.ok(c.fov>15 && c.fov<31);
  let gap=Infinity, near=Infinity, far=0, buttonGap=Infinity;
  for (const p of positions){
   const d=c.z-p.z;
   near=Math.min(near,d);far=Math.max(far,d);
   const x=w/2+(p.x-c.x)*f/d, y=h/2-(p.y-c.y)*f/d;
   const controlDistance=c.paired ? Math.max(Math.abs(x-w/2)-48,y-44)
     : Math.max(Math.min(x,w-x)-53,y-48);
   buttonGap=Math.min(buttonGap,controlDistance);
   gap=Math.min(gap,w/2-Math.abs(p.x-c.x)*f/d,h/2-Math.abs(p.y-c.y)*f/d);
  }
  assert.ok(gap>=3 && gap<c.gap+1 && near>c.near && far<c.far, w+'x'+h+' gap '+gap);
  if(h<262||w<320) continue; // keyboard overlay uses the full editor
  assert.ok(buttonGap>=1,w+'x'+h+' covered by toolbar '+buttonGap);
  const keys=keyRects(w,h,c);
  for(const [name,r] of Object.entries(keys)) {
   const cap=KEYS[name];
   const x=w/2+(cap.x-c.x)*f/(c.z-cap.z), y=h/2-(cap.y-c.y)*f/(c.z-cap.z);
   assert.ok(r.w>=44 && r.h>=44 && r.x>=0 && r.y>=0 && r.x+r.w<=w && r.y+r.h<=h);
   assert.ok(x>r.x+1 && x<r.x+r.w-1 && y>r.y+6 && y<r.y+r.h-6,name+' misses ink');
   for(const d of Object.values(keys)) if(r!==d)
    assert.ok(r.x+r.w<=d.x || d.x+d.w<=r.x || r.y+r.h<=d.y || d.y+d.h<=r.y,'overlapping buttons');
  }
 }
 assert.equal(framePlan(0,0,box),null);
 assert.equal(framePlan(6,320,box),null);
 assert.equal(framePlan(320,6,box),null);
 let count=0,smallest=Infinity;
 for(let w=320; w<=450; w+=10)for(let h=265;h<=960;h+=15){
  const c=framePlan(w,h,profile);
  assert.ok(c && c.clearance>=1,[w,h,c?.clearance].join('/'));
  smallest=Math.min(smallest,c.clearance);
  count++;
 }
 assert.equal(count,658);
 assert.ok(smallest>=1);
});
