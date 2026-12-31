"""Local full-pack checks for School Hunt. Save screenshots in CORGI_SHOTS.
The public route uses the actual loader with system fonts. Shorten walks with
the existing player probe, use real input for actions, books and transitions.
Restricted-mode checks run only in a disposable local no-account fixture.
"""
import functools, math, os, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.environ.get("CORGI_SHOTS", os.path.join(ROOT, "tools", "shots"))
os.makedirs(OUT, exist_ok=True)


class _Quiet(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js":"text/javascript", ".mjs":"text/javascript"}
    def log_message(self, *a): pass


_srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(_Quiet, directory=ROOT))
threading.Thread(target=_srv.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d" % _srv.server_address[1]

AUDIO = """window.__audioLog=[];(function(){const A=window.AudioContext;
const c=A.prototype.createConvolver;A.prototype.createConvolver=function(){window.__audioLog.push('convolver');return c.apply(this,arguments)};
const p=A.prototype.createStereoPanner;A.prototype.createStereoPanner=function(){window.__audioLog.push('panner');return p.apply(this,arguments)};})();"""
SAVE = ("{public:{found:[[true,true,true],[false,false,false],[false,false,false]],unlocked:0,level:0,lives:3,dreamPhase:'hunt'}}")

ok = True


def check(cond, msg):
    global ok
    ok &= bool(cond)
    print("  %s %s" % ("PASS" if cond else "FAIL", msg), flush=True)


def shot(page, name):
    p = os.path.join(OUT, name)
    page.screenshot(path=p)
    print("  wrote", p, flush=True)


def wait_for(page, expr, timeout=20000):
    try:
        page.wait_for_function(expr, timeout=timeout)
        return True
    except Exception:
        return False


errs = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
    def context(touch=False, live=False):
        ctx = b.new_context(viewport={"width": 390 if touch else 800, "height": 740 if touch else 560},
                            has_touch=touch, is_mobile=touch, service_workers="allow")
        def offline(route):
            url = route.request.url
            if url.startswith(BASE+"/"):
                if live and url == BASE+"/play/corgi/":
                    with open(os.path.join(ROOT,"play","corgi","index.html"), encoding="utf-8") as html:
                        local=html.read().replace('data-mode="public"','data-mode="live"')
                    return route.fulfill(body=local, content_type="text/html")
                return route.continue_()
            if url.startswith("https://fonts.googleapis.com/"):
                return route.fulfill(content_type="text/css", headers={"Access-Control-Allow-Origin":"*"}, body="/* local fonts */")
            return route.abort()
        ctx.route("**/*",offline)
        return ctx

    c = context()
    c.add_init_script(AUDIO)
    pg = c.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console",lambda m: print("browser:",m.text[:100]) if m.type=="error" and "ERR_FAILED" not in m.text else None)
    pg.goto(BASE + "/play/corgi/", wait_until="load")
    if not wait_for(pg, "() => window.__corgi", 90000):
        raise RuntimeError([pg.locator('body').inner_text()[:300],errs])
    check(pg.evaluate("() => !document.documentElement.hasAttribute('data-game-loading')"), "real pack released")
    pg.evaluate("s => localStorage.setItem('mbs-corgi-school-v3', JSON.stringify(%s))" % SAVE, None)
    pg.reload(wait_until="load")
    check(wait_for(pg, "() => window.__corgi && window.__corgi.level === 0 && document.querySelector('#cc').dataset.view === 'hunt'", 60000),
          "reloaded into public level 0, hunt view")
    pg.wait_for_timeout(1500)
    vp = pg.locator("#ccViewport")
    box = vp.bounding_box()
    pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 3)   # first gesture: starts the AudioContext
    pg.wait_for_timeout(200)

    print("1. THE DOOR")
    check(pg.evaluate("() => window.__corgi.doorX") > 20, "doorX exposed")
    pg.evaluate("() => { const c = window.__corgi; c.player.x = c.doorX - 2.3; c.player.z = 0; c.player.yaw = -Math.PI / 2; c.player.pitch = 0; }")
    pg.wait_for_timeout(600)
    check(pg.evaluate("() => !!window.__corgi.door"), "door leaf group exists in the scene (__corgi.door)")
    check(pg.evaluate("() => window.__corgi.door && window.__corgi.door.rotation.y === 0"), "leaf starts CLOSED (rotation.y == 0) with all pages found and the dog 2.3u away")
    check(pg.evaluate("() => window.__corgi.doorOpen") is False, "doorOpen is still false until approached")
    if pg.evaluate("() => window.__corgi.monster && window.__corgi.monster.visible"): shot(pg, "office-boss.png")   # standing humanoid, jacket recolour
    pg.evaluate("() => { window.__corgi.monster.visible = false; }")   # test only: keep the boss out of the door's way
    pg.wait_for_timeout(300)
    shot(pg, "door-closed.png")
    pg.evaluate("() => { const c = window.__corgi; c.player.x = c.doorX - 1.6; c.player.yaw = -Math.PI / 2; }")
    t0 = time.time(); rot = 0; opened = False
    while time.time() - t0 < 1.5:
        rot = pg.evaluate("() => window.__corgi.door.rotation.y")
        if rot < -1.5:
            opened = True; break
        pg.wait_for_timeout(50)
    check(opened, "leaf swings open: rotation.y 0 -> %.2f (< -1.5) within 1.5s (%.2fs)" % (rot, time.time() - t0))
    pg.wait_for_timeout(1200)
    check(pg.evaluate("() => window.__corgi.doorOpen") is True, "doorOpen true after the swing")
    check("swings open" in pg.inner_text("#ccAnnounce"), "announce reads: %r" % pg.inner_text("#ccAnnounce"))
    shot(pg, "door-open.png")
    pg.keyboard.down("w")
    entered = wait_for(pg, "() => window.__corgi.transition === 'enter'", 6000)
    pg.keyboard.up("w")
    check(entered, "walking forward through the open door starts transition 'enter'")

    print("2. THE DARK SCHOOL")
    check(wait_for(pg, "() => window.__corgi.transition === 'wake'", 20000), "break-room cut reaches 'wake'")
    pg.wait_for_selector("#ccTransition button:not([hidden])", timeout=10000)
    pg.click("#ccTransition button")
    check(wait_for(pg, "() => window.__corgi.level === 1 && !window.__corgi.transition", 5000), "flashlight button pressed: level 1, cutscene over")
    # she spawns facing down the hall, and a monster watched dead-on freezes (even his opener), so turn away first
    pg.evaluate("() => { const p = window.__corgi.player; p.yaw = Math.PI / 2; p.pitch = 0; }")
    check(wait_for(pg, "() => window.__corgi.chase.active", 30000), "monster enters chase mode after his opener")
    ch = pg.evaluate("() => window.__corgi.chase")
    check(abs(ch["speed"] - 0.625) < 1e-6, "CHASE_SPEED == 0.625 (got %s)" % ch["speed"])
    rig = pg.evaluate("() => { const m = window.__corgi.monster, r = m.userData.rig; return {name: m.name, keys: Object.keys(r), meshes: (()=>{let n=0;m.traverse(o=>{if(o.isMesh)n++});return n})()}; }")
    check(rig["name"] == "school-monster" and all(k in rig["keys"] for k in ["head", "neck", "torso", "armL", "armR", "legL", "legR"]),
          "monster is a rigged humanoid (%d meshes, rig keys %s)" % (rig["meshes"], rig["keys"]))

    # Headless SwiftShader renders the dark school at only a few frames a second, and the game caps its per-frame dt at
    # 50 ms, so game time runs slower than wall time and wall-clock sampling cannot measure a speed. Record the monster's
    # position at EVERY animation frame (the recorder shares the game's rAF timestamp, so its dt is the game's dt before
    # the cap) and measure in GAME time: speed = step / (min(dt, 50 ms)), over a window of 6 s of game time.
    pg.evaluate("""() => { const m = window.__corgi.monster, p = window.__corgi.player; const R = window.__rec = {gt: 0, f: [], last: null};
        (function f(t) { if (R.last !== null) { const dt = Math.min(50, t - R.last) / 1000; R.gt += dt;
            R.f.push([dt, m.position.x, m.position.z, Math.hypot(m.position.x - p.x, m.position.z - p.z)]); }
          R.last = t; requestAnimationFrame(f); })(performance.now()); }""")
    check(wait_for(pg, "() => window.__rec.gt >= 6", 180000), "recorded 6 s of game time")
    fr = pg.evaluate("() => window.__rec.f")
    d0, d1 = fr[0][3], fr[-1][3]
    check(d0 - d1 >= 1.5, "he approaches: distance %.2f -> %.2f (closed %.2f u in 6 s of game time, need >= 1.5)" % (d0, d1, d0 - d1))
    check(all(fr[i + 1][3] <= fr[i][3] + 0.02 for i in range(len(fr) - 1)), "distance never increases while she stands still (%d frames)" % len(fr))
    sp = [math.hypot(fr[i][1] - fr[i - 1][1], fr[i][2] - fr[i - 1][2]) / fr[i][0] for i in range(1, len(fr))]
    zero = [v for v in sp if v < 0.02]; moving = [v for v in sp if v >= 0.02]
    band = [v for v in moving if 0.55 <= v <= 0.70]
    print("  frames: %d, paused (sniff) frames: %d, moving frames: %d; moving speed min %.3f max %.3f u/s" % (len(sp), len(zero), len(moving), min(moving), max(moving)))
    check(len(band) >= 0.6 * len(sp), "speed in the 0.55-0.70 band on %d of %d frames (%d are sniff pauses, excluded from motion)" % (len(band), len(sp), len(zero)))
    check(len(zero) > 0, "he paused at least once (sniff) in the window")
    check(max(moving) <= 0.70, "never faster than 0.70 u/s (a quarter of 2.5, sprint-independent)")

    # face him: he must stop within 300 ms
    pg.evaluate("""() => { const c = window.__corgi, m = c.monster.position, p = c.player;
        p.yaw = Math.atan2(p.x - m.x, p.z - m.z); p.pitch = 0; }""")
    pg.wait_for_timeout(300)
    a = pg.evaluate("() => { const m = window.__corgi.monster.position; return [m.x, m.z]; }")
    pg.wait_for_timeout(700)
    b2 = pg.evaluate("() => { const m = window.__corgi.monster.position; return [m.x, m.z]; }")
    moved = math.hypot(a[0] - b2[0], a[1] - b2[1])
    check(moved < 0.03, "watched dead-on: he stops within 300 ms (moved %.3f u over the next 0.7 s)" % moved)

    # a crawl shot in the beam: 3u from him, facing him, flashlight on
    pg.evaluate("""() => { const c = window.__corgi, m = c.monster.position, p = c.player;
        let dx = p.x - m.x, dz = p.z - m.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        p.x = m.x + dx * 3; p.z = m.z + dz * 3; p.yaw = Math.atan2(p.x - m.x, p.z - m.z); p.pitch = 0.05; }""")
    pg.wait_for_timeout(500)
    print("  flashlight aria-pressed:", pg.get_attribute("#ccFlashBtn", "aria-pressed"))
    shot(pg, "monster-crawl.png")

    print("3. AUDIO")
    got = wait_for(pg, "() => window.__audioLog.includes('convolver') && window.__audioLog.includes('panner')", 20000)
    log = pg.evaluate("() => window.__audioLog")
    check(got, "convolver and stereo panner created in the dark level (log: %d convolver, %d panner)" % (log.count("convolver"), log.count("panner")))
    def read_pages(p, touch):
        for j in range(3):
            p.evaluate("""j => {
                const g=__corgi,q=g.pages[j],school=g.level===1||document.querySelector('#cc').dataset.mode==='live';
                const x=q.x+(school?(j===1?.43:-.43):0), z=q.z+.755;
                Object.assign(g.player,{x,z,yaw:Math.atan2(x-q.x,z-q.z),pitch:0});
            }""",j)
            check(wait_for(p,"() => __corgi.deskRead.phase==='held'"), f"read page {j+1}")
            p.locator("#ccBackHunt").tap() if touch else p.locator("#ccBackHunt").press("Enter")
            check(wait_for(p,"() => __corgi.deskRead.phase==='idle'"), "resume after paper")

    def ending(p, touch):
        check(wait_for(p,"() => __corgi.doorOpen"),"back door opened after three drawings")
        p.evaluate("""() => { const g=__corgi,q=g.finalPages;
            Object.assign(g.player,{x:q.x-.91,z:q.z,yaw:-Math.PI/2,pitch:0}); }""")
        check(wait_for(p,"() => __corgi.transition==='dream-message'"),"final papers lead back to break room")
        button=p.locator("#ccTransition button")
        button.tap() if touch else button.press("Enter")
        check(wait_for(p,"() => __corgi.level===0&&__corgi.dreamPhase==='done'&&!__corgi.school"),"dream resolved, actions cleared")

    def investigate(p, i, touch=False):
        point=p.evaluate("""i => {
            const g=__corgi,q=g.school.stations[i];
            Object.assign(g.player,{x:q.x+1.33*Math.sin(q.yaw),z:q.z+1.33*Math.cos(q.yaw),yaw:q.yaw,pitch:.23});
            return q;
        }""",i)
        action=p.locator("button.cc-use").first
        check(wait_for(p,"() => {const el=document.querySelector('button.cc-use');return el&&!el.hidden&&!el.disabled}"),f"{point['kind']} in reach")
        if i==2 and p.evaluate("() => __corgi.school.beam"):
            p.locator("#ccFlashBtn").tap() if touch else p.keyboard.press("f")
        if i==2:
            action.tap() if touch else p.keyboard.press("e")
            check(wait_for(p,"() => __corgi.school.beam && !__corgi.school.kind"),"drawing needs the beam first")
        check(p.evaluate("""() => {
            const boxes=Array.from(document.querySelectorAll('#ccReadBtn,#ccFlashBtn,button.cc-use,#ccJoy,#ccSprintBtn'))
              .filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect());
            return boxes.every((b,i)=>b.width>=44 && b.height>=44 && b.left>=0 && b.right<=innerWidth &&
              boxes.every((c,j)=>j===i||b.right<=c.left||b.left>=c.right||b.top>=c.bottom||b.bottom<=c.top));
        }"""),"controls remain distinct at full target size")
        shot(p,point["kind"]+("-touch" if touch else "")+"-ready.png")
        before=p.evaluate("() => __corgi.monster.position.toArray()")
        action.tap() if touch else p.keyboard.press("e")
        check(wait_for(p,"() => !!__corgi.school?.kind"),f"pressed {point['kind']}")
        s=p.evaluate("() => __corgi.school")
        check(s and s["kind"]==point["kind"] and s["cool"][i]>0,"one decision committed")
        print("  status", s, flush=True)
        p.wait_for_timeout(750)
        after=p.evaluate("() => __corgi.monster.position.toArray()")
        if i==0:
            goal=s["goal"]
            check(goal and math.dist([before[0],before[2]],[goal["x"],goal["z"]]) >
                       math.dist([after[0],after[2]],[goal["x"],goal["z"]]),"real chaser moves along bell route")
            p.keyboard.press("r")
            check(wait_for(p,"() => document.querySelector('#cc').dataset.view==='book'"),"book opened")
            frozen=p.evaluate("() => __corgi.school.seconds")
            p.wait_for_timeout(500)
            check(frozen==p.evaluate("() => __corgi.school.seconds"),"lure clock is parked during reading")
            p.locator("#ccBackHunt").press("Enter")
        if i==1:
            check(math.dist(before,after)<.12 and p.evaluate("() => __corgi.school.angle<-.8"),"open panel stops pursuit")
        if i==2:
            check(p.evaluate("() => __corgi.school.trail&&__corgi.school.route?.length>=3"),"floor route shown through the wing")
        shot(p,point["kind"]+("-touch" if touch else "")+"-active.png")
        if i==2:
            p.evaluate("() => Object.assign(__corgi.player,{x:26,z:7.3,yaw:Math.PI/2,pitch:-.2})")
            p.wait_for_timeout(320)
            shot(p,("touch-" if touch else "")+"door-route.png")
            p.evaluate("() => Object.assign(__corgi.player,{x:25.45,z:7.15,yaw:Math.PI,pitch:.2})")
            check(wait_for(p,"() => !document.querySelector('button.cc-use').hidden"),"button returns when facing clue")
            return
        check(wait_for(p,"() => __corgi.school&&!__corgi.school.kind",65000),"playable duration expired")
        p.keyboard.press("e")
        check(p.evaluate("() => !__corgi.school.kind"),"cooldown blocks repeat")

    print("4. KEYBOARD · SCHOOL DECISIONS")
    # Reset the probe to the hall, safely away from the portrait test.
    pg.evaluate("() => __corgi.monster.position.set(21,0,0)")
    for i in range(3):
        investigate(pg,i)
    read_pages(pg, False)
    ending(pg, False)
    c.close()
    print("5. TOUCH · NO OPTIONAL ACTIONS")
    def open_local(touch=True, live=False, chapter=None):
        c=context(touch, live)
        if chapter is not None:
            c.add_init_script("localStorage.setItem('mbs-corgi-school-v3',JSON.stringify(" + chapter + "));")
        p=c.new_page()
        p.on("pageerror",lambda e: errs.append(str(e)))
        p.goto(BASE+"/play/corgi/",wait_until="load")
        if not wait_for(p,"() => window.__corgi&&!document.documentElement.hasAttribute('data-game-loading')",90000):
            raise RuntimeError([p.locator("body").inner_text()[:200], errs])
        return c,p

    def walk_out(p,touch):
        p.evaluate("""() => {const g=__corgi;Object.assign(g.player,{x:g.doorX-1.45,z:0,yaw:-Math.PI/2,pitch:0});}""")
        check(wait_for(p,"() => __corgi.doorOpen"),"three pages open the office")
        if touch:
            stick=p.locator("#ccJoy").bounding_box()
            p.touchscreen.tap(stick["x"]+stick["width"]*.5,stick["y"]+stick["height"]*.16)
        else:
            p.keyboard.down("w")
        check(wait_for(p,"() => __corgi.transition==='enter'"),"movement crosses the open threshold")
        if not touch:
            p.keyboard.up("w")
        check(wait_for(p,"() => __corgi.transition==='wake'"),"arrived in school")
        p.locator("#ccTransition button").tap() if touch else p.keyboard.press("f")
        check(wait_for(p,"() => __corgi.school&&!__corgi.transition"),"school ready, encounters optional")

    c,p=open_local()
    read_pages(p,True)
    walk_out(p,True)
    read_pages(p,True)
    check(p.evaluate("() => __corgi.school.cool.every(n=>n===0)"),"all six papers without optional actions")
    ending(p,True)
    c.close()

    print("6. TOUCH · INTERRUPTION")
    start=SAVE.replace("level:0","level:1")
    c,p=open_local(chapter=start)
    p.evaluate("() => __corgi.player.yaw=Math.PI/2")
    check(wait_for(p,"() => __corgi.chase.active",40000),"natural opener landed")
    investigate(p,2,True)
    hit=p.locator("button.cc-use").first.bounding_box()
    check(hit and hit["height"]>=44 and hit["width"]>=44,"touch target is at least 44 pixels")
    p.evaluate("() => {const g=__corgi;g.monster.position.set(g.player.x+.25,0,g.player.z)}")
    check(wait_for(p,"() => __corgi.lives===2&&!__corgi.school"),"death interrupted active route and cost one paper heart")
    p.locator(".school-death button").tap()
    check(wait_for(p,"() => __corgi.level===0&&!__corgi.school"),"office reset after capture")
    c.close()

    print("7. LIVE · LOCAL INERT FIXTURE")
    c,p=open_local(touch=False,live=True)
    check(p.evaluate("""() => document.querySelector('#cc').dataset.mode==='live'&&
        !__corgi.school&&__corgi.level===0&&__corgi.monster.name==='school-monster'"""),"restricted mode retains its original first school")
    read_pages(p,False)
    p.evaluate("() => {const g=__corgi;Object.assign(g.player,{x:g.doorX-1.1,z:0,yaw:-Math.PI/2})}")
    p.keyboard.down("w")
    check(wait_for(p,"() => __corgi.level===1&&!__corgi.school"),"restricted branch continues to its own second level")
    p.keyboard.up("w")
    check(p.evaluate("() => !document.documentElement.dataset.api && !document.documentElement.dataset.missionId"),"no mission, account or redemption API")
    c.close()
    b.close()
print("uncaught page errors:", errs[:6] if errs else "none")
print("OVERALL:", "PASS" if ok and not errs else "FAIL")
raise SystemExit(0 if ok and not errs else 1)
