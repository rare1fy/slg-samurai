import * as T from 'three'
import {gateZ,axis,bridgeZ,cityUnit} from '../../city-plan'
import {group, rng} from '../kit'
import {BrushFX} from '../brush-fx'
import {fire as flameBrush} from '../fire'
import {impacts} from '../raid-timing'
import {Carpenter, clamp, ease, pi, sides, ink, beam, wood} from './joinery'
import {gate, gateJoint, wallRun,forestEdge} from './landscape'
import {cart, mount, path, readShot, walk, watchPrisoner, type Key} from './procession'
import {disembark} from './disembark'
import {boarding} from './escort-acting'
import {worldStep} from '../custody'
import type {Actor, Builder, Shot, Stage, Vec} from './stage'

// The two streets share trades and construction details, but have independent
// geometry. The magistrate's approach is narrow. The market has a wider apron.
const plaster=0xd3cdbd, pine=0x515e56, indigo=0x3f4f58, smoke=0x423e3a,
 spruce=0x7e705e, clay=0x853e34, brass=0xb39661, mortar=0x847e72, oak=0x785f4c
const {sin,cos,atan2,hypot}=Math
type G=T.Group
const board=[0x9e7c5d,0xab8967,0x947455,0x997a5f], stones=[0x918779,0xa39b87,0xa39a89,0xb0a58e]

