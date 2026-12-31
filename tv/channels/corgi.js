/* tv/channels/corgi.js - CORTISOL CORGI, CH 6, "The School Hunt": the SIXTH channel converted to a
   module, the LAST live channel, and the largest file in the programme (2.18, PLAN-r9 D.1.7). Same
   1662 lines that sat in an inline script at the bottom of corgi.html, with one change made
   throughout: every listener, timer, interval, observer, animation frame and the AudioContext is
   registered through the CONTEXT, so channel-runtime.js can release all of it. Nothing about what the
   channel does changed.

   WHY THIS ONE WENT LAST, and what that cost. 1662 script lines against girlfriend's 1026, and the one
   file tools/scan_strict.py refuses to vouch for: it lost 5 of 456 declarations there, because this
   file contains regex literals and telling `/` division from `/` regex needs a real tokenizer. A module
   is STRICT MODE, so a bare `name = value` that was a harmless implicit global inline becomes a
   ReferenceError reachable only on the code path that assigns - djscratch's was on the line that fires
   when the game is WON. So this conversion was preceded by a hand audit of EVERY assignment target in
   the block, not a scan: 370 distinct targets, all of them declared, no for-loop implicit init, no
   destructuring assignment, no chained `a = b = c` to an undeclared name. The twelve that first looked
   undeclared are all members of multi-declarator `let` lists (corgi.html:1563-1564, 1699, 1705, 1848).

   WHAT ctx CANNOT OWN HERE. A renderer, and a scene graph rebuilt per level: a 26- or 46-unit main
   corridor, three branch areas with loops and pillars, per-area lighting, furniture under every page,
   a papier-mache monster, a door, and on live level 0 a trophy case. Every texture in it is generated
   in canvas - walls, floor, newsprint, sign, poster, grain, prop and page sprites - and there is not a
   single loaded image among them, which is the one way this channel is SIMPLER to tear down than the
   museum or the line. A browser holds only a handful of live WebGL contexts and silently drops the
   OLDEST once a page opens too many, so a renderer that outlives its channel does not throw - it takes
   an EARLIER channel's canvas away, several channel changes later. unmount() is what stops that.

   THE DISPOSAL IS A TRAVERSE, NOT A REGISTER - fuel.js's decision, kept for the museum, the line, and
   kept again here where the argument is strongest: this scene is built across buildLevel, buildLevelTail,
   genArea, buildFurniture and buildMonster, and a registration list appended to at each one is a list
   the next edit forgets. scene.add(camera) is load-bearing for the walk, exactly as in the museum: the
   flashlight and its target are camera children, so the camera has to be a scene member for the graph
   to reach them. It already was.

   `extra` CARRIES WHAT THE GRAPH GENUINELY CANNOT REACH, and here it is a different shape from the
   museum's twelve photographs or the line's six stills. wallBox() CLONES its material and its map for
   every wall so each can carry its own repeat, and buildLevel clones floorMat and (in public) ceilMat
   the same way - so the ORIGINAL shared materials those clones came from are never on a mesh at all,
   and a scene walk would miss every one of them. areaMat()'s three materials per level are cloned by
   wallBox for the same reason. own() below registers each one as it is created.

   THE WEBGL FEATURE PROBE LEAKED A CONTEXT, and this is the sixth and last live channel found carrying
   the same four lines verbatim. Asking a throwaway canvas for a context to prove a context can be had
   left a REAL live context behind on a detached canvas, spending the budget the renderer needs, once
   per mount. WEBGL_lose_context hands it back on purpose. Only `sag` still carries it, and it is a
   coming_soon channel that cannot be verified through the real path until its status changes.

   THE THREE.JS IMPORT STAYS DYNAMIC, for the same reason as fuel's, the museum's and the line's. A
   static import resolves before this module's body runs, so a CDN outage would fail the whole module
   and channel-runtime.js would correctly render the unavailable testcard - throwing away runFallback(),
   which is a complete room-picker carrying the same three pages, the same lessons, the same stats, the
   same form and the same unlock, and which is what check_play actually drives on this route. The catch
   on the import does what the feature probe does: falls back to the picker.

   ONE RENAME, AND IT IS THE ONLY EDIT TO THE CHANNEL'S OWN LOGIC. setupOfficeAmbience() held its
   AudioContext in a local called `ctx`, which is now the name of the mount context. It is `actx` here.
   Nothing else about the ambience changed; it is registered through ctx.audio so the runtime closes it.

   WHAT IS NOW SCOPED. Sixty-two document-level id and class lookups became lookups inside the channel's
   own root. The deliberate exceptions are the ones that are NOT this channel: `.screen`'s parent, which
   is the television's glass and is what fitViewport() exists to measure, and document.documentElement's
   dataset, which is where mbs-shim.js publishes the mode, the mission id and the API base. */

import { PAPER_HEARTS, restoreDream, losePaperHeart, restartDream, canOpenBackDoor, breakRoomPose } from "./corgi-dream.mjs";
import { createPaperHearts, schoolCortisol, heartbeatBpm } from "./corgi-hearts.mjs";
import * as EL from "./corgi-endless.mjs";
import * as SC from "./corgi-scare.mjs";
import * as LK from "./corgi-locker.mjs";
import * as SH from "./corgi-school.mjs";
import * as EN from "./corgi-encounters.mjs";

const THREE_URL = "/tv/assets/armie-intro/vendor/three.module.js";

/* The one piece of module state, held for the reason set out above: a WebGLRenderer and a scene graph
   are not disposables the context can own. `session` is the mount token - the three.js import resolves
   long after mount() returns, and a school that comes back for a session that has already ended must be
   dropped rather than built into a fragment that has gone. */
let gl = null;
let session = null;

