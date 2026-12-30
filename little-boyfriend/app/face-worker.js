// Classic worker: this pinned no-SIMD loader calls importScripts for ModuleFactory.
// Only the public task bundle itself is ESM. Camera frames never leave this worker.
let task = null, stamp = 0;
function detect(bitmap, time) {
  stamp = Math.max(stamp + 1, Math.trunc(time) || 0);
  const result = task.detectForVideo(bitmap, stamp);
  const points = result.faceLandmarks?.[0];
  if (!points?.[263] || !points[33]) return null;
  const a = points[468] || points[33], b = points[473] || points[263];
  return [a.x, a.y, b.x, b.y];
}
async function initialize(set, bitmap) {
  if (!/^[a-f0-9]{64}$/.test(set)) throw Error();
  const root = new URL('./__face/' + set + '/', self.location.href).href;
  const wasmLoaderPath = root + 'wasm/vision_wasm_nosimd_internal.js';
  const wasmBinaryPath = root + 'wasm/vision_wasm_nosimd_internal.wasm';
  const model = root + 'face_landmarker.task';
  const localFetch = self.fetch.bind(self);
  self.fetch = (input, options) => {
    const url = input instanceof Request ? input.url : new URL(input, self.location.href).href;
    if ((url !== model && url !== wasmBinaryPath) || (options?.method || input.method || 'GET') !== 'GET')
      return Promise.reject(Error('Local files only'));
    return localFetch(input, options);
  };
  const {FaceLandmarker} = await import(root + 'vision_bundle.mjs');
  const response = await fetch(model);
  if (!response.ok) throw Error();
  const modelAssetBuffer = new Uint8Array(await response.arrayBuffer());
  task = await FaceLandmarker.createFromOptions({wasmLoaderPath, wasmBinaryPath}, {
    baseOptions:{modelAssetBuffer, delegate:'CPU'},
    runningMode:'VIDEO', numFaces:1, canvas:new OffscreenCanvas(32, 32)
  });
  detect(bitmap, 1); // Verify real inference on a blank image before enabling the camera path.
}
self.onmessage = async ({data}) => {
  const {type, bitmap, id} = data;
  try {
    if (type === 'probe') {
      if (!self.isSecureContext || typeof WebAssembly === 'undefined' ||
          typeof importScripts !== 'function' || !(bitmap instanceof ImageBitmap)) throw Error();
      const surface = new OffscreenCanvas(32, 32), gl = surface.getContext('webgl2');
      if (!gl || gl.isContextLost()) throw Error();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      postMessage({type:'capable'});
    } else if (type === 'init' && !task) {
      await initialize(data.set, bitmap);
      postMessage({type:'ready'});
    } else if (type === 'frame' && task) {
      postMessage({type:'result', id, eyes:detect(bitmap, data.time)});
    } else if (type === 'close') {
      task?.close(); task = null; self.close();
    }
  } catch {
    postMessage({type:'failed'});
  } finally { bitmap?.close(); }
};
