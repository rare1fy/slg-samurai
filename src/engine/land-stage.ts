import {fx as fightSound} from '../foley'
import {drawWarm,releaseWarm} from './warm-render'
import {mobile,sizeScene,adjustScene} from './frame-budget'
import {soundMarks,type SoundMark} from './comic'
import {battlePanels,portraitSpeech,type Speech} from './panels-film'
import {townDefense,siegeSeconds} from './town-defense'
import {outbound,homebound,bridgeHeight,escortRoute,escortTrail} from './escort-route'
import {streetCues} from '../street-cues'
import {headBubbles,siegeBubbles} from './siege-bubbles'
import {riverEnding} from './river-ending'
import {liveWeather} from './edo-scenes/weather'
import {daylight} from './edo-scenes/daylight'
import * as T from 'three'
import {group} from './kit'
import {BrushFX} from './brush-fx'
import {fire as flame} from './fire'
import {Person,type Role} from './people'
import {reachHand} from '../inspection/hands'
import {roadside} from './roadside'
import {Carpenter,blue,ink,paper,gold,beam,wood,red,pine,sides,ease,pi} from './edo-scenes/joinery'
import {avenue,meadow,horizon,gate,gateJoint,wallRun,forestEdge} from './edo-scenes/landscape'
import {inn,market,freight,watch,ruin,storehouse,forgeMouth} from './edo-scenes/street'
import {cart,mount,type Key} from './edo-scenes/procession'
import {boarding,escortActing} from './edo-scenes/escort-acting'
import {disembark,stepDown} from './edo-scenes/disembark'
import {ranchReturn} from './ranch-return'
import {archer,constable} from './mounted-actions'
import {seated} from './saddle'
import type {Pursuit} from '../pursuit'
import {worldStep} from './custody'
import {axis,cityAt,cityUnit,gateZ,landmarks} from '../city-plan'

export type LandId='heir'|'escort'|'rescue'|'wolf'|'return'|'ranch'|'cart'|'receipt'|'receiptWolf'|'river'
export type LiveTown={root:T.Group,slide:(open:number)=>void,draw:(t:number)=>void}
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

function table(root:T.Group,x:number,z:number,sealed=true){
 const b=new Carpenter(612)
 b.box(wood,0,.63,0,2.24,.14,.91)
 b.box(beam,0,.52,0,2.13,.1,.8)
 for(const s of sides){
  b.box(wood,s*.84,.34,0,.135,.59,.64)
  b.box(gold,s*.84,.1,0,.152,.055,.67)
 }
 b.box(0x3c2930,0,.734,0,1.74,.05,.72)
 b.box(paper,0,.77,0,1.05,.03,.51)
 for(const s of sides)b.bar(wood,[s*.54,.79,-.3],[s*.54,.79,.3],.053)
 for(let i=0;i<7;i++)b.box(ink,.34-.094*i,.788,-.021,.022,.016,i%3===1?.35:.233)
 if(sealed)b.box(red,-.385,.791,.088,.134,.019,.124)
 b.box(ink,.741,.831,0,.22,.14,.31)
 b.rod(red,.741,.939,0,.077,.1)
 return b.flush(group(root,x,0,z),'押状')
}

function court(root:T.Group){
 const b=new Carpenter(818)
 b.box(wood,0,-.17,0,28,.34,30)
 for(let x=-5;x<=5;x++)for(let z=-2;z<=3;z++){
  b.box((x+z)%2===0?0xc7b27f:0xbcab7b,x*2,.018,z*1.76,1.993,.04,1.75)
  b.box(0x3d5049,x*2+.961,.048,z*1.76,.054,.017,1.75)
 }
 b.box(beam,0,.115,-1.98,17,.23,3.37)
 for(let i=-7;i<=7;i++)b.box(i%2?wood:0x91624a,i,.247,-1.98,.99,.053,3.36)
 for(let x=-6;x<=6;x+=2){
  b.box(paper,x,2.16,-3.94,2,4.3,.14)
  for(let i=-4;i<=4;i++)b.box(0x9a6b4a,x+i*.212,2.2,-3.84,.023,3.87,.038)
  for(let j=1;j<16;j++)b.box(0x9a6b4a,x,j*.26,-3.81,2,.02,.04)
  b.box(beam,x+1,2.2,-3.78,.11,4.4,.15)
 }
 b.box(beam,0,3.71,-3.71,14,.34,.45)
 b.box(ink,0,2.37,-3.59,2.43,2.38,.12)
 b.box(blue,0,2.37,-3.515,2.34,2.3,.06)
 b.crest(0,2.47,-3.46,.72,gold)
 for(const s of sides){
  b.box(red,s*2.39,2.16,-2.9,.22,4.32,.28)
  b.box(gold,s*2.39,.49,-2.9,.241,.081,.304)
  b.lantern(1.86*s,2.47,-2.73,.379,red)
  b.box(beam,s*3.97,2,-.12,.21,4,.26)
  b.box(wood,s*4.83,1.4,-.14,1.54,2.8,.125)
  b.banner(s*3.32,-2.17,-.37*s,blue,.64)
 }
 // The reverse angle looks across the prisoner towards the courtyard wall.
 for(const side of [0,1])b.at(side?7.53:0,0,side?2.8:8.12,side?-pi/2:pi,()=>{
  b.box(beam,0,2.49,0,18,5,.24)
  for(let i=-4;i<=4;i++){
   const x=i*2
   b.box(paper,x,2.37,.15,1.91,3.38,.11)
   b.box(wood,x,1.01,.23,1.92,.77,.11)
   for(let j=-3;j<=3;j++)b.box(0x956944,x+j*.256,2.72,.223,.025,2.58,.069)
   for(let j=0;j<10;j++)b.box(0x956944,x,1.49+j*.28,.24,1.89,.025,.055)
  }
  b.box(wood,0,1.4,.26,18,.124,.12)
  b.box(beam,0,3.91,.27,18,.23,.18)
  for(const s of sides)b.lantern(2.65*s,3.31,.53,.39)
 })
 b.flush(root,'白洲')
}