// Local ridge runs across X. Pitch, damage and repairs use a separate
// stream so the same street seed still places each tree, sign and cart.
const roofCover={
 slate:[0x353b42,0x424950,0x484f54,0x5b6266],
 shake:[0x51473e,0x695949,0x7a6955,0x907862],
 reed:[0x62513f,0x897454,0x9b865f,0xb39c72],
 copper:[0x34443f,0x4a605b,0x52645f,0x76837a]
}
type Cover=keyof typeof roofCover
const gableFill=new T.ExtrudeGeometry(
 new T.Shape([new T.Vector2(-.5,0),new T.Vector2(.5,0),new T.Vector2(0,1)]),
 {depth:1,bevelEnabled:false}
).translate(0,0,-.5).rotateY(-pi/2)
const leanFill=new T.ExtrudeGeometry(
 new T.Shape([new T.Vector2(-.5,0),new T.Vector2(.5,0),new T.Vector2(-.5,1)]),
 {depth:1,bevelEnabled:false}
).translate(0,0,-.5).rotateY(-pi/2)
function slope(b:Carpenter,w:number,run:number,fall:number,cover:Cover,seed:number){
 const rnd=rng(seed),a=atan2(fall,run),l=hypot(run,fall),p=roofCover[cover]
 const straw=cover==='reed',n=Math.ceil(w/(straw?.405:.52)),step=w/n
 const patch=Math.floor((.17+rnd()*.56)*n)
 // t measures distance down the slope. Offset along the plane normal so
 // even steep eaves keep a continuous shadow below the repaired boards.
 const course=(c:number,x:number,t:number,width:number,len:number,h:number,offset:number)=>{
  b.box(c,x,-fall*t+cos(a)*offset,run*t+sin(a)*offset,width,h,len,0,0,a)
 }
 course(p[0],0,.484,w,.965*l,.17,-.084)
 for(let i=0;i<n;i++){
  const x=(i+.5)*step-w/2,wear=i-patch
  const end=1-(wear===0?.071:.025*rnd()),old=wear===0||wear===1
  const c=old&&cover==='slate'?(wear?0x66584b:0x786453):p[rnd()<.67?1:2]
  course(c,x,end*.5,step+.003,end*l,straw?.29:.137,0)
  if(straw){
   course(p[rnd()<.5?2:3],x,.86,step*.81,l*(.245+.073*rnd()),.11,.133)
  }else if(!old&&cover!=='shake'){
   course(p[3],x-step*.46,end*.5,.063,end*l,.067,.081)
  }
  if(old||wear===-1){
   const moss=cover==='copper'?0x789080:cover==='reed'?0x6d6449:0x555943
   course(moss,x,.64+(.095*rnd()),step*.96,l*(.145+.17*rnd()),.036,straw?.165:.081)
  }
 }
 if(straw||cover==='shake'){
  for(const t of [.24,.73])course(beam,0,t,w+.044,.099,.086,straw?.2:.108)
  for(const s of sides)course(spruce,s*w*.36,.49,.067,.664*l,.071,straw?.241:.145)
 }else if(w>4){
  for(const t of [.27,.87])course(0x52473d,(patch+1)*step-w/2,t,step*2.43,.114,.077,.127)
 }
 for(const s of sides)course(beam,s*(w/2-.035),.49,.141,l,.23,-.113)
 course(beam,0,.947,w,.15,.16,-.18)
}
function pitched(b:Carpenter,w:number,d:number,y:number,rise:number,cover:Cover,seed:number,fill=oak){
 const p=roofCover[cover]
 b.put(gableFill,fill,0,y,0,w-.47,rise,d)
 for(const s of sides)b.at(0,y+rise,0,s===1?0:pi,()=>slope(b,w,d/2,rise,cover,seed+17*s))
 b.box(p[0],0,y+rise+.072,0,w+.19,.248,.386)
 b.box(cover==='reed'?oak:p[3],0,y+rise+.202,0,w+.25,.078,.29)
}
function gable(b:Carpenter,w:number,d:number,y:number,rise:number){
 b.at(0,0,0,pi/2,()=>pitched(b,d,w,y,rise,'slate',Math.round(d*181),plaster))
 const a=atan2(rise,w/2),len=hypot(w/2,rise)
 for(const s of sides){
  b.box(beam,w*.25*s,y+rise*.5-.09,d/2,len+.09,.25,.154,0,-s*a)
  b.box(0xb9b39e,w*.25*s,y+rise*.5,d/2+.08,len+.12,.069,.08,0,-s*a)
 }
}
function storehouse(b:Carpenter){
 const w=5.65,d=7.3
 b.box(plaster,0,2.86,0,w,5.72,d)
 for(let j=0;j<2;j++){
  const u=j?d:w,v=j?w:d
  for(const s of sides)b.at(0,0,0,(s===1?0:pi)+j*pi/2,()=>{
   b.box(0x44494c,0,.86,v/2,u+.13,1.72,.16)
   for(let i=0;i<=Math.floor(u/.76);i++){
    const x=(i-Math.floor(u/.76)/2)*.76
    for(const k of sides)b.box(0xa9a296,x,.881,v/2+.093,.041,1.67,.042,0,.46*k)
   }
   b.box(beam,0,1.68,v/2,u+.38,.131,.32)
   b.box(0xaba596,0,5.29,v/2,u+.06,.23,.081)
   if(j)for(const z of [-2.4,0,2.4]){
    b.box(0x959081,z,4.37,v/2,.92,1.18,.18)
    b.box(ink,z,4.37,v/2+.077,.66,.93,.064)
    for(const k of sides)b.box(oak,z+k*.118,4.37,v/2+.13,.067,.93,.07)
   }
  })
 }
 for(const s of sides){
  const x=s*1.29
  b.box(smoke,x,4.54,3.69,.93,1.27,.26)
  b.box(0x566861,x,5.23,3.89,1.48,.146,.87,0,0,.21)
  for(let k=-1;k<=1;k++)b.box(spruce,x+k*.236,4.54,3.855,.064,1.2,.09)
  b.box(oak,s*.774,1.41,3.79,1.52,2.82,.26)
  for(const y of [.53,2.19])b.box(ink,s*.774,y,3.951,1.54,.156,.088)
  b.ball(brass,s*.139,1.32,3.978,.087)
 }
 b.at(0,3.37,3.57,0,()=>slope(b,3.31,1.24,.42,'copper',358))
 gable(b,w+1.42,d+1.19,5.5,2.97)
 // High, louvred rice vent and a timber hoist above the loading hatch.
 b.box(beam,0,8.16,-.83,1.63,1.95,3.38)
 for(const s of sides)for(const y of [8.13,8.49,8.85])
  b.box(spruce,.856*s,y,-.83,.17,.138,3.42,0,-s*.44)
 b.at(0,0,-.83,pi/2,()=>pitched(b,3.88,2.43,9,.492,'copper',124))
 b.box(beam,0,6.23,3.99,.23,.239,1.65)
 b.bar(oak,[0,5.37,3.66],[0,6.17,4.49],.157,true)
 b.rod(0x967c56,0,5.285,4.673,.034,1.84)
 b.box(oak,0,4.351,4.662,1.06,.136,.165)
 for(const s of sides)b.bar(0x9d8158,[0,4.94,4.673],[.48*s,4.334,4.673],.034)
 b.tub(2.18,.07,4.15,.418)
 b.tub(-2.24,.07,4.23,.39)
}
// Paper screens and heavy shutters share the lower timber frame.
function lattice(b:Carpenter,x:number,y:number,z:number,w:number,h:number,bright:boolean){
 b.box(bright?0xd2ba89:0x3d3734,x,y,z,w,h,.13)
 for(const s of sides)b.box(beam,x,y+h*s/2,z+.063,w+.15,.12,.161)
 const count=Math.ceil(w/.27)
 for(let j=0;j<=count;j++)b.box(oak,x+(j/count-.5)*w,y,z+.089,.078,h,.073)
 if(bright)b.box(oak,x,y,z+.096,w,.072,.084)
}
function dryingDeck(b:Carpenter,width:number,side:number,cloth:number){
 const x=side*width*.339,dw=width*.307
 b.at(x,3.885,0,0,()=>{
  for(let i=0;i<12;i++)b.box(board[i%4],0,0,(i-5.5)*.476,dw,.146,.46)
  b.fence([side*(dw/2-.05),.08,-2.78],[side*(dw/2-.05),.08,2.78],6,.73,oak)
  b.fence([-dw*.48,.08,-2.78],[dw*.48,.08,-2.78],3,.73,oak)
  for(const s of sides)b.rod(beam,dw*.25*side,1.064,1.72*s,.067,2.12)
  b.bar(spruce,[dw*.25*side,2.1,-2.02],[dw*.25*side,2.1,2.02],.073)
  for(let j=-1;j<=1;j++){
   const c=j===0?0xa9997c:j===1?cloth:0x495454
   b.box(c,side*dw*.25,1.497+j*.09,j*1.011,.134,1.304-j*.18,.92)
   b.box(0xb7a079,side*dw*.25,1+j*.18,j*1.011,.143,.074,.93)
  }
  for(const s of sides){
   b.box(0x9b8058,0,.339,2.191+s*.248,dw*.76,.524,.48)
   b.box(beam,dw*.226*s,.339,2.191,.092,.546,1.015)
  }
 })
}
function upperHall(b:Carpenter,w:number,h:number,cloth:number,seed:number){
 const hero=w>10.7,side=hero||seed%2===0?1:-1,span=w*.687,mid=-side*w*.1565
 b.box(oak,0,3.69,0,w+.19,.343,5.76)
 b.box(0xbab19d,mid,(3.8+h)*.5,0,span,h-3.8,5.67)
 for(const s of sides){
  b.box(beam,mid+span*.494*s,(3.8+h)*.5,0,.134,h-3.8,5.78)
  lattice(b,mid+s*span*.244,(h+3.81)/2,2.903,span*.448,h-4.51,false)
 }
 b.box(beam,mid,h-.145,2.893,span+.15,.279,.217)
 b.box(beam,0,3.942,3.13,w+.29,.19,1.04)
 b.fence([-w*.485,4,3.51],[w*.485,4,3.51],12,.78,oak)
 b.at(0,3.563,2.573,0,()=>slope(b,w+.86,1.975,.566,hero?'copper':'shake',seed+47))
 dryingDeck(b,w,side,cloth)
 if(hero){
  // The separate sign and pair of lanterns in postroad sit at z=4.32–4.47.
  // A projecting gable shelters the upstairs corridor without covering them.
  b.at(mid,0,-.41,0,()=>pitched(b,span+.994,6.28,h,1.994,'slate',seed))
  b.box(oak,0,h-.098,3.31,4.31,.217,1.665)
  for(const s of sides){
   b.box(beam,2.048*s,(h+3.805)/2,3.946,.182,h-3.805,.18)
   b.bar(oak,[2.048*s,h-.946,3.946],[1.23*s,h-.134,3.946],.138,true)
  }
  b.at(0,0,2.08,pi/2,()=>pitched(b,4.25,4.89,h,2.326,'copper',seed+63,0xbab095))
  for(const s of sides){
   b.bar(beam,[0,h+2.28,4.179],[s*2.417,h,4.179],.17,true)
   b.box(beam,s*.787,h+.741,4.024,.126,1.482,.145)
  }
  b.box(beam,0,h+1.027,4.03,.197,2.076,.158)
  b.box(beam,0,h+.547,4.059,3.634,.184,.197)
  b.box(beam,0,4.34,4.059,5.215,.144,.211)
 }else if(seed%3===1){
  b.at(mid,0,0,0,()=>gable(b,span+.875,6.77,h,1.8))
 }else{
  b.at(mid,0,0,0,()=>pitched(b,span+.972,6.871,h,1.7,seed%3?'shake':'slate',seed))
 }
}
export function forgeMouth(w:number,h:number):Vec{return [-w*.216,h+2.819,-.799]}
function workshop(b:Carpenter,w:number,h:number,cloth:number,seed:number){
 const forge=cloth===0x8a4a3d||cloth===0x405468,straw=cloth===pine||cloth===0x886a4c||w===6.21
 if(forge){
  // The foundry has a single broad sooty lean-to and an open chimney pot.
  b.at(0,h+1.105,-3.21,0,()=>slope(b,w+.92,6.53,1.116,'shake',seed))
  b.put(leanFill,smoke,0,h,-.01,w,1.046,5.76)
  const [x,y,z]=forgeMouth(w,h)
  for(let i=0;i<5;i++)b.box(i<2?0x766255:0x514640,x,h+.282+i*.53,z,1.28-.084*i,.544,1.31-.084*i)
  b.box(smoke,x,h+2.71,z,1.24,.177,1.294)
  b.box(0x211f21,x,y-.012,z,.792,.024,.824)
  for(const s of sides){
   b.box(0x625850,x+s*.48,h+2.88,z,.16,.28,1.072)
   b.box(0x625850,x,h+2.88,z+s*.46,.981,.28,.16)
  }
 }else{
  b.at(0,0,-.045,0,()=>pitched(b,w+.98,6.816,h,straw?2.056:1.245,straw?'reed':'shake',seed))
  if(straw)for(const s of sides)for(const t of sides)
   b.bar(beam,[s*w*.367,h+1.658,.753*t],[s*w*.367,h+2.65,-.474*t],.082)
  else{
   b.box(beam,.024,h+1.331,0,w*.59,.856,1.448)
   for(const s of sides)for(const i of [-2,-1,0,1,2])
    b.box(spruce,i*w*.112,h+1.415,.737*s,.129,.651,.118)
   pitched(b,w*.677,1.979,h+1.755,.482,'copper',seed+56)
  }
 }
 b.at(0,3.598,2.584,0,()=>slope(b,w+.62,1.803,.659,forge?'slate':'shake',seed+143))
 // Requisitioned shops retain their old trade signs over the boarded doors.
 b.at(-w*.414,2.106,4.056,-.175,()=>{
  b.box(beam,0,0,0,1.06,1.415,.13)
  b.box(forge?0x7a3932:0x504c41,0,0,.074,.941,1.299,.052)
  if(forge){
   b.box(0xd1be9b,-.07,-.072,.125,.132,.932,.062,0,-.587)
   b.box(0xd1be9b,.155,.28,.126,.61,.253,.062,0,-.587)
   b.box(0xb5976a,0,-.464,.126,.734,.087,.062)
  }else{
   b.box(0xd3c097,0,0,.128,.506,.508,.063,0,pi*.25)
   b.box(beam,0,0,.162,.269,.266,.057,0,pi*.25)
   for(const s of sides)b.box(brass,0,.462*s,.128,.763,.078,.063)
  }
 })
}
function inn(b:Carpenter,w:number,h:number,cloth:number){
 const two=h>5,base=two?3.789:h,seed=(Math.round(100*h+13*w)^cloth)>>>0
 b.box(beam,0,base*.5,0,w,base,5.7)
 b.box(two?0xb9ad97:0x98846a,0,base*.55,0,w+.04,base*.81,5.79)
 b.box(spruce,0,.24,.61,w+.31,.4,7.1)
 for(const j of [-1,0,1])lattice(b,j*w*.33,1.66,2.91,w*.322,2.42,j!==0&&two)
 for(const j of [-3,-1,1,3])b.box(beam,j*w/6,base/2,2.944,.155,base,.19)
 for(const s of sides){
  b.box(beam,s*w*.492,1.57,3.88,.17,3.14,.17)
  if(two&&s===1)b.lantern(s*w*.426,2.21,4.086,.213,0xbba67f)
  b.box(oak,s*w/2,base*.49,0,.22,.24,5.82)
  b.box(beam,s*w/2,base*.5,-2.85,.22,base,.22)
  for(const z of [-1.43,0,1.43])b.box(beam,s*w*.5,base/2,z,.148,base,.15)
 }
 b.box(beam,0,2.913,3.86,w+.34,.187,.188)
 const bay=w*.094
 for(let j=-3;j<=3;j++){
  const lost=!two&&(j===-1||j===3),hh=lost?.435:.854
  b.box(cloth,j*bay,2.794-hh*.5,3.93,bay-.024,hh,.05)
  b.box(0xbfae82,j*bay,2.912-hh,3.958,bay-.055,.037,.022)
  if(!(j%2))b.crest(j*bay,2.41,3.965,.204,plaster)
 }
 if(two)upperHall(b,w,h,cloth,seed)
 else workshop(b,w,h,cloth,seed)
 b.box(oak,w*.24,.693,4.44,2.36,.176,.568)
 for(const j of sides)b.box(beam,w*.24+j*.86,.348,4.44,.141,.68,.46)
}
function watch(b:Carpenter){
 for(const s of sides)for(const j of sides){
  b.box(0x77736b,s*1.61,.36,j*1.61,.81,.72,.81)
  b.box(beam,s*1.61,5.3,j*1.61,.338,9.68,.338)
  b.bar(oak,[s*1.61,.78,j*1.61],[-s*1.61,3.81,j*1.61],.218,true)
  b.bar(oak,[s*1.61,4.16,j*1.61],[s*1.61,7.06,-j*1.61],.218,true)
 }
 for(const y of [3.941,7.118]){
  b.box(beam,0,y,0,4.76,.417,4.76)
  for(let j=-5;j<=5;j++)b.box(j%3?spruce:oak,j*.445,y+.22,0,.438,.153,4.92)
 }
 for(let j=0;j<4;j++)b.at(0,7.33,0,j*pi/2,()=>b.fence([-2.24,0,2.23],[2.24,0,2.23],6,1.16,0x713e32))
 for(const s of sides){
  b.bar(oak,[2.447,.08,s*.374],[1.614,4.097,s*.374],.11,true)
  b.box(beam,s*1.61,9.927,0,.224,.231,3.98)
  b.bar(oak,[s*1.61,8.827,-1.61],[s*1.61,9.96,-.534],.192,true)
 }
 for(let j=1;j<=9;j++)b.box(spruce,2.447-j*.083,j*.4,0,.086,.094,.872)
 // Bell faces the open edge. A short weather roof protects the rear bay.
 b.box(beam,0,9.94,.741,3.99,.29,.36)
 b.rod(0x544f40,0,9.13,.741,.612,1.38,true)
 b.rod(0x98764a,0,8.49,.741,.74,.24)
 b.rod(0x8a7050,0,9.53,.741,.542,.105)
 b.at(0,0,-.797,0,()=>pitched(b,4.923,3.276,10.115,1.322,'copper',3471))
 b.rod(beam,-1.61,10.554,1.608,.079,6.197)
 b.rod(brass,-1.61,13.643,1.608,.119,.189,true)
 b.at(-1.61,13.218,1.608,-.27,()=>{
  for(let i=0;i<8;i++){
   const h=[1.18,1.14,1.08,.94,.97,.77,.52,.31][i]
   b.box(i===1?0xb49974:0x843c34,i*.346+.174,-h/2-i*.067,.132*sin(i),.37,h,.063,-.325*cos(i))
  }
 })
 b.banner(-1.74,2.41,.15,indigo,.86)
}
function market(b:Carpenter,cloth:number,wide:boolean){
 const w=wide?5.97:4.35
 b.box(oak,0,.58,1.66,w,1.16,1.25)
 b.box(spruce,0,1.136,1.64,w+.34,.19,1.44)
 for(const s of sides){
  for(const d of sides)b.box(beam,s*w*.5,1.57,d*1.63,.171,3.14,.171)
  b.box(beam,0,3.123,1.633*s,w*1.211,.133,.144)
  b.box(oak,w*.5*s,3.414,0,.14,.67,.14)
  for(const d of sides)b.bar(beam,[w*.5*s,3.698,0],[w*.5*s,2.796,2.533*d],.121,true)
 }
 b.box(beam,0,3.756,0,w*1.31,.129,.118)
 for(let j=-5;j<=5;j++)for(const d of sides){
  const x=j*w*.108,c=wide?(Math.abs(j)===4?0x998b70:cloth):j%3===0?0x8c7d61:0x766b55
  const torn=(j===-3&&d===1)||(j>=2&&d===-1)
  const length=torn?(j===3||j===-3?.289:.63):1
  b.box(c,x,3.722-.432*length,d*1.24*length,w*.109,.11,2.67*length,0,0,.335*d)
  if(!torn)b.box(c,x,2.665+.055*sin(j),d*2.51,w*.108,.49-.11*sin(j),.08)
  else b.bar(oak,[x,3.661,0],[x,2.786,d*2.479],.082,true)
 }
 if(wide){
  b.box(beam,0,2.649,2.58,1.418,.68,.093)
  b.crest(0,2.644,2.637,.245,brass)
 }
 for(let j=-2;j<=2;j++){
  const x=w*.189*j
  b.box(wood,x,1.264,1.681,w*.172,.174,.862)
  b.ball(0xb29b74,x,1.533,1.68,.371,.237,.363,true)
  b.box(smoke,x,1.532,1.68,.083,.428,.647)
 }
 for(let i=0;i<6;i++)b.tub((i%3-1)*1.11,.08,-Math.floor(i/3)*1.06,.441)
 b.bar(beam,[-w/2,1.19,2.34],[w/2,2.24,2.34],.115,true)
}

