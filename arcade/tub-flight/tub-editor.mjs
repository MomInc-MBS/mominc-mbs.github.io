import {defaults,readLook,saveLook,studioLabel,bakeTub,paintTub,validated,tiltFor,
  COLORS,MOTIFS,ICONS,PATTERNS,SHAPES,FONTS} from './tub-look.mjs';

const editor = `
  <h2 id="tub-heading" class="tub-bar">TUB DESIGNER.EXE</h2>
  <div class="tub-workbench">
    <div class="tub-samples">
      <canvas class="tub-large" width="256" height="256" aria-label="Enlarged tub"></canvas>
      <div class="tub-captioned">
        <canvas class="tub-small" width="64" height="64" aria-label="In-game tub"></canvas>
        <span>Flight size</span>
      </div>
      <canvas class="tub-sticker" width="400" height="200" aria-label="Full studio label"></canvas>
    </div>
    <div class="tub-fields" role="group" aria-label="Design">
      <button type="button" data-import>Import studio label</button>
      <label>Name <input data-field="title" maxlength="12" autocomplete="off"></label>
      <label>Emblem <select data-field="icon"></select></label>
      <label>Body <select data-field="colorId"></select></label>
      <label>Texture <select data-field="textureId"></select></label>
      <label>Lid <input type="color" data-field="lid"></label>
      <label>Trim <input type="color" data-field="trim"></label>
      <label>Label <input type="color" data-field="primary"></label>
      <label>Accent <input type="color" data-field="secondary"></label>
      <label>Print <select data-field="pattern"></select></label>
      <label>Type <select data-field="font"></select></label>
      <label>Cut <select data-field="shape"></select></label>
      <label>Tagline <input data-field="subtitle" maxlength="22" autocomplete="off"></label>
      <p>Text and colors only. Artwork stays in the studio. In flight the label shows the name and emblem.</p>
    </div>
  </div>
  <p class="tub-feedback" role="status"></p>
  <div class="tub-tools">
    <button type="button" data-classic>Classic</button>
    <button type="button" data-cancel>Cancel</button>
    <button type="button" data-save>Save</button>
  </div>`;

const choices=values=>values.map(value=>[value,value[0].toUpperCase()+value.slice(1)]);
const options={colorId:COLORS.map(([name],id)=>[id,name]),textureId:MOTIFS,
  icon:choices(ICONS),font:choices(FONTS),shape:choices(SHAPES),pattern:choices(PATTERNS)};

// Use an independent top-layer dialog so the same editor works from the
// standalone menu, a paused flight and the sponsor inside the TV cabinet.
export function openTubEditor({game,canvas,accent='#edffb8',apply=()=>{}}={}) {
  const dialog=document.createElement('dialog');
  dialog.className='tub-designer';
  dialog.setAttribute('aria-labelledby','tub-heading');
  dialog.innerHTML=editor;
  const get=sel=>dialog.querySelector(sel);
  const fields=[...dialog.querySelectorAll('[data-field]')];
  const status=get('.tub-feedback'), small=get('.tub-small'), large=get('.tub-large'), label=get('.tub-sticker');
  const saved=readLook();
  let custom=!!saved.look, draft=saved.look||defaults(), baked=null;
  const target=id=>id in draft.body?draft.body:id in draft.label?draft.label:draft;
  const draw=(output,scale)=>{
    const ctx=output.getContext('2d');
    ctx.clearRect(0,0,output.width,output.height);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.scale(scale,scale);
    const y=game?.y||0;
    paintTub(ctx,baked,32,32+(y-Math.floor(y)),tiltFor(game?.velocity||0),game?.powder||0,accent);
    ctx.restore();
  };
  function preview(){
    baked=custom?bakeTub(draft):null;
    draw(small,1);draw(large,4);
    label.hidden=!baked;
    if(baked) label.getContext('2d').drawImage(baked.art,0,0,400,200);
  }
  function fit(){
    if(!canvas)return;
    const bounds=canvas.getBoundingClientRect();
    const size=64*Math.min(bounds.width/canvas.width,bounds.height/canvas.height);
    if(size>0)small.style.width=size+'px';
  }
  function refresh(message) {
    for (const input of fields) {
      const id=input.dataset.field;
      const value=target(id)[id];
      input.value=value??'';
    }
    preview();
    status.textContent=message;
  }
  for(const input of fields){
    const id=input.dataset.field;
    if(options[id])for(const [key,name] of options[id])input.add(new Option(name,key??''));
    input.oninput=()=>{
      target(id)[id]=options[id]?options[id][input.selectedIndex][0]:input.value.replace(/[<>]/g,' ');
      custom=true;
      preview();
      status.textContent='Preview only. Save to use this tub in both games.';
    };
  }
  get('[data-import]').onclick=()=>{
    const next=studioLabel();
    if(!next){status.textContent='No usable studio label on this device.';return;}
    draft.label=next;custom=true;
    refresh('Label copied. The studio draft is unchanged.');
  };
  get('[data-classic]').onclick=()=>{
    draft=defaults();custom=false;refresh('Classic preview. Save to restore the original tub.');
  };
  get('[data-cancel]').onclick=()=>dialog.close();
  get('[data-save]').onclick=()=>{
    const look=custom?validated(draft):null;
    if(custom&&!look){status.textContent='Check the label and try again.';return;}
    if(!saveLook(look)){
      apply(null);
      custom=false;preview();
      status.textContent='Could not save. Using classic for this session. Change a field to retry.';
      return;
    }
    apply(baked);
    dialog.close();
  };
  const cleanup=()=>{window.removeEventListener('resize',fit);dialog.remove()};
  dialog.addEventListener('close',cleanup,{once:true});
  refresh(saved.message || (custom?'Saved design.':'Classic tub. Change a field to make it yours.'));
  document.body.append(dialog);
  dialog.showModal();
  fit();
  window.addEventListener('resize',fit);
  return ()=>{dialog.close();cleanup()};
}
