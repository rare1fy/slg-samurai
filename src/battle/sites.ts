import * as T from 'three'
import {points} from '../campaign'
import {BrushFX} from '../engine/brush-fx'
import {fire} from '../engine/fire'
import {Carpenter,pi,sides,wood,red,beam,blue,cedar,paper,ease} from '../engine/edo-scenes/joinery'
import {freight,inn,market} from '../engine/edo-scenes/street'
import {damagedMill,logs} from '../engine/edo-scenes/town'
import {frontierYards} from '../engine/edo-scenes/frontier'
import {gate} from '../engine/edo-scenes/landscape'
import {hingeZ,latchZ} from './sake-yard'
import {passSites} from './pass-sites'
import {outerSites} from './outer-sites'
import {ironPass,type Challenge} from './combat'

export type BattleSite={label:string,area:number,ordinal:number,boss:boolean,seed:number}
const expedition=points.filter(p=>p.kind!=='chest')
export function battleSite(o:Challenge):BattleSite{
 const special=(label:string)=>({label,area:0,ordinal:0,boss:o.boss,seed:207+o.stage})
 if(o.drill)return special('drill')
 if(ironPass(o))return special('iron')
 // Legacy replay fixtures only carry a stage. Live marches always carry
 // the actual checkpoint, including the patrols that can be taken out of order.
 const p=o.checkpoint??expedition[o.stage-4]
 if(!p)return special(o.stage===1?'mill':o.stage===3?'drill':'paddy')
 return {label:p.label,area:p.area,ordinal:Number(p.label.split('-')[1]),boss:p.kind==='boss',seed:p.gridId}
}

// Ground stays below the board and the horse's feet. A vertex-colour path
// lets the verge meander without introducing any changes to movement space.
const soils=[
 [0x808044,0xbc9b67],[0x938365,0xc6a681],[0x616d46,0xa79573],
 [0x827955,0xb49b79],[0x7b7969,0xb2a38c],[0x8b7656,0xc9a36e],
 [0x827044,0xc19d66],[0x57794b,0xa9996e],[0x7d884c,0xbba068],
 [0x6a8156,0xbaab85],[0x747a59,0xb7ab94],[0x646756,0x9e9586]
]
function surface(root:T.Group,s:BattleSite,b:Carpenter){
 const [bank,soil]=s.label==='mill'?[0x786244,0xb99a71]:soils[s.area]
 const geom=new T.PlaneGeometry(62,68,112,120).rotateX(-pi/2)
 const pos=geom.getAttribute('position'),colors=new T.BufferAttribute(new Float32Array(pos.count*3),3)
 const verge=new T.Color(bank),track=new T.Color(soil),tint=new T.Color()
 const bend=(s.seed%19)*.47,stone=s.area===10||s.area===11||s.label==='4-3'
 const trail=(z:number)=>Math.sin(z*.29+bend)*.63+Math.cos(z*.71)*.16
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),u=Math.abs(x-trail(z))
  const edge=stone?Math.abs(x)-4:u-3.14-.43*Math.cos(z*.62+bend)
  const scuff=!stone&&[1,3,6].includes(s.area)?.075*Math.exp(-8*(u-1.34)**2):0
  const light=.97+.053*Math.sin(.58*x+z*.34+bend)+.031*Math.cos(1.7*z-.46*x)+.08*b.rnd()-scuff
  tint.copy(track).lerp(verge,ease(-.51,1.73,edge+.65*b.rnd())).multiplyScalar(light)
  colors.setXYZ(i,tint.r,tint.g,tint.b)
 }
 geom.setAttribute('color',colors)
 const mat=new T.MeshLambertMaterial({vertexColors:true}),plane=new T.Mesh(geom,mat)
 plane.name='街路与岸地';plane.receiveShadow=true;plane.position.y=-.021;root.add(plane)
 if(stone){
  for(let iz=-16;iz<=16;iz++)for(let ix=-3;ix<=3;ix++){
   const x=ix*1.41+(iz%2)*.705
   if(Math.abs(x)>4.5||Math.abs(x)>3&&b.rnd()<.28)continue
   b.box(tint.copy(track).multiplyScalar(.86+b.rnd()*.16).getHex(),x,-.036,iz*.86,1.389,.067,.842)
  }
 }
 for(let j=0;j<158;j++){
  const z=b.rnd()*28-14,side=j%2?1:-1
  const x=side*(4.99-b.rnd()**3*(stone?1.42:4.81))+trail(z)*.5
  const d=Math.abs(x),w=(d>4?.08:.034)+b.rnd()*(d>4?.17:.092)
  if(s.label==='paddy'&&d>4.36)continue
  const tone=tint.copy(track).lerp(verge,ease(1.8,5,d)*.82).multiplyScalar(j%3?.69:1.27)
  b.ball(tone.getHex(),x,-.008,z,w,d>4&&(d>4.86||Math.abs(z-7.5)>1.28)?w*.47:.019,w*.61)
  if(j%4===0&&d>4.94&&!stone&&(d>5.43||z<5.42))b.scrub(x,z,.25+w,.16+w*.8,0,0xd4c49f)
 }
 return ()=>{geom.dispose();mat.dispose();plane.removeFromParent()}
}

