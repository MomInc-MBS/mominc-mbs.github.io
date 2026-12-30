import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import vm from 'node:vm';

const root=new URL('../little-boyfriend/',import.meta.url);
const script=readFileSync(new URL('app/sw.js',root),'utf8');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const origin='https://local.invalid/little-boyfriend/app/';
const set='20a79697b5ad178d602b5c6a65cf6440029ac3227a929a095f4acece89ee4502';
const bytes=13399448;
const disk=path=>readFileSync(new URL('face-packs/'+set+'/'+path,root));
function fixture(){
 const events={},requests=[],stores=new Map(),state={};
 const caches={
  has:async key=>stores.has(key),delete:async key=>stores.delete(key),keys:async()=>[...stores.keys()],
  async open(key){
   if(!stores.has(key))stores.set(key,new Map());
   const store=stores.get(key);
   return {
    async match(url){const entry=store.get(String(url));return entry&&new Response(entry[0],{headers:entry[1]});},
    async put(url,response){
     if(state.quota&&url.endsWith('.wasm'))throw Error('quota');
     store.set(String(url),[new Uint8Array(await response.arrayBuffer()),Object.fromEntries(response.headers)]);
    }
   };
  }
 };
 const fetch=async(url,options)=>{
  assert.equal(options.mode,'same-origin');assert.equal(options.redirect,'error');assert.equal(options.credentials,'omit');
  assert.ok(url.startsWith(origin.replace(/app\/$/,'face-packs/'+set+'/')));
  const path=url.split(set+'/')[1];
  requests.push(path);
  const data=disk(path);
  if(state.corrupt&&path.endsWith('.task'))data[10]^=0xff;
  if(state.size)return new Response(data.subarray(1),{headers:{'content-type':'application/octet-stream'}});
  const response=new Response(data,{headers:{'content-type':state.mime?'text/html':path.endsWith('.task')?'application/octet-stream':path.endsWith('.wasm')?'application/wasm':'text/javascript'}});
  if(state.redirect)Object.defineProperty(response,'redirected',{value:true});
  return response;
 };
 const sandbox={self:{location:new URL(origin+'sw.js'),addEventListener:(event,fn)=>events[event]=fn},URL,Response,crypto:webcrypto,caches,fetch};
 vm.runInNewContext(script+'\n;this.meta={FACE_SET,FACE_CACHE,FACE_ROOT,FACE_FILES,VERSION,PRECACHE};',sandbox);
 const meta=sandbox.meta;
 const send=async(command,overrides={})=>{
  let pending,result;
  events.message({data:{type:'LBF_FACE',set,acceptBytes:bytes,command,...overrides},source:{url:origin},ports:[{postMessage:r=>result=r,close(){}}],waitUntil:p=>pending=p});
  await pending;return result;
 };
 const get=path=>{let pending;events.fetch({request:new Request(meta.FACE_ROOT+path),respondWith:p=>pending=p});return pending;};
 return {meta,state,requests,stores,caches,send,get};
}

test('exact immutable IDs, scoped stamp, licence and zero opt-in assets in base packs',()=>{
 const {meta}=fixture();
 assert.equal(meta.FACE_SET,set);
 let table='',sum=0;
 for(const row of meta.FACE_FILES){
  const data=disk(row.path);
  assert.equal(data.length,row.bytes);assert.equal(sha(data),row.sha256);
  table+=row.path+'\t'+row.bytes+'\t'+row.sha256+'\n';sum+=row.bytes;
 }
 assert.equal(sum,bytes);assert.equal(sha(table),set);assert.equal(meta.FACE_FILES.length,4);
 assert.equal(meta.PRECACHE.length,90);assert.ok(meta.PRECACHE.includes('face-worker.js'));
 assert.ok(!meta.PRECACHE.some(f=>/face-packs|__face|landmarker|vision_bundle|vision_wasm/.test(f)));
 const packs=new URL('../tv/game-packs/',root);
 for(const file of readdirSync(packs).filter(f=>f.endsWith('.json')))
  assert.ok(!readFileSync(new URL(file,packs),'utf8').includes('/little-boyfriend/face-packs/'));
 const stamp=code=>{
  const hash=createHash('sha256');
  for(const file of [...meta.PRECACHE,'sw.js'].sort()){
   const data=file==='sw.js'?code.replace(/\/\*LBF_STAMP_START\*\/[\s\S]*?\/\*LBF_STAMP_END\*\//,''):readFileSync(new URL('app/'+file,root));
   hash.update(file+'\0').update(data).update('\0');
  }
  return hash.digest('hex').slice(0,12);
 };
 assert.equal(stamp(script),meta.VERSION);
 assert.notEqual(stamp(script.replace(set,'f'.repeat(64))),meta.VERSION);
 const html=readFileSync(new URL('app/index.html',root),'utf8');
 assert.match(html,/MediaPipe Tasks Vision 0\.10\.14 and Face Landmarker float16 v1/);
 const licence=html.match(/<pre>([\s\S]*?)<\/pre>/)[1].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
 assert.equal(sha(licence),'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30');
});

test('consent, four checked files, offline reuse, corruption, eviction and explicit removal',async()=>{
 const {meta,send,get,requests,stores}=fixture();
 assert.equal((await send('status')).ready,false);
 assert.equal((await send('install',{set:'old'})).ok,false);
 assert.equal((await send('install',{acceptBytes:0})).ok,false);
 assert.equal((await get('vision_bundle.mjs')).status,404);
 assert.equal(requests.length,0);
 assert.equal((await send('install')).ready,true);
 assert.equal((await send('install')).ready,true);
 assert.equal(requests.length,4);
 const entries=stores.get(meta.FACE_CACHE);
 for(const row of meta.FACE_FILES){
  const r=await get(row.path);
  assert.equal(r.headers.get('content-type'),row.mime);
  assert.equal(sha(Buffer.from(await r.arrayBuffer())),row.sha256);
 }
 assert.equal((await get('other.js')).status,404);
 assert.equal((await get('vision_bundle.mjs?ignore')).status,404);
 entries.get(meta.FACE_ROOT+'vision_bundle.mjs')[0][0]^=1;
 assert.equal((await get('vision_bundle.mjs')).status,404);
 assert.equal((await send('status')).ready,false);
 entries.delete(meta.FACE_ROOT+'face_landmarker.task');
 assert.equal((await get('face_landmarker.task')).status,404);
 assert.equal(requests.length,4);
 assert.equal((await send('install')).ready,true);
 assert.equal(requests.length,8);
 assert.equal((await send('remove')).ready,false);
 assert.equal(stores.has(meta.FACE_CACHE),false);
});

test('bad MIME, redirect, size, digest and quota preserve the last complete set',async()=>{
 const {meta,state,send,get,stores}=fixture();
 stores.set('mbs-lbf-face-v1-previous',new Map([['ok',true]]));
 stores.set('unrelated',new Map());
 for(const key of ['mime','redirect','size','corrupt','quota']){
  state[key]=true;
  assert.equal((await send('install')).ok,false,key);
  assert.equal((await get('vision_bundle.mjs')).status,404);
  assert.ok(!stores.has(meta.FACE_CACHE));
  assert.ok(stores.get('mbs-lbf-face-v1-previous').get('ok'));
  assert.ok(stores.has('unrelated'));
  state[key]=false;
 }
});
