import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {framePlan} from '../apps/alarm/computer.js';
import {Box3, Matrix4, Vector3, Quaternion} from '../apps/alarm/vendor/three.module.min.js';

test('all transformed GLB vertices fit behind a 12 CSS pixel inset, including the smallest joined stage',()=>{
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
 for (const [w,h] of [[310,140],[310,225],[350,260],[380,357],[380,324],[420,366],[402,370],[244,252],[338,309],[444,700],[980,956],[310,412],[720,320]]){
  const c=framePlan(w,h,box),f=h/(2*Math.tan(15.5*Math.PI/180));
  let gap=Infinity, near=Infinity, far=0;
  for (const p of positions){
   const d=c.z-p.z;
   near=Math.min(near,d);far=Math.max(far,d);
   gap=Math.min(gap,w/2-Math.abs(p.x-c.x)*f/d,h/2-Math.abs(p.y-c.y)*f/d);
  }
  assert.ok(gap>=12-1e-5 && near>c.near && far<c.far, w+'x'+h+' gap '+gap);
 }
 assert.equal(framePlan(0,0,box),null);
});
