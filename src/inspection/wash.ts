import * as T from 'three'
import {Person} from '../engine/people'
import {bake,box,cyl,group,pi,puff,put,rng,shade,torus} from '../engine/kit'
import {Carpenter,beam,wood,gold,paper,sides} from '../engine/edo-scenes/joinery'
import {fx} from '../foley'
import type {Stage,Activity} from './types'

// A stone drain outside the intake gate. Leave the centre of the wall light
// so the silhouette and the last few flecks are legible on a phone.
function courtyard(root:T.Group){
 const b=new Carpenter(149)
 b.box(0x58565a,0,-.13,0,9,.14,7)
 for(let x=-3;x<=3;x++)for(let z=-3;z<=4;z++){
  b.box(b.pick([0x878d8c,0x9ba29f,0x959b9b]),x*.64,-.039,z*.46,.633,.078,.454)
 }
 for(let i=-8;i<=8;i++)b.box(0x38454b,i*.112,.003,.46,.063,.006,.164)
 b.box(paper,0,1.34,-1.36,8,2.77,.15)
 for(let i=-5;i<=5;i++)b.box(wood,i*.39,.25,-1.23,.383,.52,.088)
 for(const y of [.1,.53,2.22,2.45])b.box(beam,0,y,-1.15,6,.093,.1)
 for(const s of sides){
  b.box(beam,s*.78,1.31,-1.1,.143,2.7,.18)
  b.box(0x514e54,s*.78,.15,-1.1,.197,.3,.227)
  b.box(gold,s*.78,.31,-1.1,.166,.037,.19)
  b.lantern(s*.675,1.75,-.85,.168)
  b.box(0x2e4b64,s*.34,2.052,-1.026,.665,.63,.045)
  b.crest(s*.34,2.026,-.991,.18)
  b.box(paper,s*.34,1.79,-1,.665,.018,.014)
  b.tree(s*.98,-.76,.6,5,0)
 }
 b.flush(root,'南门')
 shade(root,0,-.89,3,.88,.01,.33)
}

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
 bake(g)
 g.scale.setScalar(.78)
 return g
}

function stains(man:Person,paint:T.Material){
 const rand=rng(174)
 function patch(joint:string,x:number,y:number,z:number,size:number,yaw=0){
  const g=group(man.nodes[joint],x,y,z,yaw)
  for(let i=0;i<14;i++){
   const a=2.4*i,r=i<7?.83:1.48+rand()*.28,s=i===0?1:i<7?.34+rand()*.51:.13+rand()*.19
   puff(g,i%4?0x693921:0x784025,i?Math.cos(a)*r*size:0,i?Math.sin(a)*r*size:0,0,size*s,size*s*.88,.013*s)
  }
  puff(g,0x5f3426,size*.27,-size*.92,0,size*.15,size*.86,.008)
  puff(g,0xa75931,-size*.34,size*.29,.013,size*.3,size*.13,.002)
  // A flat wash of colour reads as a stain even when spread over the pleats.
  const mark:T.Mesh=bake(g)
  mark.material=paint
  mark.castShadow=false
  return {g,at:new T.Vector3(),clean:0}
 }
 return [
  patch('Torso',-.104,.25,.17,.082),patch('Torso',.102,.275,.169,.062),
  patch('Arm_L',.105,-.089,.034,.068,pi/2),patch('Arm_R',-.103,-.147,.038,.065,-pi/2),
  patch('Leg_R',.004,-.242,.142,.07),patch('Leg_L',-.005,-.271,.14,.07),
  patch('Shin_R',.016,-.159,.147,.067),patch('Shin_L',-.017,-.106,.147,.065)
 ]
}

// A shallow ballistic arc connects the moving nozzle to the point of impact.
// The spray particles keep their velocity when the player lets go.
function water(root:T.Group){
 const stream=group(root)
 const segments=Array.from({length:10},()=>{
  const jet=cyl(stream,0x5fcde9,0,0,0,.017,1,.018,8)
  const glint=cyl(jet,0xe7ffff,-.013,0,.01,.006,1,.006,6)
  glint.castShadow=jet.castShadow=false
  return {jet,glint}
 })
 const drops=Array.from({length:36},(_,i)=>({
  mesh:puff(root,i%3?0xcbf4fa:0x6cd5eb,0,0,0,.01),v:new T.Vector3(),life:0
 }))
 const a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0)
 const rand=rng(124)
 let next=0,emit=0
 return (start:T.Vector3,end:T.Vector3,on:boolean,dt:number,t:number)=>{
  stream.visible=on
  if(on){
   a.copy(start)
   segments.forEach(({jet,glint},i)=>{
    const u=(i+1)/segments.length
    b.lerpVectors(start,end,u)
    b.y+=.36*u*(1-u)
    jet.position.lerpVectors(a,b,.5)
    jet.scale.x=jet.scale.z=1+.11*Math.sin(39*t-i*1.9)
    jet.scale.y=a.distanceTo(b)+.006
    jet.quaternion.setFromUnitVectors(up,a.subVectors(b,a).normalize())
    glint.visible=Math.sin(t*20-i*1.33)>-.32
    a.copy(b)
   })
   emit+=dt*95
   while(emit>=1){
    const d=drops[next++%drops.length]
    d.mesh.position.copy(end)
    d.mesh.scale.setScalar(.006+rand()*.017)
    d.mesh.scale.y*=1.5
    d.v.set(2.3*rand()-1.15,1.88*rand()-.44,.14+rand()*.63)
    d.life=.16+rand()*.21
    emit--
   }
  }
  for(const d of drops){
   d.mesh.visible=(d.life-=dt)>0&&d.mesh.position.y>.01
   if(!d.mesh.visible)continue
   d.v.y-=7.5*dt
   d.mesh.position.addScaledVector(d.v,dt)
   d.mesh.rotation.z=-Math.atan2(d.v.x,d.v.y)
  }
 }
}

