import * as T from 'three'
import {Person} from '../engine/people'
import {bake,box,cyl,group,pi,torus} from '../engine/kit'
import {muddyClothes} from '../engine/mud'
import {mudTracks} from '../engine/mud-tracks'
import {holdingCell} from './holding-cell'
import {water} from './water'
import {fx} from '../foley'
import type {Stage,Activity} from './types'

// The bamboo barrel points down local -Z. The hand, cuff and sleeve share
// the grip pivot, so fingers stay wrapped around the same section when aiming.
function bamboo(root:T.Group){
 const g=group(root),skin=0xe4a17b,ink=0x313453,brass=0xd89d42
 const band=(z:number,r:number,l:number,c:number)=>{
  cyl(g,c,0,0,z,r,l,r,12).rotation.x=pi/2
 }
 band(-.08,.039,.454,0x80a658)
 for(let i=0;i<7;i++){
  const a=i*2*pi/7
  cyl(g,0x9eb55f,.038*Math.cos(a),.038*Math.sin(a),-.239,.0015,.094).rotation.x=pi/2
 }
 for(const z of [-.31,-.174,.107]){
  band(z,.044,.028,0x486236)
  band(z-.002,.046,.015,brass)
 }
 for(let j=0;j<4;j++)band(-.096-j*.012,.042,.01,j%2?0xcc5234:0x972821)
 band(-.334,.03,.036,ink)
 band(-.353,.032,.012,brass)
 band(.147,.042,.019,0x476437)
 band(.157,.035,.005,0xcbad69)
 band(.172,.017,.044,0x603826)
 band(.197,.034,.018,0xbc431f)
 box(g,skin,.048,-.024,.01,.064,.117,.12,.021)
 for(let i=0;i<4;i++){
  const z=-.05+i*.031
  box(g,skin,-.021,-.045,z,.087,.035,.03,.011)
  box(g,skin,-.045,-.02,z,.036,.053,.03,.012)
 }
 box(g,skin,.028,.033,-.004,.076,.044,.069,.02).rotation.z=-.47
 const cuff=group(g,.055,-.056,.034)
 cuff.rotation.x=-.45;cuff.rotation.z=.23
 box(cuff,0xffedce,0,-.03,0,.126,.052,.117,.011)
 box(cuff,ink,0,-.182,0,.175,.272,.174,.019)
 box(cuff,brass,0,-.075,0,.178,.016,.177,.007)
 box(cuff,0x719496,0,-.097,0,.178,.022,.177,.007)
 bake(g).castShadow=false
 g.scale.setScalar(.78)
 return g
}

// Accumulate water in the bound figure's frontal projection. A small
// single-channel mask lets a sweep cut a path through a single smear.
function rinseMask(){
 const scale=80,w=96,h=152,amount=new Uint8Array(w*h)
 const texture=new T.DataTexture(amount,w,h,T.RedFormat)
 texture.magFilter=texture.minFilter=T.LinearFilter
 texture.needsUpdate=true
 const index=(x:number,y:number)=>Math.round(x*scale+w/2)+Math.round(y*scale)*w
 // Give the caked hems and sandals as much weight as the jacket. A sweep
 // at waist height should still leave a reason to aim down at the feet.
 const stains=[
  [-.13,1.14],[.13,1.12],[-.303,1.12],[.30,1.08],
  [-.235,.93],[.235,.92],[0,.83],[-.065,1.405],
  [-.13,.64],[.13,.60],[-.12,.45],[.12,.44],
  [-.15,.31],[.14,.28],[-.11,.19],[.14,.18],[-.12,.09],[.12,.09]
 ].map(([x,y])=>({at:new T.Vector3(x,y,.17),key:index(x,y)}))
 return {
  texture,
  target(){return stains.find(p=>amount[p.key]<192)?.at},
  progress(){return stains.reduce((n,p)=>n+Math.min(1,amount[p.key]/192),0)/stains.length},
  soak(p:T.Vector3,dt:number){
   const x=p.x*scale+w/2,y=p.y*scale,r=.31*scale
   let dirty=false
   for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(h-1,y+r);j++){
    for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(w-1,x+r);i++){
     const k=j*w+i,d=((i-x)**2+(j-y)**2)/(r*r)
     if(d>=1||amount[k]===255)continue
     if(d<.3&&amount[k]<173)dirty=true
     amount[k]=Math.min(255,amount[k]+Math.round(940*dt*Math.min(1,1.38*(1-d))))
    }
   }
   texture.needsUpdate=true
   return dirty
  }
 }
}