function paddy(b:Carpenter){
 for(const side of sides){
  const x=side*8.98
  b.box(0x6d8b81,side*5.34,-.041,0,1.11,.1,32)
  for(const dx of [-.53,.54])b.box(0x796142,side*5.34+dx,.031,0,.23,.18,32)
  for(let i=0;i<20;i++)b.box(0xb7c39d,side*5.34+b.rnd()*.55-.24,.012,b.rnd()*28-14,.12+b.rnd()*.29,.005,.045)
  for(let j=-2;j<=1;j++){
   const z=j*7+3.5
   b.box(0x816833,x,.044,z,6.31,.12,6.87)
   b.box(0x897541,x,.117,z+3.45,6.31,.18,.25)
   for(let k=0;k<7;k++)for(let n=0;n<7;n++){
    b.rice(x+(k-3)*.86+.08*b.rnd(),z+(n-3)*.931,.94,.84+.24*b.rnd(),.098,side===1&&j===0)
   }
  }
  b.at(side*5.34,.158,side*4.71,0,()=>{
   for(let i=-2;i<=2;i++)b.box(i%3?wood:cedar,0,0,i*.29,1.72,.09,.274)
  })
 }
 b.at(-5.21,0,-3.94,-.15,()=>{
  for(const s of sides)b.bar(beam,[s*.33,0,0],[0,2.67,0],.079)
  b.box(wood,0,1.88,0,2.05,.116,.1)
  b.box(blue,0,1.42,0,.795,.99,.36)
  for(const s of sides)b.box(blue,s*.59,1.596,0,.46,.55,.41,0,s*.14)
  b.ball(0xe1bb7a,0,2.24,0,.31,.32,.32)
  b.rod(0xb58f46,0,2.54,0,.53,.14,true);b.rod(0xd1a854,0,2.7,0,.36,.21,true)
 })
 b.at(-2,0,-16.6,.1,()=>b.house(5.43,3.82,2.7,1,blue))
 b.at(-7.14,0,-16,-.17,()=>freight(b))
 b.tree(-11,-14,1.17,2);b.tree(2.83,-15,.86,1)
}

function millYard(b:Carpenter){
 b.at(-6.99,0,-9.98,.35,()=>damagedMill(b),.78)
 b.at(-6.32,0,1.53,.11,()=>logs(b),.93)
 b.at(7.43,0,5.14,-.18,()=>logs(b),.91)
 b.at(4.34,0,-12.06,-.52,()=>logs(b),1.22)
 for(let i=0;i<5;i++){
  b.box(i%2?cedar:wood,-.11,.14+i*.28,-13.52,4.46,.26,2.17,-.23+i*.012)
  b.box(i%2?wood:cedar,-6.44,.14+i*.28,6.31,1.84,.26,4.16,.11)
 }
 for(const side of sides){
  b.tree(side*9.47,2.07,1.05,4)
  b.tree(side*6.83,13.53,1.14,4)
  b.fence([side*5.31,0,8.72],[side*5.31,0,15.72],4,.89)
  for(let i=0;i<13;i++)b.scrub(side*(5.5+b.rnd()),8.84+.69*i,.71,.43)
 }
 b.at(7.4,0,-2.33,-.37,()=>freight(b))
 b.tree(8.86,-8.66,1.27,4)
 b.tree(-3.91,-14.66,1.17,4)
}

