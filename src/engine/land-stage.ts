import {fx as fightSound} from '../foley'
import {townDefense} from './town-defense'
import {siegeBubbles} from './siege-bubbles'
import {riverEnding} from './river-ending'
import {liveWeather} from './edo-scenes/weather'
import {daylight} from './edo-scenes/daylight'
import * as T from 'three'
import {group} from './kit'
import {BrushFX} from './brush-fx'
import {fire as flame} from './fire'
import {Person,type Role} from './people'
import {roadside} from './roadside'
import {Carpenter,blue,ink,paper,gold,beam,wood,red,pine,sides,ease,pi} from './edo-scenes/joinery'
import {avenue,meadow,horizon,gate,gateJoint,wallRun,forestEdge} from './edo-scenes/landscape'
import {inn,market,freight,watch,ruin,storehouse,forgeMouth} from './edo-scenes/street'
import {cart,mount,type Key} from './edo-scenes/procession'
import {boarding,escortActing} from './edo-scenes/escort-acting'
import {disembark,stepDown} from './edo-scenes/disembark'
import {worldStep} from './custody'

export type LandId='heir'|'escort'|'rescue'|'wolf'|'return'|'ranch'|'cart'|'receipt'|'receiptWolf'|'river'
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

function table(root:T.Group,x:number,z:number){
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
 b.box(red,-.385,.791,.088,.134,.019,.124)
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
 if(id==='wolf'){court(root);return}
 meadow(root,0,-10,120,131,811)
 const b=new Carpenter(1110)
 horizon(b,0,-12,46)
 const farm=id==='ranch'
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

function lariat(root:T.Group){
 const material=new T.MeshBasicMaterial({color:0xeab35f})
 const loop=new T.Mesh(new T.TorusGeometry(.62,.037,5,42),material)
 const parts=Array.from({length:15},()=>new T.Mesh(new T.BoxGeometry(.033,.033,1),material))
 root.add(loop,...parts)
 const a=vec(),p=vec(),prev=vec()
 return (start:T.Vector3,end:T.Vector3,v:number,time:number)=>{
  a.set(start.x+.91*Math.cos(time*11),start.y+.85,start.z+.91*Math.sin(time*11))
  a.lerp(end,v);a.y+=3.1*v*(1-v)
  loop.position.copy(a);loop.rotation.set(pi*.5+.41*(1-v),0,time*9)
  loop.scale.setScalar(1.16-v*.61)
  prev.copy(start)
  for(const [i,m] of parts.entries()){
   const f=(i+1)/parts.length
   p.copy(start).lerp(a,f)
   p.y-=.78*v*f*(1-f)
   m.position.copy(prev).lerp(p,.5);m.lookAt(p);m.scale.z=prev.distanceTo(p)+.009;prev.copy(p)
  }
 }
}

type Shot=[x:number,y:number,z:number,distance:number,pitch:number,yaw:number]
type Frame=(step:string,u:number,t:number,phase:number,choice:string)=>void

export function landStage(canvas:HTMLCanvasElement,id:LandId){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,id==='heir'?1.5:1.75))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const root=new T.Group(),scene=new T.Scene(),camera=new T.PerspectiveCamera(37.85,1,.08,169)
 const inside=id==='wolf',dusk=id==='heir'||id==='return'||id==='rescue'
 scene.background=new T.Color(dusk?0xbd9e8d:0xc3cfd0)
 scene.fog=new T.Fog(scene.background,14,52)
 const {sun:key,sky}=daylight(scene,1024)
 if(dusk){key.color.setHex(0xffd0a0);sky.intensity=1.24}
 key.position.set(dusk?8:-7,12,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:55})
 key.shadow.bias=-.00019;key.shadow.normalBias=.019;key.shadow.camera.updateProjectionMatrix()
 scene.add(root)
 if(id!=='river')setting(root,id)
 const speakers:Person[]=[]
 let count=0
 const player=(role:Role)=>{
  const p=new Person(root,role,1,.32*count++)
  if(id==='heir')speakers.push(p)
  p.root.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent)o.castShadow=true})
  return p
 }
 const hero=player('141')
 let frame:Frame
 const at=vec(),eye=vec(),focus=vec()
 let shot:Shot=[0,.7,0,11,28,9]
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
  }
  return {van,pony,drive}
 }

 if(id==='river'){
  const flow=riverEnding(root,hero,focus)
  frame=(s,u,t)=>{shot=flow(s,u,t)}
 }else if(id==='heir'){
  scene.background=new T.Color(0x243553)
  scene.fog=new T.Fog(scene.background,30,59)
  sky.intensity=.63;key.intensity=1.79;key.color.setHex(0xa7c2ff)
  const siege=townDefense(root,hero,player,focus,blaze,fightSound)
  frame=(s,u,t)=>{shot=siege(s,u,t)}
 }else if(id==='escort'||id==='return'){
  const suspect=player(id==='escort'?'133-held':'166-held'),guard=player('150')
  const {van,pony,drive}=caravan(true)
  const board=boarding(van)
  const latch=van.hatch.getObjectByName('押车门闩')!
  const strain=escortActing.prisoner(suspect.root,suspect)
  const shove=escortActing.hero(hero.root,hero.nodes),hold=escortActing.guard(guard.root,guard.nodes)
  const file=table(root,-2.63,3.34)
  const road:Key[]=[[0,.28,.23],[1.8,.32,-3.95],[4.2,.39,-9.74]]
  frame=(s,u,t)=>{
   const first=s==='warrant',moving=s==='inbound',end=s==='arrive'
   const boarded=first?0:s==='board'?u:1
   const f=moving?ease(0,1,u):end?1:0
   drive(road,f*4.2)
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
   const [hx,hz]=rear(1.41-1.32*close+1.07*clear+.39*away-.39*meet,
    -3.47-1.05*close+1.28*ease(5.98,6.48,local)+.8*lift+.23*clear+2.21*away-3.71*meet)
   const facing=Math.atan2(step.x-hx,step.z-hz)
   hero.pose(hx,hz,first?-1.82:end?3.14-1.62*meet:away?pi:facing,
    t,moving?1:local>5.42&&local<6.58||clear>0&&clear<1||meet>0&&meet<1?.7:0,0,.066)
   if(first){
    hero.head.rotation.x=.253
    hero.nodes.Torso.rotation.x=.32
    hero.reach('L',vec(-1.89,.997,3.369),root)
   }
   shove(local)
   // Drop back alongside the hinge before the cart stops. Leave the
   // middle of the road clear for the bound man's landing.
   const flank=moving?away-ease(.68,.96,u):0
   const [gx,gz]=rear(-1.31-.31*flank,-2.02*(1-flank))
   guard.pose(gx,gz,van.body.rotation.y+1.705*(1-flank),t,moving?1:0,0,.066)
   hold(end?6:moving&&u>.91?5.13+.32*ease(.91,1,u):local)
   file.visible=!moving&&!end
   if(first)shot=[-.92,1,2.78,11.42,35,-24]
   else if(s==='board')shot=[.26,1.12,2.91-.91*side,11.2,23,-48+29*side]
   else if(end)shot=[.4,1.46,-8.64+1.46*meet,13.1-2.22*meet,31,-19]
   else if(moving)shot=[.34,1,z-.8,27.5,48,-5]
   else shot=[.12,.85,z-1.22,16.42,54,-38]
   if(first)focus.set(-2.63,.86,3.34)
   else focus.copy(pony.body.position).y=1.04
  }
 }else if(id==='receipt'||id==='receiptWolf'){
  const {van,pony,drive}=caravan(true)
  const envoy=player(id==='receipt'?'123':'124')
  const road:Key[]=[[0,.39,-9.74],[1.7,.33,-6.57],[4.5,-.46,1.06]]
  const desk=table(root,-2.92,1.77)
  frame=(s,u,t)=>{
   const moving=s==='ride',leaving=s==='dispatch',greeting=s==='greet'
   const f=leaving?0:moving?ease(0,1,u):1
   drive(road,4.5*f,0)
   const z=van.body.position.z
   const approach=greeting?ease(.09,.89,u):s==='handoff'?1:0
   const x=van.body.position.x-1.67-approach*.34
   hero.pose(x,z-.218,-.274*approach,t,moving||greeting&&approach<1?1:0)
   envoy.pose(-3.33,.876,.44,t)
   if(greeting)envoy.bow(Math.sin(approach*pi))
   if(s==='handoff'){
    const seal=ease(.02,.58,u)-ease(.73,1,u)
    hero.nodes.Torso.rotation.x=.24+.19*seal
    hero.head.rotation.x=.18+.082*seal
    hero.reach('R',vec(-2.728,1.16-.28*seal,1.491),root)
    hero.reach('L',vec(-2.271,1,1.421),root)
    envoy.nodes.Torso.rotation.x=.276
    envoy.head.rotation.x=.12
    envoy.reach('L',vec(-3.084,.876,1.512),root)
   }
   if(leaving)shot=[.05,1.4,z+.45,12.6,32,34]
   else if(moving)shot=[-.15,1.4,z+1.09,16.6,48,-35+44*f]
   else shot=[-2.56,1.08,1.39,10.4,31,-12]
   if(leaving)focus.copy(pony.body.position).y=1.12
   else focus.copy(desk.position).y=.94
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
   hunter.pose(.41-.17*step,.31+1.46*step,-.26,t,step>0&&step<1?.52:0)
   if(!step){hunter.kneel(.47);hunter.bound()}
   const cross=open?1:s==='lift'?ease(.62,1,u):0
   const x=-.94-.51*h+2.35*cross+.57*f
   hero.pose(x,1.863-.258*cross+.27*f,pi-.52*f,t,cross>0&&cross<1?1:0)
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
  const wolf=player('166-held'),guard=player('147')
  table(root,0,.12)
  frame=(s,u,t,_,answer)=>{
   const first=s==='hearing',last=s==='sentence'
   hero.pose(0,-1.23,.2,t,0,0,.292)
   guard.pose(1.74,-.56,-.5,t,0,0,.3)
   wolf.pose(.55,2.11,-2.82,t)
   wolf.sit()
   if(answer!=='track'||!last)wolf.bound()
   if(last&&answer==='confess')wolf.bow(.95*ease(0,.83,u))
   if(first||s==='verdict')hero.reply(t)
   if(s==='testimony'||last&&answer==='track')wolf.reply(t)
   shot=first?[0,1.13,.68,13.22-3.69*u,31,-5]:s==='inspect'?[0,.91,.11,7.35,45,12]:
    s==='verdict'?[.42,1.26,.45,9.04,18,-18]:[.42,.96,1.69,8.1,25,-121]
   focus.set(0,.82,.08)
  }

 }else if(id==='ranch'){
  const runner=player('160'),pony=horse(),ropeRoot=group(root),rope=lariat(ropeRoot)
  const signal=smokeSignal(root)
  const route:Key[]=[[0,-2.1,.23],[3.6,2.52,.23]]
  frame=(s,u,t,phase)=>{
   signal(t)
   const swing=s==='swing',success=s==='caught',miss=s==='miss'
   const cord=success||miss?ease(.04,.57,u):0
   const f=success?phase+.121*ease(0,.8,u):miss?phase+(1-phase)*u:swing?phase:0
   pony.move(route,f*3.6,pi/2)
   if(!swing&&!miss&&(!success||u>=.82))pony.move([[0,pony.body.position.x,.23],[1,pony.body.position.x,.23]],0,pi/2)
   const x=pony.body.position.x
   runner.pose(x,.23,pi/2,t,0,0,1.08)
   runner.sit()
   if(success)runner.bow(.98*cord)
   hero.pose(-.67,2.78,Math.atan2(x+.67,-2.55),t)
   const aim=hero.nodes.Arm_R
   ropeRoot.visible=swing||success||miss
   if(ropeRoot.visible){
    aim.rotation.x=-2.41+.89*cord
    aim.rotation.z=-.29+.27*Math.cos(t*11)*(1-cord)
    hero.nodes.Forearm_R.rotation.x=-.38
    const start=hero.grip.R.getWorldPosition(vec())
    const end=vec(success?x+.52:1.13,success?1.91:.11,success?.23:1.22)
    rope(start,end,cord,t)
   }
   shot=s==='signal'?[-.38,4.26,-19.51,26-7*u,15,6-4*u]:
    success?[x*.51,1,1,13.94,26,-11]:[0,.99,1.32,18.12,27,-4]
   focus.set(-.67,1.2,2.78)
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
 const bubbles=id==='heir'?siegeBubbles(canvas,speakers):undefined
 const crowd=canvas.parentElement&&(id==='escort'||id==='return')?roadside(root,canvas,id):undefined
 let w=0,h=0
 const aim=vec(),position=vec(),pt=vec()
 return {
  draw(step:string,u:number,time:number,phase:number,choice:string,dt:number,target:HTMLElement,age:number){
   if(canvas.clientWidth!==w||canvas.clientHeight!==h){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
   }
   frame(step,u,time,phase,choice)
   crowd?.pose(u*4.2,step==='inbound')
   fx.forEach(f=>f.update(time))
   const [x,y,z,r,pitch,yaw]=shot
   const a=pitch*pi/180,d=yaw*pi/180
   at.set(x,y,z)
   eye.set(Math.sin(d)*Math.cos(a),Math.sin(a),Math.cos(d)*Math.cos(a)).multiplyScalar(r).add(at)
   const f=time===0||!position.lengthSq()?1:1-Math.exp(-dt*9)
   aim.lerp(at,f);position.lerp(eye,f)
   camera.position.copy(position);camera.lookAt(aim)
   liveWeather(root,inside?'interior':'frontier',time)
   if(bubbles){
    camera.updateMatrixWorld()
    bubbles.draw(camera,step,age,w,h)
   }
   renderer.render(scene,camera)
   crowd?.project(camera)
   if(!target.hidden){
    pt.copy(focus).project(camera)
    target.style.left=((1+pt.x)*50)+'%'
    target.style.top=((1-pt.y)*50)+'%'
   }
  },
  dispose(){
   crowd?.dispose();bubbles?.dispose()
   root.traverse(o=>{
    if(o instanceof T.InstancedMesh)o.dispose()
    if(o instanceof T.Mesh&&o.name==='FaceSticker'){
     o.geometry.dispose();o.material.map.dispose();o.material.dispose()
    }
   })
   root.clear();scene.clear();key.shadow.dispose()
   renderer.dispose();renderer.forceContextLoss()
  }
 }
}