export function wash({root,camera,scene,progress,hint,finish}:Stage):Activity{
 const cell=holdingCell(root)
 const prints=mudTracks(root,'cell')
 prints.walk(-.18,-1.33);prints.walk(-.07,-.68,.51);prints.walk(0,-.08,.51)
 scene.background=new T.Color(0xd1bb99)
 camera.fov=53
 camera.position.set(0,1.49,2.54)
 camera.lookAt(0,.805,0)
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
 const man=new Person(root,'149-held'),mask=rinseMask(),mud=muddyClothes(man,mask.texture)
 const tool=bamboo(root),spray=water(root)
 const guide=group(root)
 torus(guide,0xffcf54,0,0,0,.123,.006).castShadow=false
 torus(guide,0xfffae4,0,0,.001,.134,.003).castShadow=false
 const dir=new T.Vector3(),spot=new T.Vector3(),tip=new T.Vector3(),forward=new T.Vector3(0,0,-1)
 const pointer=new T.Vector2(-.14,.28),ray=new T.Raycaster()
 ray.setFromCamera(pointer,camera)
 ray.ray.at((.2-camera.position.z)/ray.ray.direction.z,spot)
 let held=false,done=false,elapsed=0,flinch=0,after=0,bound=false,wet=false,dirty=false
 hint('按住拖动，冲掉弥七身上的泥')
 progress(0,100)
 return {
  pointer(action,x,y){
   if(done)return
   held=action==='down'||action==='move'
   if(!held)return
   pointer.set(2*x-1,1-2*y)
   if(action==='down')fx('water')
  },
  frame(dt,time){
   flinch+=((held&&wet?1:0)-flinch)*(1-Math.exp(-11*dt))
   man.pose(0,0,0,time,0,0,0,held&&wet?'hurt':'idle')
   man.bound()
   man.nodes.Torso.rotation.x-=.11*flinch
   man.head.rotation.x-=.28+.12*flinch
   man.head.rotation.z+=flinch*.09*Math.sin(time*9)
   if(done){
    after+=dt
    mud.finish(Math.min(1,after*2.4))
    man.bow(.46*Math.sin(pi*Math.min(1,after)))
   }
   man.root.updateMatrixWorld()
   if(!bound){mud.bindPose();bound=true}
   // The hose and the cleaning brush use the same surface intersection.
   // Misses hit the boards/bars instead of bursting in mid-air.
   if(held){
    ray.setFromCamera(pointer,camera)
    const body=ray.intersectObject(man.nodes.Hips,true)[0]
    const contact=body??ray.intersectObject(cell,true)[0]
    if(contact)spot.copy(contact.point)
    else ray.ray.at(4,spot)
    spot.y=Math.max(0,spot.y)
    wet=!!body
    fx('water',.18)
   }
   const target=mask.target()
   guide.visible=!held&&!done&&!!target
   if(target){
    guide.position.lerpVectors(camera.position,target,.79)
    guide.scale.setScalar(.76+.055*Math.sin(time*5))
   }
   const low=T.MathUtils.smoothstep(-pointer.y,.03,.59)
   tool.position.set(.70+.12*low,-.575-.16*low+.008*Math.sin(time*3)-.42*Math.min(1,after*2),.3)
    .unproject(camera).sub(camera.position)
   tool.position.multiplyScalar((1.95-camera.position.z)/tool.position.z).add(camera.position)
   dir.subVectors(spot,tool.position)
   const lift=.063*dir.lengthSq()
   dir.y+=lift
   tool.quaternion.setFromUnitVectors(forward,dir.normalize())
   tip.copy(tool.position).addScaledVector(dir,.36*tool.scale.z)
   const flowing=spray.frame(tip,spot,lift,held,wet,dirty&&wet,dt,time)
   if(flowing&&wet){
    elapsed+=dt
    const wasDirty=dirty
    dirty=mask.soak(spot,dt)
    if(wasDirty&&!dirty)fx('splash',.17)
    const fraction=Math.max(mask.progress()/.8,elapsed/6)
    progress(Math.min(100,Math.floor(fraction*100)),100)
    if(fraction>=1){
     done=true;held=false
     fx('splash')
     finish('泥冲净了，带弥七回前厅')
    }
   }else dirty=false
  },
  dispose(){
   mud.dispose();mask.texture.dispose()
   prints.dispose();spray.dispose()
   const barrel=tool.children[0] as T.Mesh
   barrel.geometry.dispose()
  }
 }
}
