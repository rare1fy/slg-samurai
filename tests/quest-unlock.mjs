// Unit tests for #521 outdoor quest scroll unlock ritual renderer (src/pxui/quest-unlock.ts).
// Samples coordinates, arc trajectory, landing accuracy, impact burst, alpha scaling, and constraints.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
 QUEST_UNLOCK_ARRIVE_MS,
 QUEST_UNLOCK_DURATION_MS,
 drawQuestUnlock,
} from '../src/pxui/quest-unlock.ts'

function makeMockRenderer(){
 const regions=new Map()
 const quads=[]
 let addCalls=0
 return {
  regions,
  quads,
  get addCalls(){return addCalls},
  clear(){quads.length=0},
  region(key){return regions.get(key)||null},
  add(key,src){
   assert.ok(src&&src.w>0&&src.h>0,'valid texture dimensions for '+key)
   assert.ok(src.data instanceof Uint8Array&&src.data.length===src.w*src.h*4,'valid RGBA buffer for '+key)
   addCalls++
   const r={key,w:src.w,h:src.h}
   regions.set(key,r)
   return r
  },
  quad(r,u0,v0,u1,v1,x0,y0,x1,y1,color,alpha=1,gray=0,bright=1){
   assert.ok(r&&r.w>0&&r.h>0,'quad region valid')
   assert.ok(Number.isFinite(x0)&&Number.isFinite(y0)&&Number.isFinite(x1)&&Number.isFinite(y1),'finite quad bounds')
   assert.ok(x1>x0&&y1>y0,'positive quad area')
   assert.ok(Array.isArray(color)&&color.length>=3,'valid RGBA array')
   assert.ok(Number.isFinite(alpha)&&alpha>=0&&alpha<=1.0001,'alpha in [0,1]')
   quads.push({key:r.key,u0,v0,u1,v1,x0,y0,x1,y1,cx:(x0+x1)/2,cy:(y0+y1)/2,w:x1-x0,h:y1-y0,color,alpha,gray,bright})
  },
 }
}

const SCROLL={key:'b-icon-quest',w:128,h:128}

