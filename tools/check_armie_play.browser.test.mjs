import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSite,browserOptions} from './site-test.mjs';
import {routeFor} from '../tv/assets/armie-intro/ship-routes.mjs';
import {courseFor} from '../tv/assets/armie-intro/maze-run.mjs';
import {questionFor} from '../tv/assets/armie-intro/fitness-questions.mjs';

const pack=JSON.parse(readFileSync('tv/game-packs/armie.json','utf8'));
const models=pack.assets.map(a=>a.url).filter(url=>url.endsWith('.glb'));
const sections=['nails','fingertips','middle_sections','knuckles','palm','back_of_hand','wrist'];
const hand={version:1,source:'handborne',complete:true,sections:Object.fromEntries(sections.map(k=>[k,0]))};
const prior=['lilboyfriend','djscratch','corgi','goon'];
const key='mbs-armie-hall-v2';
const screen={width:390,height:844};
const mock='/test-armie.html';
async function client(t,intercept){
  const {browser,url}=await openSite(t,{intercept});
  const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:screen,deviceScaleFactor:1});
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin===url)return route.continue();
    if(u.origin==='https://fonts.googleapis.com')return route.fulfill({contentType:'text/css',headers:{'Access-Control-Allow-Origin':'*'},body:'/* isolated system fonts */'});
    return route.abort();
  });
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.setDefaultTimeout(25000);
  return {page,url,errors};
}
function syntheticHand({hand,prior}){
  for(const n of prior)window.MBS_STATE.completePage(n);
  if(!window.MBS_FLOW.pagesReady()||window.MBS_FLOW.armieReady())throw Error('Invalid fixture gate');
  localStorage.setItem('mbs-hand-profile-v1',JSON.stringify(hand));
  if(!window.MBS_FLOW.armieReady())throw Error('Hand gate failed');
}
const control=(page,name)=>page.getByRole('button',{name,exact:true});
function storyFixture(res){
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><script src="/tv/mbs-channels.js"></script><script src="/tv/state.js"></script><script src="/tv/network-flow.js"></script><body></body>');
  return true;
}

test('Gym Class 95 waits for the final model through story handoff, then plays the actual WebGL intro',{...browserOptions,timeout:450000},async t=>{
  const seen=new Set(),last=models.at(-1);
  const {promise:barrier,resolve:release}=Promise.withResolvers();
  let held=false;
  const {page,url,errors}=await client(t,async(path,req,res)=>{
    if(path===mock)return storyFixture(res);
    seen.add(path);
    if(path===last){held=true;await barrier;}
    return false;
  });
  await page.addLocatorHandler(page.locator('#mom-reward:visible'),async box=>{
    await box.getByText('Continue',{exact:true}).tap();
    await page.waitForTimeout(400);
  },{noWaitAfter:true,times:8});
  await page.goto(url+mock);
  await page.evaluate(syntheticHand,{hand,prior});
  // Enter from an already controlled story page, as after the required prior
  // chapters. No pack has been requested and no selector is preloaded here.
  await page.evaluate(async()=>{
    await navigator.serviceWorker.register('/game-assets-sw.js',{scope:'/'});
    await navigator.serviceWorker.ready;
  });
  assert.equal(seen.has(last),false);
  await page.goto(url+'/games/armie/',{waitUntil:'commit'});
  try{
    for(let i=0;i<300&&!held;i++){
      if(await control(page,'Try again').isVisible())await control(page,'Try again').tap();
      await page.waitForTimeout(400);
    }
    assert.ok(held,'the final GLB request was not received');
    await page.waitForURL(url+'/tv/?ch=armie',{waitUntil:'commit'});
    assert.equal(await page.locator('#ar-styles:visible').count(),0);
    assert.equal(await control(page,'Run for coach ↗').count(),0);
  }finally{release();}
  // An initial service worker takeover may offer the existing Retry control.
  for(let i=0;i<300&&!await page.locator('#ar-styles:visible').count();i++){
    if(await control(page,'Try again').isVisible())await control(page,'Try again').tap();
    await page.waitForTimeout(400);
  }
  assert.ok(models.every(m=>seen.has(m)));
  await control(page,'Turn tour off').tap();
  await page.locator('#ar-styles button').first().tap();
  await page.locator('#ar-levels button').first().tap();
  await page.locator('#ar-panel select').last().selectOption('0');
  await control(page,'Run for coach ↗').tap();
  await control(page,'Build your lead').waitFor({timeout:100000});
  await control(page,'Build your lead').tap();
  await page.locator('.ar-pad-choice').tap();
  await control(page,'Start sprint').tap();
  for(let i=0;i<9;i++)await page.locator('#ar-phone-tap').tap();
  await page.locator('#ar-run-pause').tap();
  await page.locator('#ar.ar-run-paused').waitFor();
  assert.equal((await state(page)).maze.paused,true);
  await page.keyboard.press('p');
  await targets(page,4);
  const devtools=await page.context().newCDPSession(page);
  for(const [type,x] of [['touchStart',220],['touchMove',140],['touchEnd',null]]){
    await devtools.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:350}]:[]});
  }
  await page.waitForFunction(()=>document.querySelector('#ar-intro-frame').contentWindow.armieGameSceneState.maze.lane===0);
  await move(page,'right',true);
  await page.waitForFunction(()=>document.querySelector('#ar-intro-frame').contentWindow.armieGameSceneState.maze.lane===1);
  assert.equal((await state(page)).maze.boost,1);
  await control(page,'Back to TV').tap();
  await control(page,'Resume section 1 of 3').waitFor();
  assert.deepEqual(errors,[]);
});

