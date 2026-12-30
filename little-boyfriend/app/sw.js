// Little Boyfriend service worker. Scope: /little-boyfriend/app/ only (this file's directory). VERSION + PRECACHE are stamped by
// tools/web/stamp_version.mjs (hash of every file in web/). Unstamped (dev) = empty precache: everything goes to the network.
/*LBF_STAMP_START*/
const VERSION = '572f8ba9631f';
const PRECACHE = [
 "app.css",
 "app.mjs",
 "depth.mjs",
 "effects.v1.json",
 "face-worker.js",
 "frames/birdhouse/blur.webp",
 "frames/birdhouse/frame.webp",
 "frames/birdhouse/layout.json",
 "frames/birdhouse/mask.png",
 "frames/birdhouse/sdf.png",
 "frames/cardboard_box/blur.webp",
 "frames/cardboard_box/frame.webp",
 "frames/cardboard_box/layout.json",
 "frames/cardboard_box/mask.png",
 "frames/cardboard_box/sdf.png",
 "frames/dollhouse/blur.webp",
 "frames/dollhouse/frame.webp",
 "frames/dollhouse/layout.json",
 "frames/dollhouse/mask.png",
 "frames/dollhouse/sdf.png",
 "frames/mason_jar/blur.webp",
 "frames/mason_jar/frame.webp",
 "frames/mason_jar/layout.json",
 "frames/mason_jar/mask.png",
 "frames/mason_jar/sdf.png",
 "gallery.css",
 "gallery.mjs",
 "gen/shaders.mjs",
 "hw.mjs",
 "icons/apple-touch-icon-180.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/maskable-512.png",
 "index.html",
 "manifest.webmanifest",
 "materials/NOTICE.md",
 "materials/SOURCE.txt",
 "materials/anime_cel.glsl",
 "materials/base_h.glsl",
 "materials/base_v.glsl",
 "materials/clay.glsl",
 "materials/common.glsl",
 "materials/cross_stitch.glsl",
 "materials/crosshatch_ink.glsl",
 "materials/felt.glsl",
 "materials/gouache.glsl",
 "materials/graphite.glsl",
 "materials/graphite_blur.glsl",
 "materials/graphite_blur2.glsl",
 "materials/knit.glsl",
 "materials/kuwahara.glsl",
 "materials/kuwahara_oil.glsl",
 "materials/linocut.glsl",
 "materials/materials.json",
 "materials/mosaic_tiles.glsl",
 "materials/paper_cutout.glsl",
 "materials/printed_comic.glsl",
 "materials/soft_pixel.glsl",
 "materials/stained_glass.glsl",
 "materials/strong_h.glsl",
 "materials/strong_v.glsl",
 "materials/textures/brush.png",
 "materials/textures/clay_micro.png",
 "materials/textures/felt_fiber.png",
 "materials/textures/felt_wool.png",
 "materials/textures/fingerprints.png",
 "materials/textures/hatch_a.png",
 "materials/textures/hatch_b.png",
 "materials/textures/paper_tooth.png",
 "materials/toy_bricks.glsl",
 "materials/watercolor.glsl",
 "materials/wax_crayon.glsl",
 "render.mjs",
 "store.mjs",
 "tempo.mjs",
 "universe/adapter.mjs",
 "universe/coach/flight-score.mjs",
 "universe/coach/flight-scroll.mjs",
 "universe/coach/level-map-domain.mjs",
 "universe/coach/level-map-scene.mjs",
 "universe/coach/space-rocks.mjs",
 "universe/index.html",
 "universe/pod/worlds/kenney-meteor-brown-tiny1.png",
 "universe/pod/worlds/kenney-meteor-grey-tiny1.png",
 "universe/pod/worlds/kenney-space-shooter-license.txt",
 "universe/universe.css",
 "universe/universe.mjs",
 "vendor/LICENSE-signalsmith-stretch.txt",
 "vendor/SignalsmithStretch.mjs",
 "voice.mjs"
];
/*LBF_STAMP_END*/
const CACHE = 'lbf-' + VERSION;
const BASE = new URL('./', self.location.href).pathname;

// Optional, opt-in MediaPipe files. The stamp hashes this exact allowlist.
// Changing any byte needs a new set, sibling directory and cache.
const FACE_SET = '20a79697b5ad178d602b5c6a65cf6440029ac3227a929a095f4acece89ee4502';
const FACE_BYTES = 13399448;
const FACE_FILES = [
  {
    "path": "face_landmarker.task",
    "bytes": 3758596,
    "sha256": "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
    "mime": "application/octet-stream"
  },
  {
    "path": "vision_bundle.mjs",
    "bytes": 136870,
    "sha256": "e77f281f9619150d937023c355bae170e9120e3b9e43f1e23a2a7bee07197669",
    "mime": "text/javascript"
  },
  {
    "path": "wasm/vision_wasm_nosimd_internal.js",
    "bytes": 209735,
    "sha256": "abe9b6fbeaf86fcb53a5edce3926c82ccb0619e18fed4d9d9ce561ee7f55e054",
    "mime": "text/javascript"
  },
  {
    "path": "wasm/vision_wasm_nosimd_internal.wasm",
    "bytes": 9294247,
    "sha256": "38b61feab2fd7934e05cbe9f68baa308978a5e3b7f85c1913bb8ae89b8ef8b97",
    "mime": "application/wasm"
  }
];
const FACE_ROOT = new URL('__face/' + FACE_SET + '/', self.location.href).href;
const FACE_SOURCE = new URL('../face-packs/' + FACE_SET + '/', self.location.href).href;
const FACE_CACHE = 'mbs-lbf-face-v1-' + FACE_SET;
const COMMIT = FACE_ROOT + '_complete';