function town(b:Carpenter,s:BattleSite,rescue:boolean){
 const shop=(x:number,z:number,cloth:number,yaw=pi/2,w=6.78)=>
  b.at(x,0,z,yaw,()=>b.house(w,4.17,3.24,cloth===red?1:0,cloth),.98)
 const cart=(x:number,z:number,yaw:number)=>b.at(x,0,z,yaw,()=>freight(b),1.02)
 if(s.ordinal===1){
  b.at(-1.71,0,-12.61,.07,()=>gate(b,false),.96)
  b.fence([-6.31,0,-12],[-12.53,0,-11.23],4)
  b.fence([-5.74,0,-8.15],[-5.85,0,-3.62],3)
  b.at(-9.14,0,-4.88,.89,()=>b.house(4,3.84,2.76,2,blue))
  cart(-6.7,-1.18,.49)
  b.tree(-7.68,-8.93,1.12,1)
  b.banner(-5.68,-3.57,.4,blue);b.banner(5.84,1.23,-.37,blue)
 }else if(s.ordinal===2){
  b.at(-9.26,0,-2.78,pi/2,()=>inn(b,10,6.18,red),.88)
  b.at(-2.26,0,-14.27,0,()=>inn(b,10,4.12,blue))
  shop(-9,-11.07,blue,.89)
  b.tree(-6.57,4,.78,1)
  for(let j=0;j<3;j++)b.tub(-5.8-.68*(j%2),0,-7.23+Math.floor(j/2)*.87,.39)
  b.banner(-5.51,1.61,1.16,red,.9)
  cart(6.8,5.69,.51)
 }else if(s.ordinal===3){
  b.at(-7.65,0,-3.05,pi/2,()=>market(b,0x356962,true),.94)
  b.at(-7.56,0,3.21,pi/2,()=>market(b,red,false),.86)
  b.at(-4.01,0,-12.58,.15,()=>market(b,red,true),1.12)
  shop(2.78,-14.31,blue,0)
  cart(-6.57,-8.08,.4)
  b.at(7.81,0,3.24,-pi/2,()=>market(b,blue,false),.78)
 }else{
  // Keep the lane by the actual animated hinges clear for the innkeeper.
  b.at(-10.48,0,-4.51,pi/2,()=>frontierYards[0][3](b),.91)
  b.fence([-5.18,0,-9.15],[-5.18,0,hingeZ],3,1.43)
  b.fence([-5.18,0,latchZ+.14],[-5.18,0,4.91],3,1.43)
  if(!rescue)b.fence([-5.18,0,hingeZ],[-5.18,0,latchZ],1,1.43)
  b.bar(beam,[-7.06,3.41,-6.42],[-6,3.41,-6.42],.1)
  b.rod(cedar,-6.22,3.11,-6.42,.039,.62)
  b.ball(0x616337,-6.22,2.41,-6.42,.63,.65,.63,true)
  shop(-1.04,-14.41,red,0,9.26)
  b.tree(-6,-12.82,1.08,1)
  for(const z of [1.44,2.64,3.84])b.tub(5.88,0,z,.57)
 }
 if(s.ordinal!==3)shop(8.53,-3.29,blue,-pi/2,9.4)
 if(s.ordinal!==2)b.tree(-8.96,6.3,.82,2)
 if(s.ordinal!==4)b.fence([5.34,0,6.03],[6.06,0,10.03],3,.84)
}

