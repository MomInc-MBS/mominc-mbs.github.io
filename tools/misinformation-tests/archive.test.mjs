import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {subjects} from '../../play/misinformation/catalog.js';
import {normalize} from '../../play/misinformation/engine.js';
import {openSite,browserOptions} from '../site-test.mjs';

// Control module latency independently of the verified offline pack. The public
// URLs and real service worker are exercised by check_misinformation_ui.py.
test('archive waits until requested, retries and never renders into a closed panel',browserOptions,async t=>{
 const root='play/misinformation/';
 const fixture=readFileSync(root+'index.html','utf8').replace(/<script src="\/tv\/game-loader[^>]+><\/script>/,'')
  .replace(/type="application\/mbs-script" (data-mbs-type="module" )?data-mbs-src=/g,'type="module" src=');
 let gate,loads=0,delayed;
 const retried=new Promise(resolve=>{delayed=resolve});
 const {browser,url}=await openSite(t,{intercept:async(path,req,res)=>{
  if(path==='/'+root+'fixture.html'){res.setHeader('Content-Type','text/html');res.end(fixture);return true;}
  if(path!=='/'+root+'catalog.js')return false;
  loads++;
  res.setHeader('Content-Type','text/javascript');
  if(loads===1){res.writeHead(503);res.end();return true;}
  await new Promise(resolve=>{gate=resolve;delayed()});
  res.end(readFileSync(root+'catalog.js'));
  return true;
 }});
 const context=await browser.newContext({viewport:{width:320,height:568},reducedMotion:'reduce'});
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'/'+root+'fixture.html');
 await page.locator('[data-action=launch]').waitFor();
 assert.equal(loads,0);
 await page.click('#archive-toggle');
 await page.click('#archive-list button');
 await retried;
 await page.locator('#archive-list[aria-busy=true]').waitFor();
 await page.click('#archive-close');
 const pending=await page.textContent('#archive-list');
 assert.equal(loads,2);
 gate();
 await page.evaluate(()=>import('./catalog.js?retry=2').then(()=>true));
 await page.evaluate(()=>new Promise(requestAnimationFrame));
 assert.equal(await page.textContent('#archive-list'),pending);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'archive-toggle');
 for(const query of ['', 'MÉxico','water-gate','âcçént','?!','no xyz result 931072']){
  await page.click('#archive-toggle');
  const input=page.locator('#archive-search');
  assert.equal(await input.evaluate(e=>document.activeElement===e),true);
  await input.fill('unwanted');
  await input.fill(query);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const expected=subjects.filter(s=>normalize(`${s.name} ${s.category} ${s.statement}`).includes(normalize(query)));
  const actual=await page.locator('#archive-list summary').evaluateAll(rows=>rows.map(r=>r.firstChild.textContent));
  assert.deepEqual(actual,expected.slice(0,100).map(s=>s.name));
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#archive').isVisible(),false);
 }
 assert.equal(loads,2);
 assert.deepEqual(errors,[]);
 await context.close();
});