export function wash({root,camera,scene,progress,hint,finish}:Stage):Activity{
 courtyard(root)
 scene.background=new T.Color(0xc4e9ea)
 camera.fov=53
 camera.position.set(0,1.49,2.54)
 camera.lookAt(0,.805,0)
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
 const paint=new T.MeshBasicMaterial({vertexColors:true})
 const man=new Person(root,'149-held'),mud=stains(man,paint),tool=bamboo(root),spray=water(root)
 const guide=group(root)
 torus(guide,0xffcf54,0,0,0,.123,.006).castShadow=false
 torus(guide,0xfffae4,0,0,.001,.134,.003).castShadow=false
 const dir=new T.Vector3(),spot=new T.Vector3(),tip=new T.Vector3(),forward=new T.Vector3(0,0,-1)
 let held=false,done=false,elapsed=0,flinch=0,after=0
 const point=(v:T.Vector3,x:number,y:number,z:number)=>{
  v.set(2*x-1,1-2*y,.3).unproject(camera).sub(camera.position)
  return v.multiplyScalar((z-camera.position.z)/v.z).add(camera.position)
 }
 point(spot,.43,.36,.24)
 hint('按住拖动，冲掉衣裤上的泥')
 progress(0,100)
 return {
  pointer(action,x,y){
   if(done)return
   held=action==='down'||action==='move'
   if(!held)return
   point(spot,x,y,.24)
   if(action==='down')fx('water')
  },
  frame(dt,time){
   const hit=held&&spot.y>.05&&spot.y<1.42&&Math.abs(spot.x)<(spot.y>.68?.46:.34)
   flinch+=((hit?1:0)-flinch)*(1-Math.exp(-11*dt))
   man.pose(0,0,0,time,0,0,0,hit?'hurt':'idle')
   man.bound()
   man.nodes.Torso.rotation.x-=.17*flinch
   man.head.rotation.x-=.28+.12*flinch
   man.head.rotation.z+=flinch*.09*Math.sin(time*9)
   if(done){
    after+=dt
    man.bow(.46*Math.sin(pi*Math.min(1,after)))
   }
   man.root.updateMatrixWorld()
   const target=mud.find(p=>p.clean<1)
   if(hit){elapsed+=dt;fx('water',.18)}
   let washed=0
   for(const patch of mud){
    patch.at.setFromMatrixPosition(patch.g.matrixWorld)
    const d=Math.hypot(spot.x-patch.at.x,spot.y-patch.at.y)
    if(held&&d<.27&&patch.clean<1){
     patch.clean=Math.min(1,patch.clean+dt*3.8*Math.min(1,(.27-d)/.118))
     if(patch.clean===1)fx('splash')
    }
    patch.g.scale.setScalar(done?0:Math.sqrt(1-patch.clean))
    washed+=patch.clean
   }
   guide.visible=!held&&!done&&!!target
   if(target){
    guide.position.lerpVectors(camera.position,target.at,.79)
    guide.scale.setScalar(.76+.055*Math.sin(time*5))
   }
   if(held){
    const fraction=Math.max(washed/(mud.length*.8),elapsed/6)
    progress(Math.min(100,Math.floor(fraction*100)),100)
    if(fraction>=1){
     done=true;held=false
     fx('splash')
     finish('泥已冲净，带弥七入所')
    }
   }
   point(tool.position,.827,.782+.004*Math.sin(time*3)+.22*Math.min(1,after*2),1.95)
   dir.subVectors(spot,tool.position);dir.y+=.36
   tool.quaternion.setFromUnitVectors(forward,dir.normalize())
   tip.copy(tool.position).addScaledVector(dir,.36*tool.scale.z)
   spray(tip,spot,held,dt,time)
  },
  dispose(){
   paint.dispose()
   for(const g of [tool,...mud.map(p=>p.g)])(g.children[0] as T.Mesh).geometry.dispose()
  }
 }
}