// The fire ran through the east half of the party wall. Broken timbers
// point back into the lot so even the longest fallen beam clears the road.
export function ruin(b:Carpenter,w:number){
 const char=0x302e2e
 b.box(0x65625d,0,.17,0,w,.34,6.33)
 b.box(0x3b3733,w*.12,.346,-.189,w*.641,.021,4.41,.19)
 for(let j=-3;j<=3;j++){
  const u=j*w/6,h=j<0?3.86:1.09+b.rnd()*1.27
  b.box(char,u,h/2,2.68,.227,h,.246)
  const back=[3.91,3.77,3.82,3.47,2.21,1.16,.94][j+3]
  b.box(char,u,back/2,-2.54,.257,back,.287)
  if(j<3)b.box(j<0?0xa29882:0x70665a,u+w/12,back/2,-2.79,w/6,back-.137,.39)
  if(j<0){
   b.bar(char,[u,5.03,0],[u,3.63,3.11],.178,true)
   b.bar(char,[u,5.03,0],[u,3.737,-2.908],.178,true)
   for(let i=0;i<3;i++){
    const part=[1,.957,.731,.817,.919,.546,.691,.412,.149][(j+3)*3+i]
    b.box(i===1?0x4d5050:0x404343,u+(i+.5)*w/18,5.164-.682*part,-1.49*part,w/18+.016,.203,3.276*part,0,0,-.429)
   }
  }else b.bar(char,[u,.42,2.8],[u-.29,back,-2.51],.21,true)
  for(let i=0;i<4;i++){
   const c=b.pick([0x454344,0x585351,0x726658]),y=.436+b.rnd()*.277,z=b.rnd()*3.68-.986
   b.box(c,u*.864,y,z,.422,.231,.861,b.rnd()*3,b.rnd()*.51)
  }
 }
 b.box(char,-w*.25,3.61,-2.58,w*.53,.224,.369)
 b.box(char,-w*.25,5.031,0,w*.53,.197,.296)
 b.box(char,-w*.29,3.67,2.62,w*.56,.32,.28)
 b.bar(char,[-w*.1,3.65,2.62],[w*.36,.34,3.255],.264,true)
 b.bar(0x54463c,[-w*.41,.574,2.417],[w*.32,.781,-2.193],.298,true)
 for(let i=0;i<4;i++)b.box(i%2?0x67564a:char,-w*.37,4.981-i*.34,.421+i*.71,w*(.31-.041*i),.104,.331,0,0,.434)
}