// A deterministic second pass covers controller timing, all question banks,
// and repeated channel removal. The separate story test uses the actual WebGL
// intro and the real full-pack worker, with no rendering hooks.
async function controllerHarness(t){
  const html=readFileSync('tv/channels/armie.html','utf8')
    .replace(/data:(?:image\/png|video\/webm);base64,[a-zA-Z0-9+/=]+/g,'');
  const {page,url,errors}=await client(t,async(path,req,res)=>{
    if(path==='/tv/channels/'+mock.slice(1))return storyFixture(res);
    if(path==='/tv/assets/armie-intro/index.html'&&req.headers['sec-fetch-dest']==='iframe'){
      res.setHeader('Content-Type','text/html');
      res.end(`<script>
        window.messages=0;
        onmessage=e=>{
          if(e.origin!==location.origin||e.source!==parent)return;
          if(e.data?.type==='armie-intro-play')parent.postMessage({type:'armie-intro-complete'},location.origin);
          if(e.data?.type==='armie-game-state'){window.messages++;window.armieGameSceneState=e.data.state;}
        };
        parent.postMessage({type:'armie-intro-ready'},location.origin);
      </script>`);
      return true;
    }
    if(path==='/tv/assets/armie-intro/phone-grip.js'&&req.headers['sec-fetch-dest']==='script'){
      res.setHeader('Content-Type','text/javascript');res.end('export function mountPhoneGrip(){}');
      return true;
    }
    return false;
  });
  await page.goto(url+'/tv/channels/'+mock.slice(1));
  await page.evaluate(syntheticHand,{hand,prior});
  await page.evaluate(source=>{
    const active=new Set();
    for(const target of [document,window,visualViewport]){
      const add=target.addEventListener,remove=target.removeEventListener;
      target.addEventListener=function(type,fn,opts){
        if(['keydown','visibilitychange','storage','pagehide','message','resize'].includes(type)){
          const entry={target,type,fn};active.add(entry);
          opts?.signal?.addEventListener('abort',()=>active.delete(entry),{once:true});
        }
        return add.call(this,type,fn,opts);
      };
      target.removeEventListener=function(type,fn,opts){
        for(const entry of active)if(entry.target===target&&entry.type===type&&entry.fn===fn)active.delete(entry);
        return remove.call(this,type,fn,opts);
      };
    }
    // Step only the runner. CSS, Playwright input, pause clocks and postMessage
    // still use the browser timing model.
    let now=100,id=0;
    const pending=new Map(),raf=requestAnimationFrame,cancel=cancelAnimationFrame;
    window.requestAnimationFrame=fn=>{
      if(fn.name!=='tick')return raf(fn);
      pending.set(--id,fn);return id;
    };
    window.cancelAnimationFrame=n=>n<0?pending.delete(n):cancel(n);
    window.advance=count=>{
      for(let step=0;step<count;step++){
        const calls=[...pending.values()];pending.clear();now+=50;
        for(const fn of calls)fn(now);
      }
      return pending.size;
    };
    window.listenerTypes=()=>[...active].map(entry=>entry.type).sort();
    const template=document.createElement('template');template.innerHTML=source;
    window.mountChannel=()=>{
      const fragment=template.content.cloneNode(true),script=fragment.querySelector('script');
      const node=document.createElement('script');node.textContent=script.textContent;
      script.remove();document.body.append(fragment,node);
    };
    window.unmountChannel=()=>document.body.replaceChildren();
    window.setHidden=hidden=>{
      Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    };
    window.mountChannel();
  },html);
  const mount=async()=>{
    await page.evaluate(()=>window.mountChannel());
    await page.locator('#ar-styles').waitFor();
  };
  const unmount=async()=>{
    await page.evaluate(()=>window.unmountChannel());
    assert.deepEqual(await page.evaluate(()=>window.listenerTypes()),[]);
    assert.equal(await advance(page,2),0);
  };
  await page.locator('#ar-styles').waitFor();
  return {page,mount,unmount,errors};
}
const advance=(page,n)=>page.evaluate(n=>window.advance(n),n);
const phase=(page,name)=>page.locator('#ar[data-phase="'+name+'"]').waitFor();
// Queue a marker behind the game's existing message, including the final
// message on pause and on reaching a fork. Never assert against a stale frame.
const frameValue=(page,field)=>page.evaluate(field=>new Promise(resolve=>{
  const target=document.querySelector('#ar-intro-frame').contentWindow;
  function wait(e){
    if(e.data?.type!=='test-drain')return;
    target.removeEventListener('message',wait);resolve(target[field]);
  }
  target.addEventListener('message',wait);target.postMessage({type:'test-drain'},location.origin);
}),field);
const state=page=>frameValue(page,'armieGameSceneState');
const messages=page=>frameValue(page,'messages');
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
async function begin(page,{level=0,wait=true,buttons=true}={}){
  await page.locator('#ar-styles button').first().tap();
  await page.locator('#ar-levels button').nth(level).tap();
  await page.locator('#ar-panel select').last().selectOption(wait?'0':'3000');
  const toggle=page.locator('#ar-panel .ar-pad-choice');
  if((await toggle.getAttribute('aria-pressed')==='true')!==buttons)await toggle.tap();
  await control(page,'Run for coach ↗').tap();
  await phase(page,'ready');
}
async function sprint(page,review=false){
  await control(page,'Build your lead').tap();
  if(review){
    await page.locator('.ar-guide-list').waitFor();
    await control(page,'Skip guide').tap();
    await control(page,'Build your lead').tap();
  }
  await phase(page,'tap');
  for(let i=0;i<9;i++)await page.locator('#ar-phone-tap').tap();
  await phase(page,'run');
}
async function targets(page,n){
  const sizes=await page.locator('.ar-run-key:visible,#ar-run-pause:visible').evaluateAll(keys=>keys.map(k=>{
    const {x,y,width:w,height:h}=k.getBoundingClientRect();
    return {w,h,visible:x>=0&&y>=0&&x+w<=innerWidth+.5&&y+h<=innerHeight+.5&&k.contains(document.elementFromPoint(x+w/2,y+h/2))};
  }));
  assert.equal(sizes.length,n+1);assert.ok(sizes.every(s=>s.w>=44&&s.h>=44&&s.visible),JSON.stringify(sizes));
}
async function move(page,action,touch){
  if(touch)return page.locator('.ar-run-key:visible[data-action="'+action+'"]').tap();
  return page.keyboard.press(({left:'ArrowLeft',jump:'ArrowUp',straight:'ArrowUp',slide:'ArrowDown',right:'ArrowRight'})[action]);
}

