import {createRun,input,step,runSpeed,upcoming} from './maze-run.mjs?v=chase-5';
import {swipeAction} from './swipe-input.mjs?v=swipe-2';

const PAUSE='<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>';
const PLAY='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2 14 8 4 14Z"/></svg>';
const arrows={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'jump',w:'jump',W:'jump',' ':'jump',ArrowDown:'slide',s:'slide',S:'slide'};

export function runNotice(run){
  if(run.paused)return 'Paused · P or Escape to resume';
  if(run.status==='choosing')return '◇ Choose a tunnel · Left, up for straight, or right';
  if(run.status==='exiting')return 'Entering the tunnel';
  const event=upcoming(run);
  if(!event||event.at-run.distance>11)return '';
  return event.type==='turn'?(event.direction==='left'?'↰ Left turn':'↱ Right turn'):
    event.type==='pit'?'◩ Open pit · Take a side ledge':
    event.type==='grid'?'▦ Overhead grid':'▰ Raised platform';
}

export function mountRunner({root,onState,onHit,onComplete,onButtons=()=>{}}) {
  const surface=root.querySelector('.ar-layout'),doc=root.ownerDocument;
  const abort=new AbortController();
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
  let run=null,raf=0,last=0,gesture=null,buttons=false,stage='',notice='',paintedPause=null;
  const make=(parent,tag,cls,text)=>{
    const n=doc.createElement(tag);n.className=cls;
    if(tag==='button')n.type='button';
    if(text)n.textContent=text;
    parent.append(n);return n;
  };
  const pauseButton=make(surface,'button','ar-maze-pause');
  pauseButton.id='ar-run-pause';pauseButton.hidden=true;listen(pauseButton,'click',pause);
  const label=make(surface,'div','ar-run-notice');
  label.setAttribute('role','status');label.setAttribute('aria-live','polite');label.setAttribute('aria-atomic','true');
  const pad=make(surface,'div','ar-run-buttons');pad.hidden=true;
  const toggle=make(surface,'button','ar-run-toggle');toggle.hidden=true;
  listen(toggle,'click',()=>{setButtons(!buttons);onButtons(buttons);});
  const choices=[];
  for(const [value,icon,title,junction] of [
    ['left','◀','Left'],['jump','▲','Jump'],['slide','▼','Slide'],['right','▶','Right'],
    ['left','↖','Left exit',true],['straight','↑','Straight',true],['right','↗','Right exit',true]
  ]){
    const b=make(pad,'button','ar-run-key');
    b.dataset.action=value;
    const glyph=make(b,'span','',icon);glyph.setAttribute('aria-hidden','true');
    b.append(title);choices.push({b,junction:!!junction});
    listen(b,'click',()=>{if(!b.hidden&&!pad.hidden)action(value);});
  }
  const focusSurface=()=>{label.tabIndex=-1;label.focus({preventScroll:true});};
  function setButtons(value){
    buttons=value===true;toggle.textContent=buttons?'Hide controls':'Show controls';
    toggle.setAttribute('aria-pressed',String(buttons));
    if(run)announce();
  }
  function announce(){
    const exits=run.status==='choosing';
    if(stage!==run.status){
      stage=run.status;
      root.classList.toggle('ar-exit-choice',exits||stage==='exiting');
      root.dataset.runStage=stage;
      for(const {b,junction} of choices)b.hidden=junction!==exits;
      if(exits)focusSurface();
    }
    if(paintedPause!==run.paused){
      paintedPause=run.paused;
      pauseButton.setAttribute('aria-label',run.paused?'Resume run':'Pause run');
      pauseButton.setAttribute('aria-pressed',String(run.paused));pauseButton.innerHTML=run.paused?PLAY:PAUSE;
      toggle.hidden=!run.paused;
      root.classList.toggle('ar-run-paused',run.paused);
    }
    const show=buttons&&!run.paused&&(exits||stage==='running');
    if(pad.hidden===show)pad.hidden=!show;
    const event=upcoming(run),opening=event?.at-run.distance;
    const cue=!run.paused&&event&&opening<=runSpeed(run)*.54&&opening>0?
      event.type==='grid'?'▼ Slide':event.type==='platform'?'▲ Jump':'':'';
    if((label.dataset.now||'')!==cue)label.dataset.now=cue;
    const message=runNotice(run);
    if(message!==notice){label.textContent=message;notice=message;}
  }
  function park(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;last=0;gesture=null;
  }
  function schedule(){
    if(!raf&&run&&!doc.hidden&&!run.paused&&['running','exiting'].includes(run.status))raf=requestAnimationFrame(tick);
  }
  function action(value){
    if(!run||run.paused||doc.hidden||!['choosing','running'].includes(run.status))return;
    const was=run.status;
    input(run,value);
    if(was==='choosing'&&run.status===was)return;
    announce();onState();schedule();
  }
  function pause(){
    if(!run||!['running','choosing','exiting'].includes(run.status)||doc.hidden&&run.paused)return;
    park();run.paused=!run.paused;announce();onState();
    if(run.paused)pauseButton.focus({preventScroll:true});else{focusSurface();schedule();}
  }
  function key(e){
    if(!run||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
    const actionName=Object.hasOwn(arrows,e.key)&&arrows[e.key];
    if(actionName){
      if(e.key===' '&&e.target.closest?.('button'))return;
      e.preventDefault();action(actionName);
    }else if(['Escape','p','P'].includes(e.key)){e.preventDefault();pause();}
  }
  function swipe(e){
    if(!gesture||e.pointerId!==gesture.id||gesture.used)return;
    const value=swipeAction(e.clientX-gesture.x,e.clientY-gesture.y);
    if(value){gesture.used=true;e.preventDefault();action(value);}
  }
  listen(surface,'pointerdown',e=>{
    if(!run||run.paused||!e.isPrimary||e.button!==0||e.target.closest('button,a,input,select'))return;
    gesture={x:e.clientX,y:e.clientY,id:e.pointerId,used:false};surface.setPointerCapture(e.pointerId);
  });
  listen(surface,'pointermove',swipe);
  listen(surface,'pointerup',e=>{if(gesture?.id===e.pointerId){swipe(e);gesture=null;}});
  for(const type of ['pointercancel','lostpointercapture'])listen(surface,type,e=>{if(gesture?.id===e.pointerId)gesture=null;});
  listen(doc,'keydown',key);
  listen(doc,'visibilitychange',()=>{if(doc.hidden&&run&&!run.paused)pause();});
  function tick(now){
    raf=0;
    if(!root.isConnected){destroy();return;}
    if(!run||run.paused)return;
    if(doc.hidden){pause();return;}
    const dt=last?(now-last)/1000:0;last=now;step(run,dt);
    if(run.status==='choosing')park();
    announce();onState();
    if(run.status==='hit'){const {hit,exit}=run;stop();onHit(hit,exit);return;}
    if(run.status==='complete'){const {exit}=run;stop();onComplete(exit);return;}
    schedule();
  }
  function stop(){
    park();run=null;stage=notice='';paintedPause=null;pauseButton.hidden=toggle.hidden=pad.hidden=true;
    label.textContent='';delete label.dataset.now;root.classList.remove('ar-maze-mode','ar-exit-choice','ar-run-paused');delete root.dataset.runStage;
  }
  function destroy(){
    if(abort.signal.aborted)return;
    stop();abort.abort();for(const el of [pad,toggle,pauseButton,label])el.remove();
  }
  setButtons(false);
  return {
    start(seed,assisted,boost=0){
      if(abort.signal.aborted)return;
      stop();run=createRun(seed,assisted,boost);run.paused=doc.hidden;
      pauseButton.hidden=false;root.classList.add('ar-maze-mode');
      announce();focusSurface();schedule();
    },
    stop,pause,destroy,setButtons,
    snapshot:()=>run?{seed:run.seed,distance:run.distance,time:run.time,lane:run.lane,height:run.height,duck:run.duck,
      paused:run.paused,status:run.status,exit:run.exit,exitProgress:run.exitProgress,boost:run.boost,speed:runSpeed(run)}:null
  };
}

// Validate legacy progress at the point where it becomes an interactive screen.
// All copy and answer indices are rebuilt from the local fitness bank.
export function restoreCheckpoint(raw,{fresh,styles,levels,questionFor,routes}){
  if(!raw||raw.version!==2||!styles.some(t=>t[0]===raw.style)||![0,1,2].includes(raw.level)||
     !Number.isInteger(raw.hall)||raw.hall<0||raw.hall>2||
     !['ready','tap','run','direction','question','feedback','caught','win','plan','complete'].includes(raw.phase))return null;
  const s=fresh();
  s.style=raw.style;s.level=raw.level;s.hall=raw.hall;s.timing=raw.timing===0?0:3000;
  s.mistakes=Number.isInteger(raw.mistakes)?Math.min(3,Math.max(0,raw.mistakes)):0;
  s.reported=raw.reported===true;s.unlocked=raw.unlocked===true;
  if(['BUILD A CONSISTENT ROUTINE','BUILD MUSCLE','GET STRONGER','BUILD ENDURANCE','MOVE MORE EASILY'].includes(raw.goals))s.goals=raw.goals;
  if(Array.isArray(raw.moves))for(const m of raw.moves.slice(0,9)){
    if(![0,1,2].includes(m?.hall)||m.hall>s.hall||![0,1,2].includes(m.direction))continue;
    s.moves.push({hall:m.hall,direction:m.direction,correct:routes[m.hall].correct===m.direction});
  }
  const solved=new Set();
  if(Array.isArray(raw.answers))for(const a of raw.answers.slice(0,16)){
    if(![0,1,2].includes(a?.hall)||a.hall>s.hall||![0,1].includes(a.slot))continue;
    const key=a.hall*2+a.slot,q=questionFor(s.level,a.hall,a.slot),i=q[1].indexOf(a.answer);
    if(solved.has(key)||a.question!==q[0]||i<0)continue;
    const correct=i===q[2];
    if(correct)solved.add(key);
    s.answers.push({hall:a.hall,slot:a.slot,level:levels[s.level],question:q[0],answer:q[1][i],correct});
  }
  if(raw.phase==='caught'||s.mistakes===3){s.phase='caught';s.mistakes=3;return s;}
  s.phase='ready';
  if(['win','plan','complete'].includes(raw.phase)&&solved.size===6){s.phase=raw.phase;return s;}
  if(!['question','feedback'].includes(raw.phase))return s;
  if(raw.phase==='feedback'&&raw.from!=='question'){
    if(raw.good===false&&['run','tap'].includes(raw.from)){
      s.phase='feedback';s.from=raw.from;s.good=false;s.next=s.from==='run'?'run':'ready';
      s.message='Coach caught up. Take another run.';
    }
    return s;
  }
  const first=solved.has(2*s.hall),second=solved.has(2*s.hall+1);
  s.quiz=first&&!(raw.phase==='feedback'&&raw.quiz===0&&raw.good===true&&!second)?1:0;
  const q=questionFor(s.level,s.hall,s.quiz);
  if(raw.quiz===s.quiz&&Array.isArray(raw.rejected))
    s.rejected=[...new Set(raw.rejected.slice(0,6).filter(i=>Number.isInteger(i)&&i>=0&&i<q[1].length&&i!==q[2]))];
  const correct=s.quiz?second:first;
  s.phase='question';
  if(correct||(raw.phase==='feedback'&&raw.good===false&&raw.quiz===s.quiz&&s.rejected.length)){
    s.phase='feedback';s.from='question';s.good=correct;
    s.next=correct?(s.quiz===1?'nextHall':'nextQuestion'):'question';
  }
  return s;
}