// 1. Code cleanliness & isolation guardrails (<=200 lines, zero DOM/clock/external URLs).
{
 const src=readFileSync('src/pxui/quest-unlock.ts','utf8')
 const lines=src.split(/\r?\n/).length
 assert.ok(lines<=200,`quest-unlock.ts must be <= 200 lines, got ${lines}`)
 assert.ok(!/\b(document|window|requestAnimationFrame|performance\.now|Date\.now|fetch)\b/.test(src),'no DOM or independent clock')
 assert.ok(!/assets\/|\.webp|\.png|https?:\/\//.test(src),'no external resource loads')
 assert.equal(QUEST_UNLOCK_DURATION_MS,2100,'~2.1s ritual duration')
 assert.ok(QUEST_UNLOCK_ARRIVE_MS>=1500&&QUEST_UNLOCK_ARRIVE_MS<=1800,'arrival inside ritual window')
}

// 2. Out-of-range elapsedMs, zero alpha, and null scroll safety.
{
 const R=makeMockRenderer()
 for(const ms of [-50,-0.1,QUEST_UNLOCK_DURATION_MS,QUEST_UNLOCK_DURATION_MS+500,NaN]){
  R.clear()
  drawQuestUnlock(R,SCROLL,ms,390,740,34,628,1)
  assert.equal(R.quads.length,0,'draws nothing at elapsedMs='+ms)
 }
 R.clear()
 drawQuestUnlock(R,SCROLL,700,390,740,34,628,0)
 assert.equal(R.quads.length,0,'draws nothing when alpha=0')

 R.clear()
 drawQuestUnlock(R,null,700,390,740,34,628,1)
 assert.ok(R.quads.length>0,'still renders dim/band/glow safely if scroll sprite is null')
 assert.equal(R.quads.filter(q=>q.key==='b-icon-quest').length,0)
}

// 3. Full timeline, arc flight & landing point sampling for 390x740 and 720x1280.
const VIEWPORTS=[
 {name:'390x740',w:390,h:740,tx:34,ty:628},
 {name:'720x1280',w:720,h:1280,tx:68,ty:1070},
]

for(const vp of VIEWPORTS){
 const R=makeMockRenderer()
 const sample=(ms,alpha=1)=>{
  R.clear()
  drawQuestUnlock(R,SCROLL,ms,vp.w,vp.h,vp.tx,vp.ty,alpha)
  return [...R.quads]
 }

 // Pop-in phase (~150ms): full-screen dim + oversized scroll centered at (0.5W, 0.34H).
 const qPop=sample(150)
 const dimPop=qPop.find(q=>q.key==='__white')
 assert.ok(dimPop,'dim scrim drawn during pop-in on '+vp.name)
 assert.equal(dimPop.x0,0);assert.equal(dimPop.y0,0);assert.equal(dimPop.x1,vp.w);assert.equal(dimPop.y1,vp.h)
 const scPop=qPop.find(q=>q.key==='b-icon-quest')
 assert.ok(scPop,'scroll drawn during pop-in on '+vp.name)
 assert.ok(Math.abs(scPop.cx-vp.w*0.5)<0.01)
 assert.ok(Math.abs(scPop.cy-vp.h*0.34)<0.01)

 // Showcase peak (~750ms): dim + diagonal light band + golden rays/glow/stars + settled scroll.
 const qShow=sample(750)
 assert.ok(qShow.some(q=>q.key==='__white'),'dim held at 750ms')
 const bandShow=qShow.find(q=>q.key==='quest-unlock-band')
 assert.ok(bandShow&&Math.abs(bandShow.x1-vp.w)<1,'diagonal band spans full width at 750ms')
 assert.ok(qShow.some(q=>q.key==='quest-unlock-rays'),'golden starburst rays drawn at 750ms')
 assert.ok(qShow.some(q=>q.key==='quest-unlock-glow'),'golden radial glow drawn at 750ms')
 assert.ok(qShow.filter(q=>q.key==='quest-unlock-star').length>=4,'showcase sparkles drawn at 750ms')
 const scShow=qShow.find(q=>q.key==='b-icon-quest')
 assert.ok(scShow.w<scPop.w,'scroll settles smaller from pop-in slam to showcase size')

 // Arc flight sampling (1220..QUEST_UNLOCK_ARRIVE_MS): curves away from straight line & approaches target.
 const flightTimes=[1260,1360,1450,1540,1610]
 const flightPts=[]
 for(const ms of flightTimes){
  const qs=sample(ms)
  const sc=qs.find(q=>q.key==='b-icon-quest')
  assert.ok(sc,`scroll present in flight at ${ms}ms on ${vp.name}`)
  assert.ok(sc.cx>=0&&sc.cx<=vp.w&&sc.cy>=0&&sc.cy<=vp.h,`flight inside viewport at ${ms}ms`)
  flightPts.push({ms,cx:sc.cx,cy:sc.cy,w:sc.w})
 }
 // Distance to target strictly decreases across flight samples and size shrinks smoothly.
 for(let i=1;i<flightPts.length;i++){
  const dPrev=Math.hypot(flightPts[i-1].cx-vp.tx,flightPts[i-1].cy-vp.ty)
  const dCur=Math.hypot(flightPts[i].cx-vp.tx,flightPts[i].cy-vp.ty)
  assert.ok(dCur<dPrev,`flight approaches target (${flightPts[i].ms}ms) on ${vp.name}`)
  assert.ok(flightPts[i].w<flightPts[i-1].w,`scroll shrinks during flight (${flightPts[i].ms}ms)`)
 }
 // Verify true curved arc (perpendicular distance from straight line start->target is significant).
 const startX=vp.w*0.5,startY=vp.h*0.34
 const lineLen=Math.hypot(vp.tx-startX,vp.ty-startY)
 const maxDeviation=Math.max(...flightPts.map(p=>{
  const cross=Math.abs((vp.tx-startX)*(p.cy-startY)-(vp.ty-startY)*(p.cx-startX))
  return cross/lineLen
 }))
 assert.ok(maxDeviation>vp.w*0.04,`flight follows curved arc (max dev ${maxDeviation.toFixed(1)}px on ${vp.name})`)

 // Dim & diagonal band fully cleared by mid-flight (~1450ms).
 const qMidFlight=sample(1450)
 assert.equal(qMidFlight.some(q=>q.key==='__white'),false,'dim cleared by 1450ms')
 assert.equal(qMidFlight.some(q=>q.key==='quest-unlock-band'),false,'diagonal band cleared by 1450ms')
 assert.ok(qMidFlight.filter(q=>q.key==='quest-unlock-glow').length>=2,'flight golden trail active')

 // Exact landing point at QUEST_UNLOCK_ARRIVE_MS (1650ms) and smooth continuity just before arrival.
 const qJustBefore=sample(QUEST_UNLOCK_ARRIVE_MS-1)
 const scBefore=qJustBefore.find(q=>q.key==='b-icon-quest')
 const qArrive=sample(QUEST_UNLOCK_ARRIVE_MS)
 const scArrive=qArrive.find(q=>q.key==='b-icon-quest')
 assert.ok(scBefore&&scArrive,'scroll present at arrival boundary')
 assert.ok(Math.hypot(scBefore.cx-vp.tx,scBefore.cy-vp.ty)<3,`smooth approach at ${QUEST_UNLOCK_ARRIVE_MS-1}ms on ${vp.name}`)
 assert.ok(Math.abs(scArrive.cx-vp.tx)<0.01,`landing X exact on ${vp.name}: ${scArrive.cx} vs ${vp.tx}`)
 assert.ok(Math.abs(scArrive.cy-vp.ty)<0.01,`landing Y exact on ${vp.name}: ${scArrive.cy} vs ${vp.ty}`)
 assert.ok(Math.abs(scArrive.w-vp.w*0.12)<1,`landing badge size proportional on ${vp.name}`)
 assert.ok(qArrive.some(q=>q.key==='quest-unlock-glow'&&Math.abs(q.cx-vp.tx)<0.01&&q.alpha>0.3),'instant impact flash on arrival frame')

 // Phase boundary continuity at 340ms and 1220ms.
 for(const edge of [340,1220]){
  const a=sample(edge-1).find(q=>q.key==='b-icon-quest')
  const b=sample(edge).find(q=>q.key==='b-icon-quest')
  assert.ok(a&&b&&Math.hypot(a.cx-b.cx,a.cy-b.cy)<1.5,`continuous scroll position at ${edge}ms on ${vp.name}`)
 }

 // Aspect-ratio preservation on non-square scroll sprites.
 R.clear()
 drawQuestUnlock(R,{key:'rect-scroll',w:128,h:64},750,vp.w,vp.h,vp.tx,vp.ty,1)
 const rectSc=R.quads.find(q=>q.key==='rect-scroll')
 assert.ok(rectSc&&Math.abs(rectSc.w/rectSc.h-2)<1e-6,'non-square scroll preserves aspect ratio')

 // Impact burst phase (1650..2100ms): golden flash, rays, expanding shockwave ring, radial sparkles centered at target.
 const qBurstEarly=sample(QUEST_UNLOCK_ARRIVE_MS+60)
 const qBurstLate=sample(QUEST_UNLOCK_ARRIVE_MS+260)
 const ringEarly=qBurstEarly.find(q=>q.key==='quest-unlock-ring')
 const ringLate=qBurstLate.find(q=>q.key==='quest-unlock-ring')
 assert.ok(ringEarly&&ringLate,'impact shockwave ring drawn')
 assert.ok(Math.abs(ringEarly.cx-vp.tx)<0.01&&Math.abs(ringEarly.cy-vp.ty)<0.01,'burst centered on targetX,targetY')
 assert.ok(ringLate.w>ringEarly.w,'shockwave ring expands outward')
 assert.ok(ringLate.alpha<ringEarly.alpha,'shockwave ring fades out')
 assert.ok(qBurstEarly.some(q=>q.key==='quest-unlock-glow'&&Math.abs(q.cx-vp.tx)<0.01),'impact core flash at target')
 assert.ok(qBurstEarly.some(q=>q.key==='quest-unlock-rays'&&Math.abs(q.cx-vp.tx)<0.01),'impact golden rays at target')
 assert.equal(qBurstEarly.filter(q=>q.key==='quest-unlock-star').length,8,'8 radial impact sparkles')
 // Keep the landed icon on the modal until the HUD takes over at 2100ms.
 const qPostHandoff=sample(1850)
 assert.equal(qPostHandoff.filter(q=>q.key==='b-icon-quest'&&Math.abs(q.cx-vp.tx)<.01).length,1,'exactly one scroll remains at the landing point until close')

 // Alpha multiplier propagates cleanly to every quad.
 const qFull=sample(750,1),qHalf=sample(750,0.5)
 assert.equal(qFull.length,qHalf.length)
 for(let i=0;i<qFull.length;i++){
  assert.ok(Math.abs(qHalf[i].alpha-qFull[i].alpha*0.5)<1e-6,'alpha halves cleanly on quad '+i)
 }

 // Texture caching: procedural textures added at most once per renderer.
 assert.equal(R.addCalls,6,'6 procedural textures cached once across all frames on '+vp.name)
}

console.log(
 `PASS quest-unlock unit tests (arrive=${QUEST_UNLOCK_ARRIVE_MS}ms, duration=${QUEST_UNLOCK_DURATION_MS}ms, viewports=390x740 & 720x1280)`
)
