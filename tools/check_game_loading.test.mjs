import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash, webcrypto} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('game-assets-sw.js', root), 'utf8');
const origin = 'https://mominc.online';
const turn = () => new Promise(resolve => setImmediate(resolve));
function file(url, body) {
  body = Buffer.from(body);
  return {url, bytes: body.length, revision: createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex')};
}
function pack(game, assets, fontStyles = []) {return {schema: 1, game, version: 'test', assets, fontStyles};}
function storage() {
  const stores = new Map();
  return {stores, async open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const map = stores.get(name), key = request => typeof request === 'string' ? request : request.url;
    return {async match(request) {return map.get(key(request))?.clone();},
      async put(request, response) {map.set(key(request), new Response(await response.arrayBuffer(), {headers: response.headers, status: response.status}));},
      async keys() {return Array.from(map.keys(), url => new Request(url));}};
  }};
}
function worker(packs, bodies, caches = storage()) {
  const listeners = {}, requests = [], state = {offline: false, hold: null};
  const fetch = async input => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    requests.push(url.href);
    if (state.offline) throw Error('offline');
    if (state.hold) await state.hold(url);
    if (url.pathname.startsWith('/tv/game-packs/')) {
      const p = packs[url.pathname.split('/').pop().replace('.json', '')];
      return new Response(JSON.stringify(p), {status: p ? 200 : 404});
    }
    const body = bodies[url.origin === origin ? url.pathname : url.href];
    if (body instanceof Error) throw body;
    return new Response(body ?? 'missing', {status: body === undefined ? 404 : 200, headers: {'content-type': url.pathname.endsWith('.html') ? 'text/html' : url.pathname.endsWith('.webm') ? 'video/webm' : url.pathname.endsWith('.png') ? 'image/png' : 'application/octet-stream'}});
  };
  const context = vm.createContext({self: {location: {origin}, addEventListener(type, listener) {listeners[type] = listener;},
    skipWaiting: async () => {}, clients: {claim: async () => {}}}, caches, fetch, Response, Request, Headers,
    Blob, URL, crypto: webcrypto, Uint8Array, Map, Set, console});
  vm.runInContext(source, context);
  return {requests, state, caches,
    send(game) {
      const messages = []; let done;
      listeners.message({data: {type: 'PREPARE_GAME', game}, ports: [{postMessage(message) {messages.push(message);}, close() {}}],
        waitUntil(promise) {done = promise;}});
      return {messages, done};
    },
    async get(path, {range, navigate = false, destination = ''} = {}) {
      let response;
      const request = {url: new URL(path, origin).href, method: 'GET', destination, mode: navigate ? 'navigate' : 'cors', headers: new Headers(range ? {range} : {})};
      listeners.fetch({request, respondWith(promise) {response = promise;}});
      return response;
    }};
}

test('only the selected game downloads; readiness waits for the last file', async () => {
  const assets = [file('/intro.js', 'intro'), file('/later.glb', 'later')];
  const w = worker({armie: pack('armie', assets), corgi: pack('corgi', [file('/other.png', 'other')])}, {'/intro.js': 'intro', '/later.glb': 'later'});
  let release; const hold = new Promise(resolve => {release = resolve;});
  w.state.hold = url => url.pathname === '/later.glb' ? hold : undefined;
  const job = w.send('armie');
  await turn(); await turn();
  assert.ok(!job.messages.some(m => m.type === 'ready'));
  release(); await job.done;
  assert.equal(job.messages.at(-1).type, 'ready');
  assert.ok(!w.requests.some(url => url.includes('corgi') || url.includes('other.png')));
  assert.equal(await (await w.get('/later.glb?v=scene2')).text(), 'later');
});