function watchRoad(b:Carpenter,i:number){
 const tower=(x:number,z:number,yaw:number,size:number)=>b.at(x,0,z,yaw,()=>frontierYards[1][3](b),size)
 const stakes=(x:number,z:number,n:number,yaw:number)=>b.at(x,0,z,yaw,()=>{
  for(let j=0;j<n;j++){
   const h=1.63+.42*b.rnd()
   b.rod(j%3?wood:cedar,.371*j,h/2,0,.176,h)
   b.rod(0xbd9058,.371*j,h+.1,0,.166,.2,true)
  }
  for(const h of [.41,1.23])b.box(beam,.184*(n-1),h,.141,.371*n,.106,.116)
 })
 const bank=(x:number,z:number,n:number,scale:number)=>{
  for(let j=0;j<n;j++){
   const dx=x+b.rnd()*.55,dz=z+2.72*j,h=scale*(1.17+b.rnd()*.73)
   b.ball(b.pick([0x6a665a,0x716a63,0x827964]),dx,.15,dz,1.91,h,2.06,true)
   if(j%2===0)b.tree(dx,dz,.79+.23*b.rnd(),4,h*.86)
  }
 }
 // Keep the signal unlit while the patrols are still holding the pass.
 if(i===1){
  tower(-4.4,-13.9,.23,.61)
  bank(-8.87,-10,6,1.43)
  for(let j=0;j<8;j++)b.box(0x817865,-6.29,.113+j*.17,-1.5-j*.5,2.11,.24,.55)
  b.fence([-5.28,0,-5.55],[-5.28,0,-1.33],3,.92)
  b.banner(-5.61,-.87,.13,red,.87)
 }else if(i===2){
  tower(-8.04,-3,.79,.58)
  stakes(-6.28,-6.33,12,pi/2)
  b.at(-1.74,0,-13.67,.22,()=>b.house(6.2,4.09,3,1,blue))
  bank(-8.28,1.34,3,.63)
 }else if(i===3){
  tower(.73,-14,.13,.54)
  stakes(-5.93,-5.11,15,pi/2)
  b.at(-7.88,0,-2.43,pi/2,()=>freight(b),1.21)
  bank(-8.62,-11.74,3,1.13)
  b.tree(-6.52,1,.89,1)
  for(let j=0;j<5;j++)b.bar(wood,[-6.97+j*.33,.23,2.3],[-6.97+j*.33,.23,6.4],.168)
 }else if(i===4){
  stakes(-8.21,3.14,33,pi/2)
  stakes(-8.24,-9,10,0)
  b.at(-2.85,0,-14,.03,()=>b.house(7.11,4.53,2.77,2,red))
  b.tree(-7.36,-6.34,.92,3);b.tree(-8.7,4.41,.98,4)
  b.banner(-5.49,-4.2,.78,red,.93)
  b.tub(-6.53,0,-3.13,.53);b.tub(-5.62,0,-2.75,.41)
 }else{
  tower(-7.96,-5.31,.66,.74)
  stakes(-7.7,-11.3,17,-.07);stakes(.86,-10.93,15,.1)
  for(const x of [-1.47,.55])b.banner(x,-10.73,.09,red,1.28)
  b.banner(-5.67,-1.44,.22,red,1.16)
  b.fence([-6.31,0,.29],[-6.68,0,7.32],4,1.21)
  b.tree(-7.98,2.68,.93,1)
 }
 bank(7.65,-7.64,5,.76)
 if(i!==4)b.tree(7.52,7.37,.65,4)
 b.tree(-11.72,-11.3,1.38,4)
 b.tree(4.65,-14.3,.97)
}

