import * as T from 'three'
import {mountAt,disarmAt,arrestAt,bindDoneAt} from './opening-clock'
import {box,cyl,group,put} from '../kit'
import {Carpenter,wood,blue,beam,pine,red,pi,sides,ease,clamp} from './joinery'
import {gate,gateJoint,wallRun,avenue,meadow,horizon,river,cross} from './landscape'
import {inn,storehouse,freight,cameraTrack} from './street'
import {barricade} from './town'
import {shed} from './trades'
import {roadShot,looseAt,hitAt,crashAt,splashAt} from './chase-shot'
import {mount,cart,trail,watchPrisoner,type Key} from './procession'
import {walkSmooth,lerpAngle,smoothHeading} from './opening-motion'
import {worldStep} from '../custody'
import {boarding} from './escort-acting'
import type {Builder} from './stage'

function plaque(root:T.Group,text:string,x:number,y:number,z:number,w:number,h:number){
 const c=document.createElement('canvas');c.width=768;c.height=210
 const a=c.getContext('2d')!
 a.fillStyle='#332321';a.fillRect(0,0,768,210)
 a.strokeStyle='#cea469';a.lineWidth=6;a.strokeRect(9,9,750,192)
 a.fillStyle='#ffdea0';a.textAlign='center';a.textBaseline='middle';a.font='bold 146px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
 a.fillText(text,384,112,702)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 put(root,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map})),x,y,z)
}
function post(root:T.Group,end:boolean){
 const b=new Carpenter(443),z=end?-8:-9.62
 b.at(0,0,z,0,()=>{
  inn(b,11.31,6.68,blue)
  b.box(wood,0,3.805,4.19,3.48,1.04,.239)
  b.at(-8.09,0,.44,0,()=>storehouse(b),.79)
  b.at(8.46,0,.35,0,()=>shed(b,4.43,5.21,3.24))
  for(const s of sides){
   b.lantern(s*2.31,3.78,4.47,.32)
   b.banner(s*5.64,4.43,s*-.31,red,1.06)
   for(let i=0;i<3;i++)b.tub(s*(5.97+.83*i),.076,4.12,.39)
  }
  b.at(-3.64,0,5.14,-1.24,()=>freight(b))
  b.tree(11.6,3.25,1.76,3)
  b.tree(-9.81,4.53,1.67,1)
 })
 plaque(root,'米 倉 屋',0,3.804,z+4.317,3.36,.922)
 // Split the straw and rice into two differently coloured layers. An open
 // scoop and spilt grain beside the doorway mark the point of the robbery.
 for(const [x,front] of [[-2.41,5.49],[3.92,5.76],[5.48,4.92]]){
  for(let i=0;i<3;i++)b.at(x+(i-1)*.88,0,z+front+b.rnd()*.33,0,()=>{
   b.tub(0,.027,0,.421)
   b.ball(0xffefc3,0,.831,0,.379,.124,.379,true)
  })
 }
 for(let i=0;i<40;i++)b.ball(0xffe1a6,-1.81+b.rnd()*1.16,.089,z+6.15+b.rnd()*1.37,.04,.022,.064)
 b.fence([-6,.04,6.72],[-2.39,.04,6.72],4,.91,beam)
 b.fence([-8.04,.04,-1.4],[-8.04,.04,6.72],7,.94,beam)
 b.at(-7.12,0,4.15,.53,()=>freight(b))
 b.flush(root,'城外米铺')
}
function field(b:Carpenter,x:number,z:number){
 b.at(x,0,z,0,()=>{
  b.box(0x826d43,0,.008,0,10.6,.134,6.91)
  b.box(0x695f43,0,.091,0,10.1,.059,6.46)
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
   const h=.39+b.rnd()*.28
   const stubble=b.rnd()<.06||i===-2||i<-2&&j>0
   for(const s of sides)b.rice(i+s*.247,j*.831-.074+.152*b.rnd(),.846,stubble?.12+h*.21:h+.21,.124,stubble)
  }
 })
}
function road(root:T.Group,end=false){
 meadow(root,8,-22,194,201,341)
 const b=new Carpenter(453)
 horizon(b,16,-20,81)
 for(let j=-4;j<4;j++)for(let k=-4;k<4;k++){
  for(let i=0;i<11;i++){
   const x=(j+b.rnd())*17+14,z=(k+b.rnd())*17-25
   if((Math.abs(x)<18&&z>-18&&z<25)||Math.abs(z+11)<5||Math.abs(x-34)<10.6||z>-7&&z<10&&x>0)continue
   b.tree(x,z,1.36+1.43*b.rnd(),b.pick([0,0,3,4,4,3,0]))
  }
  b.flush(root,'山道松林')
 }
 b.box(0x98836b,0,.002,-1.9,23.4,.065,end?26.1:19.7)
 avenue(b,[-1.24,-10],[-1.24,22],10.16,.039)
 avenue(b,[-10,1.68],[11.4,1.68],9.3,.046)
 avenue(b,[9.12,1.79],[34.25,-16],10,.035)
 avenue(b,[22.36,-10.53],[33.72,-24.64],10,.042)
 avenue(b,[34.71,-15.81],[34.71,-57.34],10.39,.033)
 avenue(b,[6,-7.24],[27.56,-11],5.74,.03)
 for(let i=0;i<12;i++){
  const z=-4.28+i*1.1
  for(const x of [-2.59,1.88])b.box(0x97866f,x,.053,z,1.04,.039,1.05)
 }
 // Ground accents follow the bend. No roadside prop crosses the gallop line.
 for(let j=0;j<4;j++){
  const samples=[[0,1.94,10.61,1.94],[10.61,1.94,27.61,-11.4],[27.61,-11.4,34.8,-23],[34.8,-23,34.8,-56]][j]
  const [x,z,x1,z1]=samples
  b.at(x,0,z,Math.atan2(x1-x,z1-z),()=>{
   const len=Math.hypot(x1-x,z1-z)
   for(let i=0;i<len*7;i++){
    const s=b.rnd()<.5?1:-1,f=b.rnd()
    b.box(b.pick([0xb9a289,0xd8ba94,0xc5aa88,0xebdaa8]),s*(.41+f*4.37),.067,len*b.rnd(),.048+.154*f,.014,.054+.26*b.rnd(),b.rnd()*3)
   }
  })
 }
 for(let j=0;j<7;j++){
  const u=18+j*5.19
  b.tree(28.25,-u,1.11+.44*b.rnd(),j%3?0:1)
  if(j%2===0)b.banner(29.75,-u,1.83,j%3?blue:red)
  b.tree(44,-u-1,1.31+b.rnd()*.55,j%2?3:0)
 }
 b.fence([29.43,0,-19.26],[29.43,0,-38.61],11)
 b.fence([39.82,0,-26],[39.82,0,-48],10)
 for(const s of sides){
  b.at(34.8+s*5.04,.04,-53.72,-s*.327,()=>barricade(b),1.17)
  b.at(34.8+s*5.72,.04,-46.16,pi/2+.18*s,()=>barricade(b),1.29)
  b.at(s*6.32,.04,-3.71,s*-.43,()=>barricade(b))
 }
 for(let j=0;j<4;j++)field(b,20,-24.45-7.81*j)
 b.at(34.76,0,-57.62,0,()=>gate(b,false))
 wallRun(b,12.21,-57.62,34.76-gateJoint,-57.62)
 wallRun(b,34.76+gateJoint,-57.62,58.04,-57.62)
 b.at(0,.251,-62.54,0,()=>river(b,120,7.78))
 b.at(34.76,.28,-62.54,0,()=>cross(b,5.71,9.1,.57))
 for(let j=0;j<9;j++){
  const a=2*pi*j/9
  b.ball(0x836044,35.18+Math.cos(a)*1.16,.06,-48.24+Math.sin(a)*1.47,1.06,.119,1.12,true)
 }
 b.ball(0x6b5040,35.27,.106,-48.24,1.995,.144,2.21,true)
 for(let i=0;i<5;i++)b.ball(0xbc9771,35.31+Math.sin(3.1*i)*1.05,.228,-48+i*.218,.25,.014,.066)
 for(let i=0;i<3;i++){
  field(b,12.42+i*11.15,15.41)
  field(b,-16.21,-5.7+7.8*i)
 }
 b.at(19,0,-16.36,.71,()=>shed(b,5.8,4.1,2.97))
 b.flush(root,'城外稻田与关卡')
 post(root,end)
}

