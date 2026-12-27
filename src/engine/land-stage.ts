import {fx as fightSound} from '../foley'
import {soundMarks,type SoundMark} from './comic'
import {battlePanels,portraitSpeech,type Speech} from './panels-film'
import {townDefense,siegeSeconds} from './town-defense'
import {outbound,homebound,bridgeHeight,escortRoute} from './escort-route'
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
import {roadside} from './roadside'
import {Carpenter,blue,ink,paper,gold,beam,wood,red,pine,sides,ease,pi} from './edo-scenes/joinery'
import {avenue,meadow,horizon,gate,gateJoint,wallRun,forestEdge} from './edo-scenes/landscape'
import {inn,market,freight,watch,ruin,storehouse,forgeMouth} from './edo-scenes/street'
import {cart,mount,type Key} from './edo-scenes/procession'
import {boarding,escortActing} from './edo-scenes/escort-acting'
import {disembark,stepDown} from './edo-scenes/disembark'
import {cattle} from './cattle'
import type {Pursuit} from '../pursuit'
import {worldStep} from './custody'

export type LandId='heir'|'escort'|'rescue'|'wolf'|'return'|'ranch'|'cart'|'receipt'|'receiptWolf'|'river'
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
  a.set(start.x+.46*Math.cos(time*11),start.y+.43,start.z-.42+.45*Math.sin(time*11))
  a.lerp(end,v);a.y+=3.1*v*(1-v)
  loop.position.copy(a);loop.rotation.set(pi*.5+.41*(1-v),0,time*9)
  loop.scale.setScalar(.71-v*.19)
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