// The wide deployment lens sees past the enemy line and down both
// verges. Frame those edges, leaving the central mounted approach clear.
function borders(b:Carpenter,s:BattleSite){
 const a=s.area,k=s.ordinal,r=b.rnd
 const town=a===1,paddy=s.label==='paddy'
 const hall=a===10||a===11||s.label==='4-3',river=a===9||a===4&&k<3||a===5&&k<4||a===6&&k===1
 const mountain=a===2||a===3&&k>0
 const bush=(x:number,z:number,span:number,n:number)=>{
  for(let j=0;j<n;j++){
   const w=.53+r()*.74
   b.scrub(x+(r()-.5)*span,z+(r()-.5)*span,w,w*(.65+r()*.34),0,0xc8c29a)
  }
 }
 // Break up the open horizon behind the selected post. Keep river mouths open.
 for(let j=0;j<9;j++){
  const x=-17.7+3.34*j+r()*1.16,z=-20.4-3*r()
  if(river&&x<-3&&x>-13)continue
  const h=mountain?1.96+r()*2.24:.34+r()*.87
  b.ball(mountain?0x68655a:0x616d45,x,-.16,z,3.31,h,3.59,true)
  b.tree(x,z,.94+r()*.73,mountain?4:j%4===k%4?1:j%3?0:2,h*.68)
 }
 if(!river&&!town){
  for(let i=0;i<5;i++){
   const x=-15.37-1.66*r(),z=-12.11+3.3*i
   b.tree(x,z,1.09+.4*r(),mountain?4:i===k%4?1:0)
   bush(x+1.34,z,4.12,6)
  }
 }
 if(paddy){
  // Continue the rows beyond the visible end of the irrigation ditch.
  for(const d of sides){
   const x=d*8.98
   b.box(0x816833,x,.044,17.5,6.31,.12,6.87)
   b.box(0x6d8b81,d*5.34,-.041,18.51,1.11,.1,5.03)
   for(const dx of [-.53,.54])b.box(0x796142,d*5.34+dx,.031,18.51,.23,.18,5.03)
   for(let i=0;i<6;i++)for(let j=0;j<6;j++)b.rice(x+(i-2.5)*.99,14.72+j,.94,.87+r()*.18,.098)
  }
  return
 }
 if(town){
  // A continuous run of eaves and the loading platform on the opposite side.
  b.at(10.46,0,10.73,-pi/2,()=>b.house(6.31,4.31,2.91,2,k===2?red:blue))
  b.at(-8.89,0,11.6,pi/2,()=>b.house(6.32,4.46,3.31,1,k===4?blue:red))
  b.at(-9.7,0,-16.42,.41,()=>b.house(6.36,4.12,3.39,0,red))
  for(const d of sides){
   for(let i=0;i<11;i++)b.box(i%3?0x978775:0x9f907d,4.64*d,.008,10.18+i*.92,.59,.053,.89)
   b.box(wood,d*5.19,.978,12.35,.141,1.97,.141)
   b.box(beam,d*5.19,1.89,12.35,1.25,.14,.16)
   b.lantern(d*4.75,1.42,12.35,.31,k===2?paper:0xc5462b)
  }
  if(k===3)b.at(5.41,0,12.83,-.26,()=>freight(b),.81)
  else for(let j=0;j<3;j++)b.tub(6.56+j*.42,0,9.8+.86*j,.45)
  b.tree(5.28,16.78,.96,k%2===0?1:2)
  b.tree(-5.77,15.31,.76,k%2===1?1:0)
  return
 }
 const straw=a===8||a===6||a===3&&!k
 if(mountain||a===7||river||straw){
  for(const d of sides){
   const z=12.63+1.49*r()
   if(!straw&&a!==7){
    for(let j=0;j<5;j++)b.ball(b.pick([0x746b60,0x837a6f,0x675d51]),d*(5.23+r()*1.36),.07,z+r()*3,1,.46+r()*.78,1.39,true)
   }
   bush(d*5.97,z,2.48,6)
   if(!straw)b.tree(d*(6.29+r()*.45),z+2.2,.87,d===1&&k%2?1:mountain?4:2)
   else b.fence([d*5.7,0,11.58],[d*5.39,0,16.47],3,.89)
  }
  if(straw){
   b.tree(6.33,15.74,1.18,k%2?2:0)
   bush(6.18,8.74,1.46,4)
  }
 }
 if(hall){
  for(const d of sides){
   b.fence([d*4.66,0,11],[d*4.66,0,16.83],4,1.11,beam)
   b.tree(d*6.24,14.81,.85,d>0?1:0)
   bush(d*5.52,13.68,1.99,5)
   const c=0x858071,x=d*4.06
   b.box(c,x,.49,14,.41,.98,.41)
   b.box(c,x,1,14,.89,.18,.89)
   b.box(0xe8c289,x,1.36,14,.56,.65,.56)
   b.box(0x525561,x,1.72,14,.96,.19,.96)
   b.rod(c,x,1.97,14,.46,.34,true)
   b.ball(c,x,2.22,14,.14)
  }
 }
}

export function buildSite(root:T.Group,s:BattleSite,rescue=false){
 const b=new Carpenter(s.seed)
 const release=surface(root,s,b)
 if(s.label==='paddy')paddy(b)
 else if(s.label==='mill')millYard(b)
 else if(s.area<=1)town(b,s,rescue)
 else if(s.area===2)watchRoad(b,s.ordinal)
 else if(s.area<=6)passSites(b,s.area,s.ordinal,s.boss)
 else outerSites(b,s.area,s.ordinal,s.boss)
 borders(b,s)
 b.flush(root,s.label)
 const flame=s.label==='mill'?new BrushFX(root,2200):undefined
 return {
  draw(t:number,afterWin:number){
   if(!flame)return
   const size=1-ease(0,1.12,afterWin)
   flame.begin()
   fire(flame,-6.95,.44,-8.66,t,1.72*size,.68)
   fire(flame,-5.37,.57,-9.23,t,1.32*size,.32,false)
   fire(flame,-7.96,2.43,-7.76,t,1.43*size,.11)
   flame.end()
  },
  dispose(){flame?.dispose();release()}
 }
}
