import {textureId, isColorId} from './patterns.mjs';
// Coach Jump pyramid menu: the selector state machine. Pure, no DOM. Ids are persisted, never indexes.
export const LOOK_KEY = 'mbs-app-jump-look-v1';
export const CATS = ['music', 'coach', 'color'];
// Home slots: color = middle-left, coach = middle-right, music = bottom-centre.
const LAYOUT = {
  music: {left: 'color', right: 'coach', center: 'music'},
  coach: {left: 'color', right: 'music', center: 'coach'},   // coach moves down, music takes its vacated right slot
  color: {left: 'music', right: 'coach', center: 'color'},   // color moves down, music takes its vacated left slot
};
export const layout = active => LAYOUT[active] || LAYOUT.music;

const validEyes = n => Number.isInteger(n) && n >= 1 && n <= 5;
/** The first valid candidate wins, per field: saved look, then the saved round's Coach, then the fixed default. */
const firstIn = (ids, ...candidates) => candidates.find(c => ids.includes(c));

/**
 * catalog = {shapes: [ids], palettes: [ids], tracks: [ids] (may be empty until the soundtrack catalog loads)}
 * defaults = {shapeId, paletteId, eyes, trackId}
 */
export function initialState({saved, round, catalog, defaults}) {
  const s = saved && typeof saved === 'object' ? saved : {}, r = round && typeof round === 'object' ? round : {};
  return {
    active: 'music',
    shapeId: firstIn(catalog.shapes, s.shapeId, r.shapeId, defaults.shapeId) ?? catalog.shapes[0],
    paletteId: firstIn(catalog.palettes, s.paletteId, r.paletteId, defaults.paletteId) ?? catalog.palettes[0],
    eyes: [s.eyes, r.eyes, defaults.eyes].find(validEyes) ?? 2,
    // Tracks load later: until then keep the saved id so a slow catalog never wipes the choice (see fixTrack).
    trackId: catalog.tracks.length ? firstIn(catalog.tracks, s.trackId, defaults.trackId) ?? catalog.tracks[0] : (s.trackId || defaults.trackId),
  };
}
/** Once the soundtrack catalog arrives, make the track valid. */
export const fixTrack = (state, tracks, defaultTrack) =>
  !tracks.length || tracks.includes(state.trackId) ? state : {...state, trackId: tracks.includes(defaultTrack) ? defaultTrack : tracks[0]};

/** One category tap changes only which selector is active. */
export const pick = (state, category) => CATS.includes(category) && category !== state.active ? {...state, active: category} : state;

const FIELD = {coach: ['shapeId', 'shapes'], color: ['paletteId', 'palettes'], music: ['trackId', 'tracks']};
/** Previous/next (dir -1/+1): only the active category's value moves; wraps at the ends. */
export function step(state, dir, catalog) {
  const [field, list] = FIELD[state.active], ids = catalog[list];
  if (!ids.length) return state;
  const i = ids.indexOf(state[field]);
  const id = ids[i < 0 ? 0 : (i + dir + ids.length) % ids.length];
  if (field === 'paletteId' && state.custom) {
    const {body,trim} = state.custom;
    const pair = trim.colorId === body.colorId;
    return {...state, paletteId:id, custom: {...state.custom, body:{...body,colorId:id},
      trim:pair ? {...trim,colorId:id} : trim}};
  }
  return {...state, [field]: id};
}

export const toLook = s => ({v: 1, shapeId: s.shapeId, paletteId: s.paletteId, eyes: s.eyes, trackId: s.trackId});
export const CUSTOM_KEY = 'mbs-app-jump-custom-v1';
export const INPUT_KEY = 'mbs-app-jump-steering-v1';
export const FEATURES = Object.freeze({
  pupil: ['round','slit','diamond','star'],
  horns: ['none','curved','spiked','antlers'],
  ears: ['none','pointed','round','finned'],
  expression: ['quiet','grin','fangs','gasp'],
});
export const limited = (value,min,max,fallback) =>
  Number.isFinite(value) && value >= min && value <= max ? value : fallback;
export function customLook(raw, colorId = 0) {
  const x = raw?.v === 1 ? raw : {};
  const color = isColorId(colorId) ? colorId : 0;
  const part = p => ({colorId: isColorId(p?.colorId) ? p.colorId : color, textureId:textureId(p?.textureId)});
  const features = Object.fromEntries(Object.entries(FEATURES).map(([key,choices]) =>
    [key, choices.includes(x[key]) ? x[key] : choices[0]]));
  return {v:1, body:part(x.body), trim:part(x.trim), ...features,
    scale:limited(x.scale,.5,2,1), intensity:limited(x.intensity,0,1,.72)};
}
export function controls(raw) {
  const s = raw?.v === 1 ? raw : {};
  return {v:1, buttons:s.buttons === true, invert:s.invert === true,
    hand:['left','right'].includes(s.hand) ? s.hand : 'split',
    sensitivity:limited(s.sensitivity,.5,2,1), deadZone:limited(s.deadZone,0,8,0),
    neutral:limited(s.neutral,-80,80,0), angle:[0,90,180,270].includes(s.angle) ? s.angle : 0};
}
export function runConfig(s) {
  const run = {shapeId:s.shapeId,paletteId:s.paletteId,eyes:s.eyes,trackId:s.trackId};
  if (s.custom) {
    const copy = customLook(s.custom,s.paletteId);
    Object.freeze(copy.body);
    Object.freeze(copy.trim);
    run.custom = Object.freeze(copy);
  }
  if (s.controls) run.controls = Object.freeze(controls(s.controls));
  return Object.freeze(run);
}
export function lookKey(c) {
  return JSON.stringify([c.shapeId, c.paletteId, c.eyes, c.custom]);
}
export function localStore() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function readJson(store, key) { try { return JSON.parse(store.getItem(key)); } catch { return null; } }
export function saveLook(store, state) {
  try {
    store.setItem(LOOK_KEY, JSON.stringify(toLook(state)));
    if (state.custom) store.setItem(CUSTOM_KEY, JSON.stringify(customLook(state.custom,state.paletteId)));
    if (state.controls) store.setItem(INPUT_KEY, JSON.stringify(controls(state.controls)));
    return true;
  } catch { return false; } // still playable until the tab closes
}
