// Mini-computer stage for the ADHD app.
// SOURCE (verbatim copies, marked below): D:/myr5-work/coach-run-hud-1029 @ 16618a6109a6aefb48bf3fae1441f436c431d279
//   modules/rooms/reminders-computer.mjs  (Coach Reminders mini-computer; asset pod/rooms/console.glb, 9885132 bytes)
// Reused: MODEL_* constants, prepareCabinet (+ mirrored lower arrow, dimmable endpoints), makeCords, releaseObject. screenProjection/matrix3d dropped: the camera now looks straight at the glass.
// projection maths. NOT imported: Coach sign-in, reminder form, power toggle, key overlays, rotation (D04: alarm time is the only setting).
import * as THREE from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
// WEB PORT: bare imports -> vendored relative paths; model URL relative to this file; context-restore + visibility redraw (the scene is static: no render loop).

// ---- verbatim from reminders-computer.mjs ----
const MODEL_CENTER=new THREE.Vector3(0,.515,.10668);

const keyLive={prev:{value:1},next:{value:1}};
function prepareCabinet(root){
 root.traverse(node=>{if(!node.isMesh)return;for(const mat of [].concat(node.material||[])){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.uPrev=keyLive.prev;shader.uniforms.uNext=keyLive.next;
   shader.vertexShader='varying vec3 vCabinetPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCabinetPoint=position;');
   shader.fragmentShader='varying vec3 vCabinetPoint;\nuniform float uPrev;uniform float uNext;\nfloat cabinetLine(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    if(vCabinetPoint.x>.015&&vCabinetPoint.x<.245&&vCabinetPoint.y>.17&&vCabinetPoint.y<.37&&vCabinetPoint.z>.055){
     vec2 p=vCabinetPoint.xy;float d=1.;
     for(int i=0;i<2;i++){float y=.225+float(i)*.05;float m=i==0?1.:0.; // lower arrow (i=0) is mirrored: it bends down and ends pointing right
      float xa=mix(.145,.107,m),xb=mix(.107,.145,m),xh=mix(.119,.133,m);
      d=min(d,cabinetLine(p,vec2(xa,y+.016),vec2(xa,y)));
      d=min(d,cabinetLine(p,vec2(xa,y),vec2(xb,y)));
      d=min(d,cabinetLine(p,vec2(xb,y),vec2(xh,y+.012)));
      d=min(d,cabinetLine(p,vec2(xb,y),vec2(xh,y-.012)));
     }
     float ink=1.-smoothstep(.001,.0025,d);float grain=.0015*sin(p.y*5800.);
     float printMask=step(.075,p.x)*step(p.x,.235)*(step(.205,p.y)*step(p.y,.245)+step(.255,p.y)*step(p.y,.295));
     float live=p.y<.25?uNext:uPrev; // first/last tab: that key's arrow is visibly dimmed
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.009,.015)+grain,printMask);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.51,.27)*mix(.3,1.,live),ink);
    }`);
  };mat.customProgramCacheKey=()=>'reminders-icon-keycaps-v2';mat.needsUpdate=true;
 }});
}

function releaseObject(root){
 const geometries=new Set(),materials=new Set(),textures=new Set(),images=new Set();
 root?.traverse?.(node=>{
  if(node.geometry)geometries.add(node.geometry);
  for(const material of [].concat(node.material||[]))if(material){materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);}
 });
 for(const texture of textures){const image=texture.source?.data??texture.image;if(image&&typeof image.close==='function')images.add(image);texture.dispose();}
 for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();
 for(const image of images)try{image.close();}catch{}
}
function makeCords(scene){
 const colors=[0x52e4ff,0xff45d5,0xffc95c,0x9d78ff,0x52e4ff,0xff45d5,0xffc95c,0x4cc9e8,0xff6eac,0xa38aff,0xf3a765,0x53dfca,0x8cd6ff];
 const paths=[
  [[-.22,1.02,-.28],[-.35,.92,-.32],[-.4,.75,-.34],[-.31,.65,-.32],[-.29,.55,-.31],[-.39,.47,-.34],[-.37,.3,-.32],[-.29,.12,-.31]],
  [[.22,1,-.27],[.34,.9,-.32],[.4,.73,-.34],[.31,.63,-.32],[.29,.52,-.31],[.4,.43,-.34],[.37,.27,-.32],[.3,.08,-.31]],
  [[-.2,.83,-.32],[-.34,.78,-.35],[-.41,.67,-.36],[-.36,.59,-.34],[-.29,.64,-.32],[-.36,.72,-.34],[-.43,.63,-.36],[-.39,.48,-.34],[-.34,.23,-.31]],
  [[.2,.78,-.32],[.34,.73,-.35],[.42,.64,-.36],[.36,.55,-.34],[.29,.6,-.32],[.37,.69,-.34],[.44,.59,-.36],[.4,.42,-.34],[.34,.19,-.31]],
  [[-.3,.98,-.36],[-.43,.88,-.38],[-.42,.79,-.38],[-.32,.84,-.36],[-.26,.77,-.34],[-.42,.69,-.38],[-.44,.56,-.38],[-.33,.5,-.35]],
  [[.3,.96,-.36],[.43,.86,-.38],[.42,.77,-.38],[.32,.82,-.36],[.26,.74,-.34],[.43,.65,-.38],[.45,.51,-.38],[.34,.45,-.35]],
  [[-.48,1.08,-.42],[-.25,1.12,-.43],[0,1.06,-.44],[.24,1.12,-.43],[.48,1.04,-.42],[.4,.94,-.42],[.18,.98,-.43],[-.05,.93,-.43],[-.3,.99,-.42],[-.48,.9,-.42]],
  [[-.49,-.08,-.42],[-.28,-.14,-.43],[-.05,-.07,-.44],[.19,-.14,-.43],[.46,-.05,-.42],[.4,.05,-.42],[.16,-.01,-.43],[-.1,.06,-.43],[-.35,.01,-.42],[-.49,.12,-.42]],
  [[-.5,.74,-.45],[-.42,.98,-.46],[-.26,1.07,-.47],[-.15,.98,-.46],[-.3,.83,-.45],[-.45,.61,-.46],[-.43,.42,-.47],[-.25,.34,-.46],[-.14,.43,-.45],[-.35,.64,-.46],[-.5,.74,-.45]],
  [[.5,.71,-.45],[.42,.95,-.46],[.26,1.04,-.47],[.15,.95,-.46],[.3,.8,-.45],[.45,.58,-.46],[.43,.39,-.47],[.25,.31,-.46],[.14,.4,-.45],[.35,.61,-.46],[.5,.71,-.45]],
  [[-.48,1.03,-.5],[-.34,.94,-.51],[-.18,.82,-.52],[0,.66,-.52],[.18,.49,-.51],[.34,.31,-.51],[.49,.12,-.5]],
  [[.48,1.02,-.5],[.34,.91,-.51],[.18,.78,-.52],[0,.63,-.52],[-.18,.46,-.51],[-.34,.28,-.51],[-.49,.1,-.5]],
  [[-.52,.28,-.48],[-.36,.39,-.49],[-.18,.47,-.5],[0,.53,-.51],[.2,.61,-.5],[.38,.72,-.49],[.52,.86,-.48]]
 ];
 const radii=[.0032,.0038,.0028,.0034,.0026,.003,.0035,.0028,.0042,.003,.0028,.0036,.0034];
 if(paths.length!==colors.length||paths.length!==radii.length||radii.some(radius=>!Number.isFinite(radius)||radius<=0||radius>.01))throw new Error('Invalid Reminders cable layout.');
 for(let i=0;i<paths.length;i++){
  const points=paths[i].map(point=>new THREE.Vector3(...point));
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');
  const radius=radii[i];
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,48,radius,5,false),new THREE.MeshBasicMaterial({color:colors[i],transparent:true,opacity:.72,depthWrite:false}));
  mesh.renderOrder=-1;scene.add(mesh);
 }
}

// ---- end verbatim ----


// ---- CRT mount: straight-on camera, plain rects (no matrix3d) ----
// Model-space rects, measured from a straight-on render of console.glb (see tools notes in the lead's report).
export const GLASS = {x0: -.192, x1: .192, y0: .368, y1: .698, z: .115};   // inner edge of the black bezel
// The printed arrow centers are on a sloping keypad. Use each surface's
// depth, including the node's small X / Z translation, not a common plane.
const cap = (x,y,z,w) => ({x:x+.0002899319, y, z:z+.0002441406, w});
export const KEYS = {
 up:cap(-.044,.280,.140154,.062), down:cap(-.044,.235,.186850,.062),
 prev:cap(.126,.275,.132104,.143), next:cap(.126,.225,.186982,.143),
};
const WIDE = 31, LONG = 15, GAP = 3, MIN_HIT = 44;

// Summarize the transformed mesh ONCE, excluding the loose cables. Each slice
// uses its nearest z: this slightly overestimates the silhouette (safe on resize).
// Keep a compact xyz copy for toolbar clearance, tested only when size changes.
export function cabinetProfile(bounds, visit, count) {
 const bins = [], depth = Math.max(1e-6,bounds.max.z - bounds.min.z);
 const points = count ? new Float32Array(3*count) : [];
 let cursor = 0;
 visit(p => {
  const i = Math.floor((p.z - bounds.min.z) * 256 / depth);
  (bins[i] ??= new THREE.Box3()).expandByPoint(p);
  points[cursor++] = p.x; points[cursor++] = p.y; points[cursor++] = p.z;
 });
 return {...bounds, slices:bins.filter(Boolean), points};
}
function profile(model) {
 const bounds = new THREE.Box3().setFromObject(model,true), p = new THREE.Vector3();
 const meshes = [];
 let total = 0;
 model.traverse(node => {
  if (!node.isMesh) return;
  const attr = node.geometry.getAttribute('position');
  meshes.push({attr,matrix:node.matrixWorld}); total += attr.count;
 });
 return cabinetProfile(bounds, add => {
  for (const {attr,matrix} of meshes) for (let i = 0; i < attr.count; i++) {
   add(p.fromBufferAttribute(attr,i).applyMatrix4(matrix));
  }
 }, total);
}

function solve(width,height,bounds,gap,fov) {
 const f = height / (2 * Math.tan(THREE.MathUtils.degToRad(fov/2)));
 function fit(axis, extent) {
  const slope = (extent / 2 - gap) / f;
  // Intersect the two frustum inequalities over the measured silhouette.
  let lo = Infinity, hi = -Infinity;
  for (const {min,max} of bounds.slices || [bounds]) {
   lo = Math.min(lo,min[axis]-max.z*slope);
   hi = Math.max(hi,max[axis]+max.z*slope);
  }
  return {center:(lo+hi)/2, z:(hi-lo)/(2*slope)};
 }
 const x = fit('x',width), y = fit('y',height);
 const z = Math.max(x.z,y.z,bounds.max.z+.1);
 return {x:x.center, y:y.center, z, fov, f, gap, widthLimited:x.z>=y.z,
  near:.05, far:Math.max(12,z-bounds.min.z+1),
  glassScale:f/(z-GLASS.z), keyScale:f/(z-KEYS.up.z)};
}
function widestFit(width,height,bounds,gap) {
 const fit = fov => solve(width,height,bounds,gap,fov);
 const wide = fit(WIDE);
 if (!wide.widthLimited) return wide;
 const long = fit(LONG);
 if (long.widthLimited) return long;
 // Narrowest vertical FOV that still spans the full available width.
 let lo = LONG, hi = WIDE;
 for (let i=0; i<16; i++) {
  const mid = (lo+hi)/2;
  if (fit(mid).widthLimited) hi = mid; else lo = mid;
 }
 return fit(hi);
}
function toolbar(width,height,points,c) {
 let corner = Infinity, center = Infinity;
 for (let i=0; i<points.length; i+=3) {
  const scale = c.f/(c.z-points[i+2]);
  const y = height/2-(points[i+1]-c.y)*scale;
  if (y-48 >= corner && y-44 >= center) continue;
  const dx = Math.abs((points[i]-c.x)*scale);
  corner = Math.min(corner,Math.max(width/2-dx-53,y-48));
  center = Math.min(center,Math.max(dx-48,y-44));
 }
 return {paired:center>corner, clearance:Math.max(corner,center)};
}
export function framePlan(width,height,bounds) {
 if (!(width>2*GAP && height>2*GAP)) return null;
 const limit = Math.min(30,Math.min(width,height)/2-.5);
 for (let gap=GAP; gap<=limit; gap+=.5) {
  const c = widestFit(width,height,bounds,gap);
  if (width<320 || height<262 || !bounds.points) return c;
  const buttons = toolbar(width,height,bounds.points,c);
  if (buttons.clearance>=2) return {...c,...buttons};
 }
 return null; // Keep the expanded interface if no position clears the shell.
}

// Share an edge between the two rows, not a hit area. Each printed arrow is
// inside its own target even when two visible key centers are <44 px apart.
export function keyRects(width,height,plan) {
 const f = plan.f;
 const centers = Object.fromEntries(Object.entries(KEYS).map(([k,p]) => {
  const scale = f/(plan.z-p.z);
  return [k,{x:width/2+(p.x-plan.x)*scale, y:height/2-(p.y-plan.y)*scale, width:p.w*scale}];
 }));
 const result = {};
 const middle = Math.round((centers.up.x+centers.prev.x)/2);
 for (const [upper,lower] of [['up','down'],['prev','next']]) {
  const a = centers[upper], b = centers[lower];
  const split = Math.round((a.y+b.y)/2);
  const h = Math.max(MIN_HIT,Math.round(b.y-a.y));
  for (const k of [upper,lower]) {
   const c = centers[k], w = Math.max(MIN_HIT,Math.round(c.width));
   const x = Math.round(c.x-w/2);
   const left = upper === 'up' ? Math.min(middle-w,x) : Math.max(middle,x);
   result[k] = {x:left, y:k===upper ? split-h : split, w, h,
    inkX:c.x-left, inkY:c.y-(k===upper ? split-h : split)};
  }
 }
 return result;
}

const rect = (el, x, y, w, h) => Object.assign(el.style, {
 left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px'
});

// The same live CRT moves between the glass and the larger editing surface.
export async function mountComputer(stage, els, onLayout, signal) {
 const canvas = stage.querySelector('canvas'), panel = stage.parentElement;
 const screen = panel.closest('#stage');
 const viewport = window.visualViewport;
 let scene, camera, renderer, bounds, lost = false, disposed = false, raf = 0;
 let prevOk = true, nextOk = true, expanded = null, lastSize = '', mode = 'list';
 let fitted = null, measured = '';
 function layout() {
  raf = 0;
  if (disposed) return;
  if (screen && viewport) {
   rect(screen, viewport.offsetLeft, viewport.offsetTop, viewport.width, viewport.height);
   screen.classList.toggle('al-two-rows', screen.clientWidth - parseFloat(getComputedStyle(screen).paddingLeft) - parseFloat(getComputedStyle(screen).paddingRight) < 290);
  }
  const W = panel.clientWidth, H = panel.clientHeight;
  if (!W || !H) return;
  const flat = !bounds || lost;
  const size = W + 'x' + H;
  if (!flat && size !== measured) { fitted = framePlan(W,H,bounds); measured = size; }
  const plan = !flat && fitted;
  const glassW = plan ? plan.glassScale*(GLASS.x1-GLASS.x0) : 0;
  const glassH = plan ? plan.glassScale*(GLASS.y1-GLASS.y0) : 0;
  const tiny = glassW < 176 || glassH < 158;
  const forced = !plan || W < 320 || H < 262 || (mode === 'alarm' && glassW < 238) || (tiny && mode !== 'list');
  const auto = mode !== 'list' && (glassW < 320 || glassH < 275);
  const focus = !flat && (forced || (expanded ?? auto));
  const joined = flat || focus;
  panel.classList.toggle('flat', flat);
  panel.classList.toggle('joined', joined);
  panel.classList.toggle('low',joined && H < 332);
  panel.classList.toggle('expanded', focus);
  panel.classList.toggle('in-glass', !joined);
  screen?.classList.toggle('al-direct', !joined);
  screen?.classList.toggle('al-paired', !joined && plan.paired);
  if (!joined && plan.paired) screen?.style.setProperty('--al-center',panel.getBoundingClientRect().left - screen.getBoundingClientRect().left + W/2+'px');
  panel.classList.toggle('compact', !joined && glassH < 290);
  panel.classList.toggle('tiny', !joined && tiny);
  panel.classList.toggle('short', !joined && !tiny && glassH < 180);
  els.expand.hidden = flat || forced;
  els.expand.setAttribute('aria-pressed', String(focus));
  els.expand.setAttribute('aria-label', focus ? 'Return to cabinet' : 'Expand display');
  els.clock.hidden = joined || mode !== 'list';
  if (joined) {
   panel.classList.remove('micro');
   // Keep the old editor/flat gutters inside the stable safe stage, not around it.
   const insets = screen && getComputedStyle(screen);
   const top = Math.max(0,6-(parseFloat(insets?.paddingTop)||0));
   const bottom = Math.max(0,8-(parseFloat(insets?.paddingBottom)||0));
   const bar = top + (screen?.classList.contains('al-two-rows') ? 106 : 54);
   panel.style.setProperty('--toolbar-gap',top+'px');
   rect(els.crt, 0, bar, W, Math.max(1,H-bar-bottom));
  } else {
   rect(stage, 0, 0, W, H);
   const dpr = Math.min(devicePixelRatio || 1,1.5);
   if (size !== lastSize || renderer.getPixelRatio() !== dpr) {
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    renderer.setSize(W,H,false);
    // setSize floors fractional drawing-buffer dimensions while Three rounds
    // its viewport. Match the actual backing pixels on both axes.
    renderer.setViewport(0,0,canvas.width/dpr,canvas.height/dpr);
    lastSize = size;
   }
   camera.fov = plan.fov;
   camera.aspect = W / H; camera.near = plan.near; camera.far = plan.far;
   camera.position.set(plan.x, plan.y, plan.z);
   camera.updateProjectionMatrix(); camera.updateMatrixWorld();
   const p = new THREE.Vector3(GLASS.x0, GLASS.y1, GLASS.z).project(camera);
   const left = (p.x+1)*W/2, top = (1-p.y)*H/2;
   const keys = keyRects(W,H,plan);
   // On very short landscapes, leave the last few pixels of bezel clear for key taps.
   const usable = Math.min(glassH,keys.up.y-top-1,keys.prev.y-top-1);
   panel.classList.toggle('micro',usable < 90);
   rect(els.crt,left,top,glassW,usable);
   for (const [k,r] of Object.entries(keys)) {
    const button = els[k];
    rect(button,r.x,r.y,r.w,r.h);
    button.style.setProperty('--cap-x',r.inkX+'px');
    button.style.setProperty('--cap-y',r.inkY+'px');
    button.style.setProperty('--cap-height',Math.max(16,Math.min(r.h,plan.keyScale*.044))+'px');
   }
   keyLive.prev.value = +prevOk; keyLive.next.value = +nextOk;
   renderer.render(scene, camera);
  }
  onLayout?.({crt: {w: els.crt.clientWidth, h: els.crt.clientHeight}});
 }
 const schedule = () => { if (!disposed && !raf) raf = requestAnimationFrame(layout); };
 const resize = new ResizeObserver(schedule);
 resize.observe(panel);
 const onLost = e => { e.preventDefault(); lost = true; schedule(); };
 const onRestore = () => { lost = false; lastSize = ''; schedule(); };
 const onVis = () => { if (!document.hidden) schedule(); };
 canvas.addEventListener('webglcontextlost', onLost);
 canvas.addEventListener('webglcontextrestored', onRestore);
 document.addEventListener('visibilitychange', onVis);
 viewport?.addEventListener('resize', schedule);
 viewport?.addEventListener('scroll', schedule);
 els.expand.onclick = () => { expanded = !panel.classList.contains('expanded'); schedule(); };
 function release() {
  releaseObject(scene); renderer?.dispose(); renderer?.forceContextLoss();
  scene = renderer = bounds = null;
 }
 function dispose() {
  if (disposed) return;
  disposed = true;
  resize.disconnect(); cancelAnimationFrame(raf);
  screen?.classList.remove('al-paired','al-direct');
  screen?.style.removeProperty('--al-center');
  canvas.removeEventListener('webglcontextlost', onLost);
  canvas.removeEventListener('webglcontextrestored', onRestore);
  document.removeEventListener('visibilitychange', onVis);
  viewport?.removeEventListener('resize', schedule);
  viewport?.removeEventListener('scroll', schedule);
  els.expand.onclick = null;
  signal?.removeEventListener('abort', dispose);
  release();
 }
 signal?.addEventListener('abort', dispose, {once: true});
 layout(); // Flat layout remains fully usable while the model loads.
 try {
  const res = await fetch(new URL('./model/console.glb', import.meta.url), {signal});
  signal?.throwIfAborted();
  if (!res.ok) throw Error('Missing console');
  const bytes = await res.arrayBuffer();
  signal?.throwIfAborted();
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(url => { if (/^(?:data:|blob:)/i.test(url)) return url; throw new Error('external dependency'); });
  const parsed = (await new GLTFLoader(manager).parseAsync(bytes, '')).scene;
  if (disposed) { releaseObject(parsed); return {ok: false, dispose}; }
  scene = new THREE.Scene();
  prepareCabinet(parsed);
  const model = new THREE.Group();
  model.position.copy(MODEL_CENTER); parsed.position.sub(MODEL_CENTER); model.add(parsed); scene.add(model);
  bounds = profile(model);
  makeCords(scene);
  renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'low-power'});
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setClearColor(0, 0);
  scene.add(new THREE.HemisphereLight(0xe8f8ff, 0x241532, 2.1));
  const key = new THREE.DirectionalLight(0xffedcf, 2.5); key.position.set(-1.5, 2, 2.5); scene.add(key);
  camera = new THREE.PerspectiveCamera(WIDE, 1, .05, 12);
  layout();
 } catch (error) {
  if (!disposed) { console.warn('3D computer unavailable', error); release(); layout(); }
 }
 return {ok: !!renderer, dispose,
  setMode(value) {
   if (mode === value) return;
   mode = value; expanded = null; schedule();
  },
  focusInput() {
   if (panel.classList.contains('compact')) { expanded = true; schedule(); }
  },
  setKeys(prev, next) {
  if (prev === prevOk && next === nextOk) return;
  prevOk = prev; nextOk = next; schedule();
 }};
}
