import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectReleases,gate,packVersion} from './check_web_release_versions.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const report = (override={})=>inspectReleases(path=>Object.hasOwn(override,path)?override[path]:read(path));
const files=()=>[read('apps/releases.json'),read('apps/releases.json.sig')];
const alarm='tv/game-packs/app-alarm.json';
const camera='little-boyfriend/app/sw.js';
const find=(r,id)=>r.entries.find(e=>e.id===id && e.platform==='pwa');

test('read-only deterministic public versions and separate release gate',()=>{
 const before=files(), a=report();
 assert.deepEqual(a,report());
 assert.equal(a.signatureChecked,false);
 assert.equal(a.entries.filter(r=>r.platform==='android').length,2);
 assert.equal(a.entries.filter(r=>r.platform==='pwa').length,8);
 assert.equal(gate(a,false),0);
 assert.equal(gate(a,true),Number(a.counts.stale!==0));
 assert.equal(packVersion(read(alarm)),packVersion(read(alarm).replaceAll('\n','\r\n')));
 const catalog=JSON.parse(before[0]);
 for (const row of catalog.apps) {
  const k=row.platform==='android'?'versionName':'version';
  row[k]=a.entries.find(e=>e.id===row.id&&e.platform===row.platform).computed;
 }
 const aligned={'apps/releases.json':JSON.stringify(catalog)};
 assert.equal(gate(report(aligned),true),0);
 const changed=report({...aligned,[alarm]:read(alarm)+' '});
 assert.equal(changed.counts.stale,1);
 assert.equal(gate(changed,true),1);
 assert.deepEqual(files(),before);
});

test('missing, invalid, duplicate, altered URLs and stale scope are distinct',()=>{
 for (const [text,want] of [['// unstamped','missing'],["const VERSION = 'x';",'invalid'],
   [read(camera)+read(camera),'invalid'],["const VERSION = 'abcdef012345';",'stale']]) {
  const r=report({[camera]:text});
  assert.equal(find(r,'lilboyfriend').status,want);
  assert.equal(gate(r,true),1);
 }
 const mutate=fn=>{
  const catalog=JSON.parse(read('apps/releases.json'));
  const row=catalog.apps.find(r=>r.id==='alarm'&&r.platform==='pwa');
  fn(catalog,row);
  return report({'apps/releases.json':JSON.stringify(catalog)});
 };
 for (const fn of [(c,r)=>c.apps.push(r),(_,r)=>{r.url+='other/'},(_,r)=>{r.version=0}]) {
  const r=mutate(fn);
  assert.equal(find(r,'alarm').status,'invalid');
  assert.equal(gate(r,false),1);
 }
 assert.equal(find(mutate((c,r)=>c.apps.splice(c.apps.indexOf(r),1)),'alarm').status,'missing');
 assert.equal(find(report({[alarm]:'{}'}),'alarm').status,'invalid');
 assert.equal(find(report({[alarm]:'{\"game\":'}),'alarm').status,'invalid');
 assert.throws(()=>report({'apps/releases.json':'{}'}));
});