// Break the straight street into independent blocks so that close views cull
// the vendors and roof details behind the camera.
function townscape(root:G,front:number,end:number,marketStreet:boolean){
 const rnd=rng(marketStreet?741:344)
 const centre=marketStreet?-3.2:0,half=marketStreet?10.56:7.69
 const b=new Carpenter(81),length=end-front,z0=(front+end)/2
 b.box(0x86846c,0,-.49,z0,270,.89,length+310)
 b.box(0x897c67,centre,-.045,z0,half*2+10,.094,length+.21)
 b.box(0xb1a38d,centre,-.012,z0,2*half,.052,length)
 for(let j=0;j<length*6;j++){
  const x=(rnd()-.5)*2*half
  b.box(b.pick([0xad9f86,0xb6a791,0xa99b87,0xbeb19b]),centre+x,.021+rnd()*.003,front+rnd()*length,.14+rnd()*.84,.009,.057+rnd()*.29,.18*rnd())
 }
 for(const s of sides){
  for(let j=0;j<length;j++){
   const z=front+j+.5,x=centre+s*half
   b.box(b.pick(stones),x,.066,z,1.29,.186,.986)
   b.box(b.pick(board),x+s*.799,.061,z,.15,.167,.998)
   b.box(0x675748,x-s*.887,.018,z,.326,.025,1)
   if(j%10!==0)b.box(0x778d7e,x-s*.887,.036,z,.227,.02,1)
   if(j%9===4)for(let i=-1;i<=1;i++)b.box(oak,x-s*.877,.079,z+.29*i,.662,.095,.216)
   for(const a of [-1,1])b.box(j%7?0x998c78:0xa9977f,centre+s*2.85+a*.878+.07*sin(z*.57),.023,z,.092,.017,.934)
  }
 }
 // Staggered ridges, a tree line, and muted cypress/persimmon clumps.
 for(let tier=0;tier<3;tier++)for(let i=-10;i<=10;i++){
  const h=(11+tier*12)*(1+rnd())
  b.ball(b.pick([0x647d79,0x536e68,0x618379]),i*15,-4,front-62-tier*29-rnd()*15,24,h,17)
 }
 for(let i=0;i<43;i++){
  const x=-35+1.953*i
  b.tree(x,front-14-rnd()*26,1.274+(Math.abs(x)<8?1.16:2.71)*rnd(),i%3?0:4)
 }
 for(let i=0;i<97;i++){
  const x=33*cos(2.42*i),z=front-16+rnd()*24
  if(Math.abs(x)<15||z>front+4)continue
  b.scrub(x,z,2+rnd()*1.5,1.4+rnd()*1.56,.01,b.pick([0xb5c3a5,0xd6d4a9,0x859384]))
 }
 for(const s of sides)for(let i=0;i<length/3;i++){
  const z=front+i*3,h=3+7*rnd()
  b.tree(s*(half+19+rnd()*13),z,1.09+h*.187,b.pick([0,4,4,0,3]))
 }
 b.flush(root,'砂地与远山')
 forestEdge(root,-51,front-20,110,0,395,51)
 for(const side of sides)forestEdge(root,side*38,front+(side<0?72:-8),84,-side*pi/2,1215+side)
 for(const s of sides){
  const trades=marketStreet?(s<0?[0,3,2,4,1,2,0,4,3,1,4]:[1,2,4,0,3,2,1,0,2,1,4]):(s<0?[4,1,2,0,4,3,0,1,2,4,0]:[0,3,4,2,0,1,0,4,1,2,3])
  const back=centre+s*(half+(marketStreet?13.4:10.5))
  wallRun(b,back,front,back,end,3.5)
  b.flush(root,'町屋背墙')
  let z=front+9
  for(let j=0;z<end-1;j++){
   const kind=trades[j%trades.length],w=kind===0?8.9:kind===1?7.66:kind===2?6.8:kind===3?5.9:7.3
   // Loading bay on the near left keeps the last fire visible from the long lens.
   const bay=marketStreet&&s<0&&z>35&&z<59?2.42:0
   const x=centre+s*(half+(kind===2?3.5:kind===3?4.78:4.54)+rnd()*.5+bay)
   const cloth=b.pick([pine,0x4f6072,0x8a4a3d,0x886a4c,0x405468])
   b.at(x,0,z,-s*pi/2,()=>{
    if(kind===0)inn(b,w,6.17+rnd()*.64,cloth)
    if(kind===1)storehouse(b)
    if(kind===2)ruin(b,w)
    if(kind===3)watch(b)
    if(kind===4){
     inn(b,w,3.97,cloth)
     for(const d of sides)b.bar(spruce,[-w*.42,1.668+d*.81,3.22],[w*.42,1.668-d*.81,3.22],.156,true)
    }
    if(j%2===0)b.banner(-w*.53,4.79,.18,cloth,.81)
    if(j%3===1)b.tree(w*.71,2.05,.849+1.02*rnd(),j%2?0:4)
   })
   if(j%3===0){
    b.tree(x-s*4.99,z-w*.69,1.16,0)
    b.tub(x-s*5.31,.114,z-w*.542,.383)
   }else if(j%3===2)b.tree(x-s*(marketStreet&&s>0&&z>5?1.15:3.84),z-w*.706,1.34,1)
   z+=w+2.84+1.74*rnd()
   if(j%4===3||z>=end-1)b.flush(root,s>0?'东町':'西町')
  }
 }
}


// A requisitioned tea bench now holds the checkpoint ledger and spears.
function teaStand(b:Carpenter,cloth:number){
 for(const side of sides){
  b.box(beam,side*1.176,1.42,0,.151,2.84,.15)
  b.box(spruce,side*.842,.411,.638,.211,.822,.89)
 }
 b.box(beam,0,2.75,0,2.691,.132,.19)
 b.box(0x68675c,0,2.851,0,2.983,.111,2.451,0,0,.211)
 b.box(cloth,0,1.797,-.39,2.23,1.676,.056)
 b.crest(0,1.96,-.347,.318,0xc3b591)
 b.box(oak,0,.919,.608,2.34,.171,.991)
 b.box(plaster,.272,1.04,.62,.55,.068,.42,.12)
 b.tub(-.762,.98,.61,.174)
 for(let j=0;j<3;j++)spear(b,1.29+j*.211,.46,.146)
}
function spear(b:Carpenter,x:number,z:number,slope:number){
 b.bar(beam,[x,0,z],[x+slope,3.32,z],.047)
 b.rod(0xbebdb2,x+slope,3.565,z,.082,.519,true)
 b.rod(clay,x+slope,3.21,z,.066,.198)
}
function barricade(b:Carpenter){
 for(const side of sides){
  b.bar(beam,[-1.94,.68+side*.18,0],[1.94,.68+side*.18,0],.097)
  for(const x of [-1.44,0,1.44])b.bar(oak,[x,.044,-side*.669],[x,1.466,side*.738],.119)
 }
 for(const x of [-1.44,0,1.44])b.rod(0xb9a276,x,.727,0,.216,.191)
}

// One wind front moves the pale seed heads and the loose fragments together.
function crosswind(root:G,c:number,h:number,first:number,end:number){
 const random=rng(443),pose=new T.Object3D(),color=new T.Color()
 const reeds=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),768)
 const drift=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshLambertMaterial(),154)
 root.add(reeds,drift);reeds.frustumCulled=drift.frustumCulled=false
 const data=Array.from({length:384},(_,i)=>{
  const patch=Math.floor(i/12)
  const x=c+(patch%2?1:-1)*(h-.69-random()*1.16),z=first+(end-first)*patch/32+random()*2.76
  reeds.setColorAt(2*i,color.setHex(i%3?0x918054:0xa8976d))
  reeds.setColorAt(2*i+1,color.setHex(i%4?0xe1d2ac:0xc6b68a))
  return {x,z,height:.573+random()*.841,seed:random()*6}
 })
 for(let i=0;i<drift.count;i++)drift.setColorAt(i,color.setHex([0xd6caa9,0xa49060,0x7e6c4d,0xbda66e][i%4]))
 return (t:number)=>{
  for(let i=0;i<data.length;i++){
   const {x,z,height,seed}=data[i]
   const a=.294+.163*sin(t*3+z*.48+seed)+.36*Math.max(0,sin(t*2.34+.33*x-.36*z))**3
   pose.rotation.set(0,0,a)
   for(let j=0;j<2;j++){
    const k=height*(j?1.124:.5)
    pose.position.set(x-k*sin(a),.078+k*cos(a),z)
    pose.scale.set(j?.081:.026,height*(j?.312:1),j?.061:.022)
    pose.updateMatrix();reeds.setMatrixAt(2*i+j,pose.matrix)
   }
  }
  for(let i=0;i<drift.count;i++){
   const batch=Math.floor(i/7),f=(t*.262+batch*.618+i*.0071)%1
   const amp=sin(f*pi),z=first+(end-first)*((batch*.3819)%1)
   pose.position.set(c+(1-2*f)*(h+3)+1.29*sin(i*104),.175+amp*(.67+.57*cos(i+5*f)+.731*(batch%3)),z+f*3.89+sin(t*3.2+i))
   pose.scale.set(.126+.193*(i%3),.013,.052).multiplyScalar(amp)
   pose.rotation.set(t*6+i,.16*cos(t+i),.186*sin(i+t*4))
   pose.updateMatrix();drift.setMatrixAt(i,pose.matrix)
  }
  reeds.instanceMatrix.needsUpdate=drift.instanceMatrix.needsUpdate=true
 }
}
function freight(b:Carpenter){
 b.box(oak,0,.521,0,1.529,.196,2.032)
 for(const s of sides){
  b.box(spruce,s*.59,.493,1.396,.096,.096,1.863,0,0,.173)
  b.at(.848*s,.496,0,pi/2,()=>{
   for(let j=0;j<12;j++){
    const a=j*pi/6,c=(j+1)*pi/6
    b.bar(beam,[.498*sin(a),.498*cos(a),0],[.498*sin(c),.498*cos(c),0],.076)
    b.bar(oak,[0,0,0],[.498*sin(a),.498*cos(a),0],.048,true)
   }
   b.box(smoke,0,0,0,.202,.202,.151)
  })
 }
 for(let k=0;k<5;k++){
  const y=k===4?1.63:.972,x=k===4?0:k%2?.392:-.392,z=k===4?0:k<2?.46:-.46
  b.ball(0xc7ab78,x,y,z,.454,.442,.546,true)
  b.box(0x806148,x,y,z,.068,.787,.838)
 }
}
function streetLife(root:G,actor:Parameters<Builder>[1],isRaid:boolean){
 const b=new Carpenter(isRaid?304:168)
 const c=isRaid?-3.2:0,h=isRaid?10.56:7.69
 const rnd=rng(8743),traders:((t:number)=>void)[]=[]
 const limit=isRaid?60:121,first=isRaid?-30:12
 const blanket=[clay,0x575f57,0x84785d,indigo]
 for(let i=0;i<11;i++){
  const side=i%2===0?1:-1,z=first+(limit-first)*i/11+2*rnd()+(isRaid&&i===7?4.76:0)
  const shift=side===1?2:1.8,x=c+side*(h-shift)
  const place=(fn:()=>void)=>b.at(x,.038,z,-side*pi/2+.171*rnd(),fn)
  if(i%4===0||i===5)place(()=>teaStand(b,blanket[(Math.floor(i/2)+1)%4]))
  else if(i%4===1)place(()=>freight(b))
  else if(i%4===2)place(()=>{
   for(let j=0;j<4;j++)b.tub((j-1.5)*.95,0,0,.431)
   b.banner(-1.822,-.35,.26,blanket[i%4],1.076)
  })
  else place(()=>market(b,blanket[i%4],false))
  const sx=c+side*(h-(isRaid?6.25:4.013))
  const worker=actor(root,i%3===1?'worker':'guard',sx,.056,z+1.142)
  const route:Key[]=isRaid?[[0,sx,z+1.142],[1.6+i*.184,sx,z+1.142],[3.2+i*.184,sx,z-1.6],[4.94+i*.184,sx,z-4.4]]:
   [[0,sx,z+3.87],[4+i*.493,sx,z-.909],[9+i*.493,sx,z-.909],[15+i*.493,sx,z-2.322]]
  traders.push(t=>walk(worker,route,t,.057,side*pi*.5))
  if(i%3===1){
   const customer=actor(root,'archer',sx,.061,z-.63)
   const spare:Key[]=isRaid?[[0,sx,z-.63],[1+i*.206,sx,z-.63],[3.8+i*.206,sx,z-5.9]]:
    [[0,sx,z-1.62],[12+i*.359,sx,z+3.74]]
   traders.push(t=>walk(customer,spare,t,.071,side*pi*.5))
  }
 }
 const gust=crosswind(root,c,h,first-6,limit)
 for(const z of isRaid?[-17.1,6.9]:[26.5,69.3,98.69]){
  for(const side of sides){
   const x=c+side*(h-3.01)
   b.at(x,.078,z+side*1.67,.164*side,()=>barricade(b))
   b.banner(x+side*1.28,z+side*1.67-.62,.069,side<0?indigo:clay,1.139)
   spear(b,x+side*.744,z+side*1.67-.582,.16)
  }
 }
 for(let i=0;i<600;i++){
  const s=i%2?1:-1
  const z=first+(limit-first)*rnd(),x=c+s*(h-.51-rnd()**2*4.953)
  b.box(b.pick([0xac7344,0x996346,0x86724f,0xb78c4d]),x,.067,z,.085+rnd()*.085,.03,.146+rnd()*.11,rnd()*pi)
 }
 b.flush(root,'街道关卡与守备')
 return (t:number)=>{gust(t);traders.forEach(move=>move(t))}
}