// Natural 1.0x pre-mount exchange (9.40s) with full room for all four lines before mountAt,
// followed by realistic gallop pursuit, arrow cut, mud disarm and 2-wrap 3/4 binding.
export {mountAt,disarmAt,arrestAt,bindDoneAt}
export const escortTalk={start:13.85,hold:14.30}

const openingKeys:Key[]=[
 [0,.1,-3.5,22.5,31,14],[1.6,.5,-2.6,16.2,27,13],
 [3.3,.6,-1.7,15.4,27,15],[5.2,.9,-1.4,15.6,28,17],[7.5,1.4,-.5,15.9,30,20],
 [9.4,2.0,.6,16.2,31,22],[10.35,2.4,.7,16.4,32,22],
 [12.1,11.6,-2.5,24.2,35,-12],[13.5,19.4,-7.7,23.2,35,-16],
 [14.8,27.8,-14.2,22.4,35,3],[15.9,32.7,-24.4,20.2,33,20],
 [16.8,33.1,-35.4,16.2,29,11],[17.45,33.8,-40.8,17.8,34,8],
 [18.1,34.1,-44.8,16.0,32,10],[19.0,35.0,-47.2,14.6,29,15],
 [20.1,35.6,-47.5,14.0,28,13],[20.9,35.8,-47.8,11.4,23,13],
 [21.8,35.82,-47.82,10.4,21,17],[25.6,35.84,-47.82,10.8,21,16]
]
// Dismounted horse brakes smoothly to a halt at (33.52,-44.18) outside the 3/4 binding foreground.
const horseKeys:Key[]=[
 [10.35,3.15,2.25],[11.55,9.0,1.15],[12.85,17.2,-4.2],[14.20,25.9,-10.9],
 [15.50,32.2,-21.2],[16.95,33.55,-34.8],[17.65,33.78,-40.58],[18.08,33.65,-43.18],[18.45,33.52,-44.18]
]
// Fugitive runs at genuine human sprint speed (3.2-5.1 m/s; never 0.78 m/s treadmill or 11.3 m/s Bolt).
const banditKeys:Key[]=[
 [0,-.25,-6.15],[.25,-.25,-6.15],[.90,.35,-3.55],[1.80,3.3,-1.65],[3.15,8.8,-.75],
 [5.20,14.5,-3.9],[7.50,19.9,-7.5],[9.40,24.4,-10.6],[11.20,28.8,-14.3],
 [13.00,32.6,-21.6],[15.20,34.2,-32.4],[17.55,34.81,-43.29],
 [17.78,34.97,-44.31],[18.06,35.83,-45.65],[18.54,35.48,-47.96]
]
// Magistrate sprints in at realistic 4.6 m/s (not 9.65 m/s), brakes cleanly before keeper,
// listens through rice_path, then strides briskly to the horse as rice_horse plays.
const run:Key[]=[
 [0,-7.8,2.3],[1.15,-7.8,2.3],[2.82,-.4,-.65],[3.08,.22,-.93],[3.35,.58,-1.11],
 [7.50,.58,-1.11],[8.45,1.35,-.05],[9.40,2.05,.95],
 [9.90,2.78,1.78],[10.35,3.15,2.25]
]
// Smooth dismount (18.45..19.00) and athletic close-in (2.8 m/s) onto east (+X) side of bandit.
const arrest:Key[]=[
 [18.45,33.52,-44.18],[19.00,34.40,-44.50],[20.05,36.35,-46.85],
 [20.50,36.18,-47.46],[21.00,36.20,-47.64],[21.35,36.12,-47.76],
 [23.25,36.12,-47.76],[24.00,36.24,-47.72]
]
const keeperPath:Key[]=[[0,-.5,-6.05],[.55,-.5,-6.05],[1.20,-.38,-3.55],[2.05,.28,-2.35]]

