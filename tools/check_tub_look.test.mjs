import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PAPER_PALETTES} from '../tv/channels/girlfriend-roster.js';
import {LOOK_KEY,COLORS,MOTIFS,defaults,validated,loadLook,saveLook,studioLabel,inkFor,tiltFor} from '../arcade/tub-flight/tub-look.mjs';
const shared=JSON.parse(readFileSync(new URL('./fixtures/arcade-cosmetics-v1.json',import.meta.url)));
const custom=shared.storage[LOOK_KEY];
const mock=()=>{
  const entries=new Map();
  return {getItem:key=>entries.get(key)??null,removeItem:key=>entries.delete(key),setItem:(key,value)=>entries.set(key,value),entries};
};

test('Fuel consumes the shared v1 appearance fixture and only the checked site palette',()=>{
  assert.deepEqual(validated(custom),custom);
  assert.deepEqual(PAPER_PALETTES.map(p=>[p.name,p.primary]),COLORS);
  assert.deepEqual(MOTIFS.map(([id])=>id),shared.textures);
  assert.deepEqual(validated(defaults()),defaults());
  for(let colorId=0;colorId<24;colorId++)for(const textureId of shared.textures){
    const body={colorId,textureId},look=validated({...custom,body});
    assert.deepEqual(look.body,body);
  }
  for(const textureId of [-1,2,39,41,43,45,46,48,null,'graph','47','site:bogus',{}])
    assert.equal(validated({...custom,body:{colorId:0,textureId}}).body.textureId,null);
  for(const colorId of [-1,24,1.5,'1','#ff00ee']) assert.equal(validated({...custom,body:{colorId,textureId:null}}),null);
});

test('cosmetic storage tolerates denial and corruption, never touching settings, studio, receipts or scores',()=>{
  const store=mock();assert.ok(saveLook(custom,store));
  assert.equal(store.entries.size,1);
  assert.deepEqual(loadLook(store),custom);
  assert.ok(saveLook(null,store));assert.equal(store.entries.size,0);
  for(const bad of [null,17,{},'x'.repeat(2000),{...custom,body:{}},{...custom,trim:'url()'},...[
    {template:['electric']},{template:'__proto__'},{icon:'javascript:'},{font:'x'},{title:'<svg>'},{shape:7},
    {artData:'https://example.invalid/private.png'},{title:'x'.repeat(38)},{subtitle:{}}].map(fields=>({...custom,label:{...custom.label,...fields}}))
  ]){
    store.setItem(LOOK_KEY,JSON.stringify(bad));assert.equal(loadLook(store),null);
  }
  const denied={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};
  assert.equal(loadLook(denied),null);assert.equal(saveLook(custom,denied),false);assert.equal(saveLook(null,denied),false);
});

test('explicit studio import is bounded, text-only and read-only',()=>{
  const store=mock(),key='mbs-fuel-studio-v1';
  assert.equal(studioLabel(store),null);
  const draft={version:1,label:{...custom.label,title:'NIGHT <FLIGHT!!>',artData:'data:image/png;base64,'+'x'.repeat(349000)},words:['other'],scoops:['powder']};
  const text=JSON.stringify(draft);store.setItem(key,text);
  const out=studioLabel(store);
  assert.equal(out.icon,'moon');assert.ok(out.title.length<=12);assert.doesNotMatch(out.title,/[<>]/);
  assert.equal(out.artData,undefined);assert.equal(out.words,undefined);
  assert.equal(store.getItem(key),text);
  assert.ok(saveLook({...custom,label:out},store));
  assert.ok(store.getItem(LOOK_KEY).length<1200);
  assert.equal(store.getItem(key),text);
  store.setItem(key,'a'.repeat(500000));assert.equal(studioLabel(store),null);
});

test('legible emblem ink and tilt stay within the original flight envelope',()=>{
  assert.equal(inkFor('#ffffff'),'#000000');assert.equal(inkFor('#000000'),'#ffffff');
  assert.equal(tiltFor(-500),-.2);assert.equal(tiltFor(1110),.3);assert.equal(tiltFor(-245),-245/1300);
});

test('the Fuel pack carries the editor, studio painter, original game and shared motifs',()=>{
  const pack=readFileSync(new URL('../tv/game-packs/app-fuel.json',import.meta.url),'utf8');
  for(const path of ['arcade/tub-flight/tub-look.mjs','arcade/tub-flight/tub-editor.mjs','tv/channels/fuel-label.mjs',
    'apps/jump/patterns.mjs','arcade/tub-flight/engine.mjs','arcade/tub-flight/game.mjs'])assert.ok(pack.includes(path),path);
});