export function landStage(canvas:HTMLCanvasElement,id:LandId,pursuit?:Pursuit){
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
 if(id!=='river'&&id!=='ranch')setting(root,id)
 const speakers:Person[]=[]
 let count=0
 const player=(role:Role)=>{
  const p=new Person(root,role,1,.32*count++)
  speakers.push(p)
  p.root.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent)o.castShadow=true})
  return p
 }
 const hero=player('141')
 const route=id==='escort'||id==='return'||id.startsWith('receipt')
 if(route)scene.fog=new T.Fog(0xd0b794,30,98)
 const voices:Speech[]=[],travel:Speech[]=[],marks:SoundMark[]=[]
 const sfxMarks=soundMarks(canvas)
 const panels=id==='heir'?battlePanels(canvas):undefined
 const tell=id==='escort'?portraitSpeech(canvas):undefined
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
   if(route){
    van.body.position.y+=bridgeHeight(van.body.position.z)
    pony.body.position.y+=bridgeHeight(pony.body.position.z)
   }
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
  marks.push(
   {at:.19,word:'铛!',point:vec(-3.92,1.31,2.4),dx:-5,dy:-14,angle:-28,size:10.8,span:1.06},
   {at:2.72,word:'铿!',point:speakers[3].head,dx:12,dy:5,angle:-24,size:7.35},
   {at:3.57,word:'锵!',point:speakers[2].head,dx:-9,dy:-4,angle:-33,size:8.88},
   {at:11.86,word:'砰!',point:speakers[7].head,dx:-6,dy:12,angle:-24,size:9.2},
   {at:12.54,word:'砰!',point:speakers[8].head,dx:5,dy:13,angle:-36,size:9.7},
   {at:30.52,word:'锵!',point:speakers[0].head,dx:-8,dy:-5,angle:-31,size:9.71},
   {at:32.52,word:'咚!',point:speakers[1].head,dx:9,dy:-6,angle:-24,size:8.04}
  )
  frame=(s,u,t)=>{shot=siege(s,u,t)}
 }else if(id==='escort'||id==='return'){
  const suspect=player(id==='escort'?'133-held':'166-held'),guard=player('132'),aya=player('170')
  const elder=id==='escort'?player('139'):undefined
  voices.push(
   [.99,139,elder?.head,'大场源藏','囚车到了。少主得送去黑壁狱。'],
   [3.83,141,hero.head,'赤松景久','我亲自押送。绫，随我来。'],
   [6.61,170,aya.head,'关口绫','是！前路交给我。'],
   [8.88,141,hero.head,'赤松景久','源藏，镇子交给你了。'],
   [11.41,139,elder?.head,'大场源藏','放心，街坊们都在。'],
   [13.76,133,suspect.head,'朝仓义胤','你们等着，我还会回来！']
  )
  travel.push([3.25,170,aya.head,'关口绫','那条河边，我小时候常去钓鱼。'],[7.1,141,hero.head,'赤松景久','等收回这片地，咱们再去。'])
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
   const boarded=first?0:s==='board'?u:1
   const f=moving?u:end?1:0
   drive(road,f*10)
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
    -3.47-1.05*close+1.28*ease(5.98,6.48,local)+.8*lift+.23*clear+.06*away-2.02*meet)
   const facing=Math.atan2(step.x-hx,step.z-hz)
   hero.pose(hx,hz,first?-1.82:end?3.14-1.62*meet:away?pi:facing,
    t,moving?1:local>5.42&&local<6.58||clear>0&&clear<1||meet>0&&meet<1?.7:0,0,.066+bridgeHeight(hz),'idle',moving?-z:undefined)
   if(first){
    hero.head.rotation.x=.253
    hero.nodes.Torso.rotation.x=.32
    hero.reach('L',vec(-1.89,.997,3.369),root)
   }
   shove(local)
   // Drop back alongside the hinge before the cart stops. Leave the
   // middle of the road clear for the bound man's landing.
   const flank=moving?away-ease(.68,.96,u):0
   const [gx,gz]=rear(-1.31-.31*flank-.36*meet,-2.02*(1-flank)-1.29*meet)
   guard.pose(gx,gz,van.body.rotation.y+1.705*(1-flank),t,moving?1:0,0,.066+bridgeHeight(gz),'idle',moving?-z:undefined)
   aya.pose(-1.93,z-.51,moving?pi:1.89,t,moving?1:0,0,.061+bridgeHeight(z-.51),'idle',moving?-z:undefined)
   hold(end?6:moving&&u>.91?5.13+.32*ease(.91,1,u):local)
   file.visible=!moving&&!end&&!briefing
   if(elder)elder.root.visible=briefing
   if(briefing&&elder){
    const a=s==='claim'?17:u*16.68,k=ease(0,1.46,a),walk=2.6*(1-k)
    const spoken=voices.filter(o=>o[0]<=a),active=spoken[spoken.length-1]
    const station=(p:Person,x:number,z:number,angle:number,move=true)=>{
     p.pose(x,z+(move?walk:0),angle,t,move&&walk>.001?.73:0,0,.07,'idle',2.6-walk)
     if(active?.[2]===p.head)p.reply(a-active[0])
    }
    station(hero,-.94,4.02,-1.85);station(suspect,.31,4.62,-1.68);suspect.bound()
    station(guard,1.53,4.54,-1.65);station(aya,.88,3.04,-1.21)
    station(elder,-2.57,3.62,1.31,false)
    shot=[-.3,1.11,4.83,20.2-1.9*k,51,19+4*k]
    return
   }
   if(moving&&id==='escort'){
    const at=u*16.05
    if(at>=3.25&&at<10.66)(at<7.1?aya:hero).reply(at-(at<7.1?3.25:7.1))
   }
   if(first)shot=[-1,1,2.78,12.7,44,-9]
   else if(s==='board')shot=[-.42,1.12,2.91-.91*side,11.2,39,-12+24*side]
   else if(end)shot=[.18,1.46,z+1.97+1.03*meet,13.3-1.76*meet,36,-16]
   else if(moving){
    const high=ease(.03,.26,u)-ease(.72,.96,u)
    shot=id==='return'?[0,.8,z-.45,26+high*8,57+high*5,2+u*11]:[0,.86,z+.77+high*2.07,16.42+high*16.4,46+high*12,-7+16*u]
   }
   else shot=[.12,.85,z-.27,16.42,54,-7]
   if(first)focus.set(-2.63,.86,3.34)
   else focus.copy(pony.body.position).y=1.04
  }
 }else if(id==='receipt'||id==='receiptWolf'){
  const {van,pony,drive}=caravan(true)
  const envoy=player(id==='receipt'?'123':'124')
  const road=homebound
  const desk=table(root,-2.92,1.77)
  frame=(s,u,t)=>{
   const moving=s==='ride',leaving=s==='dispatch',greeting=s==='greet'||s==='office'
   const f=leaving?0:moving?u:1
   drive(road,7.5*f,0)
   const z=van.body.position.z
   const approach=greeting?ease(.09,.89,u):s==='handoff'?1:0
   const x=van.body.position.x-1.67-approach*.34
   hero.pose(x,z-.218+.94*approach,-.274*approach,t,moving||greeting&&approach<1?1:0,0,.064+bridgeHeight(z),'idle',moving?49+z:undefined)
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
   else if(moving)shot=[-.15,1.4,z+1.09,19.6+12*Math.sin(pi*u),51,164+31*f]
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
  const wolf=player('166-held'),guard=player('139')
  table(root,0,.12,false)
  const sign=group(root,-.385,.805,.208),seal=group(root,-.385,.805,.208)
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
  hero.root.visible=false
  frame=(s,u,t)=>{
   const first=s==='hearing',last=s==='sentence'
   seal.visible=last&&u<.34
   sign.visible=last&&u>=.134
   seal.position.y=.807+1.38*(1-ease(0,.139,u)+ease(.19,.34,u))
   seal.position.x=-.385-.54*ease(.205,.34,u)
   const rise=last?ease(.21,.5,u):0,leave=last?ease(.41,1,u):0
   const d=leave*3.64
   guard.pose(-.56-d,2.85+.16*leave,pi+.63+.93*rise,t,leave>0&&leave<1?1:0,0,.06,'idle',d)
   wolf.pose(.23-d,2.09+.19*leave,pi+1.57*rise,t,leave>0&&leave<1?1:0,0,.06,'idle',d)
   wolf.kneel(.22,1-rise);wolf.bound()
   wolf.bow((first?.57:.17)*(1-rise))
   if(first||s==='testimony'&&u>.44)guard.reply(t)
   if(s==='testimony'&&u<.43)wolf.reply(t)
   shot=first?[0,1.1,1.19,5.05-.94*u,13,181]:last?[-d*.73,1.08,1.51,4.6+2.5*u,18,177]:[-.03,1.14,1.54,4.81,11,181]
   focus.set(0,.82,.08)
  }
 }else if(id==='ranch'){
  const run=pursuit!,road=group(root),jail=group(root),ropeRoot=group(root),rope=lariat(ropeRoot),pony=mount(root,parent=>group(parent),undefined,run.livestock)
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
  for(const z of [-31,-151,-205])b.at(0,0,z,0,()=>gate(b,true))
  for(const z of [-70,-177]){
   b.box(0x488591,0,.032,z,64,.05,13.32)
   for(let i=-16;i<=16;i++)b.box(i%2?beam:wood,0,.079,z+i*.422,6.16,.073,.395)
   for(const d of sides){
    b.box(red,d*2.96,.81,z,.13,.14,14)
    for(let i=-4;i<=4;i++)b.box(red,d*2.96,.51,z+i*1.72,.19,1,.19)
   }
  }
  b.flush(road,'东山驿路')
  for(const d of sides)for(let i=0;i<7;i++)forestEdge(road,d*20,-i*38,38,pi/2,230+i)
  b.box(wood,0,-.075,0,18,.15,32)
  b.box(beam,0,2.5,-11.6,18,5,.3)
  for(let i=-6;i<=6;i++)b.box(wood,i*1.12,1.9,-11.44,1.1,3.7,.07)
  for(const d of sides){
   for(let i=-9;i<=10;i++)b.box(ink,d*2.8,1.15,i*.57,.09,2.3,.08)
   for(const h of [.1,2.36])b.box(beam,d*2.8,h,0,.27,.23,12)
   for(let i=-2;i<=2;i++){
    b.box(beam,d*2.8,1.24,i*3,.21,2.6,.18)
    b.lantern(d*2.48,2.15,i*3,.26)
   }
  }
  b.at(0,0,-6,0,()=>gate(b,true))
  b.flush(jail,'牢门冲突')
  const guards=[player('147'),player('147'),player('147'),player('147')]
  const mob=Array.from({length:7},()=>player('160'))
  const calves=run.livestock?mob.map((_,i)=>cattle(root,i,.84)):[]
  const dust=new BrushFX(root,192)
  hero.root.removeFromParent();pony.trunk.add(hero.root)
  frame=(s,u,t)=>{
   const pre=s==='signal',start=s==='prepare',finish=s==='caught'
   const now=run.time,ride=6.6*now+(finish?u*(2-u)*4.6:0)
   jail.visible=pre;road.visible=pony.body.visible=!pre
   ropeRoot.visible=!pre&&!start&&!finish
   road.position.z=ride
   for(const [i,g] of guards.entries()){
    g.root.visible=pre||start
    if(pre)g.pose(i%2?2.1:-2.1,i<2?-2:1.55,i%2?-1.38:1.38,t,0,.7,.05)
    if(start)g.pose(i%2?2:-2,i<2?-1.36:1.2,pi,t,0,0,.05)
   }
   if(pre){
    for(const [i,r] of mob.entries()){
     const dist=12.8*u
     r.pose((i%3-1)*.91,-1.8-i*1.34+dist,0,t,1,0,.03,'idle',dist)
    }
    shot=[0,1.22,-2+u*4.8,11.4-2*u,22+10*u,9-u*14];return
   }
   pony.move([[0,0,0],[33,0,-217.8]],start||finish?33:now,pi)
   pony.body.position.set(finish?-u*.82:0,.065,0)
   pony.body.rotation.y=pi+(finish?u*.82:0)
   hero.pose(0,-.125,0,t,0,0,.79);hero.sit()
   hero.nodes.Torso.rotation.x+=.186
   const since=now-run.released
   const reach=ease(0,.32,since)-ease(.49,.93,since)
   hero.nodes.Arm_R.rotation.set(-2.67+1.08*reach,0,-.48+.22*Math.cos(t*11)*(1-reach))
   hero.nodes.Forearm_R.rotation.x=-.33
   hero.nodes.Arm_L.rotation.x=-1.02
   dust.begin()
   for(const r of mob)r.root.visible=false
   for(const calf of calves)calf.body.visible=false
   let j=0
   for(const [i,a] of run.runners.entries()){
    const dist=run.range(i)
    if(dist< -6||dist>34)continue
    const r=mob[j++],fall=ease(0,.44,now-a.fall)
    if(run.livestock){
     const calf=calves[j-1]
     calf.body.visible=true
     calf.body.position.set(run.x(i)+(a.lane>0?1:-1)*1.4*fall,.09,-dist)
     calf.body.rotation.y=pi+(a.lane>0?-1:1)*fall
     calf.pose(t,3.66*Math.min(a.fall,now),1-fall)
     continue
    }
    r.root.visible=true
    r.pose(run.x(i)+(a.lane>0?1:-1)*.63*fall,-dist,pi,t,1-fall,.02,.089+.15*fall,'idle',3.66*Math.min(a.fall,now))
    r.rig.rotation.x=1.49*fall;r.rig.rotation.z=.36*fall
    if(fall>0&&now-a.fall<.65)dust.dust(run.x(i),.15,-dist,fall,1.1)
   }
   for(let i=0;i<3;i++)dust.dust(i%2?.19:-.19,.17,.7+i*.35,(t*3+i*.33)%1,.54)
   dust.end()
   if(ropeRoot.visible){
    const hand=hero.grip.R.getWorldPosition(vec()),k=run.target
    rope(hand,k>=0?vec(run.x(k),1.03,-run.range(k)):vec(.08,.11,-6.8),reach,t)
   }
   shot=start?[0,1.32,-.27,11.5,18+9*u,115-115*u]:
    finish?[-.28,1.2,-.7,10.8,26,48*u]:[0,1,-2.33,10.62,30,0]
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
 const roof=route?root.getObjectByName('route-gate'):undefined
 const bubbles=id==='heir'?siegeBubbles(canvas,speakers):headBubbles(canvas,streetCues(id),i=>speakers[i],16)
 const crowd=canvas.parentElement&&(id==='escort'||id==='return')?roadside(root,canvas,id):undefined
 let w=0,h=0
 const aim=vec(),position=vec(),pt=vec()
 return {
  draw(step:string,u:number,time:number,phase:number,choice:string,dt:number,target:HTMLElement,age:number){
   if(canvas.clientWidth!==w||canvas.clientHeight!==h){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    renderer.setSize(w,h,false)
    const aspect=w/h,ref=824/1464
    camera.fov=aspect<ref?2*Math.atan(Math.tan(37.85*pi/360)*ref/aspect)*180/pi:37.85
    camera.aspect=aspect;camera.updateProjectionMatrix()
   }
   frame(step,u,time,phase,choice)
   crowd?.pose(u*10,step==='inbound'&&u<.2)
   fx.forEach(f=>f.update(time))
   const [x,y,z,r,pitch,yaw]=shot
   if(roof)roof.visible=z>-2.4||z< -17.3
   const a=pitch*pi/180,d=yaw*pi/180
   at.set(x,y,z)
   eye.set(Math.sin(d)*Math.cos(a),Math.sin(a),Math.cos(d)*Math.cos(a)).multiplyScalar(r).add(at)
   const f=time===0||!position.lengthSq()?1:1-Math.exp(-dt*9)
   aim.lerp(at,f);position.lerp(eye,f)
   camera.position.copy(position);camera.lookAt(aim)
   liveWeather(root,inside?'interior':'frontier',time)
   if(bubbles){
    camera.updateMatrixWorld()
    const at=id==='heir'?siegeSeconds(step,u):age
    panels?.(at)
    sfxMarks.draw(camera,id==='heir'||step==='board'||step==='depart'?marks:[],step==='depart'?2.43+age:at)
    tell?.(camera,age,step==='brief'?voices:step==='inbound'&&age<10.66?travel:[])
    bubbles.draw(camera,id==='heir'&&at>=20.04&&at<28.35?'':step==='sentence'?choice:step,age,w,h)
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
   sfxMarks.dispose();crowd?.dispose();bubbles?.dispose()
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