function shopBurst(root:T.Group){
 // Animated doorway noren curtains + wobbling rice tub & fresh spilled rice when bandit bursts out
 const z=-5.42
 const panels=[-0.62,0,0.62].map(x=>{
  const p=group(root,x,2.52,z)
  box(p,blue,0,-.42,0,.56,.82,.04)
  box(p,0xfff3d8,0,-.56,.025,.2,.2,.01)
  return p
 })
 const tub=group(root,-1.15,.03,-4.45)
 cyl(tub,wood,0,.38,0,.38,.76)
 cyl(tub,0xffefc3,0,.74,0,.34,.06)
 const grains=Array.from({length:18},(_,i)=>box(root,i%2?0xfff1c9:0xf2d99d,0,0,0,.05,.025,.055))
 const skid=Array.from({length:10},(_,i)=>box(root,i%2?0xb89f80:0xd1ba97,0,0,0,.1,.08,.12))
 return (t:number)=>{
  // Noren flaps sharply as Yashichi (0.30s) and Hatsu (0.65s) burst through doorway
  const w1=Math.exp(-Math.max(0,t-.30)*3.4)*Math.sin(Math.max(0,t-.30)*17)
  const w2=t>.65?Math.exp(-(t-.65)*3.8)*Math.sin((t-.65)*16)*.72:0
  panels.forEach((p,k)=>{p.rotation.x=-.95*(w1*(k===1?1:.7)+w2*(k===0?1:.6))})
  // Tub wobbles when robber brushes past (0.48..1.65s)
  const wob=t>.48&&t<1.7?Math.exp(-(t-.48)*4.2)*Math.sin((t-.48)*19)*.22:0
  tub.rotation.z=wob;tub.rotation.x=-wob*.45
  const u=clamp((t-.48)/.65)
  grains.forEach((g,i)=>{
   g.visible=u>0&&t<9.8
   const a=i*.9+1.1,r=.32+(.45+i%5*.14)*u
   g.position.set(-1.15+Math.cos(a)*r,.08+u*(1-u)*(.9+.25*(i%3)),-4.45+Math.sin(a)*r)
   g.rotation.set(i+u*5,u*4,0)
  })
  // Brake dust puff as Akamatsu brakes to a halt (2.85..3.50s)
  const sk=clamp((t-2.85)/.55)
  skid.forEach((d,i)=>{
   d.visible=sk>0&&sk<1
   d.position.set(.25+sk*(.55+i*.06),.08+sk*(1-sk)*(.45+(i%3)*.12),-.95+((i%4)-1.5)*.16)
   d.scale.setScalar(1-sk*.85)
  })
 }
}

