"""Phone-viewport proof for the installed Corgi Endless app.

  python tools/shot_corgi_endless.py http://localhost:8934 OUTDIR

Use "local" in place of the URL or serve a `git archive HEAD` copy (hash-checked packs fail on CRLF checkouts). Standalone is forced with a
Playwright init script that sets navigator.standalone: nothing in the product reads a query flag for this.
Writes: 1-browser-gate, 2-menu, 3-section, 4-offer, 6-settings, 7-wall, 8-section-after-exit PNGs, plus
resources.json (renderer.info per section) and a short pass/fail list on stdout.
"""
import json, sys, os
from playwright.sync_api import sync_playwright

base, out = sys.argv[1].rstrip('/'), sys.argv[2]
# A local-only HTTP fixture for full generated packs. No user account, no
# network access to other hosts, no query parameter to select a game mode.
if base == "local":
    import functools, threading
    from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
    root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    class Handler(SimpleHTTPRequestHandler):
        extensions_map={**SimpleHTTPRequestHandler.extensions_map, ".js":"text/javascript", ".mjs":"text/javascript"}
        def log_message(self,*args):pass
    server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=root))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base="http://127.0.0.1:%d"%server.server_address[1]
os.makedirs(out, exist_ok=True)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl']
results = []
def check(name, ok, note=''):
    results.append((name, bool(ok), note)); print(('PASS ' if ok else 'FAIL ') + name + (' ' + str(note) if note else ''))

