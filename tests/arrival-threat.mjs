// Unit regression for Batch 08: Sakai Genji's intimidation beat (arrival_street_2)
// verifying 3D actor stomp/gesture continuity, comic mark ("咚！") visibility &
// non-occlusion against street bubbles across viewports, land.woff glyph coverage,
// synchronized foley preloading/single-trigger timing, and raid first-strike health.
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
import {openingMarks,openingSound} from '../src/opening-audio.ts'
import {arrivalThreatAt} from '../src/engine/edo-scenes/opening-clock.ts'
import {impacts} from '../src/engine/raid-timing.ts'
import {streetBlows} from '../src/early-sounds.ts'
import {mouthLevels} from '../art/edo-cast/voice-levels.js'

const require=createRequire(import.meta.url),T=require('three')

// 1. Verify '咚' exists in subsetted calligraphy font src/fonts/land.woff ("West Gate Kai").
function woffCodePoints(path){
 const buf=readFileSync(path),numTables=buf.readUInt16BE(12)
 let cmap=null
 for(let i=0;i<numTables;i++){
  const off=44+i*20
  if(buf.toString('ascii',off,off+4)==='cmap'){
   const dataOff=buf.readUInt32BE(off+4),compLen=buf.readUInt32BE(off+8),origLen=buf.readUInt32BE(off+12)
   const slice=buf.subarray(dataOff,dataOff+compLen)
   cmap=compLen===origLen?slice:inflateSync(slice)
   break
  }
 }
 assert.ok(cmap,'cmap table missing in '+path)
 const set=new Set(),numSub=cmap.readUInt16BE(2)
 for(let i=0;i<numSub;i++){
  const sub=cmap.readUInt32BE(4+i*8+4),fmt=cmap.readUInt16BE(sub)
  if(fmt===4){
   const segCount=cmap.readUInt16BE(sub+6)/2,endOff=sub+14,startOff=endOff+segCount*2+2
   for(let s=0;s<segCount;s++){
    const a=cmap.readUInt16BE(startOff+s*2),b=cmap.readUInt16BE(endOff+s*2)
    if(a!==0xffff)for(let cp=a;cp<=b;cp++)set.add(cp)
   }
  }else if(fmt===12){
   const n=cmap.readUInt32BE(sub+12)
   for(let g=0;g<n;g++){
    const a=cmap.readUInt32BE(sub+16+g*12),b=cmap.readUInt32BE(sub+16+g*12+4)
    for(let cp=a;cp<=b;cp++)set.add(cp)
   }
  }
 }
 return set
}
const landGlyphs=woffCodePoints('src/fonts/land.woff')
assert.ok(landGlyphs.has('咚'.codePointAt(0)),'咚 must exist in src/fonts/land.woff')

// 2. Verify arrivalThreatAt aligns with arrival_street_2's silent clause breath pause
//    and stays cleanly clear of bridge deck plank cues and bystander 164.
const curve=mouthLevels.arrival_street_2
assert.ok(curve,'arrival_street_2 mouthLevels missing')
const threatOffset=arrivalThreatAt-10.45
const threatFrame=Math.round(threatOffset*30)
assert.equal(curve[threatFrame],'0',`arrivalThreatAt (${arrivalThreatAt}s, frame ${threatFrame}) must land in the clause breath pause`)
assert.ok(arrivalThreatAt>10.94+.4,'arrivalThreatAt must clear the second bridge plank cue (10.94s)')
assert.ok(arrivalThreatAt<12.10-.4,'arrivalThreatAt must clear bystander 164 murmur (12.10s)')