const forge={w:6.81,h:4.22,z:-20.52,scale:.78}
// The street scenes share a town axis. The hall has its own dais and shoji.
function setting(root:T.Group,id:LandId){
 if(id==='escort'||id==='return'||id.startsWith('receipt')){escortRoute(root);return}
 if(id==='wolf'){court(root);return}
 meadow(root,0,-10,120,131,811)
 const b=new Carpenter(1110)
 horizon(b,0,-12,46)
 const farm=id==='ranch'||id==='cart'
 avenue(b,[.45,14],[.45,-27],farm?3.3:7.75,.025)
 avenue(b,[-16,0],[16,0],farm?2.55:5.45,.031)
 if(!farm){
  b.at(.35,0,-8.3,0,()=>gate(b,true))
  for(const s of sides){
   wallRun(b,.35+s*gateJoint,-8.3,.35+s*13.76,-8.3)
   b.at(s*(id==='heir'?8.6:7.15),0,-1.61,-s*pi/2,()=>inn(b,7.35,3.91,s<0?pine:blue),.76)
   b.at(s*(id==='heir'?11.8:8.24),0,id==='heir'?11.6:6.21,-s*1.93,()=>market(b,s<0?red:blue,false),.83)
   b.at(s*(id==='heir'?6.65:5.55),0,id==='heir'?-6.4:-5.95,-.4*s,()=>freight(b),.77)
   b.banner(s*(id==='heir'?5.9:5.15),id==='heir'?-4.6:-4.55,-.5*s,s<0?blue:red,1.15)
   if(id!=='heir')for(let i=0;i<4;i++)b.tub(s*(3.85+.14*(i%2)),.041,-2.5+.62*i,.311)
  }
 }else{
  forestEdge(root,-19,-26,38,0,544)
  b.fence([-8,.06,-2.58],[8,.06,-2.58],10)
  for(const s of sides){
   b.fence([2.43*s,.06,4.72],[12*s,.06,4.72],8)
   b.at(7.83*s,0,-6.7,-s*.42,()=>inn(b,7.13,4.11,s===1?blue:0x886a4c))
   b.banner(3.7*s,-2.7,-1.1*s,red,1)
  }
 }
 for(const s of sides){
  for(let j=0;j<9;j++){
   const x=s*(6.64+b.rnd()*11.6),z=-2.05*j-4
   b.tree(x,z,1.6+b.rnd()*1.3,b.pick([1,0,0,3,4]))
  }
  b.at(6*s,0,-13.31,0,()=>watch(b),.76)
 }
 // Keep the view to the forge clear. Step the damaged street down on its right.
 b.at(-11.73,0,-21.79,.13,()=>market(b,pine,true),.82)
 b.at(-5.97,0,-21.35,.04,()=>storehouse(b),.73)
 b.at(0,0,forge.z,0,()=>inn(b,forge.w,forge.h,0x8a4a3d),forge.scale)
 b.at(5.95,0,-20.12,-.08,()=>ruin(b,6.87),.72)
 b.at(11.87,0,-19.63,-.16,()=>inn(b,6.23,3.58,pine),.77)
 for(let i=0;i<220;i++){
  const x=b.rnd()*9-4.5,z=b.rnd()*15-8
  b.box(b.pick([0xd2b696,0x95826d,0xb69473]),x,.059,z,.1+.16*b.rnd(),.014,.039,pi*b.rnd())
 }
 b.flush(root,'关下街道')
}

// The smith cuts the draught three times. Sample each strand at its
// emission time so the gaps travel up the plume with the breeze.
function smokeSignal(root:T.Group){
 const [x,y,z]=forgeMouth(forge.w,forge.h),k=forge.scale
 const ink=new BrushFX(group(root,k*x,k*y,forge.z+k*z),1024)
 return (t:number)=>{
  ink.begin()
  for(let j=35;j>=0;j--){
   const u=j/36,age=u*2.87,born=t-age
   let flow=1
   for(const stop of [.48,1.38,2.28])flow*=ease(.157,.228,Math.abs(born-stop))
   const a=flow*(1-u*u),h=u*5.32
   const drift=2.17*u*u+.33*u*Math.sin(4*born)+.12*Math.sin(13*u-2*t)+u*.11*Math.cos(23*u+4*t)
   const r=.24+.78*u
   ink.wash(drift,h,0,r*1.26,.26+.37*u,0x292b32,.73*a,born*4,.99)
   ink.wash(drift-.34*r,h+.16*r,.1,r*.76,.23+.42*u,0x81796c,.29*a,6*u+t,.95)
  }
  ink.end()
 }
}

function fire(root:T.Group,x:number,z:number,y:number){
 const body=group(root,x,y,z)
 const fx=new BrushFX(body,512)
 const light=new T.PointLight(0xff8e3c,3.6,5)
 light.position.y=.74;body.add(light)
 return {body,update(time:number){
  fx.begin()
  flame(fx,0,0,0,time,.95,Math.abs(x+z))
  fx.end()
  light.intensity=(3.6+.61*Math.sin(time*8)+.32*Math.sin(time*17.6))*body.scale.x
 }}
}

type Shot=[x:number,y:number,z:number,distance:number,pitch:number,yaw:number]
type Frame=(step:string,u:number,t:number,phase:number,choice:string)=>void

// The escape order in the yard differs from the runner order on the road.
export function capturedRioters(run:Pursuit,mob:readonly Pick<Person,'role'>[]){
 if(run.archery)return []
 return run.runners.flatMap(({fall},i)=>Number.isFinite(fall)?[{fall,role:mob[i].role}]:[])
  .sort((a,b)=>a.fall-b.fall).map(({role})=>Number(role.slice('escape-'.length)))
}