test('Misinformation has a registered worker route, mounts after download, and can reopen offline', async () => {
  const route = '/play/misinformation/index.html';
  const html = readFileSync(new URL(route.slice(1), root), 'utf8');
  assert.match(html, /data-game="misinformation"/);
  assert.match(html, /application\/mbs-script[\s\S]*data-mbs-src="app\.js"/);
  assert.match(readFileSync(new URL('play/misinformation/app.js', root), 'utf8'), /MBS_LOAD\?\.finish\(/);
  const assets = [file(route, html)];
  const w = worker({misinformation: pack('misinformation', assets)}, {[route]: html});
  const job = w.send('misinformation');
  assert.ok(job.done, 'the service worker must recognize the new game instead of silently ignoring it');
  await job.done;
  assert.equal(job.messages.at(-1).type, 'ready');
  w.state.offline = true;
  assert.equal(await (await w.get('/play/misinformation/', {navigate: true})).text(), html);
});

test('large models download fully, report bytes, and are shared across paths and games', async () => {
  const body = Buffer.alloc(9 * 1024 * 1024, 77);
  const first = file('/armie/family.glb', body), second = {...first, url: '/handborne/family.glb'};
  const w = worker({armie: pack('armie', [first, second]), handborne: pack('handborne', [second])}, {[first.url]: body});
  const a = w.send('armie'); await a.done;
  assert.equal(a.messages.at(-1).type, 'ready');
  assert.equal(a.messages.filter(m => m.type === 'progress').at(-1).loaded, body.length);
  const b = w.send('handborne'); await b.done;
  assert.equal(w.requests.filter(url => url.includes('.glb')).length, 1);
  w.state.offline = true;
  assert.equal((await (await w.get('/handborne/family.glb?style=2')).arrayBuffer()).byteLength, body.length);
});

test('an interrupted download never commits and retry keeps completed files', async () => {
  const assets = [file('/a.png', 'a'), file('/b.glb', 'bb')];
  const bodies = {'/a.png': 'a', '/b.glb': Error('interrupted')};
  const w = worker({armie: pack('armie', assets)}, bodies);
  const first = w.send('armie'); await first.done;
  assert.equal(first.messages.at(-1).type, 'error');
  assert.equal(w.caches.stores.get('mbs-game-index-v1').size, 0);
  bodies['/b.glb'] = 'bb';
  const next = w.send('armie'); await next.done;
  assert.equal(next.messages.at(-1).type, 'ready');
  assert.equal(w.requests.filter(url => new URL(url).pathname === '/a.png').length, 1);
});

test('a same-size corrupted update leaves the last complete pack usable', async () => {
  const packs = {armie: pack('armie', [file('/a.png', 'old')])}, bodies = {'/a.png': 'old'};
  const w = worker(packs, bodies);
  await w.send('armie').done;
  packs.armie = pack('armie', [file('/a.png', 'new')]); bodies['/a.png'] = 'bad';
  const update = w.send('armie'); await update.done;
  assert.equal(update.messages.at(-1).type, 'error');
  assert.equal(await (await w.get('/a.png')).text(), 'old');
  bodies['/a.png'] = 'new'; await w.send('armie').done;
  assert.equal(await (await w.get('/a.png')).text(), 'new');
});

test('worker restarts and offline page entries reuse the committed pack', async () => {
  const p = {armie: pack('armie', [file('/games/armie/index.html', '<p>Armie</p>')])};
  const w = worker(p, {'/games/armie/index.html': '<p>Armie</p>'}); await w.send('armie').done;
  const restarted = worker(p, {}, w.caches); restarted.state.offline = true;
  const job = restarted.send('armie'); await job.done;
  assert.equal(job.messages.at(-1).type, 'ready');
  assert.equal(await (await restarted.get('/games/armie/', {navigate: true})).text(), '<p>Armie</p>');
});

test('audio and video range requests work offline, including suffix and invalid ranges', async () => {
  const w = worker({mominc: pack('mominc', [file('/movie.mp4', '0123456789')])}, {'/movie.mp4': '0123456789'});
  await w.send('mominc').done; w.state.offline = true;
  for (const [range, text] of [['bytes=2-4', '234'], ['bytes=7-', '789'], ['bytes=-3', '789'], ['bytes=8-999', '89']]) {
    const response = await w.get('/movie.mp4?v=1', {range});
    assert.equal(response.status, 206); assert.equal(await response.text(), text);
  }
  assert.equal((await w.get('/movie.mp4', {range: 'bytes=50-60'})).status, 416);
});

test('concurrent page and iframe requests share the same download', async () => {
  const w = worker({armie: pack('armie', [file('/a.glb', 'model')])}, {'/a.glb': 'model'});
  const a = w.send('armie'), b = w.send('armie'); await Promise.all([a.done, b.done]);
  assert.equal(a.messages.at(-1).type, 'ready'); assert.equal(b.messages.at(-1).type, 'ready');
  assert.equal(w.requests.filter(url => url.includes('.glb')).length, 1);
});

test('fonts used later in a game are cached before readiness', async () => {
  const css = 'https://fonts.googleapis.com/css2?family=Anton', font = 'https://fonts.gstatic.com/anton/test.woff2';
  const w = worker({fuel: pack('fuel', [file('/game.js', 'game')], [css])}, {'/game.js': 'game', [css]: `@font-face{src:url(${font})}`, [font]: 'font'});
  const job = w.send('fuel'); await job.done;
  assert.equal(job.messages.at(-1).type, 'ready'); w.state.offline = true;
  assert.equal(await (await w.get(font)).text(), 'font');
});

test('invalid pack paths and storage failures never release the game', async () => {
  const bad = worker({armie: pack('armie', [{...file('/a', 'a'), url: 'https://elsewhere.test/a'}])}, {});
  const first = bad.send('armie'); await first.done; assert.equal(first.messages.at(-1).type, 'error');
  const caches = storage(), open = caches.open;
  caches.open = async name => {const cache = await open(name); if (name === 'mbs-game-files-v1') cache.put = async () => {throw Object.assign(Error('full'), {name: 'QuotaExceededError'});}; return cache;};
  const full = worker({armie: pack('armie', [file('/a', 'a')])}, {'/a': 'a'}, caches);
  const second = full.send('armie'); await second.done;
  assert.match(second.messages.at(-1).message, /not enough space/);
});

test('Armie entry pack includes intro, every selectable family, lab, and coach styles', () => {
  const p = JSON.parse(readFileSync(new URL('tv/game-packs/armie.json', root)));
  const urls = new Set(p.assets.map(a => a.url));
  for (const file of ['index.html', 'intro.js', 'lab.html', 'lab.js', 'maze-scene.js', 'maze-ui.mjs', 'myr5/models/myr5.glb', 'myr5/models/anatomy.glb', 'myr5/models/hands-v2.glb']) assert.ok(urls.has('/tv/assets/armie-intro/' + file), file);
  for (let i = 0; i < 23; i++) {
    assert.ok(urls.has((i < 20 ? '/tv/assets/armie-intro/models/' : '/handborne/models/') + `family-${String(i).padStart(2, '0')}.glb`));
    assert.ok(urls.has('/tv/assets/armie-intro/myr5/styles/' + String(i).padStart(2, '0') + '.png'));
  }
  assert.ok(!urls.has('/handborne/downloads/handborne.zip'));
});


// Decoded at the original channel's ten slots, in source order. The seventh
// payload is the same PNG that the lab already uses.
const armieMedia=[
  ['/tv/assets/armie-intro/media/01-hall.png',2444464,'8f944c46b1502d589151043161dddcac65e49b49407a146c7b0c0179afc969a1'],
  ['/tv/assets/armie-intro/media/02-hall.png',2750303,'b4a9cd138b22145f80c3b0ff0e3b27ca0f784b787a7f3f6365366f15dc4848ab'],
  ['/tv/assets/armie-intro/media/03-hall.png',3030133,'b5732ac7b43c1ddb4edc6b2c0106fe2df181cdc3315f8928e5f1b87f3feebceb'],
  ['/tv/assets/armie-intro/media/04-fork.png',2551199,'34cc1a11363389f54f2c2f6a323f1d6ed03cfd0afdce80d5765d89b47e153f01'],
  ['/tv/assets/armie-intro/media/05-fork.png',2886368,'856d1cdda2b5c846cfa88ca48f56f9a52146dcd5ece575c7edb675630f8a5f39'],
  ['/tv/assets/armie-intro/media/06-fork.png',3193709,'634eb595febb2244cb5955a48cdb30e1222738c5283d2cc9f19257715908b14f'],
  ['/tv/assets/armie-intro/coach.png',2174504,'630a58ead77c54e364ef089a6e2e3b1f5adecd2cd23ef284b3931f32ef3b1a9f'],
  ['/tv/assets/armie-intro/media/08-run.webm',1548220,'5a9e65b23a1b18318797724bf24addf45366bca9ce1f249846b9e8a02346149a'],
  ['/tv/assets/armie-intro/media/09-run.webm',1614887,'b0ded48d2672eee483362dd0e9daaf3a4cd41760438c638231dd17e428c56a2e'],
  ['/tv/assets/armie-intro/media/10-run.webm',1816940,'5e40b5588cd60a8ceceb76ef710a7ba9952679e45bf31ba4bab57c6b40c01959']
];
test('all ten original Armie media slots resolve from both launchers, unmodified, inside the entry pack', async () => {
  const channel=readFileSync(new URL('tv/channels/armie.html',root),'utf8');
  const p=JSON.parse(readFileSync(new URL('tv/game-packs/armie.json',root)));
  assert.ok(Buffer.byteLength(channel)<100*1024);
  assert.doesNotMatch(channel,/data:(?:image\/png|video\/webm);base64,/);
  const bodies={},media=[];
  let pos=-1;
  for(const [url,size,expected] of armieMedia){
    for(const entry of ['/tv/?ch=armie','/games/armie/','/tv/assets/armie-intro/index.html']){
      assert.equal(new URL(url,origin+entry).href,origin+url);
    }
    const slot=channel.indexOf(url);
    assert.ok(slot>pos,url+' should remain in source order');pos=slot;
    const body=readFileSync(new URL(url.slice(1),root));
    assert.equal(body.length,size);
    assert.equal(createHash('sha256').update(body).digest('hex'),expected);
    const record=file(url,body);
    assert.deepEqual(p.assets.find(a=>a.url===url),record);
    media.push(record);bodies[url]=body;
  }
  const w=worker({armie:pack('armie',media)},bodies);
  const prep=w.send('armie');await prep.done;
  assert.equal(prep.messages.at(-1).type,'ready');
  w.state.offline=true;
  for(const [url,size] of armieMedia){
    const video=url.endsWith('.webm'),destination=video?'video':'image';
    const response=await w.get(url,{destination});
    assert.equal(response.headers.get('Content-Type'),video?'video/webm':'image/png');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),bodies[url]);
    if(!video)continue;
    for(const [range,a,b] of [['bytes=0-1023',0,1023],['bytes=1015-2999',1015,2999],['bytes=-129',size-129,size-1]]){
      const chunk=await w.get(url,{destination,range});
      assert.equal(chunk.status,206);
      assert.equal(chunk.headers.get('Content-Range'),'bytes '+a+'-'+b+'/'+size);
      assert.equal(chunk.headers.get('Content-Type'),'video/webm');
      assert.deepEqual(Buffer.from(await chunk.arrayBuffer()),bodies[url].subarray(a,b+1));
    }
  }
});