// 3. Verify openingMarks.arrival audio cues, preloading window, panning, gain, and single firing.
const threatCloth=openingMarks.arrival.find(([,k])=>k==='cloth'&&openingMarks.arrival.some(([t,n])=>n==='stampHeavy'&&Math.abs(t-arrivalThreatAt)<1e-6))
const clothMark=openingMarks.arrival.find(([t,k])=>k==='cloth'&&Math.abs(t-(arrivalThreatAt-.14))<1e-6)
const stompMark=openingMarks.arrival.find(([t,k])=>k==='stampHeavy'&&Math.abs(t-arrivalThreatAt)<1e-6)
assert.ok(threatCloth&&clothMark&&stompMark,'cloth & stampHeavy cues must be registered at arrivalThreatAt')
assert.ok(clothMark[2]>0&&clothMark[2]<=.35&&clothMark[3]>0,'cloth cue gain restrained & panned right')
assert.ok(stompMark[2]>0&&stompMark[2]<=.40&&stompMark[3]>0,'stampHeavy cue gain restrained & panned right')
assert.ok(statSync('src/audio/fx/cloth.ogg').size>900)
assert.ok(statSync('src/audio/fx/stampHeavy.ogg').size>900)
assert.ok(clothMark[0]>3.0&&stompMark[0]>3.0,'both cues fall inside arrival t=3s prime() preload window')

// Ensure cold resume past arrivalThreatAt never replays either cue, and waiting toggles never double-fire.
{
 const fired=[]
 const sound=openingSound(()=>{},()=>{},(name,gain,_cd,pan)=>fired.push({name,gain,pan}))
 sound.frame('arrival',11.65,false)
 sound.frame('arrival',11.90,false)
 assert.deepEqual(fired,[],'cold resume past arrivalThreatAt must not replay threat cues')
 sound.close()
 sound.frame('arrival',11.30,false)
 sound.frame('arrival',11.42,false)
 sound.frame('arrival',11.42,true)
 sound.frame('arrival',11.42,false)
 sound.frame('arrival',11.56,false)
 sound.frame('arrival',11.56,true)
 sound.frame('arrival',11.56,false)
 assert.deepEqual(fired.map(f=>f.name),['cloth','stampHeavy'],'each threat cue must fire exactly once')
}

// 4. Verify prologue.ts wires arrival soundMarks to arrivalThreatAt & actor('142') cleanly.
const prologueSrc=readFileSync('src/prologue.ts','utf8')
assert.match(prologueSrc,/const threat=crowd\?\.actor\('142'\)/,'prologue must bind arrival threat mark to actor 142')
const markMatch=prologueSrc.match(/at:arrivalThreatAt,word:'([^']+)',point:threat,angle:(-?[0-9.]+),dx:(-?[0-9.]+),dy:(-?[0-9.]+),size:([0-9.]+),span:([0-9.]+)/)
assert.ok(markMatch,'prologue must define arrival threat SoundMark on actor 142')
assert.equal(markMatch[1],'咚！')

// 5. Exercise real openingArrival + roadside + soundMarks in Node/Three.js.
const ctx2d=new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:128}):()=>ctx2d})
function makeEl(tag='div'){
 const vars=new Map()
 return {
  tagName:tag.toUpperCase(),className:'',textContent:'',hidden:false,
  offsetWidth:195,clientWidth:390,clientHeight:740,width:390,height:740,
  children:[],siblings:[],dataset:{},
  style:{setProperty(k,v){vars.set(k,String(v))},getPropertyValue(k){return vars.get(k)??''}},
  setAttribute(){},getAttribute:()=>null,
  append(...items){this.children.push(...items)},
  after(...items){this.siblings.push(...items)},
  remove(){},getContext:()=>ctx2d
 }
}
globalThis.document={createElement:tag=>makeEl(tag),addEventListener(){}}
globalThis.window={addEventListener(){}}
globalThis.matchMedia=()=>({matches:false})
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null},configurable:true})

