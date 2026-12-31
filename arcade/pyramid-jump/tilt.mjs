// Site-owned orientation adapter. The existing game scales steerX by 2.2.
// A valid zero angle is a real sample. Missing or blocked samples are not.
export function screenAngle() {
  const angle = globalThis.screen?.orientation?.angle ?? globalThis.orientation ?? 0;
  return (angle % 360 + 360) % 360;
}
export function lean(event, angle = screenAngle()) {
  const value = angle === 90 || angle === 270 ? event.beta : event.gamma;
  return Number.isFinite(value) ? value * (angle === 270 || angle === 180 ? -1 : 1) : null;
}
export function steer(degrees,{deadZone=0,sensitivity=1,invert=false}={},neutral=0) {
  const delta = degrees - neutral;
  return (invert?-1:1) * Math.sign(delta) * Math.max(0,Math.abs(delta)-deadZone) * sensitivity/30 || 0;
}
let asking = null, granted = null;
export function askTilt() {
  if (asking) return asking;
  const api = globalThis.DeviceOrientationEvent;
  if (!api) return Promise.resolve(granted = false);
  if (typeof api.requestPermission !== 'function') return Promise.resolve(granted = true);
  if (granted === true) return Promise.resolve(true);
  try {
    asking = Promise.resolve(api.requestPermission())
      .then(r => granted = r === 'granted', () => granted = false)
      .finally(() => { asking = null; });
    return asking;
  } catch { return Promise.resolve(granted = false); }
}
export async function calibrate(signal) {
  if (!await askTilt() || signal.aborted) return null;
  return new Promise(resolve => {
    const end = result => {
      clearTimeout(timer);
      removeEventListener('deviceorientation',on);
      signal.removeEventListener('abort',cancel);
      resolve(result);
    };
    const cancel = () => end(null);
    const on = event => {
      const angle = screenAngle(), neutral = lean(event,angle);
      if (neutral !== null && Math.abs(neutral)<=80) end({angle,neutral});
    };
    const timer = setTimeout(cancel,1800);
    addEventListener('deviceorientation',on);
    signal.addEventListener('abort',cancel,{once:true});
  });
}
export async function tiltReady(host, prompted=false) {
  if (asking) await asking;
  if (prompted || granted || typeof globalThis.DeviceOrientationEvent?.requestPermission !== 'function') return;
  return new Promise(resolve => {
    const card = document.createElement('div');
    card.style.cssText = 'position:absolute;inset:0;z-index:5;display:grid;place-content:center;gap:12px;padding:24px;text-align:center;background:#171329;color:#fff4dc;font:700 16px system-ui,sans-serif';
    card.innerHTML = '<p>Lean your phone left and right to steer.</p><button type="button" style="min-height:48px;padding:0 22px;border:3px solid #fff;border-radius:999px;background:#c8ff4d;color:#1d1428;font:800 16px system-ui,sans-serif">Allow leaning</button>';
    const done = () => { card.remove(); resolve(); };
    card.querySelector('button').onclick = async () => {
      try { granted = await DeviceOrientationEvent.requestPermission() === 'granted'; } catch {}
      done(); // denied still plays (arrow keys on a keyboard); the card comes back next round
    };
    host.append(card);
  });
}

export function subscribeTilt(cb,{host,settings={}}={}) {
  const pressed = new Map(), pulses = new Map();
  let angle = screenAngle(), neutral = angle === settings.angle ? settings.neutral : 0;
  let pad = null, timer = 0, stopped = false;
  const motion = !settings.buttons && granted !== false && typeof globalThis.DeviceOrientationEvent !== 'undefined';
  function send() {
    const values = new Set(pressed.values());
    const x = Number(values.has(1)) - Number(values.has(-1));
    cb({buttons:true,active:pressed.size>0,steerX:x});
    for (const b of pad?.children || []) b.setAttribute('aria-pressed',String(values.has(+b.dataset.dir)));
  }
  function clear() {
    for(const timeout of pulses.values()) clearTimeout(timeout);
    pulses.clear();
    pressed.clear();
    send();
  }
  function show() {
    if (!host || pad || stopped) return;
    pad = document.createElement('div');
    pad.className = 'jm-steer';
    pad.dataset.hand = settings.hand || 'split';
    pad.setAttribute('role','group');
    pad.setAttribute('aria-label','Steer');
    for (const dir of [-1,1]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.dir = dir;
      b.textContent = dir<0 ? '← Left' : 'Right →';
      b.setAttribute('aria-pressed','false');
      const press = id => { pressed.set(id,dir); send(); };
      const release = id => { if (pressed.delete(id)) send(); };
      b.onpointerdown = e => {
        if (e.button !== 0) return;
        e.preventDefault();
        try { b.setPointerCapture(e.pointerId); } catch {}
        press(e.pointerId);
      };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => release(e.pointerId);
      b.oncontextmenu = e => e.preventDefault();
      b.onkeydown = e => {
        if (e.key !== ' ' && e.key !== 'Enter') return;
        e.preventDefault();
        if (!e.repeat) press(b);
      };
      b.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(b); } };
      b.onblur = () => release(b);
      b.onclick = e => {
        // Assistive activation lacking pointer events gets one short impulse.
        if (e.detail || pressed.has(b)) return;
        press(b);
        clearTimeout(pulses.get(b));
        pulses.set(b,setTimeout(()=>{ pulses.delete(b); release(b); },170));
      };
      pad.append(b);
    }
    host.append(pad);
  }
  function rotate() {
    const current = screenAngle();
    if (current !== angle) { angle = current; neutral = 0; clear(); }
  }
  function on(event) {
    if (document.hidden || stopped) return;
    rotate();
    const degrees = lean(event,angle);
    if (degrees === null) return;
    clearTimeout(timer);
    if (!pressed.size) cb({steerX:steer(degrees,settings,neutral)});
  }
  if (settings.buttons || !motion) show();
  else if (host) timer = setTimeout(show,1050);
  if (motion) addEventListener('deviceorientation',on);
  addEventListener('blur',clear);
  addEventListener('orientationchange',rotate);
  globalThis.screen?.orientation?.addEventListener?.('change',rotate);
  document.addEventListener('visibilitychange',clear);
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer); clear();
    if (motion) removeEventListener('deviceorientation',on);
    removeEventListener('blur',clear);
    removeEventListener('orientationchange',rotate);
    globalThis.screen?.orientation?.removeEventListener?.('change',rotate);
    document.removeEventListener('visibilitychange',clear);
    pad?.remove(); pad = null;
  };
  stop.activate = () => { if (!stopped && pressed.size) send(); };
  return stop;
}
