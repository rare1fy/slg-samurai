import * as T from 'three'
import {group} from './kit'
import type {Person} from './people'
import type {Pursuit} from '../pursuit'
import {Carpenter,wood,beam,ink,paper,red,gold,sides,ease,clamp} from './edo-scenes/joinery'
import type {Vec} from './edo-scenes/stage'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const forward=v(0,0,1)
const mix=(a:number,b:number,u:number)=>a+(b-a)*u

// A single instanced mesh carries all the strands and weighted corners.
// The same grid opens from the palm, cups the shoulders and settles as
// the runner goes down. It never connects the rider to the fallen runner.
function net(root:T.Group){
 const n=8,lines=2*n*(n+1)
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),lines+4)
 mesh.visible=false // the runner stage starts after the gate sequence
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.name='捕网'
 root.add(mesh)
 const p=Array.from({length:(n+1)**2},()=>v()),tmp=new T.Object3D(),axis=v()
 const at=(i:number,j:number)=>p[i*(n+1)+j]
 const color=new T.Color()
 let index=0
 function line(a:T.Vector3,b:T.Vector3,edge:boolean){
  axis.subVectors(b,a)
  const length=axis.length(),width=edge?.032:.018
  tmp.scale.set(width,width,length+width*.4)
  tmp.quaternion.setFromUnitVectors(forward,axis.normalize())
  tmp.position.lerpVectors(a,b,.5)
  tmp.updateMatrix()
  mesh.setMatrixAt(index,tmp.matrix)
  if(!mesh.userData.dyed)mesh.setColorAt(index,color.setHex(edge?0x75462c:0xffe3a9))
  index++
 }
 function draw(x:number,y:number,z:number,open:number,wrap:number,fall:number,head?:T.Vector3,hips?:T.Vector3){
  mesh.visible=true
  index=0
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
   const a=2*i/n-1,b=2*j/n-1,edge=Math.max(Math.abs(a),Math.abs(b))
   const drop=edge**2*(.32+1.23*wrap-1.02*fall)
   const knot=at(i,j).set(x+a*(.081+open*(.86-.32*wrap+.13*fall)),
    Math.max(.136,y+(.04*b-.095*edge)*(1-open)-open*drop),
    z+b*(.126+open*(.75-.19*wrap+.54*fall)))
   // Raise knots which touch the turning head and the robe. The body's
   // pitch and the lateral roll move the crown away from the feet.
   if(head&&hips){
    const h=1-((knot.x-head.x)/.48)**2-((knot.z-head.z+.19*fall)/.51)**2
    const c=1-((knot.x-hips.x)/.56)**2-((knot.z-hips.z)/.62)**2
    if(h>0)knot.y=Math.max(knot.y,head.y+.535*Math.sqrt(h))
    if(c>0)knot.y=Math.max(knot.y,hips.y+.4*Math.sqrt(c))
   }
   if(i)line(at(i-1,j),at(i,j),j===0||j===n)
   if(j)line(at(i,j-1),at(i,j),i===0||i===n)
  }
  for(const corner of [at(0,0),at(0,n),at(n,0),at(n,n)]){
   tmp.position.copy(corner);tmp.scale.setScalar(.078)
   tmp.updateMatrix();mesh.setMatrixAt(index,tmp.matrix)
   if(!mesh.userData.dyed)mesh.setColorAt(index,color.setHex(ink))
   index++
  }
  mesh.userData.dyed=true
  mesh.instanceMatrix.needsUpdate=true
 }
 return {draw,mesh}
}

export function constable(root:T.Group,hero:Person,run:Pursuit,mob:Person[]){
 const cast=net(root),fallen=[net(root),net(root),net(root)]
 const hand=v(),head=v(),hips=v()
 return (end:number)=>{
  const age=run.time-run.released,take=ease(0,.072,age),extend=take-ease(.24,.68,age)
  const gather=ease(.78,1.31,age)
  hero.nodes.Torso.rotation.y+=.24*extend-.13*gather
  hero.reach('R',v(-.53+.38*extend,.031+.18*extend-.14*end,.126+.52*extend))
  hero.grip.R.getWorldPosition(hand)
  cast.mesh.visible=false
  if(end===0&&age<.32){
   const f=clamp((age-.069)/.251),k=run.target
   const dx=k>=0?run.x(k):.74,dz=k>=0?-run.range(k):-6.4
   cast.draw(mix(hand.x,dx,f),mix(hand.y,k>=0?1.91:.33,f)+3.25*f*(1-f),
    mix(hand.z,dz,f),ease(.02,.77,f),0,0)
  }else if(end===0&&gather>.1)cast.draw(hand.x,hand.y,hand.z,0,0,0)
  else if(end===0&&run.target<0&&age<.78)
   cast.draw(.74,.24,Math.min(-1,-6.4+6.6*(age-.32)),1,0,0)
  for(const item of fallen)item.mesh.visible=false
  let j=0
  for(const actor of mob){
   if(!actor.root.visible)continue
   const t=run.time+end-actor.root.userData.hitAt
   if(t<0||j===fallen.length)continue
   const fall=ease(0,.44,t)
   actor.head.getWorldPosition(head)
   actor.nodes.Hips.getWorldPosition(hips)
   fallen[j++].draw(mix(head.x,hips.x,.37),head.y+.56-.26*fall,
    mix(head.z,hips.z,.13+.3*fall),1,ease(0,.18,t),fall,head,hips)
  }
 }
}

