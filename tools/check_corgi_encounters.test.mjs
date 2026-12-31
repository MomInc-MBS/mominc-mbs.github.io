import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../tv/channels/corgi-endless.mjs';
import * as L from '../tv/channels/corgi-locker.mjs';
import * as W from '../tv/channels/corgi-encounters.mjs';
import * as S from '../tv/channels/corgi-scare.mjs';

test('both generators keep every navigable approach and exit, with identical offers and scares',()=>{
  let bright=0,dark=0,breathing=0;
  for(const v of [1,2])for(let seed=1;seed<=6;seed++)for(const section of [1,3,7,17]){
    const a=E.genEndlessSection(seed,section,v),b=E.genEndlessSection(seed,section,v);
    const {lockers,rects}=L.lockersFor(a);
    a.collisionRects.push(...rects);b.collisionRects.push(...rects);
    const run=E.newRun(seed),offer=E.makeOffer(run,'paper-1');
    const scare=S.createScheduler({seed}),peer=S.createScheduler({seed});
    const f=W.fixtures(a,lockers,E.clearSeg);
    const before=JSON.stringify(b);
    if(a.dark)dark++;
    // Both released generators emit dark:true. Test the alternate lighting
    // branch on an explicit copy without changing the output or its RNG.
    assert.deepEqual(W.fixtures({...b,dark:false},lockers,E.clearSeg),f);bright++;
    assert.equal(JSON.stringify(a),before);
    assert.deepEqual(W.fixtures(b,lockers,E.clearSeg),f);
    assert.equal(f.filter(p=>p.kind==='copy').length,1);
    assert.equal(f.filter(p=>p.kind==='lights').length,1);
    assert.equal(f.some(p=>p.kind==='listen'),lockers.length>0);
    if(lockers.length)breathing++;
    for(const p of f){
      if(p.kind==='listen'){
        const l=lockers.find(l=>l.id===p.locker);assert.ok(l);
        assert.equal(L.lockerNear(lockers,...l.entry).id,l.id);continue;
      }
      assert.ok(E.routePath(a,...a.playerSpawn,p.x,0));
      for(let i=1;i<p.branch.length;i++)assert.ok(E.clearSeg(a.collisionRects,...p.branch[i-1],...p.branch[i]));
      assert.ok(E.routePath(a,...a.chaserSpawn,...p.branch.at(-1)));
    }
    assert.deepEqual(offer,E.makeOffer(run,'paper-1'));
    assert.equal(a.objectives.length,3);
    for(const o of a.objectives)assert.ok(E.routePath(a,...a.playerSpawn,...o.approachPoint));
    assert.ok(E.routePath(a,...a.playerSpawn,...a.doorSockets[0]));
    for(let i=0;i<6;i++){
      for(const machine of [scare,peer]){
        machine.tick(91);machine.crossing();machine.finish();
      }
      assert.deepEqual(scare.serialize(),peer.serialize());
    }
  }
  assert.ok(dark&&bright&&breathing);
});

test('one decoy, an unavoidable alert cost, no clock advance on pause or recovery',()=>{
  const s=W.blank(3);
  assert.ok(W.start(s,'copy'));assert.equal(W.start(s,'copy'),false);
  assert.equal(W.start(s,'lights'),false);
  W.advance(s,1.25);const snapshot=structuredClone(s);
  for(const dt of [100,5,NaN,-1])W.advance(s,dt,{blocked:true});
  assert.deepEqual(s,snapshot);
  assert.ok(W.advance(s,5.75));assert.equal(s.kind,'alert');assert.equal(s.left,4);
  W.advance(s,4);assert.equal(s.kind,null);
  assert.equal(W.start(s,'copy'),false);
  assert.equal(W.start(s,'lights'),true);
  W.advance(s,12);assert.equal(W.start(s,'lights'),false);
});

test('listening can be abandoned for the ordinary hide flow and awards information only once',()=>{
  const s=W.blank(5);
  assert.ok(W.start(s,'listen'));W.advance(s,.8);
  assert.ok(W.advance(s,.1,{near:false}));assert.deepEqual(s,W.blank(5));
  assert.ok(W.start(s,'listen'));W.advance(s,2.4);assert.equal(s.kind,'breath');
  W.advance(s,3,{blocked:true});assert.equal(s.left,6);
  W.advance(s,6);assert.equal(W.start(s,'listen'),false);
  assert.deepEqual(Object.keys(s),['v','section','used','kind','left']);
});

test('shadow and paper use path distance, including duplicate and zero-length waypoints',()=>{
  const path=[[0,0],[2,0],[2,0],[2,-6]],target={x:9,y:.09,z:4};
  W.onPath(path,.5,target);assert.deepEqual(target,{x:2,y:.09,z:-2});
  W.onPath(path,4,target);assert.deepEqual(target,{x:2,y:.09,z:-6});
  W.onPath([[3,4],[3,4]],.5,target);assert.deepEqual(target,{x:3,y:.09,z:4});
});

test('malformed, stale and overlapping saved fields never grant state or extend a timer',()=>{
  for(const s of [undefined,null,[],{v:2,section:1},{v:1,section:1,kind:'copy',left:5,used:8},
                   {v:1,section:4,kind:'copy',left:5,used:1}])assert.deepEqual(W.normalise(s,1),W.blank(1));
  const raw={v:1,section:1,used:1,kind:'copy',left:1e6,external:'ignored'};
  assert.deepEqual(W.normalise(raw,1),{v:1,section:1,used:1,kind:'copy',left:7});
  for(const kind of ['__proto__','constructor','lights',{},null])assert.equal(W.normalise({...raw,kind},1).kind,null);
  assert.equal(W.normalise({...raw,left:Infinity},1).kind,null);
  assert.deepEqual(W.normalise(raw,1,true),W.blank(1));
});
