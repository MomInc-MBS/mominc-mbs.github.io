// Test-only static server. Files come from the candidate checkout, including the real service workers.
import {createServer} from 'node:http';
import {createReadStream, statSync} from 'node:fs';
import {extname, resolve, sep} from 'node:path';
import {createRequire} from 'node:module';

const mime = {html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',
 json:'application/json',webmanifest:'application/manifest+json',glb:'model/gltf-binary',
 wasm:'application/wasm',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png',webp:'image/webp',
 webm:'video/webm',mp4:'video/mp4',mp3:'audio/mpeg',ogg:'audio/ogg',woff2:'font/woff2'};
let chromium;
try { ({chromium} = createRequire(import.meta.url)('playwright')); }
catch { try { ({chromium} = createRequire(process.env.PLAYWRIGHT_PKG || 'D:/Repos/myr5-e2e/package.json')('playwright')); } catch {} }
export const browserOptions = {skip: !chromium && 'Playwright unavailable (set PLAYWRIGHT_PKG)',timeout:180000};
export async function openSite(t,{intercept,root = process.cwd()} = {}) {
 const server = createServer(async (req,res) => {
  try {
   const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   if (intercept && await intercept(path,req,res)) return;
   const file = resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
   if (!file.startsWith(resolve(root)+sep) || /(?:^|\/)\./.test(path) || !statSync(file).isFile()) throw Error();
   res.setHeader('Content-Type',mime[extname(file).slice(1)] || 'application/octet-stream');
   res.setHeader('Cache-Control','no-store');
   const stream = createReadStream(file);
   stream.on('error',()=>res.destroy());
   res.on('close',()=>stream.destroy());
   stream.pipe(res);
  } catch { res.writeHead(404); res.end(); }
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url = 'http://127.0.0.1:'+server.address().port;
 t.after(()=>{server.closeAllConnections();server.close();});
 const browser = await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});
 t.after(()=>browser.close());
 return {browser,url};
}