function disarm(root:T.Group){
 const dust=Array.from({length:32},(_,j)=>box(root,j%2?0x7d5439:0xbb8360,0,0,0,.09,.11,.19,.019))
 const coins=Array.from({length:26},(_,j)=>cyl(root,j%2?0xffcb54:0xe4a239,0,0,0,.084,.029))
 const sparks=Array.from({length:12},()=>box(root,0xffdf88,0,0,0,.04,.035,.31,.017))
 const bag=group(root),b=new Carpenter(109)
 b.ball(0xc59655,0,0,0,.349,.387,.312,true)
 b.rod(beam,0,.311,0,.098,.094)
 b.rod(0xd7ab69,0,.431,0,.14,.18,true)
 b.flush(bag,'钱袋')
 return (t:number,thief:T.Group)=>{
  const {x,z}=thief.position
  const slip=ease(18.10,18.55,t)
  bag.position.set(x-.49-.95*slip,.95+.051*Math.sin(t*18)*(1-slip)-.4*slip,z+.84*slip)
  bag.rotation.z=.25+1.66*slip
  const u=clamp((t-splashAt)/.62)
  dust.forEach((o,i)=>{
   o.visible=u>0&&u<1
   const d=.28+(.87+i%9*.154)*u
   o.position.set(x+d*Math.cos(13*i),.199+u*(1-u)*(2+.58*(i%7)),z+d*Math.sin(13*i));o.rotation.set(i,u*6,u*3)
  })
  coins.forEach((o,i)=>{
   const v=clamp((t-splashAt-.02-(i%7)*.034)/.5)
   o.visible=v>0
   o.position.set(x-1.37+v*(i%5*.36-.81),.43-.15*v+v*(1-v)*(1+i%3),z+.75+v*(i%9*.18-.66))
   o.rotation.x=Math.PI*2*v*(1+i%3)
  })
  const clash=clamp((t-disarmAt)/.28)
  sparks.forEach((o,i)=>{
   o.visible=clash>0&&clash<1
   const a=i*2.4,d=clash*(.84+i%4*.179)
   o.position.set(35.68+Math.cos(a)*d,1.08+Math.sin(a)*d,-47.64)
   o.rotation.set(0,pi/2,a,'ZXY');o.scale.setScalar(1-clash)
  })
 }
}

