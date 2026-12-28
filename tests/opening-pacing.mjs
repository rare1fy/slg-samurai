// Opening pacing, relative event order, speed bounds, yaw & gait phase continuity regression.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {build} from 'esbuild'

const require=createRequire(import.meta.url),T=require('three')
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas}),addEventListener(){}}
globalThis.window={addEventListener(){}}
globalThis.requestAnimationFrame=()=>0
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null},configurable:true})

// 1. Structural guard: prologue.ts must run at pure 1.0x without reelClock/cuts speed-warping.
const prologueSrc=readFileSync('src/prologue.ts','utf8')
assert(!/\breelClock\b/.test(prologueSrc),'reelClock speed-warp must not return to src/prologue.ts')
assert(!/4\.21\/3\.45/.test(prologueSrc),'Hardcoded Sheriff time-compression ratio must not exist')
assert(/layer\.dataset\.stage\s*=\s*'chase'/.test(prologueSrc),'Startup fix layer.dataset.stage="chase" must be preserved')
const dtMatch=prologueSrc.match(/let dt=reset\?0:Math\.min\(\s*([0-9.]+)/)
assert(dtMatch&&Number(dtMatch[1])<=.06,'dt cap in prologue.ts must stay <= 0.06s, got '+dtMatch?.[0])

const {outputFiles}=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {company} from './src/prologue'
  export {chase,escort,mountAt,disarmAt,arrestAt,bindDoneAt,escortTalk} from './src/engine/edo-scenes/postroad'
  export {looseAt,hitAt,crashAt,splashAt} from './src/engine/edo-scenes/chase-shot'
  export {openingArrival,arrivalTalk,arrivalDisembarkAt,arrivalDisembarkEnd,arrivalDuration} from './src/engine/edo-scenes/opening-arrival'
  export {streetVoices} from './src/engine/roadside'
  export {pursuit} from './src/prologue-lines'
  export {durations,stride} from './art/kagehisa-block/motion/motion.js'
 `},
 write:false,bundle:true,format:'cjs',platform:'node',external:['three'],logLevel:'silent',
 loader:{'.css':'empty','.png':'empty','.mp3':'empty','.webp':'empty'},
 plugins:[{name:'open',setup(api){
  api.onLoad({filter:/[\\/]prologue\.ts$/},({path})=>({
   loader:'ts',contents:readFileSync(path,'utf8').replace('function company(','export function company(')
  }))
 }}]
})
const api={exports:{}}
new Function('module','require',outputFiles[0].text)(api,require)
const {
 company,chase,escort,mountAt,disarmAt,arrestAt,bindDoneAt,escortTalk,
 looseAt,hitAt,crashAt,splashAt,
 openingArrival,arrivalTalk,arrivalDisembarkAt,arrivalDisembarkEnd,arrivalDuration,
 streetVoices,pursuit,durations,stride
}=api.exports

const angDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))

// 2. Relative event order + voice margin checks (measured real JA clip durations).
assert(0<mountAt&&mountAt<looseAt&&looseAt<hitAt&&hitAt<crashAt&&crashAt<splashAt&&splashAt<disarmAt&&disarmAt<arrestAt&&arrestAt<bindDoneAt)
const pursuitStarts=[.70,3.25,4.95,7.50]
const jaChase={rice_help:2.215,rice_halt:1.478,rice_path:2.196,rice_horse:1.425}
let chainEnd=0
for(let i=0;i<4;i++){
 const line=pursuit[i]
 const start=Math.max(chainEnd,pursuitStarts[i])
 const hold=Math.max(jaChase[line.id],Math.max(1.15,line.zh.length/8.5))
 chainEnd=start+hold
}
assert(chainEnd<=mountAt-.25,`Pre-mount voice chain ends at ${chainEnd.toFixed(2)}s, too close to mountAt=${mountAt}s`)

const jaStreet={arrival_street_0:2.203,arrival_street_1:2.196,arrival_street_2:2.600}
assert.equal(streetVoices.length,3)
for(let i=0;i<streetVoices.length;i++){
 const {line,at}=streetVoices[i]
 const nextAt=streetVoices[i+1]?.at??arrivalTalk.start
 const end=at+jaStreet[line.id]
 assert(end<=nextAt-.5,`Street voice ${line.id} ends at ${end.toFixed(2)}s, colliding with next cue at ${nextAt}s`)
}
assert(escortTalk.start<escortTalk.hold&&escortTalk.hold<19.7)
assert(arrivalTalk.start<arrivalTalk.hold&&arrivalTalk.hold<arrivalDisembarkAt&&arrivalDisembarkAt<arrivalDisembarkEnd&&arrivalDisembarkEnd<arrivalDuration)

// 3. Sample all three opening reels at 60 Hz and verify kinematics, gait phase, yaw & camera continuity.
function inspectReel(part,builder,limits){
 const root=new T.Group(),{actor,performers}=company(part)
 const stage=builder(root,actor)
 const dt=1/60,steps=Math.floor(stage.duration*60)
 const prevPos=new Map(),prevYaw=new Map(),prevPhase=new Map(),prevClip=new Map()
 const soles=performers.map(({body})=>['L','R'].map(s=>({
  joint:body.getObjectByName('Foot_'+s),previous:null
 })))
 let contacts=0,maxSlip=0
 const maxSpeed=new Map(),maxYawRate=new Map(),maxYawAt=new Map(),maxPhaseStep=new Map()
 let prevShot=null,maxCamDistRate=0,maxCamYawRate=0
 let maxArmJump=0,maxArmAt=0,prevHeroArm=null

 for(let i=0;i<=steps;i++){
  const t=Math.min(stage.duration,i*dt)
  const shot=stage.frame(t)
  for(const p of performers)p.update(t)
  if(prevShot&&i>0){
   maxCamDistRate=Math.max(maxCamDistRate,Math.abs((shot.distance-prevShot.distance)/dt))
   maxCamYawRate=Math.max(maxCamYawRate,Math.abs(angDiff(prevShot.yaw*Math.PI/180,shot.yaw*Math.PI/180)*180/Math.PI/dt))
  }
  prevShot={distance:shot.distance,yaw:shot.yaw}

  for(const [index,p] of performers.entries()){
   const b=p.body,name=b.name,d=b.userData
   // A forward clip can keep perfect phase even while the actor backs up.
   // Track both ends of each planted sandal in world space through the
   // grapple, the shove into the wagon and the bow at the gate.
   const onFoot=!d.hide&&d.motion!=='ride'&&!d.saddle&&!d.passage
   let supporting=false
   for(const sole of soles[index]){
    if(!onFoot){sole.previous=null;continue}
    sole.joint.updateWorldMatrix(true,false)
    const ends=[-.088,.162].map(z=>new T.Vector3(0,-.084,z).applyMatrix4(sole.joint.matrixWorld))
    const y=Math.min(...ends.map(v=>v.y))-b.position.y
    assert(y>-.0001,`${part}.${name} sole below floor at ${t}s (${y} m)`)
    if(y>.0005){sole.previous=null;continue}
    supporting=true
    if(sole.previous){
     const slip=Math.max(...ends.map((v,k)=>Math.hypot(v.x-sole.previous[k].x,v.z-sole.previous[k].z)))
     assert(slip<.001,`${part}.${name} planted shoe slid ${slip} m at ${t}s`)
     maxSlip=Math.max(maxSlip,slip)
     contacts++
    }
    sole.previous=ends
   }
   if(onFoot)assert(supporting,`${part}.${name} no supporting foot at ${t}s`)
   if(d.hide){prevPos.delete(name);prevYaw.delete(name);prevPhase.delete(name);continue}
   const motion=d.motion||'idle'
   const pos=b.position.clone()
   if(prevPos.has(name)){
    const spd=Math.hypot(pos.x-prevPos.get(name).x,pos.z-prevPos.get(name).z)/dt
    // Attribute frame speed to motion only when both endpoints share that gait (skip 1-frame ride->walk handoff).
    const prevM=prevClip.get(name)
    const key=name+':'+(prevM===motion?motion:'transition')
    maxSpeed.set(key,Math.max(maxSpeed.get(key)||0,spd))
    if(motion==='walk'||motion==='run'){
     // Every moving actor must have an explicit distance-locked clock or travel, never t * d.rate.
     if(name==='bandit'||name==='prisoner'){
      assert(d.travel!==undefined,`Missing travel on ${part}.${name} at t=${t.toFixed(2)}`)
     }else{
      assert(d.clock!==undefined,`Missing distance-locked clock on ${part}.${name} at t=${t.toFixed(2)}`)
     }
     const phase=name==='bandit'||name==='prisoner'
      ? d.travel/(motion==='run'?stride.run:stride.walk)
      : d.clock/durations[motion]
     if(prevPhase.has(name)&&(prevClip.get(name)==='walk'||prevClip.get(name)==='run')){
      const dp=phase-prevPhase.get(name)
      assert(dp>=-1e-4,`Backward gait phase jump (${dp.toFixed(3)} cycles) on ${part}.${name} at t=${t.toFixed(2)}`)
      assert(dp<=.14,`Gait phase spike (${dp.toFixed(3)} cycles/frame) on ${part}.${name} at t=${t.toFixed(2)}`)
      maxPhaseStep.set(name,Math.max(maxPhaseStep.get(name)||0,dp))
     }
     prevPhase.set(name,phase)
    }else{
     prevPhase.delete(name)
    }
   }
   if(prevYaw.has(name)){
    const yawRate=Math.abs(angDiff(prevYaw.get(name),b.rotation.y))/dt
    if(yawRate>(maxYawRate.get(name)||0)){maxYawRate.set(name,yawRate);maxYawAt.set(name,+t.toFixed(3))}
    if(part==='arrival'&&name==='prisoner'&&t>=arrivalDisembarkEnd){
     assert(yawRate<=5.5,`arrival prisoner post-disembark yaw snap ${yawRate.toFixed(2)} rad/s at t=${t.toFixed(3)}`)
    }
   }
   prevPos.set(name,pos);prevYaw.set(name,b.rotation.y);prevClip.set(name,motion)

   if(part==='chase'&&name==='hero'){
    const arm=b.getObjectByName('Arm_R')
    if(arm){
     const q=arm.quaternion.clone()
     if(prevHeroArm){
      const angle=2*Math.acos(Math.min(1,Math.abs(prevHeroArm.dot(q))))
      if(angle>maxArmJump){maxArmJump=angle;maxArmAt=+t.toFixed(3)}
     }
     prevHeroArm=q
    }
   }
  }
 }

 for(const [key,cap] of Object.entries(limits.speeds||{})){
  const got=maxSpeed.get(key)||0
  assert(got<=cap,`${part} ${key} max speed ${got.toFixed(2)} m/s exceeds ${cap} m/s`)
 }
 for(const [name,cap] of Object.entries(limits.yawRates||{})){
  const got=maxYawRate.get(name)||0
  assert(got<=cap,`${part} ${name} max yaw rate ${got.toFixed(2)} rad/s at t=${maxYawAt.get(name)} exceeds ${cap} rad/s`)
 }
 if(limits.camDistRate)assert(maxCamDistRate<=limits.camDistRate,`${part} camera dist rate ${maxCamDistRate.toFixed(2)} > ${limits.camDistRate}`)
 if(limits.camYawRate)assert(maxCamYawRate<=limits.camYawRate,`${part} camera yaw rate ${maxCamYawRate.toFixed(2)} > ${limits.camYawRate}`)
 if(limits.armJump)assert(maxArmJump<=limits.armJump,`${part} hero arm jump ${maxArmJump.toFixed(3)} rad/frame at t=${maxArmAt} > ${limits.armJump}`)
 console.log(`${part} OK`,{
  duration:stage.duration,
  contacts,maxSlip,
  speeds:Object.fromEntries([...maxSpeed.entries()].map(([k,v])=>[k,+v.toFixed(2)])),
  yawRates:Object.fromEntries([...maxYawRate.entries()].map(([k,v])=>[k,+v.toFixed(2)])),
  camDistRate:+maxCamDistRate.toFixed(2),
  camYawRate:+maxCamYawRate.toFixed(1),
  ...(part==='chase'?{heroArmJumpRad:+maxArmJump.toFixed(3)}:{})
 })
}

inspectReel('chase',chase,{
 speeds:{'hero:run':5.2,'hero:walk':2.25,'bandit:run':5.8,'bandit:walk':2.25,'elder:run':4.5,'elder:walk':2.25},
 yawRates:{hero:7.5,elder:6.5},
 camDistRate:9.5,
 camYawRate:34,
 armJump:.45
})
inspectReel('escort',escort,{
 speeds:{'hero:walk':2.25,'hero:run':0,'prisoner:walk':2.25,'prisoner:run':0},
 yawRates:{hero:6.5,prisoner:6.5},
 camDistRate:8,
 camYawRate:32
})
inspectReel('arrival',(root,actor)=>openingArrival(root,actor,()=>{},true),{
 speeds:{'hero:walk':2.25,'hero:run':0,'prisoner:walk':2.25,'prisoner:run':0,'guard:walk':2.25,'guard:run':0,'elder:walk':2.25,'elder:run':0},
 yawRates:{hero:6.5,prisoner:6.5,guard:6.5,elder:6.5},
 camDistRate:22,
 camYawRate:45
})
console.log('Opening pacing, speed, gait phase and yaw continuity ALL PASSED.')
