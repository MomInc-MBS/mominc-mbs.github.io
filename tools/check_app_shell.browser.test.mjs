import test from 'node:test';
import assert from 'node:assert/strict';
import {openSite,browserOptions} from './site-test.mjs';
import {readFileSync} from 'node:fs';

test('30 Alarm starts cancelled at GLB fetch release timers, keyboard handlers and busy owner',browserOptions,async t=>{
 const {url,browser}=await openSite(t);
 const p=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(url+'/apps/alarm/');
 await p.waitForFunction(()=>typeof document.querySelector('#start')?.onclick==='function',null,{timeout:60000});
 const result=await p.evaluate(async()=>{
  const realFetch=window.fetch, add=window.addEventListener, remove=window.removeEventListener;
  const start=document.querySelector('#start'), back=document.querySelector('#back'), timers=new Set(),keys=new Set();
  const repeat=window.setInterval,stop=window.clearInterval;
  window.addEventListener=function(k,fn,...more){if(k==='keydown')keys.add(fn);add.call(this,k,fn,...more)};
  window.removeEventListener=function(k,fn,...more){if(k==='keydown')keys.delete(fn);remove.call(this,k,fn,...more)};
  window.setInterval=function(...args){const id=repeat.apply(this,args);timers.add(id);return id};
  window.clearInterval=function(id){timers.delete(id);return stop.call(this,id)};
  let entered,release,lateFocus=0;
  window.fetch=(input,...args)=>{
   if(!String(input).endsWith('/console.glb'))return realFetch(input,...args);
   return new Promise((resolve,reject)=>{release=bad=>bad?reject(Error('late failure')):resolve(new Response(new Uint8Array()));entered()});
  };
  const issues=[];
  for(let i=0;i<30;i++){
   const seen=new Promise(r=>entered=r),opening=start.onclick();
   await seen;
   if(typeof window.MOM_APP_BUSY!=='function')issues.push('missing owner');
   const successor=()=>true;
   if(i%2)window.MOM_APP_BUSY=successor;
   back.click(); start.focus();
   release(i%3===0);await opening;
   if(document.activeElement!==start)lateFocus++;
   if(timers.size||keys.size||document.querySelector('#host').children.length)issues.push('retained resources '+i);
   if(i%2?window.MOM_APP_BUSY!==successor:!!window.MOM_APP_BUSY)issues.push('busy owner '+i);
   delete window.MOM_APP_BUSY;
  }
  window.fetch=realFetch;window.setInterval=repeat;window.clearInterval=stop;window.addEventListener=add;window.removeEventListener=remove;
  return {issues,lateFocus};
 });
 assert.deepEqual(result,{issues:[],lateFocus:0});
 await p.click('#start');await p.waitForSelector('.al:not(.flat)');
 await p.click('#back');
 assert.deepEqual(errors,[]);
});
test('late import and singleton completion never replace a newer mount, completed runs resume and editors persist',browserOptions,async t=>{
 const shell=readFileSync('apps/alarm/index.html','utf8');
 const {url,browser}=await openSite(t,{intercept(path,req,res){
  if(path==='/shell-test' || path==='/editor-test'){
   const config=path==='/shell-test'?{name:'Delayed',src:'/slow.mjs',mode:'module',mount:'mount',keepGame:true}:
    {name:'Editor',src:'/mock-editor.mjs',mode:'editor',style:'/apps/shell.css'};
   res.setHeader('Content-Type','text/html');
   res.end(shell.replace(/<script src="\/tv\/game-loader[^>]*><\/script>/,'')
    .replace(/(id="app-config">).*?(<\/script>)/,'$1'+JSON.stringify(config)+'$2')
    .replace('type="application/mbs-script" data-mbs-type="module" data-mbs-src=', 'type="module" src='));
   return true;
  }
  if(path==='/slow.mjs'||path==='/mock-editor.mjs'){
   res.setHeader('Content-Type','text/javascript');
   res.end(path==='/mock-editor.mjs'?'window.loads=(window.loads||0)+1;':`
    window.calls=[];await new Promise(r=>window.releaseImport=r);
    export async function mount(host){
     const n=window.calls.push('mount');
     const c=document.createElement('canvas'); c.tabIndex=0;host.append(c);
     await new Promise(r=>window.releaseMount=r);
     return {dispose(){window.calls.push('dispose');host.replaceChildren()},pause(){window.calls.push('pause')},resume(){window.calls.push('resume')}};
    }`);
   return true;
  }
 }});
 const p=await browser.newPage({serviceWorkers:'block'});
 await p.goto(url+'/shell-test');
 await p.click('#start');await p.waitForFunction(()=>window.releaseImport);
 await p.click('#back');await p.evaluate(()=>window.releaseImport());
 await p.click('#start');await p.waitForFunction(()=>window.releaseMount);
 assert.deepEqual(await p.evaluate(()=>window.calls),['mount']);
 await p.click('#back');await p.click('#start');
 await p.evaluate(()=>{window.releaseMount();window.releaseMount=null});
 await p.waitForFunction(()=>window.releaseMount);
 assert.deepEqual(await p.evaluate(()=>window.calls),['mount','dispose','mount']);
 await p.evaluate(()=>window.releaseMount());await p.waitForSelector('canvas:focus');
 await p.click('#back');await p.click('#start');
 assert.deepEqual(await p.evaluate(()=>window.calls),['mount','dispose','mount','pause','resume']);
 assert.equal(await p.locator('#host canvas').count(),1);
 await p.goto(url+'/editor-test');await p.click('#start');await p.waitForFunction(()=>window.loads);
 await p.click('#back');await p.click('#start');
 assert.equal(await p.evaluate(()=>window.loads),1);
});
