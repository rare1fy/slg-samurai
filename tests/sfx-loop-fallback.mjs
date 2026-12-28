// node tests/sfx-loop-fallback.mjs
// Verify mix.ts loop reuse, cooldown bypass, error/autoplay recovery, indoor
// position tracking (newbie/regular station, wing, rooms, blackwall, mine desk),
// short steps, turns, frame drops, mute and background cleanup on the HTMLAudioElement path.
import assert from 'node:assert/strict'
import {bank} from '../src/audio-bank.ts'
import {fromStation} from '../src/station-floor.ts'

for(const id of ['01','02','03','04','05','06','07','08','09','S01','S02','S03','walk','hooves','wheels','latch']){
 bank[id]=id+'.mp3'
}

const players=[],frames=[],layers={}
let now=0,blocked=false,failNextPlay=false
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}}})
globalThis.requestAnimationFrame=fn=>frames.push(fn)
globalThis.window=new EventTarget()
globalThis.document=Object.assign(new EventTarget(),{
 hidden:false,hasFocus:()=>true,
 getElementById:id=>layers[id]??null,
 querySelector:selector=>layers[selector]??null
})

globalThis.Audio=class extends EventTarget{
 constructor(src=''){super();this.src=src;players.push(this)}
 dataset={}
 preload=''
 volume=1
 loop=false
 paused=true
 muted=false
 ended=false
 error=null
 currentTime=0
 async play(){
  if(blocked)throw new DOMException('Autoplay denied','NotAllowedError')
  if(failNextPlay){failNextPlay=false;throw new DOMException('Decode failed','NotSupportedError')}
  this.paused=false;this.ended=false;this.error=null
  this.onplaying?.()
 }
 pause(){this.paused=true}
 fail(){this.error={code:3};this.paused=true;this.onerror?.()}
 removeAttribute(name){this[name]=''}
 load(){}
}

const {mixGame,soundEffect,stopEffect,enableAudio}=await import('../src/mix.ts')
const byKey=key=>players.filter(a=>a.dataset.effect===key)
const liveKey=key=>byKey(key).filter(a=>!a.paused&&!a.ended&&!a.error)
const allLiveEffects=()=>players.filter(a=>['walk','hooves','wheels','latch'].includes(a.dataset.effect)&&!a.paused&&!a.ended&&!a.error)
const settle=async()=>{await Promise.resolve();await Promise.resolve()}
const state=overrides=>({
 scene:'prison',step:0,dialogue:'',line:0,beatTime:0,
 pos:[0,21.58],wingPos:[0,4],campaign:{},
 ...overrides
})

// 1. Reuse & zero cooldown blocking on immediate stop -> restart (e.g. rider -> wagon).
now=1000
soundEffect('hooves',.47,150,true)
await settle()
assert.equal(byKey('hooves').length,1,'should create one pooled hooves player')
assert.equal(liveKey('hooves').length,1)
assert.equal(liveKey('hooves')[0].volume,.47)

// Simulate steady calls for 300ms, then immediate stop + same-frame restart at new gain.
now=1180;soundEffect('hooves',.47,150,true)
now=1300;stopEffect('hooves')
assert.equal(liveKey('hooves').length,0)
soundEffect('hooves',.33,150,true)
await settle()
assert.equal(byKey('hooves').length,1,'must reuse existing pooled player without creating new Audio')
assert.equal(liveKey('hooves').length,1,'cooldown must not block loop restart after stop')
assert.equal(liveKey('hooves')[0].volume,.33,'gain must update on restart')

// Live gain update without stopping.
now=1320;soundEffect('hooves',.49,150,true)
assert.equal(liveKey('hooves').length,1)
assert.equal(liveKey('hooves')[0].volume,.49)
stopEffect('hooves')