// The gate is the continuity landmark on the way in and when the runners
// emerge. Keep the approach open between the two sets of steps.
export function precinct(root:G,x:number,z:number,compact=false){
 const b=new Carpenter(49)
 b.at(x,0,z,0,()=>{
  const depth=compact?8.16:19.44,center=1.56-depth/2
  b.box(0x968978,0,.48,center,24,.96,depth)
  b.box(0xb9ae99,0,.985,center,24,.079,depth)
  b.at(0,1.02,0,0,()=>gate(b,true))
  for(let j=0;j<7;j++){
   const y=1.018-j*.139
   b.box(stones[(j+1)%4],0,y-.109,1.53+j*.311,5.61,.222,.455)
   b.box(0xc4baa4,0,y-.035,1.727+j*.311,5.65,.08,.091)
  }
  for(let j=0;j<8;j++)for(let i=-3;i<=3;i++){
   b.box(b.pick([0xb8ab98,0xb5a88e,0xada08b,0xb2a995]),i*.829,.042,3.947+j*.541,.819,.047,.525)
  }
  for(const s of sides){
   const edge=s*(compact?11.56:11.82)
   b.at(0,1.02,0,0,()=>{
    wallRun(b,s*gateJoint,0,edge,0,2.42)
    // The live keep has its own side walls. The longer courtyard in
    // the standalone street set needs a back wall and two returns.
    if(!compact){
     wallRun(b,edge,0,edge,-17.63,2.42)
     wallRun(b,edge,-17.63,0,-17.63,2.42)
    }
   })
   b.bar(0x726959,[s*2.954,.41,3.79],[s*2.954,1.38,1.5],.45,true)
   b.at(s*3.27,0,3.456,0,()=>{
    b.box(mortar,0,.197,0,.953,.389,.95)
    b.rod(0x726f69,0,.831,0,.239,.992,true)
    b.box(mortar,0,1.273,0,.78,.175,.78)
    b.box(0xe4c58b,0,1.61,0,.547,.549,.547)
    for(const u of sides)for(const v of sides)b.box(smoke,u*.28,1.602,v*.28,.076,.58,.076)
    b.box(0x686763,0,1.98,0,.74,.214,.74)
    b.rod(0x615d5b,0,2.171,0,.349,.241,true)
    b.ball(brass,0,2.35,0,.156,.218,.156)
   })
   b.at(6.86*s,0,4.62,0,()=>{
    b.box(0x867e6f,0,.256,0,3.17,.5,3.28)
    b.box(0x727b59,0,.53,0,3.01,.241,3.1)
    b.tree(0,0,s===1?1.71:1.23,s===1?1:0,.51)
    for(let i=0;i<7;i++)b.scrub(1.29*cos(i),1.26*sin(i),.63,.42+.56*b.rnd(),.61,b.pick([0xcddab6,0xd2cd93,0xebb775]))
   })
   b.banner(s*4.32,2.11,0,s===1?indigo:clay,1.12)
   if(!compact)b.at(s*8.33,1.05,-10.74,.13*s,()=>inn(b,8.9,6.57,indigo))
  }
  if(!compact)b.at(2.7,0,-32,0,()=>watch(b),1.63)
  b.box(0x382f2a,0,2.81,-3.11,5.12,3.62,.46)
  b.box(0x706051,0,1.075,-1.39,4.74,.119,4.24)
  for(let i=-6;i<=6;i++)b.box(beam,i*.362,2.67,-2.79,.213,3.08,.165)
  for(const s of sides)b.lantern(s*1.036,3.13,-2.461,.253,0xbc6a48)
 })
 b.flush(root,'赤松御役所・御門')
 const panels=sides.map(s=>{
  const rail=group(root,x,1.03,z+.43)
  b.box(smoke,0,1.71,0,2.036,3.44,.205)
  for(let i=-4;i<=4;i++)b.box(i%3?oak:0x78553f,i*.22,1.71,.11,.211,3.41,.116)
  for(let j=0;j<3;j++){
   b.box(beam,0,.417+j*1.25,.191,2.04,.186,.143)
   for(let i=-2;i<=2;i++)b.ball(0xb3965b,i*.432,.417+j*1.25,.277,.05)
  }
  b.box(ink,-s*.82,1.65,.261,.244,.47,.082)
  b.rod(brass,-s*.82,1.65,.377,.064,.332)
  b.flush(rail,'引き戸')
  return (u:number)=>{rail.position.x=x+s*(1.015+u*1.704)}
 })
 const slide=(u:number)=>panels.forEach(f=>f(u))
 slide(0)
 return slide
}

const arrivalLens:Key[]=[
 [0,1.707,84.803,88.943,20.768,-9.596],[9.1,1.676,19.192,88.943,20.768,-9.529],
 [11.7,2.38,8.4,71.28,25.86,-20.75],[14,3.947,4.957,40.166,34.76,-37.845],
 [15.3,1.467,-.482,23.261,38.616,-45.442],[16.4,.101,-.777,17.419,39.175,-46.581],
 [18.2,0,0,15.451,39.11,-46.628]
]
// Retreat with the riders. Cut back over the magistrate's shoulder on
// the concussion, leaving the burning stalls between him and the bridge.
const raidLens:Key[]=[
 [0,.65,2.43,15.42,34,-15],[.93,.64,4.22,17.71,34,-13],
 [2.32,.2,11.48,34.92,43,-7],[3.74,0,17.75,41.12,46,-5],
 [4.88,.1,20.32,38.68,44,-4],[6.42,-.28,25.71,30.61,39,-2],
 [7.78,-.42,32.61,32.48,39,-3],[9.27,-.5,38.35,37.12,43,-5]
]
const gateLens:Key[]=[
 [9.55,.27,12.43,35.46,43,-9],[10.74,.12,11.86,34.72,42,-10],
 [12.61,-.15,7.92,25.29,39,-14],[13.53,-.22,6.58,21.24,37,-15],
 [15,0,2.71,17.54,33,-19]
]
// Shape-preserving cubic interpolation between selected measured views.
// It avoids stops at intermediate samples while keeping held shots stationary.
function cameraTrack(keys:Key[],markers:[number,string][]){
 const shot=(t:number):Shot=>{
  let i=0
  while(i+2<keys.length&&t>=keys[i+1][0])i++
  const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=clamp((t-a[0])/dt)
  const frame:Key=[t,0,0]
  for(let j=1;j<a.length;j++){
   const slope=(k:number)=>(keys[k+1][j]-keys[k][j])/(keys[k+1][0]-keys[k][0])
   const tangent=(k:number)=>{
    if(!k)return keys===arrivalLens?slope(k):0
    if(k===keys.length-1)return 0
    const l=slope(k-1),r=slope(k)
    return l*r<=0?0:2*l*r/(l+r)
   }
   frame[j]=a[j]+(b[j]-a[j])*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1))
  }
  const label=markers.filter(([start])=>start<=t).pop()||markers[0]
  const lens=readShot(label[1],keys,t,false)
  return {...lens,at:[frame[1],0,frame[2]],pitch:frame[4],yaw:frame[5],distance:frame[3],
   width:lens.width*frame[3]/lens.distance!}
 }
 return {shot,shots:markers.map(([t])=>shot(t))}
}

