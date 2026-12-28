// Independent regression test verifying that ALL named Edo cast members
// (including the 22 named town artisans 101-113/116-123/125 and 146 Tsuchiya Isaburo)
// carry low-poly sculpted eyes, brows, mouths, morph-driven expressions, distinct
// silhouettes, zero facial occlusion/clipping, and shared-geometry performance.
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import * as T from 'three'
import {createCharacter} from '../art/edo-cast/character.js'
import {attachFace,speakFace} from '../art/edo-cast/face.js'
import {list} from '../art/edo-cast/roster.js'

const TARGET_IDS=[
 '101','102','103','104','105','106','107','108','109','110',
 '111','112','113','116','117','118','119','120',
 '121','122','123','125','146'
]
const MASKED_IDS=new Set(['168','171','174'])
const PATCHED_IDS=new Set(['138'])

// 1. Every named character in roster.list (101..176) must have a real FaceSculpt with eyes, brows & expression morphs.
const t0=performance.now()
let maxFaceTris=0,totalFaceTris=0
const faceSignatures=new Map()
const headdressStats=new Map()

function countSideNonZero(posAttr,morphAttr){
 let left=0,right=0
 for(let i=0;i<morphAttr.count;i++){
  if(Math.abs(morphAttr.getY(i))>1e-7){
   if(posAttr.getX(i)<0)left++
   else if(posAttr.getX(i)>0)right++
  }
 }
 return {left,right}
}

