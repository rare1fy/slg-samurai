import * as T from 'three'
import {box,cyl,group,put} from '../kit'
import {Carpenter,wood,blue,beam,pine,red,pi,sides,ease,clamp} from './joinery'
import {gate,gateJoint,wallRun,avenue,meadow,horizon,river,cross} from './landscape'
import {inn,storehouse,freight,cameraTrack} from './street'
import {barricade} from './town'
import {shed} from './trades'
import {roadShot,looseAt,hitAt,crashAt,splashAt} from './chase-shot'
import {mount,cart,trail,walk,watchPrisoner,type Key} from './procession'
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

// Full pre-mount robbery exchange (7.98s) synced to real Japanese voice rhythm,
// followed by mounted pursuit, barrier arrow, mud disarm and unobstructed 3/4 binding.
export const mountAt=7.98,arrestAt=17.38
const openingKeys:Key[]=[
 [0,.1,-3.5,33,34,16],[1.25,.6,-3.0,15.8,26,12],
 [2.75,.5,-1.9,15.4,27,15],[4.25,.8,-1.5,15.6,28,17],[6.5,1.5,-.4,15.9,31,21],
 [7.98,1.9,.3,16.1,32,23],[8.9,2.1,.4,16.22,33,24],
 [9.95,11.39,-2.46,24.8,35,-18],[10.97,19.07,-7.57,23.635,35,-17],
 [12.11,27.79,-14.18,23.635,35,3],[13.14,32.77,-24.38,23.635,35,26.931],
 [14.09,33.09,-35.45,15.68,29,11],[14.78,33.75,-40.81,17.85,35,6.9],
 [15.28,34.11,-44.78,15.95,32,10],[16.03,35,-47.52,14.29,29,26],
 [16.46,35.54,-47.52,14.29,29,12],[17.01,35.78,-47.82,11.2,22,12],
 [17.75,35.80,-47.82,10.2,20,18],[21.8,35.82,-47.82,10.6,21,16]
]
// Dismounted horse stops cleanly at (33.5,-44.2) outside the 3/4 binding camera foreground.
const horseKeys:Key[]=[[8.94,3.15,2.25],[9.95,8.18,1.34],[10.97,16.32,-3.57],[12.11,25.74,-10.71],
 [13.14,32.21,-21.19],[15.12,33.79,-40.58],[15.64,33.52,-44.18]]
const banditKeys:Key[]=[[0,-.25,-6.15],[.55,.35,-3.6],[1.25,3.0,-1.8],[2.45,8.8,-.9],
 [4.4,12.2,-3.2],[7.98,14.4,-4.9],[8.94,15.6,-5.8],[10.24,19.4,-8.9],[12.2,30.76,-16.71],[13.14,33.67,-26.93],
 [14.92,34.81,-43.29],[15.09,34.97,-44.31],[15.3,35.83,-45.65],[15.66,35.48,-47.96]]
// Two-step braking deceleration (2.70->3.12s) and deliberate stride toward horse after hearing direction (6.50->7.98s).
const run:Key[]=[[0,-10.8,3.2],[1.45,-10.8,3.2],[2.45,-1.6,.3],[2.72,.08,-.72],[3.12,.58,-1.11],
 [6.5,.58,-1.11],[7.15,1.35,-.15],[7.98,1.88,.85],[8.54,2.68,1.65],[8.71,2.88,1.88],[8.94,3.15,2.25]]
// Akamatsu stays on Yashichi's east (+X) side: >=0.64 horizontal separation while wrists sit 0.35m from shoulder (exact IK reach!).
const arrest:Key[]=[[15.64,33.52,-44.18],[15.85,34.55,-44.47],[16.04,35.15,-44.85],[16.46,36.46,-46.95],
 [16.83,36.18,-47.46],[17.38,36.20,-47.64],[17.64,36.12,-47.76],[18.72,36.12,-47.76],[19.35,36.24,-47.72]]
