import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {clearSeg,routePath,segHitsRect} from '../tv/channels/corgi-endless.mjs';
import {createSchool,activate,available,faceStation,pursuit,tick,visiblePrints,STATIONS} from '../tv/channels/corgi-school.mjs';

const [bell,panel,drawing]=STATIONS;
const source=readFileSync(new URL('../tv/channels/corgi.js',import.meta.url),'utf8');
// Exercise the exact authored wall arrays without a GPU or a second copy.
// These two locally tracked functions only construct arrays and call wallBox.
function level(){
  const rects=[];
  const wallBox=(x,z,w,d)=>rects.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
  const geometry=source.slice(source.indexOf('function level0MainCorridor('),source.indexOf('// ---- 3.5: FOOD SERVICE'));
  const [end,areas]=runInNewContext(geometry+'\n [level0MainCorridor(),level0Areas()]',{areaMat:()=>null,wallBox},{timeout:1000});
  for(const a of areas){
    for(const w of a.walls)wallBox(...w);
    wallBox(a.pagePos[0],a.pagePos[2],.7,.9);
    for(const p of a.anchors.filter((p,i)=>i%3===0&&Math.hypot(p[0]-a.pagePos[0],p[1]-a.pagePos[2])>2.5).slice(1,3))
      wallBox(p[0]-.4,p[1]-.35,.92,.68);
  }
  wallBox(end,0,.3,2.6);
  return createSchool(areas,rects,end);
}
function clearPath(state,path){
  assert.ok(path?.length>1,'connected');
  for(let i=1;i<path.length;i++)assert.ok(clearSeg(state.map.collisionRects,...path[i-1],...path[i]),'each leg is walkable');
}

test('all three wings, hints and door approach are walkable without activating a station',()=>{
  const s=level(), original=JSON.stringify(s.map.collisionRects);
  for(const target of [[16.16,8.08],[5.24,-6.52],[30.46,8.08],[23.7,0],s.sound])clearPath(s,routePath(s.map,1,0,...target));
  for(const p of STATIONS){
    const x=p.x+1.33*Math.sin(p.yaw),z=p.z+1.33*Math.cos(p.yaw);
    clearPath(s,routePath(s.map,1,0,x,z));
    assert.equal(faceStation(STATIONS,x,z,-Math.sin(p.yaw),-Math.cos(p.yaw),
      (u,v)=>!s.map.collisionRects.some(w=>segHitsRect(x,z,u,v,w))),p);
  }
  clearPath(s,s.route);
  tick(s,3600,null);assert.equal(s.kind,null);assert.equal(pursuit(s,{x:1,z:0}),null);
  assert.equal(JSON.stringify(s.map.collisionRects),original);
});

test('closest single target wins only inside reach, in front and in line of sight',()=>{
  const a={x:0,z:1},b={x:0,z:1.5},ok=()=>true;
  assert.equal(faceStation([b,a],0,0,0,1,ok),a);
  assert.equal(faceStation([a],0,0,0,-1,ok),null);
  assert.equal(faceStation([a],0,-2,0,1,ok),null);
  const slab={x0:-1,x1:1,z0:.2,z1:.3};
  assert.equal(faceStation([a],0,0,0,1,(x,z)=>!segHitsRect(0,0,x,z,slab)),null);
});

test('the bell redirects actual travel around walls, missing paths cost nothing',()=>{
  const s=level(),m={x:8,z:-7.3};
  assert.equal(activate(s,bell,true,{x:-.6,z:0}),false);
  assert.equal(activate(s,bell,true,null),false);
  assert.equal(s.cool[0],0);
  assert.equal(activate(s,bell,true,m),true);
  clearPath(s,s.path);
  assert.ok(s.path.length>2);
  for(const [x,z] of s.path.slice(1)){
    assert.deepEqual(pursuit(s,m),{x,z});Object.assign(m,{x,z});
  }
  assert.deepEqual([m.x,m.z],s.sound);assert.deepEqual(pursuit(s,m),{hold:true});
});

test('no overlap, stale double press or paused expiry. Recovery allows a fresh decision',()=>{
  const m={x:16,z:0};
  for(const [i,p] of STATIONS.entries()){
    const s=level();
    if(p===drawing)assert.equal(activate(s,p,false,m),false);
    assert.equal(activate(s,p,true,m),true);
    if(p===drawing)assert.deepEqual(pursuit(s,m),{alert:true});
    if(p===panel)assert.deepEqual(pursuit(s,m),{hold:true});
    for(const q of STATIONS)assert.equal(activate(s,q,true,m),false);
    tick(s,0,m);tick(s,NaN,m);assert.equal(s.remaining,p.duration);
    tick(s,p.duration,m);assert.equal(pursuit(s,m),null);
    assert.equal(available(s,p,true),false);
    tick(s,p.cooldown-p.duration,m);assert.equal(available(s,p,true),true);
    assert.equal(activate(s,p,true,m),true);
    const fresh=level();assert.equal(fresh.cool[i],0);assert.equal(fresh.kind,null);
  }
});

test('wet prints identify the real doorway, never a teleport or an unexplored branch',()=>{
  const s=level();
  for(const [i,d] of s.doors.entries()){
    const move=(x,z)=>tick(s,.05,{x,z});
    move(d.x,0);move(d.x,2*d.side);
    assert.equal(visiblePrints(s,d),0);
    move(d.x,1.48*d.side);move(d.x,1.51*d.side);
    assert.equal(visiblePrints(s,d),1);
    tick(s,2,null);assert.equal(visiblePrints(s,d),5);
    assert.ok(s.doors.every((other,j)=>i===j||visiblePrints(s,other)===0));
    tick(s,11,null);assert.equal(visiblePrints(s,d),0);
  }
});