export const chase:Builder=(root,actor)=>{
 road(root)
 const lens=cameraTrack(openingKeys,[[0,'城外米铺'],[1.8,'呼救'],[mountAt,'备马'],[10.3,'上马'],[12.8,'出村'],
  [15.5,'追及'],[16.18,'引弓'],[looseAt,'放箭'],[hitAt,'断绳'],[crashAt,'惊避'],
  [splashAt,'泥潭'],[19.6,'对峙'],[disarmAt,'十手缴刀'],[arrestAt,'制服弥七'],[21.75,'擒拿']])
 const thief=actor(root,'bandit',0,0,0),hero=actor(root,'hero',0,0,0),keeper=actor(root,'elder',0,0,0)
 const horse=mount(root,actor),fx=disarm(root),burst=shopBurst(root),dust=trail(root,15,0xb58c5e)
 const shot=roadShot(root,hero,thief,horse.body,horseKeys)
 actor(root,'worker',-4.7,.09,1.54,1.21)
 // Keep the gate sentry far off both the arrow sightline and the binding background.
 actor(root,'guard',39.2,.108,-55.8,-.55)
 const frame=(t:number)=>{
  const keepYaw=lerpAngle(1.25,.47,ease(6.9,7.5,t))
  walkSmooth(keeper,keeperPath,t,.079,keepYaw,{startFacing:.1})
  const dodge=ease(17.64,17.92,t)-ease(17.92,18.20,t)
  walkSmooth(thief,banditKeys,t,.068+.147*ease(18.02,18.32,t)+.17*dodge,.72,{startFacing:.1})
  if(t>=17.55){
   const dodgeYaw=pi-.066-.47*dodge-(pi-.72)*ease(18.54,19.12,t)
   thief.rotation.y=lerpAngle(thief.rotation.y,dodgeYaw,ease(17.55,17.72,t))
  }
  thief.userData.fall=ease(18.10,18.42,t)*(1-ease(18.80,19.30,t))
  // 5-phase real contact bind: pin (21.00..21.35), gather (21.35..21.75), 2-wrap tie (21.75..23.05),
  // knot cinch (23.05..23.40), haul-up (23.40..23.95).
  thief.userData.pin=ease(arrestAt,arrestAt+.35,t)*(1-ease(arrestAt+2.40,arrestAt+2.95,t))
  thief.userData.gather=ease(arrestAt+.32,arrestAt+.75,t)
  thief.userData.bindProgress=ease(arrestAt+.75,arrestAt+2.05,t)
  thief.userData.detained=t>=bindDoneAt
  horse.move(horseKeys,t,t<11.0?1.728:-3.012)
  if(t>=10.35&&t<18.45)horse.body.rotation.y=smoothHeading(horseKeys,t,-3.012,.45)
  if(t<10.35){
   const lift=ease(9.90,10.35,t)
   walkSmooth(hero,run,t,.082+.511*lift+.367*Math.sin(pi*lift),1.68,{startFacing:1.25,turnWindow:.45})
   hero.userData.brake=ease(2.85,3.10,t)*(1-ease(3.14,3.45,t))
   hero.userData.hide=t<1.15
   // Face Hatsu while asking & listening to rice_path, turning smoothly to the horse after t=7.30s.
   watchPrisoner(hero,keeper,ease(2.80,3.30,t)-ease(7.25,8.05,t))
   if(t>=9.90)hero.rotation.y=lerpAngle(hero.rotation.y,horse.body.rotation.y,lift)
  }else if(t<18.45){
   hero.userData.hide=false;hero.userData.brake=0
   hero.position.copy(horse.body.position);hero.position.y+=.55+horse.trunk.position.y
   hero.rotation.y=horse.body.rotation.y;hero.userData.motion='ride';hero.userData.clock=undefined
  }else{
   hero.userData.hide=false;hero.userData.brake=0
   const drop=ease(18.45,19.00,t)
   walkSmooth(hero,arrest,t,.094+.47*(1-drop)+.326*Math.sin(pi*drop)+.119*ease(19.20,19.55,t),-1.82,{startFacing:horse.body.rotation.y})
   if(drop<1)hero.rotation.y=lerpAngle(horse.body.rotation.y,hero.rotation.y,drop)
   watchPrisoner(hero,thief,ease(19.10,19.65,t))
  }
  dust(horse.body.position.x,horse.body.position.z,t,t>=10.35&&t<18.40?.82:0)
  burst(t)
  shot(t)
  fx(t,thief)
  return lens.shot(t)
 }
 return {shots:lens.shots,frame,duration:25.6,sky:0xb2c1c5,fog:[3,53],light:[-1,.77,.14]}
}
export const escort:Builder=(root,actor)=>{
 road(root,true)
 const lens=cameraTrack([
  [0,5.2,1.9,19.2,37,26],[1.2,3.4,2.4,17.8,35,6],[2.2,3.0,3.4,16.6,33,-12],
  [3.6,3.5,5.5,16.2,31,-22],[5.33,5.15,9.36,15,29,-32],
  [6.54,6.91,9.53,11.65,24,-43],[7.18,6.91,9.53,11.2,22,-43],
  [7.94,6.74,8.69,11.65,23,-33],[8.97,6.51,8.71,11.76,23,-11],
  [11.4,3.4,5.6,15.8,29,8],[13.85,1.28,3.53,17.19,31,21],
  [14.8,1.28,3.53,17.19,31,21],[16.8,3.8,3.8,24.4,35,21],[19.7,2.48,2.85,27.9,39,21]
 ],[[0,'押回米铺'],[2.08,'牵押'],[5.47,'开闩'],[6.54,'抗拒'],[7.18,'押上囚车'],[8.32,'落锁'],[11.4,'交代案情'],[16.8,'启程']])
 const horse=mount(root,actor),van=cart(root),dray=mount(root,actor,undefined,true)
 const board=boarding(van)
 // Pose the prisoner first. The magistrate's hands follow his moving knots.
 const suspect=actor(root,'prisoner',0,0,0),hero=actor(root,'hero',0,0,0)
 const keeper=actor(root,'elder',.18,.06,-.68,1)
 const vanKeys:Key[]=[[16.8,6.28,7.03],[19.7,5.48,4.37]]
 const rear=(x:number,z:number)=>worldStep(6.28,7.03,-2.849,x,z)
 const [gx,gz]=rear(-1.31,-2.02)
 actor(root,'guard',gx,.066,gz,-1.144)
 // Pure 1.0x walk speeds: horse enters calmly (<=1.9 m/s), bound prisoner walks
 // steadily around the wheel side (1.4-2.0 m/s, never runs or bursts at 4.4 m/s),
 // boarding stays anchored at 5.47..8.98, then hero walks calmly to keeper (<=1.93 m/s).
 const rideKeys:Key[]=[[0,5.45,2.00],[1.05,3.30,2.21],[1.32,2.85,2.25],[16.8,2.85,2.25],[19.7,-.48,2.45]]
 const approach:Key[]=[
  [0,4.90,2.60],[1.35,3.30,3.65],[2.45,...rear(2.21,2.11)],[4.55,...rear(2.09,-2.08)],
  [5.15,...rear(1.57,-3.13)],[5.55,...rear(.91,-3.41)],[5.98,...rear(.29,-3.15)],[6.48,...rear(0,-2.46)]
 ]
 const officer:Key[]=[
  [1.32,2.85,2.25],[1.78,2.95,2.92],[3.20,...rear(2.2,2.11)],
  [5.24,...rear(2.09,-2.08)],[5.82,...rear(1.66,-3.23)],[6.26,...rear(.79,-3.57)],
  [6.64,...rear(.136,-3.25)],[7.1,...rear(.087,-3.26)],[7.45,...rear(.017,-2.69)],
  [7.68,...rear(.012,-2.41)],[8.31,...rear(1.26,-2.48)],[8.76,...rear(1.16,-2.16)],
  [9.22,...rear(1.16,-2.16)],[9.90,...rear(2.15,-1.85)],[12.60,2.81,4.85],[14.15,1.29,2.28],
  [14.70,1.29,2.28],[15.85,2.75,2.70],[16.55,2.85,2.25]
 ]
 const frame=(t:number)=>{
  van.move(vanKeys,t,-2.849)
  const step=board(t)
  dray.move(vanKeys,t,-2.849)
  dray.body.position.set(van.body.position.x+Math.sin(van.body.rotation.y)*3.1,.04,van.body.position.z+Math.cos(van.body.rotation.y)*3.1)
  horse.move(rideKeys,t,-1.47)
  if(t<1.32||t>=16.55){
   hero.position.copy(horse.body.position);hero.position.y+=.55+horse.trunk.position.y
   hero.rotation.y=horse.body.rotation.y;hero.userData.motion='ride';hero.userData.clock=undefined
  }else{
   walkSmooth(hero,officer,t,.066+.51*(1-ease(1.32,1.78,t)+ease(15.85,16.55,t)),-2.74,{turnWindow:.62})
  }
  suspect.userData.passage=t>=6.48?step.step:undefined
  if(t<6.48){
   walkSmooth(suspect,approach,t,.066,-2.849,{turnWindow:.36})
   suspect.rotation.y=lerpAngle(suspect.rotation.y,step.yaw,ease(6.12,6.48,t))
  }else{
   suspect.position.set(step.x,step.y,step.z)
   suspect.rotation.y=step.yaw;suspect.userData.motion='idle';suspect.userData.travel=undefined
  }
  watchPrisoner(hero,suspect,ease(1.32,1.78,t)-ease(8.78,9.01,t))
  const ride=1-ease(1.32,1.78,t)+ease(15.85,16.55,t)
  hero.userData.saddle=ride
  if(ride>0&&ride<1){
   hero.rotation.y=lerpAngle(hero.rotation.y,horse.body.rotation.y,ride)
  }
  keeper.rotation.y=Math.atan2(hero.position.x-keeper.position.x,hero.position.z-keeper.position.z)
  const shot=lens.shot(t)
  shot.at[1]=.9+.31*(ease(6.53,7.49,t)-ease(8.82,9.66,t))
  return shot
 }
 return {shots:lens.shots,frame,duration:19.7,sky:0xb2c1c5,fog:[6,58],light:[-1,.81,.23]}
}