test('every game page has the early loader and both mount paths wait before fetching', () => {
  for (const group of ['games', 'play']) for (const slug of readdirSync(new URL(group + '/', root)).filter(x => !x.includes('.') && x !== 'sag')) {
    const html = readFileSync(new URL(`${group}/${slug}/index.html`, root), 'utf8');
    assert.ok(html.indexOf('/tv/game-loader.js') < html.indexOf('</head>'));
  }
  const runtime = readFileSync(new URL('tv/channel-runtime.js', root), 'utf8');
  assert.ok(runtime.indexOf('MBS_LOAD?.prepare(name)') < runtime.indexOf('return fetch('));
  const mount = readFileSync(new URL('tv/mount.js', root), 'utf8');
  assert.ok(mount.indexOf('MBS_LOAD?.prepare(slug)') < mount.indexOf('fetch("channels/"'));
  const armie = readFileSync(new URL('tv/assets/armie-intro/index.html', root), 'utf8');
  assert.match(armie, /type="application\/mbs-script"[^>]*data-mbs-src="\.\/intro.js/);
  const gala = readFileSync(new URL('tv/games/goon/index.html', root), 'utf8');
  assert.match(gala, /data-mbs-defer="true"[^>]*index-gala-classic.js/);
  assert.doesNotMatch(gala, /war-room\.js|ammo\.js|hologram/);
  const boot = readFileSync(new URL('gala/war-room-boot.js', root), 'utf8');
  assert.ok(boot.indexOf('GalaWarRoomAccess.enter') < boot.indexOf('await window.MBS_LOAD?.ready'));
  assert.ok(boot.indexOf('await window.MBS_LOAD?.ready') < boot.indexOf("script('/tv/mount.js')"));
  assert.ok(boot.indexOf('await window.MBS_LOAD?.ready') < boot.indexOf("import('/tv/games/goon/assets/index-W2w8AfON.js"));
  for (const entry of ['play/war-room/index.html', 'tv/games/goon/war-room.html']) {
    const html = readFileSync(new URL(entry, root), 'utf8');
    assert.match(html, /war-room-access\.js/);
    assert.match(html, /war-room-boot\.js/);
    assert.ok(html.indexOf('/tv/game-loader.js') < html.indexOf('</head>'));
  }
});

test('Gala and War Room keep separate game bundles and retain the clearance check', () => {
  const urls = game => new Set(JSON.parse(readFileSync(new URL(`tv/game-packs/${game}.json`, root))).assets.map(asset => asset.url));
  const gala = urls('goon'), war = urls('war-room');
  assert.ok(gala.has('/tv/games/goon/assets/index-gala-classic.js'));
  assert.ok(!gala.has('/tv/games/goon/assets/index-W2w8AfON.js'));
  assert.ok(!gala.has('/gala/war-room.js'));
  assert.ok(war.has('/tv/games/goon/assets/index-W2w8AfON.js'));
  assert.ok(!war.has('/tv/games/goon/assets/index-gala-classic.js'));
  assert.ok(war.has('/gala/war-room-access.js'));
  assert.ok(war.has('/gala/war-room-boot.js'));
});

function page(path, scripts = [], search = '') {
  const callbacks = {}, attrs = new Set(), nodes = new Map(), ports = [], executed = [];
  function element(tag) {
    const classes = new Set();
    const node = {tag, dataset: {}, hidden: false, children: [], isConnected: false, textContent: '',
      classList: {add: k => classes.add(k), remove: k => classes.delete(k), contains: k => classes.has(k),
        toggle: (k, on) => on ? classes.add(k) : classes.delete(k)},
      style: {setProperty(k, v) {this[k] = v;}},
      setAttribute(key, value) {this[key] = value;}, removeAttribute(key) {delete this[key];},
      contains(target) {return target === this || this.children.includes(target);},
      append(child) {child.isConnected = true;this.children.push(child); if(child.id) nodes.set(child.id, child);},
      remove() {this.isConnected = false;}, querySelector(selector) {return this.parts?.[selector];}};
    Object.defineProperty(node, 'innerHTML', {set() {this.parts = Object.fromEntries(['h1', 'progress', 'p', 'button', 'img'].map(key => [key, element(key)]));
      const battery = this.parts['.mbs-batt'] = element('div');
      battery.parts = {b: element('b')};
      this.children = Object.values(this.parts);}});
    return node;
  }
  const document = {readyState: 'loading', body: element('body'), head: element('head'), images: [],
    documentElement: {dataset: {}, setAttribute(key) {attrs.add(key);}, removeAttribute(key) {attrs.delete(key);}},
    getElementById: id => nodes.get(id), createElement: element,
    addEventListener(type, listener) {(callbacks[type] ||= []).push(listener);},
    querySelectorAll: () => scripts};
  for (const old of scripts) old.replaceWith = script => {
    executed.push(script.src);
    setImmediate(() => script.onload?.());
  };
  const serviceWorker = {controller: {scriptURL: origin + '/game-assets-sw.js', postMessage(_, sent) {ports.push(sent[0]);}},
    ready: Promise.resolve(), async register() {return {active: this.controller};}};
  const window = {dispatchEvent() {}};
  vm.runInNewContext(readFileSync(new URL('tv/game-loader.js', root), 'utf8'), {window, document,
    location: {pathname: path, origin, search, reload() {}}, navigator: {serviceWorker},
    URL, URLSearchParams, MessageChannel, Event, setTimeout, clearTimeout,
    requestAnimationFrame: fn => setImmediate(fn), MutationObserver: class {observe() {} disconnect() {}}});
  return {window, document, attrs, ports, executed, nodes,
    input(type, target, activate = () => {}) {
      const event = {target, defaultPrevented: false, stopped: false,
        preventDefault() {this.defaultPrevented = true;}, stopImmediatePropagation() {this.stopped = true;}};
      for (const callback of callbacks[type] || []) {callback(event); if (event.stopped) break;}
      if (!event.stopped) activate();
      return event;
    },
    domReady() {document.readyState = 'interactive';callbacks.DOMContentLoaded?.forEach(fn => fn());}};
}

test('a pending TV download keeps projected cabinet controls active and blocks game input', async t => {
  const p = page('/tv/', [], '?ch=armie');
  t.after(async () => {
    p.ports.forEach(port => port.postMessage({type: 'ready'}));
    await p.window.MBS_LOAD.finish();
    p.ports.forEach(port => port.close());
  });
  p.domReady(); await turn(); await turn();
  assert.ok(p.attrs.has('data-game-loading'));
  // Include a child hit target: SVGs inside Power/dial buttons must find the cabinet ancestor.
  const target = ancestor => ({closest(selector) {return selector.split(',').some(s => s.trim() === ancestor) ? this : null;}});
  let powerClicks = 0;
  const power = p.input('click', target('.off3d'), () => powerClicks++);
  assert.equal(power.defaultPrevented, false, 'the projected Power click reaches its real-power forwarding listener');
  assert.equal(powerClicks, 1);
  for (const type of ['pointerdown', 'click', 'keydown']) {
    for (const ancestor of ['.off3d', '.panel']) {
      assert.equal(p.input(type, target(ancestor)).stopped, false, `${type} reaches wires/dial/cabinet controls`);
    }
    let gameActions = 0;
    const game = p.input(type, target('#channel'), () => gameActions++);
    assert.equal(game.defaultPrevented, true);
    assert.equal(game.stopped, true);
    assert.equal(gameActions, 0, 'game input stays blocked until its download finishes');
  }
  assert.ok(p.attrs.has('data-game-loading'), 'cabinet input does not release the download gate');
  p.ports[0].postMessage({type: 'ready'});
  await p.window.MBS_LOAD.finish();
  assert.equal(p.input('click', target('#channel')).stopped, false);
  p.ports.forEach(port => port.close());
});

test('a failed page download keeps character selection covered until Retry succeeds', async () => {
  const p = page('/tv/', [], '?ch=corgi');
  await turn();await turn();
  p.domReady();
  const finishing = p.window.MBS_LOAD.finish();
  p.ports[0].postMessage({type:'progress',loaded:1,total:4});
  await turn();await turn();
  const battery = p.nodes.get('mbs-game-loading').querySelector('.mbs-batt');
  assert.equal(battery.querySelector('b').textContent,'25%');
  assert.equal(battery.style['--p'],'25%');
  p.ports[0].postMessage({type: 'error', message: 'Download interrupted'});
  await turn();await turn();
  const overlay = p.nodes.get('mbs-game-loading');
  assert.ok(p.attrs.has('data-game-loading')); assert.equal(overlay.querySelector('button').hidden, false);
  overlay.querySelector('button').onclick();
  await turn();await turn();
  p.ports[1].postMessage({type: 'ready'});
  await finishing;
  assert.ok(!p.attrs.has('data-game-loading')); assert.equal(overlay.isConnected, false);
  p.ports.forEach(port => port.close());
});

test('the War Room starts after download and after its existing synchronous globals', async () => {
  const p = page('/tv/games/goon/', [
    {dataset: {mbsSrc: '/game.js', mbsType: 'module', mbsDefer: 'true'}},
    {dataset: {mbsSrc: '/gala/war-room.js', mbsType: 'classic', mbsDefer: 'false'}},
    {dataset: {mbsSrc: '/gala/weapon-station.mjs', mbsType: 'module', mbsDefer: 'true'}}]);
  p.domReady();await turn();await turn();
  assert.deepEqual(p.executed, []);
  p.ports[0].postMessage({type: 'ready'});
  for(let i=0;i<12;i++) await turn();
  assert.deepEqual(p.executed, ['/gala/war-room.js', '/game.js', '/gala/weapon-station.mjs']);
  assert.ok(!p.attrs.has('data-game-loading'));
  p.ports.forEach(port => port.close());
});

test('the MOM INC homepage mounts without a game pack on every home URL', async () => {
  for (const [path, search] of [['/tv/', ''], ['/tv/index.html', ''], ['/tv/', '?ch=mominc'], ['/tv/', '?ch=sag']]) {
    const p = page(path, [], search);
    p.domReady();
    await p.window.MBS_LOAD.ready;
    await p.window.MBS_LOAD.prepare('mominc');
    await p.window.MBS_LOAD.finish();
    await turn(); await turn();
    assert.equal(p.ports.length, 0, 'The homepage must not request a full game pack');
    assert.ok(!p.attrs.has('data-game-loading'));
    assert.ok(!p.nodes.has('mbs-game-loading'));
  }
  const shell = readFileSync(new URL('tv/tv.js', root), 'utf8');
  assert.match(shell, /const current = .*get\("ch"\) \|\| "mominc"/);
  assert.match(shell, /const name = current === "sag" \? "mominc" : current/);
  assert.match(shell, /MBS_CH\.mount\(name, channel\)/);
});

test('Armie still downloads on page entry, before any character or Start action', async () => {
  const p = page('/tv/assets/armie-intro/index.html');
  await turn(); await turn();
  assert.equal(p.ports.length, 1);
  assert.ok(p.attrs.has('data-game-loading'));
  p.domReady();
  p.ports[0].postMessage({type: 'ready'});
  for (let i = 0; i < 12; i++) await turn();
  assert.ok(!p.attrs.has('data-game-loading'));
  p.ports.forEach(port => port.close());
});

test('recovery scripts bypass stale installed packs but remain available offline', async () => {
  for (const path of ['/tv/game-loader.js', '/tv/tv.js', '/tv/mbs-runtime.js', '/tv/state.js', '/tv/run-progress.js', '/tv/dj-identity.js']) {
    const bodies = {[path]: 'old'};
    const w = worker({corgi: pack('corgi', [file(path, 'old')])}, bodies);
    await w.send('corgi').done;
    bodies[path] = 'new';
    const requestPath = path + '?mbs-rev=home-repair-2';
    assert.equal(await (await w.get(requestPath, {destination: 'script'})).text(), 'new');
    assert.equal(await (await w.get(path, {destination: 'script'})).text(), 'new', 'unversioned bootstrap uses the current runtime too');
    w.state.offline = true;
    assert.equal(await (await w.get(requestPath, {destination: 'script'})).text(), 'old');
  }
});

test('all generated packs match every current website asset', () => {
  const committed = new Map(execFileSync('git', ['ls-tree', '-r', '-l', 'HEAD'], {cwd: root, encoding: 'utf8', maxBuffer: 1 << 28})
    .trim().split('\n').map(line => {
      const [info, path] = line.split('\t');
      const [, kind, revision, bytes] = info.split(/\s+/);
      return kind === 'blob' ? [path, {url: '/' + path, revision, bytes: Number(bytes)}] : null;
    }).filter(Boolean));
  const changed = new Set(execFileSync('git', ['diff', '--name-only', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim().split('\n'));
  const sources = new Map();
  const sourceRecord = path => {
    if (sources.has(path)) return sources.get(path);
    const unchanged = committed.has(path) && !changed.has(path);
    if (unchanged) {
      sources.set(path, committed.get(path));
      return sources.get(path);
    }

    const body = readFileSync(new URL(path, root));
    const filteredRevision = execFileSync('git', ['hash-object', `--path=${path}`, path], {cwd: root, encoding: 'utf8'}).trim();
    for (const candidate of [body, Buffer.from(body.toString().replace(/\r\n/g, '\n'))]) {
      const record = file('/' + path, candidate);
      if (record.revision === filteredRevision) {
        sources.set(path, record);
        return record;
      }
    }
    throw new Error(`Could not reproduce Git filters for ${path}`);
  };

  for (const name of readdirSync(new URL('tv/game-packs/', root))) {
    const p = JSON.parse(readFileSync(new URL('tv/game-packs/' + name, root)));
    assert.ok(!p.assets.some(a => a.url === '/game-assets-sw.js'), 'Worker installation must not be a game-pack dependency');
    for (const asset of p.assets) {
      const path = asset.url.slice(1);
      assert.deepEqual(asset, sourceRecord(path), name + ': ' + path);
    }
  }
});

test('shader-enabled packs include the locally bundled engine for offline lazy imports', () => {
  const runtimeUrl = '/vendor/shaders/runtime.mjs';
  const manager = readFileSync(new URL('shader-effects.mjs', root), 'utf8');
  assert.ok(manager.includes(`import('${runtimeUrl}')`), 'inspect the engine imported by the shared manager');
  for (const game of ['djscratch', 'goon']) {
    const manifest = JSON.parse(readFileSync(new URL(`tv/game-packs/${game}.json`, root)));
    assert.ok(manifest.assets.some(asset => asset.url === '/shader-effects.mjs'), `${game} must include its shader manager`);
    assert.ok(manifest.assets.some(asset => asset.url === runtimeUrl), `${game} must download the lazily imported engine before offline play`);
  }
  for (const name of readdirSync(new URL('tv/game-packs/', root))) {
    const manifest = JSON.parse(readFileSync(new URL('tv/game-packs/' + name, root)));
    if (manifest.assets.some(asset => asset.url === '/shader-effects.mjs')) {
      assert.equal(manifest.assets.filter(asset => asset.url === runtimeUrl).length, 1, `${name}: engine is included once`);
    }
  }
});

test('font inventory ignores runtime templates and preserves concrete Google font URLs', () => {
  const source = [
    '<link href="https://fonts.googleapis.com/css2?family=Anton&amp;display=swap">',
    '`https://fonts.googleapis.com/css2?family=VT323&display=swap`,document.head.appendChild(s)',
    '`https://fonts.googleapis.com/css2?family=${e.trim().replace(/ /g,"+")}`',
    '`https://fonts.googleapis.com/css2?family=${t}:wght@400&display=swap`,document.head.appendChild(s)',
  ].join('\n');
  const result = execFileSync('python', ['-c',
    'import json, runpy, sys; scan=runpy.run_path(sys.argv[1])["google_font_styles"]; print(json.dumps(sorted(scan(sys.argv[2]))))',
    'tools/gen_game_packs.py', source], {cwd: root, encoding: 'utf8'});
  assert.deepEqual(JSON.parse(result), [
    'https://fonts.googleapis.com/css2?family=Anton&display=swap',
    'https://fonts.googleapis.com/css2?family=VT323&display=swap',
  ]);
  for (const name of readdirSync(new URL('tv/game-packs/', root))) {
    const manifest = JSON.parse(readFileSync(new URL('tv/game-packs/' + name, root)));
    for (const url of manifest.fontStyles) {
      assert.ok(!url.includes('${') && !url.includes('`'), `${name}: only concrete URLs may block download readiness`);
      assert.equal(new URL(url).hostname, 'fonts.googleapis.com');
    }
  }
  const hand = JSON.parse(readFileSync(new URL('tv/game-packs/handborne.json', root)));
  assert.ok(hand.fontStyles.some(url => url.includes('family=Bowlby+One+SC')), 'the actual shared font stylesheet stays cached');
});

test('the channel dial tunes in numeric order with mouse, touch, and keyboard', () => {
  const shell = readFileSync(new URL('tv/tv.js', root), 'utf8');
  const styles = readFileSync(new URL('tv/tv.css', root), 'utf8');
  assert.match(shell, /filter\(c => c\.ch > 0 && !c\.suppressed\)\.sort\(\(a, b\) => a\.ch - b\.ch\)/);
  assert.match(shell, /knob\.addEventListener\("pointerdown"/);
  assert.match(shell, /knob\.addEventListener\("pointermove"/);
  assert.match(shell, /knob\.addEventListener\("pointerup"/);
  assert.match(shell, /ArrowRight/);
  assert.match(styles, /\.dial\{[^}]*touch-action:none/s);
});

test('channel dial taps cycle with wraparound, pointer clicks tune once, and drags keep detents', () => {
  const shell = readFileSync(new URL('tv/tv.js', root), 'utf8');
  const start = shell.indexOf('  const dialChannels =');
  const end = shell.indexOf('  // --- press into the glass:', start);
  assert.ok(start >= 0 && end > start, 'locate the live dial handler section');
  const dialCode = shell.slice(start, end);
  const channels = [
    {id: 'one', ch: 1, name: 'One', href: '?ch=one'},
    {id: 'hidden', ch: 2, name: 'Hidden', suppressed: true, href: '?ch=hidden'},
    {id: 'three', ch: 3, name: 'Three', href: '?ch=three'},
    {id: 'four', ch: 4, name: 'Four', href: '?ch=four'},
    {id: 'armie', ch: 5, name: 'Coach Armie', href: '?ch=armie'},
  ];
  function dial(current, armieReady = true) {
    const events = {}, navigations = [], timers = [];
    const knob = {style: {setProperty() {}}, attrs: {}, classes: new Set(), captured: new Set(),
      setAttribute(k, v) {this.attrs[k] = v;},
      addEventListener(type, fn) {(events[type] ||= []).push(fn);},
      setPointerCapture(id) {this.captured.add(id);}, hasPointerCapture(id) {return this.captured.has(id);},
      releasePointerCapture(id) {this.captured.delete(id);},
      getBoundingClientRect() {return {left: 0, top: 0, width: 200, height: 200};},
      classList: {add(name) {knob.classes.add(name);}, remove(name) {knob.classes.delete(name);}},
      fire(type, event = {}) {for (const fn of events[type] || []) fn({preventDefault() {}, ...event});}};
    const window = {addEventListener() {}, MBS_FLOW: {armieReady() {return armieReady;}}, MBS_SOUND: {play() {return false;}}};
    vm.runInNewContext(dialCode, {CHANNELS: channels, current, knob, window,
      location: {assign(url) {navigations.push(url);}}, setTimeout(fn) {timers.push(fn);return timers.length;}, clearTimeout() {}});
    return {knob, navigations, timers};
  }

  const last = dial('armie');
  assert.match(last.knob.attrs['aria-label'], /Currently channel 5, Coach Armie/);
  last.knob.fire('click', {detail: 0}); // keyboard or the off-scene dial's forwarded .click()
  assert.deepEqual(last.navigations, ['?ch=one']);

  const locked = dial('four', false);
  locked.knob.fire('click', {detail: 0});
  assert.deepEqual(locked.navigations, ['?ch=one'], 'the clicker follows the LCD lock and skips Armie');
  const unlocked = dial('four', true);
  unlocked.knob.fire('click', {detail: 0});
  assert.deepEqual(unlocked.navigations, ['?ch=armie']);

  const tapped = dial('one');
  tapped.knob.fire('pointerdown', {isPrimary: true, pointerType: 'touch', pointerId: 7, clientX: 200, clientY: 100});
  tapped.knob.fire('pointerup', {pointerId: 7});
  tapped.knob.fire('click', {detail: 1}); // browser click following pointerup is consumed
  assert.deepEqual(tapped.navigations, ['?ch=three']);

  const dragged = dial('one');
  dragged.knob.fire('pointerdown', {isPrimary: true, pointerType: 'mouse', button: 0, pointerId: 8, clientX: 200, clientY: 100});
  const a = 165 * Math.PI / 180;
  dragged.knob.fire('pointermove', {pointerId: 8, clientX: 100 + 100 * Math.cos(a), clientY: 100 + 100 * Math.sin(a)});
  dragged.knob.fire('pointerup', {pointerId: 8});
  dragged.timers.at(-1)?.(); // the existing detent sound gets its short beat before navigation
  assert.deepEqual(dragged.navigations, ['?ch=four']);
});

test('Coach Armie keeps its TV tile and the hand offer arrives on a powered set', () => {
  // tv.js drops listed:false channels from the strip; network-flow.js lights or darkens the armie tile.
  const page = {window: {}};
  vm.runInNewContext(readFileSync(new URL('tv/mbs-channels.js', root), 'utf8'), page);
  const armie = page.window.MBS_CHANNELS.channels.find(c => c.id === 'armie');
  assert.notEqual(armie.listed, false);
  assert.match(readFileSync(new URL('tv/tv.js', root), 'utf8'), /c\.id === 'armie' && !window\.MBS_FLOW\?\.armieReady\(\)/);
  // retro-ads.js shows nothing while the set is off, so the offer must power it before leaving DJ Scratch.
  const flow = readFileSync(new URL('tv/network-flow.js', root), 'utf8');
  const offer = flow.slice(flow.indexOf('function showAd'), flow.indexOf("location.assign('/tv/?ch=djscratch&ad=hand')"));
  assert.match(offer, /sessionStorage\.setItem\('mbs-on','1'\)/);
});

test('the lazy evidence archive is in both offline courses and needs no external font',()=>{
  const app=readFileSync(new URL('play/misinformation/app.js',root),'utf8');
  assert.match(app,/import\('\.\/catalog\.js'\)/);
  assert.doesNotMatch(app,/^import .*from ['"]\.\/catalog\.js/m);
  for(const slug of ['misinformation','app-misinformation']){
    const manifest=JSON.parse(readFileSync(new URL('tv/game-packs/'+slug+'.json',root)));
    assert.equal(manifest.assets.filter(a=>a.url==='/play/misinformation/catalog.js').length,1);
    assert.deepEqual(manifest.fontStyles,[]);
  }
});
