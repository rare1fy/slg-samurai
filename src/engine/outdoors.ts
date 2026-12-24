import type {Group} from 'three'
import {pi,oak,cedar,dark,cream,tile,mid,ink,rust,gold,teal,stone,group,box,cyl,puff,torus,rng} from './kit'
import {flag,lamp,logs} from './architecture'
import {keys,lots,sites,route,home,distance} from '../design'
import type {Point,Lot,Site} from '../design'

function roof(p:Group,y:number,w:number,d:number,color=tile){
 const a=group(p,0,y,0)
 const h=d*.294,depth=Math.hypot(d*.54,h)
 for(const i of [-1,1]){
  const side=group(a,0,h/2,d*.256*i)
  side.rotation.x=i*.52
  box(side,color,0,0,0,w,.216,depth,.084)
  const count=Math.round(w/.558)
  for(let j=0;j<=count;j++){
   const x=w*(j/count-.5)
   cyl(side,color===tile?mid:oak,x,.103,0,.088,depth+.068,.088,10).rotation.x=pi/2
  }
  box(side,color,0,-.125,depth*.477*i,w+.242,.287,.277,.104)
  for(const s of [-1,1])box(side,color,s*w/2,.133,0,.23,.26,depth+.281,.096)
 }
 box(a,color,0,h+.132,0,w+.542,.343,.441,.132)
 for(const j of [-1,1])box(a,color,j*(w/2+.22),h+.218,0,.549,.345,.445,.127).rotation.z=.37*j
}
function house(p:Group,w:number,d:number,h:number,bars=false,color=tile){
 box(p,stone,0,.241,0,w+.812,.481,d+.86,.132)
 box(p,cream,0,h/2+.288,0,w,h,d)
 for(const i of [-1,1])for(const j of [-1,1])box(p,dark,w*.482*i,h/2+.37,d*.482*j,.294,h,.293)
 for(const y of [.54,h-.17])box(p,cedar,0,y,0,w+.237,.231,d+.244)
 box(p,ink,0,h/2+.33,d/2+.022,w*.69,h-.2,.12)
 for(let j=-3;j<=3;j++)box(p,bars?cedar:oak,w*.096*j,h/2+.34,d/2+.139,w*(bars?.038:.089),h-.05,.183)
 roof(p,h+.18,w+.842,d+.852,color)
 for(const s of [-1,1])lamp(p,s*w*.421,h-.16,d/2+.348,.729)
}
export function keep(p:Group,level:number){
 cyl(p,0xb09283,0,.563,0,3.45,1.12,4.03,4).rotation.y=pi/4
 for(let i=0;i<4;i++)box(p,stone,0,.143+i*.253,3.729-.31*i,2.81,.272,.652)
 const n=level>=4?3:level>=2?2:1
 for(let i=0;i<n;i++){
  const y=1+i*2.027,w=4.37-.926*i,d=3.65-.804*i
  box(p,cream,0,y+.663,0,w,1.33,d)
  for(const s of [-1,1]){
   box(p,cedar,w*.474*s,y+.749,0,.184,1.52,d+.085)
   for(let j=-1;j<=1;j++)box(p,ink,s*w*.504,y+.675,j*d*.236,.073,.519,.27)
  }
  for(let j=-2;j<=2;j++)box(p,ink,j*w*.172,y+.77,d*.509,.277,.467,.104)
  if(i===0){
   box(p,dark,0,y+.689,d*.54,1.574,1.38,.32)
   for(const j of [-1,1])box(p,rust,j*.835,y+.695,d*.596,.234,1.45,.259)
   box(p,rust,0,y+1.39,d*.631,2.301,.246,.386)
  }
  roof(p,y+1.272,w+.765,d+.781)
  if(i===n-1) for(const s of [-1,1])torus(p,gold,s*(w/2+.47),y+1.963+(d+.781)*.294,0,.301,.105,pi*.81).rotation.z=s===1?-pi*.56:pi*.76
 }
 for(const s of [-1,1]){
  cyl(p,dark,2.606*s,1.851,2.322,.086,3.702)
  flag(p,2.606*s,3.595,2.45)
 }
}
export function wheel(p:Group){
 torus(p,cedar,0,0,0,1.099,.146)
 cyl(p,dark,0,0,0,.214,.907).rotation.x=pi/2
 for(let i=0;i<10;i++){
  const r=group(p);r.rotation.z=pi*i/5
  box(r,oak,0,.535,0,.159,1.088,.25)
  box(r,0xdd9050,0,1.143,0,.237,.25,.691)
 }
}
function crop(p:Group){
 box(p,stone,0,.114,0,5,.354,4.21)
 box(p,0x9aab50,0,.315,0,4.747,.171,3.914)
 for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++){
  const x=i*.492,z=j*.69
  box(p,0xa9ae32,x,.713,z,.379,.671,.448,.094)
  puff(p,(j+i)%3?0xffc631:0xffdc48,x,.975,z,.274,.493,.281)
 }
}
export function plot(p:Group,k:Lot,level:number){
 if(!level){
  box(p,0xdba567,0,.07,0,4.81,.204,4)
  for(const s of [-1,1])for(const t of [-1,1]){
   cyl(p,oak,2.25*s,.56,1.83*t,.133,1.136)
   box(p,cream,s*2.25,.864,0,.054,.071,3.66)
   box(p,cream,0,.864,t*1.83,4.5,.071,.054)
  }
  logs(p,0,.16,0);return
 }
 if(k==='castle')keep(p,level)
 if(k==='prison')house(p,3.547,2.792,2.38,true)
 if(k==='house'){house(p,3.724,3.036,2.358,false,oak);flag(p,1.356,2.05,1.883,rust)}
 if(k==='mill'){
  house(p,3.683,2.536,2.346)
  box(p,0x36bbce,-.664,.272,2.095,2.121,.361,1.543)
  logs(p,1.326,.029,2.039)
 }
 if(k==='farm')crop(p)
}
function tree(p:Group,x:number,z:number,s:number,blossom=false){
 const a=group(p,x,0,z)
 a.scale.setScalar(s);cyl(a,cedar,0,1.12,0,.127,2.24,.31,9)
 for(let i=0;i<7;i++){
  const angle=i*2.53,r=i===0?0:.966
  puff(a,blossom?[0xff91a3,0xffb3b7,0xf67588][i%3]:[0x508345,0x93bb41,0x709a31][i%3],Math.sin(angle)*r,i===0?3.19:2.243+.342*(i%2),Math.cos(angle)*r,.894,.721,.83)
 }
}
function pine(p:Group,x:number,z:number,s:number){
 const a=group(p,x,0,z);a.scale.setScalar(s)
 cyl(a,cedar,0,.51,0,.161,1.01)
 for(let i=0;i<3;i++)cyl(a,[0x447849,0x548d4f,0x74a948][i],0,1.24+i*.712,0,.122,1.625,.972-.158*i,8)
}
function path(p:Group,a:Point,b:Point,w:number,c:number,y=.026){
 const ang=Math.atan2(b[0]-a[0],b[1]-a[1])
 box(p,c,(a[0]+b[0])/2,y,(a[1]+b[1])/2,w,.042,distance(a,b)+.018,0).rotation.y=ang
}
export function city(p:Group){
 const rand=rng(155)
 box(p,0xf5c88a,0,-.27,0,45,.536,53)
 for(const x of [-2,2])path(p,[x*6,-9],[x*-5,16],1.622,0xffe1a2)
 path(p,[-13,3.25],[11,7.464],1.6,0xffe1a2,.04)
 box(p,0x27bfc5,0,.01,-14.324,43,.096,5.547)
 for(let i=0;i<60;i++)box(p,0x87eadc,rand()*25-12,.069,-11.76-rand()*5,.291+rand(),.024,.062,0)
 for(const z of [-11.63,-17.06]){
  for(let i=-23;i<=23;i++){
   if(i>=-14&&i<=-9)continue
   box(p,oak,i*.5,.859,z,.484,1.681,.21,.021)
   if(i%5===0){
    box(p,0x987363,i*.5,1.156,z,.417,2.301,.58)
    box(p,cream,i*.5,2.286,z,.53,.451,.659)
   }
  }
  box(p,cedar,2,1.378,z,12.616,.144,.34)
 }
 for(let i=-6;i<=6;i++){
  const y=.73-.018*i*i,z=-14.33+i*.497
  box(p,oak,-5.757,y,z,2.425,.252,.511)
  for(const x of [-6.86,-4.65]){
   box(p,rust,x,y+.44,z,.143,.982,.146)
   box(p,rust,x,y+1,z,.191,.168,.599).rotation.x=.075*i
  }
 }
 for(const [x,z,s,b] of [[-5,-7,.99,1],[5,-7,1.173,0],[8,-4,.715,1],[-9,7,1,0],[8,13,1.22,1],[.5,-19,1.4,0],[-8,-18,1,1],[-8,-3,.764,0],[1,16,1,0]])tree(p,x,z,s,!!b)
 for(let i=0;i<60;i++)puff(p,i%2?0x88aa35:0xb2957a,rand()*19-9.5,.098,rand()*6-24,.263,.207,.23)
}
export function terrain(p:Group){
 const rand=rng(47)
 box(p,0xb5cf73,0,-.24,0,41,.477,56)
 box(p,0x43c6cd,-10,.015,0,4.16,.096,52)
 for(let i=0;i<72;i++)box(p,0x87eed8,-9.862+rand()*1.58,.073,rand()*41-20,.075,.019,.57,0)
 for(const z of [-12,-4,4,12]){
  for(let i=0;i<13;i++)box(p,oak,-12+i*.379,.172,z,.36,.279,1.564,.033)
  for(const s of [-1,1])box(p,cedar,-9.8,.435,z+s*.767,4.88,.211,.134)
 }
 function road(a:Point,b:Point){
  path(p,a,b,.826,0xd6a65f,.033);path(p,a,b,.65,0xffdb91,.062)
 }
 for(const k of keys(sites)){
  const r=route(k)
  for(let i=1;i<r.length;i++)road(r[i-1],r[i])
 }
 road(sites.rice.at,sites.port.at);road(sites.port.at,sites.fort.at);road(sites.fort.at,sites.bamboo.at)
 road(sites.fort.at,[9,-19]);road(sites.rice.at,[-7,21]);road(home,[7,21]);road(sites.port.at,[-8,-4])
 cyl(p,0x6680a3,.399,1.451,-19,1.196,2.976,4.544,10)
 cyl(p,0xfff8f6,.399,3.2,-19,.6,1.783,2.441,10)
 for(let i=0;i<104;i++){
  const x=rand()*17-7.8,z=rand()*38-19
  if([home,...keys(sites).map(k=>sites[k].at)].some(a=>distance(a,[x,z])<3.36))continue
  if(Math.abs(x)>6.2||z<-15)pine(p,x,z,.422+rand()*.612)
  else puff(p,i%2?0x8bb34a:0xb19471,x,.112,z,.259,.231,.266)
 }
}
export function token(p:Group,k:Site|'home',won:boolean){
 const base=k==='home',r=base?3.61:2.374,c=won?teal:k==='fort'?rust:0xe49b2c
 cyl(p,c,0,.244,0,r,.424,r+.081,32)
 cyl(p,0xffdb95,0,.512,0,r-.21,.157,r-.21,32)
 const a=group(p,0,.58,0,.48)
 a.scale.setScalar(base?.778:.727)
 if(base)keep(a,4)
 if(k==='rice'){crop(a);house(group(a,0,.2,-.947),2.938,1.94,1.847,false,oak)}
 if(k==='bamboo'){house(a,3.464,2.693,2.032);logs(a,.97,0,1.649)}
 if(k==='port'){
  house(a,3.66,2.401,1.951)
  for(let j=0;j<6;j++)box(a,oak,-2.3+j*.66,.239,1.837,.626,.387,1.677)
  cyl(a,dark,-1.3,1.779,1.764,.084,3.527)
  box(a,cream,-1.344,2.39,1.757,1.678,1.727,.127)
  torus(a,rust,-1.338,2.39,1.851,.49,.079)
 }
 if(k==='fort'){house(a,4.918,2.769,2.58,true);house(group(a,0,2.675,0),3.457,2.371,1.685)}
 if(!base)for(const s of [-1,1]){
  cyl(p,dark,s*1.667,1.879,.686,.061,2.752)
  flag(group(p,s*1.676,3.274,.772),0,0,0,c)
 }
}