async function checked(response, file) {
  const mime = response?.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  const validMime = mime === file.mime || (file.mime === 'text/javascript' && mime === 'application/javascript');
  if (!response || response.status !== 200 || response.redirected || !validMime) throw Error('Missing or incompatible download');
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== file.bytes) throw Error('Unexpected file size');
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hex = [...digest].map(byte => byte.toString(16).padStart(2, '0')).join('');
  if (hex !== file.sha256) throw Error('Download integrity check failed');
  return new Response(bytes, {headers:{'Content-Type':file.mime,'Content-Length':String(file.bytes),'Cache-Control':'no-store'}});
}
async function committed() {
  if (!(await caches.has(FACE_CACHE))) return null;
  const cache = await caches.open(FACE_CACHE);
  return (await (await cache.match(COMMIT))?.text()) === FACE_SET ? cache : null;
}
async function completeFaceSet() {
  const cache = await committed();
  if (!cache) return false;
  try {
    for (const file of FACE_FILES) await checked(await cache.match(FACE_ROOT + file.path), file);
    return true;
  } catch { return false; }
}
async function faceInstall() {
  if (await completeFaceSet()) return;
  await caches.delete(FACE_CACHE);
  const cache = await caches.open(FACE_CACHE);
  try {
    for (const file of FACE_FILES) {
      const response = await fetch(FACE_SOURCE + file.path, {mode:'same-origin', credentials:'omit', cache:'no-store', redirect:'error'});
      await cache.put(FACE_ROOT + file.path, await checked(response, file));
    }
    await cache.put(COMMIT, new Response(FACE_SET));
  } catch (e) {
    await caches.delete(FACE_CACHE);
    throw e;
  }
}
async function faceRead(url) {
  // Incomplete, unknown and evicted files are never fetched on demand.
  const file = FACE_FILES.find(file => url === FACE_ROOT + file.path);
  if (file) {
    try {
      const cache = await committed();
      if (cache) return await checked(await cache.match(url), file);
    } catch {}
  }
  return new Response('Face tracking unavailable', {status:404, headers:{'Cache-Control':'no-store'}});
}
let faceQueue = Promise.resolve();
async function faceCommand(event) {
  const port = event.ports[0], message = event.data;
  if (!port) return;
  try {
    const from = new URL(event.source.url);
    if (from.origin !== self.location.origin || !from.pathname.startsWith(BASE)) throw Error();
    if (message.command !== 'status' && message.set !== FACE_SET) throw Error();
    if (message.command === 'install' && message.acceptBytes === FACE_BYTES) await faceInstall();
    else if (message.command === 'remove') await caches.delete(FACE_CACHE);
    else if (message.command !== 'status') throw Error();
    port.postMessage({ok:true, set:FACE_SET, bytes:FACE_BYTES, ready:await completeFaceSet()});
  } catch {
    port.postMessage({ok:false});
  } finally { port.close(); }
}

self.addEventListener('install', e => {
  // no skipWaiting here: the page shows "New version ready" and asks us via SKIP_WAITING, so a running session is never swapped silently
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE.map(p => new Request(p, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lbf-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => {
  if (e.data?.type === 'LBF_FACE') {
    faceQueue = faceQueue.catch(() => {}).then(() => faceCommand(e));
    e.waitUntil(faceQueue);
  } else if (e.data === 'SKIP_WAITING') self.skipWaiting();
  else if (e.data === 'GET_VERSION') e.source?.postMessage({ version: VERSION });
});
self.addEventListener('fetch', e => {
  const r = e.request;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith(BASE)) return; // network for everything else (site's own SW at / is untouched)
  let rel = u.pathname.slice(BASE.length);
  if (rel.startsWith('__face/')) {
    e.respondWith(r.method === 'GET' ? faceRead(u.href) : new Response(null, {status:405}));
    return;
  }
  if (r.method !== 'GET') return;
  if (rel === '') rel = 'index.html';
  if (!PRECACHE.includes(rel)) return; // not precached -> network
  e.respondWith(caches.open(CACHE).then(c => c.match(rel)).then(hit => hit || fetch(r)));
});
