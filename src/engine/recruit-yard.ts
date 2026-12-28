import * as T from 'three'
import {Person,type Role} from './people'
import {mount} from './edo-scenes/procession'
import {ridingField} from '../inspection/range'
import {busts} from '../cast-art'
import {aperture} from '../articulation'
import {expression} from '../expressions'
import {speakFace} from '../../art/edo-cast/face.js'
import type {Callout} from './siege-bubbles'
import type {trialSpeech} from '../trial-speech'
import {GroundedStride} from './grounded-stride'
import {box,group,cyl,puff,torus} from './kit'
import {Carpenter,blue,beam,wood,red,gold,paper,ease,pi} from './edo-scenes/joinery'
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const ink=0x282329
type Take='pay'|'post'|'join'

function street(root:T.Group,live:boolean){
 const b=new Carpenter(82)
 if(!live){
 b.box(0xbda47f,0,-.12,0,40,.22,44)
 for(let i=-4;i<=4;i++){
  b.at(i*5,0,-6.6,0,()=>b.house(4.94,4,3.6+(i%2)*.48,i%2?3:0,i%2?red:blue,true))
  for(let j=0;j<9;j++){
   const x=i*1.12+.56*(j%2)
   b.box(b.pick([0xac9983,0xb3a18b,0xc1ad96]),x,.001,j*.67-2.23,1.098,.024,.645)
  }
 }
 for(const s of [-1,1]){
  b.tree(s*3.2,-2.7,1.36,s===1?0:1)
  b.banner(s*2.48,-1.57,-s*.39,blue,1.3)
  b.fence([s*2.18,0,-1.26],[s*8.9,0,-1.26],6)
  b.tub(s*2.55,0,-.68)
  b.at(s*6.8,0,3.4,-s*pi/2,()=>b.house(9,4,4,3,red,true))
 }
 }
 for(let i=0;i<8;i++)b.box(i%2?0x82503a:0x86553e,0,.53+i*.206,-.24,2.69,.199,.139)
 for(const s of [-1,1]){
  b.box(beam,s*1.36,1.1,-.2,.17,2.35,.24)
  b.box(0x554b47,s*1.36,.177,-.2,.265,.34,.35)
  b.lantern(s*1.12,1.68,.01,.155)
  b.box(wood,0,1.228+s*.846,-.142,2.74,.106,.128)
 }
 b.at(0,0,-.25,0,()=>b.roof(3.51,1.13,2.18,.56,0,true))
 b.flush(root,'奉行所外 · 高札场')
}
function bulletin(root:T.Group){
 const c=document.createElement('canvas');c.width=768;c.height=960
 const g=c.getContext('2d')!,map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 const sheet=new T.Mesh(new T.PlaneGeometry(1.06,1.325,12,28),m)
 const pivot=group(root,0,1.91,-.115)
 pivot.add(sheet);sheet.position.y=-.6625
 const roller=cyl(pivot,beam,0,0,0,.034,1.18);roller.rotation.z=pi/2
 const seal=group(root)
 box(seal,0x884121,0,-.093,0,.179,.234,.056)
 box(seal,gold,0,-.093,.036,.124,.164,.016)
 box(seal,blue,0,-.091,.048,.095,.135,.012)
 torus(seal,gold,0,-.071,.057,.028,.007)
 cyl(seal,0xba271f,0,-.29,0,.012,.16,.032)
 const portrait=new Image();portrait.onload=()=>{drawn=-1};portrait.src=busts[141]
 let drawn=-1
 function paint(u:number){
  const n=Math.floor(u*66)
  if(n===drawn)return
  drawn=n
  const tint=g.createLinearGradient(0,0,640,900)
  tint.addColorStop(0,'#ffefbc');tint.addColorStop(.42,'#ffe7ab');tint.addColorStop(1,'#d69f62')
  g.fillStyle=tint;g.fillRect(0,0,768,960)
  g.strokeStyle='#945532';g.lineWidth=7;g.strokeRect(28,25,712,910);g.lineWidth=2;g.strokeRect(40,37,688,886)
  function text(s:string,y:number,size:number,color='#382122'){
   g.textAlign='center';g.fillStyle=color;g.font='bold '+size+'px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
   g.fillText(s,384,y,640)
  }
  text('招贤榜',185,150,'#651909');g.fillRect(87,213,594,6)
  if(portrait.naturalWidth){
   g.save();g.globalCompositeOperation='multiply';g.filter='sepia(.66)'
   g.drawImage(portrait,179,231,410,442);g.restore()
  }
  text('赤松奉行所',745,78);text('招募骑射好手',819,61);text('只招男丁',890,61)
  g.strokeStyle='#a31d16';g.lineWidth=8;g.strokeRect(603,789,89,89)
  g.fillStyle='#a31d16';g.font='bold 68px "West Gate Kai",KaiTi,STKaiti,SimSun,serif';g.fillText('奉',647,854)
  map.needsUpdate=true
 }
 const pos=sheet.geometry.getAttribute('position')
 return {pivot,seal,draw(length:number,u:number,peel=0){
  paint(u)
  for(let i=0;i<pos.count;i++){
   const f=Math.floor(i/13)/28
   pos.setY(i,.6625-1.325*f*length)
   pos.setZ(i,(.036*(1-length)+peel)*f**3+.014*Math.sin(f*13)*peel)
  }
  pos.needsUpdate=true;roller.position.set(0,-length*1.325,peel)
 },dispose(){portrait.onload=null;sheet.geometry.dispose();m.dispose();map.dispose()}}
}
function chamber(root:T.Group){
 const b=new Carpenter(815)
 for(let k=-6;k<=6;k++)b.box(k%2?wood:0x915e43,0,-.07,k*.66,13,.13,.65)
 for(const x of [-5,-2.06,2.06,5]){
  b.box(beam,x,1.29,-1.37,.17,2.6,.17)
  b.box(blue,x,1.94,-1.24,.95,.74,.071)
  b.crest(x,1.92,-1.18,.22)
 }
 b.box(beam,0,2.6,-1.38,12,.18,.2)
 b.box(paper,0,1.3,-1.49,11,2.62,.11)
 for(let i=-22;i<=22;i++)b.box(wood,.24*i,1.3,-1.42,.026,2.61,.039)
 for(const y of [.31,.86,1.36,1.92,2.47])b.box(beam,0,y,-1.41,11,.046,.051)
 for(const x of [-2.84,2.84]){
  b.box(beam,x,.53,1.4,1.3,.11,2.3)
  for(let i=0;i<5;i++)b.box(i%2?paper:blue,x,.63+i*.06,1.86,.64,.056,.4)
  b.rod(wood,x,.26,1.4,.15,.53)
  b.lantern(x,1.47,-.87,.24)
 }
 b.flush(root,'奉行所 · 结赏')
}
// The generic bubble also drives a legacy open-mouth pose. These actors
// already have a face track, so expose only the two nodes it can follow.
export function recruitAnchor({head,root}:Person){return {head,root}}