const keeperPath:Key[]=[[0,-.5,-6.05],[.42,-.5,-5.75],[1.05,-.38,-3.45],[1.85,.28,-2.35]]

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
  // Noren flaps sharply as Yashichi (0.05s) and Hatsu (0.48s) burst through doorway
  const w1=Math.exp(-Math.max(0,t-.05)*3.4)*Math.sin(Math.max(0,t-.05)*17)
  const w2=t>.45?Math.exp(-(t-.45)*3.8)*Math.sin((t-.45)*16)*.72:0
  panels.forEach((p,k)=>{p.rotation.x=-.95*(w1*(k===1?1:.7)+w2*(k===0?1:.6))})
  // Tub wobbles when robber brushes past (0.22..1.05s)
  const wob=t>.2&&t<1.4?Math.exp(-(t-.2)*4.2)*Math.sin((t-.2)*19)*.22:0
  tub.rotation.z=wob;tub.rotation.x=-wob*.45
  const u=clamp((t-.22)/.65)
  grains.forEach((g,i)=>{
   g.visible=u>0&&t<8.5
   const a=i*.9+1.1,r=.32+(.45+i%5*.14)*u
   g.position.set(-1.15+Math.cos(a)*r,.08+u*(1-u)*(.9+.25*(i%3)),-4.45+Math.sin(a)*r)
   g.rotation.set(i+u*5,u*4,0)
  })
  // Brake dust puff as Akamatsu skids to a halt (2.68..3.35s)
  const sk=clamp((t-2.68)/.55)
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
  const slip=ease(15.38,15.80,t)
  bag.position.set(x-.49-.95*slip,.95+.051*Math.sin(t*18)*(1-slip)-.4*slip,z+.84*slip)
  bag.rotation.z=.25+1.66*slip
  const u=clamp((t-splashAt)/.62)
  dust.forEach((o,i)=>{
   o.visible=u>0&&u<1
   const d=.28+(.87+i%9*.154)*u
   o.position.set(x+d*Math.cos(13*i),.199+u*(1-u)*(2+.58*(i%7)),z+d*Math.sin(13*i));o.rotation.set(i,u*6,u*3)
  })
  coins.forEach((o,i)=>{
   const v=clamp((t-15.58-(i%7)*.034)/.5)
   o.visible=v>0
   o.position.set(x-1.37+v*(i%5*.36-.81),.43-.15*v+v*(1-v)*(1+i%3),z+.75+v*(i%9*.18-.66))
   o.rotation.x=Math.PI*2*v*(1+i%3)
  })
  const clash=clamp((t-16.83)/.26)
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
 const lens=cameraTrack(openingKeys,[[0,'城外米铺'],[1.8,'呼救'],[mountAt,'备马'],[8.92,'上马'],[10.97,'出村'],
  [13.14,'追及'],[13.61,'引弓'],[looseAt,'放箭'],[hitAt,'断绳'],[crashAt,'惊避'],
  [splashAt,'泥潭'],[16.46,'对峙'],[16.83,'十手缴刀'],[arrestAt,'制服弥七'],[17.93,'擒拿']])
 const thief=actor(root,'bandit',0,0,0),hero=actor(root,'hero',0,0,0),keeper=actor(root,'elder',0,0,0)
 const horse=mount(root,actor),fx=disarm(root),burst=shopBurst(root),dust=trail(root,15,0xb58c5e)
 const shot=roadShot(root,hero,thief,horse.body,horseKeys)
 actor(root,'worker',-4.7,.09,1.54,1.21)
 // Keep the gate sentry far off both the arrow sightline and the binding background.
 actor(root,'guard',39.2,.108,-55.8,-.55)
 const frame=(t:number)=>{
  walk(keeper,keeperPath,t,.079,t<2.2?1.25:t<6.4?1.35:.47)
  if(t>=.42&&t<1.85)keeper.userData.motion='run'
  const dodge=ease(14.98,15.21,t)-ease(15.21,15.47,t)
  walk(thief,banditKeys,t,.068+.147*ease(15.31,15.58,t)+.17*dodge,.72)
  if(t<7.98)thief.userData.motion='run'
  if(t>=14.92)thief.rotation.y=pi-.066-.47*dodge-(pi-.72)*ease(15.66,16.14,t)
  thief.userData.fall=ease(15.38,15.645,t)*(1-ease(15.99,16.41,t))
  // 5-phase real contact bind: pin (17.38..17.66), gather (17.66..17.93), wrap (17.93..18.68), yank (18.68..18.90), haul-up (18.90..19.45)
  thief.userData.pin=ease(17.38,17.66,t)*(1-ease(18.92,19.42,t))
  thief.userData.gather=ease(17.62,17.93,t)
  thief.userData.bindProgress=ease(17.93,18.68,t)
  thief.userData.detained=t>=18.73
  horse.move(horseKeys,t,t<9.6?1.728:pi-.09)
  if(t<8.94){
   const lift=ease(8.54,8.94,t)
   walk(hero,run,t,.082+.511*lift+.367*Math.sin(pi*lift),1.68)
   if(t>=1.45&&t<2.82)hero.userData.motion='run'
   else if(t>=2.82&&t<3.12)hero.userData.motion='walk'
   else if(t>=6.52&&t<7.96)hero.userData.motion='walk'
   hero.userData.brake=ease(2.68,2.92,t)*(1-ease(2.96,3.26,t))
   hero.userData.hide=t<1.45
   // Face Hatsu while asking & listening to rice_path, turning to the horse ONLY after t=6.50s
   watchPrisoner(hero,keeper,ease(2.35,2.85,t)-ease(6.48,7.02,t))
   if(t>=8.54)hero.rotation.y=horse.body.rotation.y
  }else if(t<15.64){
   hero.userData.hide=false;hero.userData.brake=0
   hero.position.copy(horse.body.position);hero.position.y+=.537+.048*Math.sin(26*t)
   hero.rotation.y=horse.body.rotation.y;hero.userData.motion='ride'
  }else{
   hero.userData.hide=false;hero.userData.brake=0
   const drop=ease(15.64,16.04,t)
   walk(hero,arrest,t,.094+.47*(1-drop)+.326*Math.sin(pi*drop)+.119*ease(16.18,16.44,t),-1.82)
   if(t<16.04)hero.rotation.y=horse.body.rotation.y-.32*drop
   watchPrisoner(hero,thief,ease(16.12,16.43,t))
  }
  dust(horse.body.position.x,horse.body.position.z,t,t>=8.94&&t<15.6?.82:0)
  burst(t)
  shot(t)
  fx(t,thief)
  return lens.shot(t)
 }
 return {shots:lens.shots,frame,duration:21.8,sky:0xb2c1c5,fog:[3,53],light:[-1,.77,.14]}
}
export const escort:Builder=(root,actor)=>{
 road(root,true)
 const lens=cameraTrack([
  [0,7.86,1.2,19.5,39,33],[.79,4.8,1.48,18.7,38,20],[1.61,2.68,1.62,16.8,34,-9],
  [3.3,3.14,4.94,16.4,31,-21],[5.33,5.15,9.36,15,29,-32],
  [6.54,6.91,9.53,11.65,24,-43],[7.18,6.91,9.53,11.2,22,-43],
  [7.94,6.74,8.69,11.65,23,-33],[8.97,6.51,8.71,11.76,23,-11],
  [10.86,1.28,3.53,17.19,31,21],[15.61,1.28,3.53,17.19,31,21],
  [17.47,4.09,3.85,25.31,36,21],[19.7,2.48,2.85,27.9,39,21]
 ],[[0,'押回米铺'],[2.08,'牵押'],[5.47,'开闩'],[6.54,'抗拒'],[7.18,'押上囚车'],[8.32,'落锁'],[10.86,'交代案情'],[18.17,'启程']])
 const horse=mount(root,actor),van=cart(root),dray=mount(root,actor,undefined,true)
 const board=boarding(van)
 // Pose the prisoner first. The magistrate's hands follow his moving knots.
 const suspect=actor(root,'prisoner',0,0,0),hero=actor(root,'hero',0,0,0)
 const keeper=actor(root,'elder',.18,.06,-.68,1)
 const vanKeys:Key[]=[[18.17,6.28,7.03],[19.7,5.48,4.37]]
 const rear=(x:number,z:number)=>worldStep(6.28,7.03,-2.849,x,z)
 const [gx,gz]=rear(-1.31,-2.02)
 actor(root,'guard',gx,.066,gz,-1.144)
 // Return on the avenue, south of the shop's rice stacks, then follow
 // the clear wheel side. Leave space behind the cart for the door sweep.
 const rideKeys:Key[]=[[0,9.01,.48],[1.36,2.74,1.11],[1.56,2.25,1.16],[18.17,2.25,1.16],[19.7,-.48,1.43]]
 const approach:Key[]=[[0,7.61,1.77],[1.36,2.97,2.36],[1.93,2.76,2.76],
  [3.36,...rear(2.21,2.11)],[5.28,...rear(2.09,-2.08)],[5.74,...rear(1.57,-3.13)],
  [6.04,...rear(.91,-3.41)],[6.31,...rear(.29,-3.15)],[6.48,...rear(0,-2.46)]]
 const officer:Key[]=[[1.56,2.25,1.16],[2.02,2.39,1.96],[3.91,...rear(2.2,2.11)],
  [5.66,...rear(2.09,-2.08)],[6.02,...rear(1.66,-3.23)],[6.37,...rear(.79,-3.57)],
  [6.64,...rear(.136,-3.25)],[7.1,...rear(.087,-3.26)],[7.45,...rear(.017,-2.69)],
  [7.68,...rear(.012,-2.41)],[8.31,...rear(1.26,-2.48)],[8.76,...rear(1.16,-2.16)],
  [9.22,...rear(1.16,-2.16)],[9.76,...rear(2.27,-1.9)],[11.55,2.81,4.33],[12.55,1.29,2.28],
  [15,1.29,2.28],[16.66,2.39,1.96],[17.47,2.25,1.16]]
 // Sample the stride along the route; a change of speed at a bend must not
 // multiply the entire elapsed scene time and skip a supporting foot.
 const distance=(route:Key[],t:number)=>{
  let travel=0
  for(let j=1;j<route.length;j++){
   const [a,x,z]=route[j-1],[b,u,v]=route[j]
   travel+=Math.hypot(u-x,v-z)*clamp((t-a)/(b-a))
  }
  return travel
 }
 const frame=(t:number)=>{
  van.move(vanKeys,t,-2.849)
  const step=board(t)
  dray.move(vanKeys,t,-2.849)
  dray.body.position.set(van.body.position.x+Math.sin(van.body.rotation.y)*3.1,.04,van.body.position.z+Math.cos(van.body.rotation.y)*3.1)
  horse.move(rideKeys,t,-1.47)
  if(t<1.56||t>=17.47){
   hero.position.copy(horse.body.position);hero.position.y+=.55+horse.trunk.position.y
   hero.rotation.y=horse.body.rotation.y;hero.userData.motion='ride'
  }else walk(hero,officer,t,.066+.51*(1-ease(1.56,2.02,t)+ease(16.66,17.47,t)),-2.64)
  suspect.userData.passage=t>=6.48?step.step:undefined
  if(t<6.48){
   walk(suspect,approach,t,.066,-2.849)
   suspect.userData.travel=distance(approach,t)
  }
  else{
   suspect.position.set(step.x,step.y,step.z)
   suspect.rotation.y=step.yaw;suspect.userData.motion='idle'
  }
  watchPrisoner(hero,suspect,ease(1.56,2.02,t)-ease(8.78,9.01,t))
  const ride=1-ease(1.56,2.02,t)+ease(16.66,17.47,t)
  hero.userData.saddle=ride
  if(ride>0&&ride<1){
   const turn=horse.body.rotation.y-hero.rotation.y
   hero.rotation.y+=ride*Math.atan2(Math.sin(turn),Math.cos(turn))
  }
  const moving=hero.userData.motion
  hero.userData.clock=moving==='walk'||moving==='run'?distance(officer,t)*(moving==='walk'?1.1/1.12:.8/2.02):undefined
  keeper.rotation.y=Math.atan2(hero.position.x-keeper.position.x,hero.position.z-keeper.position.z)
  const shot=lens.shot(t)
  shot.at[1]=.9+.31*(ease(6.53,7.49,t)-ease(8.82,9.66,t))
  return shot
 }
 return {shots:lens.shots,frame,duration:19.7,sky:0xb2c1c5,fog:[6,58],light:[-1,.81,.23]}
}