function roadDust(root:G,count:number){
 const fx=new BrushFX(root,count*12)
 return (t:number,keys:Key[],size:number)=>{
  fx.begin()
  if(size>.015)for(let i=0;i<count;i++){
   const age=(t*1.56+i*.618)%1,[x,z]=path(keys,t-age*.77,false)
   const r=(.18+.64*age)*size
   fx.wash(x+sin(i*71)*(.91+age),.09+age*.31,z+Math.sign(keys[0][2]-keys[keys.length-1][2]),
    r,r*.61,i%3?0xf9d39b:0xaf8462,.73*(1-age)**1.6,i+age,.68,.08)
  }
  fx.end()
 }
}

function hitch(wagon:G,horse:G,yaw:number){
 wagon.rotation.y=horse.rotation.y=yaw
 horse.position.set(wagon.position.x+3.146*sin(yaw),.032,wagon.position.z+3.146*cos(yaw))
}

export const arrival:Builder=(root,actor)=>{
 townscape(root,-4.65,155,false)
 const life=streetLife(root,actor,false)
 const slide=precinct(root,.87,-4.65)
 return returningParty(root,actor,slide,life,false)
}

// The standalone shot coordinates put the gate at (.87, -4.65). Translate
// the party and the shot targets together when staging them on the city road.
export const partyOrigin:[number,number]=[axis-.87,gateZ+4.65]
export function bridgeLift(z:number){
 const cityZ=z+partyOrigin[1]
 // Same plank centre, thickness and arch as landscape.cross. Continue the
 // curve a little past each bank to meet the avenue at grade.
 function deck(center:number,y:number,length:number,scale=1){
  const u=2*(cityZ-center)/(length*scale)
  const height=y+scale*(.07+.183/2+.88*(1-u*u))-.065
  return height*ease(0,.28,height)
 }
 return deck(bridgeZ,.286,10.4)+deck(24.9/cityUnit,.09/cityUnit,11.76,.385/cityUnit)
}

export function returningParty(root:G,actor:Actor,slide:(u:number)=>void,life=(_t:number)=>{},city=true){
 const camera=cameraTrack(arrivalLens,[[0,'入城'],[9.1,'穿过关卡'],[14,'转入门前'],[16.4,'停驾'],[19.53,'核对文书'],[43.84,'入所']])
 const cage=cart(root),horse=mount(root,actor,undefined,true),rider=mount(root,actor)
 boarding(cage)
 if(city)cage.body.rotation.order=horse.body.rotation.order=rider.body.rotation.order='YXZ'
 const livery=new Carpenter()
 // Broad iron corner straps and a painted seal break up the roof in top view.
 for(const s of sides){
  livery.box(ink,0,2.232,1.414*s,2.032,.089,.146)
  for(const j of sides)livery.box(brass,.886*j,2.276,1.414*s,.149,.055,.146)
 }
 livery.rod(ink,0,2.236,0,.541,.069)
 for(let i=0;i<5;i++)livery.ball(0xdccbaa,.218*sin(i*pi*.4),2.298,.218*cos(i*pi*.4),.146,.032,.146,true)
 livery.rod(brass,0,2.28,0,.081,.05)
 livery.flush(cage.body,'御用印').position.y+=.58
 const hero=actor(root,'hero',0,0,0),elder=actor(root,'elder',0,0,0),prisoner=actor(root,'prisoner',0,0,0)
 // The clerk unrolls the transport warrant during the long held close-up.
 const warrant=group(elder,0,.882,.422)
 livery.box(0xe6d2a9,0,0,0,.791,.026,.437)
 for(const s of sides)livery.bar(oak,[.392*s,.019,-.266],[.392*s,.019,.266],.04)
 for(let i=0;i<6;i++)livery.box(smoke,.27-i*.073,.016,-.017,.023,.014,i%3===0?.304:.215)
 livery.box(clay,-.232,.018,.093,.114,.015,.109,.074)
 livery.flush(warrant,'押送状')
 // Only Genzo remains at the office. The guard who takes the rope came
 // with the prison wagon from the rice shop and dismounts beside it.
 const receiver=actor(root,'guard',0,0,0)
 receiver.userData.receiving=true
 // Stop short of the left stone lantern, leaving the steps clear for the
 // receiving party. The magistrate dismounts from the horse, not the cage.
 const road:Key[]=[[0,-.342,112.708],[9.1,-.342,47.102],[14,-.428,11.776],[15.3,-1.834,3.817],[15.81,-2.231,2.686],[16.4,-2.453,2.179]]
 if(city){
  const lane=axis-partyOrigin[0]
  road[0][1]=road[1][1]=lane
  road.splice(2,0,[12.8,lane,path(road,12.8,false)[1]])
 }
 // The bay leads the draught horse single file through the narrow arch.
 const riding:Key[]=road.filter(([t])=>t<14).map(([t,x,z])=>[t,x,z-5.85])
 riding.push([14,1.32,5.93],[15.1,2.41,2.49],[15.8,3.6,1.33],[16.4,4.05,1.1])
 const toGate:Key[]=[[16.89,4.05,1.1],[17.51,3.28,.49],[18.24,1.27,.34],[19.53,.34,.696],[40.6,.34,.696],[42.3,.13,1.414],[43.72,-.61,2.21],[44.65,.32,1.46],[46.6,1.06,-2.48],[47.633,.89,-4.48]]
 const hinge=worldStep(-2.453,2.179,pi-.55,-1.31,-2.02)
 const receiving:Key[]=[[16.41,...worldStep(-2.453,2.179,pi-.55,0,3.146)],
  [16.99,.13,.08],[17.86,.03,1.36],[18.58,-.26,2.26],[20.22,...hinge],
  [44.14,...hinge],[44.93,-1.11,3.59],[46.18,.31,1.32],[47.63,1,-1.44]]
 const clerk:Key[]=[[0,3.006,-1.432],[15.3,3.006,-1.432],[18.2,2.226,-.785],[40.6,2.246,-.762],[44.33,2.265,-.77],[47.633,1.904,-2.786]]
 const transfer:Key[]=[[43.03,-4.507,5.529],[43.52,-3.029,6.299],[44.13,-1.288,4.327],[44.91,-.107,2.11],[46.18,1,.098],[47.633,1,-2.81]]
 const haze=roadDust(root,38)
 const floor=(z:number)=>.086+.97*clamp((-z-.99)/1.94)
 const frame=(t:number)=>{
  life(t);slide(ease(42.3,43.29,t))
  cage.move(road,t);horse.move(road,t);rider.move(riding,t,2.04)
  hitch(cage.body,horse.body,pi+.139*ease(13.4,14.7,t)-.689*ease(14.69,16.4,t))
  if(city){
   // Sample both axles and both pairs of hooves separately. The horse
   // crests the bridge well before the rear wheels do.
   const z=cage.body.position.z,h=horse.body.position.z
   const front=bridgeLift(z-1.065),back=bridgeLift(z+1.065)
   cage.body.position.y+=(front+back)/2
   cage.body.rotation.x=atan2(back-front,2.13)
   horse.body.position.y+=bridgeLift(h)
   horse.body.rotation.x=atan2(bridgeLift(h+.5)-bridgeLift(h-.5),1)
   const lead=rider.body.position.z
   rider.body.position.y+=bridgeLift(lead)
   rider.body.rotation.x=atan2(bridgeLift(lead+.5)-bridgeLift(lead-.5),1)
  }
  const descent=(t-40.6)/2.43
  const step=disembark(cage,descent)
  prisoner.userData.descent=t<=43.03?descent:undefined
  cage.hatch.rotation.y=1.82*(ease(40.59,41.01,t)-ease(43.61,44.01,t))
  horse.body.position.y+=.65*clamp((-horse.body.position.z-1.01)/1.89)
  haze(t,road,(1-ease(15.81,16.71,t))*(1-ease(.015,.25,cage.body.position.y)))
  walk(hero,toGate,t,.084,t<41?2.231:pi)
  walk(elder,clerk,t,.084,-1.032)
  elder.position.y=floor(elder.position.z)
  if(t<16.41){
   receiver.position.copy(horse.body.position)
   receiver.position.y+=.55+horse.trunk.position.y
   receiver.rotation.y=horse.body.rotation.y;receiver.userData.motion='ride'
  }else{
   const drop=ease(16.41,16.99,t)
   walk(receiver,receiving,t,.084,cage.body.rotation.y+1.705)
   receiver.position.y=floor(receiver.position.z)+.496*(1-drop)+.22*sin(pi*drop)
   if(t<16.99)receiver.rotation.y=horse.body.rotation.y*(1-drop)+1.03*drop
  }
  if(t<16.89){
   hero.position.copy(rider.body.position);hero.position.y+=.55+rider.trunk.position.y
   hero.rotation.y=rider.body.rotation.y;hero.userData.motion='ride'
  }else{
   const drop=ease(16.89,17.51,t)
   hero.position.y=floor(hero.position.z)+.49*(1-drop)+.27*sin(pi*drop)
   if(t<17.51)hero.rotation.y=rider.body.rotation.y+2.56*drop
  }
  prisoner.userData.passage=t<=43.03?step.step:undefined
  if(t<=43.03){
   prisoner.position.set(step.x,step.y,step.z)
   prisoner.rotation.y=step.yaw;prisoner.userData.motion='idle'
  }else{
   walk(prisoner,transfer,t,.084,pi)
   prisoner.position.y=floor(prisoner.position.z)
  }
  watchPrisoner(hero,prisoner,ease(40.37,41.44,t)-ease(43.16,43.72,t))
  watchPrisoner(receiver,prisoner,ease(43.95,44.24,t))
  elder.rotation.x=.274*(ease(19.64,20.02,t)-ease(20.34,20.87,t))
  hero.rotation.x=.215*(ease(20.86,21.24,t)-ease(21.34,21.67,t))
  const open=ease(19.13,19.77,t)-ease(39.74,40.44,t)
  warrant.visible=open>0
  warrant.scale.x=.08+.92*open
  warrant.rotation.x=.19+.09*sin(t*1.21)
  warrant.position.y=.737+.218*open+.021*sin(t*2.64)
  const shot=camera.shot(t)
  if(city&&t<19.53){
   // Track the actual axle on the live bridge. On the stop the horse
   // turns left, so look past the right edge of the wagon to see the rider.
   const track=ease(6.4,8.68,t)*(1-ease(13.8,16.2,t))
   // Release the live road offset as the magistrate reaches the clerk.
   // Ending it in one frame at 19.53 snaps the lens by over 53 degrees.
   const stop=ease(14.1,16.2,t)*(1-ease(18.34,19.53,t))
   shot.at[0]+=track*(cage.body.position.x-shot.at[0])
   shot.at[2]+=track*(cage.body.position.z-2.94-shot.at[2])
   shot.at[0]+=1.13*(ease(14.37,16.23,t)-ease(17.31,18.34,t))
   shot.at[1]=track*(cage.body.position.y+.63)+.85*stop
   // Come down behind the procession after clearing the south gate. Hold
   // both kerbs in view through the last exchange before turning to park.
   shot.pitch+=(40-shot.pitch)*track
   shot.yaw+=(-4-shot.yaw)*track
   shot.distance!+=(37+12*(1-ease(8.4,10.16,t))-shot.distance!)*track
   shot.yaw+=(7-shot.yaw)*stop
   shot.distance!+=4.8*stop
  }
  const rear=ease(39.91,41.5,t)-ease(43.7,46.94,t),enter=ease(44.36,47.21,t)
  // Frame both speakers from the open side of the wagon during the exchange.
  const greeting=ease(17.48,19.53,t)-ease(39.74,41.18,t)
  shot.yaw+=69*greeting
  shot.at[0]+=1.31*greeting
  shot.at[1]+=.61*greeting
  shot.pitch-=13*greeting
  shot.at[0]+=-2.34*rear+.65*enter
  shot.at[2]+=3.64*rear-2.7*enter
  // Let the rear gate and the magistrate read separately against the court.
  // The street track also serves the long view, so only pivot for unloading.
  shot.yaw+=19*rear+(city?44*enter:0)
  shot.distance!+=1.92*rear
  return shot
 }
 frame(0)
 return {shots:camera.shots,frame,duration:47+19/30,sky:0xbfc8ca,fog:[15,150],shadow:18,light:[-.45,1,.61]} satisfies Stage
}