for(const c of list){
 const a=createCharacter(c.id),b=createCharacter(c.id)
 const head=a.nodes.Head,mesh=head.getObjectByName('FaceSculpt')
 const peer=b.nodes.Head.getObjectByName('FaceSculpt')
 assert.ok(mesh,c.id+' '+c.fullName+' is missing FaceSculpt (faceless named character!)')
 assert.equal(mesh.material,head.material,c.id+' must share head material (no extra draw material)')
 assert.equal(mesh.geometry,peer.geometry,c.id+' clones must share cached FaceSculpt geometry')
 assert.notEqual(mesh.morphTargetInfluences,peer.morphTargetInfluences,c.id+' clones need independent morph weights')

 const pos=mesh.geometry.attributes.position
 const col=mesh.geometry.attributes.color
 assert.ok(pos.count>=36,c.id+' FaceSculpt has too few vertices ('+pos.count+')')
 assert.ok(pos.array.every(Number.isFinite),c.id+' non-finite FaceSculpt vertex')
 assert.ok(col.array.every(Number.isFinite),c.id+' non-finite FaceSculpt color')
 const tris=pos.count/3
 totalFaceTris+=tris
 maxFaceTris=Math.max(maxFaceTris,tris)

 const shapes=mesh.geometry.morphAttributes.position
 assert.ok(shapes,c.id+' missing morph targets (no expression animation!)')
 assert.deepEqual(shapes.map(s=>s.name),['lid','brow','jaw','corners'],c.id+' morph target names')
 const [lid,brow,jaw,corners]=shapes
 for(const s of shapes){
  assert.equal(s.count,pos.count,c.id+' morph length mismatch')
  assert.ok(s.array.every(Number.isFinite),c.id+' non-finite morph value')
 }

 const eyes=countSideNonZero(pos,lid)
 assert.ok(eyes.left>0,c.id+' '+c.fullName+' missing character-right eye')
 if(PATCHED_IDS.has(c.id))assert.equal(eyes.right,0,c.id+' patched eye should stay occluded')
 else assert.ok(eyes.right>0,c.id+' '+c.fullName+' missing character-left eye')

 const brows=countSideNonZero(pos,brow)
 assert.ok(brows.left>0&&brows.right>0,c.id+' '+c.fullName+' missing brows')

 const hasJaw=jaw.array.some(v=>Math.abs(v)>1e-7)
 const hasCorners=corners.array.some(v=>Math.abs(v)>1e-7)
 if(MASKED_IDS.has(c.id)){
  assert.equal(hasJaw,false,c.id+' masked jaw should stay hidden')
 }else{
  assert.ok(hasJaw&&hasCorners,c.id+' '+c.fullName+' missing animated mouth')
 }

 // Collect stats for the 23 formerly faceless named targets.
 if(TARGET_IDS.includes(c.id)){
  assert.ok(tris<=260,c.id+' FaceSculpt exceeds low-poly budget: '+tris+' tris')
  // Check dynamic expressions & blinking independently on target characters.
  const w=mesh.morphTargetInfluences
  a.face('angry',.16);assert.ok(w[1]>.5,c.id+' angry brow')
  a.face('hurt',.16);assert.ok(w[0]>.8&&w[1]<-.5,c.id+' hurt mood')
  a.face('pleased',.16);assert.ok(w[0]>.65&&w[1]<-.4,c.id+' pleased mood')
  speakFace(head,'talk',.2,.68);assert.equal(w[2],.68,c.id+' speak jaw open')
  speakFace(head,'talk',.22,0);assert.equal(w[2],0,c.id+' speak jaw close')
  assert.deepEqual(peer.morphTargetInfluences,[0,0,0,0],c.id+' peer leaked weights')
  let maxBlink=0
  for(let f=0;f<360;f++){a.face('idle',f/60);maxBlink=Math.max(maxBlink,w[0])}
  assert.ok(maxBlink>.85,c.id+' failed to blink cleanly')

  // Build geometric signature (eye + brow + lip Y/X bounds & brow color) to confirm expression variety.
  let eyeMinY=99,eyeMaxY=-99,browMinY=99,browMaxY=-99,browR=0,browG=0,browB=0,browN=0
  let lipCenterY=0,lipCenterN=0,lipOuterY=0,lipOuterN=0
  let lEyeX=0,lEyeY=0,lEyeZ=0,lEyeN=0,rEyeX=0,rEyeY=0,rEyeZ=0,rEyeN=0
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   if(Math.abs(lid.getY(i))>1e-7){
    eyeMinY=Math.min(eyeMinY,y);eyeMaxY=Math.max(eyeMaxY,y)
    if(x<0){lEyeX+=x;lEyeY+=y;lEyeZ+=z;lEyeN++}
    else{rEyeX+=x;rEyeY+=y;rEyeZ+=z;rEyeN++}
   }
   if(Math.abs(brow.getY(i))>1e-7){
    browMinY=Math.min(browMinY,y);browMaxY=Math.max(browMaxY,y)
    browR+=col.getX(i);browG+=col.getY(i);browB+=col.getZ(i);browN++
   }
   if(Math.abs(jaw.getY(i))>1e-7){
    if(Math.abs(x)<.006){lipCenterY+=y;lipCenterN++}
    if(Math.abs(x)>.018){lipOuterY+=y;lipOuterN++}
   }
  }
  const smileDelta=(lipOuterN&&lipCenterN)?(lipOuterY/lipOuterN-lipCenterY/lipCenterN):0
  faceSignatures.set(c.id,{
   tris,eyeH:eyeMaxY-eyeMinY,browH:browMaxY-browMinY,browTop:browMaxY,
   browLum:(browR+browG+browB)/(3*browN),smileDelta,
   sig:[Math.round((eyeMaxY-eyeMinY)*1000),Math.round((browMaxY-browMinY)*1000),
    Math.round(smileDelta*1000),Math.round((browR+browG+browB)/(3*browN)*100),pos.count].join(':')
  })

  // 2. Occlusion & hairpiece clipping check: raycast outward from each eye's true cheek-surface
  // centroid along front (0,0,1) and camera elevation (0,0.22,5) against Headdress & Head, AND
  // verify every eye vertex sits strictly in front of Head skin (zero buried/sunken decals).
  a.root.updateMatrixWorld(true)
  const headdress=head.getObjectByName('Headdress')
  const rc=new T.Raycaster()
  const eyeCenters=[
   new T.Vector3(lEyeX/lEyeN,lEyeY/lEyeN,lEyeZ/lEyeN),
   new T.Vector3(rEyeX/rEyeN,rEyeY/rEyeN,rEyeZ/rEyeN)
  ]
  for(const dirLocal of [new T.Vector3(0,0,1),new T.Vector3(0,.044,1).normalize()]){
   for(const ec of eyeCenters){
    const originWorld=ec.clone().addScaledVector(dirLocal,.0012).applyMatrix4(head.matrixWorld)
    const dirWorld=dirLocal.clone().transformDirection(head.matrixWorld).normalize()
    rc.set(originWorld,dirWorld)
    const hits=headdress?rc.intersectObject(headdress,false):[]
    assert.equal(hits.length,0,c.id+' '+c.fullName+' Headdress occludes eye at '+ec.toArray().map(n=>n.toFixed(3)))
    const headHits=rc.intersectObject(head,false)
    assert.equal(headHits.length,0,c.id+' '+c.fullName+' Head hair/mesh occludes eye at '+ec.toArray().map(n=>n.toFixed(3)))
   }
  }

  // Record Headdress bounding box & centroid for silhouette differentiation checks.
  if(headdress){
   headdress.geometry.computeBoundingBox()
   const bb=headdress.geometry.boundingBox
   const hp=headdress.geometry.attributes.position
   let cx=0,cy=0,cz=0
   for(let i=0;i<hp.count;i++){cx+=hp.getX(i);cy+=hp.getY(i);cz+=hp.getZ(i)}
   headdressStats.set(c.id,{
    tris:hp.count/3,
    w:bb.max.x-bb.min.x,h:bb.max.y-bb.min.y,d:bb.max.z-bb.min.z,
    minX:bb.min.x,maxX:bb.max.x,maxY:bb.max.y,
    cx:cx/hp.count,cy:cy/hp.count,cz:cz/hp.count
   })
  }
 }
}
const elapsedMs=performance.now()-t0