// 2. Autoplay NotAllowedError: no element churn, retry on unlock ONLY if still active.
blocked=true
now=2000
soundEffect('wheels',.33,150,true)
await settle()
assert.equal(byKey('wheels').length,1)
assert.equal(liveKey('wheels').length,0)
for(let i=0;i<10;i++){now+=20;soundEffect('wheels',.33,150,true)}
await settle()
assert.equal(byKey('wheels').length,1,'blocked autoplay must not churn Audio instances')
blocked=false
document.dispatchEvent(new Event('pointerdown'))
await settle()
assert.equal(liveKey('wheels').length,1,'active blocked loop must resume on user gesture')

// If stopped BEFORE unlock gesture, unlocking must NOT play a stale loop.
stopEffect('wheels')
blocked=true
now=2500
soundEffect('wheels',.33,150,true)
await settle()
stopEffect('wheels')
blocked=false
document.dispatchEvent(new Event('pointerup'))
await settle()
assert.equal(liveKey('wheels').length,0,'stopped loop must stay silent after unlock')

// 3. Error & external OS pause self-healing (playing map must not wedge silent).
now=3000
soundEffect('walk',.16,180,true)
await settle()
assert.equal(liveKey('walk').length,1)
const walkEl=byKey('walk')[0]
walkEl.paused=true // OS audio interruption paused media without onended
now=3020
soundEffect('walk',.16,180,true)
await settle()
assert.equal(liveKey('walk').length,1,'externally paused loop must self-heal')
assert.equal(byKey('walk').length,1,'self-heal must reuse pooled element')

walkEl.fail() // media error mid-stream
assert.equal(liveKey('walk').length,0)
now=3200 // within 500ms backoff -> wait
soundEffect('walk',.16,180,true)
await settle()
assert.equal(liveKey('walk').length,0,'error backoff prevents tight-loop spam')
now=3600 // after 500ms backoff -> recover cleanly
soundEffect('walk',.16,180,true)
await settle()
assert.equal(liveKey('walk').length,1,'loop must recover after media error')
stopEffect('walk')

// 4. Indoor walking: newbie prison (Step 0 s.office, Step 15 pipeRun, normal walk),
// short steps, turns, frame drops, standing still, continuous prison <-> wing,
// room hall switch without phantom steps, blackwall wingPos, and mine desk.
const s=state()
now=5000
mixGame(s) // seed initial position -> must be silent while standing
await settle()
assert.equal(liveKey('walk').length,0,'initial entry standing still must be silent')

// Short 60ms step in newbie prison -> starts immediately on frame 1, stops cleanly after standing still.
now=5020;s.pos=[0,21.50];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1,'short step starts immediately')
now=5040;s.pos=[0,21.42];mixGame(s)
now=5060;s.pos=[0,21.35];mixGame(s)
// Stand still -> still within hold window at +60ms, stops by +140ms.
now=5120;mixGame(s);assert.equal(liveKey('walk').length,1,'brief turn grace keeps stride smooth')
now=5200;mixGame(s);assert.equal(liveKey('walk').length,0,'standing still stops footsteps promptly')

// Immediate second short step 20ms later (well below old 180ms minInterval) -> MUST NOT be swallowed!
now=5220;s.pos=[0,21.28];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1,'second short step after brief pause must sound immediately')

// Simulate a 180ms frame drop + 1-frame turn pause while walking -> MUST NOT cut out!
now=5400;mixGame(s) // 180ms hitch with 1 stationary frame (stillFrames===1, 180<260)
assert.equal(liveKey('walk').length,1,'single 180ms dropped frame must not cut footsteps')
now=5420;s.pos=[.08,21.28];mixGame(s) // turned right and resumed
assert.equal(liveKey('walk').length,1,'turning after lag spike remains continuous')
// Now genuinely stop -> 2 stationary frames past hold -> stops immediately.
now=5560;mixGame(s)
now=5580;mixGame(s)
assert.equal(liveKey('walk').length,0,'standing still after turn stops footsteps')

// IEEE-754 floating-point micro-jitter (1e-12) must NEVER trigger footsteps.
now=5700;s.pos=[.08+1e-12,21.28-1e-12];mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'floating-point jitter must not play footsteps')

