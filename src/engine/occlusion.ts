import * as T from 'three'

// Only scenery units explicitly separated by the builders can fade. A wagon,
// its load, people and mounts are excluded, even inside a flagged parent.
const excluded=(o:T.Object3D)=>o.userData.noCut||o.userData.castActor
type Surface={mesh:T.Mesh,original:T.Material|T.Material[],ghost:T.Material|T.Material[]}
type Blocker={parts:Surface[],copies:Map<T.Material,T.Material>,weight:number,last:number}
const blockers=new WeakMap<T.Object3D,Blocker>()
function measure(root:T.Object3D){
 const parts:Surface[]=[],copies=new Map<T.Material,T.Material>()
 const duplicate=(m:T.Material)=>{
  if(m instanceof T.ShaderMaterial)return m
  let ghost=copies.get(m)
  if(!ghost){
   ghost=m.clone()
   ghost.onBeforeCompile=m.onBeforeCompile.bind(m)
   const tag=m.customProgramCacheKey()
   ghost.customProgramCacheKey=()=>tag
   ghost.transparent=true
   ghost.depthWrite=false
   ghost.forceSinglePass=true
   copies.set(m,ghost)
   m.addEventListener('dispose',()=>ghost!.dispose())
  }
  return ghost
 }
 function collect(o:T.Object3D){
  if(excluded(o))return
  if(o instanceof T.Mesh){
   const original=o.material
   parts.push({mesh:o,original,ghost:Array.isArray(original)?original.map(duplicate):duplicate(original)})
  }
  for(const child of o.children)collect(child)
 }
 collect(root)
 const entry={parts,copies,weight:0,last:0}
 blockers.set(root,entry)
 return entry
}
function opacity(root:T.Object3D,blocked:boolean,now:number,dt:number){
 let state=blockers.get(root)
 if(!state&&!blocked)return
 state??=measure(root)
 if(blocked)state.last=now
 const dim=blocked||now-state.last<90
 const was=state.weight
 state.weight=T.MathUtils.clamp(was+(dim?dt/.105:-dt/.19),0,1)
 if(state.weight===was)return
 if(!was||!state.weight)for(const part of state.parts){
  part.mesh.material=state.weight?part.ghost:part.original
 }
 const cut=root.userData.cutOpacity??.11
 for(const [m,ghost] of state.copies)ghost.opacity=m.opacity*(1-(1-cut)*state.weight)
}

const focus=new T.Vector3(),point=new T.Vector3(),ndc=new T.Vector2()
const hits:T.Intersection[]=[]
const rays=Array.from({length:6},()=>new T.Raycaster())
function sight(camera:T.Camera,at:T.Vector3,index:number,margin:number){
 point.copy(at).project(camera)
 if(Math.abs(point.x)>1||Math.abs(point.y)>1||Math.abs(point.z)>1)return index
 const beam=rays[index]
 beam.setFromCamera(ndc.set(point.x,point.y),camera)
 beam.far=beam.ray.origin.distanceTo(at)-margin
 return index+1
}
// Cache only rigid scenery. A sliding panel or upgraded site invalidates its
// bounds as soon as its parent transform changes. Avoid raycasting a whole
// instanced town on every frame.
const bounds=new WeakMap<T.Object3D,{matrix:T.Matrix4,box:T.Box3}>()
function candidate(o:T.Object3D,count:number,aim:readonly number[]){
 if(o.userData.site){
  const m=o.matrixWorld.elements
  if((m[12]-aim[0])**2+(m[14]-aim[2])**2<1.44)return false
 }
 let b=bounds.get(o)
 if(!b){
  b={matrix:o.matrixWorld.clone(),box:new T.Box3().setFromObject(o)}
  bounds.set(o,b)
 }else if(!b.matrix.equals(o.matrixWorld)){
  b.matrix.copy(o.matrixWorld)
  b.box.setFromObject(o)
 }
 for(let i=0;i<count;i++){
  const {ray,far}=rays[i]
  if(ray.intersectBox(b.box,point)&&point.distanceToSquared(ray.origin)<far*far)return true
 }
 return false
}
function covers(o:T.Object3D,count:number):boolean{
 if(!o.visible||excluded(o))return false
 if(o instanceof T.Mesh){
  for(let i=0;i<count;i++){
   hits.length=0
   o.raycast(rays[i],hits)
   if(hits.length){hits.length=0;return true}
  }
 }
 for(const child of o.children)if(covers(child,count))return true
 return false
}
const items:T.Object3D[]=[],near:T.Object3D[]=[]
const compareNear=(a:T.Object3D,b:T.Object3D)=>
 point.setFromMatrixPosition(a.matrixWorld).distanceToSquared(focus)-
 point.setFromMatrixPosition(b.matrixWorld).distanceToSquared(focus)
function scan(o:T.Object3D){
 if(!o.visible||o.userData.noCut)return
 if(o.userData.castActor){
  if(point.setFromMatrixPosition(o.matrixWorld).distanceToSquared(focus)<15)near.push(o)
  return
 }
 if(o.userData.foreground){items.push(o);return}
 for(const c of o.children)scan(c)
}
// Only used during free play. Scripted shots compose around solid geometry.
export function protectView(root:T.Object3D,camera:T.Camera,aim:readonly number[],dt:number,clearance=.48){
 camera.updateMatrixWorld()
 root.updateMatrixWorld()
 focus.fromArray(aim as number[])
 items.length=0;near.length=0
 let count=sight(camera,focus,0,clearance)
 focus.y+=.55
 count=sight(camera,focus,count,clearance)
 scan(root)
 if(!items.length)return
 if(near.length>1)near.sort(compareNear)
 for(const o of near){
  if(count>=rays.length-1)break
  focus.setFromMatrixPosition(o.matrixWorld)
  const scale=o.matrixWorld.getMaxScaleOnAxis()
  focus.y+=scale*1.47
  count=sight(camera,focus,count,.37)
  focus.y-=scale*.62
  count=sight(camera,focus,count,.37)
 }
 const now=performance.now()
 for(const o of items)opacity(o,candidate(o,count,aim)&&covers(o,count),now,Math.min(.16,dt))
}