export default {
  mount(root, ctx) {
    session = {};
    const mine = session;

    const cc = root.matches("#cc") ? root : root.querySelector("#cc");
    if (!cc) return;
    if(!document.documentElement.dataset.game && cc.querySelector('[data-corgi-editorial]'))return;
    // ids resolve INSIDE the channel now rather than against the whole document: only one channel is
    // mounted at a time so both find the same nodes, but scoping means a shell element can never be
    // picked up by a channel's id lookup.
    const byId = (id) => cc.querySelector("#" + id);

    // ---------------------------------------------------------------- mode (0905): TONE only, never entitlement.
    // The shim (mbs-shim.js:22-27) already publishes this on document.documentElement whenever it runs; a plain
    // TV-embedded view without the shim has nothing set, and that absence must read as PUBLIC (the office is the
    // default, brighter world), never LIVE. MBS.mode is checked first because it survives even if the
    // dataset attribute is written after this script runs; falls back to the dataset/class the shim also sets.
    // Read off the context rather than window, which is the same object and the same value the shell sees -
    // and deliberately NOT ctx.mode, whose own default would swallow the documentElement fallback below.
    // Endless is selected ONLY by the installed-app host handing in ctx.endless; no query string or story mode can reach it.
    const ENDLESS = !!(ctx && ctx.endless);
    const APP_OFFER = "MOM'S ENDLESS CORGI WORKDAY UNLOCKED — INSTALL THE APP";
    const MODE = ENDLESS ? "live" : ((((ctx.mbs && ctx.mbs.mode) || document.documentElement.dataset.mode ||
        (document.documentElement.classList.contains("mbs-live") ? "live" : "public")) === "live") ? "live" : "public");
    cc.dataset.mode = MODE;
    // the office is watched by CCTV, not worn on a GoPro -- reuses the existing REC corner instead of adding a
    // second badge next to it (a second line there crowded the 390px HUD against the PAGES tally, tried and
    // screenshotted). The timecode underneath it is left running: a security-camera readout still has one.
    const recLabel = byId("ccRecLabel");
    if (recLabel && MODE === "public") recLabel.textContent = "CCTV 04";

    // ---------------------------------------------------------------- state: LEVELS model, versioned save (3.2/3.3),
    // now mode-partitioned (3.7, Ian's 2026-09-04 public/live split). THE KEY ITSELF DOES NOT CHANGE: registry.json's
    // progress_key and tv/card.js's resume check both point at STORE_KEY by name, and neither is this file's to
    // edit. Only the value stored under it changes shape, from one flat save to {public,live} partitions, so an
    // untouched card.js still sees a valid non-empty object and still offers "resume" correctly either way.
    // v1 (pre-0903) stored one flat found[3] for a single hallway. v2 (pre-0905) stored one flat
    // {found:[3][3],unlocked,level} covering all three old levels (School, Food Service, Office) with no mode
    // split at all. Reusing that one save for two now-different level sets would resume a player into the wrong
    // world (Codex C7), so it is split here, once, on first load under the new build:
    //   - old level 0 (THE SCHOOL) had, and still has, unchanged content -> becomes live's own first level.
    //   - old level 2 (THE OFFICE) had, and still has, unchanged content -> becomes public's one level.
    //   - old level 1 (FOOD SERVICE) has no home in either new scheme. Its flags are not carried into anything;
    //     nothing is invented in their place, and nothing already earned in the other two levels is lost.
    const STORE_KEY_V1 = "mbs-corgi-school";
    const STORE_KEY = "mbs-corgi-school-v3";
    const emptyFound = () => [[false, false, false], [false, false, false], [false, false, false]];
    const state = { level: 0, found: emptyFound(), unlocked: 0, ...restoreDream() };
    const coerceModeState = s => ({
      ...restoreDream(s),
      found: [0, 1, 2].map(i => [!!(s.found[i] || [])[0], !!(s.found[i] || [])[1], !!(s.found[i] || [])[2]]),
      unlocked: Math.max(0, Math.min(2, s.unlocked | 0)),
      level: Math.max(0, Math.min(MODE === "public" ? 1 : 2, s.level | 0))
    });
    const save = () => {
      if (ENDLESS) { persistRun(); return; }
      try {
        const blob = { public: null, live: null };
        try { const prior = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
          if (prior) { if (prior.live) blob.live = prior.live; if (prior.public) blob.public = prior.public; } } catch {}
        blob[MODE] = { found: state.found, unlocked: state.unlocked, level: state.level, lives: state.lives, dreamPhase: state.dreamPhase };
        localStorage.setItem(STORE_KEY, JSON.stringify(blob));
      } catch {}
    };
    (function loadState() {
      if (ENDLESS) return;
      try {
        const raw = localStorage.getItem(STORE_KEY) || localStorage.getItem("mbs-corgi-school-v2");
        if (raw) {
          const blob = JSON.parse(raw);
          if (blob && (blob.live || blob.public)) {
            const mine2 = blob[MODE];
            if (mine2 && Array.isArray(mine2.found) && Array.isArray(mine2.found[0])) Object.assign(state, coerceModeState(mine2));
            return;
          }
          if (Array.isArray(blob.found) && Array.isArray(blob.found[0])) {
            const old = coerceModeState(blob);
            if (MODE === "live") {
              state.found = [old.found[0], [false, false, false], [false, false, false]];
              state.level = Math.min(old.level, 1); state.unlocked = Math.min(old.unlocked, 1);
            } else {
              state.found = [old.level === 2 ? old.found[2] : [false, false, false], [false, false, false], [false, false, false]];
              state.level = 0; state.unlocked = 0;
            }
            save();   // persist the split immediately -- a player who looks and quits this session must not
                      // depend on the old flat key still being there next time.
            return;
          }
        }
      } catch {}
      // v1: a single un-leveled hallway, and it was always the school -- only live mode has anywhere to put it
      if (MODE === "live") {
        try {
          const raw1 = localStorage.getItem(STORE_KEY_V1);
          if (raw1) {
            const s1 = JSON.parse(raw1);
            if (Array.isArray(s1.found)) {
              const f = [!!s1.found[0], !!s1.found[1], !!s1.found[2]];
              state.found[0] = f;
              const complete = f.every(Boolean);
              state.unlocked = complete ? 1 : 0;
              state.level = complete ? 1 : 0;
              save();
            }
          }
        } catch {}
      }
    })();

    // ---------------------------------------------------------------- LEVELS (0905): two separate sets, one per
    // mode. LIVE is now three SCHOOL levels that get stranger as you go deeper (Ian's directive; the pre-0905
    // build's "Food Service" and "Office" stages were never school, so they are not reused as live levels -- see
    // codex-r1-findings.md finding A3). PUBLIC is the office alone, unchanged content, reused verbatim per Codex
    // B3 -- its own door now leads to the head office's desk (buildLevel's transition branches on MODE for this,
    // see the public-only enterHeadOffice() path further down) instead of a fourth level. `crazy` (live only)
    // scales wall art density, light colour and monster tempo per level -- see buildLevel/scheduleAmbient below.
    // `handAuthored` marks live level 0 as the pre-existing, byte-identical corridor (level0MainCorridor/
    // level0Areas); everything else, public's office included, uses the generated corridor (genMainCorridor/
    // genLevelAreas) that already served the old Food Service/Office levels.
    const LEVELS_LIVE = [
      { name: "THE SCHOOL", doorLabel: "THE ART WING", furniture: "desk", handAuthored: true, crazy: 0,
        pages: [
          { door: "THE LIBRARY", title: "FREE MENTORS FOR YOUR OWN BUSINESS", deskLabel: "FREE SBA MENTORING", deskDate: "SCORE / SBA",
            flavor: "The card drawer was already open. Someone looked through it before you. One card sat on top. It was torn from a newspaper.",
            stat: "SCORE works with the U.S. Small Business Administration. It gives free mentors and free business plan checks to anyone starting a company. It costs nothing. You need no money to qualify.",
            src: "SCORE.org, a resource partner of the U.S. Small Business Administration.",
            lessonTitle: "FREE IS A CLAIM YOU CAN CHECK.",
            lesson: "A claim about free mentors is true or it is not. One search can check it. SCORE has run this program for decades. Before you think a business costs too much, look at what is free." },
          { door: "THE GYMNASIUM", title: "PASS ONE TEST, SKIP THE CLASS", deskLabel: "CLEP: CREDIT UNDER $100", deskDate: "COLLEGE BOARD",
            flavor: "Someone taped a page under the bleachers. It faced down. They did not want it read standing up.",
            stat: "CLEP tests come from the College Board. Each test costs under $100. Pass one and you earn real college credit. More than 2,900 colleges take it.",
            src: "The College Board, CLEP program.",
            lessonTitle: "ONE TEST COSTS LESS THAN ONE CLASS.",
            lesson: "One test under $100 can stand in for a whole class. That is a real deal, not a trick. Check if your school takes it before you say no." },
          { door: "THE LOCKER ROW", title: "IRELAND WILL PAY YOU TO MOVE TO AN ISLAND", deskLabel: "EUR 84,000 TO RELOCATE", deskDate: "IRELAND, 2022",
            flavor: "It was folded small and stuffed in a locker vent. A hand that was not yours put it there.",
            stat: "In 2022 Ireland began paying about 84,000 euro to people who move to one of its far islands and fix up a home there. It is a real plan, not a rumor.",
            src: "Government of Ireland, Our Living Islands policy, 2022.",
            lessonTitle: "A REAL PLAN HAS A NAME AND A PAGE.",
            lesson: "\"A country will pay you to move there\" sounds made up. Then you find the real plan with a real name. This one has both. Search the name to see if it is real." }
        ] },
      { name: "THE ART WING", doorLabel: "THE ATTIC", furniture: "desk", crazy: 1,
        pages: [
          { door: "THE ART ROOM", title: "ADVICE FROM 900 FREE CENTERS", deskLabel: "FREE SBDC ADVISING", deskDate: "SBA NETWORK",
            flavor: "It was smudged with paint and pinned under a brush. Whoever left it meant to come back.",
            stat: "The Small Business Administration has about 900 free centers. They are called Small Business Development Centers. They give free help with business plans and getting started. There is one in every state.",
            src: "America's SBDC / U.S. Small Business Administration.",
            lessonTitle: "FREE ADVICE NEEDS A NAME.",
            lesson: "900 centers is a real number you can check. It is not a slogan. Look up the one nearest you." },
          { door: "THE COMPUTER LAB", title: "DSST: THE MILITARY'S CREDIT-BY-EXAM", deskLabel: "DSST EXAMS, OFTEN FREE", deskDate: "PROMETRIC / DANTES",
            flavor: "It was still warm. A monitor was on after hours. The page was half printed and left in the tray.",
            stat: "DSST tests work like CLEP tests. One test takes the place of one class. For people in the military, the Defense Department's DANTES program has paid the fee.",
            src: "Prometric DSST program; U.S. Department of Defense DANTES.",
            lessonTitle: "SOMEONE ELSE MAY HAVE PAID THE FEE.",
            lesson: "Before you pay for a test, ask who else might pay. It could be a boss, the military, or a school. That one question has saved people real money." },
          { door: "THE FACULTY LOUNGE", title: "ITALY PAID TOWNS TO STAY ALIVE", deskLabel: "UP TO EUR 28,000 TO RELOCATE", deskDate: "CALABRIA, ITALY",
            flavor: "It sat face up on the good couch. Only teachers were allowed to sit there.",
            stat: "Calabria, in Italy, offered up to about 28,000 euro over three years. You had to move to a town that was losing people and stay. Other small Italian towns made offers like it.",
            src: "Regione Calabria relocation incentive, widely reported 2021-2022.",
            lessonTitle: "IT IS NEW, SO YOU CAN STILL SEARCH IT.",
            lesson: "A new plan leaves a new paper trail. Search the region's name and the year. Do that before you repeat the story." }
        ] },
      { name: "THE ATTIC", doorLabel: null, furniture: "desk", crazy: 2,
        pages: [
          { door: "THE AUDITORIUM", title: "FILE YOUR OWN COMPANY FOR UNDER $200", deskLabel: "MOST STATES: UNDER $200", deskDate: "STATE FILING FEES",
            flavor: "It was taped under a folding seat. The room was dark. No one had a reason to sit there.",
            stat: "You can start an LLC yourself. You do not need a lawyer. In most U.S. states the fee is well under $200. A few cost more. Several cost much less.",
            src: "State Secretary of State filing fee schedules, by state.",
            lessonTitle: "EACH STATE'S FEE IS DIFFERENT. LOOK UP YOURS.",
            lesson: "\"It costs too much to start a company\" is a claim about a number. Each state has its own number. It is posted on the state's website. Look up your own state's fee." },
          { door: "THE BOILER ROOM", title: "WHAT YOU ALREADY KNOW MIGHT BE CREDIT", deskLabel: "CREDIT FOR PRIOR LEARNING", deskDate: "CAEL",
            flavor: "One corner was a little burned. It rested on a pipe that was too warm.",
            stat: "Many community colleges have a \"credit for prior learning\" review. It can turn a work badge, army training, or job skills into college credit. You pay no extra tuition.",
            src: "Council for Adult and Experiential Learning (CAEL), prior learning assessment.",
            lessonTitle: "WHAT YOU DID BEFORE MIGHT COUNT.",
            lesson: "Do not pay for a class on a skill you already have. First ask the school office about a prior-learning review. The answer is yes or no. It takes five minutes." },
          { door: "THE ATTIC", title: "SWITZERLAND PAID CASH TO STOP A VILLAGE DYING", deskLabel: "CASH AND FREE LAND, EUROPE", deskDate: "ALBINEN, SWITZERLAND",
            flavor: "It lay under a drop cloth. It was old, but no one threw it out. Someone up here was keeping score.",
            stat: "The Swiss village of Albinen voted to pay newcomers cash to move in and build a home. Other small towns in Greece, Spain and Sardinia did the same. Some gave away property. They wanted to keep their school and shops open.",
            src: "Municipality of Albinen, Switzerland, resident vote widely reported 2017 onward.",
            lessonTitle: "A TOWN'S VOTE IS A RECORD, NOT A RUMOR.",
            lesson: "A town vote is a public record. A viral post is not. Before you say \"this country pays you to move there,\" find the town, the vote, and the year." }
        ] }
    ];
    const LEVELS_PUBLIC = [
      { name: "THE OFFICE", doorLabel: "THE BREAK ROOM", furniture: "desk", crazy: 0,
        pages: [
          // C032: deskDate is the field built to carry an edition, and all three of these held a publisher name
          // instead, so the desk sign dated nothing and the newspaper printed "up to 800 million" as a flat
          // estimate. It is not flat: it is the top of a modelled RANGE, from a report published before
          // generative AI existed. The edition and the scenario now travel with the number, in the src line the
          // visitor reads, which is the record -- not the header comment, which had drifted (see corgi.html).
          { door: "THE MAIL ROOM", title: "UP TO 800 MILLION JOBS, WORLDWIDE", deskLabel: "800M JOBS WORLDWIDE", deskDate: "MCKINSEY, 2017",
            flavor: "It was folded into an empty mail slot. The name label had peeled off long ago.",
            stat: "In 2017, McKinsey guessed at a range. By 2030, 400 to 800 million people worldwide could lose work to machines. The 800 million is the top of that range. It is the fastest case, not the likely one. It came out years before generative AI.",
            src: "McKinsey Global Institute, “Jobs Lost, Jobs Gained: Workforce Transitions in a Time of Automation,” November 2017. 800M is that report's rapid-adoption upper scenario; its midpoint scenario is 400M.",
            lessonTitle: "A WORLD NUMBER IS NOT YOUR NUMBER.",
            lesson: "800 million is every job, everywhere, added up. It shows how big the problem is. It does not tell you about the one job in this building. Remember how big the claim is." },
          { door: "THE CUBE FARM", title: "710,000 FEWER ADMINISTRATIVE ASSISTANTS", deskLabel: "710K FEWER ASSISTANTS", deskDate: "MCKINSEY, 2023",
            flavor: "It was left on an empty chair. The nameplate was still on the wall.",
            stat: "McKinsey studied generative AI and work in America in 2023. It said about 710,000 fewer assistant jobs could be needed by 2030. AI takes over the same boring office tasks.",
            src: "McKinsey & Company, “Generative AI and the future of work in America,” July 2023. A projection to 2030, not a count of jobs already gone.",
            lessonTitle: "A JOB NAME IS EASIER TO CHECK THAN A TREND.",
            lesson: "“Assistants, down 710,000” can be checked against real hiring data for one job. “AI is coming for office jobs” cannot be checked at all. Trust the number with a job name on it." },
          { door: "THE COPIER ALCOVE", title: "THE MOST REPETITIVE WORK GOES FIRST", deskLabel: "REPETITIVE WORK FIRST", deskDate: "MCKINSEY, 2023",
            flavor: "It was warm from the copier tray. It had just come off the machine. Nobody had claimed it.",
            stat: "McKinsey found in 2023 that office support jobs have many repeat tasks. Much of it is moving data around. Machines do that kind of work best.",
            src: "McKinsey & Company, “Generative AI and the future of work in America,” July 2023.",
            lessonTitle: "REPEAT TASKS MATTER, NOT JOB NAMES.",
            lesson: "What matters is the kind of task, not the name of the job. A repeat task in a safe-sounding job is still a repeat task. Look at what your day is really made of." }
        ] }
    ];
    // Endless uses `corgi-endless-v1`, never the story's clamped found[]/level schema. The one synthetic level
    // below only carries per-section article text; geometry comes from corgi-endless.mjs.
    const ARTICLES = [...LEVELS_LIVE.flatMap(l => l.pages), ...LEVELS_PUBLIC[0].pages];
    // Endless lighting (plan A1 initial values). Darken the LIGHTS, never the image: no black overlay, so the flashlight and UI stay full strength. One knob set to tune on the phone.
    const EN_LIGHT = { hemi: 0.0, mainI: 0.10, mainR: 3.5, areaI: 0.20, areaR: 4.0 };
    const ENDLESS_LEVEL = { name: "ENDLESS", doorLabel: "THE NEXT SECTION", furniture: "desk", handAuthored: true, crazy: 1, pages: ARTICLES.slice(0, 3) };
    const newSeed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch { return (Date.now() ^ (Math.random() * 4294967296)) >>> 0; } };
    let store = null, run = null, ES = null, overlayOpen = false, protectUntil = 0, scare = null, scareShowing = false, scareGate = false;
    if (ENDLESS) {
      store = EL.loadStore(localStorage); run = store.run;
      if (!run) { run = EL.newRun(newSeed()); store.best.section = Math.max(store.best.section, 1); }
      store.run = run; EL.saveStore(localStorage, store);
      // corner scares (corgi-scare.mjs): the saved scheduler restores armed/remaining/rng; it can only fire on a NEW threshold crossing after the first step
      scare = SC.createCorgiScare({ seed: (run.seed ^ 0x5CA4E) >>> 0, state: run.scare, onStart: e => scareHook.start(e), onEnd: e => scareHook.end(e) });
    }
    const scareHook = { start() {}, end() {} };
    const persistRun = () => { if (!store) return; if (scare && run) run.scare = scare.serialize(); store.run = run;
      const disk = EL.loadStore(localStorage); if (disk.best.section) store.settings = disk.settings;   // the app's menu writes settings to the same record: never write a stale copy back
      EL.saveStore(localStorage, store); };
    const LEVELS = ENDLESS ? [ENDLESS_LEVEL] : MODE === "public" ? [LEVELS_PUBLIC[0], {...LEVELS_LIVE[0], doorLabel:"THE BACK OF THE SCHOOL", crazy:1, pages:LEVELS_PUBLIC[0].pages.map((p,i)=>({...p,door:LEVELS_LIVE[0].pages[i].door}))}] : LEVELS_LIVE;
    if (MODE === 'public' && (state.lives === 0 || state.dreamPhase === 'done')) {
      state.level = 0; state.found[0] = [true, true, true];
    }
    cc.dataset.school=String(!!LEVELS[state.level].handAuthored);

    function paintHearts() {
      const hearts = byId('ccLives');
      hearts.hidden = MODE !== 'public';
      hearts.setAttribute('aria-label', state.lives + ' of ' + PAPER_HEARTS + ' paper hearts remaining');
      hearts.querySelectorAll('.cc-paper-heart').forEach((heart, i) => heart.classList.toggle('lost', i >= state.lives));
    }
    paintHearts();
    const announce = t => { const el = byId("ccAnnounce"); if (el) el.textContent = t; };

    // ---------------------------------------------------------------- meter: banked ratchet (unchanged logic
    // from 2026-08-28) plus a live component added on top for the hunt (0901: "the CORTISOL bar fills with
    // proximity too"). Displayed value is min(100, banked + live); the banked ratchet itself never drops, and
    // capture drops only the live component (see doCapture() below).
    const meterPct = byId("ccMeterPct"), meterEl = byId("ccMeter");
    let bankedVal = 4, liveVal = 0, lastMeterPaint = 0, heartVisual = null, heartCortisol = 4;
    function paintMeter() {
      const shown = MODE === 'public' && state.level === 1 && state.dreamPhase === 'hunt'
        ? schoolCortisol(state.found[1].filter(Boolean).length, liveVal / 30)
        : Math.max(0, Math.min(100, Math.round(bankedVal + liveVal)));
      heartCortisol = shown;
      byId('ccLives').style.setProperty('--heartbeat', (60 / heartbeatBpm(shown)) + 's');
      cc.style.setProperty("--meter", shown); meterPct.textContent = shown + "%"; meterEl.setAttribute("aria-valuenow", shown);
    }
    function bankMeter(v) { bankedVal = Math.max(bankedVal, Math.round(v)); paintMeter(); }

    // ---------------------------------------------------------------- ransom-note headline letters (unchanged, 2026-08-28)
    let rseed = 91; const rnd = () => (rseed = (rseed * 9301 + 49297) % 233280) / 233280;
    const fonts = ["Anton", "Archivo Black", "Bowlby One SC", "Special Elite", "Barlow Condensed"];
    function dressRansom(rootEl) {
      rootEl.querySelectorAll("[data-ransom]").forEach(el => {
        if (el.dataset.dressed) return; el.dataset.dressed = "1";
        const wrap = document.createElement("span"); wrap.className = "ransom";
        el.dataset.ransom.split(" ").forEach((word, wi) => {
          if (wi) { const sp = document.createElement("span"); sp.className = "g sp"; sp.innerHTML = "&nbsp;"; wrap.appendChild(sp); }
          const w = document.createElement("span"); w.className = "word";
          [...word].forEach(ch => {
            const g = document.createElement("span");
            g.className = "g k" + Math.floor(rnd() * 6);
            g.style.setProperty("--f", `"${fonts[Math.floor(rnd() * fonts.length)]}"`);
            g.style.setProperty("--r", (rnd() * 10 - 5).toFixed(1) + "deg");
            g.textContent = ch; w.appendChild(g);
          });
          wrap.appendChild(w);
        });
        el.appendChild(wrap);
      });
    }

    // ---------------------------------------------------------------- the book (leaf/flip mechanics unchanged, 2026-08-28)
    const book = byId("ccBook");
    const leaves = [...book.querySelectorAll(".leaf")];
    const N = leaves.length;
    const prevBtn = byId("ccPrev"), nextBtn = byId("ccNext");
    const cornerNext = byId("ccCornerNext"), cornerPrev = byId("ccCornerPrev");
    const titles = ["THE FRONT PAGE", "PAGE ONE", "PAGE TWO", "PAGE THREE", "THE ANCHOR'S OWN RECORD"];
    const bstate = { page: 0 };
    const leftPane = byId("ccLeft");
    function paintLeft() {
      leftPane.innerHTML = bstate.page > 0 ? "" : '<div class="verso"></div>';
      if (bstate.page > 0) leftPane.appendChild(leaves[bstate.page - 1].querySelector(".face.front").cloneNode(true));
    }
    function renderBook() {
      leaves.forEach((leaf, i) => {
        const turned = i < bstate.page;
        leaf.style.transform = `rotateY(${turned ? -180 : 0}deg)`;
        leaf.style.zIndex = turned ? (100 + i) : (100 + (N - i));
        leaf.style.pointerEvents = (i === bstate.page || (turned && i === bstate.page - 1)) ? "auto" : "none";
      });
      paintLeft();
      prevBtn.disabled = bstate.page <= 0;
      nextBtn.disabled = bstate.page >= N - 1;
      cornerNext.hidden = bstate.page >= N - 1;
      cornerPrev.hidden = bstate.page <= 0;
      announce(`Page ${bstate.page + 1} of ${N}: ${titles[bstate.page]}`);
    }
    function goTo(p) { bstate.page = Math.max(0, Math.min(N - 1, p)); renderBook(); }
    ctx.on(prevBtn, "click", () => goTo(bstate.page - 1));
    ctx.on(nextBtn, "click", () => goTo(bstate.page + 1));
    const rightPane = byId("ccRight");
    function bindCorner(el, dir) {
      let dragging = false, rect = null, idx = null;
      ctx.on(el, "pointerdown", e => {
        if (dir === "next" && bstate.page >= N - 1) return;
        idx = bstate.page; rect = rightPane.getBoundingClientRect();
        leaves[idx].style.transition = "none"; dragging = true;
        try { el.setPointerCapture(e.pointerId); } catch {}
      });
      ctx.on(el, "pointermove", e => {
        if (!dragging) return;
        const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        leaves[idx].style.transform = `rotateY(${(-(1 - frac) * 180).toFixed(2)}deg)`;
      });
      const finish = () => {
        if (!dragging) return; dragging = false;
        const leaf = leaves[idx];
        const m = /rotateY\(([-\d.]+)deg\)/.exec(leaf.style.transform);
        const deg = m ? parseFloat(m[1]) : 0;
        leaf.style.transition = "";
        goTo(deg <= -90 ? bstate.page + 1 : bstate.page);
      };
      ctx.on(el, "pointerup", finish);
      ctx.on(el, "pointercancel", finish);
    }
    bindCorner(cornerNext, "next");
    ctx.on(cornerNext, "click", () => { if (!cornerNext.hidden) goTo(bstate.page + 1); });
    ctx.on(cornerPrev, "click", () => { if (!cornerPrev.hidden) goTo(bstate.page - 1); });
    ctx.on(book, "keydown", e => {
      if (cc.dataset.view !== "book") return;
      if (e.key === "ArrowRight") goTo(bstate.page + 1);
      else if (e.key === "ArrowLeft") goTo(bstate.page - 1);
    });

    // ---- leaf content: front page, three locked/found slots, the record. Level-aware (3.2): reads whichever
    // LEVELS[state.level] is current, so the same five leaves carry a different level's content each time.
    function paintFront() {
      const lvl = state.level, L = LEVELS[lvl];
      const n = state.found[lvl].filter(Boolean).length;
      const front = byId("ccLeaf0").querySelector(".face.front");
      front.innerHTML = `
        <header class="masthead">
          <p class="kicker">Mom's Brainwashing Stream presents</p>
          <h1 class="rtitle" data-ransom="THE NAUSEOUS TIMES"></h1>
          <div class="dateline"><span>${L.name} EDITION</span><span>VOL. X9 &middot; NO. ${lvl + 1}</span><span>PRICE: YOUR CALM</span></div>
        </header>
        <figure class="lead">
          <img src="assets/cortisol-corgi-badge.png" alt="Cortisol Corgi, the anchor, three anxious corgis in collars" width="1761" height="1516">
          <figcaption>THE ANCHOR, WEARING A CAMERA, IN ${L.name} AFTER HOURS. HE HAS NOT SLEPT. NEITHER HAS THE NEWS.</figcaption>
        </figure>
        <div class="cols" aria-label="This morning's newspaper">
          <p><span class="lede">${lvl === 0 ? (MODE === "public" ? "THE OFFICE WAS BRIGHT WHEN HE WENT IN." : "THE SCHOOL WAS EMPTY WHEN HE WENT IN.") : `HE IS IN ${L.name} NOW.`}</span> Three pages are lost in here. He will find all three. Someone has to, and it is him.</p>
          <p class="head">PAGES FOUND: ${n} / 3</p>
          <p>${n === 0 ? "None yet. Walk the halls." : n < 3 ? "Keep going. It gets worse." : "All three. Turn the page to see them."}</p>
          <p>Each page he finds goes into this paper. Press READ THE PAPER to see what he has.</p>
        </div>
        <p class="pageno">DRAG THE CORNER, OR PRESS PAGE &middot; PG 1 / ${N}</p>`;
      dressRansom(front);
    }
    function paintPage(i) {
      const lvl = state.level;
      const front = byId("ccLeaf" + (i + 1)).querySelector(".face.front");
      const p = LEVELS[lvl].pages[i];
      if (state.found[lvl][i]) {
        front.innerHTML = `
          <section class="block ${["manila","pink","constr"][i]} r${i + 1}" aria-labelledby="ccPg${i}H"><span class="tape tl" aria-hidden="true"></span>
            <p class="kicker">Found in ${p.door}</p>
            <h2 id="ccPg${i}H" data-ransom="${p.title}"></h2>
            <p class="body">${p.stat}</p>
            <p class="src">${p.src}</p>
            <p class="lesson"><b>${p.lessonTitle}</b>${p.lesson}</p>
          </section>
          <p class="pageno">PG ${i + 2} / ${N}</p>`;
      } else {
        front.innerHTML = `
          <section class="block r${i + 1}">
            <p class="kicker">Still out there</p>
            <h2>PAGE ${i + 1}</h2>
            <p class="body">Not found yet. It is in ${p.door}. Go look.</p>
          </section>
          <p class="pageno">PG ${i + 2} / ${N}</p>`;
      }
      if(LEVELS[lvl].handAuthored&&state.found[lvl][i])front.innerHTML='<img class="school-crayon-page" src="assets/school-drawing-'+(i+1)+'.png" alt="'+['HE IS IN THE HALL','DONT LET HIM SEE YOU','HE KNOWS MY NAME'][i]+'" style="width:100%;height:100%;object-fit:contain;background:#e8dfb7">';
      dressRansom(front);
    }
    function paintLeaf4() {
      const front = byId("ccLeaf4").querySelector(".face.front");
      const lvl = state.level;
      if (MODE === 'public' ? state.dreamPhase !== 'done' : lvl < LEVELS.length - 1) {
        const complete = state.found[lvl].every(Boolean);
        front.innerHTML = `
          <section class="block r1 pressure" aria-labelledby="ccNextH"><span class="tape tl" aria-hidden="true"></span>
            <p class="kicker">${complete ? "Door open" : "Still out there"}</p>
            <h2 id="ccNextH" data-ransom="${complete ? LEVELS[lvl].doorLabel : "KEEP LOOKING"}"></h2>
            <p class="body">${complete ? `He found all three. The door to ${LEVELS[lvl].doorLabel} is open at the end of the hall. Walk to it.` : "Three pages are hiding in this building. He has not found them all."}</p>
            <p class="cap" style="color:var(--gold)">WOOF WOOF. WOOF.</p>
            <p class="cap">(answer the quiz on Wednesday. every answer is a signal out. he cannot say more. he cannot say why.)</p>
          </section>
          <p class="pageno">PG ${N} / ${N}</p>`;
        dressRansom(front);
        return;
      }
      front.innerHTML = `
        <section class="block constr r3" aria-labelledby="scanH"><span class="tape tl" aria-hidden="true"></span>
          <p class="kicker">The anchor's own record</p>
          <h2 id="scanH" data-ransom="Submit your stress"></h2>
          <p class="body">He walked ${MODE === "public" ? "the whole office" : "the whole school"} for these three pages. Hold still for the scan. Then tell him which AI is coming for your job.</p>
          <div class="scan" id="scan"><div class="line"></div><div class="out" id="scanOut">HOLD STILL. LOOK AT THE DOG.</div></div>
          <button class="big" type="button" id="scanBtn">SCAN MY STRESS</button>
          <p class="fine">The scan is for show. It cannot see you.</p>
          <p class="fine">What you type stays in your browser.</p>
          <form id="ventForm">
            <label for="ventName">A name, or not</label>
            <input id="ventName" name="name" placeholder="Anonymous is fine.">
            <label for="ventAI">Which AI is coming for your job?</label>
            <input id="ventAI" name="aiJob" required placeholder="The chatbot. The scheduler. All of them.">
            <button class="big" type="submit" id="ventBtn">TELL THE DOG</button>
          </form>
          <div class="feeder" id="feeder" aria-hidden="true">
            <svg class="pile" id="kibbleSvg" viewBox="0 0 560 180" preserveAspectRatio="xMidYMax meet" role="button" tabindex="-1" aria-label="Dog food pushed out. Click it."></svg>
            <div class="pawclip"><svg class="paw" viewBox="0 0 210 210" aria-hidden="true">
              <g filter="url(#fur)">
                <path d="M210 58 Q150 54 120 74 Q94 92 92 118 Q95 152 132 162 Q176 170 210 160 Z" fill="#f6f7f9"/>
                <ellipse cx="86" cy="112" rx="62" ry="70" fill="#f8f9fb"/>
                <ellipse cx="52" cy="52" rx="17" ry="24" transform="rotate(-32 52 52)" fill="#f6f7f9"/>
                <ellipse cx="40" cy="92" rx="18" ry="25" transform="rotate(-12 40 92)" fill="#f8f9fb"/>
                <ellipse cx="42" cy="134" rx="18" ry="25" transform="rotate(10 42 134)" fill="#f6f7f9"/>
                <ellipse cx="58" cy="170" rx="17" ry="24" transform="rotate(28 58 170)" fill="#f8f9fb"/>
              </g>
              <g opacity=".92">
                <path d="M60 96 Q86 78 112 96 Q118 128 86 140 Q54 128 60 96 Z" fill="#df9fb2"/>
                <ellipse cx="44" cy="54" rx="9" ry="12" transform="rotate(-30 44 54)" fill="#e7b7c6"/>
                <ellipse cx="31" cy="92" rx="9" ry="13" fill="#e7b7c6"/>
                <ellipse cx="33" cy="134" rx="9" ry="13" fill="#e7b7c6"/>
                <ellipse cx="49" cy="170" rx="9" ry="12" transform="rotate(28 49 170)" fill="#e7b7c6"/>
              </g>
              <g fill="#efe9dc" stroke="#b8ac90" stroke-width="1">
                <path d="M30 44 Q15 39 11 48 Q20 53 31 52 Z"/><path d="M18 88 Q3 86 1 95 Q12 98 23 94 Z"/>
                <path d="M20 132 Q5 134 5 144 Q16 144 25 139 Z"/><path d="M38 166 Q25 177 29 185 Q41 181 45 172 Z"/>
              </g>
            </svg></div>
          </div>
        </section>
        <p class="cap" style="color:var(--gold)">WOOF WOOF. WOOF.</p>
        <p class="cap">(answer the quiz on Wednesday. every answer is a signal out. he cannot say more. he cannot say why.)</p>
        <p class="pageno">PG ${N} / ${N} &middot; THE BACK PAGE</p>`;
      dressRansom(front);
      bindRecord();
    }
    function repaintAll() { paintFront(); LEVELS[state.level].pages.forEach((_, i) => paintPage(i)); }

    // ---- the record leaf's own behaviour: scan (decorative, unchanged) + vent form + kibble/paw (unchanged
    // except the drop no longer calls MBS.unlock -- that fired already, on the third page)
    let recordBound = false;
    function bindRecord() {
      if (recordBound) return; recordBound = true;
      const svg = byId("kibbleSvg"), cell = 13, y0 = 12; const pieces = [];
      const shades = ["#5a3a1c", "#6b4423", "#4a2f16", "#7a5230", "#3e2812"];
      const font = { H: ["10001","10001","10001","11111","10001","10001","10001"], E: ["11111","10000","10000","11110","10000","10000","11111"],
                     L: ["10000","10000","10000","10000","10000","10000","11111"], P: ["11110","10001","10001","11110","10000","10000","10000"] };
      const chunk = s => { const rot = (rnd() * 360).toFixed(0), r = (5 + rnd() * 1.8).toFixed(1);
        return `<g transform="rotate(${rot})"><path d="M${-r} 0 Q${-r} ${-r*0.9} 0 ${-r*0.95} Q${r*0.9} ${-r} ${r*0.95} 0 Q${r} ${r*0.85} 0 ${r*0.9} Q${-r*0.9} ${r} ${-r} 0 Z" fill="${s}" stroke="#231405" stroke-width="1"/><ellipse cx="${-r*0.3}" cy="${-r*0.35}" rx="${(r*0.42).toFixed(1)}" ry="${(r*0.28).toFixed(1)}" fill="rgba(255,235,200,.16)"/></g>`; };
      const step = cell * 6 + 8; let ox = (560 - ("HELP".length * step - 8)) / 2;
      for (const ch of "HELP") { font[ch].forEach((row, r) => [...row].forEach((bit, c) => { if (bit !== "1") return;
        pieces.push({ hx: ox + c * cell + (rnd() - .5) * 6, hy: y0 + r * cell + (rnd() - .5) * 6, inner: chunk(shades[Math.floor(rnd() * shades.length)]) }); })); ox += step; }
      for (let i = 0; i < 12; i++) pieces.push({ hx: 70 + rnd() * 420, hy: 2 + rnd() * 150, inner: chunk(shades[Math.floor(rnd() * shades.length)]) });
      svg.innerHTML = pieces.map(p => `<g class="k">${p.inner}</g>`).join("");
      [...svg.children].forEach((g, i) => { const p = pieces[i]; p.g = g;
        p.home = `translate(${p.hx.toFixed(1)}px, ${p.hy.toFixed(1)}px)`;
        p.px = 280 + (rnd() - .5) * 150; p.py = 116 + (rnd() - .5) * 34; p.pile = `translate(${p.px.toFixed(1)}px, ${p.py.toFixed(1)}px)`;
        g.style.opacity = "0"; g.style.transform = `translate(${p.px.toFixed(1)}px, ${(p.py + 70).toFixed(1)}px)`; });
      const feeder = byId("feeder");
      let dispensed = false, arranged = false, dropped = false;
      function dispense() { if (dispensed) return; dispensed = true; feeder.classList.add("on");
        ctx.frame(() => pieces.forEach((p, i) => ctx.timeout(() => { p.g.style.opacity = "1"; p.g.style.transform = p.pile; }, 60 + i * 7 + rnd() * 40))); }
      function arrange() { if (arranged) return; if (!dispensed) dispense(); arranged = true;
        ctx.timeout(() => { feeder.classList.add("covering");
          ctx.timeout(() => pieces.forEach(p => { p.g.style.transform = p.home; }), 380);
          ctx.timeout(() => { feeder.classList.remove("covering"); feeder.classList.add("ready"); svg.setAttribute("tabindex", "0"); }, 1180);
        }, 300); }
      function drop() { if (dropped || !arranged) return; dropped = true; feeder.classList.add("dropping");
        if (ctx.mbs && ctx.mbs.wave) ctx.mbs.wave();
        pieces.forEach((p, i) => ctx.timeout(() => { const dx = (rnd() * 60 - 30), dy = (760 + rnd() * 520), rot = (rnd() * 720 - 360).toFixed(0);
          p.g.style.transform = `translate(${(p.hx + dx).toFixed(0)}px, ${(p.hy + dy).toFixed(0)}px) rotate(${rot}deg)`; p.g.style.opacity = "0"; }, i * 7 + rnd() * 40)); }
      ctx.on(svg, "click", drop);
      ctx.on(svg, "keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); drop(); } });

      const scan = byId("scan"), out = byId("scanOut"), btn = byId("scanBtn");
      const readings = ["ELEVATED. AS EXPECTED.", "HIGH. THE DOG GETS IT.", "VERY HIGH. SIT DOWN.", "OFF THE CHART. WELCOME HOME.", "LOW. FISHY. SCAN AGAIN."];
      let scanCount = 0;
      ctx.on(btn, "click", () => { if (scan.classList.contains("running")) return;
        scan.classList.remove("done"); scan.classList.add("running"); out.textContent = "SCANNING. BREATHE LIKE A WEIRDO."; scanCount++;
        const held = Math.min(99, 44 + scanCount * 13);
        ctx.timeout(() => { scan.classList.remove("running"); scan.classList.add("done");
          out.textContent = `STRESS: ${held}%. ${readings[(scanCount - 1) % readings.length]}`; bankMeter(held); dispense(); }, 2300); });

      // the ONE MBS.form call site on this page (Ian, 2026-08-30: which AI is coming for your job, name kept)
      ctx.on(byId("ventForm"), "submit", e => {
        e.preventDefault();
        const b = byId("ventBtn"); b.textContent = "THE DOG HEARD YOU"; b.disabled = true;
        const data = { name: byId("ventName").value || "anonymous", aiJob: byId("ventAI").value };
        ctx.mbs && ctx.mbs.form && ctx.mbs.form("corgi", data);
        // Optional follow-up after the school ending. Completion is idempotent.
        ctx.mbs && ctx.mbs.complete && ctx.mbs.complete("corgi", { terminal: "vent" });
        arrange();
      });
    }
    if (!ENDLESS) { repaintAll(); paintLeaf4(); }   // endless has no book: its papers and perks use their own newspaper panels

    // ---------------------------------------------------------------- view switching
    const huntStage = byId("ccHuntStage"), bookStage = byId("ccBookStage");
    const deskStage = byId("ccDeskStage");
    const readBtn = byId("ccReadBtn"), backHunt = byId("ccBackHunt");
    if (ENDLESS) readBtn.hidden = true;
    // C035: ONE active-hunt state, asked by everything that is allowed to run while the hall is up. It was
    // four separate reads of this same attribute -- the ambient haunt scheduler, the keydown, the timecode --
    // and the frame loop, the one that matters most, was not one of them. Its only guard was unmount, so with
    // the newspaper up the world kept walking, kept draining stamina, kept burning the flashlight and kept
    // letting the suited figure close the distance. Only the KEYBOARD was muted, and only for keys pressed
    // after the book went up: a key already held stayed held.
    let appPaused = false, audioHeld = false;   // ENDLESS only: the app's cc:pause / a hidden tab hold the whole hall (loop, chase, timers, sound)
    const hunting = () => cc.dataset.view === "hunt" && !overlayOpen && !appPaused;
    function showHunt() { cc.dataset.view = "hunt"; huntStage.hidden = false; bookStage.hidden = true; deskStage.hidden = true; announce("Back in the hallway."); }
    function showBook() { cc.dataset.view = "book"; huntStage.hidden = true; bookStage.hidden = false; deskStage.hidden = true; renderBook(); }
    function showDesk() { cc.dataset.view = "desk"; huntStage.hidden = true; bookStage.hidden = true; deskStage.hidden = false; announce("At the big boss's desk. It wants a code."); }
    cc.dataset.view = "hunt";
    // Round 2, section 2: BACK TO THE HALL normally just swaps stages -- but if a page was found at a desk and
    // the dog is still standing over it, this button has to stand him down first (camera, pitch, paws, the
    // haunt) before the hall shows. runHunt3D fills this hook in; the fallback path leaves it null.
    let deskStandDownHook = null;
    ctx.on(readBtn, "click", () => { if (!cc.dataset.transition && !cc.dataset.caught) showBook(); });
    ctx.on(backHunt, "click", () => { if (!(deskStandDownHook && deskStandDownHook())) showHunt(); });
    const deskBackBtn = byId("ccDeskBack");
    if (deskBackBtn) ctx.on(deskBackBtn, "click", showHunt);

    // ---- 0905: public mode's head-office desk. enterHeadOffice() is the door-transition's public-mode branch
    // (see the frame loop below); the code itself is never checked here -- see the desk form below.
    function enterHeadOffice() { showDesk(); }

    // ---- 0905: the desk's own code check, server-authority only (Codex C6). MBS.mode is a tone switch and is
    // never treated as entitlement here -- this form does not compare the typed code to anything in the page;
    // it posts to the deployed Supabase `redeem` function ({mission_id, code} -> a bearer + the mission's game
    // slug) and only a genuine 2xx response with a matching game slug counts as a win. mission_id and the API
    // base are read straight off document.documentElement -- deliberately NOT scoped to the channel, because
    // that is the SHELL's element and the same place mbs-shim.js reads its own API base. While either is empty
    // the desk renders inert and claims nothing, and it never falls back to accepting a code locally.
    (function setupDesk() {
      const deskEl = byId("ccDesk"), deskMsg = byId("ccDeskMsg");
      const deskForm = byId("ccDeskForm"), deskCode = byId("ccDeskCode");
      if (!deskEl) return;
      const MISSION_ID = document.documentElement.dataset.missionId || "";
      const API_BASE = document.documentElement.dataset.api || "";
      const ready = !!(MISSION_ID && API_BASE);
      if (!ready) {
        deskEl.dataset.state = "inert";
        deskMsg.textContent = "THE SCREEN IS DARK. COME BACK DURING THE STREAM.";
      }
      ctx.on(deskForm, "submit", e => {
        e.preventDefault();
        if (!ready) return;   // inert: never accepts a code with nothing to check it against
        const code = deskCode.value.trim();
        if (!code) return;
        deskEl.dataset.state = "checking"; deskMsg.textContent = "CHECKING...";
        fetch(API_BASE + "/redeem", {
          method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mission_id: MISSION_ID, code })
        }).then(r => r.ok ? r.json() : Promise.reject(new Error("http " + r.status)))
          .then(data => {
            if (data && data.game && data.game !== "corgi") throw new Error("mismatched game");
            deskEl.dataset.state = ""; deskMsg.textContent = "YOU ARE IN. SENDING YOU BACK.";
            ctx.timeout(() => { const u = new URL(location.href); u.searchParams.set("mode", "live"); location.href = u.toString(); }, 900);
          })
          .catch(() => { deskEl.dataset.state = ""; deskMsg.textContent = "THAT CODE FAILED. TRY AGAIN."; });
      });
    })();

    // Shared by both renderers: the final three-page collection finishes this mode.
    function markLevelComplete(lvl) {
      if (MODE === "public" && state.dreamPhase !== "done") { save(); return; }
      if (lvl >= LEVELS.length - 1) {
        // Recovering the final school pages is the shipped game ending. The old vent form
        // is optional; it must not hold the sponsor ad behind another, unrelated action.
        ctx.mbs?.complete?.("corgi", { terminal: MODE === "public" ? "school-dream" : "school-pages" });
        ctx.mbs?.wave?.(); ctx.mbs?.unlock?.("corgi");
      }
      save();
    }
    function advanceLevel() { if (state.level < LEVELS.length - 1) { state.level += 1; save(); return true; } return false; }
    function collect(i) {
      const lvl = state.level;
      if (state.found[lvl][i]) return;
      state.found[lvl][i] = true; save();
      paintFront(); paintPage(i);
      const n = state.found[lvl].filter(Boolean).length;
      byId("ccTally").textContent = `${MODE === 'public' && lvl === 1 ? 'PICTURES' : 'PAGES'} ${n}/3`;
      bankMeter(4 + n * 30);
      announce(`Page found: ${LEVELS[lvl].pages[i].title}. Read it any time.`);
      if (n === 3) {
        ctx.timeout(() => {
          markLevelComplete(lvl);
          if(state.level !== lvl)return;
          paintLeaf4();
          announce(lvl >= LEVELS.length - 1
            ? (MODE === "public" ? "All three scary pictures found. The school back door is open. Find the final pages beyond it." : "All nine pages found. The anchor's own record is open.")
            : `All three pages found. The door to ${LEVELS[lvl].doorLabel} is open.`);
        }, 900);
      }
      return true;
    }
    byId("ccTally").textContent = `${MODE === 'public' && state.level === 1 ? 'PICTURES' : 'PAGES'} ${state.found[state.level].filter(Boolean).length}/3`;
    bankMeter(4 + state.found[state.level].filter(Boolean).length * 30);   // a restored session shows the stress already earned, not a reset 4%

    // ---- the viewport fills the glass (Ian, review 2026-08-31: "a third of the glass is dead black... make
    // the game fill the glass"). See the CSS comment on .cc-viewport for why this has to be measured, not
    // calc()'d. Runs for both the WebGL and the fallback path, since both render inside #ccViewport.
    const viewport = byId("ccViewport");
    // The deliberate exception to scoping: .screen is the TELEVISION and its parent is the glass this
    // channel is sitting in, which is exactly what fitViewport() measures. On a play route neither exists,
    // glassEl is undefined and the viewport keeps its CSS height - the behaviour this channel has always
    // had there.
    const screenEl = cc.closest(".screen") || document.getElementById("screen");
    const glassEl = (screenEl || {}).parentElement;
    function fitViewport() {
      if (!glassEl) return;
      const gh = glassEl.getBoundingClientRect().height;   // .glass sits OUTSIDE the zoomed .channel -- a plain, unzoomed px value
      const meterH = byId("ccMeter").getBoundingClientRect().height;   // meter is INSIDE .channel, so this rect is already post-zoom (visual) px
      const reserve = meterH + 18;   // this stage's 8px+10px padding, now plain px (2.16 retired .channel's zoom, so no 1.15 factor) -- only the outer chrome (gh) varies by breakpoint
      const visualTarget = Math.max(220, gh - reserve - 6);
      // .channel is no longer zoomed (2.16/C002), so a layout px IS a rendered px here and the height is
      // assigned as measured. gh comes off .glass, which was always outside the zoom, so it never changed.
      viewport.style.height = visualTarget + "px";
    }
    if (glassEl) { ctx.observe(new ResizeObserver(fitViewport), glassEl); fitViewport(); }

    // ---------------------------------------------------------------- office ambience (0905): fax, typing,
    // phone chatter, synthesised locally with WebAudio -- no audio asset, nothing scraped, nothing licensed.
    // Shared between the WebGL and fallback paths since it's audio, not scene content; gated to public mode
    // only, and started on the first pointer/key gesture, same event class the shim already waits for, since
    // browsers refuse audio before one. ponytail: three fixed sound-shapes (typing bursts, an occasional fax
    // handshake, a muffled phone-murmur bed), not a mixed soundscape engine -- upgrade if a future pass wants
    // more variety.
    // CONVERSION NOTE: the AudioContext local was called `ctx` inline. It is `actx` here, because `ctx` is now
    // the mount context. It is registered through ctx.audio so the runtime closes it on unmount - an
    // AudioContext left open is a channel that is still making noise into a page that has moved on.
    function setupOfficeAmbience() {
      let actx = null, started = false;
      function typingBurst(t) {
        const n = 4 + Math.floor(rnd() * 6);
        for (let i = 0; i < n; i++) {
          const at = t + i * (0.06 + rnd() * 0.05);
          const src = actx.createBufferSource(); const buf = actx.createBuffer(1, 200, actx.sampleRate);
          const d = buf.getChannelData(0); for (let j = 0; j < 200; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / 200);
          src.buffer = buf;
          const f = actx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2200 + rnd() * 1400; f.Q.value = 2.2;
          const g = actx.createGain(); g.gain.value = 0.05 + rnd() * 0.04;
          src.connect(f); f.connect(g); g.connect(actx.destination); src.start(at);
        }
      }
      function faxHandshake(t) {
        const o1 = actx.createOscillator(), o2 = actx.createOscillator(), g = actx.createGain();
        o1.type = "square"; o2.type = "square"; o1.frequency.value = 1100; o2.frequency.value = 1850;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 0.08); g.gain.linearRampToValueAtTime(0, t + 1.6);
        o1.connect(g); o2.connect(g); g.connect(actx.destination);
        o1.start(t); o2.start(t + 0.35); o1.stop(t + 1.6); o2.stop(t + 1.6);
      }
      function phoneMurmurBed() {
        const bufLen = actx.sampleRate * 2, buf = actx.createBuffer(1, bufLen, actx.sampleRate);
        const d = buf.getChannelData(0); for (let i = 0; i < bufLen; i++) d[i] = Math.random() * 2 - 1;
        const src = actx.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = actx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
        const g = actx.createGain(); g.gain.value = 0.012;
        const lfo = actx.createOscillator(); lfo.frequency.value = 0.4; const lfoGain = actx.createGain(); lfoGain.gain.value = 0.008;
        lfo.connect(lfoGain); lfoGain.connect(g.gain);
        src.connect(f); f.connect(g); g.connect(actx.destination); src.start(); lfo.start();
      }
      function scheduleNext() {
        const wait = 2600 + rnd() * 4200;
        ctx.timeout(() => {
          if (cc.dataset.mode !== "public") return;   // defensive; MODE never actually changes mid-session
          if (state.level > 0) { actx.suspend().catch(() => {}); return; }
          if (rnd() < 0.7) typingBurst(actx.currentTime); else faxHandshake(actx.currentTime);
          scheduleNext();
        }, wait);
      }
      function start() {
        if (state.level > 0) return;
        if (started) return; started = true;
        try { actx = ctx.audio(new (window.AudioContext || window.webkitAudioContext)()); } catch { return; }
        if (actx.state === "suspended") actx.resume().catch(() => {});
        phoneMurmurBed(); scheduleNext();
      }
      ["pointerdown", "keydown"].forEach(ev => ctx.on(viewport, ev, start, { once: true, passive: true }));
    }
    if (MODE === "public") setupOfficeAmbience();
    let musicAudio=null,musicBeat=0,alarmAt=-10;
    const quiet=()=>!musicAudio||audioHeld;   // audioHeld: an ENDLESS pause; nothing may queue on a held context
    function musicTone(hz,duration,level,type='sine'){if(quiet())return;const t=musicAudio.currentTime,o=musicAudio.createOscillator(),g=musicAudio.createGain();o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(musicAudio.destination);o.start();o.stop(t+duration);o.onended=()=>{o.disconnect();g.disconnect();};}
    function alarmSound(){if(style.quiet||quiet()||musicAudio.currentTime-alarmAt<3)return;alarmAt=musicAudio.currentTime;const o=musicAudio.createOscillator(),g=musicAudio.createGain(),t=musicAudio.currentTime;o.type='triangle';o.frequency.setValueAtTime(440,t);o.frequency.linearRampToValueAtTime(880,t+.6);o.frequency.linearRampToValueAtTime(440,t+1.2);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.4);o.connect(g).connect(musicAudio.destination);o.start();o.stop(t+1.4);o.onended=()=>{o.disconnect();g.disconnect();};}
    function startMusic(){if(musicAudio)return;if(ENDLESS&&!store.settings.sound)return;try{musicAudio=ctx.audio(new AudioContext());musicAudio.resume();}catch{return;}if(scare){const sg=musicAudio.createGain();sg.gain.value=1;sg.connect(musicAudio.destination);scare.attachAudio({ctx:musicAudio,dest:sg,rand:EL.mulberry32((run.seed^0xA3B1E)>>>0)});scare.setAmbience(store.settings.ambience);if(scareGate)scare.startAmbience();}ctx.interval(()=>{if(!LEVELS[state.level].handAuthored){const notes=[261.63,329.63,392,493.88,440,349.23,293.66,392];musicTone(notes[musicBeat%8],.65,.018);if(musicBeat%4===0)musicTone(notes[musicBeat%8]/2,1.5,.012,'triangle');musicBeat++;}},450);}
    ctx.on(viewport,'pointerdown',startMusic,{once:true});ctx.on(viewport,'keydown',startMusic,{once:true});
    // ---------------------------------------------------------------- 2026-10-03 dark-school sound, all synthesised
    // from musicAudio (the one context startMusic creates on the first gesture; ctx.audio closes it on unmount, so
    // every node below dies with it). Ian: "we need haunting children laughter in the dark version." childLaugh() is a
    // far-off giggle in a big empty hall; sniffSound() is the crawler's nose; doorCreak() is the break-room door.
    let hallVerb = null, noiseBuf = null, hallLP = null;
    // ENDLESS: general hall sound (laughter + its reverb) runs through one lowpass, so a locker can muffle the hall while the pursuer stays clear
    const hallOut = () => { if (!ENDLESS) return musicAudio.destination; if (!hallLP) { hallLP = musicAudio.createBiquadFilter(); hallLP.type = 'lowpass'; hallLP.frequency.value = 18000; hallLP.connect(musicAudio.destination); } return hallLP; };
    function noiseBuffer() {
      if (noiseBuf) return noiseBuf;
      const n = musicAudio.sampleRate; noiseBuf = musicAudio.createBuffer(1, n, n);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return noiseBuf;
    }
    function noiseBurst(t, dur, type, freq, q, peak, dest) {   // a bandpassed/lowpassed puff of noise with a fast attack and a linear fade
      const a = musicAudio, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = noiseBuffer(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + Math.min(0.012, dur / 3)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(dest); s.start(t, rnd() * 0.5, dur + 0.02); s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
      return { f, g };
    }
    // the hall: a 2.2s exponential-decay noise impulse through a lowpass at 2.6kHz so it sounds far away
    function hallReverb() {
      if (hallVerb) return hallVerb;
      const a = musicAudio, len = Math.floor(a.sampleRate * 2.2), ir = a.createBuffer(2, len, a.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-5.5 * i / len); }
      const conv = a.createConvolver(); conv.buffer = ir;
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      const wet = a.createGain(); wet.gain.value = 0.6;
      conv.connect(lp); lp.connect(wet); wet.connect(hallOut());
      return hallVerb = conv;
    }
    function childLaugh(layer, t0) {
      if (style.quiet || quiet()) return;
      const a = musicAudio, t = t0 || a.currentTime + 0.03;
      const bus = a.createGain(); bus.gain.value = layer ? 0.55 : 1;
      const pan = a.createStereoPanner(), p0 = rnd() * 1.6 - 0.8; pan.pan.setValueAtTime(p0, t);
      const dry = a.createGain(); dry.gain.value = 0.5;
      bus.connect(pan); pan.connect(dry); dry.connect(hallOut()); pan.connect(hallReverb());
      const n = 4 + Math.floor(rnd() * 4), shift = layer ? Math.pow(2, -3 / 12) : 1;   // second child a minor third lower
      let f = (320 + rnd() * 140) * shift, at = t, lastOsc = null;
      for (let i = 0; i < n; i++) {
        const dur = 0.09 + rnd() * 0.05;
        const o = a.createOscillator(), env = a.createGain(), b1 = a.createBiquadFilter(), b2 = a.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * (1 - (0.03 + rnd() * 0.05)), at + dur);
        const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 6; lg.gain.value = f * 0.04; lfo.connect(lg); lg.connect(o.frequency);   // 6 Hz vibrato, +-4%
        b1.type = b2.type = 'bandpass'; b1.frequency.value = 800; b1.Q.value = 6; b2.frequency.value = 1400; b2.Q.value = 8;   // vowel "a"
        env.gain.setValueAtTime(0.0001, at); env.gain.linearRampToValueAtTime(0.03, at + 0.01); env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(b1); o.connect(b2); b1.connect(env); b2.connect(env); env.connect(bus);
        o.start(at); lfo.start(at); o.stop(at + dur + 0.02); lfo.stop(at + dur + 0.02); lastOsc = o;
        noiseBurst(at, 0.06, 'bandpass', 2000 + rnd() * 2000, 1, 0.01, bus);   // breath at the front of each "ha"
        f *= 1 - (0.03 + rnd() * 0.05);   // each syllable drifts down 3-8%
        at += dur + 0.06 + rnd() * 0.05;
      }
      if (rnd() < 0.3) pan.pan.linearRampToValueAtTime(Math.max(-0.9, Math.min(0.9, -p0 + (rnd() - 0.5) * 0.4)), at);   // sweeps across the giggle
      if (lastOsc) lastOsc.onended = () => { bus.disconnect(); pan.disconnect(); dry.disconnect(); };
      if (!layer && rnd() < 0.25) childLaugh(true, t + 0.04);
    }
    // the crawler's nose: two or three quick in-breaths and one longer exhale, panned to his side, quieter far away
    function sniffSound(pan, dist) {
      if (quiet()) return;
      const a = musicAudio, prox = Math.max(0.25, Math.min(1, 1 - (dist - 2) / 8 * 0.75));
      const sp = a.createStereoPanner(); sp.pan.value = Math.max(-1, Math.min(1, pan || 0)); sp.connect(a.destination);
      let t = a.currentTime + 0.02; const puffs = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < puffs; i++) {
        const { f } = noiseBurst(t, 0.11, 'bandpass', 900, 1.2, 0.035 * prox, sp);
        f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1600, t + 0.11);
        t += 0.11 + 0.07;
      }
      noiseBurst(t, 0.22, 'lowpass', 600, 0.7, 0.02 * prox, sp);
      ctx.timeout(() => { try { sp.disconnect(); } catch {} }, 1500);
    }
    // ENDLESS creature cues (never muffled, never from rnd(): sound must not move the game's random stream): a tooth gnash, and a padded hand/knee step
    function teethSound(dist) {
      if (style.quiet || quiet()) return;
      const a = musicAudio, prox = Math.max(0.3, Math.min(1, 1.3 - dist / 4)); let t = a.currentTime + 0.02;
      for (let i = 0, n = 3 + (Math.random() < 0.5 ? 1 : 0); i < n; i++) { noiseBurst(t, 0.03, 'bandpass', 3000 + Math.random() * 800, 2.5, 0.06 * prox, a.destination); noiseBurst(t + 0.004, 0.05, 'lowpass', 520, 0.7, 0.035 * prox, a.destination); t += 0.085 + Math.random() * 0.05; }
    }
    function creatureStep(dist) {
      if (quiet() || dist > 7) return;
      const a = musicAudio, prox = Math.max(0, 1 - dist / 7), t = a.currentTime + 0.01;
      noiseBurst(t, 0.06, 'lowpass', 260, 0.8, 0.05 * prox, a.destination); noiseBurst(t + 0.02, 0.09, 'bandpass', 1300, 1.5, 0.008 * prox, a.destination);   // pad thud + a little drag
    }
    // the break-room door: a slow sawtooth groan sweeping 180 -> 95 Hz through a bandpass that rides at 3x the
    // pitch, 11 Hz tremolo, then a soft wooden clack as the leaf reaches the stop
    function doorCreak() {
      if (quiet()) return;
      const a = musicAudio, t = a.currentTime + 0.02, o = a.createOscillator(), bp = a.createBiquadFilter(), g = a.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t); o.frequency.linearRampToValueAtTime(95, t + 0.9);
      bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.setValueAtTime(540, t); bp.frequency.linearRampToValueAtTime(285, t + 0.9);
      g.gain.setValueAtTime(0.04, t); g.gain.setValueAtTime(0.04, t + 0.85); g.gain.linearRampToValueAtTime(0.0001, t + 0.92);
      const trem = a.createOscillator(), tg = a.createGain(); trem.frequency.value = 11; tg.gain.value = 0.015; trem.connect(tg); tg.connect(g.gain);
      o.connect(bp); bp.connect(g); g.connect(a.destination);
      o.start(t); trem.start(t); o.stop(t + 0.95); trem.stop(t + 0.95);
      o.onended = () => { o.disconnect(); bp.disconnect(); g.disconnect(); };
      noiseBurst(t + 0.9, 0.07, 'lowpass', 1000, 0.7, 0.05, a.destination);
    }

    // ---------------------------------------------------------------- WebGL detect
    // The probe, fixed. The original asked a throwaway canvas for a context and walked away from it: a real
    // live context, on a detached canvas, spent out of the same small budget the renderer below needs, once
    // per mount. WEBGL_lose_context gives it back on purpose.
    let glWhy = "";   // the browser's own reason when it refuses WebGL, shown on the map so a phone screenshot names the cause
    const glOK = (() => {
      try {
        if (!window.WebGLRenderingContext) return false;
        const c = document.createElement("canvas");
        c.addEventListener("webglcontextcreationerror", ev => { glWhy = ev.statusMessage || glWhy; });
        const probe = c.getContext("webgl2") || c.getContext("webgl");
        if (!probe) return false;
        const lose = probe.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
        return true;
      } catch { return false; }
    })();
    let systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const captionEl=byId('ccCaption'),comfortKey='corgi-school-comfort-v1';
    function loadComfort(){
      if(ENDLESS)return store.settings;
      try{return EL.cleanSettings(JSON.parse(localStorage.getItem(comfortKey)))}
      catch{return EL.cleanSettings()}
    }
    let comfort=loadComfort(),style,REDUCED=false,cueLeft=0;
    function applyComfort(settings){
      comfort=EL.cleanSettings(settings);
      style=SC.presentation(comfort,systemMotion.matches);
      REDUCED=style.reduced;
      cc.toggleAttribute('data-still',REDUCED);
      cc.toggleAttribute('data-high',comfort.contrast);
      cc.toggleAttribute('data-dim',style.mode!=='normal');
      byId('ccPaws')?.style.setProperty('--pawdur',REDUCED?'0ms':'400ms');
      if(!style.captions){captionEl.textContent='';cueLeft=0;}
      scare?.setPresentation(style);
    }
    applyComfort(comfort);
    if(systemMotion.addEventListener)ctx.on(systemMotion,'change',()=>applyComfort(comfort));
    function cue(text,seconds=1.8){
      if(!style.captions)return;
      cueLeft=seconds;
      if(captionEl.textContent!==text)captionEl.textContent=text;
    }

    if (!glOK) { runFallback(); } else { runHunt3D(); }

    // ================================================================== FALLBACK (no WebGL / no CDN)
    function runFallback() {
      byId("ccCanvas").remove();
      cc.querySelector(".cc-joy").remove();
      byId("ccFlashBtn").remove();
      cc.querySelector(".cc-sprint").remove();
      byId("ccStatic").remove();
      byId("ccPrompt").remove();
      byId("ccBurst").remove();
      const fb = byId("ccFallback"); fb.hidden = false;
      const intro = fb.querySelector(".cc-fb-intro");
      if (intro && !glOK) intro.textContent += " 3D is switched off in this browser" + (glWhy ? " (" + glWhy + ")" : "") + ". Fully close the browser and reopen it to get the hall back.";
      const map = byId("ccFbMap"), read = byId("ccFbRead");
      let reflected = false;
      // 3.2/3.6: level-aware now -- rooms are built from whichever LEVELS[state.level] is current, so the
      // fallback walks all three levels in turn, not just the original school. The library's flavour-only loop
      // stops stay (level 1 only, unchanged); levels 2 and 3 keep this simpler (three pages, one locked next
      // door) -- ponytail: the bespoke flavour-loop dressing is not duplicated for the new levels, upgrade if a
      // future pass wants it there too.
      function roomsFor(lvl) {
        const L = LEVELS[lvl];
        const rooms = L.pages.map((p, i) => ({ id: i, label: p.door, kind: "page" }));
        if (L.handAuthored) {   // 0905: was `lvl === 0`, which also matched public's office (idx 0, generated) --
                                // this flavour dressing (trophy/library/gym/locker) is the hand-authored school's
                                // own, so it must key off that flag, not the index.
          rooms.unshift({ id: "trophy", label: "THE TROPHY CASE", kind: "reflect" });
          rooms.splice(2, 0, { id: "lib-loop", label: "THE LIBRARY -- READING NOOK", kind: "flavor",
            text: "Low shelves in a ring. You walk all the way around. Just dust, and the feeling of being watched." });
          rooms.splice(4, 0, { id: "gym-loop", label: "THE GYMNASIUM -- BLEACHER LOOP", kind: "flavor",
            text: "You walk a full lap around the bleachers. Something creaked on the far side before you got there." });
          rooms.push({ id: "locker-loop", label: "THE LOCKER ROW -- VENT LOOP", kind: "flavor",
            text: "Another row of lockers loops back to the first. One vent is warm." });
        }
        if (L.doorLabel) rooms.push({ id: "next", label: L.doorLabel, kind: "locked" });
        return rooms;
      }
      let ROOMS = roomsFor(state.level);
      function paintMap() {
        map.innerHTML = "";
        ROOMS.forEach(r => {
          const btn = document.createElement("button"); btn.type = "button"; btn.textContent = r.label;
          if (r.kind === "page") { if (state.found[state.level][r.id]) btn.classList.add("found"); }
          if (r.kind === "locked") {
            btn.classList.toggle("locked", !state.found[state.level].every(Boolean));
            btn.setAttribute("aria-disabled", String(!state.found[state.level].every(Boolean)));
          }
          ctx.on(btn, "click", () => visit(r));
          map.appendChild(btn);
        });
      }
      function visit(r) {
        if (r.kind === "locked") {
          if(!state.found[state.level].every(Boolean)){read.textContent=r.label+'. Locked. Find all three pages here first.';return;}
          if (MODE === 'public' && state.dreamPhase === 'done') { read.textContent = 'The dream is over. You are back in the office. Your file is open.'; return; }
          if (MODE === 'public' && state.level === 1) {
            if (!canOpenBackDoor(state)) return;
            read.textContent = 'The back door swings open. Three last pages wait on a desk.';
            map.replaceChildren();
            const pickup = document.createElement('button'); pickup.type = 'button'; pickup.textContent = 'COLLECT THE FINAL PAGES';
            ctx.on(pickup, 'click', showFallbackEnding); map.append(pickup); return;
          }
          if (MODE === 'public' && state.lives === 0) { restartDream(state); save(); paintHearts(); }
          if(advanceLevel()){ROOMS=roomsFor(state.level);paintMap();repaintAll();paintLeaf4();cc.dataset.school=String(!!LEVELS[state.level].handAuthored);byId('ccTally').textContent=(MODE === 'public' ? 'PICTURES ' : 'PAGES ')+state.found[state.level].filter(Boolean).length+'/3';read.textContent='You go in the break room and fall asleep. You wake up in the school. Find the three scary pictures to open the back door.';}return;
        }
        if (r.kind === "flavor") { read.textContent = r.text; return; }
        if (r.kind === "reflect") {
          reflected = true;
          read.textContent = "You see yourself in the glass. Round ears. A wet nose close to the floor. You are the dog. You knew that. Seeing it is different.";
          return;
        }
        const lvl = state.level, i = r.id, p = LEVELS[lvl].pages[i];
        if (state.found[lvl][i]) { read.textContent = `${p.title}. Already in the paper. Press READ THE PAPER to see it again.`; return; }
        read.textContent = `${p.flavor} It was on a desk in ${LEVELS[lvl].name}. ${p.stat} ${p.src} ${p.lessonTitle} ${p.lesson}`;
        collect(i); paintMap();
        if (state.found[lvl].every(Boolean) && LEVELS[lvl].doorLabel) read.textContent+=' You found all three pages. Walk to the back door.';
      }
      function showFallbackEnding() {
        state.dreamPhase = 'ending'; save();
        read.textContent = 'The pages slip from your paws. You wake up in the break room. “Oh thank Mom, it was just a dream.”';
        map.replaceChildren();
        const leave = document.createElement('button'); leave.type = 'button'; leave.textContent = 'LEAVE THE BREAK ROOM';
        ctx.on(leave, 'click', () => {
          state.dreamPhase = 'done'; state.level = 0; save();
          cc.dataset.school = 'false'; ROOMS = roomsFor(0); paintMap(); repaintAll(); paintLeaf4();
          byId('ccTally').textContent = 'PAGES 3/3';
          read.textContent = 'You lift your head. You leave the break room. You are back in the office. Your file is open.';
          markLevelComplete(LEVELS.length - 1);
          const app = document.createElement('a'); app.className = 'cc-app'; app.href = '/apps/corgi/'; app.textContent = APP_OFFER; map.prepend(app);
        });
        map.append(leave); leave.focus();
      }
      paintMap();
      read.textContent = "Tap a room to see what Cortisol Corgi found.";
      if (MODE === 'public' && state.dreamPhase === 'ending') showFallbackEnding();
    }

    // ================================================================== 3D HUNT
    function runHunt3D() {
      // Keep touch devices (including landscape phones) within a modest pixel budget.
      const mobileRender = matchMedia("(pointer: coarse), (max-width: 768px)").matches;
      cc.dataset.renderQuality = mobileRender ? "mobile" : "full";
      const canvas = byId("ccCanvas");   // viewport is already declared in the shared scope above
      const joy = byId("ccJoy"), joyNub = byId("ccJoyNub");
      const flashBtn = byId("ccFlashBtn"), batFill = byId("ccBatFill");
      const tcEl = byId("ccTC"), reflectEl = byId("ccReflect");
      const promptEl = byId("ccPrompt"), burstEl = byId("ccBurst");
      const vhsGrain = viewport.querySelector(".cc-vhs .grain"), vhsScan = viewport.querySelector(".cc-vhs .scan");
      const staticCanvas = byId("ccStatic"), staticCtx = staticCanvas.getContext("2d");
      staticCanvas.width = 48; staticCanvas.height = 27;
      let lastStaticDraw = -Infinity;
      function drawStaticNoise() {
        const img = staticCtx.createImageData(48, 27);
        for (let p = 0; p < 48 * 27; p++) { const v = Math.random() * 255, o = p * 4;
          img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255; }
        staticCtx.putImageData(img, 0, 0);
      }

      import(THREE_URL).then(THREE => {
        // The import resolved for a mount that has already ended: build nothing. Without this the whole
        // school, and a WebGL context to draw it with, would be built into a fragment that has left the
        // document - and nothing would ever release it, because unmount() has already run.
        if (session !== mine) return;

        const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobileRender });
        renderer.setClearColor(0xcfe6f2, 1);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 60);
        scene.add(camera);   // load-bearing for the walk in unmount(): the flashlight and its target are
                             // camera children, so the camera has to be a scene member to be reached.

        // registered BEFORE the scene is populated: if any of the building below throws, the promise's
        // .catch reports it and unmount() still has a renderer and a scene to release. A half-built scene
        // that nothing can dispose is the leak this record exists to prevent.
        gl = { renderer: renderer, scene: scene, extra: [] };
        if (MODE === 'public') {
          try {
            heartVisual = createPaperHearts(THREE, byId('ccHeartCanvas'), {reducedMotion:REDUCED});
            gl.extra.push(heartVisual);
          } catch (error) { console.warn('[cc] Using newspaper-heart fallback', error); }
        }

        /* own(x): register something the scene walk will NOT reach. This channel's shape is particular -
           wallBox() clones its material AND its map for every wall so each can carry its own repeat, and
           buildLevel clones floorMat (and, in public, ceilMat) the same way. The ORIGINALS those clones came
           from are therefore never attached to a mesh at all, and a traverse would miss every one. Same for
           areaMat()'s three materials per level, and for every signTexture(): the door's map is REPLACED
           when the door opens, so the map it was carrying before is unreachable from that moment on. */
        let collectingLevel = false;
        const levelExtras = new Set();
        const own = (x) => {
          if (gl && x) {
            if (collectingLevel) { levelExtras.add(x); if (x.map) levelExtras.add(x.map); }
            else { gl.extra.push(x); if (x.map) gl.extra.push(x.map); }
          }
          return x;
        };

        // ---- cheerful primary-colour school textures, all cheap canvas draws
        function wallTexture() {
          const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
          x.fillStyle = "#f4ecd2"; x.fillRect(0, 0, 256, 128);
          x.fillStyle = "#e2b23a"; x.fillRect(0, 0, 256, 14); x.fillStyle = "#3a7ab8"; x.fillRect(0, 108, 256, 20);
          const cols = ["#d8452f", "#e2b23a", "#3a7ab8", "#4a9a5a"];
          for (let i = 0; i < 8; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(6 + i * 31, 32, 24, 70); x.strokeStyle = "rgba(0,0,0,.25)"; x.strokeRect(6 + i * 31, 32, 24, 70);
            x.fillStyle = "rgba(0,0,0,.18)"; for (let v = 0; v < 4; v++) x.fillRect(9 + i * 31, 40 + v * 15, 18, 2); }
          const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
        }
        function floorTexture() {
          const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
          x.fillStyle = "#e9eef2"; x.fillRect(0, 0, 64, 64); x.fillStyle = "#bcd7ea"; x.fillRect(0, 0, 32, 32); x.fillRect(32, 32, 32, 32);
          const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
        }
        function paperTexture() {
          const c = document.createElement("canvas"); c.width = c.height = 96; const x = c.getContext("2d");
          x.fillStyle = "#e6dcc0"; x.fillRect(0, 0, 96, 96); x.strokeStyle = "rgba(40,30,10,.4)"; x.lineWidth = 1;
          for (let i = 0; i < 26; i++) { x.beginPath(); const y = rnd() * 96; x.moveTo(3, y); x.lineTo(93, y + (rnd() * 2 - 1)); x.stroke(); }
          const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
        }
        // real newsprint, canvas-drawn: columns of tiny type plus a bold headline fragment, not just ruled
        // lines -- this is what actually reads as "papier-mache made out of newspaper" at monster scale (round
        // 2 honest report, 2026-08-31: the ruled-line paperTexture above was legible on nothing up close).
        // paper/ink swapped per part so the head stays pale and the suit stays dark -- same material family,
        // different value, so the silhouette still separates the way a bald head must from a suited body.
        function newsprintTexture(paper, ink, headline, density) {
          // rows drawn at 3-4px and repeat kept low (below, where each texture is applied) on purpose: three.js
          // mipmaps a CanvasTexture by default, and hairline detail averages straight back to a flat colour at
          // any real viewing distance -- exactly the "texture is invisible" failure from the honest round-2
          // report. Chunky rows plus mipmapping off keeps the pattern surviving past point-blank range.
          // Art pass 0901 rebuild: round 3's attempt at this (paper base like #2e2b35 on the suit) was too dark
          // for the ink to ever show against it -- that's the "torso samples flat #1A1920" failure. Paper bases
          // now stay in the cream/manila family for all three parts (varied by density, not by going to near-
          // black) and a big high-contrast headline block plus halftone dots are added so there's something
          // that reads at corridor distance, not just up close.
          const c = document.createElement("canvas"); c.width = c.height = 192; const x = c.getContext("2d");
          x.fillStyle = paper; x.fillRect(0, 0, 192, 192);
          // masthead-style headline block: big and high-contrast, the part that has to read from across the hall
          x.fillStyle = `rgba(${ink},.88)`; x.fillRect(4, 4, 184, 20);
          x.fillStyle = paper; x.font = "900 15px Georgia"; x.textBaseline = "top"; x.textAlign = "left";
          x.fillText(headline, 8, 6);
          x.fillStyle = `rgba(${ink},.7)`; x.fillRect(4, 28, 184, 3);
          // fake body-text columns, density sets how dark/frequent -- the briefcase runs darkest of the three
          const cols = 3, colW = 184 / cols;
          for (let col = 0; col < cols; col++) {
            let y = 38 + rnd() * 6;
            while (y < 178) {
              if (rnd() < 0.1) { y += 7; continue; }   // paragraph break
              x.fillStyle = `rgba(${ink},${(0.32 + rnd() * 0.3 + density * 0.3).toFixed(2)})`;
              x.fillRect(4 + col * colW + 3, y, (colW - 6) * (0.5 + rnd() * 0.5), 3.4);
              y += 6.4;
            }
          }
          // one halftone-dot patch -- the newsprint tell, a "photo" rendered as a dot grid
          const hx = 8 + rnd() * 90, hy = 96 + rnd() * 34;
          for (let py = 0; py < 46; py += 5) for (let px = 0; px < 70; px += 5) {
            const shade = 0.25 + rnd() * 0.5;
            x.fillStyle = `rgba(${ink},${shade.toFixed(2)})`;
            x.beginPath(); x.arc(hx + px, hy + py, 1.1 + shade * 1.6, 0, 7); x.fill();
          }
          // crumple creases: irregular dark/light streak pairs so the flat map reads as paper glued over a
          // form, which is what papier-mache actually is, rather than a printed-on skin
          for (let i = 0; i < 5; i++) {
            const sx = rnd() * 192, sy = rnd() * 192, ex = sx + (rnd() - .5) * 140, ey = sy + (rnd() - .5) * 140;
            x.strokeStyle = `rgba(${ink},${(0.18 + rnd() * 0.18).toFixed(2)})`; x.lineWidth = 2 + rnd() * 2;
            x.beginPath(); x.moveTo(sx, sy); x.lineTo(ex, ey); x.stroke();
            x.strokeStyle = "rgba(255,250,235,.22)"; x.lineWidth = 1;
            x.beginPath(); x.moveTo(sx + 1.5, sy + 1.5); x.lineTo(ex + 1.5, ey + 1.5); x.stroke();
          }
          const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
        }
        function signTexture(a, b) {
          const c = document.createElement("canvas"); c.width = 256; c.height = 96; const x = c.getContext("2d");
          x.fillStyle = "#c0392b"; x.fillRect(0, 0, 256, 96); x.fillStyle = "#f4ecd2"; x.font = "bold 26px Georgia"; x.textAlign = "center";
          x.fillText(a, 128, 40); x.font = "bold 16px Georgia"; x.fillText(b, 128, 68);
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
          // owned: the door's map is REPLACED when the door opens, so the one it carried before that moment
          // is unreachable from the graph and a walk would never find it.
          return own(t);
        }
        // Round 2 art directive (Ian, 0903, "newspaper papier-mache", overrides this channel's earlier prop
        // materials): the monster is already papier-mache; now every prop is too -- torn newsprint strips wrapped
        // over a form, readable headline fragments at the seams, matte, slightly lumpy, glue sheen off, torn
        // edges. One shared texture generator, reused for every prop (the desks, the trophy case), so the whole
        // school reads as one material vocabulary, not per-prop palettes. The masthead fragment is drawn
        // identically on every call -- the repeated detail Ian's directive asks for.
        function machePropTexture(headline, date) {
          const c = document.createElement("canvas"); c.width = c.height = 192; const x = c.getContext("2d");
          const paperTones = ["#cbbd91", "#d3c69a", "#c3b587", "#d9cc9f"];
          x.fillStyle = "#3a2f1c"; x.fillRect(0, 0, 192, 192);   // glue-shadow base: torn strip gaps read dark, not white
          for (let s = 0; s < 6; s++) {
            const sy = s * 34 - 6 + rnd() * 6, rot = (rnd() * 6 - 3);
            x.save(); x.translate(96, sy + 17); x.rotate(rot * Math.PI / 180); x.translate(-96, -(sy + 17));
            x.fillStyle = paperTones[s % paperTones.length];
            x.beginPath(); x.moveTo(-6, sy + 2);
            for (let px = -6; px <= 198; px += 14) x.lineTo(px, sy + 2 + (rnd() * 6 - 3));
            x.lineTo(198, sy + 32); for (let px = 198; px >= -6; px -= 14) x.lineTo(px, sy + 32 - (rnd() * 6 - 3));
            x.closePath(); x.fill();
            x.fillStyle = "rgba(40,34,20,.5)";   // fake type columns torn into the strip
            for (let ty = 8; ty < 26; ty += 4) { let tx = -2;
              while (tx < 192) { const wlen = 4 + rnd() * 14; x.fillRect(tx, sy + ty, wlen, 2); tx += wlen + 3 + rnd() * 5; } }
            x.restore();
          }
          x.save(); x.translate(96, 96); x.rotate(-4 * Math.PI / 180);   // the repeated masthead fragment
          x.fillStyle = "rgba(40,34,20,.75)"; x.font = "italic 900 13px Georgia"; x.textAlign = "center";
          x.fillText("the NAUSEOUS TIMES", 0, 0);
          x.strokeStyle = "rgba(40,34,20,.5)"; x.lineWidth = 1; x.beginPath(); x.moveTo(-46, 6); x.lineTo(46, 6); x.stroke();
          x.restore();
          x.save(); x.translate(96, 150); x.rotate((rnd() * 4 - 2) * Math.PI / 180);   // one AI/jobs headline, at the seam
          x.fillStyle = "#ded2ac"; x.fillRect(-84, -14, 168, 30);
          x.fillStyle = "#201808"; x.font = "900 14px Georgia"; x.textAlign = "center";
          x.fillText(headline, 0, -1); x.font = "11px Georgia"; x.fillText(date, 0, 13);
          x.restore();
          for (let i = 0; i < 6; i++) {   // crumple creases, same idea as the monster's own newsprint
            const sx = rnd() * 192, sy = rnd() * 192, ex = sx + (rnd() - .5) * 100, ey = sy + (rnd() - .5) * 100;
            x.strokeStyle = "rgba(30,24,12,.22)"; x.lineWidth = 1.5 + rnd() * 1.5;
            x.beginPath(); x.moveTo(sx, sy); x.lineTo(ex, ey); x.stroke();
          }
          const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
        }
        function machePropMat(headline, date) { return new THREE.MeshStandardMaterial({ map: machePropTexture(headline, date), roughness: 1, metalness: 0 }); }

        // own()ed below: wallBox() and buildLevel() CLONE these, so the originals are never on a mesh and the
        // scene walk in unmount() would not reach a single one of them.
        const wallMat = own(new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.92, metalness: 0 }));
        const floorMat = own(new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.85, metalness: 0.05 }));
        const ceilMat = own(new THREE.MeshStandardMaterial({ color: 0xfff6da, roughness: 1, metalness: 0 }));
        // doorMat is built fresh per level now (buildLevel, below) -- its texture names that level's own next
        // door, so it can no longer be one shared constant.
        const glassMat = own(new THREE.MeshStandardMaterial({ color: 0xdcefe8, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
        // trophy cups: matte papier-mache newsprint now, not gilt metal, per Ian's 0903 material directive.
        // Only ever attached in live mode's hand-authored school, so in public it is created and never used --
        // own()ed for that case.
        const trophyMat = own(machePropMat("CASE FILE: WHO'S NEXT", "SCHOOL EDITION"));
        // Art pass 0901: round 3's fix (real newsprint texture + a light that travels with him, monsterLight
        // below) was the right direction but the paper base itself was too dark to read (#2e2b35 on the suit is
        // near-black, so darker ink on top of it just disappears -- the "torso samples flat #1A1920" failure).
        // All three surfaces now stay in the cream/manila family -- head palest, suit a duller cream, briefcase
        // the darkest base AND the densest ink of the three -- so he still reads as the darkest thing on the
        // tape (muted creams against the school's saturated primaries, then the Rung 3 sepia/vignette on top)
        // without the print itself going invisible. Emissive dropped way down (was 0.3-0.32, washing toward
        // flat colour) to a bare separation floor -- real light now does the work. Matte throughout: roughness
        // stays at 1, metalness at 0.
        const suitMat = new THREE.MeshStandardMaterial({ map: newsprintTexture("#7a7460", "40,34,20", "SLIDES IN", 0.55), roughness: 1, metalness: 0, emissive: 0x1a1610, emissiveIntensity: 0.06 });
        suitMat.map.repeat.set(1.4, 2.6);
        const paperMat = new THREE.MeshStandardMaterial({ map: newsprintTexture("#8f866c", "30,24,14", "JOBS", 0.3), roughness: 1, metalness: 0, emissive: 0x241f14, emissiveIntensity: 0.05 });
        paperMat.map.repeat.set(1.2, 1.2);
        const caseMat = new THREE.MeshStandardMaterial({ map: newsprintTexture("#5a5443", "20,16,8", "CASE FILE", 0.85), roughness: 1, metalness: 0, emissive: 0x120f0a, emissiveIntensity: 0.05 });
        // Expansion pass 0901: one flat matte colour per area, no stripes -- a shared grain texture (3-5%
        // per-pixel value noise near white) tinted by material.color, so it reads as painted concrete rather
        // than bare untextured geometry without ever drawing a repeating pattern.
        function grainTexture() {
          const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
          const img = x.createImageData(64, 64);
          for (let p = 0; p < 64 * 64; p++) { const v = 242 + Math.floor(rnd() * 13); const o = p * 4;
            img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255; }
          x.putImageData(img, 0, 0);
          const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
        }
        // own()ed for the same reason as wallMat: every wall built from an area material is a CLONE of it.
        function areaMat(hex) { return own(new THREE.MeshStandardMaterial({ color: hex, map: grainTexture(), roughness: 0.95, metalness: 0 })); }

        // ---- WALL_H and wallBox() are the one shared building block every level (and its furniture, via
        // machePropMat/buildFurniture below) is built from. collideRects and levelGroup are cleared and rebuilt
        // by buildLevel() on every level change (3.2) -- levelGroup.add() instead of scene.add() so a whole
        // level's meshes/lights come out in one THREE.Scene.remove() when the next level replaces them.
        // Respawns now rebuild levels repeatedly. Release their resources while keeping shared materials.
        const sharedResources = new Set([...gl.extra, suitMat, paperMat, caseMat, suitMat.map, paperMat.map, caseMat.map]);
        const WALL_H = 2.6;
        const collideRects = [];
        let levelGroup = new THREE.Group(); scene.add(levelGroup);
        // Only these PointLights animate. Keeping the indices local to
        // the current level avoids two full child scans per callback.
        const deskLamps=[],schoolLamps=[];
        function lightAt(light,intensity){if(light.intensity!==intensity)light.intensity=intensity;}
        function tickLamps(now){
          const t=now*.001;
          for(const l of deskLamps){
            const phase=(t+l.position.x)%5.3;
            // A soft dip replaces the old abrupt blackout.
            lightAt(l,REDUCED?.3:phase<.7?.48-.17*Math.sin(phase*Math.PI/.7):.48);
          }
          for(const l of schoolLamps){
            const phase=(t+l.position.x*.17)%4.7;
            lightAt(l,!REDUCED&&phase<.75?.006-.003*Math.sin(phase*Math.PI/.75):.006);
          }
        }
        function disposeLevel() {
          schoolClear();workClear();
          deskLamps.length=schoolLamps.length=0;
          levelGroup.traverse(o => {
            if (o.geometry) levelExtras.add(o.geometry);
            for (const material of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
              levelExtras.add(material);
              for (const key of ['map','emissiveMap','normalMap','roughnessMap','alphaMap']) if (material[key]) levelExtras.add(material[key]);
            }
          });
          for (const resource of levelExtras) if (!sharedResources.has(resource)) resource.dispose();
          levelExtras.clear();
        }
        gl.extra.push({dispose:disposeLevel});
        function wallBox(cx, cz, w, d, mat) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, WALL_H, d), mat || wallMat);
          m.name="solid-wall";m.material.side=THREE.DoubleSide;
          m.position.set(cx, WALL_H / 2, cz);
          const rep = Math.max(1, Math.round(Math.max(w, d) / 1.4)); if (m.material.map) { m.material = m.material.clone(); m.material.map = m.material.map.clone(); m.material.map.needsUpdate = true; m.material.map.repeat.set(rep, 1); }
          levelGroup.add(m);
          collideRects.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 });
          return m;
        }

        // ---- level 1's hand-authored corridor and three areas, byte-identical to the pre-0903 build (do not
        // touch: area colours closed 2026-09-01, corridor shape closed by round-2 collision fixes).
        function level0MainCorridor() {
          wallBox(-0.6, 0, 0.4, 3.0);
          [[2.75, 1.35, 5.5, 0.3], [14.4, 1.35, 11.8, 0.3], [24.35, 1.35, 3.3, 0.3],
           [6.25, -1.35, 12.5, 0.3], [21.25, -1.35, 9.5, 0.3]
          ].forEach(w => wallBox(...w));
          return 26;
        }
        // ---- Expansion pass 0901: each of the three page areas is now its own hallway (10-14 units) with
        // offshooting branches, authored as data -- one array of areas (id, colour, corridor-defining wall
        // rectangles, lights, page position, haunt anchors, a bounding box for "which area is the player in")
        // -- consumed by one loop that calls the existing wallBox() helper (unchanged). The main corridor above
        // is untouched: same length, same striped wallTexture(), same doorway gaps. Each area leaves its
        // doorway going straight, then forks: one dead-end branch, and one loop (two mouths into the same wall
        // with a solid pillar between them, so it's an actual ring walked around, not a wide bulge) -- never a
        // comb. Corridor widths stay in the 2.4-3.0 spec band (loop legs a touch narrower, still >= 2.2). Every
        // page sits at the deep end of its branch, never visible from the main corridor doorway.
        // Colours tuned THROUGH the Rung 3 treatment, not in isolation, per the spec's own instruction -- see
        // the full account in corgi.html's own history: the overlay cast plus saturate/sepia crushes almost any
        // input hue toward the same yellow-green olive, and the monster must still be the darkest thing on the
        // tape, so both floors are satisfied at once by picks verified live through the real render.
        function level0Areas() {
          return [
            { id: "library", name: "THE LIBRARY", mat: areaMat(0x2f6b3a), furniture: "desk", deskYaw: Math.PI / 2,
              walls: [
                [8.55, 3.675, 0.3, 4.65], [8.55, 11.975, 0.3, 6.75],          // spine east wall, gap z 6-8.6 (branch mouth)
                [5.45, 2.675, 0.3, 2.65], [5.45, 9, 0.3, 4.8], [5.45, 14.675, 0.3, 1.35],   // spine west wall, gaps z 4-6.6 & 11.4-14 (loop mouths)
                [7, 15.5, 3.1, 0.3],                                          // spine far cap
                [12.55, 8.75, 8.3, 0.3], [12.55, 5.85, 8.3, 0.3], [16.7, 7.3, 0.3, 2.9],   // branch: north wall, south wall, dead-end cap
                [2.45, 9, 0.3, 10], [3.95, 3.85, 3.0, 0.3], [3.95, 14.15, 3.0, 0.3]         // loop: outer wall, south cap, north cap
              ],
              lights: [[7, 4], [7, 8], [7, 12], [7, 15], [11, 7.3], [15, 7.3], [3.95, 6], [3.95, 9], [3.95, 13]],
              pagePos: [15.5, 1.0, 7.3],
              anchors: [[7, 2], [7, 5], [7, 9], [7, 12], [7, 14], [10, 7.3], [13, 7.3], [16, 7.3], [3.95, 5], [3.95, 9], [3.95, 13]],
              bbox: { x0: 2.2, x1: 16.9, z0: 1.2, z1: 15.7 } },
            { id: "gym", name: "THE GYMNASIUM", mat: areaMat(0x7a2e1c), furniture: "desk", deskYaw: -Math.PI / 2,
              walls: [
                [12.85, -3.675, 0.3, 4.65], [12.85, -11.975, 0.3, 6.75],
                [16.15, -2.675, 0.3, 2.65], [16.15, -9, 0.3, 4.8], [16.15, -14.675, 0.3, 1.35],
                [14.5, -15.5, 3.3, 0.3],
                [9, -5.85, 8.3, 0.3], [9, -8.75, 8.3, 0.3], [4.7, -7.3, 0.3, 2.9],
                [19.15, -9, 0.3, 10], [17.65, -3.85, 3.0, 0.3], [17.65, -14.15, 3.0, 0.3]
              ],
              lights: [[14.5, -4], [14.5, -8], [14.5, -12], [14.5, -15], [10, -7.3], [6, -7.3], [17.65, -6], [17.65, -9], [17.65, -13]],
              pagePos: [6.2, 1.0, -7.3],
              anchors: [[14.5, -2], [14.5, -5], [14.5, -9], [14.5, -12], [14.5, -14], [11, -7.3], [8, -7.3], [5, -7.3], [17.65, -5], [17.65, -9], [17.65, -13]],
              bbox: { x0: 4.5, x1: 19.3, z0: -15.7, z1: -1.2 } },
            { id: "locker", name: "THE LOCKER ROW", mat: areaMat(0x1c2a4a), furniture: "desk", deskYaw: Math.PI / 2,
              walls: [
                [22.85, 3.675, 0.3, 4.65], [22.85, 11.975, 0.3, 6.75],
                [20.15, 2.675, 0.3, 2.65], [20.15, 9, 0.3, 4.8], [20.15, 14.675, 0.3, 1.35],
                [21.5, 15.5, 2.7, 0.3],
                [26.85, 8.75, 8.3, 0.3], [26.85, 5.85, 8.3, 0.3], [31, 7.3, 0.3, 2.9],
                [17.3, 9, 0.3, 10], [18.725, 3.85, 2.85, 0.3], [18.725, 14.15, 2.85, 0.3]
              ],
              lights: [[21.5, 4], [21.5, 8], [21.5, 12], [21.5, 15], [25, 7.3], [29, 7.3], [18.7, 6], [18.7, 9], [18.7, 13]],
              pagePos: [29.7, 1.0, 7.3],
              anchors: [[21.5, 2], [21.5, 5], [21.5, 9], [21.5, 12], [21.5, 14], [24, 7.3], [27, 7.3], [30, 7.3], [18.7, 5], [18.7, 9], [18.7, 13]],
              bbox: { x0: 17.1, x1: 31.2, z0: 1.2, z1: 15.7 } }
          ];
        }
        // ---- 3.5: FOOD SERVICE and THE OFFICE get a NEW generated corridor + three areas, same building block
        // (wallBox) and the same topology family as level 1's hand-authored areas -- a dead-end branch (the
        // page, at furthest depth) and a two-mouth loop around a solid pillar, never a comb. Parametrized on a
        // spine position (cx) and side (s, +1/-1) so the same generator serves all six new areas across both
        // levels; only names/colours/furniture differ between them. ponytail: simpler round-number geometry
        // than level 1's bespoke hand-tuned shape (verified safe -- ring corridor width 1.8/1.5 units, both well
        // over the 0.56-unit player diameter) -- upgrade to bespoke per-area shapes if a future pass wants
        // level 1's exact intricacy replicated rather than the same template reused with a new skin.
        function genArea(cx, s, name, id, furnKind, colorHex) {
          const bx0 = cx - 4.4, bx1 = cx - 1.6;             // dead-end branch, width 2.8 (spec band 2.4-3.0)
          const lx0 = cx + 1.5, lx1 = cx + 7.5;              // loop footprint, width 6
          const near = s * 1.35, far = s * 8.5;
          const zc = (near + far) / 2, zlen = Math.abs(far - near);
          return {
            id, name, mat: areaMat(colorHex), furniture: furnKind, deskYaw: s > 0 ? 0 : Math.PI,
            walls: [
              [bx0, zc, 0.3, zlen], [bx1, zc, 0.3, zlen], [(bx0 + bx1) / 2, far + s * 0.15, (bx1 - bx0) + 0.3, 0.3],   // branch: sides + dead-end cap
              [lx0, zc, 0.3, zlen], [lx1, zc, 0.3, zlen], [(lx0 + lx1) / 2, far + s * 0.15, (lx1 - lx0) + 0.3, 0.3],   // loop: outer sides + far cap
              [cx + 2.1, near, 1.2, 0.3], [cx + 4.5, near, 1.2, 0.3], [cx + 6.9, near, 1.2, 0.3],                       // loop: 3 near-wall stubs, 2 gaps between them (the two mouths)
              [cx + 4.5, zc, 2.4, zlen - 3.0]                                                                            // loop: the solid pillar between the two mouths
            ],
            lights: [[cx - 3, near + 1], [cx - 3, zc], [cx - 3, far - 1], [cx + 4.5, near + 1], [cx + 4.5, far - 1]],
            pagePos: [cx - 3.0, 1.0, far - s * 1.0],
            anchors: [[cx - 3, near + 1], [cx - 3, zc], [cx - 3, far - 1], [cx + 2.1, near + 0.8], [cx + 6.9, near + 0.8], [cx + 4.5, far - 0.8]],
            bbox: { x0: cx - 4.6, x1: cx + 7.7, z0: Math.min(near, far) - 0.2, z1: Math.max(near, far) + 0.2 }
          };
        }
        // 0905: palette selection is mode-aware now, not just an idx-1 offset -- public's office sits at idx 0
        // (the generated layout, not the hand-authored school), where the old scheme assumed idx 0 always meant
        // the hand-authored school and never looked up a palette for it at all.
        function paletteFor(idx) {
          if (MODE === "public") return [0xd8dde6, 0xdfe6df, 0xe9e3c8];   // bright office: pale blue-grey, pale sage, pale brass
          const LIVE_PAL = [null, [0x6b3a8a, 0x1c6b5a, 0x8a5a1c], [0xb0203a, 0x203ab0, 0xb0a020]];   // idx0 is hand-authored, unused
          return LIVE_PAL[idx];
        }
        function genLevelAreas(lvl) {
          const L = LEVELS[lvl], pal = paletteFor(lvl);
          return [{ cx: 8, s: 1 }, { cx: 22, s: -1 }, { cx: 36, s: 1 }].map((sp, i) =>
            genArea(sp.cx, sp.s, L.pages[i].door, i, L.furniture, pal[i]));
        }
        const OFFICE_BOX={x0:-.65,x1:47.05,z0:-9.05,z1:9.05};
        function officeWindow(cx,cz,w){
          const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');const sky=x.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#779fba');sky.addColorStop(.65,'#d5e4e9');sky.addColorStop(1,'#899da9');x.fillStyle=sky;x.fillRect(0,0,512,256);
          for(let i=0;i<18;i++){const xx=i*32,h=35+(i*43%85);x.fillStyle=i%2?'#697e90':'#8297a4';x.fillRect(xx,256-h,27,h);x.fillStyle='#bbd0d7';for(let y=262-h;y<250;y+=13)for(let dx=5;dx<23;dx+=9)x.fillRect(xx+dx,y,4,6);}
          x.strokeStyle='#ffffff30';x.lineWidth=9;x.beginPath();x.moveTo(40,210);x.lineTo(200,0);x.moveTo(300,256);x.lineTo(485,30);x.stroke();
          const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const glass=new THREE.MeshStandardMaterial({map:tex,color:0xc7e0e9,roughness:.2,metalness:.25,side:THREE.DoubleSide});
          const pane=wallBox(cx,cz,w,.3,glass);pane.name='office-window';
          const frame=new THREE.MeshStandardMaterial({color:0x596875,roughness:.6});
          function rail(width,height,xx,yy){const m=new THREE.Mesh(new THREE.BoxGeometry(width,height,.35),frame);m.position.set(xx,yy,cz);levelGroup.add(m);}
          rail(w,.7,cx,.35);rail(w,.18,cx,2.51);rail(w,.07,cx,1.6);
          const count=Math.max(1,Math.ceil(w/1.5));for(let i=0;i<=count;i++)rail(.075,2.6,cx-w/2+i*w/count,1.3);
        }
        function encloseOffice(){
          wallBox(-.8,0,.3,18.7);wallBox(47.2,0,.3,18.7);
          for(const z of [-9.2,9.2])for(let i=0;i<8;i++)officeWindow(2.2+i*6,z,6);
        }
        function genMainCorridor() {
          wallBox(-0.6, 0, 0.4, 3.0);
          [[1.9, 1.35, 3.4, 0.3], [23.55, 1.35, 16.1, 0.3], [45, 1.35, 3, 0.3],
           [8.9, -1.35, 17.4, 0.3], [38, -1.35, 17, 0.3]
          ].forEach(w => wallBox(...w));
          return 46;
        }

        // ---- 0905: "every hallway needs to get crazier and crazier as you go deeper" -- generic-school-wall-art
        // made scary, canvas-drawn (no new asset dependency), density and warp scaling with `crazy` (1 or 2).
        // Decorative planes only, no collideRects entry -- they hang flush on the corridor walls, never blocking.
        function posterTexture(kind, crazyLvl) {
          const c = document.createElement("canvas"); c.width = c.height = 220; const x = c.getContext("2d");
          x.fillStyle = "#e9e2c8"; x.fillRect(0, 0, 220, 220); x.strokeStyle = "#2a2214"; x.lineWidth = 6; x.strokeRect(3, 3, 214, 214);
          const drips = (bx, by, n, len) => { for (let i = 0; i < n; i++) { const dx = bx + (rnd() - .5) * 40;
            x.strokeStyle = "rgba(40,20,50,.5)"; x.lineWidth = 3 + rnd() * 3; x.beginPath(); x.moveTo(dx, by);
            x.bezierCurveTo(dx + (rnd() - .5) * 10, by + len * 0.5, dx + (rnd() - .5) * 14, by + len * 0.8, dx + (rnd() - .5) * 6, by + len); x.stroke(); } };
          if (kind === "apple") {
            x.fillStyle = "#b8203a"; x.beginPath();
            x.moveTo(110, 60); x.bezierCurveTo(150, 50, 175, 90, 165, 130); x.bezierCurveTo(155, 175, 120, 190, 110, 190);
            x.bezierCurveTo(100, 190, 65, 175, 55, 130); x.bezierCurveTo(45, 90, 70, 50, 110, 60); x.fill();
            x.strokeStyle = "#3a2410"; x.lineWidth = 5; x.beginPath(); x.moveTo(110, 60); x.lineTo(112, 34); x.stroke();
            drips(80, 150, 3 + crazyLvl * 3, 40 + crazyLvl * 30); drips(140, 155, 2 + crazyLvl * 3, 35 + crazyLvl * 30);
            x.fillStyle = "#3a2214"; x.font = "italic 12px Georgia"; x.textAlign = "center"; x.fillText("EVERY BITE IS TRACKED", 110, 210);
          } else if (kind === "ai") {
            x.fillStyle = "#1c1a2a"; x.fillRect(20, 30, 180, 140);
            const nodes = []; for (let i = 0; i < 8 + crazyLvl * 4; i++) nodes.push([40 + rnd() * 140, 45 + rnd() * 110]);
            x.strokeStyle = "rgba(150,220,255,.55)"; x.lineWidth = 1.5;
            nodes.forEach((n, i) => nodes.slice(i + 1).forEach(m => { if (rnd() < 0.35) { x.beginPath(); x.moveTo(n[0], n[1]); x.lineTo(m[0], m[1]); x.stroke(); } }));
            nodes.forEach(n => { x.fillStyle = "#8fe0ff"; x.beginPath(); x.arc(n[0], n[1], 3 + rnd() * 2, 0, 7); x.fill(); });
            drips(70, 170, 2 + crazyLvl * 3, 30 + crazyLvl * 25); drips(150, 168, 2 + crazyLvl * 2, 28 + crazyLvl * 22);
            x.fillStyle = "#3a2214"; x.font = "900 16px Georgia"; x.textAlign = "center"; x.fillText("A.I.", 110, 200);
          } else {
            x.fillStyle = "#1e3524"; x.fillRect(16, 16, 188, 188);
            const glyphs = ["∑", "∂", "π", "∞", "√", "Δ", "≈", "∫", "x²", "θ", "λ", "≡"];
            x.fillStyle = "#e9e2c8"; x.textAlign = "center";
            for (let i = 0; i < 22 + crazyLvl * 16; i++) {
              x.save(); x.translate(30 + rnd() * 160, 30 + rnd() * 160); x.rotate((rnd() - .5) * (0.5 + crazyLvl * 0.4));
              x.font = (10 + rnd() * 10) + "px Georgia"; x.fillText(glyphs[Math.floor(rnd() * glyphs.length)], 0, 0); x.restore();
            }
          }
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
        }
        function addSchoolPosters(doorX, crazyLvl, inset = 1.34) {
          const kinds = ["apple", "ai", "formula"], count = crazyLvl * 4;
          for (let i = 0; i < count; i++) {
            const px = 4 + (i / count) * (doorX - 8), pz = i % 2 ? inset : -inset, ry = i % 2 ? Math.PI : 0;
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9),
              new THREE.MeshStandardMaterial({ map: posterTexture(kinds[i % 3], crazyLvl), roughness: 1, metalness: 0, side: THREE.DoubleSide }));
            mesh.position.set(px, 1.5, pz); mesh.rotation.y = ry; levelGroup.add(mesh);
          }
        }

        // ---- Round 2, section 1: a kid's school desk under every page. Extended (3.5) into a furniture
        // dispatcher: FOOD SERVICE's tool bench and THE OFFICE's cubicle are new shapes built the same way
        // (boxes, one shared machePropMat papier-mache material, no laminate/metal) -- same material vocabulary,
        // a different prop. buildDesk itself is unchanged; the reading beat below (startDeskRead/standDown)
        // only ever reads a furniture group's position, never its shape, so all three are interchangeable to it.
        function woodTexture(){
          const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#b7854f';x.fillRect(0,0,512,256);
          for(let y=0;y<256;y+=2){x.strokeStyle=y%6?'#996634':'#d3a16c';x.lineWidth=.6;x.beginPath();for(let u=0;u<=512;u+=8){const v=y+2*Math.sin(u*.016+y*.09);u?x.lineTo(u,v):x.moveTo(u,v);}x.stroke();}
          const t=own(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;return t;
        }
        function buildDesk(headline, date) {
          const g = new THREE.Group();
          const mat = new THREE.MeshStandardMaterial({color:0x885126,roughness:.83,map:woodTexture()});
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.5), mat); top.position.y = 0.56; g.add(top);
          [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.04), mat); leg.position.set(lx, 0.28, lz); g.add(leg); });
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.16), mat); seat.position.set(0, 0.32, 0.42); g.add(seat);
          [[-0.24, 0.42], [0.24, 0.42]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.03), mat); leg.position.set(lx, 0.16, lz); g.add(leg); });
          return g;
        }
        function buildBench(headline, date) {
          const g = new THREE.Group(); const mat = machePropMat(headline, date);
          const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.55), mat); top.position.y = 0.6; g.add(top);
          [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05), mat); leg.position.set(lx, 0.3, lz); g.add(leg); });
          const rail = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.35, 0.04), mat); rail.position.set(0, 0.88, -0.28); g.add(rail);
          return g;
        }
        function buildCubicle(headline, date) {
          const g = new THREE.Group(); const mat = machePropMat(headline, date);
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.5), mat); top.position.y = 0.6; g.add(top);
          [[-0.35, -0.2], [0.35, -0.2], [-0.35, 0.2], [0.35, 0.2]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.04), mat); leg.position.set(lx, 0.3, lz); g.add(leg); });
          for(const side of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.045,1.15,.65),new THREE.MeshStandardMaterial({color:0x657680,roughness:1}));p.position.set(side*.45,.8,0);g.add(p);}
          const partition = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.05), mat); partition.position.set(0, 1.05, -0.3); g.add(partition);
          return g;
        }
        function buildFurniture(kind, headline, date) {
          if (kind === "bench") return buildBench(headline, date);
          if (kind === "cubicle") return buildCubicle(headline, date);
          return buildDesk(headline, date);
        }
        function areaAt(x, z) { for (const a of AREAS) if (x >= a.bbox.x0 && x <= a.bbox.x1 && z >= a.bbox.z0 && z <= a.bbox.z1) return a; return null; }

        let AREAS = [], DESKS = [], MAIN_ANCHORS = [], pageObjs = [], monster = null, trophyGlass = null;
        let finalPages = null;
        let PAGE_POS = [], AREA_DOOR_X = [], DOOR_X = 0, doorOpen = false, transitioning = false, doorMesh = null, doorRectIdx = -1, doorLeaf = null, doorOpening = false, doorOpenT0 = 0, doorPlaque = null;
        const TROPHY_AT = new THREE.Vector3(), reflVec = new THREE.Vector3();
        // ---- 3.2: buildLevel(idx) assembles one level's whole scene -- corridor, areas, furniture, monster,
        // pages, door -- and runs again on every level transition (advanceLevel(), further down). Everything it
        // creates goes into levelGroup, so a rebuild is one Scene.remove() away from clean.
        function dressArea(a,school){
          const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8});const metal=mat(0x555967),green=mat(0x42794b),cream=mat(0xe5dec8),wood=mat(0x8d633e);
          function item(group,geo,m,x,y,z){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;group.add(o);return o;}
          a.anchors.filter((p,i)=>i%2===1&&Math.hypot(p[0]-a.pagePos[0],p[1]-a.pagePos[2])>1.8).slice(0,5).forEach((p,i)=>{
            const g=new THREE.Group();g.name=school?'school-props':'office-props';g.userData.prop=school?null:['plant','coffee','cups'][i%3];g.position.set(p[0]+.4,0,p[1]+.3);levelGroup.add(g);
            if(!school&&i%3===0){item(g,new THREE.CylinderGeometry(.17,.12,.3,12),mat(0xa86e4a),0,.15,0);for(let j=0;j<6;j++){const leaf=item(g,new THREE.SphereGeometry(.12,8,8),green,Math.sin(j)*.13,.38+j*.065,Math.cos(j)*.1);leaf.scale.set(.6,1.8,.6);}}
            else if(!school){item(g,new THREE.BoxGeometry(.65,.62,.38),wood,0,.31,0);if(i%3===1){item(g,new THREE.BoxGeometry(.24,.3,.22),metal,0,.79,0);item(g,new THREE.CylinderGeometry(.095,.095,.19,16),new THREE.MeshStandardMaterial({color:0x9dcbd8,transparent:true,opacity:.65,roughness:.2}),.2,.74,0);item(g,new THREE.TorusGeometry(.075,.012,6,12),cream,.30,.76,0);}else{item(g,new THREE.CylinderGeometry(.11,.09,.24,16),mat(0x3b241a),0,.77,0);for(let j=0;j<3;j++)item(g,new THREE.CylinderGeometry(.045,.035,.09,12),cream,-.22+j*.18,.67,.10);}}
            else if(i%3===0){const bag=item(g,new THREE.BoxGeometry(.3,.42,.18),mat(0xb85272),0,.23,0);item(g,new THREE.TorusGeometry(.08,.025,6,12),metal,0,.49,0);item(g,new THREE.BoxGeometry(.22,.17,.04),mat(0xe1aa59),0,.2,.11);}
            else if(i%3===1){item(g,new THREE.SphereGeometry(.16,16,12),mat(0xde782c),0,.16,0);item(g,new THREE.BoxGeometry(.7,.08,.35),mat(0x407d8f),0,.05,.4);item(g,new THREE.CylinderGeometry(.035,.035,.48,10),wood,.2,.24,0);}
            else{const desk=buildDesk('','');g.add(desk);item(g,new THREE.SphereGeometry(.075,12,12),mat(0xbb2935),-.2,.66,0);item(g,new THREE.CylinderGeometry(.008,.008,.055,6),wood,-.2,.75,0);item(g,new THREE.BoxGeometry(.35,.008,.045),mat(0xe5be58),.12,.59,.12);}
          });
          // Additional work surfaces make the report desk one among several.
          if(!a.noSolid)a.anchors.filter((p,i)=>i%3===0&&Math.hypot(p[0]-a.pagePos[0],p[1]-a.pagePos[2])>2.5).slice(1,3).forEach(p=>{const d=school?buildDesk('',''):buildCubicle('','');d.position.set(p[0]-.4,0,p[1]-.35);d.userData.prop='desk';levelGroup.add(d);collideRects.push({x0:d.position.x-.46,x1:d.position.x+.46,z0:d.position.z-.34,z1:d.position.z+.34});});
        }
        function buildLevel(idx) {
          if (ENDLESS) prepareSection();
          cc.dataset.school=String(ENDLESS ? ES.dark : LEVELS[idx].handAuthored === true);
          flashBtn.hidden=ENDLESS ? !ES.dark : !LEVELS[idx].handAuthored;setFlash(false);battery=100;doorSeen=false;
          disposeLevel(); collectingLevel = true;
          scene.remove(levelGroup); levelGroup = new THREE.Group(); scene.add(levelGroup);
          collideRects.length = 0; pageObjs = []; finalPages = null; monster = null; trophyGlass = null; doorOpen = false; transitioning = false;
          ghost.active = false; ghost.seen = false; creep.active = false; caught = false;
          if (ENDLESS) { dangerRing = null; trail = null; visionDots = []; chPath = null; chase.speed = EL.chaserSpeed(run.section); }
          resetChase(); doorLeaf = null; doorOpening = false; doorPlaque = null;
          monsterWasVisible = false; monsterVisibleAt = 0; staticIntensity = 0; liveVal = 0;
          if (ambientTimer) clearTimeout(ambientTimer);
          if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }

          // 0905: brightness is the office's own visual signature ("bright and still, but with CCTV" -- the
          // client's own words) -- public mode's hemisphere and corridor lights run noticeably hotter than the
          // school's. `crazy` (live only, 0-2) nudges the corridor lights toward an off colour as the levels get
          // stranger, on top of the wall-art/monster-tempo escalation below.
          const bright = ENDLESS ? !ES.dark : MODE === "public" && idx === 0;renderer.setClearColor(bright?0xcfe6f2:0x010102,1);
          const crazy = LEVELS[idx].crazy || 0;
          const floor = new THREE.Mesh(new THREE.PlaneGeometry(110, 50), floorMat.clone());
          floor.material.map = floor.material.map.clone(); floor.material.map.repeat.set(36, 16);
          floor.rotation.x = -Math.PI / 2; floor.position.set(20, 0, 0); levelGroup.add(floor);
          const ceil = new THREE.Mesh(new THREE.PlaneGeometry(110, 50), bright ? ceilMat.clone() : ceilMat);
          if (bright) ceil.material.color.set(0xffffff);
          ceil.rotation.x = Math.PI / 2; ceil.position.set(20, 2.6, 0); levelGroup.add(ceil);
          levelGroup.add(new THREE.HemisphereLight(bright ? 0xffffff : 0xfff6da, bright ? 0xe4ecf4 : 0xbcd7ea, bright ? 1.75 : (ENDLESS ? EN_LIGHT.hemi : 0.003)));

          const useHandAuthored = !!LEVELS[idx].handAuthored && !ENDLESS;
          if (ENDLESS) buildEndlessWorld(idx, bright); else {
          DOOR_X = useHandAuthored ? level0MainCorridor() : genMainCorridor();
          const corridorLight = bright ? 0xffffff : (crazy >= 2 ? 0xd9b8ff : crazy >= 1 ? 0xe8d0ff : 0xfff3d0);
          // A zero-intensity light still occupies a Three.js lighting slot. The dark
          // school needs only its three desk lamps and the player's flashlight.
          if (!useHandAuthored) {
            for (let lx = 1; lx <= DOOR_X - 2; lx += 5) { const l = new THREE.PointLight(corridorLight, bright ? 0.85 : 0.006, bright ? 9 : 1.2); l.position.set(lx, 2.4, 0); l.userData.schoolLamp=!bright; if(!bright)schoolLamps.push(l);levelGroup.add(l); }
          }

          if (crazy > 0) addSchoolPosters(DOOR_X, crazy);

          AREAS = useHandAuthored ? level0Areas() : genLevelAreas(idx);
          AREAS.forEach(a => { a.walls.forEach(w => {if(bright && Math.abs(w[1])>8 && w[2]>2 && w[3]<.5)officeWindow(w[0],w[1],w[2]);else wallBox(w[0],w[1],w[2],w[3],a.mat);}); if (!useHandAuthored) a.lights.forEach(([lx, lz]) => { const l = new THREE.PointLight(0xfff3d0, 0.5, 8); l.position.set(lx, 2.2, lz); levelGroup.add(l); }); });

          AREAS.forEach(a=>dressArea(a,useHandAuthored));
          if(bright)encloseOffice();
          if(useHandAuthored){for(const a of AREAS){const lamp=new THREE.PointLight(0xc4b79b,.48,1.8,2);lamp.name="school-desk-pool";lamp.position.set(a.pagePos[0],1.45,a.pagePos[2]);lamp.userData.deskLamp=true;deskLamps.push(lamp);levelGroup.add(lamp);}}
          const pages = LEVELS[idx].pages;
          DESKS = AREAS.map((a, i) => {
            const d = buildFurniture(useHandAuthored ? "desk" : "cubicle", pages[i].deskLabel, pages[i].deskDate);
            d.position.set(a.pagePos[0], 0, a.pagePos[2]); d.rotation.y = a.deskYaw || 0; levelGroup.add(d);
            // ponytail: axis-aligned footprint, sized for desk+bench together rather than rotating the rectangle --
            // every deskYaw this round is a multiple of 90deg so this is exact; a non-90 yaw would need real rotation.
            collideRects.push({ x0: a.pagePos[0] - 0.35, x1: a.pagePos[0] + 0.35, z0: a.pagePos[2] - 0.45, z1: a.pagePos[2] + 0.45 });
            return d;
          });
          MAIN_ANCHORS = useHandAuthored
            ? [[2, 1], [2, -1], [6, 1], [6, -1], [10, 1], [10, -1], [14, 1], [14, -1], [18, 1], [18, -1], [22, 1], [22, -1], [24.5, 1], [24.5, -1]]
            : [[2, 1], [2, -1], [12, 1], [12, -1], [19, 1], [19, -1], [27, 1], [27, -1], [33, 1], [33, -1], [41, 1], [41, -1], [44.5, 1], [44.5, -1]];

          // ---- the trophy case: live level 1's own easter egg (the hand-authored school), so it only exists
          // there (useHandAuthored) -- public's office at idx 0 must NOT get it, only live's school does. A
          // shallow glass front set into the south corridor wall, plus two matte trophy shapes behind it. x=5,
          // well past the x=1 spawn point, so the reveal is something the player walks to and finds (Ian, review
          // 2026-08-31). Mounted at y=1.0, not adult wall height: a wall-height case at dog eye height needs a
          // look-up angle past both the FOV and the pitch clamp -- genuinely unreachable at any angle.
          if (useHandAuthored) {
            const TROPHY_X = 5;
            trophyGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), glassMat);
            trophyGlass.position.set(TROPHY_X, 1.0, -1.18); levelGroup.add(trophyGlass);
            [-0.35, 0.35].forEach(dx => {
              const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 10), trophyMat); base.position.set(TROPHY_X + dx, 0.55, -1.3); levelGroup.add(base);
              const cup = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 10), trophyMat); cup.position.set(TROPHY_X + dx, 0.74, -1.3); levelGroup.add(cup);
            });
            TROPHY_AT.set(TROPHY_X, 0, -1.0);
          }

          PAGE_POS = AREAS.map(a => new THREE.Vector3(a.pagePos[0], 0.60, a.pagePos[2]));   // on the desktop (0.58) plus 0.02, not floating
          AREA_DOOR_X = AREAS.map(a => a.anchors[0][0]);   // each area's own doorway x on this level's main corridor
          function wrapText(x, text, cx, cy, maxW, lh) {
            const words = text.split(" "); let line = "", y = cy;
            words.forEach(w => { const test = line + w + " "; if (x.measureText(test).width > maxW && line) { x.fillText(line, cx, y); line = w + " "; y += lh; } else line = test; });
            x.fillText(line, cx, y);
          }
          function pageSprite(headline, i) {
            const c = document.createElement("canvas"); c.width = 256; c.height = 160; const x = c.getContext("2d");
            x.fillStyle = ["#f0d67d","#eea0ba","#93d5be"][i]; x.fillRect(0, 0, 256, 160); x.strokeStyle = "#241a0e"; x.lineWidth = 4; x.strokeRect(4, 4, 248, 152);
            x.fillStyle = "#241a0e"; x.font = "bold 20px Georgia"; x.textAlign = "center"; wrapText(x, headline, 128, 55, 220, 24);
            const tex = LEVELS[idx].handAuthored ? new THREE.TextureLoader().load('assets/school-drawing-'+(i+1)+'.png') : new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
            const s = LEVELS[idx].handAuthored ? new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:tex,roughness:1,side:THREE.DoubleSide})) : new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));s.name=LEVELS[idx].handAuthored?"school-wall-drawing":"office-page"; s.scale.set(LEVELS[idx].handAuthored?.52:.42, LEVELS[idx].handAuthored?.70:.26, 1); return s;   // Round 2: page-sized on the desktop, not a hallway sign
          }
          pageObjs = PAGE_POS.map((pos, i) => {
            if (state.found[idx][i]) return null;
            const s = pageSprite(pages[i].title, i); s.position.copy(pos);if(useHandAuthored){s.position.set([16.53,4.87,30.83][i],1.05,pos.z);s.rotation.y=i===1?Math.PI/2:-Math.PI/2;PAGE_POS[i].copy(s.position);} levelGroup.add(s);
            let g = null;
            if (!useHandAuthored) { g = new THREE.PointLight(0xffd36e, 0.13, 1); g.position.copy(pos); levelGroup.add(g); }
            return { sprite: s, light: g, base: pos.y };
          });
          }
          lobbyIndex();
        }
        // buildLevel(idx) closes here -- the monster/haunt machinery just below is shared, reusable game
        // mechanics (unchanged from the pre-0903 build), not per-level construction, so it stays OUTSIDE
        // buildLevel as sibling functions. buildLevelTail(idx), defined right after it, is buildLevel's actual
        // second half (a fresh monster, the door, the player back at spawn, the ambient loop) -- split out only
        // because it has to be defined after scheduleAmbient exists, and both are called together at every
        // call site (initial kickoff and every level transition, below).

        // ---- the monster: papier-mache, matte, tall and thin -- a readable humanoid now (2026-10-03: "the villain
        // must look humanoid"). Head with a jaw, dark eye sockets and a nose wedge on a short neck; chest wider than
        // the waist with shoulder balls; two-segment arms and legs with elbow and knee spheres; flat hands with three
        // fingers; flat shoes. FRONT IS +Z (Object3D.lookAt aims +Z at its target), which is why the shirt, tie and
        // face sit on +Z. Every joint is a Group pivoted at its own top and published in userData.rig so the frame
        // loop can pose it. In the office he stands (with the briefcase); in the dark school (handAuthored) he is
        // built already on all fours -- the crawl and the sniff animate on top of that pose, see poseCrawl().
        function buildMonster() {
          const dark = !!LEVELS[state.level].handAuthored;
          const g = new THREE.Group();
          const grp = (x, y, z, parent) => { const o = new THREE.Group(); o.position.set(x, y, z); (parent || g).add(o); return o; };
          const part = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || g).add(m); return m; };
          const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0a0806, roughness: 1, metalness: 0 });
          const THIGH = 0.6, SHIN = 0.45, SPINE = 0.68, UARM = 0.34, FARM = 0.32;
          // standing: hips at 1.1 (thigh + shin + shoe), total height ~2.2 under WALL_H 2.6. Crawling: hips 0.7 high
          // and 0.45 back of centre, spine pitched 0.25 rad nose-down past horizontal: ~1.5 long, ~0.9 tall.
          const HIP_Y = dark ? 0.7 : 1.1, HIP_Z = dark ? -0.45 : 0, TORSO_A = dark ? Math.PI / 2 + 0.25 : 0;

          part(new THREE.BoxGeometry(0.34, 0.2, 0.22), suitMat, 0, HIP_Y, HIP_Z);   // pelvis
          const torso = grp(0, HIP_Y, HIP_Z); torso.rotation.x = TORSO_A;
          const chest = part(new THREE.CylinderGeometry(0.21, 0.15, SPINE, 10), suitMat, 0, SPINE / 2, 0, torso); chest.scale.z = 0.62;   // chest wider than the waist
          for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.08, 10, 8), suitMat, s * 0.26, SPINE - 0.05, 0, torso);   // shoulders
          const neck = grp(0, SPINE, 0, torso); part(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 8), paperMat, 0, 0.06, 0, neck);

          // head: its own pivot on g (not on the spine) so yaw and pitch stay about the vertical even when the torso
          // is horizontal; layout() re-seats it at the end of the spine. YXZ order = yaw first.
          const head = grp(0, 0, 0); head.rotation.order = 'YXZ';
          const skull = part(new THREE.SphereGeometry(0.17, 16, 12), paperMat, 0, 0, 0, head); skull.scale.set(1, 1.12, 0.95);
          const jaw = part(new THREE.SphereGeometry(0.1, 12, 8), paperMat, 0, -0.14, 0.05, head); jaw.scale.set(1, 0.55, 0.9);
          for (const s of [-1, 1]) part(new THREE.SphereGeometry(0.036, 8, 6), eyeMat, s * 0.065, 0.035, 0.135, head);   // dark sockets
          const nose = part(new THREE.ConeGeometry(0.03, 0.08, 6), paperMat, 0, -0.035, 0.19, head); nose.rotation.x = Math.PI / 2;
          const crown = part(new THREE.SphereGeometry(0.175, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), caseMat, 0, 0.012, -0.012, head); crown.scale.set(1, 1.12, 0.97);   // cropped hair cap

          const limb = (px, py, pz, upLen, loLen, upR, loR) => {
            const upper = grp(px, py, pz); part(new THREE.CylinderGeometry(upR, upR * 0.82, upLen, 8), suitMat, 0, -upLen / 2, 0, upper);
            part(new THREE.SphereGeometry(upR * 1.05, 8, 6), suitMat, 0, -upLen, 0, upper);   // elbow / knee ball
            const lower = grp(0, -upLen, 0, upper); part(new THREE.CylinderGeometry(loR, loR * 0.85, loLen, 8), suitMat, 0, -loLen / 2, 0, lower);
            return { upper, lower };
          };
          const armL = limb(0, 0, 0, UARM, FARM, 0.05, 0.04), armR = limb(0, 0, 0, UARM, FARM, 0.05, 0.04);
          const legL = limb(-0.1, HIP_Y, HIP_Z, THIGH, SHIN, 0.075, 0.06), legR = limb(0.1, HIP_Y, HIP_Z, THIGH, SHIN, 0.075, 0.06);
          // pose constants. Forward = more NEGATIVE rotation.x on a downward-hanging limb (Rx(a) maps down to (0,-cos a,-sin a)).
          const rest = dark
            ? { tA: TORSO_A, armU: -0.45, armL: -0.3, hand: -Math.PI / 2 + 0.75, legU: -0.15, legL: Math.PI / 2 - 0.1, headP: 0.3 }
            : { tA: 0, armU: 0.06, armL: -0.3, hand: 0, legU: 0, legL: 0, headP: 0.05 };
          for (const leg of [legL, legR]) {   // flat shoe; crawling, the shin lies back along the floor so the foot turns instep-down
            const foot = grp(0, -SHIN, 0, leg.lower); foot.rotation.x = dark ? Math.PI - (rest.legU + rest.legL) : 0;
            part(new THREE.BoxGeometry(0.11, 0.06, 0.27), caseMat, 0, -0.02, 0.08, foot);
          }
          const hands = [];
          for (const arm of [armL, armR]) {
            const hand = grp(0, -FARM, 0, arm.lower); hands.push(hand); hand.rotation.x = rest.hand;
            part(new THREE.BoxGeometry(0.09, 0.11, 0.035), paperMat, 0, -0.055, 0, hand);   // flat box hand
            for (const fx of [-0.028, 0, 0.028]) part(new THREE.BoxGeometry(0.018, 0.075, 0.022), paperMat, fx, -0.145, 0, hand);   // three thin fingers
          }
          armL.upper.rotation.set(rest.armU, 0, dark ? 0 : -0.1); armR.upper.rotation.set(rest.armU, 0, dark ? 0 : 0.1);
          armL.lower.rotation.x = armR.lower.rotation.x = rest.armL;
          legL.upper.rotation.x = legR.upper.rotation.x = rest.legU; legL.lower.rotation.x = legR.lower.rotation.x = rest.legL;
          head.rotation.x = rest.headP;
          // layout(dip): seat the spine, the head (end of the spine plus a lift) and both shoulder pivots from the
          // torso's current rotation. dip 0..1 is the sniff's head-down: it pitches the spine a little and drops the lift.
          const v = new THREE.Vector3();
          function layout(dip) {
            torso.rotation.x = rest.tA + (dark ? 0.12 * dip : 0);
            const lift = dark ? 0.1 - 0.17 * dip : 0;
            v.set(0, SPINE + 0.26, 0).applyEuler(torso.rotation); head.position.set(v.x, HIP_Y + v.y + lift, HIP_Z + v.z);
            v.set(-0.27, SPINE - 0.06, 0).applyEuler(torso.rotation); armL.upper.position.set(v.x, HIP_Y + v.y, HIP_Z + v.z);
            v.set(0.27, SPINE - 0.06, 0).applyEuler(torso.rotation); armR.upper.position.set(v.x, HIP_Y + v.y, HIP_Z + v.z);
          }
          layout(0);
          g.userData.rig = { head, neck, torso, armL, armR, legL, legR, hands, jaw };
          g.userData.rest = rest; g.userData.layout = layout;

          // the briefcase is the OFFICE boss's: hung from his right hand there, absent in the dark school.
          if (!dark) { const brief = part(new THREE.BoxGeometry(0.22, 0.16, 0.06), caseMat, 0, -FARM - 0.2, 0.02, armR.lower); brief.rotation.y = Math.PI / 2; }
          // his own light, travels with him: with lookAt(player) his local -Z always faces the camera, so a
          // light offset onto -Z and to one side keys his camera-facing surface directly instead of relying on
          // ceiling spill from above (root cause of the round-2 flat-black read). Not inside any sealed mesh --
          // sits clear in front of his torso/head, checked live at all three test distances.
          if (!dark) {
            const monsterLight = new THREE.PointLight(0xcfe0ff, .65, 6, 2);
            monsterLight.position.set(0.6, 1.5, -2.2); g.add(monsterLight);
          }
          if (!dark) {
            const jacket = new THREE.MeshStandardMaterial({ color: 0x202c3e, roughness: .92 }); g.traverse(o => { if (o.isMesh && o.material === suitMat) o.material = jacket; });
            part(new THREE.BoxGeometry(.18, .38, .03), new THREE.MeshStandardMaterial({ color: 0xece7dc }), 0, SPINE * 0.62, 0.115, torso);   // shirt
            const tie = part(new THREE.ConeGeometry(.045, .28, 3), new THREE.MeshStandardMaterial({ color: 0x923b46 }), 0, SPINE * 0.56, 0.13, torso); tie.rotation.z = Math.PI;
            g.name = 'suited-office-boss';
          } else g.name = 'school-monster';
          g.visible = false; levelGroup.add(g); return g;
        }
        const ghost = { active: false, from: new THREE.Vector3(), to: new THREE.Vector3(), t0: 0, dur: 4000, seen: false };
        let hideTimer = null;   // found live while testing FIX 1: a page-pickup haunt starting within 500ms of
        // the PREVIOUS haunt's own end left that old haunt's hide callback pending, so it fired mid-way through
        // the new one and hid the monster early -- the centrepiece vanishing right when he's meant to land.
        function haunt(from, to, dur) {
          if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
          ghost.active = true; ghost.from.copy(from); ghost.to.copy(to); ghost.t0 = performance.now(); ghost.dur = dur;
          monster.visible = true; monster.position.copy(from);
          if (!ghost.seen) { ghost.seen = true; announce("Something is standing at the end of the hall."); }
        }
        // ---- ambient re-haunts (OFFICE ONLY since 2026-10-03): escalate per page found -- more frequent, closer, and
        // quicker to relocate as n climbs. haunt() just slides him between two authored points. The dark school no
        // longer uses this at all: a relocation would teleport him in front of the dog, and he now chases (see CHASE_SPEED).
        const monsterVec = new THREE.Vector3();
        let staticIntensity = 0, caught = false, ambientTimer = null;
        // 0901: the creep (the Slender loop) and the touch-range kill. creep tracks its own "watched" clock
        // (2s dead-on hides him, same as a normal haunt end); monsterVisibleAt/monsterWasVisible track how long
        // he's been continuously visible so a touch-range catch can never fire on the very frame he appears.
        const creep = { active: false, watchedMs: 0 };
        const CREEP_SPEED = 0.45;   // walk speed is 2.5 -- any player who moves gets away
        let monsterVisibleAt = 0, monsterWasVisible = false;
        // 0905: public mode's dialogue lines, picked and held for a few seconds at a time (see the frame loop).
        const DEADLINE_LINES = [
          "The numbers are due Thursday. Nobody has started.",
          "Did you get the memo about Friday? There is no memo yet. There will be.",
          "He needs that email sent on. He will not say to who.",
          "The deadline moved up again. It always moves up.",
          "Someone must own this by tonight. They are picking who.",
          "The meeting about the meeting starts in five minutes."
        ];
        // 2026-10-04 (Ian): in the dark school the crawler mutters school stressors, not office ones.
        const SCHOOL_LINES = [
          "The test is today. You did not know about a test.",
          "Everyone else got the reading. You did not.",
          "The group project is due. The group has not met.",
          "Your locker code is wrong. It worked yesterday.",
          "Pick a partner. Everyone already picked.",
          "The bell rang. Nobody told you which room.",
          "The permission slip was due Monday. It is still in your bag.",
          "They are reading grades out loud. Yours is next."
        ];
        let talkLine = "", talkPickedAt = 0;
        // Capture is guarded once for both monster contact and static overload.
        function doCapture() {
          if (caught || transitioning) return;
          if (ENDLESS && !damageOk(performance.now())) return;   // the one eligibility check, at application time (locker states, protection)
          caught = true;
          schoolClear();
          burstEl.classList.remove('go'); void burstEl.offsetWidth; burstEl.classList.add('go');
          monster.visible = false; ghost.active = false; creep.active = false;
          if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
          liveVal = 0; staticIntensity = 0; paintMeter();
          if (ENDLESS) { endlessCapture(); return; }   // a heart, never the story's death branch
          if (MODE === 'public' && losePaperHeart(state)) {
            save(); paintHearts(); stopInput();
            const exhausted = state.lives === 0;
            const death = document.createElement('section'); death.className = 'school-death';
            death.setAttribute('role', 'dialog'); death.setAttribute('aria-modal', 'true');
            death.setAttribute('aria-label', exhausted ? 'No paper hearts left' : 'He found you');
            death.innerHTML = '<h2>' + (exhausted ? 'YOUR LAST HEART TORE.' : 'HE FOUND YOU.') + '</h2><p>' +
              (exhausted ? 'The dream is over. Start a new one with three fresh paper hearts. Your office pages are saved.' :
              'One paper heart tore. ' + state.lives + ' left. Go back to the office and enter the break room again. Your pages are saved.') +
              '</p><button type="button">' + (exhausted ? 'Start over, back to the office' : 'Return to the office') + '</button>';
            viewport.append(death); cc.dataset.caught = 'true';
            ctx.on(death, 'pointerdown', e => e.stopPropagation());
            ctx.on(death, 'keydown', e => e.stopPropagation());
            ctx.on(death.querySelector('button'), 'click', () => {
              if (exhausted) restartDream(state);
              death.remove(); delete cc.dataset.caught; returnToOffice();
              announce('Back in the office. Your pages are saved. Enter the break room to try again.');
            });
            announce(death.textContent); death.querySelector('button').focus();
          } else {
            announce('Caught. Pages already found are still found.');
            ctx.timeout(() => { player.x = 1; player.z = 0; player.yaw = -Math.PI / 2; player.pitch = 0;
              caught = false; monster.visible = false; monsterWasVisible = false;
              if (LEVELS[state.level].handAuthored) respawnChaser(performance.now()); }, 700);
          }
        }
        function scheduleAmbient() {
          if (LEVELS[state.level].handAuthored) return;   // 2026-10-03: the dark school's monster chases; no haunt relocations
          const n = state.found[state.level].filter(Boolean).length;
          // 0905: "every hallway needs to get crazier" also means the monster gets bolder, deeper in -- shorter
          // waits and quicker haunts as `crazy` climbs (live only; crazy is 0 for public and live's own level 0).
          const crazyLvl = LEVELS[state.level].crazy || 0;
          const wait = Math.max(1800, (8500 - n * 2000) - crazyLvl * 1800) + rnd() * 2500;
          ambientTimer = ctx.timeout(() => {
            if (hunting() && !transitioning && state.dreamPhase !== "done" && !ghost.active && !creep.active && !caught) {
              // Haunt anchors, authored per area (corridor centrelines, never inside a wall) -- replaces the
              // single-corridor aheadX/side math, which assumed one straight hallway and would place him inside
              // a branch's own wall (or off in empty space) now that the school has branches (0901 expansion).
              const area = areaAt(player.x, player.z);
              const pool = area ? area.anchors : MAIN_ANCHORS;
              const far = pool.filter(a => Math.hypot(a[0] - player.x, a[1] - player.z) > 3);
              const near = pool.filter(a => Math.hypot(a[0] - player.x, a[1] - player.z) > 1.6);   // keeps the "to" point clear of touch range on frame one
              const fromPool = far.length ? far : pool, toPool = near.length ? near : pool;
              const from = fromPool[Math.floor(rnd() * fromPool.length)], to = toPool[Math.floor(rnd() * toPool.length)];
              haunt(new THREE.Vector3(from[0], 0, from[1]), new THREE.Vector3(to[0], 0, to[1]), Math.max(1600, 4600 - n * 500 - crazyLvl * 900));
            }
            scheduleAmbient();
          }, wait);
        }

        // buildLevel's second half: a fresh monster, this level's own end door (named for its own next level,
        // or a dead end on the third), the player back at spawn, an opening haunt tease scaled to this level's
        // own corridor length, and the ambient loop started. Split from buildLevel itself (closed in the
        // previous part) only because it must come after scheduleAmbient is defined; every call site below
        // calls buildLevel(idx) immediately followed by buildLevelTail(idx).
        function buildLevelTail(idx) {
          monster = buildMonster();
          if (MODE === 'public' && idx === 0) {
            // 2026-10-03: the office -> break room door is a real door now (Ian: "an actual door that is closed and
            // then opens"). Wall fills each side of a 1.0 opening, a dark-wood frame, a hinged leaf, a plaque above.
            // The leaf is hinged on its +z edge (z=+0.5) and swings toward +x, AWAY from the dog, by rotation.y going
            // 0 -> -1.9; the doorway's own collide rect (the only thing the old slab contributed) is removed on open.
            const sideA = wallBox(DOOR_X, -0.9, 0.3, 0.8), sideB = wallBox(DOOR_X, 0.9, 0.3, 0.8);
            const wood = new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 0.8 });
            const solid = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || levelGroup).add(m); return m; };
            for (const z of [-0.56, 0.56]) solid(new THREE.BoxGeometry(0.34, 2.26, 0.12), wood, DOOR_X, 1.13, z);   // jambs
            solid(new THREE.BoxGeometry(0.34, 0.12, 1.24), wood, DOOR_X, 2.26, 0);   // lintel
            solid(new THREE.BoxGeometry(0.3, 0.28, 1.0), sideA.material, DOOR_X, 2.46, 0);   // wall above the lintel
            doorLeaf = new THREE.Group(); doorLeaf.name = 'break-room-door'; doorLeaf.position.set(DOOR_X, 0, 0.5); levelGroup.add(doorLeaf);
            solid(new THREE.BoxGeometry(0.07, 2.2, 1.0), new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.75 }), 0, 1.1, -0.5, doorLeaf);
            solid(new THREE.BoxGeometry(0.09, 0.34, 0.36), new THREE.MeshStandardMaterial({ color: 0xcfe3e6, roughness: 0.3, transparent: true, opacity: 0.65 }), 0, 1.6, -0.5, doorLeaf);   // frosted pane
            const brass = new THREE.MeshStandardMaterial({ color: 0xb08d3c, roughness: 0.35, metalness: 0.7 });
            for (const sx of [-0.06, 0.06]) solid(new THREE.SphereGeometry(0.045, 10, 8), brass, sx, 1.05, -0.88, doorLeaf);   // knob, both faces
            doorPlaque = solid(new THREE.PlaneGeometry(0.7, 0.26), new THREE.MeshBasicMaterial({ map: signTexture("BREAK ROOM", "STAFF ONLY") }), DOOR_X - 0.155, 2.46, 0);
            doorPlaque.rotation.y = -Math.PI / 2; doorMesh = null;
            collideRects.push({ x0: DOOR_X - 0.15, x1: DOOR_X + 0.15, z0: -0.5, z1: 0.5 });
            doorRectIdx = collideRects.length - 1;
          } else {
          doorMesh = wallBox(DOOR_X, 0, 0.3, ENDLESS ? ES.door[3] : 2.6, new THREE.MeshStandardMaterial({ map: signTexture("LOCKED", LEVELS[idx].doorLabel || "END OF THE LINE"), roughness: 0.7, metalness: 0.15 }));
          doorRectIdx = collideRects.length - 1;
          }
          doorSeen = false;
          if (MODE === 'public' && idx === 1) {
            const end = DOOR_X + 6;
            wallBox(DOOR_X + 3, -1.35, 6, .3);
            wallBox(DOOR_X + 3, 1.35, 6, .3);
            wallBox(end, 0, .3, 3);
            const desk = buildDesk('THE FINAL PAGES', 'WAKE UP');
            desk.position.set(end - 1, 0, 0); levelGroup.add(desk);
            collideRects.push({x0:end-1.45,x1:end-.55,z0:-.34,z1:.34});
            finalPages = new THREE.Group(); finalPages.name = 'school-final-pages';
            for (let i = 0; i < 3; i++) {
              const page = new THREE.Mesh(new THREE.PlaneGeometry(.5, .38), new THREE.MeshStandardMaterial({map:signTexture('WAKE UP', 'MOM IS WAITING'), side:THREE.DoubleSide, roughness:1,emissive:0xefdcb0,emissiveIntensity:.3}));
              page.rotation.set(-.12,-Math.PI / 2,(i - 1) * .12);
              page.position.set((i - 1) * .025, .91 + i * .025, (i - 1) * .05); finalPages.add(page);
            }
            finalPages.position.set(end - 1.3, 0, 0); levelGroup.add(finalPages);
            const light = new THREE.PointLight(0xffdfa2, .8, 4, 2);
            light.position.set(end - 1.6, 1.7, 0); levelGroup.add(light);
          }
          player.x = 1.0; player.z = 0; player.yaw = -Math.PI / 2; player.pitch = 0;
          if (!ENDLESS && MODE==="public" && LEVELS[idx].handAuthored)schoolBuild();
          if (ENDLESS) { workBuild();protect(); scare.step(player.x, player.z, true); }
          // 2026-10-03: in the dark school this opener is the monster's ONLY introduction now (no ambient haunts follow
          // it), so if the dog is still on the wake screen when it fires it waits, rather than being skipped as before.
          (function () { const dx = DOOR_X, builtLevel = levelGroup, dark = !!LEVELS[idx].handAuthored; const opener = () => {
            if (builtLevel !== levelGroup || caught || state.dreamPhase === 'done') return;
            if (transitioning || appPaused) { if (dark) ctx.timeout(opener, 500); return; }
            haunt(new THREE.Vector3(dx - 2, 0, 0), new THREE.Vector3(dx - 8, 0, 0), 6000);
          }; ctx.timeout(opener, 3200); })();
          scheduleAmbient();
          collectingLevel = false;
        }

        // ---- player: low, at dog height
        const EYE_H = 0.38, R = 0.28, SPEED = 2.5;
        const player = { x: 1.0, z: 0, yaw: -Math.PI / 2, pitch: 0 };

        // ---- 2026-10-03: the dark school's monster CHASES. Ian: "he doesn't run around right -- he should move
        // slower, like at 25% speed, but be chasing the character in the dark." This replaces, for handAuthored
        // levels only, the old haunt-slide-then-creep loop (and the "no pathfinding chase" canon that went with it).
        // After his opening appearance (the 3.2s haunt in buildLevelTail) he is always present and walks straight at
        // the dog at CHASE_SPEED, quarter of walking speed and unaffected by sprint, with the same per-axis wall slide
        // the player gets. There is still no pathfinder, so the school's branches can strand him: if he makes < 0.15u
        // in 2.5s while the dog is > 4u away and he is NOT on screen, he is quietly re-seated at an anchor behind the
        // dog. Watched dead-on he freezes (head up, staring); every 2.5-5s, unwatched, he stops to sniff. The office
        // keeps ghost/creep/haunt untouched: the suited boss talks instead of killing.
        const CHASE_SPEED = SPEED * 0.25;
        const chase = { active: false, speed: CHASE_SPEED, stuckFor: 0, winT: 0, winMoved: 0, phase: 0, sniffing: false, sniffT0: 0, sniffDur: 0,
          nextSniffAt: 0, yaw: 0, hy: 0, hp: 0.3, dip: 0, px: 0, pz: 0, sway: 0, contact: false };
        function resetChase() { Object.assign(chase, { active: false, stuckFor: 0, winT: 0, winMoved: 0, phase: 0, sniffing: false, nextSniffAt: 0, hy: 0, hp: 0.3, dip: 0, sway: 0 }); }
        function startChase(now) { chase.active = true; chase.stuckFor = 0; chase.winT = 0; chase.winMoved = 0; chase.sniffing = false; chase.yaw = Math.atan2(player.x - monster.position.x, player.z - monster.position.z); chase.nextSniffAt = now + 2500 + rnd() * 2500; chase.px = monster.position.x; chase.pz = monster.position.z; }
        // his own, smaller circle than the dog's R; the office box does not apply in the school
        function monsterBlocked(x, z) { const MR = 0.32; for (const w of collideRects) { const p = nearestOnRect(x, z, w); const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz < MR * MR) return true; } return false; }
        // quiet re-seat: an anchor 3-8u from the dog and as far behind her facing as the pool allows
        function relocateMonster(minD, maxD) {
          const area = areaAt(player.x, player.z), pool = area ? area.anchors : MAIN_ANCHORS;
          const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
          let best = null, bestDot = 9;
          for (const a of pool) {
            const d = Math.hypot(a[0] - player.x, a[1] - player.z); if (d < minD || d > maxD) continue;
            const dot = (fx * (a[0] - player.x) + fz * (a[1] - player.z)) / d;
            if (dot < bestDot) { bestDot = dot; best = a; }
          }
          if (!best) return false;
          monster.position.set(best[0], 0, best[1]); chase.px = best[0]; chase.pz = best[1]; chase.winT = 0; chase.winMoved = 0; chase.stuckFor = 0;
          return true;
        }
        function tickChase(now, dt, centered, onscreen) {
          const c = chase, mp = monster.position;
          const signal=SH.pursuit(school,mp);
          if(signal){
            c.sniffing=false;
            if(signal.hold)return;
            if(signal.alert)c.nextSniffAt=Math.max(c.nextSniffAt,now+350);
          }
          const goal = ENDLESS ? (lockerGoal()||work?.goal) : signal?.x!=null?signal:null;
          if(ENDLESS&&work?.active&&run.encounters.kind==='alert'){
            c.sniffing=false;c.nextSniffAt=Math.max(c.nextSniffAt,now+350);
          }
          if(goal?.decoy)c.sniffing=false;   // a locker encounter (or a hidden dog) steers him; the dog is not a target then
          if (goal) centered = false;                   // watching through the slit never freezes a committed inspection/pass
          if (goal && goal.hold) { if (!goal.patrol) lockerInspect(now, dt); else c.sniffing = false; return; }
          if (centered) {   // watched dead-on: he freezes and stares (pose is held by poseCrawl)
            c.sniffing = false; if (c.nextSniffAt < now + 600) c.nextSniffAt = now + 600; return;
          }
          if (c.sniffing) { if (now - c.sniffT0 >= c.sniffDur) { c.sniffing = false; c.nextSniffAt = now + 2500 + rnd() * 2500; } return; }
          if (!goal && now >= c.nextSniffAt) {
            c.sniffing = true; c.sniffT0 = now; c.sniffDur = 700 + rnd() * 400;
            sniffSound(Math.max(-1, Math.min(1, monsterVec.x)), Math.hypot(mp.x - player.x, mp.z - player.z));
            return;
          }
          const cdx = (goal ? goal.x : player.x) - mp.x, cdz = (goal ? goal.z : player.z) - mp.z, cd = Math.hypot(cdx, cdz) || 1;
          if (!goal && cd < 0.45) return;
          const step = c.speed * dt, x0 = mp.x, z0 = mp.z;
          if (ENDLESS) { endlessMove(mp, step, goal); if (goal&&!goal.decoy) lockerStep([x0, z0], [mp.x, mp.z], dt); }
          else {
          // same per-axis slide as the player: each axis tested against the frame-START position, never chained
          const nx = x0 + cdx / cd * step; if (!monsterBlocked(nx, z0)) mp.x = nx;
          const nz = z0 + cdz / cd * step; if (!monsterBlocked(x0, nz)) mp.z = nz;
          }
          const moved = Math.hypot(mp.x - x0, mp.z - z0);
          const want = moved > 1e-5 ? Math.atan2(mp.x - x0, mp.z - z0) : Math.atan2(cdx, cdz);
          let dy = want - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          c.yaw += dy * (1 - Math.pow(1 - 0.12, dt * 60)); monster.rotation.set(0, c.yaw, 0);   // set all three: lookAt can leave x/z at pi
          // stuck watchdog, tumbling 2.5s windows of ATTEMPTED travel (sniff and stare time does not count)
          c.winT += dt; c.winMoved += moved;
          if (c.winT >= 2.5) {
            const stuck = c.winMoved < 0.15; c.stuckFor = stuck ? c.stuckFor + c.winT : 0;
            if (stuck && cd > 4 && !onscreen && !goal) relocateMonster(3, 8);   // an encounter never teleports him (its own watchdog re-plans)
            c.winT = 0; c.winMoved = 0;
          }
        }
        // poseCrawl animates ON TOP of the pose buildMonster set: alternating opposite limbs (left hand + right
        // knee, then the swap), one full cycle per 0.9u travelled so the hands do not skate; a little roll for
        // weight; the sniff dips the head and swings it twice; the head otherwise tracks the dog softly (lerp 0.08);
        // watched dead-on, the limbs hold and the head comes up.
        function poseCrawl(now, dt, centered) {
          const c = chase, R = monster.userData.rig, rest = monster.userData.rest;
          const mv = Math.hypot(monster.position.x - c.px, monster.position.z - c.pz); c.px = monster.position.x; c.pz = monster.position.z;
          const moved = mv < 0.6 ? mv : 0;   // a relocation teleport is not a stride
          if (moved > 1e-5 && !centered) {
            const half0 = Math.floor(c.phase / Math.PI);
            c.phase += moved / 0.9 * Math.PI * 2;
            if (ENDLESS && Math.floor(c.phase / Math.PI) !== half0) creatureStep(Math.hypot(monster.position.x - player.x, monster.position.z - player.z));   // one padded step per half stride
            const s = Math.sin(c.phase), k = Math.cos(c.phase);
            R.armL.upper.rotation.x = rest.armU - 0.35 * s; R.armR.upper.rotation.x = rest.armU + 0.35 * s;
            R.legR.upper.rotation.x = rest.legU - 0.35 * s; R.legL.upper.rotation.x = rest.legU + 0.35 * s;
            R.armL.lower.rotation.x = rest.armL - 0.2 * k; R.armR.lower.rotation.x = rest.armL + 0.2 * k;
            R.legR.lower.rotation.x = rest.legL - 0.2 * k; R.legL.lower.rotation.x = rest.legL + 0.2 * k;
            c.sway = Math.sin(c.phase) * 0.04;
          }
          const pdx = player.x - monster.position.x, pdz = player.z - monster.position.z, pd = Math.hypot(pdx, pdz);
          const insp = ENDLESS && inspectSince > 0;   // the locker inspection pose: head up at the slit, nosing side to side, short dips
          c.dip += ((insp ? (Math.sin((now - inspectSince) / 190) > 0.55 ? 0.2 : 0.08) : c.sniffing ? 1 : 0) - c.dip) * (1 - Math.pow(0.8, dt * 60));
          if (insp) { const u = (now - inspectSince) / 1000; c.hy = 0.28 * Math.sin(u * 2.7); c.hp = rest.headP - 0.22 + 0.06 * Math.sin(u * 5.1); }
          else if (c.sniffing) {   // two side-to-side swings inside the pause
            const u = Math.min(1, (now - c.sniffT0) / c.sniffDur);
            c.hy = 0.3 * Math.sin(u * Math.PI * 4); c.hp = rest.headP;
          } else {
            let rel = c.active ? Math.atan2(pdx, pdz) - c.yaw : 0; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
            const tp = centered ? -0.12 : 0.15 + Math.atan2(0.19, Math.max(pd, 0.5)), k = 1 - Math.pow(1 - 0.08, dt * 60);
            c.hy += (Math.max(-1, Math.min(1, rel)) - c.hy) * k; c.hp += (tp - c.hp) * k;
          }
          R.head.rotation.y = c.hy; R.head.rotation.x = c.hp + 0.6 * c.dip;
          if (ENDLESS) R.jaw.position.y = -0.14 - (now < gnashUntil ? 0.035 * Math.abs(Math.sin(now / 42)) : 0);   // the locker gnash: teeth chatter where the slit can see them
          R.torso.rotation.z = c.sway;
          monster.userData.layout(c.dip);
        }
        // live-mode capture respawns the dog at the start; he comes back too, far down the hall, still hunting
        function respawnChaser(now) {
          let best = MAIN_ANCHORS[0], bd = -1;
          for (const a of MAIN_ANCHORS) { const d = Math.hypot(a[0] - player.x, a[1] - player.z); if (d > bd) { bd = d; best = a; } }
          monster.position.set(best[0], 0, best[1]); monster.visible = true; monsterWasVisible = false; startChase(now);
        }

        // ---- LOBBY (opening public office only): optional, repeatable, cosmetic actions beside the three real reports.
        // No new stamina/speed rules, no fourth report, and nothing here is created per activation: one button, one
        // toast, one cup, one stamp decal per desk. Listeners go through ctx so unmount releases them.
        const lobbySheet = document.createElement("style");
        lobbySheet.textContent = ".cc-use{position:absolute;right:8px;bottom:80px;z-index:8;min-height:44px;min-width:76px;padding:6px 8px;font:700 11px 'Anton',sans-serif;letter-spacing:.04em;background:#c9ff59;color:#1a1200;border:2px solid #241a0e;box-shadow:2px 2px 0 #241a0e;cursor:pointer}.cc-use:focus-visible{outline:3px solid #c0135a;outline-offset:2px}" +
          ".cc-lobby-line{position:absolute;left:50%;bottom:38%;transform:translateX(-50%);z-index:9;max-width:84%;padding:8px 12px;text-align:center;font:700 14px/1.3 Georgia,serif;color:#241a0e;background:#e7dcc2;border:2px solid #241a0e;box-shadow:3px 3px 0 #000;pointer-events:none;opacity:0;transition:opacity .2s}.cc-lobby-line.show{opacity:1}" +
          ".cc-lobby-fx{position:absolute;left:50%;top:44%;z-index:9;transform:translate(-50%,-50%);pointer-events:none;opacity:0;font:900 64px/1 Georgia,serif}.cc-lobby-fx.cup{font-size:84px}.cc-lobby-fx.stamp{color:#b3122f;border:6px solid #b3122f;padding:2px 14px;font-size:34px;letter-spacing:.08em;background:#fff6dccc}" +
          "";
        cc.prepend(lobbySheet);
        const useBtn = document.createElement("button"); useBtn.type = "button"; useBtn.className = "cc-use"; useBtn.hidden = true; viewport.append(useBtn);
        const lobbyLine = document.createElement("div"); lobbyLine.className = "cc-lobby-line"; lobbyLine.setAttribute("aria-hidden", "true"); viewport.append(lobbyLine);
        const lobbyFx = document.createElement("div"); lobbyFx.className = "cc-lobby-fx"; lobbyFx.setAttribute("aria-hidden", "true"); viewport.append(lobbyFx);
        const lobbyDecals = new Map();
        let lobbyCoffee = [], lobbyDesks = [], lobbyTarget = null, lobbyBusy = 0, lobbyLineTimer = 0;
        function lobbyIndex() {   // rebuilt with the level: the props and desks of THIS scene, no more
          lobbyDecals.clear();
          lobbyCoffee = levelGroup.children.filter(g => g.userData.prop === "coffee");
          lobbyDesks = [...levelGroup.children.filter(g => g.userData.prop === "desk"), ...DESKS.map((d, i) => Object.assign(d, { userData: { ...d.userData, prop: "report-desk", idx: i } }))];
        }
        function lobbySay(text) {
          lobbyLine.textContent = text; lobbyLine.classList.add("show"); announce(text);
          if (lobbyLineTimer) clearTimeout(lobbyLineTimer);
          lobbyLineTimer = ctx.timeout(() => { lobbyLine.classList.remove("show"); lobbyLineTimer = 0; }, 2600);
        }
        function lobbyFlash(cls, text) {   // Web Animations restart cleanly on repeat; reduced motion gets a plain fade
          lobbyFx.className = "cc-lobby-fx " + cls; lobbyFx.textContent = text;
          lobbyFx.getAnimations().forEach(a => a.cancel());
          const at = (o, y, sc) => ({ opacity: o, transform: "translate(-50%," + y + "%) scale(" + sc + ") rotate(-8deg)" });
          lobbyFx.animate(REDUCED ? [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }] : [at(0, -30, 1.6), { ...at(1, -50, 1), offset: .15 }, { ...at(1, -50, 1), offset: .75 }, at(0, -70, 1)], { duration: 1100, fill: "none" });
        }
        function lobbyBlocked(ax, az, bx, bz, skip) {   // same wall rule as pickups: a prop behind a wall cannot be used
          for (const w of collideRects) {
            if (skip && bx >= w.x0 - .05 && bx <= w.x1 + .05 && bz >= w.z0 - .05 && bz <= w.z1 + .05) continue;
            let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; let hit = true;
            for (const [p, d, lo, hi] of [[ax, dx, w.x0, w.x1], [az, dz, w.z0, w.z1]]) {
              if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { hit = false; break; } continue; }
              let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { hit = false; break; }
            }
            if (hit) return true;
          }
          return false;
        }
        // Layered ink on small sheets. Each texture, mesh and material lives under
        // levelGroup and goes through disposeLevel. No canvas work in the loop.
        function inkCard(width,height,draw) {
          const c=document.createElement('canvas'); c.width=width;c.height=height;
          const x=c.getContext('2d'); x.lineCap=x.lineJoin='round';
          draw(x);
          const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
          return new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.02});
        }
        function card(group,mat,w,h,x,y,z,angle=0){
          const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
          m.rotation.y=angle;m.position.set(x,y,z);group.add(m);return m;
        }
        function strokeInk(g,color,w,...xy) {
          g.beginPath();g.strokeStyle=color;g.lineWidth=w;
          for(let i=0;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);g.stroke();
        }
        function inkOval(g,color,x,y,w,h,angle=0) {
          g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);g.fillStyle=color;g.fill();
        }
        function crawlerInk(g) {
          // An erased school photograph, overprinted with too many hands.
          const umber='#1c1015',coal='#09070a',bone='#ffe0af';
          for(let side of [-1,1]){
            g.save();g.translate(128,0);g.scale(side,1);
            for(let i=0;i<3;i++){
              const a=32+i*18,b=36+i*13,y=96-i*15;
              strokeInk(g,umber,11,10,62,a,b,a+30,y-8,a+38,y);
              strokeInk(g,coal,7,10,63,a,b+2,a+30,y-6,a+38,y);
              for(let j=0;j<4;j++)strokeInk(g,coal,3,a+35,y-5+j*2,a+42+j*2,y+2,a+46+j*2,y+10-j*5);
            }
            g.restore();
          }
          inkOval(g,coal,126,58,37,43,-.12);
          inkOval(g,'#796050',128,57,27,38,.13);
          for(let i=0;i<18;i++)strokeInk(g,'#2d1e23',1.4,105+i*2,23,121+i*1.5,53);
          inkOval(g,coal,117,52,12,10,-.38);inkOval(g,coal,142,47,10,14,.31);
          inkOval(g,bone,118,52,2.5,3);inkOval(g,bone,143,47,2,2);
          inkOval(g,coal,130,80,19,24,-.1);
          for(let i=0;i<8;i++)strokeInk(g,'#d0a683',2,117+3.5*i,65,120+2.9*i,72+5*Math.sin(i*3.9));
          for(let i=0;i<5;i++)strokeInk(g,umber,1.7,120+i*5,91,116+i*5,114-8*Math.cos(i*2.5));
        }
        function handInk(g){
          inkOval(g,'#761c0d',64,87,30,32,-.22);
          for(let i=0;i<5;i++){
            const start=29+i*16,end=14+i*22,tip=7+(i-2)**2*8;
            strokeInk(g,'#86261d',10,start,82,start-3,55,end,tip);
            strokeInk(g,'#d69478',1.8,start+3,70,start,53,end+3,tip+1);
            strokeInk(g,'#552024',1.8,start+4,87,start+11,115+7*Math.cos(i*4));
          }
          strokeInk(g,'#da9c80',2,43,84,53,78,74,74);
        }
        function schoolNote(title,detail,emblem) {
          return inkCard(256,176,g=>{
            g.fillStyle='#d4be93';g.fillRect(5,4,246,165);
            for(let i=0;i<16;i++)strokeInk(g,'#998166',.8,9,14+i*10,248,13+i*10);
            for(let i=0;i<80;i++)strokeInk(g,'#60432e',1.6,7+(i*73)%240,i%2?165:7,10+(i*73)%239,i%2?169-i%9:10+i%5);
            g.fillStyle='#41151a';g.textAlign='center';g.font='900 26px Georgia';g.fillText(title,128,37,226);
            g.font='900 19px sans-serif';g.fillText(detail,128,148,224);
            if(emblem==='bell'){
              // A palm with an ear pressed into the ink.
              g.save();g.translate(90,34);g.scale(.56,.70);handInk(g);g.restore();
              inkOval(g,'#290f0e',127,93,10,15,.2);inkOval(g,'#ce9d71',127,91,6,9,.2);
              for(let side of [-1,1])for(let i=0;i<3;i++){
                const x=128+side*(42+i*18);
                strokeInk(g,'#581214',3,x,53,x+side*9,77,x,111);
              }
            }else if(emblem==='panel'){
              for(const center of [78,178]){
                inkOval(g,'#5f3227',center,84,39,22,-.1);
                inkOval(g,'#f5d9ad',center,85,33,14,-.1);
                inkOval(g,'#251012',center+2,85,13,15);inkOval(g,'#ffeed1',center+5,81,3,3);
                for(let j=0;j<6;j++)strokeInk(g,'#6c1617',2,center-20+j*8,100,center-24+j*8,110+11*Math.sin(j*4));
              }
              strokeInk(g,'#8b1218',8,40,115,213,53);
            }
            else{
              strokeInk(g,'#6d191d',8,52,104,124,58,190,104,159,100,169,80);
              strokeInk(g,'#211416',6,85,82,91,118,166,118,171,90);
              for(let j=0;j<4;j++)inkOval(g,'#211416',108+j*14,93+Math.sin(j*7)*8,5,8);
            }
          });
        }
        function mountedProp(p){
          const g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=p.yaw;
          g.name='cc-'+p.kind;levelGroup.add(g);return g;
        }
        let school=null,schoolArt=null;
        function schoolBuild() {
          school=SH.createSchool(AREAS,collideRects,DOOR_X);
          const [bell,panel,drawing]=SH.STATIONS.map(mountedProp);
          const dark=new THREE.MeshBasicMaterial({color:0x3f2520});
          const brass=new THREE.MeshBasicMaterial({color:0xc89e51});
          const solid=(g,geo,mat,x,y,z)=>{
            const part=new THREE.Mesh(geo,mat);part.position.set(x,y,z);g.add(part);return part;
          };
          const box=(g,w,h,d,mat,x,y,z)=>solid(g,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
          card(bell,schoolNote('OFFICE BELL','IT FOLLOWS SOUND','bell'),.70,.48,0,.93,0);
          box(bell,.56,.045,.28,caseMat,0,.37,.03);
          box(bell,.36,.05,.24,dark,0,.42,.04);
          const dome=solid(bell,new THREE.SphereGeometry(.16,14,8,0,Math.PI*2,0,Math.PI/2),brass,0,.45,.04);
          solid(bell,new THREE.CylinderGeometry(.063,.035,.055,10),dark,0,.62,.04);
          // A shallow folding desk. The lid pivots up to uncover the chalk.
          box(panel,1.02,.06,.28,caseMat,0,.53,0);
          for(const side of [-1,1])box(panel,.06,.54,.12,caseMat,side*.44,.27,.01);
          card(panel,schoolNote('DON’T LOOK','FOUR SECONDS','panel'),.86,.59,0,.87,.013);
          const hinge=new THREE.Group();hinge.position.set(0,1.20,.03);panel.add(hinge);
          box(hinge,.94,.63,.03,caseMat,0,-.321,0);
          const glass=new THREE.MeshBasicMaterial({color:0x807b73});
          box(hinge,.86,.53,.025,glass,0,-.31,.027);
          const ink=inkCard(256,128,crawlerInk);
          const reflection=card(hinge,ink,.73,.41,0,-.325,.047);
          card(hinge,inkCard(256,128,g=>{
            for(const [x,y] of [[33,9],[116,0],[219,101],[242,22],[95,127]])
              strokeInk(g,'#f0e4c7',1.6,128,58,141+(x-128)*.27,67+(y-58)*.53,x,y);
            strokeInk(g,'#4a1412',4,12,106,106,98,155,109,240,82);
          }),.84,.53,0,-.31,.051);
          const under=card(panel,ink,.84,.42,0,.23,.04);
          // The child's map answers the beam. Marks only appear on swept,
          // walkable segments. They stop at walls and never promise immunity.
          card(drawing,schoolNote('WAY TO THE DOOR','LIGHT SHOWS THE WAY','house'),.94,.65,0,.78,0);
          const stain=inkCard(256,128,g=>{
            // Small chalk figures reach out of the doorway when illuminated.
            for(let i=0;i<3;i++){
              const x=82+i*44,h=[46,20,37][i],r=10+i;
              strokeInk(g,'#250e0e',7,x,h+8,x,95,x+9,117);
              strokeInk(g,'#250e0e',5,x,94,x-12,115);
              strokeInk(g,'#571313',5,x-23,h+1,x,h+29,x+21,h+2);
              inkOval(g,'#260c0b',x,h,r,13);
              inkOval(g,'#e7bc85',x-3,h,1.5,2);inkOval(g,'#e7bc85',x+3,h,1.5,2);
            }
            for(const x of [42,206])for(let j=0;j<5;j++)strokeInk(g,'#752020',2,x-10+j*4,42,x-14+j*5,71,x-13+j*4,95-j*4);
          });
          const bruise=card(drawing,stain,.78,.34,0,.775,.016);
          const trail=new THREE.Group();levelGroup.add(trail);trail.visible=false;
          const arrow=inkCard(128,128,g=>{
            strokeInk(g,'#a6482b',19,17,70,63,22,111,70);
            strokeInk(g,'#ffdd8f',10,17,70,63,22,111,70);
            strokeInk(g,'#ffdd8f',9,64,23,64,107);
          });
          const route=school.route||[];
          for(let i=1;i<route.length;i++){
            const [x,z]=route[i-1],dx=route[i][0]-x,dz=route[i][1]-z,n=Math.ceil(Math.hypot(dx,dz)/1.18);
            for(let j=0;j<n;j++){
              const a=card(trail,arrow,.48,.48,x+dx*j/n,.009,z+dz*j/n);
              a.rotation.set(-Math.PI/2,0,Math.atan2(-dx,-dz));
            }
          }
          const print=inkCard(128,128,handInk);
          const prints=school.doors.map(d=>Array.from({length:5},(_,i)=>{
            const m=card(levelGroup,print,.31,.37,d.x+(i%2?.18:-.18),.008,(3.32-.45*i)*d.side);
            m.rotation.set(-Math.PI/2,0,(d.side<0?Math.PI:0)+(i%2?.34:-.18));m.visible=false;
            return m;
          }));
          schoolArt={bell,panel,drawing,dome,hinge,reflection,under,bruise,trail,prints,lag:0,ink,arrow};
        }
        const encounterLine=byId('ccEncounter');
        function contextLine(message=''){
          if(encounterLine.textContent!==message)encounterLine.textContent=message;
        }
        function schoolClear() {
          if(!school)return;
          school=schoolArt=null;contextLine();cueLeft=0;captionEl.textContent='';
          useBtn.hidden=true;useBtn.disabled=false;delete cc.dataset.decision;
        }
        function canDecide(){
          if(!hunting()||transitioning||roomCut||caught||scareShowing||document.hidden||
             deskRead.phase!=='idle'||cc.hasAttribute('data-reading')||Math.hypot(player.x-DOOR_X,player.z)<2.5)return false;
          for(const po of pageObjs)if(po&&Math.hypot(po.sprite.position.x-player.x,po.sprite.position.z-player.z)<1.7)return false;
          return true;
        }
        function canSeeProp(x,z){return !lobbyBlocked(player.x,player.z,x,z,false);}
        function schoolPick(){
          return canDecide()?SH.faceStation(SH.STATIONS,player.x,player.z,-Math.sin(player.yaw),-Math.cos(player.yaw),canSeeProp):null;
        }
        function chooseSchool(){
          const p=schoolPick();
          if(!p||!chase.active||!monster.visible||school.remaining||school.cool[SH.STATIONS.indexOf(p)])return;
          if(p.kind==='drawing'&&!flashOn){
            setFlash(true);
            cue(flashOn?'◇ Ink in the beam. Read it to trace the route.':'◇ Let the battery recover.');return;
          }
          if(!SH.activate(school,p,flashOn,monster.position)){
            cue('◉ No clear path to the bell. Wait for him to turn.');return;
          }
          const msg=p.kind==='bell'?'◉ He follows the bell. Get out of his path.':
            p.kind==='panel'?'▣ The mirror caught him. Move now.':'◇ Follow the arrows. He won’t pause to sniff.';
          cue(msg,3);
          if(!style.quiet&&!quiet()){
            if(p.kind==='bell')musicTone(848,.55,.04);
            else if(p.kind==='panel')doorCreak();
            else noiseBurst(musicAudio.currentTime,.42,'bandpass',920,1,.026,musicAudio.destination);
          }
          schoolPrompt();
        }
        function schoolPrompt(){
          const p=schoolPick();
          const tag=school.kind==='bell'?'◉ Following bell':school.kind==='panel'?'▣ Held still':'◇ Door trail · alert';
          contextLine(school.kind&&canDecide()?tag+' · '+Math.ceil(school.remaining)+'s':'');
          useBtn.hidden=!p;
          cc.toggleAttribute('data-decision',!!p||!!school.kind);
          if(!p)return;
          const wait=school.cool[SH.STATIONS.indexOf(p)]||school.remaining;
          useBtn.disabled=!chase.active||!monster.visible||wait>0;
          const label=p.symbol+' '+(!chase.active||!monster.visible?'Wait for him':wait?'Wait '+Math.ceil(wait)+'s':
            p.kind==='drawing'&&!flashOn?'Shine light':p.title)+' [E]';
          if(useBtn.textContent!==label)useBtn.textContent=label;
        }
        function schoolTick(dt,fx,fz){
          if(!school||!hunting()||document.hidden||caught||transitioning||roomCut||
             deskRead.phase!=='idle'||cc.hasAttribute('data-reading'))return;
          const s=school,a=schoolArt,head=monster.userData.rig?.head;
          SH.tick(s,dt,chase.active&&monster.visible?monster.position:null);
          const near=g=>Math.hypot(g.position.x-player.x,g.position.z-player.z)<8;
          a.bell.visible=near(a.bell);a.panel.visible=near(a.panel);a.drawing.visible=near(a.drawing);
          const target=s.kind==='panel'?-1.43:0;
          a.hinge.rotation.x=REDUCED?target:a.hinge.rotation.x+(target-a.hinge.rotation.x)*Math.min(1,dt*6);
          a.dome.rotation.x=!REDUCED&&s.kind==='bell'?Math.sin(s.clock*14)*.095:0;
          const turn=Math.sin(monster.rotation.y+(head?.rotation.y||0));
          a.lag+=(turn-a.lag)*(1-Math.exp(-dt*2));
          a.reflection.position.x=REDUCED?0:.078*a.lag;
          a.reflection.scale.x=REDUCED?1:.86+.25*Math.abs(turn-a.lag);
          if(a.panel.visible){
            const dx=a.panel.position.x-player.x,dz=a.panel.position.z-player.z;
            const lit=flashOn&&(dx*fx+dz*fz)>.82*Math.hypot(dx,dz)&&canSeeProp(a.panel.position.x,a.panel.position.z);
            const retreat=lit?-.09:.08;
            a.under.position.z=REDUCED?retreat:a.under.position.z+(retreat-a.under.position.z)*Math.min(1,dt*9);
            a.under.scale.y=lit?.46:1;
            a.under.position.x=REDUCED||lit?0:.093*Math.sin(3.2*s.clock);
          }
          a.bruise.visible=flashOn||s.kind==='drawing';a.trail.visible=s.kind==='drawing';
          if(a.trail.visible)a.arrow.opacity=Math.min(1,s.remaining,13-s.remaining);
          for(let i=0;i<s.doors.length;i++){
            const count=SH.visiblePrints(s,s.doors[i]);
            for(let j=0;j<5;j++)a.prints[i][j].visible=j<count;
          }
        }
        function schoolStatus(){
          if(!school)return null;
          const s=school,a=schoolArt;
          return {stations:SH.STATIONS,kind:s.kind,seconds:s.remaining,cool:[...s.cool],goal:SH.pursuit({...s},monster.position),
            route:s.route?.map(p=>[...p]),trail:a.trail.visible,angle:a.hinge.rotation.x,prints:a.prints.map(row=>row.filter(m=>m.visible).length),
            reflection:a.reflection.position.x,crawl:a.under.position.z,beam:flashOn};
        }
        function lobbyPick(lookFx, lookFz) {
          if (!(MODE === "public" && state.level === 0 && deskRead.phase === "idle" && !roomCut && !caught && !transitioning && hunting())) return null;
          let best = null;
          const consider = (kind, x, z, reach, label, obj) => {
            const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz);
            if (d > reach || d < 0.05 || (lookFx * dx + lookFz * dz) / d < 0.25 || lobbyBlocked(player.x, player.z, x, z, true)) return;
            if (!best || d < best.d) best = { kind, x, z, d, label, obj };
          };
          lobbyCoffee.forEach(g => consider("coffee", g.position.x, g.position.z, 1.7, "SIP COFFEE", g));
          lobbyDesks.forEach(g => { if (g.userData.prop === "report-desk" && pageObjs[g.userData.idx]) return; consider("stamp", g.position.x, g.position.z, 1.5, "STAMP FILE", g); });
          if (monster && monster.visible) consider("boss", monster.position.x, monster.position.z, 3.2, "SAY HI", monster);
          return best;
        }
        function lobbyUse() {
          if(ENDLESS){workChoose();return;}
          if(school){chooseSchool();return;}
          const now=performance.now(),t=lobbyPick(-Math.sin(player.yaw),-Math.cos(player.yaw));
          if (!t || now < lobbyBusy) return;
          lobbyBusy = now + 1200;   // one activation per press; holding or double-tapping cannot stack
          startMusic();
          if (t.kind === "coffee") {
            lobbyFlash("cup go", "☕"); lobbySay("Productivity tastes wonderful.");
            if (musicAudio) { musicTone(520, .09, .05); ctx.timeout(() => musicTone(390, .12, .04), 160); ctx.timeout(() => musicTone(330, .16, .035), 340); }
          } else if (t.kind === "stamp") {
            let mark = lobbyDecals.get(t.obj);
            if (!mark) {
              const c = document.createElement("canvas"); c.width = 128; c.height = 64; const x = c.getContext("2d");
              x.strokeStyle = "#b3122f"; x.lineWidth = 5; x.strokeRect(4, 4, 120, 56); x.fillStyle = "#b3122f"; x.font = "900 20px Georgia"; x.textAlign = "center"; x.fillText("APPROVED", 64, 40);
              const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
              mark = new THREE.Mesh(new THREE.PlaneGeometry(.32, .16), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
              mark.rotation.x = -Math.PI / 2; mark.position.set(t.obj.position.x, .64, t.obj.position.z); levelGroup.add(mark); lobbyDecals.set(t.obj, mark);
            }
            mark.rotation.z = (rnd() - .5) * .5;   // the same decal re-inked: repeats add no objects
            lobbyFlash("stamp go", "APPROVED"); lobbySay("Filed.");
            if (musicAudio) { musicTone(80, .14, .09, "square"); noiseBurst(musicAudio.currentTime, .07, "lowpass", 900, .7, .12, musicAudio.destination); }
          } else {
            lobbySay("We love a little initiative. Back to work.");
            if (musicAudio) musicTone(330, .18, .03, "triangle");
          }
        }
        ctx.on(useBtn, "pointerdown", e => e.stopPropagation());
        ctx.on(useBtn, "click", lobbyUse);
        function lobbyTick(lookFx, lookFz) {
          if(ENDLESS){actionDisplay();return;}
          if(school){schoolPrompt();return;}
          lobbyTarget = lobbyPick(lookFx, lookFz);
          const show = !!lobbyTarget;
          if (useBtn.hidden === show) useBtn.hidden = !show;
          if (show && useBtn.textContent !== lobbyTarget.label) useBtn.textContent = lobbyTarget.label;
        }
        // ======================================================================================================
        // ENDLESS (installed app only). Everything below is inert unless the app host passed ctx.endless; the
        // public/live story never reaches it. Pure rules live in corgi-endless.mjs (EL).
        // ======================================================================================================
        const DARK_PAL = [0x6b3a8a, 0x1c6b5a, 0x8a5a1c, 0xb0203a, 0x203ab0], BRIGHT_PAL = [0xd8dde6, 0xdfe6df, 0xe9e3c8, 0xe3d8e6, 0xd9e6e8];
        let fx = EL.perkEffects(null), visionDots = [], trail = null, dangerRing = null, chPath = null, chAt = 0, chIdx = 1, chKey = "";
        let scentAt = 0, earsAt = 0, lastVibe = 0, wallRects = [];
        const applyFx = () => { fx = EL.perkEffects(run.traits); cc.dataset.catchRange = fx.catchRange.toFixed(2); };   // data-catch-range: the live hitbox, readable by probes
        const protect = () => { protectUntil = performance.now() + EL.BASE_GRACE_MS + fx.graceMs; };   // spawn, respawn, stand-down: finite, never renewed per frame
        // corner scare host contract: freeze (the frame's pause branch also carries ghost/visibility/protection stamps), clear input, then shift the rest and give a recovery window
        scareHook.start = ({page}) => { scareShowing = true; stopInput();cue('✕ '+SC.PAGES[page].caption); };
        scareHook.end = ({ pausedMs, recoveryMs }) => {
          scareShowing = false; chase.nextSniffAt += pausedMs; chase.sniffT0 += pausedMs; scentAt += pausedMs; earsAt += pausedMs; chAt += pausedMs;
          protectUntil = Math.max(protectUntil, performance.now() + recoveryMs); stopInput(); persistRun();
        };
        // ---- pause (contract: cc:pause / cc:resume on #cc from the app; a hidden tab too). One hold for loop, chase, scare clock,
        // encounter and ambience together: the frame skips the hall, the AudioContext is suspended (nothing can queue on it), and on
        // release every absolute deadline moves by exactly the held time, so nothing fires as a backlog.
        const holds = new Set(); let heldAt = 0;
        function holdGame(why) {
          if (!ENDLESS || holds.has(why)) return; holds.add(why); if (holds.size > 1) return;
          workHold();heldAt = performance.now(); appPaused = true; audioHeld = true; stopInput(); scare.suspend();scare.pauseVisual(true); scareGate = false;
          try { musicAudio?.suspend(); } catch { /* closed */ } persistRun();
        }
        function releaseGame(why) {
          if (!ENDLESS || !holds.delete(why) || holds.size) return;
          const ms = performance.now() - heldAt; appPaused = false;
          chase.nextSniffAt += ms; chase.sniffT0 += ms; scentAt += ms; earsAt += ms; chAt += ms; monsterVisibleAt += ms; protectUntil += ms; deskRead.t0 += ms; gnashUntil += ms; if (inspectSince) inspectSince += ms;
          if (ghost.active) ghost.t0 += ms; if (laughAt) laughAt += ms;
          const disk = EL.loadStore(localStorage); if (disk.best.section) store.settings = disk.settings;   // the menu may have changed sound / ambience / look
          applyComfort(store.settings);
          scare.pauseVisual(false);
          applySound();
          last=performance.now();
          queueFrame();
        }
        // Static printed faces, bounded pooled silhouettes and the existing
        // hall lights. The same objects are reused until the section unloads.
        let work=null;
        const workLamps=[];
        function workCard(kind){
          return inkCard(240,272,g=>{
            const listen=kind==='listen',copy=kind==='copy';
            const ink='#241519',bone='#e8d4b1',red='#9f211a';
            g.fillStyle=ink;g.fillRect(0,0,240,272);
            g.fillStyle=copy?'#857462':listen?'#425055':'#ab844b';g.fillRect(5,6,230,260);
            g.fillStyle='#251c1d';g.fillRect(13,14,214,43);
            g.fillStyle=bone;g.font='900 25px Georgia';g.textAlign='center';
            g.fillText(copy?'DUPLICATE':listen?'BREATHE':'FUSE  /  13',120,44,204);
            for(let i=0;i<14;i++)strokeInk(g,'#30212261',1,13,65+i*11,227,64+i*11);
            if(copy){
              g.fillStyle=ink;g.fillRect(17,80,206,104);
              g.fillStyle=bone;g.fillRect(42,94,156,107);
              for(let i=0;i<7;i++)strokeInk(g,'#7a5a45',1.5,54,124+i*12,185,116+i*12);
              g.save();g.translate(78,100);g.scale(.75,.78);handInk(g);g.restore();
              g.fillStyle=red;g.fillRect(30,66,96,7);
              for(const x of [159,181,203])inkOval(g,bone,x,69,5,5);
            }else if(listen){
              for(let j=0;j<4;j++){
                const y=82+j*34;
                strokeInk(g,ink,20,32,y,208,y);
                strokeInk(g,'#857364',4,34,y+7,209,y+7);
              }
              inkOval(g,'#d1a682',130,116,28,8);inkOval(g,ink,134,115,8,9);
              inkOval(g,'#ffe29a',131,113,2,3);
              for(const x of [61,78,90,178,194]){
                strokeInk(g,'#c59868',9,x,152,x-4,169);strokeInk(g,ink,2,x,153,x-4,159);
              }
            }else{
              for(const x of [35,58,81,159,182,205]){
                strokeInk(g,ink,10,x,86,x,185);
                strokeInk(g,red,6,x,88,x,125);
              }
              strokeInk(g,ink,33,120,95,120,176);
              strokeInk(g,bone,12,96,174,140,174);
              strokeInk(g,'#f8d178',6,123,80,109,109,129,103,119,134);
              for(const x of [28,52,76,151,178,206])strokeInk(g,'#482021',3,x,182,x+8,193+x%18);
            }
            g.fillStyle=ink;g.fillRect(10,217,220,42);g.fillStyle=bone;
            g.font='800 18px sans-serif';
            g.fillText(copy?'A DECOY. THEN YOU.':listen?'LISTEN BEFORE HIDING':'LIGHTS WAKE IT',120,243,207);
          });
        }
        function workBuild(){
          const sites=EN.fixtures(ES,lockers,EL.clearSeg);
          const s=run.encounters=EN.normalise(run.encounters,run.section,run.status!=='active');
          const root=new THREE.Group();root.name='workday-choices';levelGroup.add(root);
          const devices=sites.map(p=>{
            const booth=mountedProp(p),narrow=p.kind==='listen',w=narrow?.46:.78;
            root.add(booth);
            const box=new THREE.Mesh(new THREE.BoxGeometry(w,w*1.15,.073),caseMat);
            box.position.set(0,.66,0);booth.add(box);
            const face=card(booth,workCard(p.kind),w,w*1.14,0,.66,.044);
            const flap=card(booth,inkCard(184,70,g=>{
              if(narrow){
                for(let k=0;k<3;k++)strokeInk(g,'#fcf6d3',4,53+38*k,61,46+38*k,40,58+38*k,14);
                return;
              }
              g.fillStyle='#d8af87';g.beginPath();g.moveTo(7,1);g.lineTo(177,1);
              for(let i=0;i<36;i++)g.lineTo(177-i*5,46+13*Math.sin(i*18.7)+9*Math.cos(i*3.1));
              g.fill();
              for(let i=0;i<5;i++)strokeInk(g,'#75201e',1.8,15,11+7*i,80+i*19,9+7*i);
            }),w*.89,w*.39,0,narrow?.32:.16,.059);
            const teeth=card(booth,inkCard(234,78,g=>{
              inkOval(g,'#1d0b08',117,36,108,33);
              for(let i=0;i<19;i++){
                const x=26+i*10,y=20-5*Math.sin(i*.23);
                strokeInk(g,'#d5bc89',6,x,y,x+4*Math.sin(i*9),37+7*Math.cos(i*1.4));
                strokeInk(g,'#ae7351',5,x-3,51,x-6,45+4*Math.sin(i*9));
              }
            }),w,w*.37,0,.49,.081);
            teeth.visible=false;
            return {p,booth,face,flap,teeth};
          });
          const moving=new THREE.Group();root.add(moving);moving.visible=false;
          const copy=card(moving,schoolNote('COPY NO. 2','NOT THE DOG','bell'),.44,.33,0,.22,0);
          copy.material.side=THREE.DoubleSide;
          const beast=card(moving,inkCard(256,128,crawlerInk),1.62,.94,0,WALL_H-.045,0);
          beast.material.side=THREE.DoubleSide;
          const shadow=card(moving,inkCard(256,128,crawlerInk),1.87,1.11,0,.017,0);
          shadow.material.color.setHex(0x331616);
          const strip=inkCard(128,64,g=>{
            g.fillStyle='#dfbd83';g.fillRect(4,4,120,56);g.fillStyle='#fff8d3';g.fillRect(8,10,112,42);
            strokeInk(g,'#70241e',5,46,44,64,19,82,44);
          });
          const guides=Array.from({length:8},(_,i)=>{
            const o=card(moving,strip,.76,.28,0,i%2?.012:WALL_H-.025,0);o.material.side=THREE.DoubleSide;return o;
          });
          work={sites,devices,root,moving,copy,beast,shadow,guides,strip,clock:0,lit:0,phase:null,path:null,
            inspect:0,near:false,beat:0,aim:null,objective:null,active:false,goal:null};
          if(s.kind==='lights')plotStrip();
          // An interrupted listen is a chance to try again, never a free
          // result simply for reopening at the section entrance.
          if(s.kind==='listen'){EN.interrupt(s);persistRun();}
        }
        function plotStrip(){
          const used=[];
          ES.objectives.forEach((o,i)=>{if(run.collected.includes(o.objectiveId))used.push(i);});
          const start=work.sites.find(p=>p.kind==='lights');
          if(!start)return;
          const next=EL.nearestPaper(ES,start.x,0,used);
          work.path=next?.path||EL.routePath(ES,start.x,0,...ES.doorSockets[0]);
          work.objective=next?.index??-1;
          for(const lamp of workLamps){
            const base=lamp.userData.workBase;base.strip=false;
            for(let i=1;work.path&&i<work.path.length;i++){
              if(segPointDist(...work.path[i-1],...work.path[i],lamp.position.x,lamp.position.z)<4.25){
                base.strip=true;break;
              }
            }
          }
          if(work.path){
            let i=0;
            for(const bar of work.guides){
              const a=EN.onPath(work.path,(++i-.5)/work.guides.length,bar.position);
              bar.rotation.set(-Math.PI/2,0,a);
            }
          }
        }
        function relight(amount){
          if(!work||amount===work.lit)return;
          work.lit=amount;
          for(const lamp of workLamps){
            const g=lamp.userData.workBase;
            const gain=g.strip?amount:0;
            lightAt(lamp,g.i+gain*(ES.dark?1.7:.9));
            lamp.distance=g.r+gain*Math.max(0,6-g.r);
          }
        }
        function workBlocked(now){
          return !work||!hunting()||document.hidden||scareShowing||caught||transitioning||overlayOpen||
            run.status!=='active'||!!run.pendingOffer||now<protectUntil||deskRead.phase!=='idle'||
            cc.hasAttribute('data-reading')||lk.mode!=='PLAYING'||!!(enc&&enc.stage!=='DONE');
        }
        function workPick(){
          if(!work||!canDecide())return null;
          return SH.faceStation(work.sites,player.x,player.z,-Math.sin(player.yaw),-Math.cos(player.yaw),canSeeProp,1.85);
        }
        function listenHere(p){
          return p?.kind==='listen'&&LK.lockerNear(lockers,player.x,player.z)?.id===p.locker;
        }
        function workSound(frequency,duration,volume){
          if(!style.quiet&&store.settings.sound&&!quiet()){
            noiseBurst(musicAudio.currentTime,duration,'bandpass',frequency,1.3,volume,musicAudio.destination);
          }
        }
        function workChoose(){
          if(workBlocked(performance.now()))return;
          const p=workPick(),s=run.encounters;
          if(!p||!EN.ready(s,p.kind)||p.kind==='listen'&&!listenHere(p))return;
          if(p.kind==='copy'){
            if(!monster.visible||!chase.active){cue('▤ Wait for the footsteps.');return;}
            const [tx,tz]=p.branch.at(-1);
            if(!EL.routePath(ES,monster.position.x,monster.position.z,tx,tz)){
              cue('▤ He needs a clear path. Wait for him to turn.');return;
            }
          }else if(p.kind==='lights'){
            plotStrip();
            if(!work.path){cue('ϟ The circuit has gone dead.');return;}
          }
          if(!EN.start(s,p.kind))return;
          persistRun();chPath=null;
          if(p.kind==='copy'){
            workSound(1160,.36,.035);cue('▤ A paper double. He’ll follow it, then hunt without stopping.',3);
          }else if(p.kind==='lights'){
            workSound(345,.44,.03);cue('ϟ Follow the shadow. You woke something above you.',3);
          }else{
            workSound(510,.25,.026);cue('≋ Listen at the vent. Stay close or move away to cancel.',2.4);
          }
          useBtn.hidden=true;
        }
        function workInput(key){
          // HIDE/EXIT always owns E when available. Listening is optional
          // and cannot delay entry or sidestep the real inspection.
          if(key==='q'){workChoose();return;}
          if(lk.mode!=='PLAYING'||LK.lockerNear(lockers,player.x,player.z))lockerAct();
          else workChoose();
        }
        function workHold(){
          if(!work)return;
          work.active=false;work.goal=null;work.root.visible=false;relight(0);
          useBtn.hidden=true;contextLine();delete cc.dataset.decision;
        }
        function workClear(){
          workHold();work=null;workLamps.length=0;
        }
        function workAdvance(now,dt){
          if(workBlocked(now)){workHold();return;}
          const w=work,s=run.encounters;
          w.clock+=dt;w.active=true;w.root.visible=true;w.goal=null;
          const p=workPick();
          const listening=s.kind==='listen';
          const waiting=(s.kind==='copy'||s.kind==='alert')&&(!chase.active||!monster.visible);
          if(EN.advance(s,dt,{blocked:waiting,near:!listening||listenHere(p)})){
            chPath=null;persistRun();
            if(s.kind==='alert'){cue('✕ He tore up your double. He’s following you.');workSound(1600,.25,.04);}
            if(s.kind==='breath')cue('≋ Listen for his distance and direction.');
            if(listening&&!s.kind)cue('≋ You stepped away. The vent fell silent.');
          }
          if(s.kind==='copy'&&!waiting){
            const point=w.sites.find(q=>q.kind==='copy')?.branch.at(-1);
            if(point)w.goal={x:point[0],z:point[1],decoy:true};
          }
          if(s.kind==='lights'&&w.objective>=0&&run.collected.includes(ES.objectives[w.objective].objectiveId))plotStrip();
          w.aim=p;
        }
        function actionDisplay(){
          if(!work?.active||workBlocked(performance.now())){workHold();return;}
          const w=work,s=run.encounters,p=w.aim;
          const listen=listenHere(p);
          const offered=p&&EN.ready(s,p.kind)&&(p.kind==='listen'?listen:hideBtn.hidden);
          useBtn.hidden=!offered;
          if(offered){
            useBtn.disabled=false;
            useBtn.classList.toggle('cc-listen',listen);
            const label=listen?'≋ Listen [Q]':p.kind==='copy'?'▤ Decoy [E]':'ϟ Lights [E]';
            if(useBtn.textContent!==label)useBtn.textContent=label;
          }
          cc.toggleAttribute('data-decision',!!offered||!!s.kind);
          const dx=monster.position.x-player.x,dz=monster.position.z-player.z;
          const distance=monster.visible?Math.hypot(dx,dz):Infinity;
          const seen=distance<7&&sightClear(monster.position.x,monster.position.z);
          const danger=SC.inspection(distance,seen);
          w.inspect=danger.level;
          const left=Math.ceil(s.left)+'s';
          const label=s.kind==='copy'?'▤ Double · '+left:s.kind==='alert'?'✕ Alert · '+left:
            s.kind==='lights'?'ϟ '+(w.objective===-1?'Exit':'Paper '+(w.objective+1))+' · '+left:
            s.kind==='listen'?'≋ Hold still · '+left:
            s.kind==='breath'?(distance===Infinity?'◇ No movement':SC.proximity(dx,dz,-Math.sin(player.yaw),-Math.cos(player.yaw),distance).split(' · ')[0]+' · '+Math.ceil(distance)+' m'):
            listen?'≋ Breathing vent':offered&&w.inspect>0?danger.label:'';
          contextLine(label);
          let close=false;
          for(const part of w.devices){
            const d=Math.hypot(part.p.x-player.x,part.p.z-player.z);
            part.booth.visible=d<5.4;
            if(!part.booth.visible)continue;
            const vent=part.p.kind==='listen';
            const wear=w.inspect;
            const moving=!REDUCED&&style.mode==='normal';
            const wave=moving?Math.sin(w.clock*(vent?3.14:6.8)):0;
            const playing=part.p.kind===s.kind;
            if(d<2.6){close=true;}
            part.face.material.opacity=playing?.96:.83;
            part.flap.position.y=vent?.31+.04*wave:.19-.023*wear+(playing?.035*wave:0);
            part.flap.scale.y=vent?1+.25*wave:.6+.22*wear;
            part.flap.rotation.z=vent?0:(playing?.09:.009)*wave;
            part.teeth.visible=wear>1&&style.mode==='normal';
            part.teeth.scale.x=1+(wear===3?.08*wave:0);
            part.teeth.scale.y=wear===3?1.28:.78;
          }
          if(close&&w.inspect&&w.beat<=w.clock){
            w.beat=w.clock+2.5-.42*w.inspect;
            workSound(280+280*w.inspect,.45,.009+.005*w.inspect);
            if(!cueLeft&&w.inspect!==w.lastCue){cue(danger.label);w.lastCue=w.inspect;}
          }
          if(!close||!w.inspect)w.lastCue=0;
          const lights=s.kind==='lights'&&!!w.path;
          const decoy=s.kind==='copy'&&!!w.goal;
          w.moving.visible=lights||decoy;
          w.copy.visible=decoy;
          w.beast.visible=w.shadow.visible=lights&&style.mode!=='text';
          for(const bar of w.guides)bar.visible=lights;
          if(decoy){
            const copier=w.sites.find(q=>q.kind==='copy');
            const progress=REDUCED?1:Math.min(1,(EN.LENGTH.copy-s.left)/4);
            EN.onPath(copier.branch,progress,w.copy.position);
            w.copy.rotation.y=Math.atan2(player.x-w.copy.position.x,player.z-w.copy.position.z);
            w.copy.rotation.z=REDUCED?0:.22*Math.sin(w.clock*9);
          }
          if(lights){
            const progress=1-s.left/EN.LENGTH.lights;
            const opacity=Math.min(1,(1-progress)*12,progress*12);
            relight(opacity);w.strip.opacity=opacity;
            const a=EN.onPath(w.path,REDUCED?.36:progress,w.beast.position);
            w.beast.rotation.set(Math.PI/2,0,-a);
            w.shadow.position.x=w.beast.position.x;w.shadow.position.z=w.beast.position.z;
            w.shadow.rotation.set(-Math.PI/2,0,a);
            w.shadow.material.opacity=(style.mode==='subtle'?.30:.77)*opacity;
            w.beast.material.opacity=opacity;
            w.shadow.scale.x=REDUCED?1:1+.10*Math.sin(6*w.clock);
          }else relight(0);
        }
        function workStatus(){
          if(!work)return null;
          return {sites:work.sites.map(p=>({...p})),state:{...run.encounters},active:work.active,
            inspect:work.inspect,goal:work.goal&&{...work.goal},lit:work.lit,
            strip:workLamps.filter(l=>l.userData.workBase.strip).length,objective:work.objective,
            shadow:work.shadow.position.toArray(),paper:work.copy.position.toArray(),moving:work.moving.visible};
        }
        function applySound() {   // master toggle first; the ambience slider scales only the ambience bus
          audioHeld = !store.settings.sound;
          if (!store.settings.sound) { try { musicAudio?.suspend(); } catch { /* closed */ } return; }
          if (!musicAudio) startMusic(); else try { musicAudio.resume(); } catch { /* closed */ }
          scare.setAmbience(store.settings.ambience);
        }
        if (ENDLESS) {
          ctx.on(cc,'cc:settings',({detail})=>{
            store.settings=EL.cleanSettings({...store.settings,...detail});
            applyComfort(store.settings);
            if(!appPaused)applySound();
          });
          ctx.on(window,"pagehide",persistRun);
          ctx.on(cc, "cc:pause", () => holdGame("app")); ctx.on(cc, "cc:resume", () => releaseGame("app"));
          ctx.on(document, "visibilitychange", () => { if (document.hidden) holdGame("hidden"); else releaseGame("hidden"); });
        }
        gl.extra.push({ dispose() { scare?.dispose(); } });
        if(!ENDLESS){
          const trigger=byId('ccComfort'),dialog=byId('ccComfortDialog');
          trigger.hidden=false;
          byId('ccComfortFields').replaceChildren(SC.comfortFields(comfort,(key,value)=>{
            applyComfort({...comfort,[key]:value});
            // Keep the finite game separate from endless saves and rewards.
            try{
              const {scares,motion,quietStartles,captions,contrast}=comfort;
              localStorage.setItem(comfortKey,JSON.stringify({scares,motion,quietStartles,captions,contrast}));
            }catch{ /* this visit still uses the selected options */ }
          }));
          ctx.on(trigger,'pointerdown',e=>e.stopPropagation());
          ctx.on(trigger,'click',()=>{
            if(!hunting()||caught||transitioning||roomCut||deskRead.phase!=='idle')return;
            stopInput();overlayOpen=true;dialog.showModal();
          });
          ctx.on(dialog,'pointerdown',e=>e.stopPropagation());
          ctx.on(dialog,'keydown',e=>e.stopPropagation());
          ctx.on(byId('ccComfortDone'),'click',()=>dialog.close());
          ctx.on(dialog,'close',()=>{overlayOpen=false;stopInput()});
          gl.extra.push({dispose(){if(dialog.open)dialog.close()}});
        }

        // ---- LOCKERS (section 3 on, v2 hall). Rules in corgi-locker.mjs (LK); this draws, animates, routes and plays them.
        // The dog is never a target while she is in one; every endless health loss asks damageOk() at the moment it applies.
        let lockers = [], lockerObjs = new Map(), lk = LK.newPlayerLock(), enc = null, encN = 0, patrol = null, lockerNavFail = false;
        let curLocker = null, lockerFrom = null, inspectBeat = 0, gnashN = 0, gnashUntil = 0, clearCued = null, lockerSeqPh = "", slitLight = null, inspectSince = 0;
        let lookId = ENDLESS ? store.settings.appearance : EL.emptyStore().settings.appearance;
        if (ENDLESS) ctx.on(cc, "cc:look", e => { if (e.detail && typeof e.detail.id === "string") lookId = e.detail.id; });
        const lockerById = id => lockers.find(l => l.id === id) || null;
        const damageOk = now => now >= protectUntil && LK.damageEligible(lk);
        const hideBtn = document.createElement("button"); hideBtn.type = "button"; hideBtn.className = "cc-use cc-hide"; hideBtn.id = "ccHide"; hideBtn.hidden = true;   // styled by corgi.html (#ccHide, data-state)
        const slitEl = document.createElement("div"); slitEl.className = "cc-slit"; slitEl.setAttribute("aria-hidden", "true"); slitEl.hidden = true;
        slitEl.style.cssText = "position:absolute;inset:0;z-index:5;pointer-events:none";   // the real hall, framed by the dark door: one louvred slit centred on the hidden eye's horizon (LK.EYE_Y)
        slitEl.innerHTML = '<i style="position:absolute;left:8%;right:8%;top:37%;height:26%;border-radius:3px;box-shadow:0 0 0 100vmax rgba(9,8,6,.97),inset 0 0 16px 6px rgba(9,8,6,.8);background:repeating-linear-gradient(180deg,transparent 0 29%,rgba(9,8,6,.9) 29% 35%)"></i>';
        const PAW_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><g fill="currentColor"><ellipse cx="12" cy="16" rx="5" ry="4"/><circle cx="6" cy="10" r="2"/><circle cx="10" cy="6.5" r="2"/><circle cx="14" cy="6.5" r="2"/><circle cx="18" cy="10" r="2"/></g></svg>';
        if (ENDLESS) {
          viewport.append(slitEl, hideBtn);
          ctx.on(hideBtn, "pointerdown", e => e.stopPropagation());   // not a look drag
          ctx.on(hideBtn, "click", e => { e.stopPropagation(); lockerAct(); });
        }
        const setBtn = (label, state) => { const k = label + "|" + state; if (hideBtn.dataset.k === k) return; hideBtn.dataset.k = k; hideBtn.innerHTML = PAW_SVG + label; hideBtn.dataset.state = state; hideBtn.setAttribute("aria-disabled", String(state === "wait")); };
        function setLockerFlag(v) {
          if (v) { if (cc.dataset.locker !== v) cc.dataset.locker = v; return; }
          if (cc.dataset.locker) { delete cc.dataset.locker; cc.dispatchEvent(new CustomEvent("cc:locker-idle")); }
        }
        function gripPose(on, pull) { const g = cc.querySelector(".cc-grip"); if (!g) return; g.classList.toggle("on", on); g.classList.toggle("pull", pull); }
        function setMuffle(on) { scare?.setMuffle(on); if (hallLP) hallLP.frequency.setTargetAtTime(on ? 700 : 18000, musicAudio.currentTime, 0.12); }
        function lockerSound(kind) {   // paper/interaction: the handle, a short hinge groan, the latch
          if (quiet()) return;
          const a = musicAudio, t = a.currentTime + 0.01;
          if (kind === "open") { noiseBurst(t, 0.05, "bandpass", 2400, 3, 0.03, a.destination); noiseBurst(t + 0.05, 0.22, "bandpass", 700, 6, 0.02, a.destination); }
          else { noiseBurst(t, 0.04, "highpass", 1800, 0.8, 0.045, a.destination); noiseBurst(t + 0.03, 0.07, "lowpass", 380, 0.7, 0.05, a.destination); }
        }
        function resetLocker() {
          lk = LK.newPlayerLock(); enc = null; patrol = null; curLocker = null; lockerFrom = null; clearCued = null; gnashUntil = 0; lockerSeqPh = ""; inspectSince = 0;
          slitEl.hidden = true; hideBtn.hidden = true; gripPose(false, false); setLockerFlag(null); setMuffle(false); slitLight = null;
        }
        // Hide / Exit: one latched action. Entry only from free play, alive, near a usable locker; exit only onto a clear spot.
        function lockerAct() {
          if (!ENDLESS || !lockers.length || caught || transitioning || !hunting()) return;
          if (lk.mode === "HIDDEN") {
            const l = curLocker, at = monster && monster.visible ? [monster.position.x, monster.position.z] : null;
            if (!LK.canExit(enc, l, at, ES.collisionRects)) { announce("Not yet. He is right outside the door."); return; }
            lk = LK.exit(lk, enc ? enc.id : "idle:" + run.section + ":" + l.id);
            slitEl.hidden = true; setMuffle(false); setLockerFlag("exiting"); lockerSound("open"); return;
          }
          const l = LK.lockerNear(lockers, player.x, player.z);
          if (!LK.canEnter(lk, { alive: run.status === "active" && !caught, section: run.section, locker: l, x: player.x, z: player.z, rects: ES.collisionRects })) return;
          if(run.encounters.kind==='listen'){EN.interrupt(run.encounters);persistRun();}
          workHold();
          lockerFrom = { x: player.x, z: player.z, yaw: player.yaw, pitch: player.pitch }; curLocker = l; clearCued = null;
          lk = LK.enter(lk, l, lookId); stopInput(); player.x = l.entry[0]; player.z = l.entry[1];   // the dog's body is at the door from here on; the camera follows the sequence
          setLockerFlag("entering"); lockerSound("open"); hideBtn.hidden = true;
        }
        // per hunting frame, before the camera and the pursuer: advance the sequence, own the encounter, keep the slit and the button honest
        function lockerTick(now, dt) {
          if (!lockers.length) return;
          const before = lk.mode, l = curLocker; lk = LK.tickPlayer(lk, dt);
          const mp = monster && monster.visible ? [monster.position.x, monster.position.z] : null;
          if (before === "ENTERING" && lk.mode === "HIDDEN") {
            const o = lockerObjs.get(l.id); if (o) o.pivot.visible = false;
            slitEl.hidden = false; gripPose(false, false); setLockerFlag("hidden"); lockerSound("latch");
            player.yaw = l.yawOut; player.pitch = 0;
          }
          if (before === "EXITING" && lk.mode !== "EXITING") {
            if (!LK.exitClear(l, mp, ES.collisionRects)) {   // he stepped onto the exit spot during the sequence: back inside, still safe
              lk = { ...lk, mode: "HIDDEN", t: 0, lockerId: l.id }; slitEl.hidden = false; setMuffle(true); setLockerFlag("hidden");
              const o = lockerObjs.get(l.id); if (o) { o.pivot.visible = false; o.pivot.rotation.y = 0; }
            } else {
              player.x = l.entry[0]; player.z = l.entry[1]; player.yaw = l.yawOut; player.pitch = 0;
              const o = lockerObjs.get(l.id); if (o) o.pivot.rotation.y = 0;
              lockerSound("latch"); setLockerFlag(null); curLocker = null; scare.step(player.x, player.z, true);
            }
          }
          if (lk.mode === "ENTERING" || lk.mode === "EXITING") {
            const seq = lk.mode === "ENTERING" ? LK.ENTRY : LK.EXIT_SEQ, p = LK.phaseAt(seq, lk.t), e = p.u * p.u * (3 - 2 * p.u), o = lockerObjs.get(l.id), OPEN = -1.65;
            const ang = p.name === "open" ? OPEN * e : p.name === "close" ? OPEN * (1 - e) : OPEN;
            if (o) { o.pivot.visible = true; o.pivot.rotation.y = ang; }
            if (lk.mode === "ENTERING") {
              gripPose((p.name === "back" && p.u > 0.55) || p.name === "close", p.name === "close" && p.u > 0.15);   // the paw reaches, then pulls the door shut
              if (p.name === "close" && lockerSeqPh !== "close") setMuffle(true);
            } else if (p.name === "close" && lockerSeqPh !== "close") lockerSound("latch");
            lockerSeqPh = p.name;
          } else lockerSeqPh = "";
          if (slitLight) { const on = lk.mode === "HIDDEN" && l; slitLight.intensity = on ? 0.8 : 0; if (on) slitLight.position.set(l.slit[0], 0.95, l.slit[1] - l.side * 0.12); }   // just outside the door, above the slit: keys his face, not his back
          if (lk.mode === "HIDDEN") {   // limited look: the slit, never the walls
            let d = player.yaw - l.yawOut; d = Math.atan2(Math.sin(d), Math.cos(d));
            player.yaw = l.yawOut + Math.max(-0.45, Math.min(0.45, d)); player.pitch = Math.max(-0.22, Math.min(0.18, player.pitch));
          }
          // encounter ownership: one live encounter; a new one only after the old one finished and the dog came out and away
          const lockerNow = curLocker || l;
          if (enc && enc.stage === "DONE" && !enc.rearm && LK.rearmed(enc, lk, lockerById(enc.lockerId), player.x, player.z)) enc = { ...enc, rearm: true };
          if ((lk.mode === "ENTERING" || lk.mode === "HIDDEN") && chase.active && mp && (!enc || enc.rearm)) { enc = LK.newEncounter("enc:" + run.section + ":" + (++encN), lockerNow, mp); patrol = null; chPath = null; }
          if (enc && enc.stage === "APPROACH" && !LK.inLocker(lk)) lockerStep(mp || [0, 0], mp || [0, 0], 0);   // out before he arrived: ordinary pursuit again
          // the button: HIDE near a usable locker in free play; EXIT / WAIT inside
          if (lk.mode === "HIDDEN") {
            const ok = LK.canExit(enc, lockerNow, mp, ES.collisionRects), passed = ok && enc && enc.stage === "DONE" && !enc.cancelled;
            setBtn(ok ? "EXIT" : "WAIT", passed ? "clear" : ok ? "exit" : "wait"); hideBtn.hidden = false;
          } else if (lk.mode === "PLAYING" || lk.mode === "EXIT_GRACE") {
            const near = LK.lockerNear(lockers, player.x, player.z), can = !!near && LK.canEnter(lk, { alive: run.status === "active" && !caught, section: run.section, locker: near, x: player.x, z: player.z, rects: ES.collisionRects });
            if (can) setBtn("HIDE", "hide"); if (hideBtn.hidden === can) hideBtn.hidden = !can;
          } else hideBtn.hidden = true;
        }
        // prompt line for the frame's prompt slot: the quiet clear-to-exit cue, or the hide offer
        function lockerPrompt() {
          if (!lockers.length) return false;
          if (lk.mode === "HIDDEN" && enc && enc.stage === "DONE" && !enc.cancelled) {
            if (clearCued !== enc.id) { clearCued = enc.id; announce("He has passed. Leave when you are ready."); }
            promptEl.textContent = "HE PASSED. LEAVE WHEN READY."; promptEl.dataset.locker = "clear"; return true;
          }
          if (!hideBtn.hidden && hideBtn.dataset.state === "hide") { promptEl.textContent = "A LOCKER. HIDE?"; promptEl.dataset.locker = "hide"; return true; }
          if (promptEl.dataset.locker) delete promptEl.dataset.locker;   // #ccPrompt[data-locker] marks the locker lines for corgi.html
          return false;
        }
        function lockerCam() {   // null = the ordinary camera
          const l = curLocker; if (!l || lk.mode === "PLAYING" || lk.mode === "EXIT_GRACE") return null;
          const yIn = l.yawOut + Math.PI, E = l.entry, I = l.interior, lerp = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);
          const ang = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
          const Y = l.eyeY;   // inside she sits up a little: the slit is framed from this eye height
          if (lk.mode === "HIDDEN") return { x: I[0], y: Y, z: I[1], yaw: player.yaw, pitch: player.pitch };
          if (lk.mode === "ENTERING") {
            const f = lockerFrom, p = LK.phaseAt(LK.ENTRY, lk.t), u = ease(p.u);
            if (p.name === "open") return { x: lerp(f.x, E[0], u), y: EYE_H, z: lerp(f.z, E[1], u), yaw: ang(f.yaw, yIn, u), pitch: lerp(f.pitch, 0, u) };
            if (p.name === "turn") return { x: E[0], y: EYE_H, z: E[1], yaw: ang(yIn, l.yawOut + 1e-3, u), pitch: 0 };   // turn round so she backs in
            if (p.name === "back") return { x: lerp(E[0], I[0], u), y: lerp(EYE_H, Y, u), z: lerp(E[1], I[1], u), yaw: l.yawOut, pitch: 0 };
            return { x: I[0], y: Y, z: I[1], yaw: l.yawOut, pitch: 0 };
          }
          const p = LK.phaseAt(LK.EXIT_SEQ, lk.t), u = ease(p.u);
          if (p.name === "open") return { x: I[0], y: Y, z: I[1], yaw: ang(player.yaw, l.yawOut, u), pitch: lerp(player.pitch, 0, u) };
          if (p.name === "step") return { x: lerp(I[0], E[0], u), y: lerp(Y, EYE_H, u), z: lerp(I[1], E[1], u), yaw: l.yawOut, pitch: 0 };
          return { x: E[0], y: EYE_H, z: E[1], yaw: l.yawOut, pitch: 0 };
        }
        // what the encounter (or a hidden dog) wants the pursuer to do this tick; null = ordinary pursuit of the dog
        function lockerGoal() {
          if (!lockers.length) return null;
          const g = enc && LK.encounterGoal(enc, lockerById(enc.lockerId));
          if (g) return g;
          if (!LK.inLocker(lk)) return null;
          if (!patrol) patrol = LK.patrolPoint(ES, enc);   // already inspected: he ignores the occupied locker and keeps going down the hall
          return { x: patrol[0], z: patrol[1], hold: Math.hypot(patrol[0] - monster.position.x, patrol[1] - monster.position.z) < 0.3, patrol: true };
        }
        function lockerStep(prev, cur, dt) {
          if (!enc || enc.stage === "DONE") { lockerNavFail = false; return; }
          const was = enc.stage;
          enc = LK.stepEncounter(enc, { locker: lockerById(enc.lockerId), L: ES, prev, cur, dt, navFailed: lockerNavFail, playerOut: !LK.inLocker(lk) });
          lockerNavFail = false;
          if (enc.stage !== was) { chPath = null; if (enc.stage === "INSPECT") { inspectSince = performance.now(); inspectBeat = 0; chase.sniffing = false; } else { gnashUntil = 0; inspectSince = 0; } }
        }
        // INSPECT: he stands at the door, turns to the slit, and alternates sniffs and tooth gnashes until his one inspection clock runs out
        function lockerInspect(now, dt) {
          const c = chase, mp = monster.position, l = lockerById(enc.lockerId);
          let dy = Math.atan2(l.slit[0] - mp.x, l.slit[1] - mp.z) - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          c.yaw += dy * (1 - Math.pow(1 - 0.12, dt * 60)); monster.rotation.set(0, c.yaw, 0);
          inspectBeat -= dt;
          if (inspectBeat <= 0) {
            const sniff = gnashN++ % 2 === 0, dist = Math.hypot(mp.x - player.x, mp.z - player.z);
            inspectBeat = 0.95; if (!inspectSince) inspectSince = now;   // (set on arrival; this covers a restored INSPECT)
            if (sniff) { sniffSound(0, dist); gnashUntil = 0; } else { teethSound(dist); gnashUntil = now + 650; }
          }
          lockerStep([mp.x, mp.z], [mp.x, mp.z], dt);
        }
        function buildLockers() {
          lockerObjs = new Map(); if (!lockers.length) return;
          const c = document.createElement("canvas"); c.width = 128; c.height = 384; const x = c.getContext("2d");   // one shared door face: vents, a clipped notice, a paw stamp
          x.fillStyle = "#3b5866"; x.fillRect(0, 0, 128, 384); x.fillStyle = "#2a3f49"; for (let i = 0; i < 6; i++) x.fillRect(22, 40 + i * 13, 84, 6);
          x.save(); x.translate(64, 205); x.rotate(-0.06); x.fillStyle = "#e6dcc2"; x.fillRect(-42, -46, 84, 92); x.fillStyle = "#2b241a"; x.font = "bold 13px Georgia"; x.textAlign = "center";
          x.fillText("THE NAUSEOUS", 0, -28); x.fillText("TIMES", 0, -14); x.fillRect(-34, -8, 68, 2); x.font = "9px Georgia";
          ["HALL MONITOR", "SEEKS GOOD DOG.", "NO QUESTIONS.", "ASK FOR MOM."].forEach((t, i) => x.fillText(t, 0, 6 + i * 11)); x.fillStyle = "#9a9a9a"; x.fillRect(-6, -50, 12, 8); x.restore();
          x.fillStyle = "rgba(160,24,40,.78)"; x.beginPath(); x.ellipse(70, 318, 15, 12, 0, 0, 7); x.fill(); for (const [px, py] of [[50, 300], [62, 291], [78, 291], [90, 300]]) { x.beginPath(); x.arc(px, py, 5, 0, 7); x.fill(); }
          x.fillStyle = "#1c2a31"; x.fillRect(104, 170, 8, 34);   // handle
          const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
          const bodyM = new THREE.MeshStandardMaterial({ color: 0x34505c, roughness: 0.7, metalness: 0.35 }), doorM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.25, emissive: 0x333333, emissiveMap: tex });   // the notice and paw stamp glow faintly, so a bank reads in the dark at arm's length
          const bodyG = new THREE.BoxGeometry(LK.LK_W - 0.02, LK.LK_H, LK.LK_D - 0.03), doorG = new THREE.BoxGeometry(LK.DOOR_W, LK.LK_H - 0.12, 0.025); doorG.translate(LK.DOOR_W / 2, 0, 0);   // pivots on its hinge edge
          const half = ES.clear.hall / 2;
          for (const l of lockers) {
            const g = new THREE.Group(); g.name = "locker"; g.position.set(l.x, 0, l.side * (half - LK.LK_D / 2)); g.rotation.y = l.side > 0 ? Math.PI : 0; levelGroup.add(g);   // local +z faces the hall
            const b = new THREE.Mesh(bodyG, bodyM); b.position.set(0, LK.LK_H / 2, -0.015); g.add(b);
            const pivot = new THREE.Group(); pivot.position.set(-LK.DOOR_W / 2, LK.LK_H / 2, LK.LK_D / 2 + 0.0125); g.add(pivot); pivot.add(new THREE.Mesh(doorG, doorM));
            lockerObjs.set(l.id, { pivot });
            collideRects.push({ ...l.rect });
          }
          slitLight = new THREE.PointLight(0x9aa6c4, 0, 2.6, 2); slitLight.name = "locker-slit-light"; levelGroup.add(slitLight);   // restrained edge light so the creature reads through the slit; one per section, lit only while hidden
        }
        function prepareSection() {
          ES = EL.genEndlessSection(run.seed, run.section, run.genVersion);
          wallRects = [...ES.corridorWalls, ...ES.areas.flatMap(a => a.walls), ES.door].map(([cx, cz, w, d]) => ({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 }));
          LEVELS[0].pages = [0, 1, 2].map(k => ARTICLES[((run.section - 1) * 3 + k) % ARTICLES.length]);
          state.found[0] = ES.objectives.map(o => run.collected.includes(o.objectiveId));
          state.level = 0; applyFx(); chPath = null; scare.setLayout(ES);
          const LKR = LK.lockersFor(ES); lockers = LKR.lockers; ES.collisionRects.push(...LKR.rects); wallRects.push(...LKR.rects); resetLocker();   // post-pass: the section itself is unchanged
        }
        // one wall-only line of sight: x-ray outlines never count as sight, and pickups cannot reach through walls
        const sightClear = (x, z) => { for (const w of wallRects) if (EL.segHitsRect(player.x, player.z, x, z, w)) return false; return true; };
        // Endless pursuer: advance along the validated route in swept chunks. Each chunk is clamped to the distance left to the next waypoint
        // (a corner is never overshot) and is taken whole only if the capsule sweep is clear; otherwise 0.15 substeps with a per-axis slide.
        // Speed is never capped: a faster boss just takes more chunks this frame (bounded by the route length). Contact is tested per chunk, with a clear line.
        const segPointDist = (ax, az, bx, bz, px, pz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0; return Math.hypot(ax + dx * t - px, az + dz * t - pz); };
        function endlessMove(mp, budget, goal) {
          chase.contact = false;
          for (let guard = 0; budget > 1e-9 && guard < 600; guard++) {
            if (!goal && Math.hypot(player.x - mp.x, player.z - mp.z) < 0.45) break;
            const w = chaseTarget(mp, goal), dx = w[0] - mp.x, dz = w[1] - mp.z, d = Math.hypot(dx, dz);
            if (d < 1e-6) { if (chIdx < chPath.length - 1) { chIdx++; continue; } break; }
            const last = chIdx >= chPath.length - 1;
            let len = Math.min(budget, last ? Math.max(0, d - (goal ? 0 : 0.45)) : d); if (len <= 1e-9) break;   // a waypoint is reached exactly, never overshot
            let nx = mp.x + dx / d * len, nz = mp.z + dz / d * len;
            if (!EL.clearSeg(ES.collisionRects, mp.x, mp.z, nx, nz, 0.32)) {
              len = Math.min(len, 0.15); nx = mp.x + dx / d * len; nz = mp.z + dz / d * len;
              if (monsterBlocked(nx, nz)) { if (!monsterBlocked(nx, mp.z)) nz = mp.z; else if (!monsterBlocked(mp.x, nz)) nx = mp.x; else break; }
            }
            const px = mp.x, pz = mp.z; mp.x = nx; mp.z = nz; budget -= Math.max(len, 1e-6);
            if (segPointDist(px, pz, nx, nz, player.x, player.z) < fx.catchRange && sightClear(nx, nz)) chase.contact = true;
          }
        }
        function chaseTarget(mp, goal) {
          const now = performance.now(), tx = goal ? goal.x : player.x, tz = goal ? goal.z : player.z, key = goal ? tx + "," + tz : "";
          if (!chPath || now - chAt > 300 || key !== chKey) {
            const p = EL.routePath(ES, mp.x, mp.z, tx, tz); if (!p && goal&&!goal.decoy) lockerNavFail = true;
            chPath = p || [[mp.x, mp.z], [tx, tz]]; chAt = now; chIdx = 1; chKey = key;
          }
          while (chIdx < chPath.length - 1 && Math.hypot(chPath[chIdx][0] - mp.x, chPath[chIdx][1] - mp.z) < 0.03) chIdx++;
          return chPath[chIdx];
        }
        function ringTexture(hex) {
          const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
          x.strokeStyle = hex; x.lineWidth = 6; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.stroke();
          x.globalAlpha = .35; x.fillStyle = hex; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.fill();
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
        }
        function xraySprite(hex, size) {
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture(hex), transparent: true, depthTest: false, depthWrite: false }));
          s.scale.set(size, size, 1); s.renderOrder = 998; s.visible = false; levelGroup.add(s); return s;
        }
        function paperSprite(headline, i) {
          const c = document.createElement("canvas"); c.width = 256; c.height = 160; const x = c.getContext("2d");
          x.fillStyle = ["#f0d67d", "#eea0ba", "#93d5be"][i]; x.fillRect(0, 0, 256, 160); x.strokeStyle = "#241a0e"; x.lineWidth = 4; x.strokeRect(4, 4, 248, 152);
          x.fillStyle = "#241a0e"; x.font = "bold 20px Georgia"; x.textAlign = "center";
          let line = "", y = 55; headline.split(" ").forEach(w => { const t = line + w + " "; if (x.measureText(t).width > 220 && line) { x.fillText(line, 128, y); line = w + " "; y += 24; } else line = t; }); x.fillText(line, 128, y);
          const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); s.name = "office-page"; s.scale.set(.42, .26, 1); return s;
        }
        function buildEndlessWorld(idx, bright) {
          const dark = ES.dark, pal = dark ? DARK_PAL : BRIGHT_PAL, lamp = (x, z, c, i, r) => { const l = new THREE.PointLight(c, i, r); l.position.set(x, 2.3, z); l.userData.workBase={i,r,strip:false};workLamps.push(l);levelGroup.add(l); };
          DOOR_X = ES.corridorLength;
          ES.corridorWalls.forEach(w => wallBox(...w));
          for (let lx = 4; lx <= DOOR_X - 3; lx += 10) lamp(lx, 0, bright ? 0xffffff : 0xcab6ee, bright ? 0.7 : EN_LIGHT.mainI, bright ? 9 : EN_LIGHT.mainR);   // few lights: phones pay per point light
          if (dark) addSchoolPosters(DOOR_X, 1, EL.hallClear(ES.layoutVersion) / 2 - 0.01);   // flush on the inner wall face, 1.2 in v1 and 1.5 in v2
          AREAS = ES.areas.map((a, i) => ({ ...a, mat: areaMat(pal[(i + (ES.decorSeed & 7)) % pal.length]), furniture: dark ? "desk" : "cubicle", noSolid: true }));
          AREAS.forEach(a => { a.walls.forEach(w => wallBox(w[0], w[1], w[2], w[3], a.mat)); const [lx, lz] = a.lights[2]; lamp(lx, lz, 0xfff3d0, dark ? EN_LIGHT.areaI : 0.3, dark ? EN_LIGHT.areaR : 8); });
          if (ES.decor) buildDecor(ES.decor); else AREAS.forEach(a => dressArea(a, dark));   // v2: pieces come from the validated layout (outside the walking lane); a saved v1 section keeps its old props
          buildLockers();
          const pages = LEVELS[idx].pages;
          if (dark) ES.objectives.forEach(o => { const l = new THREE.PointLight(0xc4b79b, 0.48, 1.8, 2); l.name = "school-desk-pool"; l.position.set(o.pagePos[0], 1.45, o.pagePos[2]); l.userData.deskLamp = true;deskLamps.push(l);levelGroup.add(l); });   // a small local pool at each paper desk
          DESKS = ES.objectives.map((o, i) => {
            const d = buildFurniture(dark ? "desk" : "cubicle", pages[i].deskLabel, pages[i].deskDate);
            d.position.set(o.pagePos[0], 0, o.pagePos[2]); d.rotation.y = o.deskYaw; levelGroup.add(d);
            collideRects.push({ ...ES.areas[o.areaId].deskRect }); return d;
          });
          MAIN_ANCHORS = ES.mainAnchors;
          PAGE_POS = ES.objectives.map(o => new THREE.Vector3(o.pagePos[0], 0.60, o.pagePos[2]));
          AREA_DOOR_X = AREAS.map(a => a.anchors[0][0]);
          pageObjs = PAGE_POS.map((pos, i) => {
            if (state.found[0][i]) return null;
            const s = paperSprite(pages[i].title, i); s.position.copy(pos); levelGroup.add(s);
            return { sprite: s, light: null, base: pos.y };
          });
          visionDots = PAGE_POS.map(() => xraySprite("#c9ff59", .8));
          const pts = new THREE.BufferGeometry(); pts.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3 * TRAIL_MAX), 3)); pts.setDrawRange(0, 0);
          trail = new THREE.Points(pts, new THREE.PointsMaterial({ color: 0xc9ff59, size: 0.1, depthWrite: false })); trail.frustumCulled = false; trail.visible = false; levelGroup.add(trail);
        }
        const TRAIL_MAX = 128;
        // dots every 0.5 units, stretched to total/(TRAIL_MAX-1) when the revealed route is longer than the buffer; every dot lies ON the route polyline, so no shortcut crosses a wall
        function updateTrail() {
          const got = state.found[0].map((f, i) => f ? i : -1).filter(i => i >= 0), best = EL.nearestPaper(ES, player.x, player.z, got);
          if (!best) { trail.visible = false; return; }
          const path = EL.trimPath(best.path, fx.scentLen), a = trail.geometry.attributes.position, total = EL.pathLength(path), sp = Math.max(0.5, total / (TRAIL_MAX - 1));
          let n = 0, next = 0, acc = 0;
          for (let i = 1; i < path.length && n < TRAIL_MAX; i++) {
            const dx = path[i][0] - path[i - 1][0], dz = path[i][1] - path[i - 1][1], len = Math.hypot(dx, dz); if (len < 1e-9) continue;
            for (; next <= acc + len + 1e-9 && n < TRAIL_MAX; next += sp) { const u = (next - acc) / len; a.setXYZ(n++, path[i - 1][0] + dx * u, 0.05, path[i - 1][1] + dz * u); }
            acc += len;
          }
          a.needsUpdate = true; trail.geometry.setDrawRange(0, n); trail.visible = n > 0;
        }
        function buildDecor(list) {
          const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }), M = { locker: m(0x3d5a6b), cabinet: m(0x6b6f78), chair: m(0x8d633e), bin: m(0x4a4f58), bag: m(0xb85272), papers: m(0xe5dec8), ball: m(0xde782c), trim: m(0x23262c) };
          const box = (g, w, h, dd, mt, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), mt); o.position.set(x, y, z); g.add(o); return o; };
          for (const d of list) {
            const g = new THREE.Group(); g.name = "decor-" + d.kind; g.position.set(d.x, 0, d.z); g.rotation.y = d.yaw; levelGroup.add(g);   // local +z faces away from the wall
            if (d.solid) collideRects.push({ ...d.rect });
            if (d.kind === "locker") { box(g, d.w, 1.9, d.d, M.locker, 0, 0.95, 0); box(g, 0.025, 1.5, 0.02, M.trim, 0, 0.95, d.d / 2 + 0.005); box(g, d.w * 0.6, 0.05, 0.02, M.trim, 0, 1.6, d.d / 2 + 0.005); }
            else if (d.kind === "cabinet") { box(g, d.w, 1.25, d.d, M.cabinet, 0, 0.625, 0); for (const y of [0.35, 0.75, 1.1]) box(g, d.w * 0.8, 0.03, 0.02, M.trim, 0, y, d.d / 2 + 0.005); }
            else if (d.kind === "chair") { box(g, d.w * 0.9, 0.06, d.d * 0.9, M.chair, 0, 0.45, 0); box(g, d.w * 0.9, 0.5, 0.05, M.chair, 0, 0.72, -d.d * 0.4); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.04, 0.45, 0.04, M.trim, x * d.w * 0.4, 0.225, z * d.d * 0.4); }
            else if (d.kind === "bin") { const o = new THREE.Mesh(new THREE.CylinderGeometry(d.w * 0.5, d.w * 0.42, 0.5, 14), M.bin); o.position.y = 0.25; g.add(o); }
            else if (d.kind === "bag") { box(g, d.w, 0.4, d.d, M.bag, 0, 0.2, 0); box(g, d.w * 0.7, 0.14, 0.02, M.papers, 0, 0.18, d.d / 2 + 0.005); }
            else if (d.kind === "papers") { for (let k = 0; k < 3; k++) { const o = box(g, d.w * 0.7, 0.012, d.d * 0.7, M.papers, (k - 1) * 0.08, 0.008 + k * 0.012, (k - 1) * 0.05); o.rotation.y = (k - 1) * 0.5; } }
            else { const o = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), M.ball); o.position.y = 0.16; g.add(o); }
          }
        }
        function endlessTick(now, mDist) {
          visionDots.forEach((g, i) => { const po = pageObjs[i]; g.visible = !!po && fx.visionRange > 0 && deskRead.phase === "idle" && Math.hypot(PAGE_POS[i].x - player.x, PAGE_POS[i].z - player.z) <= fx.visionRange; if (g.visible) g.position.set(PAGE_POS[i].x, 0.7, PAGE_POS[i].z); });
          if (!dangerRing && monster) dangerRing = xraySprite("#ff3b6b", 1.5);
          if (dangerRing) { dangerRing.visible = fx.dangerRange > 0 && monster.visible && mDist <= fx.dangerRange; dangerRing.position.set(monster.position.x, 0.9, monster.position.z); }
          const hot = fx.hackleRange > 0 && monster.visible && mDist <= fx.hackleRange;
          if (cc.dataset.hackles !== (hot ? "1" : "")) cc.dataset.hackles = hot ? "1" : "";
          if (hot && !REDUCED && navigator.vibrate && now - lastVibe > 1500) { lastVibe = now; try { navigator.vibrate(40); } catch { /* not allowed */ } }
          if (fx.earsRange > 0 && monster.visible && mDist <= 6 + fx.earsRange && now - earsAt > 500 + mDist * 70) { earsAt = now; musicTone(96, 0.2, Math.min(0.12, 0.03 * fx.earsGain), "triangle"); }
          if (fx.scentLen > 0) { if (now - scentAt > 250) { scentAt = now; updateTrail(); } } else if (trail) trail.visible = false;
        }

        // ---- run flow: collect -> persisted offer -> pick -> (milestone) -> stand down. Every step writes the store first.
        const endHud = document.createElement("div"); endHud.className = "ce-hud"; endHud.setAttribute("aria-live", "off");
        if (ENDLESS) viewport.append(endHud);
        let overlayEl = null;
        const heartText = q => String(+(q / 4).toFixed(2));
        const svgNode = markup => { const t = document.createElement("template"); t.innerHTML = markup; return t.content.firstChild; };
        const traitIcon = id => svgNode(EL.traitIcon(id));
        // bounded: at most six heart icons, each drawn as four quarter regions (clockwise from top-left), plus the exact number.
        // Up to six hearts one region IS one quarter, so a heal advances exactly one region; colours are vars with today's values as fallback.
        const HEART_D = "M12 21s-8-5.2-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.8 12 21 12 21z", QUAD = [[0, 0], [12, 0], [12, 13], [0, 13]];
        const heartIcon = (n, cap, i) => { const id = "ceh" + i;
          const quads = QUAD.map(([x, y], k) => `<rect data-q="${i * 4 + k}" x="${x}" y="${y}" width="12" height="${k < 2 ? 13 : 11}" style="fill:${k < n ? "var(--ce-heart,#ff5a7a)" : k < cap ? "var(--ce-heart-empty,#3a1620)" : "transparent"}"/>`).join("");
          return svgNode(`<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><defs><clipPath id="${id}"><path d="${HEART_D}"/></clipPath></defs><g clip-path="url(#${id})">${quads}<path d="M12 3v19M2 13h20" style="stroke:var(--ce-heart-rule,#1a0a0e)" stroke-width="1" opacity=".75"/></g><path d="${HEART_D}" fill="none" style="stroke:var(--ce-heart,#ff5a7a)" stroke-width="1.6" stroke-linejoin="round"/></svg>`); };
        let healFx = null;   // the region a just-applied award filled; painted once, then cleared
        function paintEndHud() {
          if (!ENDLESS) return;
          const got = state.found[0].filter(Boolean).length, q = run.quarters, maxQ = fx.maxQuarters;
          byId("ccTally").textContent = "SECTION " + run.section + " · PAPERS " + got + "/3";
          endHud.textContent = "";
          const mk = (cls, text) => { const e = document.createElement("span"); e.className = cls; if (text !== undefined) e.textContent = text; endHud.append(e); return e; };
          const hr = mk("ce-hearts"); hr.setAttribute("role", "img"); hr.setAttribute("aria-label", heartText(q) + " of " + heartText(maxQ) + " hearts");
          // ponytail: past six hearts the regions are scaled (the number stays exact); per-quarter regions there would need more icons
          const exact = maxQ <= 24, icons = exact ? Math.ceil(maxQ / 4) : 6, filled = exact ? q : Math.round(q / maxQ * 24), capQ = exact ? maxQ : 24;
          for (let i = 0; i < icons; i++) hr.append(heartIcon(Math.max(0, Math.min(4, filled - i * 4)), Math.max(0, Math.min(4, capQ - i * 4)), i));
          const num = document.createElement("b"); num.className = "ce-num"; num.textContent = heartText(q); hr.append(num);
          if (healFx !== null) {
            const at = healFx; healFx = null;
            const cell = hr.querySelector(`[data-q="${exact ? at : Math.round(at / maxQ * 24)}"]`);
            if (cell && !REDUCED) cell.animate([{ opacity: .15 }, { opacity: 1, offset: .35 }, { opacity: .55, offset: .6 }, { opacity: 1 }], { duration: 650 });
            const plus = document.createElement("b"); plus.className = "ce-heal"; plus.textContent = "+¼"; plus.style.cssText = "margin-left:4px;font-size:13px;color:var(--ce-heart,#ff5a7a)"; hr.append(plus);
            plus.animate(REDUCED ? [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }] : [{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none", offset: .2 }, { opacity: 1, offset: .75 }, { opacity: 0, transform: "translateY(-6px)" }], { duration: 1100, fill: "forwards" });
          }
          for (const id of EL.TRAIT_IDS) { const n = run.traits[id]; if (n > 0) { const c = mk("ce-chip"); c.title = EL.perkById(id).name; const t = document.createElement("span"); t.textContent = "×" + n; c.append(traitIcon(id), t); } }
          bankedVal = Math.max(bankedVal, 4 + got * 20); paintMeter();
        }
        function closeOverlay() { overlayEl?.remove(); overlayEl = null; overlayOpen = false; }
        function overlay(label) {
          closeOverlay(); stopInput(); overlayOpen = true;
          const el = document.createElement("section"); el.className = "ce-ov"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", label);
          ctx.on(el, "pointerdown", e => e.stopPropagation()); ctx.on(el, "keydown", e => e.stopPropagation());
          viewport.append(el); overlayEl = el; return el;
        }
        const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
        const btn = (cls, onClick, ...kids) => { const b = node("button", cls); b.type = "button"; b.append(...kids); ctx.on(b, "click", onClick); return b; };
        function paperPage(head) { const a = node("article", "ce-paper"); a.append(node("header", "", "THE NAUSEOUS TIMES · SECTION " + run.section), node("h2", "", head)); return a; }
        function afterFlow() { closeOverlay(); if (deskRead.phase === "held") standDown(); protect(); }
        function openOffer() {
          const o = run.pendingOffer; if (!o) return;
          const art = ARTICLES[o.article % ARTICLES.length], el = overlay("Paper found, pick a trait"), pg = paperPage(art.title);
          const cards = node("div", "ce-cards");
          o.choices.forEach((c, i) => {
            const p = EL.perkById(c.perk), n = run.traits[c.perk] || 0, head = node("b", "", p.name); head.prepend(traitIcon(c.perk));
            cards.append(btn("ce-card", () => commitPick(i), head, node("i", "", n ? "×" + n + " → ×" + (n + 1) : "NEW · ×1"), node("span", "", EL.nextLine(c.perk, n))));
          });
          pg.append(node("p", "ce-stat", art.stat), node("small", "ce-src", art.src), node("h3", "", "PICK A TRAIT"), cards);
          el.append(pg); cards.querySelector("button")?.focus();
        }
        function commitPick(i) {
          const r = EL.pickOffer(run, i, store);
          if (r.error) { if (r.error === "stack limit") announce("That trait cannot stack any further."); return; }   // a second tap or a replayed offer is simply refused
          if (r.run.quarters > run.quarters) healFx = run.quarters;   // the award paid one quarter: pulse that one region
          run = r.run; store.best = r.best; persistRun(); applyFx(); paintEndHud();
          if (r.allTen) announce("All ten traits found. The hall keeps going.");
          afterFlow();
        }
        function openOver() {
          const el = overlay("Run over"), pg = paperPage("THE RUN IS OVER");
          pg.append(node("p", "ce-stat", "You reached section " + run.section + ". Your best is section " + store.best.section + ". Traits and hearts go with the run; your bests stay."),
            btn("ce-keep ce-go", () => { run = EL.newRun(newSeed()); scare.reset((run.seed ^ 0x5CA4E) >>> 0); persistRun(); closeOverlay(); endlessRebuild(); }, "New run")); el.append(pg); pg.querySelector("button")?.focus();
        }
        function endlessCollect(i) {
          const o = ES.objectives[i]; if (run.collected.includes(o.objectiveId)) return;
          const before = run;
          run = { ...run, collected: [...run.collected, o.objectiveId], papers: run.papers + 1, offerIdx: run.offerIdx + 1 };
          run.pendingOffer = EL.makeOffer(before, o.objectiveId, (run.section - 1) * 3 + i);
          state.found[0][i] = true; persistRun(); paintEndHud(); openOffer();       // paper + offer land in one write, before anything is shown
        }
        function endlessCapture() {
          if (!caught && !damageOk(performance.now())) return;   // the probe path asks the same question doCapture already asked
          workHold();run = EL.capture(run); persistRun(); paintEndHud(); stopInput();
          if (run.status === "over") { cc.dataset.caught = "true"; openOver(); return; }
          announce("Caught. " + heartText(run.quarters) + " hearts left. The papers you took stay taken.");
          ctx.timeout(() => {
            const r = EL.chooseRecovery(ES, monster.position.x, monster.position.z);
            player.x = r[0]; player.z = r[1]; player.yaw = -Math.PI / 2; player.pitch = 0; scare.step(r[0], r[1], true);
            caught = false; monster.visible = false; monsterWasVisible = false; chPath = null; respawnChaser(performance.now()); protect();
          }, 700);
        }
        function endlessExit() {
          transitioning = true;
          const r = EL.nextSection(run, store); run = r.run; store.best = r.best; persistRun();   // exactly one increment per accepted exit
          ctx.timeout(() => { endlessRebuild(); announce("Section " + run.section + "."); }, 250);
        }
        function endlessRebuild() {
          delete cc.dataset.caught; buildLevel(0); buildLevelTail(0);
          camera.position.set(player.x, EYE_H, player.z); camera.rotation.set(0, player.yaw, 0, "YXZ");
          deskRead.phase = "idle"; cc.removeAttribute("data-reading"); pawsEl.classList.remove("up"); stopInput(); stamina = 100; paintEndHud(); protect();
        }
        function endlessResume() {
          paintEndHud();
          if (run.status === "over") { cc.dataset.caught = "true"; openOver(); } else if (run.pendingOffer) openOffer();
        }
        let grants = 0;
        function endlessApi() {   // dev hook on window.__corgi.endless, like the other probes; the ordinary UI has no way to grant perks
          return {
            get work() {return workStatus();},
            get run() { return run; }, get layout() { return ES; }, get fx() { return fx; }, get catchRange() { return fx.catchRange; }, get chaseSpeed() { return chase.speed; },
            grant(id, n) {   // raising the max is not a refill: at most one award per grant, through the one healing function
              const grew = EL.perkEffects({ ...run.traits, [id]: n }).maxQuarters > fx.maxQuarters; run = { ...run, traits: { ...run.traits, [id]: n } }; run.quarters = Math.min(run.quarters, EL.maxQuarters(run));
              if (grew) { const a = EL.awardHealing(run, "grant:" + run.seed + ":" + run.section + ":" + (++grants)); if (a.delta) healFx = run.quarters; run = a.run; }
              applyFx(); persistRun(); paintEndHud(); },
            heal(awardId) { const a = EL.awardHealing(run, String(awardId)); if (a.delta) healFx = run.quarters; run = a.run; persistRun(); paintEndHud(); return a.delta; },
            setSection(n) { run = { ...run, section: n, encounters: EN.blank(n), collected: [] }; persistRun(); endlessRebuild(); },
            info() { const r = renderer.info; return { geometries: r.memory.geometries, textures: r.memory.textures, programs: r.programs ? r.programs.length : 0, calls: r.render.calls, lights: levelGroup.children.filter(o => o.isLight).length, children: levelGroup.children.length }; },
            teleport(x, z) { player.x = x; player.z = z; scare.step(x, z, true); }, protectUntil: () => protectUntil,
            scare: { armNow: () => scare.armNow(), get phase() { return scare.phase; }, get showing() { return scare.showing; }, ready: scare.ready, serialize: () => scare.serialize(), get audio() { return scare.audioDebug; } },   // tests only
            collectNow(i) { startDeskRead(i); }, openOffer, capture: () => endlessCapture(),
            locker: {   // probes only: the ordinary UI reaches lockers through the HIDE button
              get list() { return lockers; }, get state() { return lk; }, get encounter() { return enc; }, get look() { return lk.look; }, damageOk: () => damageOk(performance.now()),
              act: () => lockerAct(), near: i => { const l = lockers[i]; player.x = l.entry[0] - l.side * 0.0; player.z = l.entry[1] - l.side * 0.3; player.yaw = l.yawOut + Math.PI; scare.step(player.x, player.z, true); return l; },
              pause: () => cc.dispatchEvent(new CustomEvent("cc:pause")), resume: () => cc.dispatchEvent(new CustomEvent("cc:resume"))
            },
            chaseFrom(x, z) { monster.position.set(x, 0, z); monster.visible = true; chPath = null; startChase(performance.now()); }   // probe: seat the pursuer and start the hunt
          };
        }

        // ---- Round 2, section 2: the reading beat. Approach a desk, the page comes off it, the camera rises
        // to standing-on-hind-legs height while two paws come into frame -- then the book opens to the page just
        // found. deskRead is the one state machine for it; data-reading (set on the <article>) is what the kill
        // paths below check to suspend while the dog's back is to the hall. Yaw locks toward the desk itself
        // (PAGE_POS[i], which now sits on the desktop) rather than a separate authored point.
        const STAND_MS = 400;
        const deskRead = { phase: "idle", t0: 0, i: -1, baseYaw: 0, faceYaw: 0 };
        const pawsEl = byId("ccPaws");
        pawsEl.style.setProperty("--pawdur", REDUCED ? "0ms" : "400ms");
        function startDeskRead(i) {
          deskRead.phase = "rising"; deskRead.t0 = performance.now(); deskRead.i = i;
          deskRead.baseYaw = player.yaw;
          deskRead.faceYaw = Math.atan2(player.x - PAGE_POS[i].x, player.z - PAGE_POS[i].z);
          cc.setAttribute("data-reading", "1");
        }
        function finishRise() { deskRead.phase = "held"; pawsEl.classList.add("up"); if (ENDLESS) { endlessCollect(deskRead.i); return; } collect(deskRead.i); showBook(); goTo(deskRead.i + 1); }
        function standDown() {
          if (deskRead.phase !== "held") return false;
          deskRead.phase = "standing"; deskRead.t0 = performance.now();
          pawsEl.classList.remove("up"); showHunt();
          const i = deskRead.i, doorZ = i === 1 ? -1.35 : 1.35;   // the pickup haunt, now fired here instead of on pickup
          if (!LEVELS[state.level].handAuthored) haunt(new THREE.Vector3(AREA_DOOR_X[i], 0, doorZ), new THREE.Vector3(player.x, 0, player.z), 4300 + i * 1300);   // the dark school's monster is already hunting
          return true;
        }
        function finishStandDown() { deskRead.phase = "idle"; cc.removeAttribute("data-reading"); }
        deskStandDownHook = standDown;
        // read-only probe hook (BRIEF-0903b): confirms the desks exist and lets a harness script teleport the
        // player next to one to exercise the rise. Getters, not a snapshot -- DESKS and state.level now change
        // on every level transition. Never written to by game code; changes no behaviour. Removed in unmount():
        // it closes over THIS mount's player and level state, and left behind it would answer questions about,
        // and let a driver move, a school that is no longer in the document.
        window.__corgi = { player, deskRead, get desks() { return DESKS.length; }, get level() { return state.level; }, get doorLabel() { return LEVELS[state.level].doorLabel; }, get transition(){return roomCut?.stage||null;}, get battery(){return battery;}, get lives(){return state.lives;}, get dreamPhase(){return state.dreamPhase;}, get doorX(){return DOOR_X;}, get doorOpen(){return doorOpen;}, get pages(){return PAGE_POS.map(p=>({x:p.x,z:p.z}));}, get finalPages(){return finalPages?.position.clone()||null;}, get monster(){return monster;}, get door(){return doorLeaf;}, get school(){return schoolStatus();}, get chase(){return {active:chase.active,speed:chase.speed,stuckFor:chase.stuckFor};}, get camera(){return roomCut?.camera||camera;} };
        if (ENDLESS) window.__corgi.endless = endlessApi();
        // 0901 corner-trap fix. Root cause, found live by logging position + blocked() every frame while
        // scripting a diagonal hold into three different corners: the old test expanded each wall's AABB by R
        // on both axes independently, and the per-axis slide below tests each axis's candidate against the
        // OTHER axis's frame-START value, never the proposed pair together (chaining them was tried in round 2
        // and rejected -- it froze both axes solid the same way, just sooner). Diagonal movement can walk the
        // player up to within fractions of a unit of TWO perpendicular walls at once, at which point every
        // further diagonal step re-asks the same two already-blocked single-axis questions: a rejected axis
        // never updates, so the next frame tests the identical stuck position again, forever, for as long as
        // the player keeps holding into the corner.
        // blocked() is now a real circle-vs-rectangle test (clamp the query point onto the wall's own box,
        // compare distance to R) instead of a point-in-expanded-AABB test -- geometrically correct for the
        // player's actual collision radius, and it rounds the corner dead zone instead of squaring it.
        // depenetrate() is the actual escape guarantee: after the per-axis slide, if the player is still
        // overlapping any wall's padded circle, push straight out along whichever single axis needs the least
        // correction. Runs every frame regardless of input, so the very next move in ANY direction away from
        // the wall is free -- "escaped by a single opposing input," proven live in the harness (see README).
        function nearestOnRect(x, z, w) { return { x: Math.max(w.x0, Math.min(x, w.x1)), z: Math.max(w.z0, Math.min(z, w.z1)) }; }
        function blocked(x, z) { if(MODE==="public"&&state.level===0&&(x<OFFICE_BOX.x0+R||x>OFFICE_BOX.x1-R||z<OFFICE_BOX.z0+R||z>OFFICE_BOX.z1-R))return true;for (const w of collideRects) { const p = nearestOnRect(x, z, w); const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz < R * R) return true; } return false; }
        function depenetrate(x, z) {
          let px = x, pz = z;
          for (const w of collideRects) {
            const p = nearestOnRect(px, pz, w); const dx = px - p.x, dz = pz - p.z; const d = Math.hypot(dx, dz);
            if (d >= R) continue;
            if (d > 1e-4) { const push = (R - d) + 0.002; px += (dx / d) * push; pz += (dz / d) * push; }
            else px = w.x1 + R + 0.002;   // dead-on top of a wall face: pick a side, any side, and go
          }
          if(MODE==="public"&&state.level===0){px=Math.max(OFFICE_BOX.x0+R,Math.min(OFFICE_BOX.x1-R,px));pz=Math.max(OFFICE_BOX.z0+R,Math.min(OFFICE_BOX.z1-R,pz));}
          return { x: px, z: pz };
        }

        // ---- flashlight: drains while on, recharges while off, never a consumable
        const flash = new THREE.SpotLight(0xfff3d0, 0, 8, Math.PI / 6.5, 0.45, 1.4);
        camera.add(flash); camera.add(flash.target); flash.target.position.set(0, 0, -1);
        if (ENDLESS) { flash.target.position.set(0, 0.62, -7); flash.distance = 14; }   // Endless (intensity 14 in setFlash: r155+ physical units, 2.6 lit walls to only ~2x the ambient on a 0-255 scale): beam aimed 7 ahead at ~1 unit height (camera is 0.38) so it washes walls, doors and props down the hall, not just the floor
        let battery = 100, flashOn = false;
        function setFlash(on) { flashOn = !!(on && LEVELS[state.level].handAuthored && battery > 3); flash.intensity = flashOn ? (ENDLESS ? 14 : 2.6) : 0; flashBtn.setAttribute("aria-pressed", String(flashOn)); }
        ctx.on(flashBtn, "click", () => setFlash(!flashOn));

        // ---- sprint: hold Shift (desktop) or the SPRINT button (mobile), drains/recharges a stamina pool,
        // never a hard block on movement -- just slower once it's spent
        const sprintBtn = byId("ccSprintBtn"), stamFill = byId("ccStamFill");
        let stamina = 100, sprintHeld = false;
        ctx.on(sprintBtn, "pointerdown", () => { sprintHeld = true; sprintBtn.setAttribute("aria-pressed", "true"); });
        ["pointerup", "pointercancel", "pointerleave"].forEach(ev => ctx.on(sprintBtn, ev, () => { sprintHeld = false; sprintBtn.setAttribute("aria-pressed", "false"); }));

        // ---- look-drag: raw client deltas need no rect correction (a delta, not an absolute position)
        let dragging = false, lastX = 0, lastY = 0;
        function lookStart(x, y) { dragging = true; lastX = x; lastY = y; }
        function lookMove(x, y) {
          if (!dragging) return;
          const LOOK = ENDLESS ? store.settings.look : 1;
          player.yaw -= (x - lastX) * 0.0055 * LOOK; player.pitch = Math.max(-0.6, Math.min(0.6, player.pitch - (y - lastY) * 0.0045 * LOOK));
          lastX = x; lastY = y;
        }
        ctx.on(viewport, "pointerdown", e => { if (caught || transitioning || e.target === joy || joy.contains(e.target) || e.target === flashBtn || e.target === readBtn) return; lookStart(e.clientX, e.clientY); try { viewport.setPointerCapture(e.pointerId); } catch {} });
        ctx.on(viewport, "pointermove", e => lookMove(e.clientX, e.clientY));
        ["pointerup", "pointercancel", "pointerleave"].forEach(ev => ctx.on(viewport, ev, () => dragging = false));

        // ---- 0905 (G2): "get rid of the drag feature ... it just needs to be based off of where the mouse is."
        // This was a held/moved joystick that zeroed on release; it's tap-to-set now -- a tap or drag inside the
        // ring sets a heading that PERSISTS after release, so the dog keeps walking without the pointer held
        // down. Tapping the small dead zone at dead-centre stops him. Still its own getBoundingClientRect() plus
        // the event only (see the file's own note on the retired .channel zoom -- never clientWidth/offsetX).
        // A concrete tap mechanic, not just a relabelled drag: touch has no hover, so a full-viewport
        // mouse-position control would leave 390px with nothing to move it at all (Codex C4).
        let joyVec = { x: 0, y: 0 }, joyId = null;
        ctx.on(joy, "pointerdown", e => { joyId = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch {} updateJoy(e); e.stopPropagation(); });
        ctx.on(joy, "pointermove", e => { if (e.pointerId === joyId) { updateJoy(e); e.stopPropagation(); } });
        ["pointerup", "pointercancel"].forEach(ev => ctx.on(joy, ev, e => { if (e.pointerId === joyId) joyId = null; }));
        function updateJoy(e) {
          const r = joy.getBoundingClientRect();
          let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          const max = r.width / 2; const len = Math.hypot(dx, dy) || 1;
          if (len < max * 0.22) { joyVec = { x: 0, y: 0 }; joyNub.style.transform = ""; return; }   // centre tap: stop
          if (len > max) { dx = dx / len * max; dy = dy / len * max; }
          joyNub.style.transform = `translate(${dx}px, ${dy}px)`;
          joyVec = { x: dx / max, y: dy / max };
        }

        // ---- keyboard: WASD / arrows to move, F to flash, R to read the paper.
        // THESE TWO ARE BOUND TO WINDOW, which outlives every channel: a keydown left bound after a channel
        // change is a dead school reading the next channel's W key. ctx.on is what stops that.
        const keys = {};
        ctx.on(window, "keydown", e => { if (!hunting() || caught) return;
          if (roomCut) { if (e.key.toLowerCase() === 'f' && roomCut.stage === 'wake') leaveCut(); return; }
          keys[e.key.toLowerCase()] = true;
          if (e.key.toLowerCase() === "f") {if(roomCut?.stage==='wake')leaveCut();else setFlash(!flashOn);} if (e.key.toLowerCase() === "r" && !ENDLESS) showBook();
          if(!e.repeat){
            const key=e.key.toLowerCase();
            if(ENDLESS&&(key==='e'||key==='q'))workInput(key);
            else if(key==='e')lobbyUse();
          } });
        ctx.on(window, "keyup", e => keys[e.key.toLowerCase()] = false);

        function resize() {
          const w = viewport.clientWidth || 320, h = viewport.clientHeight || 320;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileRender ? 1 : 2));
          renderer.setSize(w, h, false);
          camera.aspect = w / h; camera.updateProjectionMatrix();
          heartVisual?.resize();
        }
        ctx.observe(new ResizeObserver(resize), viewport); resize();

        // One break-room set and one camera path, played forwards on entry and backwards on escape.
        let roomCut = null, breakRoomSet = null;
        const cut = document.createElement('section'); cut.id = 'ccTransition'; cut.hidden = true;
        cut.style.cssText = 'position:absolute;inset:0;z-index:100;display:none;place-content:center;text-align:center;color:#f3e4c7;padding:25px;font:18px Georgia';
        cut.setAttribute('role', 'dialog'); cut.setAttribute('aria-label', 'Break room');
        cut.innerHTML = '<h2></h2><p aria-live="polite"></p><button type="button" hidden>TURN ON THE FLASHLIGHT</button><a class="cc-app" href="/apps/corgi/" hidden>' + APP_OFFER + '</a>';
        viewport.append(cut);
        const cutTitle = cut.querySelector('h2'), cutText = cut.querySelector('p'), cutButton = cut.querySelector('button'), cutApp = cut.querySelector('.cc-app');
        ctx.on(cut, 'pointerdown', e => e.stopPropagation());
        ctx.on(cut, 'keydown', e => { if (e.key.toLowerCase() === 'f' && roomCut?.stage === 'wake') leaveCut(); e.stopPropagation(); });

        function stopInput() {
          for (const key of Object.keys(keys)) delete keys[key];
          joyVec = {x:0, y:0}; joyNub.style.transform = ''; dragging = false; sprintHeld = false;
          sprintBtn.setAttribute('aria-pressed', 'false');
        }
        function leaveCut() {
          const schoolWake = roomCut?.stage === 'wake';
          roomCut = null; transitioning = false; delete cc.dataset.transition;
          cut.hidden = true; cut.style.display = 'none'; stopInput(); setFlash(schoolWake);
          announce(schoolWake ? 'You woke up in the school. Find the three scary pictures. Then go out the back door.' : 'Back in the office. The dream is over.');
        }
        function returnToOffice() {
          state.level = 0; save();
          bankedVal = 4; liveVal = 0; paintMeter();
          buildLevel(0); buildLevelTail(0);
          player.x = DOOR_X - 2.3;
          camera.position.set(player.x, EYE_H, player.z); camera.rotation.set(0, player.yaw, 0, 'YXZ');
          deskRead.phase = 'idle'; cc.removeAttribute('data-reading'); pawsEl.classList.remove('up');
          stopInput(); stamina = 100; setFlash(false);
          repaintAll(); paintLeaf4(); goTo(0); showHunt(); paintHearts();
          byId('ccTally').textContent = 'PAGES ' + state.found[0].filter(Boolean).length + '/3';
          promptEl.classList.remove('show');
        }
        function getBreakRoomSet() {
          if (breakRoomSet) return breakRoomSet;
          const rs = new THREE.Scene(); rs.background = new THREE.Color(0x777b72);
          const rc = new THREE.PerspectiveCamera(68, viewport.clientWidth / viewport.clientHeight, .05, 40);
          rs.add(new THREE.HemisphereLight(0xf2e7c8, 0x554b47, 2));
          const box = (x,y,z,w,h,d,color) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({color,roughness:.85}));
            m.position.set(x,y,z); rs.add(m); return m;
          };
          box(0,-.12,-2,7,.2,12,0x76716a); box(0,2,-6,7,4,.2,0xa8ada0);
          box(-3.5,2,-2,.2,4,8,0x939b91); box(3.5,2,-2,.2,4,8,0x939b91);
          box(0,.65,-3,2.6,.12,1.25,0x795e3c);
          for (const x of [-1.1,1.1]) for (const z of [-3.5,-2.5]) box(x,.3,z,.09,.6,.09,0x474941);
          box(-2.4,.7,-4.9,1.4,1.4,.75,0xd3c9b5); box(-2.4,1.6,-4.9,.48,.5,.45,0x2e3434);
          box(-2.4,1.8,-4.65,.18,.16,.08,0x965f3c);
          box(2.4,.55,-4.6,1.5,1.1,1,0x665866); box(2.4,1.05,-5,1.5,.9,.25,0x665866);
          for (const x of [-.5,.5]) {
            const cup = new THREE.Mesh(new THREE.CylinderGeometry(.13,.1,.2,12), new THREE.MeshStandardMaterial({color:0xe5d4b9}));
            cup.position.set(x,.81,-3); rs.add(cup);
          }
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1,.8), new THREE.MeshBasicMaterial({map:signTexture('BREAK ROOM','REST YOUR EYES.')}));
          sign.position.set(0,2.3,-5.85); rs.add(sign);
          gl.extra.push({dispose(){rs.traverse(o => {o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});}});
          breakRoomSet = {scene:rs,camera:rc}; return breakRoomSet;
        }
        function openCut(stage) {
          transitioning = true; cc.dataset.transition = 'true'; setFlash(false); stopInput();
          monster.visible = false; ghost.active = false; creep.active = false;
          cut.hidden = false; cut.style.display = 'grid'; cut.style.background = 'transparent'; cutButton.hidden = true; cutApp.hidden = true;
          promptEl.classList.remove('show');
          roomCut = {stage,start:performance.now(),...getBreakRoomSet()};
        }
        function enterBreakRoom() {
          openCut(state.lives === 0 ? 'retry' : 'enter');
          cutTitle.textContent = state.lives === 0 ? 'NO PAPER HEARTS LEFT.' : 'BREAK TIME.';
          cutText.textContent = state.lives === 0 ? 'Your office pages are saved. Start a new dream with three fresh paper hearts.' : 'Just a minute. You earned it.';
          if (state.lives === 0) { cutButton.textContent = 'START A NEW DREAM'; cutButton.hidden = false; cutButton.focus(); }
        }
        function startDreamEnding() {
          state.dreamPhase = 'ending'; save();
          bankedVal = 4; liveVal = 0; paintMeter();
          openCut('dream-wake');
          cutTitle.textContent = 'THE BREAK ROOM.'; cutText.textContent = 'The pages slip from your paws. You open your eyes.';
          announce(cutText.textContent);
        }
        ctx.on(cutButton, 'click', () => {
          if (roomCut?.stage === 'dream-message') {
            roomCut.stage = 'dream-leave'; roomCut.start = performance.now(); cutButton.hidden = true;
            cutTitle.textContent = ''; cutText.textContent = 'Time to go back to the office.';
          } else if (roomCut?.stage === 'retry') { restartDream(state); save(); paintHearts(); enterBreakRoom(); }
          else leaveCut();
        });
        function renderBreakRoom(q, seconds) {
          const pose = breakRoomPose(seconds, REDUCED);
          q.camera.position.set(0,pose.y,pose.z); q.camera.rotation.set(pose.pitch,0,pose.roll);
          q.camera.aspect = viewport.clientWidth / viewport.clientHeight; q.camera.updateProjectionMatrix();
          renderer.render(q.scene,q.camera); return pose;
        }
        function tickBreakRoom(now) {
          if (!roomCut) return false;
          const q = roomCut, t = (now - q.start) / 1000;
          if (q.stage === 'enter') {
            const pose = renderBreakRoom(q,t);
            cut.style.background = 'rgba(0,0,0,' + pose.darkness + ')';
            if (t > 2.5) { cutTitle.textContent = ''; cutText.textContent = 'Your eyes are so heavy.'; }
            if (t > 4.1) {
              q.stage = 'loading'; cut.style.background = '#000'; cutTitle.textContent = ''; cutText.textContent = '';
              ctx.timeout(() => {
                if (!gl || session !== mine) return;
                try {
                  advanceLevel(); buildLevel(state.level); buildLevelTail(state.level); transitioning = true;
                  paintMeter();
                  repaintAll(); paintLeaf4(); goTo(0); showHunt(); deskRead.phase = 'idle'; cc.removeAttribute('data-reading');
                  byId('ccTally').textContent = 'PICTURES ' + state.found[state.level].filter(Boolean).length + '/3';
                  camera.position.set(player.x,EYE_H,player.z); camera.rotation.set(0,player.yaw,0,'YXZ');
                  q.stage = 'wake'; q.start = performance.now();
                } catch (error) { console.error('School transition failed',error); cutTitle.textContent = 'The school could not load.'; cutText.textContent = 'Reload to wake up here. Your pages are saved.'; }
              },120);
            }
          } else if (q.stage === 'wake') {
            renderer.render(scene,camera); cut.style.background = 'rgba(0,0,0,' + (1-Math.min(.3,t*.18)) + ')';
            cutTitle.textContent = 'THIS IS NOT THE BREAK ROOM.';
            cutText.textContent = 'Find the three scary pictures. Then find the pages past the back door. You have ' + state.lives + ' paper hearts. Your flashlight recharges when it is off.';
            cutButton.textContent = 'TURN ON THE FLASHLIGHT';
            if (cutButton.hidden) { cutButton.hidden = false; cutButton.focus(); }
          } else if (q.stage === 'dream-wake') {
            const progress = Math.min(1,t / (REDUCED ? .3 : 1.5));
            const pose = renderBreakRoom(q,4.1-progress*1.5);
            cut.style.background = 'rgba(0,0,0,' + pose.darkness + ')';
            if (progress === 1) {
              q.stage = 'dream-message';
              cutTitle.textContent = 'OH THANK MOM, IT WAS JUST A DREAM.';
              cutText.textContent = 'The school is gone. You are safe in the break room.';
              cutButton.textContent = 'LEAVE THE BREAK ROOM'; cutButton.hidden = false; cutButton.focus();
              announce('Oh thank Mom, it was just a dream.');
            }
          } else if (q.stage === 'dream-message') {
            renderBreakRoom(q,2.6); cut.style.background = 'rgba(0,0,0,.28)';
          } else if (q.stage === 'dream-leave') {
            const progress = Math.min(1,t / (REDUCED ? .3 : 2.6));
            renderBreakRoom(q,2.6*(1-progress)); cut.style.background = 'rgba(0,0,0,.12)';
            if (progress === 1) {
              state.dreamPhase = 'done'; returnToOffice(); transitioning = true;
              q.stage = 'done'; cutTitle.textContent = 'BREAK TIME IS OVER.';
              cutText.textContent = 'You made it out. The pages are safe. Your file is open.';
              cutButton.textContent = 'BACK TO THE OFFICE'; cutButton.hidden = false; cutButton.focus();
              cutApp.hidden = false;   // every finish re-offers the download; the tour's reward card only fires the first time
              markLevelComplete(LEVELS.length - 1);
            }
          } else if (q.stage === 'done') { renderer.render(scene,camera); }
          else if (q.stage === 'retry') { renderBreakRoom(q,0); cut.style.background = 'rgba(0,0,0,.5)'; }
          return true;
        }

        // ---- timecode
        let secs = 0; ctx.interval(() => { if (hunting()) { secs++; const m = String(Math.floor(secs / 60)).padStart(2, "0"), s = String(secs % 60).padStart(2, "0"); tcEl.textContent = `${m}:${s}`; } }, 1000);

        let doorSeen = false;
        let last = performance.now(),pendingFrame=false;
        function queueFrame(){
          if(!pendingFrame&&!appPaused&&gl&&session===mine){
            pendingFrame=true;ctx.frame(frame);
          }
        }
        function frame(now) {
          pendingFrame=false;
          // unmounted: stop before touching the scene. ctx cancels the pending frame as well, so this guard
          // is the belt to that braces - what it actually prevents is a frame already in flight when
          // unmount() ran from rendering into a disposed renderer.
          if (!gl || session !== mine || appPaused) return;
          const dt = Math.max(0, Math.min(50, now - last)) / 1000; last = now;
          heartVisual?.render(now, state.lives, heartCortisol);
          if (ENDLESS) { const g = !document.hidden && hunting() && !caught && !transitioning && !audioHeld; if (g !== scareGate) { scareGate = g; if (g) scare.resume(); else scare.suspend(); } }
          if(tickBreakRoom(now)){queueFrame();return;}

          // C035: the hall is not up, so the hall does not run. Everything below this line IS the world --
          // movement, stamina, the camera, the flashlight battery, page pickups, the door, the monster's
          // slide and creep, the static and the two kill paths -- and none of it belongs to a visitor who is
          // reading the newspaper or standing at the desk terminal. `last` is advanced above, so the frame
          // that resumes gets an ordinary dt instead of the whole pause. The two ABSOLUTE stamps below have
          // to be carried across it by hand: ghost.t0 is a start time compared against `now`, so a haunt in
          // flight when the book went up would snap straight to its endpoint the moment it came down, and
          // monsterVisibleAt is the 600ms no-spawn-kill grace, which reading the paper must not burn through.
          // This is the same freeze the watched-dead-on branch below already performs on ghost.t0.
          if (!hunting() || caught || scareShowing) {
            if(ENDLESS)workHold();
            if (!useBtn.hidden) useBtn.hidden = true;
            if (ghost.active) ghost.t0 += dt * 1000;
            if (monster.visible) monsterVisibleAt += dt * 1000;
            if (ENDLESS && protectUntil > now) protectUntil += dt * 1000;   // a pause neither spends nor refills protection
            queueFrame();
            return;
          }

          tickLamps(now);
          cueLeft=Math.max(0,cueLeft-dt);
          // movement
          let mx = 0, mz = 0;
          if (keys.w || keys.arrowup) mz -= 1; if (keys.s || keys.arrowdown) mz += 1;
          if (keys.a || keys.arrowleft) mx -= 1; if (keys.d || keys.arrowright) mx += 1;
          mx += joyVec.x; mz += joyVec.y;
          const mlen = Math.hypot(mx, mz);
          const wantSprint = (keys.shift || sprintHeld) && stamina > 2 && mlen > 0.05;
          if (wantSprint) stamina = Math.max(0, stamina - dt * 26 * (ENDLESS ? fx.drainMul : 1)); else stamina = Math.min(100, stamina + dt * 15 * (ENDLESS ? fx.regainMul : 1));
          stamFill.style.setProperty("--stam", stamina.toFixed(0));
          if (ENDLESS) lockerTick(now, dt);
          const lockerHeld = ENDLESS && LK.inLocker(lk);   // scripted entry/exit and the hidden view own the camera; no walking
          if (mlen > 0.05 && deskRead.phase === "idle" && !lockerHeld) {   // Round 2: movement ignored while rising, held or standing down
            mx /= Math.max(mlen, 1); mz /= Math.max(mlen, 1);
            const fwdX = -Math.sin(player.yaw), fwdZ = -Math.cos(player.yaw);   // not fx: that name is the Endless perk table read just below
            const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
            const curSpeed = SPEED * (ENDLESS ? fx.speedMul : 1) * (wantSprint ? 1.7 : 1);   // chaser speed never reads this
            const dx = (fwdX * -mz + rx * mx) * curSpeed * dt, dz = (fwdZ * -mz + rz * mx) * curSpeed * dt;
            // both axes tested against the frame-START position, never chained -- chaining (testing z against
            // the just-updated x) let a room's back corner freeze both axes solid while diagonal was held, since
            // a rejected move never updates position, so the next frame re-asked the identical stuck question
            // (found live 2026-08-31, round 2; workaround was avoiding diagonal input entirely). Independent
            // tests always admit whichever single axis is actually open, which is what makes a wall a slide.
            const x0 = player.x, z0 = player.z;
            const nx = x0 + dx; if (!blocked(nx, z0)) player.x = nx;
            const nz = z0 + dz; if (!blocked(x0, nz)) player.z = nz;
          }
          if (blocked(player.x, player.z)) { const r = depenetrate(player.x, player.z); player.x = r.x; player.z = r.z; }
          if (ENDLESS && !transitioning && run.status === "active" && deskRead.phase === "idle" && !cc.hasAttribute("data-reading")) { scare.tick(dt); scare.step(player.x, player.z); }   // only real play ticks the scare clock

          let camY = EYE_H + (mlen > 0.05 && !REDUCED ? Math.abs(Math.sin(now / 130)) * 0.02 : 0), camPitch = player.pitch, camYaw = player.yaw;
          if (deskRead.phase === "rising" || deskRead.phase === "standing") {
            const rising = deskRead.phase === "rising", dur = (rising ? (REDUCED ? 150 : 700) : STAND_MS) * (ENDLESS ? fx.readTime : 1);
            const p = Math.min(1, (now - deskRead.t0) / dur), e = 1 - Math.pow(1 - p, 3);
            const y0 = rising ? EYE_H : 0.95, y1 = rising ? 0.95 : EYE_H;
            const pitch0 = rising ? 0 : 0.44, pitch1 = rising ? 0.44 : 0;
            const yaw0 = rising ? deskRead.baseYaw : deskRead.faceYaw, yaw1 = rising ? deskRead.faceYaw : deskRead.baseYaw;
            camY = y0 + (y1 - y0) * e; camPitch = pitch0 + (pitch1 - pitch0) * e; camYaw = yaw0 + (yaw1 - yaw0) * e;
            if (p >= 1) { if (rising) finishRise(); else finishStandDown(); }
          } else if (deskRead.phase === "held") { camY = 0.95; camPitch = 0.44; camYaw = deskRead.faceYaw; }
          const lv = lockerHeld ? lockerCam() : null;
          if (lv) { camera.position.set(lv.x, lv.y, lv.z); camera.rotation.set(lv.pitch, lv.yaw, 0, "YXZ"); }
          else { camera.position.set(player.x, camY, player.z); camera.rotation.set(camPitch, camYaw, 0, "YXZ"); }
          const lookFx = -Math.sin(player.yaw), lookFz = -Math.cos(player.yaw);   // forward, needed even when not moving (the reflection's facing check below)

          // flashlight battery
          if (flashOn) { battery = Math.max(0, battery - dt * .55); if (battery <= 0) setFlash(false); }
          else battery = Math.min(100, battery + dt * 3.5);
          batFill.style.setProperty("--bat", battery.toFixed(0));

          // page pickups: an interact prompt shows once near and looking at one, before the tighter pickup
          // radius actually triggers -- so there's always a visible "found it" beat before the grab, not just
          // an instant silent counter tick. Pickup itself stays proximity-based (a walked-to pickup, not a
          // button press) but now fires a brief zoom/flash jolt, the classic paper-grab beat.
          let anyPrompt = false;
          const pickR = ENDLESS ? 0.9 * fx.readReach : 0.9;
          pageObjs.forEach((po, i) => {
            if (!po) return;
            if(!LEVELS[state.level].handAuthored)po.sprite.position.y = po.base + Math.sin(now / 500 + i) * 0.015;   // stirring on the desk, not levitating
            const ddx = po.sprite.position.x - player.x, ddz = po.sprite.position.z - player.z;
            const d = Math.hypot(ddx, ddz);
            const facing = d > 0.05 && (lookFx * ddx / d + lookFz * ddz / d) > 0.3;
            if (d < pickR && deskRead.phase === "idle" && (!ENDLESS || sightClear(po.sprite.position.x, po.sprite.position.z))) {
              po.sprite.removeFromParent(); po.light?.removeFromParent(); pageObjs[i] = null;
              viewport.classList.remove("cc-jolt"); void viewport.offsetWidth; viewport.classList.add("cc-jolt");
              startDeskRead(i);   // Round 2: the rise begins here; collect() and the haunt fire later (finishRise/standDown)
            } else if (d < 1.7 && facing) {
              anyPrompt = true;
              promptEl.textContent = "A PAGE. STAND UP.";
              promptEl.classList.add("show");
            }
          });

          if (ENDLESS && lockerPrompt()) { anyPrompt = true; promptEl.classList.add("show"); }

          // trophy case reflection: pinned to the glass's own projected screen position every frame, like the
          // page sprites, so it sits ON the case rather than parked in a screen corner. Shows only when near it
          // AND actually looking toward it AND it's in the camera's frustum -- a found reveal, not a HUD panel.
          if (trophyGlass) {
            const dTrophy = Math.hypot(player.x - TROPHY_AT.x, player.z - TROPHY_AT.z);
            const tdx = TROPHY_AT.x - player.x, tdz = TROPHY_AT.z - player.z, tlen = Math.hypot(tdx, tdz) || 1;
            const facing = (lookFx * tdx / tlen + lookFz * tdz / tlen) > 0.45;
            trophyGlass.getWorldPosition(reflVec); reflVec.project(camera);
            const inFrustum = reflVec.z < 1 && Math.abs(reflVec.x) < 0.96 && Math.abs(reflVec.y) < 0.96;
            const show = dTrophy < 1.9 && facing && inFrustum;
            reflectEl.classList.toggle("show", show);
            if (show) {
              const vw = viewport.clientWidth, vh = viewport.clientHeight;
              reflectEl.style.left = ((reflVec.x * 0.5 + 0.5) * vw).toFixed(0) + "px";
              reflectEl.style.top = ((-reflVec.y * 0.5 + 0.5) * vh).toFixed(0) + "px";
            }
          } else reflectEl.classList.remove("show");

          // locked door / level transition (3.6): three pages open THIS level's own next door; walking past it
          // once open rebuilds the scene for the next level. The third level's door never opens -- doorLabel is
          // null, there is nothing after it.
          if (!doorSeen && player.x > DOOR_X - 1.7) {
            doorSeen = true;
            announce(MODE === 'public' && state.dreamPhase === 'done' ? 'Break time is over. You made it out of the dream.' : LEVELS[state.level].doorLabel ? (state.found[state.level].every(Boolean) ? (doorLeaf ? 'The break room door is open. Walk up to it.' : `The door to ${LEVELS[state.level].doorLabel} is open. Go on.`) : `The hall ends here. ${LEVELS[state.level].doorLabel}. Locked. Find the three pages first.`) : "The hall ends here. There is nothing past it.");
          }
          // 2026-10-03: the break room door stays CLOSED after the pages are found until the dog walks up and looks at
          // it (within 1.9u, facing dot > 0.3); only then does doorOpen flip, its collide rect go, and the leaf swing.
          let doorNearFacing = false;
          if (doorLeaf && !doorOpen) {
            const ddx = DOOR_X - player.x, ddz = -player.z, dd = Math.hypot(ddx, ddz) || 1;
            doorNearFacing = dd < 1.9 && (lookFx * ddx / dd + lookFz * ddz / dd) > 0.3;
            if (doorNearFacing && !state.found[state.level].every(Boolean)) { anyPrompt = true; promptEl.textContent = "LOCKED. FIND THE PAGES."; promptEl.classList.add("show"); }
          }
          if (LEVELS[state.level].doorLabel && !doorOpen && state.found[state.level].every(Boolean) && (MODE !== "public" || (state.dreamPhase === "hunt" && (state.level === 0 || canOpenBackDoor(state)))) && (!doorLeaf || doorNearFacing)) {
            doorOpen = true;
            collideRects.splice(doorRectIdx, 1);
            if (doorLeaf) {
              doorOpening = true; doorOpenT0 = now; announce("The break room door swings open."); doorCreak();
              doorPlaque.material.map?.dispose(); doorPlaque.material.map = signTexture("BREAK ROOM", "OPEN. GO ON."); doorPlaque.material.needsUpdate = true;
            } else {
              doorMesh.position.z = 2.6;
              doorMesh.material.map?.dispose();
              doorMesh.material.map = signTexture("OPEN. GO ON.", LEVELS[state.level].doorLabel);
              doorMesh.material.map.colorSpace = THREE.SRGBColorSpace; doorMesh.material.needsUpdate = true;
            }
          }
          if (doorLeaf && doorOpening) {   // swing away from the dog over 1.1s, ease-out
            const p = Math.min(1, (now - doorOpenT0) / (REDUCED ? 150 : 1100));
            doorLeaf.rotation.y = -1.9 * (1 - Math.pow(1 - p, 3));
            if (p >= 1) doorOpening = false;
          }
          if (ENDLESS && doorOpen && !transitioning && player.x > DOOR_X - 0.4) endlessExit();
          if (doorOpen && !transitioning && state.level < LEVELS.length - 1 && player.x > DOOR_X - 0.4) {
            transitioning = true;
            // 0905: public's door doesn't lead to a fourth level (LEVELS_PUBLIC has exactly one entry) -- it
            // leads to the head office's desk instead. See enterHeadOffice(), defined with the desk-terminal UI.
            if (state.level < LEVELS.length - 1) { if(MODE==="public"&&state.level===0)enterBreakRoom();else ctx.timeout(() => { advanceLevel(); buildLevel(state.level); buildLevelTail(state.level); repaintAll(); paintLeaf4(); goTo(0); transitioning = false; }, 250); }
          }

          if (finalPages && canOpenBackDoor(state) && deskRead.phase === 'idle') {
            const distance = Math.hypot(player.x - finalPages.position.x, player.z - finalPages.position.z);
            if (distance < 2.5) { anyPrompt = true; promptEl.textContent = 'THE FINAL PAGES. COME CLOSER.'; promptEl.classList.add('show'); }
            if (distance < 1.15) { finalPages.visible = false; startDreamEnding(); queueFrame(); return; }
          }

          // monster. OFFICE: slides while off-frame or at the edge, holds still when watched dead-on (this only
          // changes whether the existing slide is allowed to progress). DARK SCHOOL (handAuthored, 2026-10-03): after his
          // opening appearance he CHASES at CHASE_SPEED -- see tickChase -- and still freezes when watched dead-on.
          if(ENDLESS)workAdvance(now,dt);
          if(school)schoolTick(dt,lookFx,lookFz);
          let monsterOnscreen = false, monsterCentered = false, monsterDist = 99;
          if (monster.visible) {
            if (!monsterWasVisible) monsterVisibleAt = now;
            monsterVec.copy(monster.position); monsterVec.y = camera.position.y; monsterVec.project(camera);
            monsterOnscreen = monsterVec.z < 1 && Math.abs(monsterVec.x) < 1.05 && Math.abs(monsterVec.y) < 1.05;
            monsterCentered = monsterOnscreen && Math.abs(monsterVec.x) < 0.22 && Math.abs(monsterVec.y) < 0.3;
            monsterDist = Math.hypot(monster.position.x - player.x, monster.position.z - player.z);
            if (ENDLESS && monsterOnscreen && !sightClear(monster.position.x, monster.position.z)) monsterOnscreen = monsterCentered = false;   // real sight only; outlines are not sight
            if (ghost.active) {
              if (monsterCentered) { ghost.t0 += dt * 1000; }   // watched dead-on: freeze the slide's progress
              else {
                const p = Math.min(1, (now - ghost.t0) / ghost.dur);
                monster.position.lerpVectors(ghost.from, ghost.to, p);
                if (p >= 1) {
                  ghost.active = false;
                  // 0901: the Slender loop. A haunt that lands close to the player creeps instead of hiding --
                  // watching him dead-on freezes the creep (still builds static, same as any slide), looking
                  // away lets him close the gap. Ends by being watched out (hides, same as before) or by reaching
                  // touch range, where the kill check below takes it from there.
                  // Landing distance, not the frame-stale monsterDist computed above (before this lerp): that
                  // was still measuring the monster's PREVIOUS position, so a haunt landing close never read as
                  // close and the creep branch below never fired -- found live, the first time this was tested,
                  // by logging monsterDist across a haunt end and seeing it never dip under the threshold.
                  const landDist = Math.hypot(monster.position.x - player.x, monster.position.z - player.z);
                  if (LEVELS[state.level].handAuthored) startChase(now);   // dark school: the opener lands, then he hunts instead of hiding
                  else if (landDist < 3.5) { creep.active = true; creep.watchedMs = 0; }
                  else hideTimer = ctx.timeout(() => { monster.visible = false; hideTimer = null; }, 500);
                }
              }
              monster.lookAt(player.x, monster.position.y, player.z);
            } else if (creep.active) {
              if (monsterCentered) {
                creep.watchedMs += dt * 1000;
                if (creep.watchedMs >= 2000) { creep.active = false; monster.visible = false; }
              } else {
                creep.watchedMs = 0;
                const cdx = player.x - monster.position.x, cdz = player.z - monster.position.z, cd = Math.hypot(cdx, cdz) || 1;
                const step = Math.min(CREEP_SPEED * dt, cd);
                monster.position.x += cdx / cd * step; monster.position.z += cdz / cd * step;
              }
              monster.lookAt(player.x, monster.position.y, player.z);
            } else if (chase.active && (!school||(!document.hidden&&!transitioning&&deskRead.phase==='idle'&&!cc.hasAttribute('data-reading')))) {
              tickChase(now, dt, monsterCentered, monsterOnscreen);
            }
            if (LEVELS[state.level].handAuthored) poseCrawl(now, dt, monsterCentered);
            // touch-range kill: visible at least 600ms (no spawn-kills), close enough -- he can take you from
            // behind, whether or not you're facing him. Static-maxout kill is the other path, below. LIVE ONLY --
            // "the suited figure does NOT kill you" in public mode is the one behaviour difference the mode makes.
            if (LEVELS[state.level].handAuthored && !caught && !cc.hasAttribute("data-reading") && (now - monsterVisibleAt) >= 600 && (!ENDLESS || damageOk(now)) && (ENDLESS ? (monsterDist < fx.catchRange || chase.contact) && sightClear(monster.position.x, monster.position.z) : monsterDist < 1.1)) doCapture();   // Endless: an unobstructed line, never through a wall or corner
          }
          monsterWasVisible = monster.visible;

          // 0905: public mode's obstacle talks instead of killing -- a random deadline line while he's in range,
          // refreshed every few seconds rather than every frame so it reads as speech, not a flicker.
          if (MODE === "public" && monster.visible && monsterDist < 3.4) {
            if (!talkLine || now - talkPickedAt > 4500) { const lines = LEVELS[state.level].handAuthored ? SCHOOL_LINES : DEADLINE_LINES; talkLine = lines[Math.floor(rnd() * lines.length)]; talkPickedAt = now; }
            anyPrompt = true; promptEl.textContent = talkLine; promptEl.classList.add("show");
          }
          if(style.captions&&cueLeft===0){
            const dx=monster.position.x-player.x,dz=monster.position.z-player.z;
            const audible=monster.visible&&monsterDist<7&&!lockerHeld;
            const next=audible?SC.proximity(dx,dz,lookFx,lookFz,monsterDist):'';
            if(captionEl.textContent!==next)captionEl.textContent=next;
          }
          lobbyTick(lookFx, lookFz);   // optional office actions; hidden whenever the hall is paused
          if (!anyPrompt) promptEl.classList.remove("show");

          // static proximity effect: ramps faster watched dead-on than seen at the edge, decays once he's
          // off-frame or far. Escalates with pages found. Distinct from the ambient Rung 3 grain: it also
          // drives a dedicated coarse white-noise canvas layer, much blockier and brighter than the fine
          // feTurbulence grain, so a danger spike actually reads as a spike.
          {
            const n = state.found[state.level].filter(Boolean).length;
            const escal = 1 + n * 0.4;
            let target = 0;
            if (monster.visible && monsterOnscreen) { const prox = Math.max(0, 1 - monsterDist / 9); target = prox * (monsterCentered ? 1 : 0.45); }
            else if (monster.visible && monsterDist < 3.5) target = (1 - monsterDist / 3.5) * 0.25;
            if (ENDLESS && lockerHeld) target = Math.min(target, 0.06);   // inside a locker the slit must show the real creature, not a wall of static
            const rate = (target > staticIntensity ? 0.55 : 0.4) * escal;
            staticIntensity = target > staticIntensity ? Math.min(1, staticIntensity + rate * dt) : Math.max(0, staticIntensity - rate * dt);
            const effectCap=LEVELS[state.level].handAuthored?1:.5;staticIntensity=Math.min(effectCap,staticIntensity);cc.dataset.haze=String(staticIntensity);
            if(staticIntensity>.3)alarmSound();
            vhsGrain.style.opacity = mobileRender ? .12 : effectCap===.5?.12:Math.min(1,0.35+staticIntensity*.4);
            vhsScan.style.opacity = mobileRender ? .16 : effectCap===.5?.1:Math.min(1,0.3+staticIntensity*.3);
            if (!REDUCED && style.mode!=='text' && staticIntensity > 0.03) {
              // Preserve the danger cue and its game timing; refresh only its noise
              // texture at 12 Hz on phones instead of generating it every frame.
              if (!mobileRender || now - lastStaticDraw >= 1000 / 12) { drawStaticNoise(); lastStaticDraw = now; }
              staticCanvas.style.opacity = effectCap===.5?Math.min(.35,staticIntensity*.7):Math.min(.85,staticIntensity);
            }
            else staticCanvas.style.opacity = 0;

            // 0901: CORTISOL fills with proximity too. A live component rides on top of the banked ratchet --
            // proximity to the monster (when visible) plus staticIntensity, worth up to ~30 points, rising as
            // he closes and decaying over ~2.5s once he's gone. Displayed value is min(100, banked + live),
            // painted at ~10/sec (below) so the bar's 400ms CSS transition doesn't fight a per-frame write.
            // Hitting 100 is a readout, not a trigger -- the two kill paths above/below are the only triggers.
            const proxRaw = monster.visible ? Math.max(0, 1 - monsterDist / 6) : 0;
            const liveTarget = Math.max(proxRaw, staticIntensity) * 30;
            liveVal = liveTarget >= liveVal ? liveTarget : Math.max(liveTarget, liveVal - dt * 12);
            if (now - lastMeterPaint > 100) { lastMeterPaint = now; paintMeter(); }

            // static-maxout: the other kill path (both live, Ian's ruling). Shares the one capture routine
            // with the touch-range path above -- doCapture() never touches state.found, never calls save(),
            // never re-fires MBS.form/unlock/wave. LIVE ONLY, same as the touch-range path above.
            if (MODE === "live" && !ENDLESS && !caught && !cc.hasAttribute("data-reading") && staticIntensity >= 0.99) doCapture();
          }

          if (ENDLESS) endlessTick(now, monsterDist);
          renderer.render(scene, camera);
          queueFrame();
        }
        // 2026-10-03: the giggle scheduler. Only in the dark school, while hunting, not reading, not in a cutscene.
        // First one 3-6s after she can move; then 7-16s apart, tightening to 4-9s once two pages are found.
        let laughAt = 0;
        ctx.interval(() => {
          if (!LEVELS[state.level].handAuthored || roomCut) { laughAt = 0; return; }
          if (!musicAudio || !hunting() || transitioning || caught || cc.hasAttribute('data-reading')) return;
          const now = performance.now(), n = state.found[state.level].filter(Boolean).length;
          if (!laughAt) { laughAt = now + 3000 + rnd() * 3000; return; }
          if (now < laughAt) return;
          cue('◇ A child laughs down the hall.');childLaugh(); laughAt = now + (n >= 2 ? 4000 + rnd() * 5000 : 7000 + rnd() * 9000);
        }, 400);
        buildLevel(state.level); buildLevelTail(state.level);
        if (MODE === 'public' && state.dreamPhase === 'ending') startDreamEnding();
        if (ENDLESS) endlessResume();
        queueFrame();
      }).catch(err => {
        if (session !== mine) return;
        console.error("[cc] three.js failed to load", err);
        runFallback();
      });
    }
  },

  /* What the CONTEXT cannot own, and nothing else. Thirty listeners - two of them bound to WINDOW, which
     outlives every channel - eighteen timeouts, the timecode interval, both ResizeObservers, the render
     chain and the office AudioContext are all registered through ctx and are deliberately not re-listed
     here. What is left is the GPU, and one window global.

     A WebGLRenderer holds a real graphics context, and a browser keeps only a handful of them alive at
     once, silently dropping the OLDEST when a page asks for one too many. So a renderer that outlives
     its channel does not throw; it takes an EARLIER channel's canvas away, several channel changes
     later. dispose() releases the GPU-side resources, and forceContextLoss() hands the context itself
     back rather than waiting for the collector to notice.

     The scene is disposed by WALKING it rather than from a list built at construction time - fuel.js's
     decision, and this is the largest scene in the programme, which is the argument for it. scene.add
     (camera) is what brings the flashlight and its target inside the walk. `extra` carries what the
     graph genuinely cannot reach: the shared materials every wall, floor and ceiling CLONES rather than
     uses, the per-level area materials cloned the same way, and every sign texture - the door's map is
     replaced when the door opens, so the one it carried before that is unreachable from that moment.

     The canvas itself is NOT removed here: #ccCanvas is in the fragment's own markup, so it goes when
     the fragment is replaced. Removing it would be reaching into markup this module did not create.

     window.__corgi goes because it closes over this mount's player and level state. Left behind, a
     driver could teleport a dog around a school that is no longer in the document. */
  unmount() {
    session = null;
    try { delete window.__corgi; } catch (e) { window.__corgi = undefined; }
    if (!gl) return;
    const g = gl;
    gl = null;
    const killMat = (m) => {
      if (!m) return;
      // a material's textures are disposables in their own right, and every one here is canvas-generated -
      // the striped corridor walls, the checked floor, three newsprint maps for the monster, one papier-mache
      // map per prop, the area grain, the school posters, the page sprites and the door signs
      for (const k of ["map", "emissiveMap", "normalMap", "roughnessMap", "alphaMap"]) {
        if (m[k]) { try { m[k].dispose(); } catch (e) { /* already gone */ } }
      }
      try { m.dispose(); } catch (e) { /* already gone */ }
    };
    try {
      g.scene.traverse(o => {
        if (o.geometry) { try { o.geometry.dispose(); } catch (e) { /* already gone */ } }
        // dispose() is safe to call twice, which matters here: suitMat is shared by the monster's legs, torso
        // and both arms, one machePropMat serves every part of a desk, and the walk reaches each of them
        // repeatedly
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(killMat);
      });
    } catch (e) { console.error("[cc] scene teardown", e); }
    g.extra.forEach(x => { try { x.dispose(); } catch (e) { /* already gone */ } });
    try { g.renderer.dispose(); } catch (e) { /* already disposed */ }
    try { g.renderer.forceContextLoss(); } catch (e) { /* context already lost */ }
  },
};