// 3. Custody/work variants of target IDs also retain sculpted faces & expressions.
for(const variant of ['102-cell','119-cell','120-cell','104-cell','117-cell']){
 const v=createCharacter(variant)
 const mesh=v.nodes.Head.getObjectByName('FaceSculpt')
 assert.ok(mesh&&mesh.morphTargetInfluences,'variant '+variant+' missing FaceSculpt/morphs')
}

// 4. Verify expression & age variety across the 23 newly-faced named characters.
const uniqueSigs=new Set([...faceSignatures.values()].map(s=>s.sig))
assert.ok(uniqueSigs.size>=18,'Expected diverse face geometries across 23 targets, got '+uniqueSigs.size)
// Seniors (103,107,111,116,117,119,122,125) carry visibly lighter silver/grey brows than dark-haired young adults (101,105,110,123).
const darkAvg=['101','105','110','123'].reduce((s,id)=>s+faceSignatures.get(id).browLum,0)/4
for(const seniorId of ['103','107','111','116','117','119','122','125']){
 assert.ok(faceSignatures.get(seniorId).browLum>darkAvg+.15,seniorId+' senior brow should read visibly silver/grey')
}
// Warm artisans (101,111,112,113,116) have upturned smiling lip corners; wary convict 146 has downturned corners.
for(const warmId of ['101','111','112','113','116']){
 assert.ok(faceSignatures.get(warmId).smileDelta>0,warmId+' should have smiling upturned mouth corners')
}
assert.ok(faceSignatures.get('146').smileDelta<0,'146 Tsuchiya Isaburo should have guarded downturned mouth corners')

// 5. Verify silhouette differentiation across the formerly lookalike clusters.
function silhouetteDelta(aId,bId){
 const a=headdressStats.get(aId),b=headdressStats.get(bId)
 return Math.hypot(a.w-b.w,a.h-b.h,a.cx-b.cx,a.cy-b.cy,a.maxX-b.maxX,a.minX-b.minX)
}
const clusters=[
 ['101','123'],
 ['108','110'],['108','121'],['110','121'],
 ['116','125'],
 ['105','113'],['105','120'],['113','120'],
 ['102','117']
]
for(const [aId,bId] of clusters){
 const d=silhouetteDelta(aId,bId)
 assert.ok(d>.025,'Silhouette too close between '+aId+' and '+bId+': delta='+d.toFixed(4))
}
// 108 ponytail sweeps left (-X), 121 ponytail sweeps right (+X)
const h108=headdressStats.get('108'),h121=headdressStats.get('121')
assert.ok(h108.cx<-.008&&Math.abs(h108.minX)>Math.abs(h108.maxX),'108 Koharu ponytail should lean left (-X)')
assert.ok(h121.cx>.008&&Math.abs(h121.maxX)>Math.abs(h121.minX),'121 Akane ponytail should lean right (+X)')

// 6. Unnamed distant background crowd opt-in stays simplified when faceless:true is set.
{
 const dummyHead=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({vertexColors:true}))
 const fn=attachFace(dummyHead,{id:'crowd-far-0',seed:901,faceless:true,skin:0xe2a47f})
 assert.equal(typeof fn,'function')
 assert.equal(dummyHead.getObjectByName('FaceSculpt'),undefined,'opt-in faceless distant extra should emit no face mesh')
}

// 7. Performance sanity check (cold build + warm cached clone reuse).
const tClone0=performance.now()
for(const id of TARGET_IDS)createCharacter(id)
const warmCloneMs=performance.now()-tClone0
assert.ok(elapsedMs<10000,'Cold character build unexpectedly slow: '+elapsedMs.toFixed(1)+'ms')
assert.ok(warmCloneMs<500,'Warm cached clone too slow: '+warmCloneMs.toFixed(1)+'ms')
console.log(JSON.stringify({
 namedChecked:list.length,
 targetsFixed:TARGET_IDS.length,
 uniqueTargetFaces:uniqueSigs.size,
 avgFaceTris:+(totalFaceTris/list.length).toFixed(1),
 maxFaceTris,
 buildAllMs:+elapsedMs.toFixed(1),
 warmClone23Ms:+warmCloneMs.toFixed(2),
 clusterDeltas:Object.fromEntries(clusters.map(([a,b])=>[a+'-'+b,+silhouetteDelta(a,b).toFixed(4)]))
},null,2))