// Step 0 newbie office scripted walk (s.office): walking -> audible, seated -> silent.
s.office={from:[9,16.12],time:1.0,returning:false}
now=6000;s.pos=[13.58,17.46];mixGame(s) // teleport > 2m ignored
assert.equal(liveKey('walk').length,0,'teleport >2m must not trigger phantom footsteps')
now=6020;s.pos=[13.58,17.60];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1,'newbie office transfer walk must sound')
now=6200;mixGame(s);now=6220;mixGame(s) // seated at chair (pos unchanged)
assert.equal(liveKey('walk').length,0,'seated in newbie office must be silent')
delete s.office

// Step 15 pipeRun during dialogue '15' -> audible only while running, silent on other dialogue.
s.dialogue='15';s.line=1;s.beatTime=1.7;s.pipeRun={route:[[0,10],[0,5]],duration:1}
now=6500;s.pos=[0,10];mixGame(s)
now=6520;s.pos=[0,9.85];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1,'pipeRun during dialogue 15 must sound')
s.dialogue='16';now=6540;s.pos=[0,9.70];mixGame(s)
assert.equal(liveKey('walk').length,0,'normal dialogue must silence footsteps immediately')
s.dialogue='';delete s.pipeRun

// Continuous walk across same-station doorway: prison -> wing -> prison (ZERO cutout!).
now=7000;s.scene='prison';s.pos=[9.30,-10.86];mixGame(s)
now=7020;s.pos=[9.38,-10.86];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1)
// Cross doorway into wing at [9.46, -10.86]
now=7040;s.scene='wing';s.wingPos=fromStation([9.46,-10.86],'practice');s.pos=[9.46,-10.86];mixGame(s)
assert.equal(liveKey('walk').length,1,'crossing prison -> wing doorway must stay continuous')
now=7060;s.wingPos=fromStation([9.54,-10.86],'practice');s.pos=[9.54,-10.86];mixGame(s)
assert.equal(liveKey('walk').length,1,'walking inside wing uses station-mapped wingPos')
// Cross back into prison
now=7080;s.scene='prison';s.pos=[9.45,-10.86];mixGame(s)
assert.equal(liveKey('walk').length,1,'crossing wing -> prison doorway must stay continuous')
now=7250;mixGame(s);now=7270;mixGame(s)
assert.equal(liveKey('walk').length,0)

// Same-station room switch (prison -> room:office -> room:clinic) while standing still:
// s.wingPos shifts by ~50m because stationOrigin changes, MUST NOT trigger phantom footsteps!
s.land={active:true,hall:'office',cursor:0,done:[],counts:{},opened:[],seconds:[],members:[],credentials:0,prisoners:[],seals:[],bounties:[],rewards:[],trained:[0,0,0],camp:[],wounded:0}
const standAt=[0,21.7]
now=8000;s.scene='prison';s.pos=[...standAt];mixGame(s)
now=8020;s.scene='room';s.land.hall='office';s.wingPos=fromStation(standAt,'office');s.pos=[...standAt];mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'prison -> room:office coordinate-frame switch while standing must be silent')
now=8040;s.land.hall='clinic';s.wingPos=fromStation(standAt,'clinic');s.pos=[...standAt];mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'room:office -> room:clinic frame switch while standing must be silent')
// Walking inside clinic via s.wingPos -> audible!
now=8060;s.wingPos=[s.wingPos[0]+.08,s.wingPos[1]];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1,'walking inside clinic (wingPos) must sound')
now=8220;mixGame(s);now=8240;mixGame(s)
assert.equal(liveKey('walk').length,0)

// Blackwall prison: s.pos stays frozen, ONLY s.wingPos moves -> must sound; scan teleport -> silent!
now=9000;s.scene='room';s.land.hall='blackwall';s.pos=[0,0];s.wingPos=[0,15];mixGame(s)
assert.equal(liveKey('walk').length,0,'entering blackwall standing still must be silent')
now=9020;s.wingPos=[0,14.90];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1,'walking in blackwall (wingPos only) must sound')
// Stop, then teleport from [0,8] to [1.37,5.22] (distance 3.1m > 2m)
now=9200;mixGame(s);now=9220;mixGame(s)
assert.equal(liveKey('walk').length,0)
now=9240;s.wingPos=[0,8];mixGame(s)
now=9260;s.wingPos=[1.37,5.22];mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'blackwall post-scan snap >2m must not sound')