// Metres from the magistrate's gate, along the south road. Come back into
// single file at the south arch before riding out over the outer moat.
const attack:Key[][]=[
 [[0,-1.28,16.74],[2.12,-1.28,17.72],[3.27,-1.26,19.92],[4.84,-1.18,27.16],[7.5,-.92,45.73],[9.48,-.12,59.1],[11.74,-.12,74]],
 [[0,1.31,14.54],[2.13,1.31,15.62],[3.52,1.31,18.32],[4.86,1.32,23.71],[7.53,1.12,41.46],[10.22,.09,59.17],[12.67,.09,75]],
 [[0,0,10.39],[1.8,0,11.06],[3.3,0,12.44],[4.86,0,16.69],[6.38,0,23.94],[7+2/3,0,31.37],[9.8,0,44.38],[12.21,0,59.6],[14.46,0,74]]
]
// The city already contains trees, barricades, two bridges and walls.
// Keep merchandise on the verges, and leave the central 5 m to the horses.
function vendors(root:G,actor:Actor){
 const b=new Carpenter(304)
 b.at(5.03,.06,12.61,-pi/2,()=>freight(b),.84)
 b.at(-5.81,.06,17.24,pi/2,()=>market(b,indigo,false),.77)
 b.at(4.97,.06,21.73,-pi/2,()=>teaStand(b,clay),.94)
 b.at(-5.56,.06,38.96,pi/2,()=>freight(b),.82)
 b.flush(root,'大手通・辻店')
 const townsfolk=[
  [-1,11.1,1.56,6.87],[1,12.05,1.72,6.32],[-1,14.39,1.83,9.19],[1,15.86,1.91,8.91],
  [-1,17.7,2.03,11.36],[1,20.73,2.28,10.63],[-1,22.53,2.46,13.42],[1,24.95,2.56,15.96]
 ].map(([side,z,alarm,shelter],i)=>{
  const x=side*(2.7+.09*(i%3)),length=z-shelter,duration=length/(2.71+.09*i)
  const worker=actor(root,i%2?'worker':'guard',x,.083,z)
  return (t:number)=>{
   const u=clamp((t-alarm)/duration),travel=length*u*u*(3-2*u)
   worker.position.z=z-travel
   worker.rotation.y=side*(pi*.5+pi*.5*ease(alarm-.19,alarm+.15,t)-
    .88*pi*ease(alarm+duration,alarm+duration+.63,t))
   worker.userData.motion=u>0&&u<1?'run':'idle'
   worker.userData.travel=travel
   worker.userData.shelter=ease(alarm+duration,alarm+duration+.54,t)
  }
 })
 return (t:number)=>townsfolk.forEach(f=>f(t))
}