with sync_playwright() as p:
    browser = p.chromium.launch(args=ARGS)
    def ctx(standalone):
        c = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True,
                                service_workers='allow')
        def local_only(route):
            url=route.request.url
            if url.startswith(base+"/"):return route.continue_()
            if url.startswith("https://fonts.googleapis.com/"):
                return route.fulfill(content_type="text/css",headers={"Access-Control-Allow-Origin":"*"},body="/* system fonts */")
            route.abort()
        c.route("**/*",local_only)
        if standalone:
            c.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")
        return c

    def rehearsal():
        c=ctx(True)
        page=c.new_page();errs=[]
        page.on("pageerror",lambda e: errs.append(str(e)))
        page.goto(base+"/apps/corgi/")
        page.wait_for_selector("#menu:not([hidden])",timeout=90000)
        page.evaluate("""async () => {
          const E=await import('/tv/channels/corgi-endless.mjs');
          const store=E.emptyStore();store.best.section=3;
          store.run={...E.newRun(7419),section:3};
          store.settings.sound=false;E.saveStore(localStorage,store);
        }""")
        page.reload();page.wait_for_selector("#menu:not([hidden])",timeout=90000)
        def launch():
            page.locator("#start").tap()
            page.wait_for_function("()=>window.__corgi?.endless?.work?.active",timeout=90000)
        launch()
        def value(expr):
            return page.evaluate("()=>{const g=__corgi,e=g.endless,w=e.work;return "+expr+";}")
        def wait(expr,timeout=55000):
            page.wait_for_function("()=>{const g=__corgi,e=g.endless,w=e.work;return "+expr+";}",timeout=timeout)
        def place(kind):
            page.evaluate("""kind=>{
              const g=__corgi,e=g.endless,q=e.work.sites.find(p=>p.kind===kind);
              const gap=kind==='listen'?.72:1.22;
              e.teleport(q.x,q.z-q.side*gap);
              g.player.yaw=q.yaw;g.player.pitch=.18;
            }""",kind)
            wait("w.active")
        def chase(x=33,z=0):
            page.evaluate("([x,z])=>__corgi.endless.chaseFrom(x,z)",[x,z])
        use=page.locator("button.cc-use:not(#ccHide)")
        def action(kind):
            place(kind)
            use.wait_for(state="visible",timeout=9000)
            b=use.bounding_box()
            check("44px touch target for "+kind,b["height"]>=44 and b["width"]>=44,b)
            page.screenshot(path=out+"/station-"+kind+".png")
            use.tap();wait("w.state.kind==='"+kind+"'")
            check("consumes "+kind+" once",not use.is_visible())
        def pause():
            page.locator("#back").tap()
            page.wait_for_selector("#menu:not([hidden])")
            frozen=value("w.state.left")
            page.wait_for_timeout(680)
            check("menu freezes encounter",value("w.state.left")==frozen and not value("w.active"))
            return frozen

        check("three optional fixtures, real lockers",value("w.sites.length===3 && e.locker.list.length>0"))
        chase();action("copy")
        before=value("g.monster.position.x")
        page.wait_for_timeout(720)
        check("decoy attracts the real pursuer",value("!!w.goal?.decoy && g.monster.position.x")<before)
        check("physical paper moved",value("w.paper[0]!==0 && w.moving"))
        frozen=pause()
        page.reload();page.wait_for_selector("#menu:not([hidden])",timeout=90000)
        launch();chase()
        check("copy state survived a full reload",value("w.state.kind==='copy'") and 0<value("w.state.left")<=frozen)
        wait("w.state.kind==='alert'")
        check("noise draws attention after decoy",value("!w.goal&&w.state.used===1"))
        wait("!w.state.kind")
        place("copy");page.wait_for_timeout(480)
        check("no second decoy",not use.is_visible())
        chase();action("lights")
        wait("w.lit>.8")
        p0=value("w.shadow")
        check("strip reuses active lamps",value("w.strip>0&&w.objective>=0&&w.moving"))
        page.evaluate("""()=>{const g=__corgi,e=g.endless,p=e.work.sites.find(q=>q.kind==='lights');e.teleport(p.x,0);
          const a=e.work.shadow;g.player.yaw=Math.atan2(p.x-a[0],-a[2]);g.player.pitch=-.15;}""")
        page.wait_for_timeout(550)
        check("moving shadow",value("w.shadow")!=p0)
        page.screenshot(path=out+"/breaker-shadow.png")
        value("e.collectNow(w.objective)")
        page.wait_for_selector(".ce-ov")
        held=value("w.state.left")
        page.wait_for_timeout(480)
        check("trait offer suspends lights",value("w.state.left")==held and not value("w.active"))
        page.locator(".ce-card").first.tap()
        wait("w.active")
        check("one reward and route moved on",value("e.run.papers===1 && e.run.picked.length===1 && !e.run.collected.includes(e.layout.objectives[w.objective]?.objectiveId)"))
        wait("!w.state.kind")
        check("lights returned to prior level",value("w.lit===0&&!w.moving"))
        chase();place("listen");use.wait_for(state="visible")
        hide=page.locator("#ccHide")
        hide.wait_for(state="visible")
        a=use.bounding_box();b=hide.bounding_box()
        check("independent listen and hide targets",a["x"]+a["width"]<=b["x"],[a,b])
        page.keyboard.press("q")
        wait("w.state.kind==='listen'")
        value("e.teleport(1,0)")
        wait("!w.state.kind")
        check("moving cancels before reward",value("w.state.used===3"))
        action("listen");wait("w.state.kind==='breath'")
        check("breath tells direction before entry",bool(page.locator('#ccEncounter').inner_text()))
        page.screenshot(path=out+"/breath.png")
        hide.tap()
        wait("e.locker.state.mode==='HIDDEN'")
        held=value("w.state.left")
        check("no simultaneous pursuit",value("!w.active&&!w.goal&&!w.moving"))
        page.wait_for_timeout(600)
        check("locker freezes the breath cue",value("w.state.left")==held)
        page.screenshot(path=out+"/held.png")
        # The existing encounter runs unmodified. Move its pursuer along
        # the validated route by setting the existing probe near the door.
        point=value("e.locker.list.find(l=>l.id===e.locker.state.lockerId).inspect")
        chase(*point)
        wait("e.locker.encounter?.stage==='INSPECT'")
        check("real inspection wins",value("!w.active && !w.goal"))
        wait("e.locker.encounter?.stage==='DONE' && document.querySelector('#ccHide').dataset.state!=='wait'")
        hide.tap();wait("e.locker.state.mode==='PLAYING' && w.active")
        check("safe exit, no bonus paper or free heart",value("e.run.papers===1 && e.run.picked.length===1 && e.run.encounters.used===7"))
        q=value("e.run.quarters")
        value("e.capture()")
        check("damage clears timers and preserves spent actions",value("e.run.quarters") == q-4 and value("!w.state.kind&&w.state.used===7"))
        check("no encounter page errors",not errs,errs[:4])
        c.close()

    if "--only-base" not in sys.argv:
        rehearsal()
    if "--only-choices" in sys.argv:
        browser.close()
        raise SystemExit(0 if all(r[1] for r in results) else 1)

    # ---- the finite story is untouched: ?app=1&mode=endless is ignored, tone stays public, no endless store is created
    c = ctx(False); page = c.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(base + '/play/corgi/?app=1&mode=endless'); page.wait_for_function('window.__corgi && window.__corgi.level === 0', timeout=60000); page.wait_for_timeout(2500)
    check('story: public tone, no endless hook', page.evaluate("document.querySelector('#cc').dataset.mode") == 'public' and page.evaluate('!window.__corgi.endless'))
    check('story: no endless store written', page.evaluate("localStorage.getItem('corgi-endless-v2')") is None)
    check('story: three paper hearts and finite pages', page.evaluate('window.__corgi.lives') == 3 and page.evaluate('window.__corgi.pages.length') == 3)
    page.screenshot(path=f'{out}/0-story-unchanged.png'); check('story: no page errors', not errs, errs[:3]); c.close()

    # ---- ordinary browser visit: instructions + finite link, no Endless Play
    c = ctx(False); page = c.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(base + '/apps/corgi/'); page.wait_for_timeout(2500)
    check('browser: gate visible', page.locator('#gate').is_visible())
    check('browser: no Start button in DOM', page.locator('#start').count() == 0)
    check('browser: no play stage in DOM', page.locator('#stage').count() == 0 and page.locator('#host').count() == 0)
    check('browser: finite story link', page.locator('#gate a.btn').get_attribute('href') == '/play/corgi/')
    check('browser: install steps shown', page.locator('#gate-steps li').count() >= 2)
    page.screenshot(path=f'{out}/1-browser-gate.png'); c.close()

    # ---- installed (standalone) launch
    c = ctx(True); page = c.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: errs.append('404 ' + r.url) if r.status == 404 else None)
    page.goto(base + '/apps/corgi/'); page.wait_for_selector('#menu:not([hidden])', timeout=60000)
    check('standalone: gate removed, menu has Start + Settings', page.locator('#gate').count() == 0 and page.locator('#start').is_visible() and page.locator('[data-go="0"]').is_visible())
    page.wait_for_timeout(1500); page.screenshot(path=f'{out}/2-menu.png')
    page.click('#start'); page.wait_for_function('window.__corgi && window.__corgi.endless', timeout=60000)
    page.wait_for_timeout(2500)
    ES = lambda js: page.evaluate('() => { const e = window.__corgi.endless; return ' + js + '; }')
    check('endless engine selected (ctx.endless)', page.locator('#cc[data-endless], #cc').count() == 1 and ES('!!e.run'))
    page.screenshot(path=f'{out}/3-section.png')
    info = [ES('e.info()')]; resources = {'1': info[0]}

    # ---- collect a paper -> persisted offer, reload resumes the SAME offer
    ES('e.teleport(e.layout.objectives[0].approachPoint[0], e.layout.objectives[0].approachPoint[1])')
    page.wait_for_function('document.querySelector(".ce-ov")', timeout=15000)
    check('offer overlay shown', page.locator('.ce-card').count() == 3)
    titles = page.locator('.ce-card b').all_inner_texts()
    saved = page.evaluate("JSON.parse(localStorage.getItem('corgi-endless-v2')).run.pendingOffer.choices.map(c=>c.perk)")
    check('offer persisted before/while shown', len(saved) == 3, saved)
    page.screenshot(path=f'{out}/4-offer.png')
    page.reload(); page.wait_for_selector('#menu:not([hidden])', timeout=60000); page.click('#start')
    page.wait_for_selector('.ce-ov', timeout=60000)
    check('reload reopens the same offer (no reroll)', page.locator('.ce-card b').all_inner_texts() == titles)
    check('reload does not duplicate the paper', page.evaluate("JSON.parse(localStorage.getItem('corgi-endless-v2')).run.collected.length") == 1)
    page.locator('.ce-card').nth(0).click(); page.wait_for_timeout(600)
    check('pick commits once', page.evaluate("Object.values(JSON.parse(localStorage.getItem('corgi-endless-v2')).run.traits).reduce((a,b)=>a+b,0)") == 1)

    # ---- v2: traits stack without limit, there is no slot/replace screen; second paper offers three cards, picking one commits
    ES('e.teleport(e.layout.objectives[1].approachPoint[0], e.layout.objectives[1].approachPoint[1])')
    page.wait_for_selector('.ce-ov', timeout=15000)
    check('second offer has three cards, no replace/keep', page.locator('.ce-card').count() == 3 and page.locator('.ce-keep').count() == 0)
    page.locator('.ce-card').first.click(); page.wait_for_timeout(700)
    check('no overlay blocks play afterwards', page.locator('.ce-ov').count() == 0)

    # ---- third paper opens the exit; walking through it advances exactly one section
    ES('e.teleport(e.layout.objectives[2].approachPoint[0], e.layout.objectives[2].approachPoint[1])')
    page.wait_for_selector('.ce-ov', timeout=15000)
    page.locator('.ce-card').first.click(); page.wait_for_timeout(1500)
    sec0 = ES('e.run.section')
    ES('e.teleport(e.layout.corridorLength - 2.5, 0)'); page.wait_for_function('window.__corgi.doorOpen', timeout=15000)
    check('exit opens after all three papers', True)
    ES('e.teleport(e.layout.corridorLength - 0.2, 0)')
    page.wait_for_function('window.__corgi.endless.run.section > ' + str(sec0), timeout=15000)
    page.wait_for_timeout(1500)
    check('exit advances exactly one section', ES('e.run.section') == sec0 + 1, ES('e.run.section'))
    page.screenshot(path=f'{out}/8-section-after-exit.png')

    # ---- protection is finite; Zoomies raises our speed but the pursuer never reads it
    cs0 = page.evaluate('window.__corgi.chase.speed')
    ES("(e.grant('zoomies', 20), e.grant('slippery', 20), 1)")
    check('Zoomies raises speed, Slippery grace', ES('e.fx.speedMul') > 1.2 and ES('e.fx.graceMs') > 0, ES('[e.fx.speedMul, e.fx.graceMs]'))
    check('chaser speed ignores Zoomies', abs(page.evaluate('window.__corgi.chase.speed') - cs0) < 1e-9, page.evaluate('window.__corgi.chase.speed'))
    ES('e.capture()'); page.wait_for_timeout(800)   # respawn fires at 700 ms and sets the window
    two = page.evaluate('''() => new Promise(res => { const e = window.__corgi.endless, a = e.protectUntil() - performance.now(); setTimeout(() => res([a, e.protectUntil() - performance.now(), e.protectUntil()]), 150); })''')
    check('protection window is finite, counts down, and is not renewed', two[1] < two[0] and two[0] <= 2500, [round(v) for v in two[:2]])

    # ---- ten successive sections: resource plateau + frame time
    series = []
    for n in range(2, 12):
        ES(f'e.setSection({n})'); page.wait_for_timeout(1800)
        i = ES('e.info()'); series.append((n, i))
        resources[str(n)] = i
    ft = page.evaluate("""() => new Promise(res => { const t = []; let last = performance.now(); let n = 0;
        const f = now => { t.push(now - last); last = now; if (++n < 90) requestAnimationFrame(f); else res(t.slice(10)); }; requestAnimationFrame(f); })""")
    resources['frame_ms_avg_after_section_11'] = sum(ft) / len(ft)
    # same layout rebuilt ten times must not grow at all; ten different layouts stay under one ceiling (layout size varies 3-5 areas)
    same = []
    for _ in range(10):
        ES('e.setSection(7)'); page.wait_for_timeout(900); same.append(ES('e.info()'))
    sg, st = [i['geometries'] for i in same], [i['textures'] for i in same]
    check('same section rebuilt x10: geometries flat', max(sg[2:]) - min(sg[2:]) <= 2, sg)
    check('same section rebuilt x10: textures flat', max(st[2:]) - min(st[2:]) <= 2, st)
    geos = [i['geometries'] for _, i in series]; texs = [i['textures'] for _, i in series]
    check('sections 2-11: no upward trend', sum(geos[5:]) / 5 <= 1.3 * sum(geos[:5]) / 5 and max(geos) < 220, geos)
    check('sections 2-11: textures bounded', max(texs) < 60, texs)
    check('light count bounded', all(i['lights'] <= 20 for _, i in series), [i['lights'] for _, i in series])
    json.dump(resources, open(f'{out}/resources.json', 'w'), indent=1)

    # ---- capture loses 4 quarters; running out ends the run
    def wait_for_rest():
        page.wait_for_function("()=>performance.now()>__corgi.endless.protectUntil()&&!__corgi.endless.scare.showing")
    wait_for_rest()
    q0 = ES('e.run.quarters'); ES('e.capture()'); page.wait_for_timeout(1400)
    check('capture loses one heart (4 quarters)', ES('e.run.quarters') == q0 - 4 or ES('e.run.status') == 'over', ES('e.run.quarters'))
    for _ in range(q0 // 4 + 1):
        if ES('e.run.status') == 'over': break
        wait_for_rest()
        ES('e.capture()'); page.wait_for_timeout(900)
    check('last heart ends the run', ES('e.run.status') == 'over' and page.locator('.ce-ov').count() == 1)
    page.screenshot(path=f'{out}/9-run-over.png')
    page.locator('.ce-go').click(); page.wait_for_timeout(1500)
    check('new run starts at section 1 with no powers', ES('[e.run.section, Object.values(e.run.traits).reduce((a, b) => a + b, 0)]') == [1, 0])
    check('new run drops the old scare state', ES('e.run.scare === undefined || e.scare.phase === "cooldown"'))
    check('best section survives the run', page.evaluate("JSON.parse(localStorage.getItem('corgi-endless-v2')).best.section") >= 2)

    # ---- settings + wall
    page.click('#back'); page.wait_for_selector('#menu:not([hidden])'); page.click('[data-go="0"]')
    page.wait_for_selector('#sound'); page.screenshot(path=f'{out}/6-settings.png')
    check('settings: sound, look, reset run, wall', all(page.locator(s).count() == 1 for s in ['#sound', '#look', '#reset-run', '#open-wall']))
    page.click('#sound'); check('sound toggle persists', page.evaluate("JSON.parse(localStorage.getItem('corgi-endless-v2')).settings.sound") is False)
    page.click('#open-wall'); page.wait_for_selector('.wall'); page.screenshot(path=f'{out}/7-wall.png')
    check('wall shows ten pages', page.locator('.wall-page').count() == 10)
    page.click('.wall .alt')
    page.click('#reset-run')
    check('cannot reset a paused run', page.evaluate("!!JSON.parse(localStorage.getItem('corgi-endless-v2')).run") and
          'paused' in page.locator('#reset-run-note').inner_text())
    # Reopening from disk gives a saved, unmounted run that may be reset.
    page.reload();page.wait_for_selector('#menu:not([hidden])', timeout=60000)
    page.click('[data-go="0"]')
    page.on('dialog', lambda d: d.accept())
    page.click('#reset-run'); page.wait_for_timeout(300)
    after = page.evaluate("JSON.parse(localStorage.getItem('corgi-endless-v2'))")
    check('reset run clears only the run', after['run'] is None and after['best']['section'] >= 2)
    check('no page errors', not [e for e in errs if 'favicon' not in e], errs[:5])
    # ---- look sensitivity really scales the drag
    page.click('.np-settings [data-go="1"]')
    def drag_yaw(look):
        page.evaluate("(v) => { const s = JSON.parse(localStorage.getItem('corgi-endless-v2')); s.settings.look = v; localStorage.setItem('corgi-endless-v2', JSON.stringify(s)); }", look)
        page.click('#start'); page.wait_for_function('window.__corgi && window.__corgi.endless', timeout=60000); page.wait_for_timeout(1500)
        y0 = page.evaluate('window.__corgi.player.yaw'); box = page.locator('.cc-viewport').bounding_box()
        x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 3
        page.mouse.move(x, y); page.mouse.down(); page.mouse.move(x + 100, y, steps=4); page.mouse.up()
        d = page.evaluate('window.__corgi.player.yaw') - y0
        page.click('#back'); page.wait_for_selector('#menu:not([hidden])'); return d
    d1, d2 = drag_yaw(1), drag_yaw(2)
    check('look sensitivity scales drag', abs(d1 + 0.55) < 0.02 and abs(d2 + 1.1) < 0.04, (round(d1, 3), round(d2, 3)))
    c.close(); browser.close()

failed = [r for r in results if not r[1]]
print(f'{len(results) - len(failed)}/{len(results)} passed'); sys.exit(1 if failed else 0)
