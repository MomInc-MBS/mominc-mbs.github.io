// Read-only release handoff. Never imports the signer, reads a key or rewrites the signed pair.
// node tools/check_web_release_versions.mjs [--release] > <approved evidence directory>/versions.json
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const SITE = 'https://mominc.online';
const baseline = { // declared and computed, respectively, at origin/main 8a9399de
 alarm:['2a98b0aea4ce','8e471cea178f'], corgi:['39bda4197295','47312c3eeebe'],
 fuel:['c477c1c8733e','0ea1a4c39714'], hand:['195113cb278d','07c9c0135b0e'],
 jump:['06201a4b982d','65b3e07c26fc'], misinformation:['281d39fb33d5','71d909bed0fb'],
 lilboyfriend:['d80bfa31cf45','d80bfa31cf45'], coach:['5c6d3cb605fcd2fd25fa','5c6d3cb605fcd2fd25fa']
};
const normalized = text => text.replaceAll('\r','');
export const packVersion = text => createHash('sha256').update(normalized(text)).digest('hex').slice(0,12);
const readSite = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');

export function inspectReleases(read = readSite) {
 const roster = JSON.parse(read('apps/apps.json')), catalog = JSON.parse(read('apps/releases.json'));
 if (!Array.isArray(roster.apps) || !roster.apps.length || !Array.isArray(catalog.apps) || catalog.schema !== 1) throw Error('Invalid public catalog schema');
 const entries=[], required=new Set();
 function check(a,platform,path,resolveVersion) {
  const id=a.id, key=id+'/'+platform;
  if (required.has(key)) throw Error('Duplicate roster key '+key);
  required.add(key);
  const url=SITE+path, found=catalog.apps.filter(x=>x.id===id && x.platform===platform), row=found[0];
  const declared=(platform==='android'?row?.versionName:row?.version)??null;
  const result={id,platform,url,declared,computed:null,status:'current'};
  entries.push(result);
  try {result.computed=resolveVersion();}
  catch (e) {result.status=e.code==='ENOENT'?'missing':'invalid';result.reason='source';return;}
  if (!result.computed) {result.status='missing';result.reason='stamp';return;}
  if (!row) {result.status='missing';result.reason='catalog entry';return;}
  const stampSize=(id==='coach'?20:12);
  if (found.length!==1 || row.url!==url || row.channel!=='stable' ||
      (platform==='android' ? row.package!==a.package || typeof declared!=='string' || !declared || !/^\d+\.\d+\.\d+$/.test(result.computed) || !/^\d+\.\d+\.\d+$/.test(declared) :
       typeof declared!=='string' || !/^[a-f0-9]+$/.test(declared) || !/^[a-f0-9]+$/.test(result.computed) || declared.length!==stampSize || result.computed.length!==stampSize)) {
   result.status='invalid';result.reason='duplicate, URL, channel, package or version';return;
  }
  if (declared===result.computed) return;
  result.status='stale';
  const previous=platform==='pwa' && baseline[id];
  result.drift=previous && previous[0]!==previous[1] && declared===previous[0]?
   (result.computed===previous[1]?'baseline':'changed-since-baseline'):'new';
 }
 for (const a of roster.apps) {
  if (!/^[a-z0-9-]+$/.test(a.id)) throw Error('Invalid roster id');
  if (a.type==='apk') check(a,'android','/'+(a.apk||a.href).replace(/^\//,''),()=>a.version);
  const pack=a.web?.pack || a.pack;
  if (a.type==='pwa' || pack) {
   check(a,'pwa','/apps/'+a.id+'/',()=>{
    if (pack!=='app-'+a.id) throw Error('Unexpected pack path');
    const data=read('tv/game-packs/'+pack+'.json');
    if (JSON.parse(data).game!==pack) throw Error('Wrong pack');
    return packVersion(data);
   });
  } else if (a.id==='lilboyfriend' || (a.id==='coach' && a.status==='ready')) {
   const folder=a.id==='coach'?'apps/coach':'little-boyfriend/app';
   check(a,'pwa','/'+folder+'/',()=>{
    const re=a.id==='coach'?/^const SHELL='myr5-coach-shell-([^']*)';/gm:/^const VERSION = '([^']*)';/gm;
    const stamps=[...normalized(read(folder+'/sw.js')).matchAll(re)];
    if (stamps.length>1) throw Error('Multiple stamps');
    return stamps[0]?.[1];
   });
  }
 }
 for (const row of catalog.apps) if (!required.has(row.id+'/'+row.platform))
  entries.push({id:row.id,platform:row.platform,status:'invalid',reason:'unexpected entry'});
 const counts=Object.fromEntries(['current','stale','missing','invalid'].map(k=>[k,entries.filter(e=>e.status===k).length]));
 return {schema:1,baseline:'8a9399de',unsigned:true,signatureChecked:false,entries,counts,
  releaseReady:entries.length>0 && entries.every(e=>e.status==='current')};
}
export function gate(report,release) {
 return release ? Number(!report.releaseReady) : Number(!!(report.counts.invalid || report.counts.missing));
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
 try {
  const report=inspectReleases();
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
  process.exitCode=gate(report,process.argv.includes('--release'));
 } catch (e) {
  process.stdout.write(JSON.stringify({unsigned:true,releaseReady:false,status:e.code==='ENOENT'?'missing':'invalid'})+'\n');
  process.exitCode=1;
 }
}
