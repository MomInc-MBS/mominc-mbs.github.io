// Coach Jump pyramid menu view: six real <button>s laid out 1-2-3 on the paper food pyramid of the game's level-1 desk.
// DOM only. State and rules live in selector.mjs; this file draws a state and reports taps.
import {PAPER_SHAPES,PAPER_PALETTES} from '/tv/channels/girlfriend-roster.js';
import {layout,lookKey,customLook,controls,FEATURES} from './selector.mjs';
import {MOTIFS} from './patterns.mjs';
import {trollArt} from './troll-art.mjs';
import {calibrate} from '/arcade/pyramid-jump/tilt.mjs';

const EDGE = '#624848', SHADOW = '#49334b66';
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
/** Port of cut() in game.mjs: a slightly uneven scissor-cut rectangle, in game units, deterministic per seed. */
function cutPoints(w, h, seed, j = .5) {
  const n = Math.max(2, Math.round(w / 20)), J = i => (hash(seed * 7 + i) - .5) * 2 * j, pts = [];
  for (let i = 0; i <= n; i++) pts.push([-w / 2 + w * i / n + J(i), -h / 2 + J(i + 50)]);
  pts.push([w / 2 + J(90), J(91)]);
  for (let i = n; i >= 0; i--) pts.push([-w / 2 + w * i / n + J(i + 100), h / 2 + J(i + 150)]);
  pts.push([-w / 2 + J(190), J(191)]);
  return pts.map(([x, y]) => `${(x + w / 2).toFixed(2)},${(y + h / 2).toFixed(2)}`).join(' ');
}
const sheet = (w, h, seed, fill, shadow = 1) => {
  const pts = cutPoints(w, h, seed);
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><polygon points="${pts}" fill="${SHADOW}" transform="translate(${shadow} ${shadow})"/><polygon points="${pts}" fill="${fill}" stroke="${EDGE}" stroke-width=".5"/></svg>`;
};

// Free-standing stepped pyramid in the game's 150 : 105 : 60 tier ratio, each tier hugging its tiles. Unit = var(--u) = 1% of the play-area
// width (base tier 88 units). Origin = top-left of the 88 x 72 box. Cut-paper look = cut() of game.mjs, colours/edge/shadow as pyramidDesk().
// [left, top, w, h, seed, fill]
const TIERS = [[0, 45, 88, 26, 20, '#cdbb8a'], [13.2, 22, 61.6, 25, 21, '#d9c590'], [26.4, 5, 35.2, 19, 22, '#e8d28a']];
const SLOT = {go: [30, 1.5], ml: [19, 25.5], mr: [45, 25.5], bl: [6, 49], bc: [32, 49], br: [58, 49]};
// Each tile keeps its own colour and cut shape; only its slot changes.
const TILES = {
  go: {w: 28, h: 17.5, seed: 8, fill: '#2d2a4e', shadow: 1},
  color: {w: 24, h: 18, seed: -62, fill: '#f4978e'},
  coach: {w: 24, h: 18, seed: -34, fill: '#c9a7eb'},
  music: {w: 24, h: 18, seed: -16, fill: '#f4d35e'},
  prev: {w: 24, h: 18, seed: -46, fill: '#7fcf5a'},
  next: {w: 24, h: 18, seed: 14, fill: '#4fd1c5'},
};
const ICON = {
  color: '<circle cx="8.5" cy="9" r="5.5" fill="#e0455d"/><circle cx="15.5" cy="9" r="5.5" fill="#3d8be0"/><circle cx="12" cy="15" r="5.5" fill="#f6df4a"/>',
  coach: '<path fill="#fff4dc" d="M12 2.5 16.2 10.5 15 14.5 17.5 21.5H6.5L9 14.5 7.8 10.5Z"/><circle cx="12" cy="9" r="1.4" fill="#2d2a4e"/>',
  music: '<path fill="#fff4dc" d="M9 18.5a3 3 0 1 1-1.5-2.6V5.5l11-2.3v12.3a3 3 0 1 1-1.5-2.6V6.9L9 8.5Z"/>',
  prev: '<path fill="#fff4dc" d="M16.5 4 6.5 12l10 8Z"/>',
  next: '<path fill="#fff4dc" d="M7.5 4l10 8-10 8Z"/>',
};
const icon = (name, extra = '') => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[name]}${extra}</svg>`;
const SLASH = '<path class="fillnone" d="M3 3 21 21" stroke="#c0283f" stroke-width="2.4"/>';
const preview = batch => `<span class="jm-preview"><svg viewBox="0 0 200 240" aria-hidden="true" focusable="false">${trollArt(batch)}</svg></span>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

export function createMenu(parent, {onGo, onPick, onStep, onToggle, onSave}) {
  const lab = document.createElement('div');
  lab.className = 'jm-lab';
  lab.innerHTML = `<div class="jl-scene" aria-hidden="true"><div class="jl-wall"></div><div class="jl-trim"></div>
<div class="jl-poster">CARED FOR.<br>CORRECTED.<br>PROVIDED FOR.</div><div class="jl-chair"></div>
<img class="jl-doctor" src="/tv/assets/drgf-paper-character.svg" alt="" decoding="async"><div class="jl-bench-back"></div><div class="jl-belt"></div><div class="jl-bench-front"></div></div>
<div class="jm-pyr" role="group" aria-label="Space Troll Jump menu"></div>`;
  const pyr = lab.querySelector('.jm-pyr');
  const tiers = [];
  for (const [l, t, w, h, seed, fill] of TIERS) {
    const d = document.createElement('div');
    d.className = 'jm-tier';
    d.style.cssText = `left:calc(${l}*var(--u));top:calc(${t}*var(--u));width:calc(${w}*var(--u));height:calc(${h}*var(--u))`;
    d.innerHTML = sheet(w, h, seed, fill);
    pyr.append(d); tiers.push(d);
  }
  const tiles = {};
  for (const [id, t] of Object.entries(TILES)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `jm-tile is-${id}`; b.dataset.id = id;
    b.style.width = `calc(${t.w}*var(--u))`; b.style.height = `calc(${t.h}*var(--u))`;
    b.innerHTML = `<span class="jm-sheet" style="inset:0">${sheet(t.w, t.h, t.seed, t.fill, t.shadow ?? .7)}</span><span class="jm-face"></span>`;
    pyr.append(b); tiles[id] = {el: b, face: b.querySelector('.jm-face'), key: ''};
  }
  // Delegated and registered once for the life of the menu.
  let locked = false;
  pyr.addEventListener('click', e => {
    const b = e.target.closest?.('.jm-tile');
    if (!b || locked) return;
    const id = b.dataset.id;
    if (id === 'go') onGo(); else if (id === 'prev') onStep(-1); else if (id === 'next') onStep(1);
    else if (b.classList.contains('is-center')) { if (id === 'music') onToggle(); } else onPick(id);
  });
  const bar = document.createElement('div');
  bar.className = 'jm-tools';
  bar.innerHTML = '<button type="button" class="jm-custom">Customize</button><button type="button" class="jm-input">Steering</button>';
  const status = document.createElement('span');
  status.className = 'jm-status'; status.setAttribute('role','status');
  lab.append(bar,status);
  parent.append(lab);
  const dialog = document.createElement('dialog');
  dialog.className = 'jm-sheet-editor';
  dialog.setAttribute('aria-labelledby','jm-editor-title');
  parent.append(dialog);
  let latest, session;
  function open(input) {
    if (locked || dialog.open) return;
    session = new AbortController();
    configure(dialog,latest,input,session.signal,changes => {
      status.textContent = onSave(changes) ? '' : 'Storage unavailable. Kept in this tab.';
    });
    dialog.showModal();
  }
  bar.querySelector('.jm-custom').onclick = () => open(false);
  bar.querySelector('.jm-input').onclick = () => open(true);
  dialog.onclose = () => { session?.abort(); dialog.replaceChildren(); };

  const setSlot = (id, slot) => { const [x, y] = SLOT[slot]; tiles[id].el.style.setProperty('--x', x); tiles[id].el.style.setProperty('--y', y); };
  const paint = (id, html, key) => { if (tiles[id].key !== key) { tiles[id].key = key; tiles[id].face.innerHTML = html; } };

  return {
    el: lab,
    editing: () => dialog.open,
    dispose: () => { session?.abort(); dialog.close(); dialog.remove(); },
    pyr,
    baseTier: tiers[0],
    /** info = {shapeLabel, paletteName, trackTitle, musicOn, hasTracks} */
    render(state, info) {
      const s = layout(state.active), a = state.active;
      setSlot('go', 'go'); setSlot('prev', 'bl'); setSlot('next', 'br');
      setSlot(s.left, 'ml'); setSlot(s.right, 'mr'); setSlot(s.center, 'bc');
      latest = state;
      const batch = state, bk = lookKey(batch);
      for (const id of ['color', 'coach', 'music']) tiles[id].el.classList.toggle('is-center', s.center === id);
      const live = !!(info.musicOn && info.hasTracks);
      tiles.music.el.classList.toggle('is-off', !live);
      paint('go', '<span class="jm-go">&#9654; GO</span>', 'go');
      paint('prev', icon('prev'), 'prev'); paint('next', icon('next'), 'next');
      if (tiles.color.key !== (a==='color' ? 'p'+bk : 'i')) paint('color', a==='color' ? preview(batch) : icon('color'), a==='color' ? 'p'+bk : 'i');
      if (tiles.coach.key !== (a==='coach' ? 'p'+bk : 'i')) paint('coach', a==='coach' ? preview(batch) : icon('coach'), a==='coach' ? 'p'+bk : 'i');
      paint('music', icon('music', live ? '' : SLASH) + (s.center === 'music' ? `<span class="jm-title">${esc(info.hasTracks ? info.trackTitle : 'No music')}</span>` : ''),
        `${live}:${s.center === 'music' ? info.trackTitle : ''}`);
      const what = a === 'color' ? 'color' : a === 'coach' ? 'Space Troll' : 'song';
      const label = {
        go: 'Go: start jumping with this Space Troll, these colors and this song',
        prev: `Previous ${what}`,
        next: `Next ${what}`,
        color: s.center === 'color' ? `Colors: ${info.paletteName}. Use the arrows to change` : 'Choose colors',
        coach: s.center === 'coach' ? `Space Troll: ${info.shapeLabel}. Use the arrows to change` : 'Choose Space Troll shape',
        music: s.center === 'music' ? `Music: ${info.hasTracks ? info.trackTitle : 'unavailable'}. ${live ? 'Tap to turn music off' : 'Tap to turn music on'}` : 'Choose music',
      };
      for (const id of Object.keys(tiles)) tiles[id].el.setAttribute('aria-label', label[id]);
    },
    /** Inert controls during the game-start transition. */
    lock(v) { locked = v; lab.inert = v; },
    press(v) { tiles.go.el.classList.toggle('is-pressed', v); },
  };
}

const node = (tag, text = '') => Object.assign(document.createElement(tag), {textContent:text});
function button(text, action) {
  const b = node('button',text);
  b.type = 'button'; b.onclick = action;
  return b;
}

// Native selects and range controls keep the sheet keyboard and screen-reader friendly.
// Changes stay in the draft until Save. Closing the dialog discards any calibration.
function configure(dialog,state,input,signal,save) {
  const title = node('h2',input?'Steering':'Customize');
  title.id = 'jm-editor-title';
  const preview = node('div'), fields = node('div'), footer = node('div');
  preview.className = 'jm-proof';
  fields.className = 'jm-fields'; footer.className = 'jm-actions';
  const note = node('p',input ? 'Lean or use ← and →. Buttons also appear if motion is unavailable.'
    : '2D paper patterns · Lock a choice before shuffling.');
  const status = node('p'); status.setAttribute('role','status');
  const list = [];
  function field(id,label,value,choices,range) {
    const row = node('div'), tag = node('label',label);
    row.className = 'jm-field';
    const control = node(choices?'select':'input');
    control.id = 'jm-'+id; tag.htmlFor = control.id;
    const item = {id,control,choices,range};
    if (choices) {
      for (const [key,name] of choices) {
        const option = node('option',name);
        option.value = key ?? '';
        control.append(option);
      }
      control.value = value ?? '';
    } else {
      const [min,max,step] = range;
      Object.assign(control,{type:'range',min,max,step,value});
      item.output = node('output');
      tag.append(item.output);
    }
    row.append(tag,control);
    if (!input) {
      const lock = button('Lock',()=>{
        item.locked = !item.locked;
        lock.setAttribute('aria-pressed',String(item.locked));
        lock.textContent = item.locked ? 'Held' : 'Lock';
      });
      lock.setAttribute('aria-label','Lock '+label);
      lock.setAttribute('aria-pressed','false');
      row.append(lock);
    }
    control.oninput = update;
    fields.append(row);
    list.push(item);
  }
  function values() {
    return Object.fromEntries(list.map(({id,control,choices})=>[id,choices?choices[control.selectedIndex][0]:control.valueAsNumber]));
  }
  let center = {neutral:state.controls.neutral,angle:state.controls.angle};
  function draft() {
    const v = values();
    if (input) return {controls:controls({...v,v:1,...center})};
    const {shapeId, eyes, bodyColor, bodyPattern, trimColor, trimPattern,...detail}=v;
    return {shapeId,eyes,paletteId:bodyColor,custom:customLook({...detail,v:1,
      body:{colorId:bodyColor,textureId:bodyPattern},trim:{colorId:trimColor,textureId:trimPattern}})};
  }
  function update() {
    const v = draft();
    for (const {control,output,id} of list) if(output) {
      const n = control.valueAsNumber;
      output.textContent = ' '+(id==='deadZone' ? n+'°' : Math.round(n*100)+'%');
    }
    if (!input) {
      preview.innerHTML = `<svg viewBox="0 0 200 240" role="img" aria-label="Space Troll preview">${trollArt(v,'sheet')}</svg>`;
    }
  }
  dialog.dataset.mode = input?'steer':'look';
  fields.append(note);
  if (input) {
    const c = state.controls;
    field('buttons','Control mode',c.buttons,[[false,'Lean + arrows'],[true,'Buttons + arrows']]);
    field('hand','Buttons',c.hand,[['split','Both sides'],['left','Left hand'],['right','Right hand']]);
    field('invert','Reverse lean',c.invert,[[false,'Off'],[true,'On']]);
    field('sensitivity','Sensitivity',c.sensitivity,null,[.5,2,.05]);
    field('deadZone','Dead zone',c.deadZone,null,[0,8,.5]);
    const calibrateButton=button('Center lean',async()=>{
      calibrateButton.disabled = true;
      status.textContent = 'Hold still at your preferred angle…';
      const sample = await calibrate(signal);
      if (signal.aborted) return;
      calibrateButton.disabled = false;
      if (sample) center = sample;
      status.textContent = sample ? 'Centered. Rotating resets the angle.' : 'No motion detected. Buttons are available.';
    });
    fields.append(calibrateButton,status);
  } else {
    const current = state.custom;
    const palette = PAPER_PALETTES.map(p=>[p.id,p.name]);
    field('shapeId','Shape',state.shapeId,PAPER_SHAPES.map(p=>[p.id,p.label]));
    field('eyes','Eyes',state.eyes,[1,2,3,4,5].map(n=>[n,String(n)]));
    for (const [key,options] of Object.entries(FEATURES)) {
      const cap = s => s[0].toUpperCase()+s.slice(1);
      field(key,cap(key),current[key],options.map(o=>[o,cap(o)]));
    }
    field('bodyColor','Body color',current.body.colorId,palette);
    field('bodyPattern','Body pattern',current.body.textureId,MOTIFS);
    field('trimColor','Trim color',current.trim.colorId,palette);
    field('trimPattern','Trim pattern',current.trim.textureId,MOTIFS);
    field('scale','Pattern size',current.scale,null,[.5,2,.05]);
    field('intensity','Intensity',current.intensity,null,[0,1,.01]);
  }
  function reset() {
    const c = customLook(null,0);
    const defaults = input ? controls(null) : {...c,eyes:2,shapeId:'myr5',bodyColor:0,bodyPattern:'',trimColor:0,trimPattern:''};
    for(const {control,id} of list) control.value = defaults[id];
    center = {neutral:0,angle:0};
    status.textContent = '';
    update();
  }
  if (!input) footer.append(button('Shuffle',()=>{
    for(const {control,locked,range,choices} of list) if(!locked) {
      if (choices) control.selectedIndex = Math.floor(Math.random()*choices.length);
      else control.value = range[0]+Math.random()*(range[1]-range[0]);
    }
    update();
  }));
  footer.append(button('Reset',reset),button('Cancel',()=>dialog.close()),
    button('Save',()=>{ save(draft()); dialog.close(); }));
  dialog.replaceChildren(title,...(input?[]:[preview]),fields,footer);
  update();
}
