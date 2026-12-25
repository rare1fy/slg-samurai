import {Carpenter,beam,wood,cedar,red,blue,pine,gold,ink,pi,paper,sides} from './joinery'
import {storehouse,watch,inn,market,teaStand,freight} from './street'
import {wall} from './landscape'

// Plain open bays with occasional half-height daub walls. +Z is the working side.
export function shed(b:Carpenter,w:number,d:number,y:number){
 for(const s of sides){
  b.box(wood,s*w/2,y*.18,0,.14,y*.36,d)
  for(let i=-1;i<=1;i++){
   b.box(beam,s*w/2,y/2,i*d/2,.245,y,.245)
   b.box(0x78685c,s*w/2,.18,i*d/2,.46,.36,.46)
   b.bar(wood,[s*w/2,y*.62,i*d/2],[s*(w/2-.99),y-.13,i*d/2],.147,true)
  }
  b.box(cedar,0,y-.18,s*d/2,w+.5,.24,.24)
 }
 b.box(wood,0,y*.41,-d/2,w,y*.82,.17)
 b.box(cedar,0,y*.82,-d/2,w,.133,.233)
 // Cedar bark roof weighted down with stones. The dismantled downslope
 // exposes the joinery of the saw carriage when viewed along the mill race.
 const rise=.247*w,run=w/2+.64,a=Math.atan2(rise,run),len=Math.hypot(run,rise)
 const large=w>7
 for(const side of sides){
  const painted=side===1&&large
  const station=(t:number,z:number):[number,number,number]=>[side*run*t,y+rise*(1-t),z]
  for(let i=-3;i<=3;i++)b.bar(beam,station(-.021,d*i/6),station(1.03,d*i/6),.18,true)
  for(const j of [.22,.61,.96])b.box(cedar,run*side*j,y+rise*(1-j)+.11,0,.133,.14,d+1)
  for(let i=-5;i<=5;i++){
   const z=i*(d+.93)/11
   if(large&&side===-1&&i>=-3&&i<=3)continue
   const size=(i===-4||!large&&i===3)?.862:1
   b.box((painted?[0x927054,0x825d43,0x8b684f]:[0x6a5947,0x756047,0x877055,0x7d654e])[(i+5)%3],side*run*size/2,y+rise*(1-size/2)+.245,z,len*size,.112,(d+.93)/11-.026,0,-side*a)
  }
  for(const t of [.22,.79]){
   const x=side*run*t,v=y+rise*(1-t)+.35
   b.box(wood,x,v,0,.1,.115,d+1.14)
   for(let j=-2;j<=2;j++){
    if(large&&side===-1&&Math.abs(j)<2)continue
    b.box(0x635d53,x,v+.121,.218*d*j,.369,.162,.347,j*.21,-side*a)
   }
  }
 }
 b.box(beam,0,y+rise+.31,0,.421,.338,d+1.41)
 if(large){
  // Lifting frame straddles the log stack and rises above the uneven roof.
  for(const s of sides){
   for(const k of sides)b.bar(wood,[s*1.46,0,k*1.82],[s*.94,7.48,k*1.38],.24,true)
   b.bar(cedar,[s*.985,5.1,-1.51],[s*.94,7.15,1.41],.191,true)
   b.box(beam,0,7.39,s*1.42,3.31,.33,.34)
  }
  b.box(wood,-.91,7.67,1.56,.357,.364,8.89,0,0,-.083)
  b.bar(beam,[-1,5.18,1.51],[-1,8.09,4.81],.172,true)
  b.bar(ink,[-1.31,7.99,5.84],[-.48,7.99,5.84],.431)
  b.rod(beam,-.89,5.62,5.92,.054,4.96)
  for(let i=0;i<3;i++)b.bar(cedar,[-1.51+i*.59,3.15,3.76],[-1.51+i*.59,3.15,8.72],.297)
  for(const z of [4.63,7.18])b.box(ink,-.91,3.15,z,1.83,.64,.106)
  for(const k of sides)b.bar(beam,[-.89,4.31,5.92],[-.89,3.14,5.92+k*1.36],.054)
 }
}
function kiln(b:Carpenter){
 b.at(.19,0,-1.04,pi/2,()=>shed(b,4.9,6.84,3.24))
 b.rod(0x705648,-2.31,1.14,1.15,1.172,2.28,true)
 b.rod(0x9c7960,-2.31,1.74,1.15,1.03,.18)
 for(let j=0;j<8;j++){
  const s=1.62-j*.064
  b.box(j%3?0x7e665a:0x695b54,-2.31,2.48+.71*j,1.15,s,.716,s)
 }
 b.box(beam,-2.31,7.55,1.15,1.36,.236,1.36)
 b.box(ink,-2.31,.73,2.24,1,.87,.18)
 b.box(0xd8873c,-2.31,.47,2.36,.7,.22,.06)
 for(let j=0;j<5;j++){
  b.box(beam,1.12,.164+j*.242,2.34,2.41,.199,1.62)
  for(let d=-2;d<=2;d++)b.box(0x757375,1.12+d*.433,.288+j*.242,2.34,.386,.078,1.42)
 }
 b.at(2.69,0,-1.3,pi/2,()=>freight(b))
}
// Cylindrical granaries on piles. Exposed hoops and pegged thatch caps
// distinguish this store from the tall plaster kura even at map scale.
function riceBins(b:Carpenter){
 for(const d of sides)b.at(d*.49,0,d*2.53,-.15,()=>{
  const h=d===1?2.93:4.56
  for(const s of sides)for(const r of sides)b.box(beam,s*1.32,.57,r*1.32,.33,1.1,.33)
  b.box(wood,0,.984,0,4.17,.257,4.17)
  b.rod(0xab8b5b,0,h/2+1,0,1.98,h)
  for(let j=0;j<23;j++){
   const a=pi*j*2/23
   b.box(j%3?0x977249:0x826242,1.98*Math.sin(a),h/2+1,1.98*Math.cos(a),.561,h,.134,a)
  }
  for(let j=0;j<=3;j++)b.rod(beam,0,1.19+j*(h-.29)/3,0,2.17,.169)
  for(let j=0;j<9;j++)b.rod(j%2?0x886947:0x98744b,0,h+1+j*.223,0,2.58-j*.271,.341)
  b.rod(beam,0,h+3.09,0,.123,.93)
  b.box(wood,0,2.32,2.014,1.69,2.35,.25)
  for(const s of sides)b.box(beam,0,2.19+s*.731,2.171,1.71,.156,.086)
 })
}
function cottage(b:Carpenter){
 b.box(0xc9b088,0,1.28,0,6,2.56,4.8)
 for(const d of sides){
  for(let i=-2;i<=2;i++)b.box(beam,i*1.49,1.26,d*2.41,.146,2.53,.186)
  for(let k=0;k<4;k++)b.box(wood,0,.25+.146*k,d*2.44,6.19,.137,.116)
  b.box(ink,d*1.66,1.61,2.51,1.17,.86,.14)
  for(let i=-2;i<=2;i++)b.box(cedar,d*1.66+.21*i,1.61,2.605,.048,.86,.084)
 }
 b.box(beam,0,1.086,2.529,1.43,2.17,.1)
 for(let i=0;i<18;i++){
  const t=i/17
  b.box([0xa78858,0xa28255,0xac8b56,0x99805c][i%4],0,2.56+t*2.9,0,7.57-2.84*t,.224,6.51-6.16*t)
 }
 b.box(0x584437,0,5.627,0,5.31,.34,.457)
 for(const s of sides)for(const d of sides)b.bar(wood,[1.94*s,4.924,d*.73],[1.94*s,6.05,-d*.62],.094)
 b.fence([-4,0,4.03],[-1.76,0,4.03],3)
 for(let i=0;i<3;i++)b.ball(0xc09b5c,1.2+i,.58,3.1,.63,.608,.592,true)
}
function dye(b:Carpenter){
 b.at(-.89,0,-1.46,0,()=>inn(b,5.94,3.38,pine),.93)
 for(const x of [-3.9,3.86])b.rod(beam,x,1.56,3.49,.079,3.12)
 b.bar(wood,[-4.16,2.96,3.49],[4.16,2.96,3.49],.088)
 for(let i=-2;i<3;i++){
  const c=[0x4d6974,0x8a5146,0xddd1ac,0x637562,0x334764][i+2]
  b.box(c,i*1.43,1.941,3.49,1.33,2.12,.043)
  b.crest(i*1.43,2.231,3.532,.437,i===0?blue:paper)
  b.box(i===0?red:paper,i*1.43,1.14,3.49,1.33,.046,.081)
 }
 b.tub(3.13,.05,1.53,.528);b.tub(3.13,.05,.13,.498)
}
export function district(b:Carpenter,x:number,z:number,angle:number,theme:number){
 b.at(x,.01,z,angle,()=>{
  b.box(0x96826a,0,0,0,8.93,.068,8.36)
  switch(theme){
   case 0:cottage(b);break
   case 1:dye(b);break
   case 2:
    b.at(-.23,0,-1.51,0,()=>market(b,0x7a4036,true))
    b.at(-2.02,0,3,0,()=>teaStand(b,0xaf5941),.82)
    b.at(2.43,0,3,-1.22,()=>freight(b),.89)
    break
   case 3:b.at(-.77,0,-.58,0,()=>inn(b,6.61,6.29,blue));break
   case 4:kiln(b);break
   case 5:b.at(0,0,-.21,0,()=>storehouse(b),.915);break
   case 6:b.at(0,0,0,0,()=>watch(b),.84);b.banner(-3.3,2.67,0,blue);break
   case 7:
    b.at(-1.9,0,-1.5,pi/2,()=>shed(b,4.32,3.76,2.83))
    b.at(2.51,0,1.42,-pi/2,()=>market(b,pine,false),.82)
    b.at(-1.82,0,2.06,1.91,()=>freight(b))
    break
   default:b.house(7.83,5.69,3.74,3,blue)
  }
  b.tree(-4.37,-3.48,1.034,theme===3?1:0)
  if(theme%2===1)b.tree(3.54,-3.28,.793,4)
  for(let j=0;j<7;j++)b.scrub(4.17,j-3,.62+.36*b.rnd(),.48+.64*b.rnd(),0,j%3?0xe3e7ca:0xc5cab2)
 })
}
export function warehouse(b:Carpenter,id:number){
 if(id===1800){
  b.at(1.3,0,0,0,()=>cottage(b),1.45)
  b.at(-5.25,0,1.21,0,()=>shed(b,3.13,4.26,2.82))
 }else if(id===900){
  b.at(-1.436,0,-1.466,0,()=>storehouse(b),1.2)
  b.at(4.05,0,1.92,0,()=>shed(b,3.47,5.6,2.694))
 }else{
  b.at(-3.12,0,-1.38,0,()=>storehouse(b),.89)
  b.at(3.22,0,-1.24,0,()=>riceBins(b))
  b.fence([-6.13,0,4.21],[-2.17,0,4.21],4)
 }
 b.at(-1.24,0,6.47,1.496,()=>freight(b))
 for(const s of sides)for(let j=0;j<4;j++)b.tub((3+j)*s,.04,6.67,.468)
}
export function compound(b:Carpenter){
 // Kura wing, deep entrance, service garden and plaster perimeter
 b.box(0xa69376,0,.05,0,18,.13,13.34)
 wall(b,0,-6.55,18)
 for(const s of sides){
  wall(b,s*8.97,0,13,pi/2)
  wall(b,s*5.64,6.46,6.74)
 }
 b.at(-.16,0,-2.84,0,()=>inn(b,10,6.5,red))
 b.at(6.49,0,-1.26,-pi/2,()=>storehouse(b),.632)
 b.at(-5.48,0,3.51,.25,()=>teaStand(b,red))
 b.tree(-6.94,-.32,1.39,1)
 b.tree(5.55,4.33,.854,0)
 b.at(0,0,6.47,0,()=>b.roof(6.88,3.09,3.525,1.339,3))
 for(const s of sides){
  b.box(beam,2.33*s,1.65,6.48,.36,3.33,.36)
  b.lantern(2.05*s,2.37,7.15,.37)
 }
 b.box(beam,0,3,6.46,5.24,.54,.61)
 b.crest(0,3,6.83,.247,gold)
}