// Menu overlay (#play[data-phase="menu"]) stops footsteps immediately.
now=9500;s.wingPos=[1.37,5.12];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1)
layers.play={dataset:{phase:'menu'}}
now=9520;s.wingPos=[1.37,5.02];mixGame(s)
assert.equal(liveKey('walk').length,0,'opening menu over station must stop footsteps immediately')
delete layers.play

// Mine chapter desk walk (#mine-chapter[data-beat="desk"] with dataset.pos).
layers['mine-chapter']={dataset:{beat:'desk',pos:'0,17.97'}}
now=10000;mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'mine desk entry standing still must be silent')
now=10020;layers['mine-chapter'].dataset.pos='-0.08,17.97';mixGame(s);await settle()
assert.equal(liveKey('walk').length,1,'walking at mine chapter desk must sound')
now=10040;layers['mine-chapter'].dataset.beat='hire';mixGame(s)
assert.equal(liveKey('walk').length,0,'leaving mine desk stops footsteps immediately')
delete layers['mine-chapter']

// Returning from battle after pos changed must NOT trigger phantom footstep.
s.scene='prison';s.pos=[0,20]
now=10500;mixGame(s)
layers.battle={dataset:{phase:'fighting'}}
now=10520;mixGame(s)
s.pos=[0,20.5] // changed during overlay
delete layers.battle
now=10540;mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'returning from overlay with shifted pos must not trigger phantom walk')

// 5. 50 scene transitions must NOT accumulate extra Audio elements ("越换场越多").
const beforeCount=byKey('walk').length+byKey('hooves').length+byKey('wheels').length
for(let i=0;i<50;i++){
 now+=40
 s.scene=i%2?'city':'prison'
 if(s.scene==='prison')s.pos=[i*.01,20]
 mixGame(s)
 if(s.scene==='prison'){now+=20;s.pos=[i*.01+.06,20];mixGame(s)}
}
await settle()
assert.equal(byKey('walk').length,1,'walk must never accumulate elements across 50 scene switches')
assert.equal(byKey('walk').length+byKey('hooves').length+byKey('wheels').length,beforeCount,'zero media element leak across scene switches')

// 6. Background tab (visibilitychange / pagehide) & mute (enableAudio(false)) leave ZERO residue.
now+=20;s.scene='prison';s.pos=[1,20];mixGame(s)
now+=20;s.pos=[1.08,20];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1)
document.hidden=true
document.dispatchEvent(new Event('visibilitychange'))
assert.equal(allLiveEffects().length,0,'visibilitychange hidden must silence all loops')
document.hidden=false
document.dispatchEvent(new Event('visibilitychange'))
now+=20;mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'returning to foreground standing still must not resurrect walk')

// pagehide / pageshow
now+=20;s.pos=[1.16,20];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1)
window.dispatchEvent(new Event('pagehide'))
assert.equal(allLiveEffects().length,0,'pagehide must silence all loops')
window.dispatchEvent(new Event('pageshow'))
now+=20;mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'pageshow standing still must not resurrect walk')

// Mute & unmute
now+=20;s.pos=[1.24,20];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1)
enableAudio(false)
assert.equal(allLiveEffects().length,0,'mute must silence all loops')
now+=20;s.pos=[1.32,20];mixGame(s);await settle()
assert.equal(allLiveEffects().length,0,'walking while muted must stay silent')
enableAudio(true)
now+=20;mixGame(s);await settle()
assert.equal(liveKey('walk').length,0,'unmuting while standing still must not resurrect walk')
now+=20;s.pos=[1.40,20];mixGame(s);await settle()
assert.equal(liveKey('walk').length,1,'walking after unmute resumes cleanly')
stopEffect()
assert.equal(allLiveEffects().length,0)

console.log('PASS sfx-loop-fallback: reuse, cooldown bypass, error/autoplay heal, all indoor positions, frame drops, turns, mute and background cleanup.')