// Particle positions are evaluated directly in shot time so reverse scrubbing
// and jumping from the first explosion to the last remain deterministic.
// The final throw is a practical prop. The same object stays in the palm
// until release, then follows a ballistic arc independent of the moving cart.
function powderCharge(parent:G){
 const prop=group(parent),b=new Carpenter(91)
 b.ball(0x272530,0,0,0,.4,.405,.4,true)
 b.rod(0xe7ae48,0,.245,0,.332,.094,true)
 b.rod(0xa93424,0,.027,0,.407,.112,true)
 b.rod(0xe3ad55,0,.424,0,.121,.111,true)
 b.bar(0x2e2723,[0,.456,0],[.233,.691,0],.075)
 b.flush(prop,'火药弹')
 const wick=new T.Mesh(new T.IcosahedronGeometry(.173),new T.MeshBasicMaterial({color:0xffec78}))
 wick.position.set(.233,.691,0);prop.add(wick)
 return {prop,wick}
}
function firestorm(root:G,driver:G,releases:Vec[]){
 const brush=new BrushFX(root,8064)
 // Warm halos fall off over the dust and timber. No texture files or extra lights.
 const pixels=new Uint8Array(64*64*4)
 for(let i=0;i<64*64;i++){
  const r=hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
  pixels.set([255,255,255,Math.round(255*clamp(1-r)**2)],i*4)
 }
 const falloff=new T.DataTexture(pixels,64,64)
 falloff.magFilter=T.LinearFilter;falloff.needsUpdate=true
 const shots=impacts.map(()=>new T.Mesh(new T.DodecahedronGeometry(.219),new T.MeshLambertMaterial({color:0x302c31})))
 root.add(...shots)
 const charge=powderCharge(root),held=powderCharge(driver.userData.hand??driver)
 const fuse=new T.Sprite(new T.SpriteMaterial({map:falloff,color:0xff9623,transparent:true,
  blending:T.AdditiveBlending,depthWrite:false}))
 held.wick.add(fuse)
 fuse.scale.setScalar(1.79)
 if(!driver.userData.hand)held.prop.position.set(-.39,1.1,.19)
 charge.prop.name='尾车飞弹';held.prop.name='尾车待掷'
 const flash=new T.Sprite(new T.SpriteMaterial({map:falloff,color:0xffebbb,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 const landing=impacts[impacts.length-1].point
 flash.position.set(landing[0],landing[1]+1.4,landing[2])
 root.add(flash)
 const bursts=impacts.map(({release:time,land:hit,rider:id,point:dst,fire:flame,burst},n)=>{
  const [x,z]=path(attack[id],time,false),last=n===6
  const from:Vec=releases[n]??[x,1.976,z]
  const target:Vec=last?[dst[0],.113,dst[2]]:dst
  const [u,v,w]=target
  const glow=new T.Sprite(new T.SpriteMaterial({map:falloff,color:0xff8c30,transparent:true,
   blending:T.AdditiveBlending,depthWrite:false}))
  glow.position.set(u,v+.84,w+.63);root.add(glow)
  const shot=shots[n]
  const arc=(t:number):Vec=>{
   const f=clamp((t-time)/(hit-time))
   const k=last?f*(.782+.218*f):f
   return [from[0]+k*(dst[0]-from[0]),from[1]+f*(dst[1]-from[1])+4*f*(1-f)*(last?1.94:1.65),from[2]+k*(dst[2]-from[2])]
  }
  return (t:number)=>{
   if(last){
    held.prop.visible=t>=6.784&&t<time
    charge.prop.visible=t>=time&&t<hit
    held.wick.scale.setScalar(1+.23*sin(t*47))
    fuse.scale.setScalar(1.92+.34*sin(t*31))
    charge.wick.scale.copy(held.wick.scale)
    flash.visible=t>=hit&&t<hit+.41
    flash.material.opacity=1-ease(hit+.04,hit+.41,t)
    flash.scale.setScalar(14.35*ease(hit-.038,hit+.173,t))
   }
   shot.visible=!last&&t>=time&&t<hit
   if(t>=time&&t<hit){
    const p=arc(t)
    if(last){
     charge.prop.position.set(...p)
     charge.prop.rotation.set((t-time)*4.74,(t-time)*5.57,.32)
    }else shot.position.set(...p)
    for(let i=0;i<14;i++){
     const a=i/14,[x,y,z]=arc(t-a*(last?.34:.21)),r=(last?.21:.15)*(1-a)
     brush.wash(x,y+.13+.28*a,z,r*2.2,r*1.67,0x554449,.53*(1-a),i+t)
     brush.stroke(x+sin(i)*.14*a,y+.162+a*.29,z,-.19,.117,.04,r*.55,0xffef91,0xed6125,1-a)
    }
   }
   const age=t-burst,level=last?1.31:1
   glow.visible=age>=0
   if(t>=flame&&v<1.1)brush.wash(u,.072,w,1.86,1.47,0x36282a,.79,n,0,.23)
   if(age<0){
    if(t>=flame)flameBrush(brush,u,v,w,t,.57,n,false)
    return
   }
   const grow=clamp(age/.412),heat=level*clamp(.11+age*8)
   glow.scale.setScalar((5.1+sin(age*12)*.52+3.2*(1-grow))*heat)
   glow.material.opacity=.54+.08*sin(age*8.27+n)
   if(age<.534){
    const speed=Math.sqrt(age/.534),pulse=(1-speed)*level
    for(let j=0;j<3;j++){
     brush.arc(u,v+.094,w,(.27+3.04*(1-(1-grow)**3))*level,.37*(1-grow),n+2.1*j,1.92,0xffe2a2,1-grow)
    }
    for(let j=0;j<19;j++){
     const a=j*2.4,l=speed*(1.91+j%4*.48)
     const dx=cos(a),dz=sin(a),y=v+speed*(1-speed)*(3+j%6)
     brush.stroke(u+l*dx,y,w+l*dz,dx*pulse,.52*pulse*(1-2*speed),dz*pulse,.156*pulse,
       0xffed97,0xed581c,1-speed*speed)
    }
    brush.dust(u,v+.13,w,age,2.63*level,n)
   }
   // One main plume and two offset tongues, with dark smoke above the eaves.
   for(const j of [-1,1,0])flameBrush(brush,u+.72*j*heat,v,w+.29*(j?-.8:1),t,(j?.89:1.57)*heat,n+j+1,false)
   for(let j=0;j<14;j++){
    const p=(age*.428+j*.618)%1
    if(age<p*2.335)continue
    const r=heat*(.62+1.33*p)
    const x=u-3.34*p*p+.771*cos(j*62+p*3),y=v+1.68+6.42*p,z=w+.73*sin(j*45+p*2)+p*.93
    brush.wash(x,y,z,r*1.25,r,j%3?0x483a3e:0x877265,.81*(1-p*p),j+p*3,.94,.12)
   }
  }
 })
 return (t:number)=>{
  brush.begin()
  for(const render of bursts)render(t)
  brush.end()
 }
}

export function raid(root:G,actor:Actor,slide:(u:number)=>void):Stage{
 const life=vendors(root,actor)
 const lens=cameraTrack(raidLens,[[0,'开门'],[1.43,'冲出门廊'],[2.16,'街口伏击'],[3.23,'两侧起火'],[7+2/3,'末车掷弹'],[8.8,'落地']])
 const gateView=cameraTrack(gateLens,[[9.55,'余烟'],[13.4,'返回门内']])
 const hero=actor(root,'hero',0,0,0),clerk=actor(root,'elder',0,0,0)
 const first=mount(root,actor,'bandit'),next=mount(root,actor,'archer',true)
 const wagon=cart(root,false),pony=mount(root,actor)
 const driver=actor(wagon.body,'captain',.03,.945,.83,-.49)
 const dust=attack.map(()=>roadDust(root,23))
 wagon.body.name='尾车'
 const throwers=[first.rider!,next.rider!,driver]
 const bodies=[first.body,next.body,wagon.body,pony.body]
 for(const body of bodies)body.rotation.order='YXZ'
 const lift=(z:number)=>bridgeLift(z+gateZ-partyOrigin[1])
 const run=(actor:G,t:number,x:number,delay:number,distance:number)=>{
  const out=clamp((t-delay)/1.66),back=clamp((t-13.19-delay)/1.74)
  const walkOut=distance*(out+out*out-out*out*out),walkIn=(distance+1.86)*back*back*(2-back)
  const z=1.35+walkOut-walkIn
  actor.position.set(x,.082+.95*clamp((3.82-z)/2.29),z)
  actor.rotation.y=-Math.sign(x)*pi*ease(12.86+delay,13.47+delay,t)
  actor.userData.motion=out<1&&t>=delay||back>0&&back<1?'run':'idle'
  actor.userData.travel=walkOut+walkIn
 }
 const travel=(t:number)=>{
  first.move(attack[0],t);next.move(attack[1],t);wagon.move(attack[2],t);pony.move(attack[2],t)
  const [a,b]=path(attack[2],t-.43,false),[c,d]=path(attack[2],t+.43,false)
  hitch(wagon.body,pony.body,atan2(c-a,d-b))
  for(const body of bodies){
   const z=body.position.z,offset=body===wagon.body?1.065:.64
   const front=lift(z+offset),back=lift(z-offset)
   body.rotation.x=atan2(back-front,2*offset)
   body.position.y+=body===wagon.body?(front+back)/2:lift(z)
  }
  driver.rotation.y=-1.02*ease(7.16,7.622,t)
  driver.userData.motion=t>7.13&&t<8.22?'cast':'idle'
  driver.userData.clock=Math.max(0,t-7.13)
  for(const [i,body] of throwers.entries()){
   body.userData.release=impacts.find(({release,rider})=>rider===i&&t>release-.5&&t<release+.31)?.release
  }
 }
 // Sample each palm on its own release frame, including the moving wagon.
 // No previous frame is required for a correct handoff after a slow frame.
 const releases:Vec[]=[]
 for(const [i,{release:time,rider:id}] of impacts.entries()){
  const {perform,hand}=throwers[id].userData
  if(!perform||!hand)continue
  travel(time);perform(time)
  const p=root.worldToLocal(hand.getWorldPosition(new T.Vector3()))
  releases[i]=[p.x,p.y,p.z]
 }
 const fire=firestorm(root,driver,releases)
 const frame=(t:number)=>{
  life(t);slide(1-ease(1.94,2.82,t)+ease(12.92,13.97,t))
  run(hero,t,-.65,0,4.89)
  run(clerk,t,.65,.055,4.24)
  travel(t)
  for(const [i,f] of dust.entries())f(t,attack[i],ease(i===2?4.82:3.3,5.28,t)*(1-ease(8.5,9.32,t)))
  fire(t)
  return t<9.55?lens.shot(t):gateView.shot(t)
 }
 frame(0)
 return {shots:[...lens.shots,...gateView.shots],frame,duration:15,sky:0xbcc5c8,fog:[12,138],shadow:46,light:[-.53,1,.48]}
}

export {gable, storehouse, inn, watch, market, teaStand, freight, cameraTrack}