type Speech=Pick<ReturnType<typeof trialSpeech>,'actor'|'id'|'elapsed'|'speaking'>
export function recruitYard(root:T.Group,camera:T.PerspectiveCamera,take:Take,actors:Map<number,Person>,calls:Callout[]=[],live=false){
 if(take==='post')street(root,live)
 else if(take==='join')ridingField(root,true)
 else if(!live)chamber(root)
 const bill=bulletin(root)
 const walkers=new Map<Person,GroundedStride>()
 function cast(id:number,role:Role=String(id) as Role,scale=1){
  const p=new Person(root,role,scale,walkers.size*.27)
  actors.set(id,p);walkers.set(p,new GroundedStride(p))
  return p
 }
 const lord=cast(141),old=cast(139),soji=cast(147),aya=cast(170),ronin=cast(137)
 const folks=[cast(301,'farmer',.93),cast(302,'carpenter'),cast(303,'clerk',.91),cast(304,'guard',.96)]
 const purse=group(root)
 puff(purse,0x953d26,0,-.16,0,.155,.146,.127)
 cyl(purse,0xbf6937,0,-.027,0,.12,.086,.046)
 torus(purse,gold,0,-.068,0,.073,.018).rotation.x=pi/2
 torus(purse,gold,0,-.166,.121,.055,.011)
 const horse=mount(root,p=>group(p))
 horse.trunk.add(aya.root)
 const hand=(p:Person,side:'L'|'R')=>p.grip[side].getWorldPosition(v(0,0,0))
 let idle=0
 function frame(t:number,dt:number,speech?:Speech,clock?:Parameters<typeof aperture>[1]){
  idle+=dt
  const speaker=speech?.speaking?speech.actor:undefined,elapsed=speech?.elapsed??0
  const call=!speech&&calls.find(c=>c.step===take&&t>=c.at&&t<c.at+c.span-.17)
  const calling=call?actors.get(call.actor):undefined
  const e=(a:number,b:number)=>ease(a,b,t),pulse=(a:number,b:number,c:number,d:number)=>e(a,b)-e(c,d)
  const pose=(p:Person,x:number,z:number,yaw:number,walk=0,bow=0,glance=0)=>{
   p.pose(x,z,yaw,walk?t:idle,walk,0,0,p===calling?'talk':'idle')
   p.nodes.Torso.rotation.x+=bow;p.head.rotation.y+=glance
   if(speaker===141&&p===lord||speaker===139&&p===old)p.reply(elapsed)
   walkers.get(p)!.update(t)
  }
  const shot=(x:number,y:number,z:number,ax:number,ay:number,az:number)=>{
   camera.position.set(x,y,z);camera.lookAt(ax,ay,az)
   camera.userData.focusDistance=Math.hypot(x-ax,y-ay,z-az)
  }
  const paying=take==='pay',posting=take==='post'
  purse.visible=ronin.root.visible=paying
  bill.pivot.visible=posting
  bill.seal.visible=false
  horse.body.visible=!paying
  aya.root.visible=!paying
  folks.forEach((p,i)=>{
   p.root.visible=false
   const side=i%2?1:-1
   const turn=posting?e(2+i*.11,2.62+i*.11):0
   pose(p,side*(2.23+i*.12+turn*.42),.39+(i>1?1.54:0),-side*(1.18+turn*.55),0,.055*Math.sin(t*2+i),-.24*side*turn)
  })
  if(paying){
   // The knot changes owner only when the two hands meet.
   const pass=e(1.66,2.24),grip=e(1.77,2.24),lift=pulse(2.36,2.88,3.2,3.65),leave=e(3.52,5.72)
   pose(old,-.55,1.56,1.47-2.64*e(4.37,5.12),0,.18*pulse(1.6,2.21,2.5,3.15))
   pose(ronin,.57+(live?-.61:5.2)*leave,1.56+(live?4.39:2.9)*leave,-1.49+(live?1.36:2.61)*e(3.08,3.83),leave>0&&leave<1?1:0,.16*pulse(1.7,2.32,2.48,2.89),.2*lift)
   pose(lord,live?-1.38:-1.51,.51,.99-.16*e(4.2,5),0,0,-.12*e(4.45,5.23))
   pose(soji,live?1.33:1.62,.67,-.86,0,0,-.4*e(3.54,4.44))
   const knot=v(.008,1.14,1.87)
   old.reach('R',v(-.43,.87,1.98).lerp(knot,pass-e(2.42,3.01)),root)
   ronin.reach('L',v(.39,.86,1.97).lerp(knot,grip),root)
   if(t>=2.26)ronin.reach('L',v(.314,.79+.58*lift+.35*(1-e(2.3,2.72)),.55-.28*e(2.3,2.72)+.13*lift),ronin.root)
   purse.position.copy(t<2.26?hand(old,'R'):hand(ronin,'L'))
   purse.rotation.z=.31*Math.sin(t*12)*lift+.54*Math.sin(t*16)*Math.sin(pi*leave)
   lord.reach('L',v(.31,.73+.5*e(6.58,7.12),.13+.42*e(6.58,7.12)),lord.root)
   if(live)shot(-.07,8.52,7.19,-.03,.83,1.27)
   else shot(-.15,6.92,8.79,-.28,1,.98)
   return
  }
  const trot=posting?e(1.43,3.63):0,turn=posting?e(7.35,8.64):0,depart=posting?e(8.08,10.03):0
  const dist=6.2*trot+5.34*depart
  const yaw=posting?(-2.17+3.81*turn):-1.05
  const x=posting?.59+5.1*(1-trot)+5.27*depart:-1.74
  const z=posting?3.07+3.43*(1-trot)-.46*depart:8.16
  horse.body.position.set(x,.031,z);horse.body.rotation.y=yaw
  const gait=posting?pulse(1.43,1.87,3.32,3.63)+pulse(8.08,8.48,9.76,10.03):0
  const phase=dist/2.11
  const bounce=.034*Math.sin(4*pi*phase)*gait
  horse.trunk.position.y=bounce+.011*Math.sin(3.8*idle)
  for(const {s,d,hip,shin} of horse.legs){
   const u=(phase+(s*d<0?.5:0)+d*.04+1)%1,f=Math.max(0,(u-.32)/.68)
   const dz=(u<.32?(.16-u)*2.11:-.338*Math.cos(pi*f))*gait
   hip.position.y=.918-.113*gait+bounce
   const dy=hip.position.y-.07-.18*Math.sin(pi*f)**2*gait
   const knee=d*Math.acos(T.MathUtils.clamp((dz*dz+dy*dy-.456**2-.397**2)/(.912*.397),-1,1))
   hip.rotation.x=-Math.atan2(dz,dy)-Math.atan2(.397*Math.sin(knee),.456+.397*Math.cos(knee))
   shin.rotation.x=knee
  }
  horse.breathe(idle,gait,phase)
  aya.pose(0,-.144,0,idle,0,0,.554,aya===calling?'talk':'idle')
  aya.nodes.Hips.position.set(0,.765,0)
  for(const id of ['L','R'] as const){
   const s=id==='L'?1:-1
   aya.nodes['Leg_'+id].rotation.set(-.84,0,s*.56,'ZXY')
   aya.reach(id,v(s*.18,1.51,.29),horse.trunk)
  }
  aya.head.rotation.y=posting?-.17*(1-turn):-.39
  aya.head.rotation.x=.11+.2*pulse(2.58,2.97,3.07,3.49)
  if(speaker===170){
   aya.head.rotation.x+=.093*Math.sin(elapsed*5.8)
   aya.head.rotation.y-=.081*Math.sin(elapsed*3.1)
  }
  soji.root.visible=false
  if(posting){
   bill.draw(1,0)
   const pull=e(.28,1.94)
   pose(old,-1.11,.67,.76,0,.21*pulse(4.68,5.23,5.68,6.03))
   pose(lord,-1.91,.79,.83)
   shot(-4.64*pull,1.24+7.22*pull,2.84+8.04*pull,-.58*pull,1.24-.55*pull-1.85*e(1.66,3.57),-.09+2.52*pull)
  }else{
   pose(old,-5.14,7.03,1.21,0,.19*pulse(4.45,5.04,5.53,6))
   pose(lord,-5.12,8.79,1.88,0,.18*pulse(.5,.94,1.34,1.67))
   const salute=pulse(.98,1.45,2.42,2.88)+e(4.48,5.11)
   lord.reach('R',v(-.28,.82+.57*salute,.16+.29*salute),lord.root)
   shot(-12.62,8.77,13.59,-4.22,.14,8.02)
  }
  // Poses run on the scene clock, which can stop while the voice continues.
  // Keep the expression until the player dismisses the line, even in silence.
  if(speech){
   const actor=actors.get(speech.actor)
   const mood=actor===aya?expression('aya',speech.id):undefined
   const jaw=speech.speaking?aperture(speech.id,clock):0
   if(actor)speakFace(actor.head,mood??'talk',idle+actor.phase,jaw)
  }
 }
 return {frame,dispose:bill.dispose}
}
