// Shared 34×40 flight painter. Geometry and collision remain in engine.mjs.
import {MOTIFS,isColorId,textureId,swatch} from '../../apps/jump/patterns.mjs';
import {defaultLabel,cleanLabel,paintLabel,ICONS,SHAPES,FONTS,PATTERNS,TEMPLATES} from '../../tv/channels/fuel-label.mjs';
export {MOTIFS,ICONS,SHAPES,FONTS,PATTERNS};
export const LOOK_KEY='nitro-fuel-look-v1';
const STUDIO_KEY='mbs-fuel-studio-v1';
// Mirror the 24 roster primary colors, not the 71 silhouettes. A parity test checks every tuple.
export const COLORS=[
  ['Original MYR5','#7946aa'],
  ['Verdant','#3f7448'],
  ['Mycelial','#d5c7ae'],
  ['Chitin','#4f263d'],
  ['Reptilian','#5f7a3f'],
  ['Abyssal','#132a42'],
  ['Coral','#e46867'],
  ['Skeletal','#d8d0af'],
  ['Spectral','#8ed9cd'],
  ['Infernal','#7b211e'],
  ['Celestial','#e6dca4'],
  ['Voidborn','#16101f'],
  ['Eldritch','#6b426c'],
  ['Stone Golem','#6f7068'],
  ['Crystal','#896bc2'],
  ['Magma','#4a1713'],
  ['Glacial','#93c9df'],
  ['Stormcharged','#48536e'],
  ['Clockwork Robot','#9a6a37'],
  ['Neon Synth','#251d54'],
  ['Fluffy','#d6a987'],
  ['Jelly','#a7ec69'],
  ['Baby','#efb398'],
  ['Mortal','#b9856f'],
];
const hex=x=>typeof x==='string' && /^#[\da-f]{6}$/i.test(x);
const bounded=(s,n)=>typeof s==='string' && s.length<=n && !/[\x00-\x1f<>]/.test(s);
export const defaults=()=>({v:1,body:{colorId:6,textureId:null},lid:'#baff33',trim:'#24142c',
  label:smallLabel({...defaultLabel(),title:'FUEL'})});
