// Bounded optional actions in Endless Workday. This stream never calls the
// layout, trait, ambient or scare generators. No stored world coordinates.
export const LENGTH=Object.freeze({copy:7,alert:4,lights:12,listen:2.4,breath:6});
const bit=Object.freeze({copy:1,alert:1,lights:2,listen:4,breath:4});
const known=kind=>typeof kind==='string'&&Object.hasOwn(LENGTH,kind);

export function blank(section) {
  return {v:1,section,used:0,kind:null,left:0};
}

export function normalise(raw,section,ended=false) {
  const s=blank(section);
  if(ended||!raw||raw.v!==1||raw.section!==section)return s;
  if(Number.isInteger(raw.used)&&raw.used>=0&&raw.used<=7)s.used=raw.used;
  if(!known(raw.kind)||!(s.used&bit[raw.kind])||!Number.isFinite(raw.left)||raw.left<=0)return s;
  return {...s,kind:raw.kind,left:Math.min(raw.left,LENGTH[raw.kind])};
}

export function interrupt(s) {
  if(s.kind==='listen')s.used&=~4;
  s.kind=null;s.left=0;
}

export function ready(s,kind) {
  return (kind==='copy'||kind==='lights'||kind==='listen')&&!s.kind&&!(s.used&bit[kind]);
}

export function start(s,kind) {
  if(!ready(s,kind))return false;
  s.used|=bit[kind];s.kind=kind;s.left=LENGTH[kind];return true;
}

export function advance(s,dt,{blocked=false,near=true}={}) {
  if(!s?.kind||blocked||!Number.isFinite(dt)||dt<=0)return false;
  if(s.kind==='listen'&&!near){interrupt(s);return true;}
  s.left=Math.max(0,s.left-dt);
  if(s.left>1e-6)return false;
  const next=s.kind==='copy'?'alert':s.kind==='listen'?'breath':null;
  s.kind=next;s.left=next?LENGTH[next]:0;
  return true;
}

// Same seed, section and generation always pick the same fixtures. The low
// bits of this private xorshift stream are never written back into the run.
function stream(layout) {
  let n=(layout.sectionSeed^0x676e6177)>>>0||0x6b75736b;
  return size=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)%size;};
}
export function fixtures(layout,lockers,clear){
  const rand=stream(layout),areas=layout.areas.slice();
  const offset=rand(areas.length);
  const sites=[],walls=[];
  // Only use solid walls and the existing clear branch spines. The models
  // don't extend the collision map or close off a hide / exit.
  for(const [cx,cz,width,depth] of layout.corridorWalls){
    if(width<1.2||depth>.4)continue;
    const side=Math.sign(cz);
    for(let x=cx-width/2+.62;x<=cx+width/2-.5;x+=.55){
      if(x<3||x>layout.corridorLength-3)continue;
      const z=cz-side*(depth*.5+.095);
      if(lockers.some(l=>Math.abs(l.x-x)<1.65))continue;
      if(!clear(layout.collisionRects,x,0,x,z-side*.58,.29))continue;
      walls.push({x,z,side,yaw:side>0?Math.PI:0});
    }
  }
  for(let i=0;i<areas.length&&sites.length<2;i++) {
    const a=areas[(offset+i)%areas.length],bx=a.nav.bx,dz=a.side*3.5;
    if(!clear(layout.collisionRects,bx,0,bx,dz))continue;
    let best=null,d=Infinity;
    for(const at of walls){
      if(sites.some(p=>Math.abs(p.x-at.x)<3.8))continue;
      const gap=Math.abs(at.x-bx);
      if(gap>=d)continue;
      if(clear(layout.collisionRects,at.x,0,bx,0)){best=at;d=gap;}
    }
    if(best)sites.push({...best,kind:sites.length?'lights':'copy',branch:[[best.x,0],[bx,0],[bx,dz]]});
  }
  if(lockers.length){
    const l=lockers[rand(lockers.length)];
    sites.push({kind:'listen',locker:l.id,x:l.x,z:l.slit[1]-l.side*.048,
      side:l.side,yaw:l.side>0?Math.PI:0});
  }
  return sites;
}

export function onPath(path,fraction,target) {
  let length=0;
  for(let i=1;i<path.length;i++)length+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
  let remaining=length*Math.min(1,Math.max(0,fraction));
  for(let i=1;i<path.length;i++){
    const dx=path[i][0]-path[i-1][0],dz=path[i][1]-path[i-1][1],leg=Math.hypot(dx,dz);
    if(leg>0&&(remaining<=leg||i===path.length-1)){
      target.x=path[i-1][0]+dx*remaining/leg;target.z=path[i-1][1]+dz*remaining/leg;
      return Math.atan2(-dx,-dz);
    }
    remaining-=leg;
  }
  target.x=path[0][0];target.z=path[0][1];return 0;
}
