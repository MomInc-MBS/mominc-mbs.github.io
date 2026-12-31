// The roster owns the body outlines and eyes. Only validated color and texture choices
// can enter SVG below. Keep the TV and classic paper batches pixel-identical.
import {PAPER_SHAPES, PAPER_PALETTES, renderPaperCoach} from '../../tv/channels/girlfriend-roster.js';
import {customLook} from './selector.mjs';
import {swatch} from './patterns.mjs';

const ink = '#351344';
const horns = {
  curved:'M1 -2 Q4 -3 3.6 -5.2 Q6.2 -1.6 2.1 -.85Z',
  spiked:'M.2 -1.6 L2 -5.8 2.4 -2 4.5 -4.2 3.1 -.95Z',
  antlers:'M1 -1.5 L1.7 -3 1.5 -4.3 2.3 -4 2.6 -5.6 3.1 -5.1 2.9 -3.35 4.6 -4.2 4.4 -3.2 2.7 -2.45 2.25 -1.1Z',
};
const ears = {
  pointed:'M2.1 -.5 L5.6 -1.7 Q4.5 1.6 2.1 1.2Z',
  round:'M2 -.3 C5 -4 6 2.5 2 1.5Z',
  finned:'M1.9 -.7 L5.5 -2.1 4.8 -.6 5.3 .6 4.4 .85 4.6 2 2.1 .8Z',
};
const mouths = {
  grin:'M-1.8 2.42 Q0 2.96 1.8 2.42 Q.5 4.55 -1.8 2.42Z',
  fangs:'M-1.8 2.4 L-1 4 -.65 2.85 .65 2.85 1 4 1.8 2.4 Q0 2.65 -1.8 2.4Z',
  gasp:'M0 2.38 A.73 .95 0 1 1 -.01 2.38Z',
};
const pupils = {
  slit:'M0 -.88 Q.62 0 0 .88 Q-.62 0 0 -.88Z',
  diamond:'M0 -.7 L.56 0 0 .7 -.56 0Z',
  star:'M0 -.78 .23 -.27 .77 -.21 .36 .12 .48 .72 0 .42 -.48 .72 -.36 .12 -.77 -.21 -.23 -.27Z',
};
function face(shape,options,trim) {
  const {x,y,r} = shape.eye;
  // Confine the extras to the 200 by 240 paper sheet even on edge-set eyes.
  const unit = Math.min(Math.max(4,r), x/6,(200-x)/6, y/6,(240-y)/4.4);
  const parts = [];
  for (const side of [-1,1]) {
    for (const path of [horns[options.horns], ears[options.ears]]) {
      if (path) parts.push(`<path transform="scale(${side} 1)" fill="${trim.accent}" d="${path}"/>`);
    }
  }
  if (mouths[options.expression]) parts.push(`<path fill="#fff8eb" d="${mouths[options.expression]}"/>`);
  return parts.length ? `<g transform="translate(${x} ${y}) scale(${unit})" stroke="${ink}" stroke-width=".29" stroke-linejoin="round">${parts.join('')}</g>` : '';
}

export function trollArt(batch,scope='paper') {
  if (!batch.custom) return renderPaperCoach(batch);
  const options = customLook(batch.custom,batch.paletteId);
  const shape = PAPER_SHAPES.find(s => s.id === batch.shapeId) || PAPER_SHAPES[0];
  const body = PAPER_PALETTES[options.body.colorId], trim = PAPER_PALETTES[options.trim.colorId];
  let svg = renderPaperCoach({...batch,paletteId:body.id});
  if (options.pupil !== 'round') {
    svg = svg.replace(/(<g class="paper-eye"><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"[^>]*\/>)<circle[^>]*\/>/g,
      (_,whole,x,y,r) => whole+`<path fill="${ink}" transform="translate(${x} ${y}) scale(${r})" d="${pupils[options.pupil]}"/>`);
  }
  const defs = new Map();
  function fill(kind,base,part) {
    if (defs.has(kind)) return defs.get(kind).fill;
    const tile = swatch(part.textureId,base,options.intensity);
    if (!tile) return base;
    const size = (typeof part.textureId === 'string' ? 44 : 156)*options.scale;
    const id = 'jm-'+(scope === 'sheet' ? 'sheet' : 'paper')+'-'+kind;
    const pattern = `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="${base}"/><image width="${size}" height="${size}" href="${tile.url}"/></pattern>`;
    defs.set(kind,{fill:`url(#${id})`,pattern});
    return defs.get(kind).fill;
  }
  svg = svg.replace(/(<path class="paper-region paper-(\w+)"[^>]*? fill=")#[\da-fA-F]{6}"/g,
    (_,start,region) => {
      const paint = region === 'collar' ? fill('collar',trim.accent,options.trim)
        : ['feet','arms'].includes(region) ? fill('trim',trim.secondary,options.trim)
        : fill('body',body.primary,options.body);
      return start+paint+'"';
    });
  if (trim.id !== body.id) {
    svg = svg.replace(/(<path class="paper-cut"[^>]*? fill=")#[\da-fA-F]{6}"/g,(_,begin)=>begin+trim.accent+'"');
  }
  svg = svg.replace('<g class="paper-eye">',face(shape,options,trim)+'<g class="paper-eye">');
  return defs.size ? '<defs>'+[...defs.values()].map(x=>x.pattern).join('')+'</defs>'+svg : svg;
}