function smallLabel(raw) {
  const {version,template,primary,secondary,ink,pattern,font,icon,shape,title,subtitle}=cleanLabel(raw);
  const safe=(s,n)=>Array.from(s.replace(/[\x00-\x1f<>]/g,' ').trim()).slice(0,n).join('');
  return {version,template,primary,secondary,ink,pattern,font,icon,shape,title:safe(title,12),subtitle:safe(subtitle,22)};
}
export function validated(raw) {
  if(!raw || raw.v!==1 || !isColorId(raw.body?.colorId) || !('textureId' in raw.body) || !hex(raw.lid) || !hex(raw.trim)) return null;
  const l=raw.label;
  if(!l || l.version!==1 || l.artData || !hex(l.primary) || !hex(l.secondary) || !hex(l.ink) ||
    typeof l.template!=='string' || !Object.hasOwn(TEMPLATES,l.template) || !SHAPES.includes(l.shape) || !FONTS.includes(l.font) ||
    !ICONS.includes(l.icon) || !PATTERNS.includes(l.pattern) || !bounded(l.title,24) || !bounded(l.subtitle,44)) return null;
  return {v:1,body:{colorId:raw.body.colorId,textureId:textureId(raw.body.textureId)},lid:raw.lid,trim:raw.trim,label:smallLabel(l)};
}
function read(store,key,limit) {
  try {
    const raw=(store ?? globalThis.localStorage).getItem(key);
    return raw && raw.length<=limit ? JSON.parse(raw) : null;
  } catch { return null; }
}
let useClassic=false;
export function readLook(store) {
  try {
    if(useClassic && !store)throw Error();
    const raw=(store ?? globalThis.localStorage).getItem(LOOK_KEY);
    if(raw===null)return {look:null,message:''};
    const look=raw.length<=1200 && validated(JSON.parse(raw));
    if(look)return {look,message:''};
  } catch {}
  return {look:null,message:'Saved design unavailable. Using the classic tub.'};
}
export const loadLook=store=>readLook(store).look;
export function saveLook(raw,store) {
  const look=validated(raw);
  if(raw!==null && !look)return false;
  try {
    const target=store ?? globalThis.localStorage;
    if(look)target.setItem(LOOK_KEY,JSON.stringify(look));
    else target.removeItem(LOOK_KEY);
    if(!store)useClassic=false;
    return true;
  } catch { if(!store)useClassic=true;return false; }
}
// Explicit button only. Copy bounded visual metadata, never artwork, words or recipe data.
export function studioLabel(store) {
  const draft=read(store,STUDIO_KEY,390000), l=draft?.label;
  if(draft?.version!==1 || l?.version!==1 || !hex(l.primary) || !hex(l.secondary) || !hex(l.ink))return null;
  try { return smallLabel({...l,artData:''}); } catch { return null; }
}
function luminance(color) {
  const [r,g,b]=color.slice(1).match(/../g).map(pair=>{
    const v=parseInt(pair,16)/255;
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b;
}
export const inkFor=color=>luminance(color)>.179?'#000000':'#ffffff';
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
export const tiltFor=v=>Math.max(-.2,Math.min(.3,v/1300));
export function bakeTub(raw) {
  const look=validated(raw);
  if(!look)return null;
  const {body,lid,trim,label}=look;
  const primary=COLORS[body.colorId][1], ink=inkFor(label.primary);
  const tile=swatch(body.textureId,primary,.92);
  const art=canvas(800,400);
  paintLabel(art,{...label,ink},label.title||'FUEL',null);
  const layer=canvas(34*6,40*6), g=layer.getContext('2d');
  g.scale(6,6);
  g.fillStyle=trim;g.fillRect(0,0,34,40);
  g.fillStyle=primary;g.fillRect(2,2,30,36);
  if(tile)g.drawImage(tile.canvas,2,2,30,36);
  g.fillStyle='#1d1231c9';g.fillRect(5,2,24,25);
  // The full studio label is shown in the editor. For the tiny in-game print
  // keep its outline and pattern, with a high-contrast stamp and short title.
  g.fillStyle=label.primary;g.fillRect(2,27,30,11);
  g.drawImage(art,2,26,30,13);
  g.fillStyle=label.primary;g.fillRect(3,28,28,9);
  const icon=label.icon!=='none';
  if(icon){
    // Reuse the studio emblem on solid paper so gradients cannot hide it.
    const stamp=canvas(800,400);
    paintLabel(stamp,{...label,ink,shape:'wrap',pattern:'solid'},'FUEL',null);
    g.drawImage(stamp,66,136,148,148,3.5,29,7,7);
  }
  g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
  const family={bold:'Arial',sport:'Impact',serif:'Georgia',mono:'monospace'}[label.font];
  g.font='900 7px '+family;
  g.fillText(label.title||'FUEL',icon?20.5:17,32.8,icon?19:27);
  return {layer,lid,art};
}
export function paintTub(ctx,baked,x,y,tilt,powder,accent) {
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
  ctx.fillStyle='#0009';ctx.fillRect(-14,-16,34,40);
  if(baked)ctx.drawImage(baked.layer,-17,-19,34,40);
  else {
    ctx.fillStyle='#120826';ctx.fillRect(-17,-19,34,40);
    ctx.fillStyle='#eee4ff';ctx.fillRect(-15,-17,30,36);
    ctx.fillStyle='#291044';ctx.fillRect(-12,-17,24,25);
  }
  const fill=Math.min(25,powder*3.8);
  ctx.fillStyle=accent;ctx.fillRect(-12,8-fill,24,fill);
  if(!baked){ctx.fillStyle='#692ca7';ctx.fillRect(-15,8,30,11);}
  ctx.fillStyle=baked?.lid||'#b5ff23';ctx.fillRect(-18,-21,6,6);ctx.fillRect(12,-21,6,6);
  if(!baked){ctx.fillStyle='#fff';ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.fillText('FUEL',0,17);}
  ctx.restore();
}