async function exercisePause(page){
  await advance(page,6);
  await page.locator('#ar-run-pause').tap();
  await page.locator('#ar.ar-run-paused').waitFor();
  assert.equal((await state(page)).maze.paused,true);
  const paused=await messages(page),initial=(await state(page)).maze;
  assert.equal(await advance(page,120),0);
  await page.keyboard.press('ArrowDown');
  assert.equal(await messages(page),paused);
  await control(page,'Hide controls').tap();
  await control(page,'Show controls').tap();
  await page.keyboard.press('p');
  await advance(page,1);
  assert.equal((await state(page)).maze.distance,initial.distance);
  await page.evaluate(()=>{setHidden(true);setHidden(false);});
  assert.equal((await state(page)).maze.paused,true);assert.equal(await advance(page,20),0);
  await page.keyboard.press('Escape');
}
async function runHall(page,hall,touch){
  await targets(page,4);
  for(const event of courseFor(hall)){
    // Stop on the production Coach-waits threshold. A pit stays clear
    // without further movement if already running along one of the ledges.
    let snap=(await state(page)).maze;
    for(let i=0;i<30&&snap.distance<event.at-.81;i++){
      await advance(page,8);
      snap=(await state(page)).maze;
    }
    assert.ok(snap.distance>=event.at-.81,JSON.stringify({event,snap}));
    if(event.type==='pit'){
      if(snap.lane===1)await move(page,'left',touch);
    }else if(event.type==='turn')await move(page,event.direction,touch);
    else await move(page,event.type==='grid'?'slide':'jump',touch);
  }
  assert.equal(await advance(page,160),0);
  await page.locator('#ar[data-run-stage=choosing]').waitFor();
  await targets(page,3);
  const count=await messages(page);
  await advance(page,500);
  assert.equal(await messages(page),count);
  await move(page,['left','straight','right'][routeFor(hall).correct],touch);
  await advance(page,30);
  await phase(page,'question');
  assert.equal((await saved(page)).moves.at(-1).correct,true);
}
async function answer(page,level,hall,slot,incorrect=false){
  const [q,choices,good,why]=questionFor(level,hall,slot);
  await phase(page,'question');
  assert.equal(await page.locator('#ar-panel h2').innerText(),q);
  const i=incorrect?(good+1)%choices.length:good;
  const button=page.locator('.ar-answer-list button').nth(i);
  assert.ok((await button.textContent()).endsWith(choices[i]));
  const before=(await saved(page)).answers.length;
  await button.tap();
  await phase(page,'feedback');
  assert.equal((await saved(page)).answers.length,before+1);
  assert.equal((await saved(page)).good,!incorrect);
  assert.equal(await page.locator('#ar-panel .ar-feedback').last().textContent(),why);
}
async function next(page,name){
  await page.waitForTimeout(280);
  await control(page,name).tap();
}
test('real taps and arrows cross three junctions, retry wrong facts, save progress and reach the lab',{...browserOptions,timeout:360000},async t=>{
  const {page,mount,unmount,errors}=await controllerHarness(t);
  assert.equal(await page.locator('.ar-pad-choice').getAttribute('aria-pressed'),'false');
  await begin(page);
  for(let hall=0;hall<3;hall++){
    await sprint(page,hall===0);
    if(!hall){
      await exercisePause(page);
      for(const v of [{width:320,height:568},{width:640,height:320},screen]){
        await page.setViewportSize(v);await targets(page,4);
      }
    }
    await runHall(page,hall,hall!==1);
    if(!hall){
      await answer(page,0,hall,0,true);
      await next(page,'Try once more');
      assert.equal(await page.locator('.ar-answer-list button:disabled').count(),1);
    }
    await answer(page,0,hall,0);
    await next(page,'Next fitness question');
    if(hall===1){
      await unmount();await mount();
      await control(page,'Resume section 2 of 3').tap();
      await phase(page,'question');
      assert.equal((await saved(page)).answers.filter(a=>a.correct).length,3);
      assert.deepEqual(await page.evaluate(()=>window.MBS_FLOW.handProfile()),hand);
    }
    await answer(page,0,hall,1);
    if(hall<2)await next(page,'Enter section '+(hall+2));
  }
  assert.equal((await saved(page)).answers.filter(a=>a.correct).length,6);
  await next(page,'Open last door');
  const lab=page.frameLocator('#ar-lab-frame');
  await lab.locator('#close-door').waitFor({timeout:90000}).catch(async e=>{
    console.log((await lab.locator('body').innerText()).slice(-160));throw e;
  });
  const seal=await lab.locator('#close-door').boundingBox();
  for(let i=0;i<5;i++)await page.touchscreen.tap(seal.x+seal.width/2,seal.y+seal.height/2);
  await lab.locator('#press').waitFor({timeout:60000});
  assert.equal(await lab.locator('body').evaluate(n=>n.ownerDocument.defaultView.armieLab.clicks),5);
  await lab.locator('#press').tap();
  await unmount();assert.deepEqual(errors,[]);
});

