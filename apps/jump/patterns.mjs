// 2D paper adaptation of the public Coach samplers in R122 creature/source/creator/material-patterns.ts.
// The R123 free set is deliberately explicit. Other numeric IDs and unknown site motifs resolve to plain.
export const MOTIFS = Object.freeze([
  [null, 'Plain'], [40, 'Speckled'], [42, 'Fine Stripe'], [44, 'Holey'], [47, 'Graph Paper'],
  ['site:crater', 'Moon craters'], ['site:checker', 'Checkerboard'], ['site:bolt', 'Cutout lightning'],
].map(Object.freeze));
export const textureId = id => MOTIFS.some(([key]) => key === id) ? id : null;
export const isColorId = id => Number.isInteger(id) && id >= 0 && id < 24;

const fract = x => x - Math.floor(x);
const clamp = x => Math.max(0, Math.min(1, x));
const hash = (x,y) => fract(Math.sin(x*127.1 + y*311.7) * 43758.5453);
const triangle = x => 1 - Math.abs(fract(x)*2 - 1);
const smooth = (a,b,x) => {
  const t = clamp((x-a)/(b-a));
  return t*t*(3-2*t);
};
function nearest(x,y) {
  let d = Infinity;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const u = Math.floor(x)+i, v = Math.floor(y)+j;
    d = Math.min(d, Math.hypot(x-(u+.18+.64*hash(u,v)), y-(v+.18+.64*hash(v,u+19))));
  }
  return d;
}
export function sample(id, x, y) {
  x = fract(x); y = fract(y);
  let height = .5, tint = .5, glow = 0, rough = .8;
  switch (id) {
    case 40: {
      const g = Math.sin(x*167.3 + Math.sin(y*43)*1.7) * Math.sin(y*151.7 + Math.sin(x*37))*.5 + .5;
      const d = nearest(x*19, y*17), dimple = 1-smooth(.06,.24,d), nap = smooth(.16,.39,d);
      const fiber = Math.sin(x*91+Math.sin(y*48))*Math.sin(y*79+Math.sin(x*43));
      height = .46+.035*g-.14*dimple+.06*nap+.012*fiber;
      tint = .54+.04*g-.27*dimple+.13*nap+.025*fiber;
      rough = .97-.025*nap;
      break;
    }
    case 42: {
      const strand = triangle((x*8+y*1.7)*5), twist = triangle((x*8-y*1.7)*2);
      height = .27+.47*strand+.13*twist;
      tint = .16+.74*strand;
      rough = .91-.08*strand;
      break;
    }
    case 44: {
      const cell = smooth(.06,.37,nearest(x*12,y*12));
      const chip = hash(Math.floor(x*12),Math.floor(y*12)) > .74 ? cell : 0;
      height = .34+.4*cell-.24*chip;
      tint = .19+.62*cell-.18*chip;
      rough = .97;
      break;
    }
    case 47: {
      const line = v => 1-smooth(.31,.62,Math.abs(fract(v*22)-.5));
      const v = line(x), h = line(y), crossing = v*h;
      height = .41+.12*v+.12*h+.13*crossing;
      tint = .26+.27*v+.27*h;
      rough = .95-.08*crossing;
      break;
    }
    case 'site:crater': {
      const radius = Math.min(Math.hypot(x-.37,y-.4)/.3, Math.hypot(x-.78,y-.78)/.15);
      height = .22 + .58*smooth(.6,.86,radius) - .34*smooth(.86,1,radius);
      tint = height;
      break;
    }
    case 'site:checker':
      tint = (Math.floor(x*4)+Math.floor(y*4)) % 2 ? .78 : .23;
      break;
    case 'site:bolt': {
      const q = y < .53 ? x + .74*y : x+.74*y-.22;
      if (y>.08 && y<.92 && q>.55 && q<.79) { tint = .95; glow = .35; height = .68; }
      break;
    }
  }
  return {height, tint: clamp(tint), glow, rough};
}

// Never sample during animation. Both games bake only at edit / initialization time.
// Limit the working set to 12 tiles (432 KiB RGBA) including both paper regions.
const tiles = new Map();
const SIDE = 96;
export function swatch(id, hex, strength = 1) {
  if (!textureId(id) || !/^#[a-f0-9]{6}$/i.test(hex) || !Number.isFinite(strength) || strength <= 0) return null;
  const key = [id, hex, clamp(strength)].join('/');
  if (tiles.has(key)) return tiles.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext('2d'), pixels = ctx.createImageData(SIDE,SIDE);
  const base = hex.slice(1).match(/../g).map(v => parseInt(v,16));
  for (let y = 0; y < SIDE; y++) {
    let last = .5;
    for (let x = 0; x < SIDE; x++) {
      const p = (y*SIDE+x)*4, s = sample(id,(x+.5)/SIDE,(y+.5)/SIDE);
      const light = clamp(strength) * ((s.tint-.5)*1.4 + s.glow*.35 + (s.height-last)*(1-.5*s.rough));
      last = s.height;
      for (let c = 0; c < 3; c++) pixels.data[p+c] = base[c]+light*(light>0 ? 255-base[c] : base[c]);
      pixels.data[p+3] = 255;
    }
  }
  ctx.putImageData(pixels,0,0);
  if (tiles.size >= 12) tiles.delete(tiles.keys().next().value);
  const result = {canvas, url: canvas.toDataURL()};
  tiles.set(key, result);
  return result;
}