export function landStage(canvas:HTMLCanvasElement,id:LandId,pursuit?:Pursuit,city?:LiveTown){
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile})
 renderer.setPixelRatio(Math.min(devicePixelRatio,id==='heir'?1.5:1.75))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const root=new T.Group(),scene=new T.Scene(),camera=new T.PerspectiveCamera(37.85,1,.08,169)
 const handMeshes:T.BufferGeometry[]=[]
 const inside=id==='wolf',dusk=id==='heir'||id==='return'||id==='rescue'
 const route=id==='escort'||id==='return'||id.startsWith('receipt')
 const usesCity=!!city&&(id==='heir'||route||id==='cart')
 const cityParent=usesCity?city.root.parent:null,cityVisible=usesCity?city.root.visible:false
 const routeEnv=route&&usesCity?new T.Group():undefined
 const outbreakRoot=id==='heir'&&usesCity?new T.Group():undefined
 scene.background=new T.Color(dusk?0xbd9e8d:0xc3cfd0)
 scene.fog=new T.Fog(scene.background,14,52)
 const {sun:key,sky}=daylight(scene,1024)
 if(dusk){key.color.setHex(0xffd0a0);sky.intensity=1.24}
 const sunDir=vec(dusk?8:-7,12,6)
 key.position.copy(sunDir)
 Object.assign(key.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:55})
 key.shadow.bias=-.00019;key.shadow.normalBias=.019;key.shadow.camera.updateProjectionMatrix()
 scene.add(root)
 if(usesCity){
  scene.add(city.root)
  city.root.visible=true
 }
 if(routeEnv){
  scene.add(routeEnv)
  escortRoute(routeEnv)
 }else if(id!=='river'&&id!=='ranch'&&!((id==='heir'||id==='cart')&&usesCity)){
  setting(root,id)
 }
 if(outbreakRoot){
  const [px,pz]=cityAt(axis,gateZ)
  outbreakRoot.position.set(px,0,pz)
  outbreakRoot.scale.setScalar(cityUnit)
  outbreakRoot.visible=false
  scene.add(outbreakRoot)
 }
 const speakers:Person[]=[]
 let count=0
 const player=(role:Role)=>{
  const p=new Person(root,role,1,.32*count++)
  speakers.push(p)
  p.root.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent)o.castShadow=true})
  return p
 }
 const hero=player('141')
 if(route)scene.fog=new T.Fog(0xd0b794,30,98)
 const trail=route?escortTrail(routeEnv??root,id.startsWith('receipt')?1:-1):undefined
 if((route||id==='ranch'||usesCity)&&!key.target.parent)scene.add(key.target)
 const voices:Speech[]=[],travel:Speech[]=[],marks:SoundMark[]=[],alarmMarks:SoundMark[]=[]
 const sfxMarks=soundMarks(renderer)
 const panels=id==='heir'?battlePanels(canvas):undefined
 const tell=id==='escort'?portraitSpeech(canvas):undefined
 let frame:Frame,captured:(()=>number[])|undefined
 const at=vec(),eye=vec(),focus=vec(),atLocal=vec(),eyeLocal=vec()
 let shot:Shot=[0,.7,0,11,28,9]
 let mode:'city'|'route'|'alarm'=(id==='heir'||id==='cart')&&usesCity?'city':'route'
 let activeSpace:T.Object3D=root
 const [westGateX,westGateZ]=landmarks[600]
 const [siegeAnchorX,siegeAnchorZ]=cityAt(westGateX+8.3,westGateZ)
 const [precinctAnchorX,precinctAnchorZ]=cityAt(axis,gateZ+(id.startsWith('receipt')?11.2:17.2))
 function setBackdrop(next:'city'|'route'|'alarm'){
  mode=next
  if(id==='heir'&&usesCity){
   city.root.visible=true
   if(next==='alarm'){
    root.visible=false
    if(outbreakRoot)outbreakRoot.visible=true
    activeSpace=outbreakRoot??root
   }else{
    root.visible=true
    if(outbreakRoot)outbreakRoot.visible=false
    root.position.set(siegeAnchorX,0,siegeAnchorZ)
    root.rotation.y=pi/2
    root.scale.setScalar(cityUnit)
    activeSpace=root
   }
   return
  }
  if(route&&usesCity){
   if(next==='city'){
    city.root.visible=true
    if(routeEnv)routeEnv.visible=false
    root.position.set(precinctAnchorX,0,precinctAnchorZ)
    root.rotation.y=pi
    root.scale.setScalar(cityUnit)
   }else{
    city.root.visible=false
    if(routeEnv)routeEnv.visible=true
    root.position.set(0,0,0)
    root.rotation.y=0
    root.scale.setScalar(1)
   }
   activeSpace=root
   return
  }
  if(id==='cart'&&usesCity){
   city.root.visible=true
   root.position.set(-15.3,0,42.5)
   root.rotation.y=pi/2-.32
   root.scale.setScalar(cityUnit)
   activeSpace=root
   return
  }
  activeSpace=root
 }
 if((id==='heir'||id==='cart')&&usesCity)setBackdrop('city')
 const fx:ReturnType<typeof fire>[]=[]
 const blaze=(x:number,z:number,y=0)=>{
  const flame=fire(root,x,z,y);fx.push(flame);return flame.body
 }
 const horse=()=>mount(root,(parent)=>group(parent))
 function caravan(cage:boolean){
  const van=cart(root,cage),pony=horse()
  const drive=(path:Key[],seconds:number,angle=pi)=>{
   van.move(path,seconds,angle);pony.move(path,seconds,angle)
   pony.body.position.copy(van.body.position)
   pony.body.translateZ(3.1)
   if(route){
    const z=van.body.position.z
    if(mode==='route'){
     key.position.z=6+z
     key.target.position.z=z
     van.body.position.y+=bridgeHeight(z)
     pony.body.position.y+=bridgeHeight(pony.body.position.z)
    }
   }
  }
  return {van,pony,drive}
 }

 if(id==='river'){
  scene.fog=new T.Fog(scene.background,32,92)
  const flow=riverEnding(root,hero,focus,speakers)
  frame=(s,u,t)=>{shot=flow(s,u,t)}
 }else if(id==='heir'){
  scene.background=new T.Color(0x243553)
  scene.fog=new T.Fog(scene.background,30,usesCity?78:59)
  sky.intensity=.63;key.intensity=1.79;key.color.setHex(0xa7c2ff)
  const siege=townDefense(root,hero,player,focus,blaze,fightSound)
  marks.push(
   {at:.19,word:'铛!',point:vec(-3.92,1.31,2.4),dx:-5,dy:-14,angle:-28,size:10.8,span:1.06},
   {at:2.72,word:'铿!',point:speakers[3].head,dx:12,dy:5,angle:-24,size:7.35},
   {at:3.57,word:'锵!',point:speakers[2].head,dx:-9,dy:-4,angle:-33,size:8.88},
   {at:11.86,word:'砰!',point:speakers[7].head,dx:-6,dy:12,angle:-24,size:9.2},
   {at:12.54,word:'砰!',point:speakers[8].head,dx:5,dy:13,angle:-36,size:9.7},
   {at:14.95,word:'锵!',point:speakers[6].head,dx:7,dy:-6,angle:-26,size:8.2},
   {at:18.21,word:'砰!',point:speakers[7].head,dx:-6,dy:9,angle:-22,size:8.8},
   {at:20.32,word:'铿!',point:speakers[4].head,dx:-7,dy:9,angle:-29,size:8.0},
   {at:23.09,word:'砰!',point:speakers[8].head,dx:6,dy:-6,angle:-32,size:9.0},
   {at:25.68,word:'锵!',point:speakers[5].head,dx:-8,dy:-6,angle:-25,size:8.6},
   {at:26.81,word:'砰!',point:speakers[4].head,dx:6,dy:-7,angle:-28,size:9.2},
   {at:30.52,word:'锵!',point:speakers[0].head,dx:-8,dy:-5,angle:-31,size:9.71},
   {at:32.52,word:'咚!',point:speakers[1].head,dx:9,dy:-6,angle:-24,size:8.04}
  )
  // Crisis-source visual prelude on the real Akamatsu Precinct (lots.prison.at):
  // stepping out the door -> firebomb blast on the road shoulder -> rally west toward West Gate.
  let alarmFrame:((u:number,t:number)=>Shot)|undefined
  if(outbreakRoot){
   const castAlarm=(role:Role,phase:number)=>{
    const p=new Person(outbreakRoot,role,1,phase)
    p.root.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent)o.castShadow=true})
    return p
   }
   const lordA=castAlarm('141',0),elderA=castAlarm('139',.4),guardA=castAlarm('132',.8),vetA=castAlarm('138',1.2)
   const blast=new BrushFX(outbreakRoot,1200)
   const bomb=new T.Mesh(new T.DodecahedronGeometry(.26),new T.MeshLambertMaterial({color:0x30292e}))
   outbreakRoot.add(bomb)
   const flashLight=new T.PointLight(0xff8e34,0,12)
   flashLight.position.set(-1.9,1.2,9.1);outbreakRoot.add(flashLight)
   alarmMarks.push({at:1.05,word:'轰!',point:vec(-1.9,1.5,9.1),dx:4,dy:-14,angle:-22,size:12.2,span:.84})
   const stepY=(z:number)=>.086+.95*Math.max(0,Math.min(1,(3.82-z)/2.29))
   alarmFrame=(u,t)=>{
    const age=u*3.4
    city!.slide(ease(0,.42,age)*(1-ease(2.7,3.3,age)))
    const out=ease(.05,.92,age),rush=ease(1.98,3.35,age),flinch=ease(1.05,1.24,age)*(1-ease(1.58,1.88,age))
    const lookWest=ease(1.12,1.48,age)
    // Hero and Genzo step out of the real precinct gate onto the road shoulder, then rally west clear of the planter.
    const hz=1.2+4.5*out+1.55*rush,hx=-.65-6.6*rush
    const hy=stepY(hz)
    lordA.pose(hx,hz,-pi/2*lookWest,t,out>0&&out<1?.68:rush>0?1:0,0,hy,'battle',4.5*out+6.8*rush)
    if(flinch>0){lordA.nodes.Torso.rotation.x+=.34*flinch;lordA.nodes.Head.rotation.y-=.35*flinch}
    const rally=ease(1.75,2.08,age)*(1-ease(2.35,2.75,age))
    if(rally>0){lordA.nodes.Arm_R.rotation.x-=1.45*rally;lordA.nodes.Forearm_R.rotation.x-=.35*rally}
    const ez=1.0+4.05*out,ex=.75-.35*lookWest
    elderA.pose(ex,ez,-pi/2*lookWest,t,out>0&&out<1?.62:0,0,stepY(ez),'hurt',4.05*out)
    if(flinch>0){elderA.nodes.Torso.rotation.x+=.38*flinch;elderA.nodes.Arm_L.rotation.x-=1.1*flinch}
    // Guards rush out from the precinct behind the magistrate to join the defence.
    const g1=ease(1.65,3.3,age),g2=ease(1.82,3.35,age)
    guardA.root.visible=g1>0;vetA.root.visible=g2>0
    if(g1>0){
     const gz=1.1+5.85*Math.min(1,g1*1.4),gx=-.35-5.8*Math.max(0,g1-.28)
     guardA.pose(gx,gz,-pi/2*ease(.22,.45,g1),t,1,0,stepY(gz),'battle',8.4*g1)
    }
    if(g2>0){
     const gz=1.1+6.35*Math.min(1,g2*1.4),gx=.65-5.0*Math.max(0,g2-.3)
     vetA.pose(gx,gz,-pi/2*ease(.24,.48,g2),t,1,0,stepY(gz),'battle',7.8*g2)
    }
    lordA.ground(t);elderA.ground(t);guardA.ground(t);vetA.ground(t)
    // Incendiary bomb arcs in from the west road (West Gate direction) and hits the shoulder at 1.05s.
    blast.begin()
    const inAir=age>=.52&&age<1.05
    bomb.visible=inAir
    if(inAir){
     const f=(age-.52)/.53
     const bx=-13.8+11.9*f,bz=8.6+.5*f,by=2.2*(1-f)+.18*f+3.4*f*(1-f)
     bomb.position.set(bx,by,bz)
     for(let j=0;j<8;j++){
      const a=j/8,g=Math.max(0,f-a*.18)
      const sx=-13.8+11.9*g,sz=8.6+.5*g,sy=2.2*(1-g)+.18*g+3.4*g*(1-g)
      blast.wash(sx,sy,sz,.24*(1-a)+.1,.2*(1-a)+.08,0x4a3d42,.55*(1-a),j+t)
      blast.stroke(sx,sy,sz,-.3,.14,0,.09*(1-a),0xffe98e,0xef6124,1-a)
     }
    }
    const ba=age-1.05
    if(ba>=0){
     const grow=Math.min(1,ba/.42)
     flashLight.intensity=ba<.7?18*(1-ba/.7):3.8+.7*Math.sin(t*11)
     blast.wash(-1.9,.09,9.1,1.9,1.4,0x2c2226,.72,1,0,.22)
     if(ba<.55){
      const sp=Math.sqrt(ba/.55)
      for(let j=0;j<3;j++)blast.arc(-1.9,.14,9.1,.3+2.8*(1-(1-grow)**3),.34*(1-grow),j*2.1,1.8,0xffe09c,1-grow)
      for(let j=0;j<16;j++){
       const ang=j*2.4,l=sp*(1.6+j%4*.45),dx=Math.cos(ang),dz=Math.sin(ang)
       blast.stroke(-1.9+l*dx,.2+sp*(1-sp)*(2.4+j%5),9.1+l*dz,dx*(1-sp),.45*(1-sp),dz*(1-sp),.14*(1-sp),0xffef97,0xec561c,1-sp*sp)
      }
      blast.dust(-1.9,.16,9.1,ba,2.4,2)
     }
     for(const j of [-1,1,0])flame(blast,-1.9+.65*j,.1,9.1+.25*(j?-.7:1),t,j?.8:1.3,j+3,false)
     for(let j=0;j<10;j++){
      const p=(ba*.45+j*.618)%1
      if(ba<p*2.1)continue
      blast.wash(-1.9-2.2*p*p+.6*Math.cos(j*5+p*3),1.4+5.1*p,9.1+.5*Math.sin(j*7+p*2),(.5+1.1*p)*1.2,.5+1.1*p,0x493b40,.7*(1-p*p),j+p*3,.92,.14)
     }
    }else flashLight.intensity=0
    blast.end()
    const shake=ba>=0&&ba<.38?Math.sin(ba*56)*.22*(1-ba/.38):0
    const sweep=ease(1.9,3.35,age)
    return [
     -.6+shake-8.5*sweep,
     1.25+.35*sweep+shake*.3,
     5.8+.8*out+1.4*sweep,
     16.4+4.6*sweep,
     34+6*sweep,
     -22-36*sweep
    ]
   }
  }
  frame=(s,u,t)=>{
   if(s==='alarm'&&alarmFrame){
    setBackdrop('alarm')
    shot=alarmFrame(u,t)
    return
   }
   if(usesCity)setBackdrop('city')
   shot=siege(s,u,t)
  }
 }else if(id==='escort'||id==='return'){
  const suspect=player(id==='escort'?'133-held':'166-held'),guard=player('147-escort'),aya=player('170')
  const elder=id==='escort'?player('139'):undefined
  voices.push(
   [.99,139,elder?.head,'大场源藏','囚车到了。少主得送去黑壁狱。','escort_brief_0'],
   [3.83,141,hero.head,'赤松景久','我亲自押送。绫，随我来。','escort_brief_1'],
   [6.61,170,aya.head,'关口绫','是！前路交给我。','escort_brief_2'],
   [8.88,141,hero.head,'赤松景久','源藏，镇子交给你了。','escort_brief_3'],
   [11.41,139,elder?.head,'大场源藏','放心，街坊们都在。','escort_brief_4'],
   [13.76,133,suspect.head,'朝仓义胤','你们等着，我还会回来！','escort_brief_5']
  )
  travel.push(
   [3.25,170,aya.head,'关口绫','那条河边，我小时候常去钓鱼。','escort_travel_0'],
   [7.1,141,hero.head,'赤松景久','等收回这片地，咱们再去。','escort_travel_1']
  )
  const {van,pony,drive}=caravan(true)
  marks.push({at:2.25,word:'咔哒!',point:van.hatch,dx:0,dy:-13,angle:-26,size:7.6,span:.63})
  const board=boarding(van)
  const latch=van.hatch.getObjectByName('押车门闩')!
  const strain=escortActing.prisoner(suspect.root,suspect)
  const shove=escortActing.hero(hero.root,hero.nodes),hold=escortActing.guard(guard.root,guard.nodes)
  const file=table(root,-2.63,3.34)
  const road=outbound
  frame=(s,u,t)=>{
   const briefing=s==='brief'||s==='claim',first=s==='warrant'||briefing,moving=s==='inbound',end=s==='arrive'
   const inTown=usesCity&&(!moving&&!end||moving&&u<.21)
   if(usesCity)setBackdrop(inTown?'city':'route')
   const boarded=first?0:s==='board'?u:1
   const f=moving?u:end?1:0
   drive(road,f*10)
   trail!(inTown?0:ease(.04,.25,f)-ease(.76,.96,f))
   const z=van.body.position.z
   const local=5.42+3.83*boarded
   const step=end?disembark(van,u):board(local)
   if(end)latch.position.x=1.45-.21*ease(0,.11,u)
   suspect.pose(step.x,step.z,step.yaw,t,0,0,step.y,'hurt')
   suspect.passage(step.step)
   if(end)stepDown(suspect,u)
   else strain(local)
   const side=ease(.53,.87,boarded),meet=end?ease(.07,.94,u):0
   const x=van.body.position.x
   const close=ease(5.42,6.16,local),lift=ease(7.09,7.61,local),clear=ease(7.71,8.29,local)
   const away=moving?ease(0,.36,u):end?1:0
   const rear=(sx:number,sz:number)=>worldStep(x,z,van.body.rotation.y,sx,sz)
   const ready=s==='warrant'&&elder?ease(.02,.69,u):1
   const [hx,hz]=rear(1.41-1.32*close+1.07*clear+.39*away-.39*meet,
    -3.47-1.05*close+1.28*ease(5.98,6.48,local)+.8*lift+.23*clear+.06*away-2.02*meet)
   const facing=Math.atan2(step.x-hx,step.z-hz)
   const groundY=(gz:number)=>inTown?.066:.066+bridgeHeight(gz)
   hero.pose(T.MathUtils.lerp(-.94,hx,ready),T.MathUtils.lerp(4.02,hz,ready),first?-1.82:end?3.14-1.62*meet:away?pi:facing,
    t,moving?1:local>5.42&&local<6.58||clear>0&&clear<1||meet>0&&meet<1?.7:0,0,groundY(hz),'idle',moving?-z:end?2.06*meet:undefined)
   if(first){
    hero.head.rotation.x=.253*ready
    hero.nodes.Torso.rotation.x=.32*ready
    if(ready>.76)hero.reach('L',vec(-1.89,.997,3.369),root)
    if(ready<1){
     suspect.pose(.31*(1-ready)+step.x*ready,4.62*(1-ready)+step.z*ready,-1.68-(pi-1.68)*ready,t,.54,0,step.y,'hurt',.84*ready)
     suspect.bound()
    }
   }
   // The lead and hatch depend on the final shoulder positions. The
   // prisoner has a separate step solver in cart space during transfer.
   if(!briefing){
    hero.ground(t)
    if(first)suspect.ground(t)
    shove(local)
   }
   // Drop back alongside the hinge before the cart stops. Leave the
   // middle of the road clear for the bound man's landing.
   const flank=moving?away-ease(.68,.96,u):0
   const [gx,gz]=rear(-1.31-1.14*flank-.36*meet,-2.02*(1-flank)-1.29*meet)
   const walkIn=s==='warrant'&&elder?ease(0,.97,u):1
   const guardTravel=1.29*meet,ayaTravel=2.68*meet
   const ay=z-.51+ayaTravel
   guard.pose(gx+.2*(1-ready),gz+.97*(1-ready),moving?pi:end?-1.55-.32*meet:-1.65,t,moving?1:ready<1||end&&meet<1?.68:0,0,groundY(gz),'idle',moving?-z:end?guardTravel:ready)
   aya.pose(-1.93+.14*(1-walkIn),ay+2.76*(1-walkIn),moving?pi:walkIn<1?-pi+.063:end?1.89*meet:1.89,t,moving||walkIn<1?1:end&&meet<1?.7:0,0,inTown?.061:.061+bridgeHeight(ay),'idle',moving?-z:end?ayaTravel:walkIn*2.76)
   if(!briefing){
    guard.ground(t);aya.ground(t)
    hold(end?6+3.19*ease(.35,.79,u):moving&&u>.91?5.13+.32*ease(.91,1,u):s==='warrant'?5.13+.29*ready:local)
   }
   file.visible=!moving&&!end&&!briefing
   if(elder)elder.root.visible=briefing
   if(briefing&&elder){
    const a=s==='claim'?17:u*16.68,k=ease(0,1.46,a),walk=2.6*(1-k)
    if(usesCity)city.slide(1-ease(1.1,2.3,a))
    const spoken=voices.filter(o=>o[0]<=a),active=spoken[spoken.length-1]
    const station=(p:Person,x:number,z:number,angle:number,move=true)=>{
     const turn=ease(.52,.99,k)
     const heading=move?-pi+Math.atan2(Math.sin(angle+pi),Math.cos(angle+pi))*turn:angle
     p.pose(x,z+(move?walk:0),heading,t,move&&walk>.001?.73:0,0,.07,'idle',2.6-walk)
     p.ground(t)
     if(active?.[2]===p.head)p.reply(a-active[0])
    }
    station(hero,-.94,4.02,-1.85);station(suspect,.31,4.62,-1.68);suspect.bound()
    station(guard,1.51,3.1,-1.65);station(aya,-1.79,2.36,-.58)
    station(elder,-2.57,3.62,1.31,false)
    // Frame from the wagon side looking toward the real Akamatsu Precinct gate & Keep.
    shot=usesCity?[-.25,1.45,5.1,19.4-1.6*k,36,158-4*k]:[-.3,1.11,4.83,20.2-1.9*k,51,19+4*k]
    return
   }
   if(usesCity)city.slide(0)
   if(moving&&id==='escort'){
    const at=u*16.05
    if(at>=3.25&&at<10.66)(at<7.1?aya:hero).reply(at-(at<7.1?3.25:7.1))
   }
   if(first)shot=[-.64,1,2.78,14.75,44,-6]
   else if(s==='board')shot=[-.42,1.12,2.91-.91*side,11.2,39,-12+24*side]
   else if(end)shot=[-.08,1.27,z+1.76+.96*meet,15.3-1.35*meet,39,-5]
   else if(moving){
    const high=ease(.03,.26,u)-ease(.72,.96,u)
    shot=id==='return'?[0,.8,z-.45,26+high*8,57+high*5,2+u*11]:[0,.86,z+.32+high*.45,16.42+high*17.4,46+high*18,-12+high*(-20+11*u)]
   }
   else shot=[.12,.85,z-.27,16.42,54,-7]
   if(first)focus.set(-2.63,.86,3.34)
   else focus.copy(pony.body.position).y=1.04
  }
 }else if(id==='receipt'||id==='receiptWolf'){
  const {van,pony,drive}=caravan(true)
  const road=homebound
  frame=(s,u,t)=>{
   const moving=s==='ride',leaving=s==='dispatch',enteringOffice=s==='office'
   const f=leaving?0:moving?u:1
   const inTown=usesCity&&(enteringOffice||moving&&u>=.76)
   if(usesCity)setBackdrop(inTown?'city':'route')
   drive(road,7.5*f,0)
   trail!(inTown?0:ease(.04,.25,f)-ease(.76,.96,f))
   const z=van.body.position.z
   const stepIn=enteringOffice?ease(.05,.96,u):0
   if(usesCity)city.slide(enteringOffice?ease(.08,.55,u):0)
   if(enteringOffice){
    // Walk clear of the wagon's flank onto the real Precinct apron toward the open gate.
    const startX=van.body.position.x-1.78
    const curve=ease(.42,1,stepIn)
    const hx=T.MathUtils.lerp(startX,-.45,curve)
    const hz=T.MathUtils.lerp(z-.15,z+4.45,stepIn)
    const yaw=Math.atan2(-.45-startX,2.75)*ease(.38,.82,stepIn)
    hero.pose(hx,hz,yaw,t,stepIn>0&&stepIn<1?.72:0,0,.064,'idle',4.75*stepIn)
   }else{
    const x=van.body.position.x-1.67-.55*(ease(.05,.24,f)-ease(.8,.96,f))
    hero.pose(x,z-.218,0,t,moving?1:0,0,inTown?.064:.064+bridgeHeight(z),'idle',moving?49+z:undefined)
   }
   hero.ground(t)
   if(leaving)shot=[-.75,1.15,z+.1,10.6,38,-14]
   else if(moving)shot=[-.15,1.4,z+1.09,19.6+12*Math.sin(pi*u),52+10*Math.sin(pi*u),211-8*f]
   else shot=[-1.05,1.35,z+3.5,14.5,34,204]
   focus.copy(pony.body.position).y=1.12
  }
 }else if(id==='rescue'){
  const hunter=player('153')
  const door=group(root,-1.41,.1,.8),timber=group(root,0,.04,1.16),b=new Carpenter(42)
  for(let i=0;i<10;i++)b.box(wood,i*.29,.72,0,.095,1.48,.104)
  for(const y of [.08,1.31])b.box(beam,1.31,y,.036,2.79,.141,.12)
  b.box(ink,2.21,.75,.07,.3,.51,.13)
  b.rod(gold,2.19,.76,.179,.105,.27)
  b.flush(door,'禁扉')
  b.box(wood,0,.59,0,3.54,.31,.32,0,-.23)
  for(const k of [-1,1])b.box(ink,1.22*k,.59-.29*k,0,.13,.32,.34,0,-.23)
  b.flush(timber,'坠梁')
  for(const k of sides)b.box(beam,1.47*k,.98,.72,.22,1.92,.27)
  b.box(beam,-1.63,1.024,.917,.397,.191,.471)
  b.box(ink,-1.71,1.024,1.203,.114,.114,.32)
  b.box(beam,0,1.92,.68,3.57,.21,.37)
  b.at(0,0,-2.36,0,()=>b.house(4.11,3.22,2.14,1,pine))
  b.flush(root,'火场')
  const flames=[blaze(-1.37,.72,1.76),blaze(1.38,.74,1.45)]
  const debris=new BrushFX(root,256)
  marks.push(
   {at:.16,word:'嘎!',point:timber,dx:8,dy:-12,angle:-22,size:8.0,span:.62},
   {at:.08,word:'咔哒!',point:door,dx:9,dy:-11,angle:-24,size:7.8,span:.64}
  )
  frame=(s,u,t)=>{
   const intro=s==='fire',open=s==='shackle'||s==='free',f=s==='free'?ease(0,.55,u):0
   const h=open?1:s==='lift'?ease(.13,.72,u):0
   // Raise the right end around the low support. The left end stays planted.
   const angle=1.801*h
   timber.rotation.z=angle
   timber.position.set(-1.71+1.71*Math.cos(angle)+.984*Math.sin(angle),
    1.024+1.71*Math.sin(angle)-.984*Math.cos(angle),1.16)
   door.rotation.y=-1.94*f
   const step=s==='free'?ease(.43,1,u):0
   hunter.pose(.41-.17*step,.31+1.46*step,-.26,t,step>0&&step<1?.52:0,0,0,'idle',1.47*step)
   if(!step){hunter.kneel(.47);hunter.bound()}
   hunter.ground(t)
   const cross=open?1:s==='lift'?ease(.62,1,u):0
   const x=-.94-.51*h+2.35*cross+.57*f
   hero.pose(x,1.863-.258*cross+.27*f,pi-.52*f,t,cross>0&&cross<1?1:f>0&&f<1?.65:0,0,0,'idle',2.36*cross+.63*f)
   if(!open&&cross<.13){
    const heave=Math.sin(pi*h)
    hero.plant(.129,-.156,.557+.17*h,.061,.061)
    hero.nodes.Torso.rotation.x=.417-.35*h-.123*heave
    hero.head.rotation.x=.14-.42*h
    hero.reach('R',vec(-.789-.246*h,.775+.056*h,.191),timber)
    hero.reach('L',vec(-1.216-.096*h,.862+.03*h,.191),timber)
   }else if(open&&f<.24){
    hero.nodes.Torso.rotation.x=.29
    hero.head.rotation.x=.244
    hero.reach('L',vec(2.19,.76,.221),door)
   }
   hero.ground(t)
   debris.begin()
   if(s==='lift')debris.dust(-1.62,.132,1.29,(u-.16)*1.12,.93)
   if(s==='free')debris.dust(.238,.093,1.727,(u-.84)*3.27,.61)
   debris.end()
   for(const fire of flames)fire.scale.setScalar(1-.5*f)
   if(intro)shot=[0,1.26,.15,15.2-5*u,35-14*u,-23+18*u]
   else shot=[.07,1.05,1.03,10.52,24,open?13:-3]
   if(!open)focus.set(-.37,.69,1.19)
   else focus.set(.81,.85,.96)
  }
 }else if(id==='wolf'){
  const wolf=player('166-held'),guard=player('139')
  table(root,0,.12,false)
  const sign=group(root,-.165,.805,.208),seal=group(root,-.165,.805,.208)
  const mark=new Carpenter(641),handle=new Carpenter(642)
  mark.box(red,0,0,0,.17,.011,.16)
  for(const x of [-1,1])mark.box(paper,x*.037,.007,0,.011,.004,.114)
  mark.box(paper,0,.007,0,.111,.005,.009)
  mark.flush(sign,'朱印')
  handle.box(red,0,.031,0,.182,.062,.18)
  handle.box(gold,0,.087,0,.19,.064,.19)
  handle.rod(wood,0,.203,0,.065,.188)
  handle.rod(gold,0,.311,0,.081,.055)
  handle.flush(seal,'奉行印')
  // The seal and writing hand share a transform through contact. The
  // opposite palm rests by the near edge of the warrant.
  const grip=group(seal,0,.387,.017,pi+.32)
  const right=reachHand(grip,.263,'seal')
  right.rotation.x=-pi/2
  const rest=group(root,.223,.855,.04,pi-.41)
  const left=reachHand(rest,.257,'flat')
  left.scale.x*=-1
  left.rotation.x=-pi/2
  handMeshes.push(left.geometry,right.geometry)
  const shoulder=new T.Vector3(-.205,.159,-.017)
  marks.push({at:.395,word:'咚!',point:sign,dx:-10,dy:-12,angle:-24,size:9.2,span:.74})
  hero.root.visible=false
  frame=(s,u,t)=>{
   const first=s==='hearing',last=s==='sentence'
   seal.visible=last&&u<.34
   sign.visible=last&&u>=.134
   seal.position.y=.807+1.38*(1-ease(0,.139,u)+ease(.19,.34,u))
   seal.position.x=-.165-.61*ease(.205,.34,u)
   const rise=last?ease(.19,.45,u):0,leave=last?ease(.46,1,u):0
   const d=leave*3.64
   const cross=ease(.12,.46,u)*Number(last)
   const stride=last?ease(.36,.55,u):0
   guard.pose(-.35-d+1.204*cross,2.69-.03*leave,pi-.69-.82*cross+3.08*stride,t,leave>0&&leave<1||cross>0&&cross<1?.72:0,0,.06,'idle',d+cross*1.204)
   wolf.pose(.23-d,2.09+.19*leave,pi+1.57*rise,t,leave>0&&leave<1?.72:0,0,.06,'idle',d)
   wolf.kneel(.22,1-rise);wolf.bound()
   wolf.ground(t);guard.ground(t)
   wolf.bow((first?.57:.17)*(1-rise))
   if(first||s==='testimony'&&u>.44)guard.reply(t)
   if(s==='testimony'&&u<.43)wolf.reply(t)
   guard.reach('R',shoulder,wolf.nodes.Torso)
   rest.position.y=.855+.003*Math.sin(t*4)
   rest.position.z=.04-.48*leave
   // Stay in front of the hanging crest at z=-3.46 throughout the push
   // and the pullback. A longer lens path crossed the shoji at both ends.
   shot=first?[0,1.1,1.39,4.53-.61*u,13,181]:last?[-d*.958,1.08,1.8+.15*leave,4.16-.17*leave,18,177]:[-.03,1.14,1.54,4.63,11,181]
   focus.set(0,.82,.08)
  }
 }else if(id==='ranch'){
  const run=pursuit!,road=group(root),pony=mount(root,parent=>group(parent),undefined,run.archery)
  const b=new Carpenter(803)
  meadow(road,0,-121,80,290,441)
  avenue(b,[0,12],[0,-258],5.7,.028)
  for(let i=0;i<29;i++){
   const z=8-9*i
   for(const d of sides){
    b.fence([d*3.34,.06,z],[d*3.34,.06,z-8.94],5)
    if(i%4===1)b.at(d*7.6,0,z-3,-d*pi/2,()=>inn(b,6.6,4.65,d===1?pine:blue),.9)
    if(i%3===2)b.banner(d*3.2,z,-.5*d,red,1.14)
    if(i%4===2)for(let n=0;n<3;n++)b.tub(d*(4.17+n%2),.04,z-n,.41)
   }
  }
  const spans=[31,151,231].map(distance=>{
   const lintel=new Carpenter(893+distance)
   b.at(0,0,-distance,0,()=>gate(b,true,lintel))
   const top=lintel.flush(road,'驿路门楼')
   top.position.z=-distance
   const surfaces:T.Material[]=[]
   top.traverse(o=>{
    if(!(o instanceof T.InstancedMesh))return
    const surface=o.material=o.material.clone()
    surface.transparent=true
    surfaces.push(surface)
   })
   return (ride:number)=>{
    const opacity=ease(1.6,4.8,distance-ride)
    top.visible=opacity>0
    for(const surface of surfaces)surface.opacity=opacity
   }
  })
  for(const z of [-70,-177]){
   b.box(0x488591,0,.032,z,64,.05,13.32)
   for(let i=-16;i<=16;i++)b.box(i%2?beam:wood,0,.079,z+i*.422,6.16,.073,.395)
   for(const d of sides){
    b.box(red,d*2.96,.81,z,.13,.14,14)
    for(let i=-4;i<=4;i++)b.box(red,d*2.96,.51,z+i*1.72,.19,1,.19)
   }
  }
  b.flush(road,'东山驿路')
  for(const d of sides)for(let i=0;i<7;i++)forestEdge(road,d*15,-(i+(d>0?1:0))*38,38,-d*pi/2,230+i)
  const home=run.archery?undefined:ranchReturn(root,hero,pony,player)
  if(home)marks.push(
   {at:3.94,word:'砰!',point:vec(1.25,1.35,-11.2),dx:11,dy:-6,angle:-24,size:7.8,span:.62},
   {at:5.71,word:'咚!',point:vec(-1.25,1.35,-11.2),dx:-11,dy:-6,angle:-28,size:8.1,span:.62},
   {at:6.87,word:'砰!',point:vec(.25,1.35,-9.85),dx:12,dy:-10,angle:-26,size:9.2,span:.7}
  )
  // Keep the same body, clothes and face from the gate to the road.
  // The last two runners were already ahead of the group inside the hall.
  const mob=home?run.runners.map((_,i)=>home.fugitives[i]??player(`escape-${i}`)):[]
  if(home)captured=()=>capturedRioters(run,mob)
  const shoot=run.archery?archer(root,road,hero,run):undefined
  const arrest=run.archery?undefined:constable(root,hero,run,mob)
  const dust=new BrushFX(root,192)
  if(!home)pony.trunk.add(hero.root)
  frame=(s,u,t)=>{
   const finish=s==='caught'
   if(home&&s!=='swing'&&!finish){
    road.visible=false
    for(let i=home.fugitives.length;i<mob.length;i++)mob[i].root.visible=false
    shot=home.pose(s,u,t)
    return
   }
   home?.onRoad()
   const now=run.time,brake=finish?ease(0,.79,u):0,coast=finish?u*(2-u)*4.6:0
   const ride=6.6*now+coast
   road.visible=true
   road.position.z=ride
   for(const span of spans)span(ride)
   pony.move([[0,0,0],[33,0,-217.8]],ride/6.6,pi,finish?1-ease(.09,.93,u):1)
   pony.body.position.set(finish?-u*.82:0,.065,0)
   pony.body.rotation.y=pi+brake*.96
   hero.pose(0,0,0,t);seated(hero,true)
   hero.nodes.Torso.rotation.x+=.186
   shoot?.(brake)
   dust.begin()
   for(const r of mob)r.root.visible=false
   if(!run.archery)for(const [i,a] of run.runners.entries()){
    const dist=run.range(i)-coast+(finish&&a.fall===Infinity?u*1.96*3.66:0)
    if(dist< -6||dist>34)continue
    const r=mob[i],fall=ease(0,.44,now+(finish?u*1.96:0)-a.fall)
    r.root.visible=true
    r.root.userData.hitAt=a.fall
    r.pose(run.x(i)+(a.lane>0?1:-1)*.63*fall,-dist,pi,t,1-fall,.02,.089+.15*fall,'idle',3.66*Math.min(a.fall,now+(finish?u*1.96:0)))
    r.rig.rotation.x=1.49*fall;r.rig.rotation.z=.36*fall
    if(fall>0&&now-a.fall<.65)dust.dust(run.x(i),.15,-dist,fall,1.1)
   }
   arrest?.(finish?u*1.96:0)
   if(!run.waiting&&brake<1)for(let i=0;i<3;i++)dust.dust(i%2?.19:-.19,.17,.7+i*.35,(t*3+i*.33)%1,.54*(1-brake))
   dust.end()
   shot=finish?[-.28,1,-2.33,10.8,30,0]:[0,1,-2.33,run.archery?12.78:10.62,30,0]
  }
 }else{
  const {drive,van}=caravan(false),foe=player('126'),witness=player('170')
  const smoke=blaze(2.68,-1.64,.21)
  const b=new Carpenter(280),dummy=group(root,-.11,.047,1.05)
  b.box(wood,0,.72,0,.119,1.39,.121)
  b.box(beam,0,.98,0,1.07,.118,.149)
  b.rod(ink,0,1.38,0,.34,.245,true)
  b.rod(gold,0,1.29,0,.39,.043)
  for(let i=0;i<5;i++){
   b.box(i%2?red:0x582b2d,0,1.17-.126*i,.025,.58+.017*i,.108,.355)
   for(const s of sides)b.box(ink,s*.371,1.17-.116*i,.014,.176,.096,.256,0,s*.31)
  }
  b.flush(dummy,'空甲')
  marks.push({at:1.79,word:'哐!',point:dummy,dx:-12,dy:8,angle:-22,size:8.6,span:.65})
  const road:Key[]=[[0,.26,-1.46],[2.65,.31,-8.12],[4.2,.32,-12.6]]
  frame=(s,u,t)=>{
   const gone=s==='inspect'||s==='reveal',run=s==='escape'
   const f=run?u:gone?1:0
   drive(road,4.2*f)
   const z=van.body.position.z
   foe.pose(van.body.position.x,z-.82,pi,t,0,0,.948);foe.sit()
   hero.pose(-1.27,2.19,2.49,t,0,s==='reveal'?1-u:0)
   witness.pose(1.26,2.69,-2.5,t)
   smoke.scale.setScalar(1+.31*Math.sin(t*1.4))
   dummy.rotation.z=s==='reveal'?-1.51*ease(.18,.56,u):0
   if(s==='reveal')witness.reply(t)
   shot=run?[0,1,z+.21,12.48+f*6.78,33,-29+33*f]:
    gone?[.03,.78,1.37,10.73,36,7]:[0,1,-.57,15.34-3.14*u,34,-27]
   focus.set(-.11,1,1.08)
  }
 }
 const roof=route?(routeEnv??root).getObjectByName('route-gate'):undefined
 const bubbles=id==='heir'?siegeBubbles(canvas,speakers):headBubbles(canvas,streetCues(id),i=>{
  const p=speakers[i]
  // Ranch dialogue uses the actor's timed reply, never a hurt/idle override.
  return id==='ranch'&&p?{root:p.root,head:p.head}:p
 },16)
 const crowd=canvas.parentElement&&(id==='escort'||id==='return')?roadside(root,canvas,id):undefined
 let w=0,h=0,lastMode='',lastStep=''
 const aim=vec(),position=vec(),pt=vec()
 return {
  captured,
  draw(step:string,u:number,time:number,phase:number,choice:string,dt:number,target:HTMLElement,age:number){
   if(canvas.clientWidth!==w||canvas.clientHeight!==h){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    sizeScene(renderer,w,h)
    const aspect=w/h,ref=824/1464
    camera.fov=aspect<ref?2*Math.atan(Math.tan(37.85*pi/360)*ref/aspect)*180/pi:37.85
    camera.aspect=aspect;camera.updateProjectionMatrix()
   }
   if(mobile)adjustScene(renderer,performance.now())
   frame(step,u,time,phase,choice)
   crowd?.pose(u*10,step==='inbound'&&u<.2)
   fx.forEach(f=>f.update(time))
   const [x,y,z,r,pitch,yaw]=shot
   if(roof)roof.visible=id.startsWith('receipt')?z<-15:z>-2.4||z<-17.3
   const onCity=usesCity&&mode!=='route'
   const k=onCity?cityUnit:1
   if(onCity)city.draw(time)
   if(mode!==lastMode){
    camera.near=.08*k;camera.far=(onCity?420:169)*k;camera.updateProjectionMatrix()
    const box=onCity?18*k:11
    Object.assign(key.shadow.camera,{left:-box,right:box,bottom:-box,top:box,near:.2*k,far:(onCity?90:55)*k})
    key.shadow.normalBias=.019*k;key.shadow.camera.updateProjectionMatrix()
    if(scene.fog instanceof T.Fog){
     if(id==='heir'){scene.fog.near=30*k;scene.fog.far=(onCity?96:59)*k}
     else if(route){scene.fog.near=(onCity?45:30)*k;scene.fog.far=(onCity?165:98)*k}
     else if(id==='cart'&&onCity){scene.fog.near=45*k;scene.fog.far=165*k}
    }
   }
   if(id==='ranch'){
    if(scene.fog instanceof T.Fog)scene.fog.near=step==='swing'||step==='caught'?14:24
    key.target.position.z=z
    key.position.z=6+z
   }
   activeSpace.updateMatrixWorld(true)
   const a=pitch*pi/180,d=yaw*pi/180
   atLocal.set(x,y,z)
   eyeLocal.set(Math.sin(d)*Math.cos(a),Math.sin(a),Math.cos(d)*Math.cos(a)).multiplyScalar(r).add(atLocal)
   if(activeSpace===root&&!onCity){
    at.copy(atLocal);eye.copy(eyeLocal)
   }else{
    activeSpace.localToWorld(at.copy(atLocal))
    activeSpace.localToWorld(eye.copy(eyeLocal))
   }
   const cut=mode!==lastMode||step!==lastStep&&(step==='warrant'||step==='order'||lastStep==='alarm')||time===0||!position.lengthSq()||id==='ranch'&&step==='swing'&&age===0
   lastMode=mode;lastStep=step
   const f=cut?1:1-Math.exp(-dt*9)
   aim.lerp(at,f);position.lerp(eye,f)
   camera.position.copy(position);camera.lookAt(aim)
   if(onCity){
    key.target.position.copy(aim)
    key.position.copy(aim).addScaledVector(sunDir,k*1.6)
   }
   liveWeather(root,inside?'interior':'frontier',time)
   if(routeEnv&&routeEnv.visible)liveWeather(routeEnv,'frontier',time)
   if(bubbles){
    camera.updateMatrixWorld()
    const at=id==='heir'?siegeSeconds(step,u):age
    panels?.(step==='alarm'?-10:at)
    tell?.(camera,age,step==='brief'?voices:step==='inbound'&&age<10.66?travel:[])
    bubbles.draw(camera,step==='alarm'?'':id==='heir'&&at>=20.04&&at<28.35?'':step==='sentence'?choice:step,age,w,h)
   }
   drawWarm(renderer,scene,camera,id==='heir'?'night':dusk?'dusk':inside?'indoor':'outdoor',position.distanceTo(aim))
   const activeMarks=step==='alarm'?alarmMarks:
    id==='heir'||step==='board'||step==='depart'||id==='wolf'&&step==='sentence'||id==='ranch'&&step==='signal'||id==='cart'&&step==='reveal'?marks:
    id==='rescue'&&step==='lift'?marks.slice(0,1):id==='rescue'&&step==='free'?marks.slice(1,2):[]
   const markClock=step==='alarm'?age:id==='heir'?siegeSeconds(step,u):step==='depart'?2.43+age:age
   sfxMarks.draw(camera,activeMarks,markClock,activeSpace)
   crowd?.project(camera)
   if(!target.hidden){
    activeSpace.localToWorld(pt.copy(focus)).project(camera)
    target.style.left=((1+pt.x)*50)+'%'
    target.style.top=((1-pt.y)*50)+'%'
   }
  },
  dispose(){
   if(usesCity){
    city.slide(0)
    city.root.visible=cityVisible
    cityParent?.add(city.root)
   }
   sfxMarks.dispose();crowd?.dispose();bubbles?.dispose()
   for(const geometry of handMeshes)geometry.dispose()
   const clean=(g?:T.Group)=>{
    g?.traverse(o=>{
     if(o instanceof T.InstancedMesh)o.dispose()
     if(o instanceof T.Mesh&&o.name==='FaceSticker'){
      o.geometry.dispose();o.material.map.dispose();o.material.dispose()
     }
    })
    g?.clear()
   }
   clean(root);clean(routeEnv);clean(outbreakRoot)
   scene.clear();key.shadow.dispose()
   releaseWarm(renderer);renderer.dispose();renderer.forceContextLoss()
  }
 }
}
