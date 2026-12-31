// Optional decisions in the public school. No RNG, deadlines or story persistence.
// Build a graph once, using the same swept-radius test as the endless halls.
import { clearSeg, routePath } from './corgi-endless.mjs';

export const STATIONS = Object.freeze([
  {kind:'bell', area:'library', x:8.30, z:4.9, yaw:-Math.PI/2, title:'Ring bell', symbol:'◉', duration:8, cooldown:20},
  {kind:'panel', area:'gym', x:10.65, z:-8.46, yaw:0, title:'Lift desk panel', symbol:'▣', duration:4, cooldown:16},
  {kind:'drawing', area:'locker', x:25.45, z:8.48, yaw:Math.PI, title:'Read ink', symbol:'◇', duration:13, cooldown:21}
].map(Object.freeze));

const route=(...args)=>routePath(...args)?.filter(([x,z],i,path)=>!i||x!==path[i-1][0]||z!==path[i-1][1])??null;

export function createSchool(areas,rects,doorX) {
  const sound=[7.2,4.9];
  const centers=areas.map(a=>[a.anchors[0][0],0]);
  const nodes=[
    [1,0],...centers,[doorX-2.3,0],sound,
    ...areas.flatMap(a=>[
      ...a.anchors,[a.anchors[0][0],a.pagePos[2]],
      // Route around the chairs along the clear lip of each writing desk.
      [a.anchors[0][0],a.pagePos[2]+.82],[a.pagePos[0],a.pagePos[2]+.82]
    ]),
  ].filter(([x,z])=>clearSeg(rects,x,z,x,z));
  const edges=[];
  nodes.forEach(([x,z],i)=>{
    for(let j=0;j<i;j++) {
      const [u,v]=nodes[j];
      if(clearSeg(rects,x,z,u,v))edges.push([i,j,Math.hypot(u-x,v-z)]);
    }
  });
  const map={collisionRects:rects,nav:{nodes,edges}};
  return {
    map,sound,route:route(map,25.45,7.3,doorX-2.3,0),
    remaining:0,kind:null,cool:[0,0,0],path:null,step:0,clock:0,
    doors:areas.map((a,i)=>({x:centers[i][0],side:Math.sign(a.pagePos[2]),crossed:null})),
    previous:null
  };
}

// Called both to display the action and on the actual press. A target seen
// through a wall or on the previous animation frame is never sufficient.
export function faceStation(points,x,z,fx,fz,canSee,reach=1.85) {
  let nearest=null,distance=reach;
  for(const p of points) {
    const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);
    if(d<.05||d>distance||dx*fx+dz*fz<.42*d||!canSee(p.x,p.z))continue;
    nearest=p;distance=d;
  }
  return nearest;
}

export function available(s,p,light) {
  if(!s||!p||s.remaining>0)return false;
  const i=STATIONS.indexOf(p);
  return i>=0&&s.cool[i]===0&&(p.kind!=='drawing'||(light&&!!s.route));
}

export function activate(s,p,light,chaser) {
  if(!available(s,p,light)||!chaser)return false;
  if(p.kind==='bell'){
    const path=route(s.map,chaser.x,chaser.z,...s.sound);
    if(!path)return false;
    s.path=path;s.step=1;
  }
  s.kind=p.kind;s.remaining=p.duration;s.cool[STATIONS.indexOf(p)]=p.cooldown;
  return true;
}

export function tick(s,dt,chaser) {
  if(!s||!Number.isFinite(dt)||dt<=0)return;
  s.clock+=dt;
  for(let i=0;i<s.cool.length;i++)s.cool[i]=Math.max(0,s.cool[i]-dt);
  s.remaining=Math.max(0,s.remaining-dt);
  if(!s.remaining){s.kind=null;s.path=null;s.step=0;}
  // Only a continuous crossing of one of the three actual mouths leaves a
  // print. An opener, recovery or offscreen relocation cannot forge a trail.
  const prev=s.previous;
  if(prev&&chaser&&Math.hypot(chaser.x-prev.x,chaser.z-prev.z)<.45) {
    for(const door of s.doors) {
      if(Math.abs(chaser.x-door.x)<1.3&&prev.z*door.side<1.5&&chaser.z*door.side>=1.5)door.crossed=s.clock;
    }
  }
  if(chaser){
    const last=s.previous??={x:0,z:0};last.x=chaser.x;last.z=chaser.z;
  }else s.previous=null;
}

export function pursuit(s,chaser) {
  if(!s?.kind)return null;
  if(s.kind==='panel')return {hold:true};
  if(s.kind==='drawing')return {alert:true};
  while(s.step<s.path.length) {
    const [x,z]=s.path[s.step];
    if(Math.hypot(chaser.x-x,chaser.z-z)>.06)return {x,z};
    s.step++;
  }
  return {hold:true};
}

export function visiblePrints(s,door) {
  if(door.crossed===null)return 0;
  const age=s.clock-door.crossed;
  return age<12?Math.min(5,1+Math.floor(age/.45)):0;
}
