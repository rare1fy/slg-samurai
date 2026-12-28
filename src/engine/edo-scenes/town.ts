import * as T from 'three'
import {repairs,parapet,scaffold,ravaged,fallout} from './siege'
import {district, warehouse, compound, shed as timberFrame} from './trades'
import {storehouse, watch as bell, inn, market, teaStand, freight,ruin} from './street'
import {Carpenter,ink,beam,cedar,wood,red,gold,paper,blue,pine,pi,sides,point,ease} from './joinery'
import {avenue,keep,gate,gateJoint,wallRun,cross,river,meadow,horizon,stone,forestEdge} from './landscape'
import type {Builder,Shot,Vec,Stage} from './stage'

import {axis,bridgeZ,gateZ,landmarks,scale} from '../../city-plan'
export {axis,landmarks,scale}
export function mapShot(name:string,x:number,z:number,distance=100,y=0):Shot{
 return {name,at:[x,y,z],pitch:37,yaw:-45,width:distance*scale,distance}
}
function paddy(b:Carpenter,rows:number){
 b.box(0x746143,0,.055,0,14,.12,14)
 b.box(0x525b50,0,.1,0,13.36,.074,13.31)
 for(let k=-6;k<=6;k+=2){
  b.box(0x716144,k,.15,0,1.54,.18,12.6)
  for(let j=-7;j<=7;j++){
   const reaped=!rows||k<0&&j<-2||k===2||j>3
   const h=reaped?.048+.13*b.rnd():.38+.32*b.rnd()
   for(const s of sides)b.rice(k+s*.366,j*.81-.077+.151*b.rnd(),.96,reaped?.107+h:h+.248,.243,reaped)
  }
 }
 if(rows){
  // Inaki drying rack, hemp ties and ears of rice hanging in bundles.
  for(const x of [-5.9,-2.3,1.3])for(const s of sides)b.bar(wood,[x,.084,7.32+.518*s],[x,2.56,7.32-.09*s],.099)
  for(let j=0;j<2;j++){
   const y=1.22+j*1.06
   b.bar(beam,[-6.28,y,7.32],[1.67,y,7.32],.092)
   for(let k=0;k<15;k++){
    const x=-5.77+.477*k
    b.rod((j+k)%2?0xd0a45c:0xc48e44,x,y-.352,7.33,.243,.875,true)
    b.rod(wood,x,y-.14,7.33,.201,.074)
   }
  }
 }else{
  b.at(2.37,0,2.16,-.69,()=>{
   b.rod(beam,0,1.824,0,.094,3.648)
   b.box(wood,0,3.094,0,2.78,.093,.102)
   b.box(blue,0,2.66,0,.91,1.19,.34)
   for(const s of sides)b.box(blue,.753*s,2.97,0,.62,.56,.305,0,-s*.15)
   b.ball(paper,0,3.47,0,.294,.31,.287,true)
   for(let i=0;i<5;i++)b.rod(0xb28c55,0,3.72+i*.072,0,.644-i*.108,.08)
  })
 }
}
function shed(b:Carpenter){
 timberFrame(b,8.36,6.73,3.48)
 for(let j=0;j<4;j++)b.box(wood,2.48,.19+j*.38,.25,2.1,.342,5.47)
 b.at(0,0,7,0,()=>logs(b))
 for(let j=0;j<5;j++)b.box(j%2?cedar:wood,-4.14,j*.25+.183,6.475,1.4,.219,3.76)
 b.banner(3.61,5.04,0,red)
}
export function logs(b:Carpenter){
 for(let i=0;i<6;i++){
  const j=i<3?0:i<5?1:2,x=(i<3?i-1:i<5?i-3.5:0)*.897
  b.bar(wood,[x,j*.767+.46,-2.09],[x,j*.767+.46,2.09],.439)
  b.bar(0xe6b668,[x,j*.767+.46,2.08],[x,j*.767+.46,2.12],.347)
 }
}
function paddles(b:Carpenter,damaged=false){
 for(const side of sides)for(let j=0;j<18;j++){
  const a=pi*j/9,y=Math.cos(a),z=Math.sin(a)
  if(damaged&&(j===1||j===2||j===14))continue
  b.box(beam,side*.69,y*2.177,z*2.177,.192,.23,.855,0,0,a)
  if(j%2===0)b.bar(cedar,[side*.69,0,0],[side*.69,y*2.19,z*2.19],.148,true)
  if(side>0)b.box(wood,0,y*2.38,z*2.38,1.7,.53,.146,0,0,a)
 }
 b.bar(ink,[-1.46,0,0],[1.39,0,0],.309)
}
function waterWheel(parent:T.Group,x:number,z:number){
 const g=new T.Group(),b=new Carpenter()
 parent.add(g);g.position.set(x,2.71,z)
 paddles(b)
 b.flush(g,'杉材水车')
 return g
}
// Before repairs the same broken wheel stays still on the same race,
// both on the town lot and at the edge of the skirmish.
export function damagedMill(b:Carpenter){
 ruin(b,8.36)
 b.box(0x3b5359,-2.325,.18,7.48,9.1,.29,2.9)
 for(const s of sides){
  b.box(0x797268,-2.325,.26,7.48+s*1.47,9.1,.58,.23)
  b.bar(beam,[-2.325,.24,7.48+s*2.68],[-2.325,3.16,7.48+s*1.55],.19,true)
 }
 b.at(-2.325,3.16,7.48,pi/2,()=>paddles(b,true),1.23)
 b.at(-5.64,0,.11,-.14,()=>logs(b))
}
function mill(b:Carpenter){
 b.box(0xa89979,0,.025,0,15,.09,14)
 b.at(1,0,-1,-pi/2,()=>shed(b))
 b.box(0x364e5b,-2.34,.104,5.2,3.3,.093,12)
 for(const s of sides)b.box(0x78685e,-2.34+s*1.69,.21,5.2,.22,.39,12)
 for(let i=0;i<21;i++)b.box(0x899da2,-3.64+b.rnd()*2.55,.163,1+9.6*b.rnd(),.25,.017,.066)
 for(let j=0;j<6;j++)b.box(j%2?wood:cedar,2+j*.16,.18+j*.27,4,4.9,.26,1.4)
 b.at(4.28,0,4.96,0,()=>{
  for(let i=0;i<3;i++)b.tub((i-1)*.93,0,1.96,.433)
 })
}
function mine(b:Carpenter){
 for(let i=0;i<13;i++){
  const a=pi*i/12,r=b.rnd()*1.6,h=3+4*b.rnd()
  b.ball(b.pick([0x635a5a,0x857562,0x615c64,0xa79784]),(6+r)*Math.cos(a),.12,-(4+r)*Math.sin(a),3.56,h,3.76,true)
 }
 b.box(0x342a32,0,1.9,2,5.9,4,.62)
 for(let i=-3;i<=3;i++)b.box(wood,0,.27,i*1.18+6,2,.17,.36)
 for(const s of sides){
  b.box(ink,s*.67,.39,6,.125,.146,8.9)
  b.box(wood,s*2.66,2.18,2.43,.63,4.41,.78)
  b.lantern(s*2.24,3,3.11,.42)
 }
 b.box(cedar,0,4.21,2.48,6.8,.53,.96)
 b.at(0,0,2.6,0,()=>b.roof(7.62,3.37,4.61,1.31,3))
 b.box(beam,0,1,5.26,1.84,1.06,2.23)
 for(let j=0;j<7;j++)b.ball(j%2?0xea943b:0x9d4e32,b.rnd()-.55,1.48,b.rnd()*1.62+4.38,.52)
 // Timber headframe, ore skip and overhead hoist.
 b.at(4.59,0,5.1,0,()=>{
  for(const s of sides)for(const d of sides){
   b.bar(wood,[s*1.59,0,d*1.77],[s*1.142,8.6,d*1.196],.303,true)
   b.bar(beam,[s*1.45,1.15,d*1.62],[-s*1.296,4.92,d*1.385],.168,true)
   b.bar(wood,[s*1.384,5.044,d*1.449],[s*1.206,8.44,-d*1.232],.167,true)
  }
  for(const i of [0,1]){
   const h=i?8.58:4.93
   b.box(cedar,0,h,0,3.89,.33,3.88)
   for(const s of sides)b.box(beam,s*1.55,h-.25,0,.36,.22,3.96)
  }
  b.fence([-1.76,8.72,-1.72],[-1.76,8.72,1.72],4)
  b.fence([1.76,8.72,-1.72],[1.76,8.72,1.72],4)
  b.bar(beam,[0,9.43,1.24],[0,9.43,-1.24],.649)
  for(const s of sides)b.bar(ink,[0,9.43,1.23*s],[0,9.43,1.43*s],.877)
  b.bar(beam,[-3.06,8.98,0],[1.18,8.98,0],.247,true)
  b.bar(wood,[-2.89,9,0],[-2.89,4.33,0],.056)
  b.tub(-2.89,3.01,0,.624)
  b.banner(1.42,1.61,.57,red,2.81)
 })
}
function watch(b:Carpenter){
 stone(b,6.41,6.44,0,3)
 b.at(0,1.83,0,0,()=>b.house(5.44,5.2,3.83,0,red,false,false))
}
export function barricade(b:Carpenter){
 const dark=0x473931
 for(let j=-1;j<=1;j++){
  const x=j*1.36
  for(const s of sides){
   b.bar(dark,[x,0,-s*.75],[x,1.61,s*.741],.103)
   b.bar(0xc6aa82,[x,1.61,s*.741],[x,1.854,s*.989],.078)
   b.bar(ink,[x,1.51,s*.645],[x,1.62,s*.738],.117)
  }
  b.rod(wood,x,.773,0,.254,.216)
 }
 b.bar(wood,[-1.95,.85,0],[1.95,.85,0],.139)
 for(let j=-3;j<=3;j++)b.bar(dark,[j*.48-.07,.21,.23],[j*.48+.03,1.27,.38],.13,true)
}
export const neighbourhood=district
export function streets(b:Carpenter,root:T.Group,live=false){
 const ford=live?bridgeZ:34.81
 for(const z of live?[-60,-21,6.62,27,56.9]:[-61,-21,5.6,33.7,56.9]){
  avenue(b,[-76,z],[63,z],z===5.6||z===6.62?6.31:4.63)
 }
 for(const x of live?[-66,-35,-16.09,7.48,24.8,42.21,59.96]:[-66,-32.2,-16.09,7.48,24.8,42.21,59.96]){
  const start=live&&x===-35?27:live&&x===42.21?-21:-62
  avenue(b,[x,start],[x,67],3.07,.047)
 }
 if(live)avenue(b,[-31, -60],[-31,27],3.07,.047)
 avenue(b,[axis,-62],[axis,70.62],7.26,.062)
 b.at(0,.224,ford,0,()=>river(b,151,live?5.7:9.66))
 for(const x of [axis,live?-35:-32.2,42.21])b.at(x,.286,ford,0,()=>cross(b,x===axis?7.83:4.75,live?10.4:11.72,live?.88:1.2))
 for(const x of [-66,-16.09,7.48,24.8,59.96])b.at(x,0,ford,0,()=>{
  for(let i=-8;i<=8;i++)b.box(i%3?wood:cedar,0,.258,.61*i,3.24,.147,.59)
  for(const d of sides)b.fence([1.55*d,.25,-5.07],[1.55*d,.25,5.07],5,.87,beam)
 })
 const north=-66,south=70.62,gateLine=landmarks[600][1],southGate=-3.9751053
 // The west gate is a working building on its own measured plot. Both
 // walls terminate in the gate piers, never in the middle of the road.
 for(const s of sides){
  const edge=s<0?landmarks[600][0]:64.26
  wallRun(b,axis+s*gateJoint,north,edge,north)
  wallRun(b,southGate+s*gateJoint,south,edge,south,3.07)
  wallRun(b,edge,north,edge,gateLine-gateJoint)
  wallRun(b,edge,gateLine+gateJoint,edge,south)
  for(const z of [south,32,north])b.at(edge,0,z,0,()=>z===north&&s<0||z===32&&s>0?watch(b):parapet(b,z===south||s>0))
  // Connect the four towers around the keep to the magistrate's court.
  const side=axis+s*11.56
  wallRun(b,axis,-19.7,side,-19.7,2.24)
  wallRun(b,side,-19.7,side,live?gateZ:1.82,2.24)
  if(!live)wallRun(b,side,1.82,axis+s*5.13,1.82,2.24)
  for(const z of [-19.7,1.82])b.at(axis+s*10.63,0,z,0,()=>s>0&&z<0?watch(b):parapet(b,s<0))
  for(let i=0;i<14;i++){
   const z=8.31+i*4.3
   // Clear the camera side of the unloading bay, including the rear ramp.
   if(Math.abs(z-ford)<6||live&&z<(s<0?31:21))continue
   if(![0,2,4,9,12,13].includes(i))b.tree(axis+s*(6.25+b.rnd()*.68),z,1.21+b.rnd()*.54,(s>0?[0,0,4,0,3,0,4]:[0,1,0,4,3,0,4])[i%7])
   else if(i===9||i===2)b.banner(axis+s*4.68,z,pi*(s+1)/2,ink,1.37)
   else b.at(axis+s*5.81,0,z,-s*pi/2,()=>barricade(b),1.17)
  }
 }
 repairs(b,axis-34,south,0)
 repairs(b,landmarks[600][0],-30,pi/2)
 repairs(b,64.26,48,pi/2)
 repairs(b,axis+31,north,0)
 b.at(southGate,0,south,0,()=>gate(b))
 b.at(64.26,0,gateLine,pi/2,()=>gate(b))
 b.at(axis,0,north,0,()=>gate(b))
 b.flush(root,'大手通与朱桥')
}
export const city:Builder=(root,actor)=>{
 const b=new Carpenter(65)
 meadow(root,0,0,492,492)
 horizon(b,0,-4,206)
 for(let j=-5;j<=4;j++)for(let k=-5;k<=4;k++){
  for(let i=0;i<22;i++){
   const x=(j+b.rnd())*39,z=(k+b.rnd())*39
   if(Math.abs(x+3)<74&&z>-68&&z<74||Math.abs(z-96)<9||Math.abs(x-axis)<6&&z>70)continue
   const type=x>25&&z<-72&&i%6===0?2:(x+61)**2+(z-111)**2<131?1:b.pick([0,0,4,4,3,0])
   b.tree(x,z,1.24+b.rnd()*2.09,type)
  }
  b.flush(root,'林丘')
 }
 forestEdge(root,-62,-74,144,0,706,58)
 forestEdge(root,72,-69,131,-pi/2,600,76)
 b.at(0,.214,96,0,()=>river(b,355,16.42))
 b.at(axis,.252,96,0,()=>cross(b,7.45,18.21))
 avenue(b,[axis,70.62],[axis,151],5.52)
 const approach=new Carpenter(675)
 avenue(approach,[axis,151],[axis,232],5.52)
 approach.flush(root,'南下街道')
 for(let i=0;i<3;i++){
  const x=-65+i*47.25
  b.at(x,.23,93.4+(i%2)*5.2,.12,()=>{
   b.box(beam,0,.42,0,9,.63,2.55)
   b.box(cedar,0,.71,0,8.72,.21,2.38)
   b.rod(wood,.18,4,0,.105,6.8)
   for(let n=0;n<7;n++)b.box(n===2?red:ink,.19,1.69+n*.789,0,.152,.775,3.88,.5)
   b.box(blue,3.17,1.27,0,2.08,.95,2.06)
  })
 }
 b.flush(root,'渡口军船')
 streets(b,root)
 const place=(id:number,build:()=>void,yaw=0)=>{
  const [x,z]=landmarks[id]
  b.at(x,.01,z,yaw,build)
  const obj=b.flush(root,'地基 '+id)
  obj.userData.anchor=[x,.01,z]
  obj.userData.plot=id
 }
 place(100,()=>{b.box(0xd0b692,0,.015,0,23,.074,22.14);keep(b);scaffold(b,-9.42,0,-.26,10.16,12.59,-pi/2);scaffold(b,-7.15,0,8.07,4.94,7.71,0,false)})
 place(200,()=>paddy(b,1))
 for(const [x,z] of [[-56.52,-31.63],[-56.52,-48.33],[-40.22,-48.33]])b.at(x,0,z,0,()=>paddy(b,x<-50?0:1))
 place(300,()=>mine(b),pi)
 for(const [x,z] of [[30.5,-32.51],[17.9,-52.93],[38,-47],[49,-52]])b.at(x,0,z,-.77,()=>{
  for(let j=0;j<7;j++)b.ball(j%2?0x695a56:0x958e82,b.rnd()*8-4,0,b.rnd()*6-3,3.08,2+b.rnd()*3.81,2.51,true)
  b.tree(-4,2.33,1.17)
 })
 b.at(30.52,0,-22.85,0,()=>b.house(6.52,5.81,4.14,3,red))
 b.flush(root,'矿山脚与田垄')
 place(400,()=>mill(b))
 const wheel=waterWheel(root,14.06,23.9)
 place(500,()=>compound(b),pi/2)
 place(600,()=>gate(b),-pi/2)
 place(700,()=>inn(b,10,6.77,0x714647),-pi/2)
 place(800,()=>storehouse(b),-pi/2)
 place(2200,()=>bell(b),-pi/2)
 for(const id of [900,1700,1800])place(id,()=>warehouse(b,id))
 place(1200,()=>{
  // The former assembly ground now issues rations. Strips of worn canvas
  // cover two thirds of the platform and leave the baggage in the round.
  b.rod(beam,0,.32,0,5.37,.64);b.rod(cedar,0,.67,0,5.42,.11)
  b.rod(wood,0,4.06,0,.18,8.11);b.rod(ink,0,7.72,0,.26,.24)
  for(let i=0;i<12;i++)b.at(0,0,0,i*pi/6,()=>{
   b.rod(beam,0,2.69,4.59,.117,4.03)
   b.bar(wood,[0,6.7,0],[0,4.49,4.77],.104,true)
   b.bar(beam,[0,4.46,4.59],[2.29,4.46,3.975],.128,true)
   if(i>=2&&i<10){
    b.at(0,0,0,pi/12,()=>{
     for(let j=0;j<8;j++){
      const t=(j+.5)/8
      b.box(i%3===0?0x654137:j===6?0x483b32:i%2?0x9a8a6d:0x86765b,0,6.9-2.28*t,4.68*t,2.53*(t+.063),.113,.69,0,0,.452)
     }
    })
   }
   if(i<3||i>9)b.tub(0,.72,3.68,.558)
  })
  for(let j=0;j<12;j++){
   const row=j<8?0:1
   b.box(j%3?wood:cedar,-2.19+(j%4)*1.3,1.217+row,1.28+1.24*(Math.floor(j/4)%2),1.23,.968,1.18)
  }
  b.at(0,3.71,0,-.53,()=>b.banner(0,0,0,0x7e3428,1.37))
  for(let j=-1;j<=1;j++)b.at(j*5.39,0,6.7,0,()=>teaStand(b,j===0?red:paper),.82)
 })
 const shops=[[-59,43,-1,6],[-46,44,1,2],[-58,51,0,1],[-46,58,0,0],[-58,63,1,1],[-32,62,1,7],[-22,60,0,2],[-18,47,0,1],[-25,-5,0,3],[-23,-14,2,7],[-24,-32,0,5],[-24,-48,0,1],[1,-31,0,6],[-10,-31,0,3],[17,-33,0,5],[18,-46,0,2],[15,3,-1,2],[34,17,-1,4],[34,26,-1,7],[34,50,-1,2],[34,63,-1,3],[52,16,-1,6],[52,25,-1,2],[52,45,-1,0],[51,-2,-1,1],[49,-16,-1,5],[-57,-7,0,7],[-39,18,1,0],[-40,26,1,8]]
 for(const [x,z,a,i] of shops){
  if(ravaged.some(([u,v])=>Math.abs(u-x)+Math.abs(v-z)<1.52))b.at(x,0,z,a*pi/2,()=>ruin(b,7.88))
  else neighbourhood(b,x,z,a*pi/2,i)
  b.flush(root,'町家 '+i)
 }
 fallout(root)
 b.at(13.2,0,-11,0,()=>market(b,pine,true))
 b.at(15,0,-5,-1.6,()=>freight(b))
 b.at(-23,0,4,.3,()=>barricade(b),1.67)
 b.at(49.9,.02,57.67,-1.67,()=>ruin(b,8.71))
 b.at(-45.8,.02,-13.31,.18,()=>ruin(b,6.7),.72)
 for(const s of sides)for(let i=0;i<5;i++)b.at(axis+s*(8.09+5.78*i),0,75.81+s*i*.29,s*.1,()=>barricade(b),1.41)
 for(let i=0;i<108;i++){
  const x=b.rnd()*123-64,z=b.rnd()*119-59
  if(Math.abs(x-axis)<15||Math.abs(z-35)<6.4||[-61,-21,5.6,33.7,56.9].some(h=>Math.abs(h-z)<3.5))continue
  if(Object.values(landmarks).some(([u,v])=>Math.abs(u-x)<8.6&&Math.abs(v-z)<7.9))continue
  if(shops.some(([u,v])=>Math.abs(u-x)<4.78&&Math.abs(v-z)<4.4))continue
  if(x>-64.53&&x<-32.16&&z>-56.2&&z<-23.22)continue
  if([-66,-32.2,-16.09,7.48,24.8,42.21,59.96].some(u=>Math.abs(u-x)<1.99))continue
  b.tree(x,z,.83+b.rnd()*.69,b.pick([0,1,2,3,4]))
 }
 for(const [x,z] of [[-8,-16.82],[0,-16.85],[-45,9],[-58,12],[-39,-12],[50,-40],[52,57],[-54,-13],[10,-20],[16,-22],[14,42],[-55,29]]){
  b.at(x,0,z,0,()=>{
   b.tree(0,0,1.16+b.rnd()*.54,b.pick([0,0,1,4]))
   for(let j=0;j<8;j++){
    const u=pi*j/4
    if(j%3)b.scrub(1.35*Math.sin(u),1.16*Math.cos(u),.64+b.rnd()*.34,.48+b.rnd()*.53,.012,b.pick([0xb1bda0,0xe8e6cf,0xe8d7a7]))
    else b.ball(0x747068,1.35*Math.sin(u),.07,1.16*Math.cos(u),.51,.28+b.rnd()*.187,.458,true)
   }
  })
 }
 for(let i=0;i<271;i++){
  const z=6+60*b.rnd(),s=b.rnd()>.5?1:-1
  if(Math.abs(z-35)<5.9)continue
  b.box(b.pick([0xa95936,0xcc8d38,0xe0ae54,0xd5946d,0xbc7755]),axis+s*(1.37+2.21*b.rnd()),.103,z,.082+b.rnd()*.16,.016,.174,b.rnd()*pi)
 }
 b.flush(root,'町家与枫林')
 actor(root,'hero',axis,.14,5.23,-.41).scale.setScalar(2)
 for(const [x,z,a] of [[-2.25,6,1],[-7.3,7,-2],[7.34,21.6,1.4],[16.43,26.73,-1.3],[-39,-23,1],[-32,-28,.5],[-17,22,-1.3],[-5.1,28,-2.4]]){
  actor(root,z<5||x>0?'worker':'guard',x,.12,z,a).scale.setScalar(1.54)
 }
 return tour(wheel)
}
export function tour(wheel?:T.Group):Stage{
 const wide={...mapShot('城下全景',-5,3,318),time:0}
 const keepShot={...mapShot('天守阁',axis,-7.82,100,5.52),time:10}
 const millShot={...mapShot('制材所',16,18.7),time:530/30+.8}
 const shots=[wide,keepShot,mapShot('朱桥',axis,34.8,76),mapShot('西田',-40.223,-31.63),mapShot('铁山',42.44,-32.39),mapShot('旅笼',-25.4,21.49),mapShot('大手门',-3.9751,70.62),mapShot('最远操作',axis,-7.82,184),millShot,{...mapShot('中轴纵览',axis,22,141),yaw:-5},mapShot('最小画宽',axis,-7.82,70,6)]
 const rail:[number,Shot][]=[[0,wide],[2.3,wide],[6.6,mapShot('大手通',axis,18,164)],[10,keepShot],[12,keepShot],[16.95,mapShot('东町',7.8,14,139)],[530/30,mapShot('收景',7.8,14,139)],[530/30+.8,millShot]]
 return {shots,duration:530/30+.8,sky:0xa1adb0,light:[-1,.75,-.26],fog:[11,137],frame(t){
  if(wheel)wheel.rotation.x=-t*.57
  const i=Math.max(1,rail.findIndex(([k])=>k>=Math.min(t,530/30+.8)))
  const [u,a]=rail[i-1],[v,d]=rail[i],f=ease(u,v,t)
  const at:Vec=point(a.at,d.at,f)
  return mapShot(d.name,at[0],at[2],a.distance!+(d.distance!-a.distance!)*f,at[1])
 }}
}

// Reused at the campaign map scale.
export {paddy, mine, mill, shed as loggingYard, waterWheel, watch}