test('twenty channel changes release the listeners and repair malformed and legacy saves',browserOptions,async t=>{
  const {page,mount,unmount,errors}=await controllerHarness(t);
  const listeners=await page.evaluate(()=>listenerTypes());
  assert.ok(listeners.includes('keydown'));
  await unmount();
  const write=async save=>page.evaluate(({key,save})=>localStorage.setItem(key,save),{key,save});
  for(let i=0;i<20;i++){
    await write(['{','[]','null',JSON.stringify({version:2,hall:8,style:'gym',level:0,phase:'question'})][i%4]);
    await mount();assert.deepEqual(await page.evaluate(()=>listenerTypes()),listeners);
    assert.equal(await control(page,'Run for coach ↗').isDisabled(),true);
    await unmount();
  }
  const base={version:2,hall:1,style:'gym',level:1,phase:'direction'};
  await write(JSON.stringify(base));await mount();
  await control(page,'Resume section 2 of 3').tap();await phase(page,'ready');
  assert.equal((await saved(page)).hall,1);
  assert.equal((await saved(page)).phase,'ready');
  await unmount();
  await write(JSON.stringify({...base,phase:'question',quiz:88,answers:{},rejected:[0,1,2,3,4,5]}));await mount();
  await control(page,'Resume section 2 of 3').tap();await phase(page,'question');
  assert.equal((await saved(page)).quiz,0);
  assert.equal(await page.locator('.ar-answer-list button:disabled').count(),0);
  await unmount();assert.deepEqual(errors,[]);
});
test('all levels show both answers and feedback per hall, no accidental second answer',browserOptions,async t=>{
  const {page,mount,unmount,errors}=await controllerHarness(t);
  await unmount();
  for(let level=0;level<3;level++)for(let hall=0;hall<3;hall++){
    await page.evaluate(({key,hall,level})=>localStorage.setItem(key,JSON.stringify({
      version:2,hall,style:'gym',level,phase:'question',quiz:0
    })),{key,hall,level});
    await mount();await control(page,'Resume section '+(hall+1)+' of 3').tap();
    await phase(page,'question');
    const [text,choices,index]=questionFor(level,hall,0);
    assert.equal(await page.locator('#ar-panel h2').textContent(),text);
    assert.equal(await page.locator('.ar-answer-list button').count(),choices.length);
    await page.evaluate(index=>{
      const btn=document.querySelectorAll('.ar-answer-list button')[index];
      btn.click();btn.click();document.querySelector('#ar-panel .ar-primary').click();
    },index);
    const state=await saved(page);
    assert.equal(state.phase,'feedback');assert.equal(state.answers.length,1);
    assert.equal(await page.locator('.ar-feedback').last().textContent(),questionFor(level,hall,0)[3]);
    await next(page,'Next fitness question');
    await answer(page,level,hall,1);
    await unmount();
  }
  assert.deepEqual(errors,[]);
});
test('backgrounded sprint keeps remaining time, three mistakes catch, retry starts clean',browserOptions,async t=>{
  const {page,unmount,errors}=await controllerHarness(t);
  await begin(page,{wait:false,buttons:false});
  await control(page,'Build your lead').tap();
  await control(page,'Start sprint').tap();
  await page.locator('#ar-phone-tap').tap();
  await page.evaluate(()=>setHidden(true));
  await page.waitForTimeout(3150);await page.evaluate(()=>setHidden(false));
  await control(page,'Keep sprinting').tap();
  for(let i=0;i<8;i++)await page.locator('#ar-phone-tap').tap();
  await phase(page,'run');await targets(page,0);
  for(let i=1;i<=3;i++){
    await advance(page,160);
    await phase(page,i===3?'caught':'feedback');
    assert.equal((await saved(page)).mistakes,i);
    if(i<3)await next(page,'Run this maze again');
  }
  await control(page,'Pick new moves').tap();await phase(page,'setup');
  assert.equal((await saved(page)).mistakes,0);assert.equal((await saved(page)).hall,0);
  await unmount();assert.deepEqual(errors,[]);
});