const {outputFiles}=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {openingArrival} from './src/engine/edo-scenes/opening-arrival'
  export {roadside,streetVoices} from './src/engine/roadside'
  export {soundMarks} from './src/engine/comic'
  export {partyOrigin,bridgeLift} from './src/engine/edo-scenes/street'
  export {cityAt,cityUnit} from './src/city-plan'
  export {arrivalThreatAt} from './src/engine/edo-scenes/opening-clock'
 `},
 write:false,bundle:true,format:'cjs',platform:'node',external:['three'],logLevel:'silent',
 loader:{'.css':'empty','.png':'empty','.mp3':'empty','.webp':'empty'}
})
const mod={exports:{}}
new Function('module','require',outputFiles[0].text)(mod,require)
const {openingArrival,roadside,soundMarks,partyOrigin,bridgeLift,cityAt,cityUnit}=mod.exports

const root=new T.Group()
const actor=(p,r,x,y,z,yaw=0)=>{const g=new T.Group();g.name=r;g.position.set(x,y,z);g.rotation.y=yaw;p.add(g);return g}
const stage=openingArrival(root,actor,()=>{},true)
const host=makeEl('div'),canvas=makeEl('canvas')
canvas.parentElement=host
const crowd=roadside(root,canvas,'arrival',z=>.068+bridgeLift(z))
const genjiRoot=crowd.actor('142')
assert.ok(genjiRoot,'roadside.actor("142") must return Sakai Genji root')

const k=cityUnit,[cx,cz]=cityAt(...partyOrigin)
root.position.set(cx,0,cz);root.scale.setScalar(k)

// Find Genji's real bones and sidekick's real bones.
const bones=group=>{
 const map={}
 group.traverse(o=>{if(o.name)map[o.name]=o})
 return map
}
const gBones=bones(genjiRoot)
for(const key of ['Hips','Torso','Head','Arm_R','Forearm_R','Arm_L','Leg_R','Shin_R','Foot_R','Leg_L','Shin_L']){
 assert.ok(gBones[key],'Missing bone on Genji: '+key)
}

// 5a. 60 Hz kinematics continuity & motion signature checks across 10.0..13.5s.
let prev=null,maxHipsStep=0,maxArmStep=0,maxLegStep=0
let baseHipsY=0,windLegR=0,windArmR=0,hitHipsY=0,hitTorsoX=0,hitArmR=0,hitForeR=0,endHipsY=0
for(let i=0;i<=210;i++){
 const t=10+i/60
 stage.frame(t)
 const cue=crowd.pose(t,true,t)
 if(t>=10.50&&t<=13.15)assert.equal(cue?.id,'arrival_street_2','arrival_street_2 cue window unchanged')
 const cur={
  hipsY:gBones.Hips.position.y,
  torsoX:gBones.Torso.rotation.x,
  torsoY:gBones.Torso.rotation.y,
  armRX:gBones.Arm_R.rotation.x,
  armRZ:gBones.Arm_R.rotation.z,
  foreRX:gBones.Forearm_R.rotation.x,
  legRX:gBones.Leg_R.rotation.x,
  shinRX:gBones.Shin_R.rotation.x
 }
 for(const [name,val] of Object.entries(cur))assert.ok(Number.isFinite(val),`NaN/Inf on Genji.${name} at t=${t.toFixed(3)}`)
 if(prev&&t>=11.10&&t<=13.15){
  maxHipsStep=Math.max(maxHipsStep,Math.abs(cur.hipsY-prev.hipsY))
  maxArmStep=Math.max(maxArmStep,Math.abs(cur.armRX-prev.armRX))
  maxLegStep=Math.max(maxLegStep,Math.abs(cur.legRX-prev.legRX))
 }
 prev=cur
 if(Math.abs(t-10.20)<.01)baseHipsY=cur.hipsY
 if(Math.abs(t-(arrivalThreatAt-.14))<.01){windLegR=cur.shinRX;windArmR=cur.armRX}
 if(Math.abs(t-arrivalThreatAt)<.01){hitHipsY=cur.hipsY;hitTorsoX=cur.torsoX;hitArmR=cur.armRX;hitForeR=cur.foreRX}
 if(Math.abs(t-13.30)<.01)endHipsY=cur.hipsY
}
assert.ok(maxHipsStep<.03,`Genji hips jump too large: ${maxHipsStep.toFixed(4)}m/frame`)
assert.ok(maxArmStep<.35,`Genji arm jump too large: ${maxArmStep.toFixed(3)}rad/frame`)
assert.ok(maxLegStep<.35,`Genji leg jump too large: ${maxLegStep.toFixed(3)}rad/frame`)
assert.ok(windLegR>.45,`Genji stomp wind-up knee lift too small: ${windLegR.toFixed(3)}`)
assert.ok(windArmR<-1.70,`Genji wind-up right arm raise too small: ${windArmR.toFixed(3)}`)
assert.ok(baseHipsY-hitHipsY>.08,`Genji stomp drop too small: ${(baseHipsY-hitHipsY).toFixed(3)}m`)
assert.ok(hitTorsoX>.25,`Genji intimidation forward lean too small: ${hitTorsoX.toFixed(3)}`)
assert.ok(hitArmR<-1.40&&hitForeR>-.35,`Genji commanding arm thrust not extended: arm=${hitArmR.toFixed(3)} fore=${hitForeR.toFixed(3)}`)
assert.ok(Math.abs(endHipsY-baseHipsY)<.03,`Genji must recover cleanly to baseline hipsY: ${endHipsY.toFixed(3)} vs ${baseHipsY.toFixed(3)}`)

// 5b. Exercise soundMarks lifecycle & measure exact screen clearance across 4 viewports.
const rad=Math.PI/180,cam=new T.PerspectiveCamera()
let lastSprite=null
const mockRenderer={
 domElement:canvas,autoClear:true,
 render(sc){lastSprite=sc.children.find(c=>c.visible)||null}
}
const marks=soundMarks(mockRenderer)
const hitMark={
 at:arrivalThreatAt,word:markMatch[1],point:genjiRoot,
 angle:+markMatch[2],dx:+markMatch[3],dy:+markMatch[4],size:+markMatch[5],span:+markMatch[6]
}
const genjiBubble=canvas.siblings.find(b=>b.dataset.line==='arrival_street_2')
const left164Bubble=host.children.find(b=>b.dataset.resident==='164')
assert.ok(genjiBubble&&left164Bubble,'arrival bubbles missing')

// Lifecycle: hidden before arrivalThreatAt, visible only during [at, at+span), cleared after & on dispose.
const sampleAt=(t,w,h)=>{
 canvas.width=canvas.clientWidth=w;canvas.height=canvas.clientHeight=h
 const aspect=w/h,shot=stage.frame(t)
 const width=shot.width*k,dist=(shot.distance??250)*k,refAspect=9/16
 cam.aspect=aspect
 cam.fov=shot.lockWidth?2*Math.atan(width/(2*dist*aspect))/rad:
  aspect<refAspect?2*Math.atan(Math.tan(shot.fov*rad/2)*refAspect/aspect)/rad:shot.fov
 cam.near=.08*k;cam.far=850;cam.updateProjectionMatrix()
 cam.rotation.set(-shot.pitch*rad,shot.yaw*rad,(shot.roll||0)*rad,'YXZ')
 const at=new T.Vector3(...shot.at).multiplyScalar(k).add(root.position)
 cam.position.set(0,0,dist).applyQuaternion(cam.quaternion).add(at)
 cam.updateMatrixWorld(true)
 crowd.pose(t,true,t)
 root.updateMatrixWorld(true)
 lastSprite=null
 marks.draw(cam,[hitMark],t)
 crowd.project(cam)
}

sampleAt(arrivalThreatAt-.02,390,740)
assert.equal(canvas.dataset.impacts,undefined,'咚！ must not appear before arrivalThreatAt')
sampleAt(arrivalThreatAt+.10,390,740)
assert.equal(canvas.dataset.impacts,'咚！','咚！ must be active right after arrivalThreatAt')
sampleAt(arrivalThreatAt+.72,390,740)
assert.equal(canvas.dataset.impacts,'咚！','咚！ must remain visible through the second clause (~12.27s)')
sampleAt(arrivalThreatAt+hitMark.span+.01,390,740)
assert.equal(canvas.dataset.impacts,undefined,'咚！ must clear cleanly after span')

// Exact rotated sprite bounds vs speech bubbles across 4 mobile viewports.
const summary=[]
for(const [w,h] of [[390,740],[360,640],[432,768],[412,900]]){
 const aspect=w/h
 let minGapGenji=Infinity,minGapLeft=Infinity
 for(let step=0;step<=18;step++){
  const t=hitMark.at+(hitMark.span-.02)*step/18
  sampleAt(t,w,h)
  assert.equal(canvas.dataset.impacts,'咚！')
  assert.ok(lastSprite,'sprite must be visible at t='+t.toFixed(2))
  // Sprite center in screen % (0=top/left, 100=bottom/right)
  const cxPct=(lastSprite.position.x+.5)*100
  const cyPct=(.5-lastSprite.position.y)*100
  const halfW=lastSprite.scale.x*50,halfH=lastSprite.scale.y*50
  const radA=Math.abs(lastSprite.material.rotation)
  // Rotated AABB half-extents in screen % (accounting for aspect when rotating)
  const rxPct=halfW*Math.cos(radA)+halfH*Math.sin(radA)/aspect
  const ryPct=halfH*Math.cos(radA)+halfW*Math.sin(radA)*aspect
  const markTop=cyPct-ryPct,markBot=cyPct+ryPct,markLeft=cxPct-rxPct,markRight=cxPct+rxPct
  assert.ok(markLeft>=2&&markRight<=98&&markTop>=10&&markBot<=92,`咚！ clipped at ${w}x${h} t=${t.toFixed(2)}`)
  // Genji bubble sits ABOVE bubble.style.top (translateY(-100% - 1.8cqw)), tail extends ~1.4cqw downward at tip X.
  const genjiTop=parseFloat(genjiBubble.style.top)
  const genjiBottom=genjiTop-1.8*aspect
  const gapGenji=markTop-genjiBottom
  minGapGenji=Math.min(minGapGenji,gapGenji)
  assert.ok(gapGenji>=2.0,`咚！ too close to arrival_street_2 bubble at ${w}x${h} t=${t.toFixed(2)}: gap=${gapGenji.toFixed(2)}%`)
  if(!left164Bubble.hidden){
   const leftBottom=parseFloat(left164Bubble.style.top)-1.8*aspect
   const gapLeft=markTop-leftBottom
   minGapLeft=Math.min(minGapLeft,gapLeft)
   assert.ok(gapLeft>=10.0,`咚！ too close to left 164 bubble at ${w}x${h} t=${t.toFixed(2)}: gap=${gapLeft.toFixed(2)}%`)
  }
 }
 summary.push(`${w}x${h}: minGapGenji=${minGapGenji.toFixed(1)}% minGap164=${minGapLeft.toFixed(1)}%`)
}

marks.dispose()
assert.equal(canvas.dataset.impacts,undefined,'dispose must clear data-impacts')
crowd.dispose()

// 6. Read-only health check on later shop-raid (street_1) first strike & audio preload.
const firstRaid=impacts[0]
assert.equal(firstRaid.word[2],'砰！')
assert.equal(firstRaid.ink,firstRaid.burst,'raid first strike comic mark aligns with impact burst')
assert.equal(streetBlows[0][0],firstRaid.burst,'raid first strike SFX aligns with impact burst')
assert.equal(streetBlows[0][1],'bomb')
const incidentSrc=readFileSync('src/incident.ts','utf8')
const preloadMatch=incidentSrc.match(/prepareFx\([^)]*:\[([^\]]+)\]/)
assert.ok(preloadMatch,'incident.ts must preload street raid SFX at v.time===0')
for(const key of ['bomb','impact','stone','plank','hammer','ropeSwing','bolt']){
 assert.ok(preloadMatch[1].includes(`'${key}'`),`raid preload missing ${key}`)
}

console.log('PASS arrival-threat:',{
 arrivalThreatAt,
 pauseFrame:threatFrame,
 hipsDropM:+(baseHipsY-hitHipsY).toFixed(3),
 maxSteps:{hips:+maxHipsStep.toFixed(4),arm:+maxArmStep.toFixed(3),leg:+maxLegStep.toFixed(3)},
 clearances:summary
})