const center=1.48
function racks(road:T.Group,run:Pursuit){
 const b=new Carpenter(721)
 for(const r of run.runners){
  b.at(r.lane,0,-r.lead,-Math.sign(r.lane)*.39,()=>{
   for(const side of sides){
    b.bar(beam,[.41*side,.04,.22],[.41*side,2.18,-.07],.075,true)
    b.bar(wood,[.41*side,.04,-.58],[.41*side,1.19,0],.073,true)
   }
   b.box(beam,0,2.16,0,1.36,.123,.33)
   b.box(red,0,2.23,0,1.45,.06,.36)
   b.box(wood,0,center,0,1.19,1.22,.16)
   b.box(paper,0,center,.092,1.07,1.07,.03)
   for(const [i,radius] of [.482,.374,.26,.145,.078].entries()){
    const z=.126+i*.022
    b.bar(i%2===0?0xc83120:0xffebc3,[0,center,z],[0,center,z+.023],radius)
   }
  })
 }
 b.flush(road,'马场木靶')
}

function arrow(root:T.Group){
 const b=new Carpenter()
 b.bar(gold,[0,0,-.96],[0,0,0],.021)
 b.bar(ink,[0,0,-.05],[0,0,.056],.034)
 b.box(paper,0,0,-.83,.024,.115,.181)
 b.box(red,0,0,-.91,.11,.022,.11)
 return b.flush(root,'矢')
}

export function archer(root:T.Group,road:T.Group,hero:Person,run:Pursuit){
 racks(road,run)
 const b=new Carpenter(),bow=group(root)
 const tips:Vec[]=[[0,-.69,-.22],[0,-.54,-.15],[0,-.29,-.04],[0,0,0],
  [0,.32,-.022],[0,.72,-.11],[0,1.13,-.232],[0,1.3,-.198]]
 for(let i=1;i<tips.length;i++)b.bar(i===1||i===7?gold:beam,tips[i-1],tips[i],.034)
 b.box(red,0,0,0,.081,.253,.073)
 b.flush(bow,'和弓')
 const strings=[0,7].map(i=>{
  b.box(0xffeeca,0,0,.5,.014,.014,1)
  const s=b.flush(bow,'弦');s.position.set(...tips[i]);return s
 })
 const arrowHead=arrow(root),lodged=arrow(road)
 b.box(ink,-.175,.045,-.218,.18,.442,.113,0,-.16)
 b.box(red,-.195,.212,-.218,.2,.054,.127,0,-.16)
 for(let j=0;j<4;j++){
  const x=-.255+j*.044
  b.bar(wood,[x,.22,-.218],[x-.057,.57+j*.031,-.218],.012)
  b.box(paper,x-.056,.51+j*.031,-.218,.031,.124,.06,0,.14)
 }
 const quiver=new T.Group()
 hero.nodes.Torso.add(quiver)
 b.flush(quiver,'箙')
 const aim=v(),palm=v(),nock=v(),axis=v(),start=v(),aimDir=v()
 let fired=-10
 return (stop=0)=>{
  const age=run.time-run.released,k=run.target
  const next=run.runners.findIndex((r,i)=>run.range(i)>1.4&&r.fall===Infinity)
  const target=age<.38?k:next
  const x=target>=0?run.x(target):0
  const z=target>=0?-run.range(target):-11
  const yaw=Math.atan2(-x,Math.max(1.6,-z))*(1-stop)
  const draw=(1-ease(0,.13,age)+ease(.52,1.38,age))*(1-stop)
  hero.nodes.Torso.rotation.y+=yaw-.44
  hero.head.rotation.y+=.32
  hero.reach('L',v(.295+.14*stop,.04+.1*draw-.25*stop,.54-.37*stop))
  hero.reach('R',v(-.279,.01+.22*draw,.27-.3*draw))
  hero.grip.L.getWorldPosition(bow.position)
  hero.grip.R.getWorldPosition(palm)
  aim.set(x,center,z+.24)
  bow.lookAt(aim);bow.rotateZ(-.56+.31*draw-.42*stop)
  nock.set(0,.054,-.21).applyQuaternion(bow.quaternion).add(bow.position).lerp(palm,draw)
  const local=bow.worldToLocal(axis.copy(nock))
  for(const s of strings){
   s.scale.z=s.position.distanceTo(local)
   s.quaternion.setFromUnitVectors(forward,aimDir.subVectors(local,s.position).normalize())
  }
  arrowHead.visible=!stop&&(age<.32||age>.68)
  if(age<.32){
   if(fired!==run.released){
    start.copy(bow.position)
    fired=run.released
   }
   const u=age/.32
   arrowHead.position.lerpVectors(start,aim,u)
   arrowHead.position.y+=.58*u*(1-u)
  }else arrowHead.position.copy(nock).add(axis.subVectors(aim,nock).normalize().multiplyScalar(.96))
  arrowHead.lookAt(aim)
  lodged.visible=age>=.32&&k>=0&&run.range(k)>-4
  if(lodged.visible){
   lodged.position.set(run.x(k),center,-run.runners[k].lead+.24)
   lodged.rotation.y=Math.atan2(run.x(k)*.47,-1.24)
   lodged.rotation.x=.066
  }
 }
}
