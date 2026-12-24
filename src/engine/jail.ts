import * as T from 'three'
import {pi,oak,cedar,dark,cream,tile,ink,rust,gold,teal,group,box,cyl,puff,torus,shade,bake} from './kit'
import {lamp,desk,flag,logs,coins} from './architecture'
import {cells,posts,keys} from '../design'
import type {State} from '../game'
import {targetPost} from '../game'
import type {Point} from '../design'
const iron=0x383344,brass=0xe6a654,stone=0x939192,plaster=0xf5d6a6,plank=0xc8854e,grille=0x57352b
type G=T.Group

function baked(p:G,create:(a:G)=>void,x=0,y=0,z=0,yaw=0){
 const a=group(p,x,y,z,yaw)
 create(a);bake(a);return a
}
function wood(p:G,x:number,z:number,w:number,d:number,y=.05,tint=plank){
 box(p,dark,x,y-.113,z,w,.148,d,0)
 const n=Math.ceil(d/.72)
 for(let i=0;i<n;i++)box(p,i%3?tint:new T.Color(tint).multiplyScalar(.909).getHex(),x,y-.056,z+(i-(n-1)/2)*d/n,w-.03,.114,d/n-.015,.012)
}
function upright(a:G,x:number,z:number,h=2.56){
 box(a,cedar,x,h*.5,z,.428,h,.444)
 for(const y of [.241,h-.202]){
  box(a,iron,x,y,z,.484,.36,.499)
  box(a,brass,x,y,z,.487,.064,.508,.012)
 }
}
function wall(p:G,x:number,z:number,len:number,h=2.22,angle=0){
 const a=group(p,x,0,z,angle)
 box(a,plaster,0,h*.5,0,len,h,.376)
 box(a,0x805043,0,.416,0,len,.83,.456)
 for(const y of [.135,.842,h])box(a,dark,0,y,0,len,.162,.481)
 box(a,cedar,0,h+.157,0,len+.097,.184,.593)
 for(const s of [-1,1])upright(a,s*(len/2-.133),0,h+.296)
}
function bars(p:G,x:number,z:number,len:number,h:number,angle=0,lock=false){
 const a=group(p,x,.062,z,angle)
 const n=Math.ceil(len/.394)
 for(let i=0;i<=n;i++)box(a,grille,(i/n-.5)*len,h/2,0,.136,h,.153,.022)
 for(const y of [.143,h*.41,h-.118])box(a,y===h-.118?cedar:dark,0,y,0,len+.17,.19,.26)
 for(const s of [-1,1]){
  box(a,iron,len*.5*s,h/2,0,.144,h,.217)
  for(const y of [.21,h-.22])box(a,brass,len*.5*s,y,0,.22,.115,.28)
 }
 if(lock){
  torus(a,brass,0,h*.535,.153,.173,.048)
  box(a,gold,0,h*.455,.179,.463,.358,.193)
  box(a,dark,0,h*.454,.284,.087,.148,.024,.01)
 }
}
function crate(p:G,x:number,z:number,s=1){
 const a=group(p,x,0,z,.193*x);a.scale.setScalar(s)
 box(a,oak,0,.634,0,1.254,1.267,1.241)
 for(const dir of [-1,1]){
  box(a,plank,dir*.544,.654,0,.151,1.368,1.39)
  box(a,plank,0,.66,dir*.55,1.382,1.359,.135)
  box(a,cedar,0,.638,dir*.635,1.32,.14,.1).rotation.z=.701
 }
 box(a,cedar,0,1.316,0,1.54,.122,.173).rotation.y=-.746
}
function seal(p:G,x:number,z:number){
 for(const s of [-1,1]){
  box(p,0xd59c64,x,.147,z,.276,.146,2.474).rotation.y=s*.889
 }
 box(p,0xffe6b2,x,.259,z,.57,.056,1.665).rotation.y=-.255
 box(p,rust,x,.313,z,.319,.061,.332).rotation.y=-.255
}
function clutter(a:G){
 crate(a,-1.76,-.352)
 crate(a,-.618,.075,.751)
 for(const j of [-1,0,1]){
  box(a,0xa97340,.922,.159+.122*(j+1),.538,2.276,.125,.273).rotation.y=-.2+j*.46
  puff(a,0x928582,.231+.496*j,.15,-.885+.21*j,.299,.164,.202)
 }
 seal(a,.63,.047)
}
function cot(a:G){
 box(a,cedar,-1.55,.257,.07,1.973,.372,3.862)
 box(a,0xe3b77f,-1.55,.531,.07,1.932,.207,3.752,.092)
 box(a,cream,-1.55,.74,-1.262,1.27,.305,.644,.149)
 box(a,0x536985,-1.55,.744,.88,2.016,.318,1.991,.073)
 box(a,0x9ba7ad,-1.55,.907,.235,1.959,.064,.194)
 // Box latrine with a wooden lid and water pipe.
 box(a,oak,1.98,.429,-1.408,.897,.827,.899)
 box(a,dark,1.98,.869,-1.408,.976,.114,.972)
 cyl(a,0x8b8541,2.45,.774,-1.864,.093,1.493)
}
function corridor(p:G){
 box(p,0x292535,0,-.611,0,61,1,96)
 // Blue-grey flagstones in the aisle, separated from the wood-floored entry hall.
 for(let row=-15;row<=7;row++)for(let k=-1;k<=1;k++){
  const x=k*1.343
  box(p,[0x858994,0x99979a,0x88898b][(row+k+33)%3],x,-.083,row*1.236,1.333,.18,1.223,.024)
 }
 for(const s of [-1,1]){
  wall(p,s*5.57,-7.86,7.45,1.892)
  for(let i=1;i<4;i++){
   const z=-7.86+i*5.24
   const height=i===3?2.64:1.661
   wall(p,s*7.958,z,2.54,height-.228)
   bars(p,s*4.402,z,4.495,height)
   box(p,iron,s*4.379,height+.057,z,4.806,.135,.307)
   for(const x of [2.12,6.721])upright(p,s*x,z,height+.232)
  }
  wall(p,s*9.213,0,15.89,3.018,pi/2)
  for(let i=0;i<3;i++){
   const z=5.24*(i-1)
   wood(p,s*5.547,z,6.979,4.875,.067,0x99623e)
   for(const d of [-1,1]){
    bars(p,s*2.013,z+1.804*d,1.277,2.656,pi/2)
    upright(p,s*2.006,z+1.077*d,2.791)
   }
   box(p,dark,s*2,2.793,z,.295,.209,5.195)
   if(i!==2)lamp(p,s*1.73,2.288,z+2.512,.698)
   // High barred window and stone sill.
   const w=group(p,s*8.921,1.942,z,-s*pi/2)
   box(w,ink,0,0,0,2.416,1.346,.158)
   for(let j=-2;j<=2;j++)box(w,cedar,j*.431,0,.104,.1,1.416,.133,.02)
  }
  box(p,0xe2b064,s*1.664,.032,0,.071,.058,15.435,.017)
 }
}
function hall(p:G){
 wood(p,0,16.281,22.221,16.539,.026,0xb97445)
 for(let i=0;i<3;i++){
  const z=10.53+i*5.06
  box(p,0x613c30,0,.046,z,22,.11,.14)
 }
 for(const s of [-1,1]){
  wall(p,s*10.866,16.22,16.23,3.089,pi/2)
  wall(p,s*6.672,24.18,8.938,1.55)
  upright(p,2.354*s,24.18,3.598)
  lamp(p,2.225*s,2.856,23.695,.89)
  const frame=group(p,2.182*s,2.986,8.466)
  flag(frame,0,0,0,s<0?teal:rust)
  lamp(p,3.311*s,2.24,8.404,.81)
 }
 // Two gates on different faces of the holding cage.
 for(const z of [18.63,22.017])bars(p,5.013,z,z>20?3.362:1.15,2.677,pi/2)
 bars(p,8.903,17.95,3.362,2.68)
 for(const x of [5.01,7.17,10.38])upright(p,x,17.98,2.8)
 bars(p,6.106,17.955,1.88,2.67,0,true)
 box(p,cedar,7.677,2.849,17.963,5.76,.225,.414)
 wood(p,7.796,21.035,5.31,5.848,.122,0x946140)
 box(p,cedar,8.05,.434,22.84,3.812,.739,.793)
 lamp(p,5.042,2.197,17.681,.812)
 // Record counter, folding screen and change of clothes.
 desk(p,4.351,10.86)
 for(let j=0;j<2;j++){
  box(p,0xc54c29,6.699+j*1.274,1.663,9.447,1.217,2.707,.156)
  box(p,0xf9cf87,6.699+j*1.274,.553,9.549,1.159,.077,.048)
 }
 box(p,dark,7.282,3.161,9.445,3.142,.194,.179)
 for(const x of [5.854,8.781])upright(p,x,9.445,3.3)
 for(let i=0;i<3;i++)box(p,0xea782d,6.529,.235+i*.196,10.904,1.315,.197,.875,.069)
 // Discharge window and ledger on the left.
 const d=group(p,-4.911,0,13.374,1.123)
 desk(d,0,0)
 box(d,rust,.667,1.349,.258,.276,.381,.285)
 coins(d,-.69,1.223,.28)
 for(const i of [-1,1])upright(d,i*1.64,0,2.873)
 for(const j of [-1,1])lamp(d,j*1.641,2.371,.31,.58)
 box(p,cedar,-7.63,.703,9.414,3.25,1.443,1.252)
 for(let i=0;i<3;i++)box(p,i%2?teal:cream,-7.93+i*.68,1.546,9.41,.591,.213,.911)
 for(const i of [-1,1])crate(p,-7.31+i*.831,21.856)
 // South entrance and the covered walk beyond the gate.
 for(let i=0;i<10;i++)box(p,i%2?0x716b72:0x7e7678,0,-.143,24.847+i*1.131,23,.253,1.129)
 for(const s of [-1,1]){
  upright(p,s*2.898,26.461,3.887)
  lamp(p,s*2.401,2.801,26.755,.912)
  for(let j=0;j<4;j++)box(p,0x926344,s*5.954,.063,27.2+j*1.242,3.71,.146,1.162)
  box(p,cedar,2.138*s,.044,25.693,.218,.109,3.133)
  for(let j=0;j<4;j++){upright(p,s*4.705,25.497+j*2.657,1.021)}
  box(p,rust,s*4.705,.853,29.345,.167,.187,8.694)
 }
 box(p,dark,0,3.849,26.461,7.234,.568,.619)
 box(p,tile,0,4.188,26.461,7.833,.265,1.124)
 for(let j=-9;j<=9;j++)cyl(p,0x58516c,j*.414,4.324,26.466,.107,1.222).rotation.x=pi/2
 box(p,brass,0,3.746,26.727,3.589,1.215,.296)
 box(p,ink,0,3.751,26.812,3.41,1.038,.203)
}
function prisonSign(p:G){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=160
 const ctx=canvas.getContext('2d')!
 ctx.font='bold 110px KaiTi, STKaiti, serif';ctx.textAlign='center'
 ctx.fillStyle='#ffda8c';ctx.fillText('赤松大牢',256,123)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const plate=new T.Mesh(new T.PlaneGeometry(3.367,.988),new T.MeshBasicMaterial({map,transparent:true}))
 plate.position.set(0,3.735,26.939)
 p.add(plate)
}
function north(p:G){
 for(let r=0;r<4;r++)for(let j=-5;j<=5;j++){
  box(p,(j+r)%2?0x9c9491:0x989192,j*1.832,-.078,-8.883-r*1.44,1.821,.165,1.423,.019)
 }
 for(const s of [-1,1]){
  const x=s*6.501
  wood(p,x,-17.108,7.81,6.475,.06,0x9c6144)
  wall(p,s*10.226,-18.861,22.527,2.711,pi/2)
  wall(p,s*2.661,-17.12,6.497,2.086,pi/2)
  for(const d of [-1,1]){
   bars(p,x+2.311*d,-13.874,2.367,2.245)
   upright(p,x+1.134*d,-13.874,2.549)
  }
  lamp(p,x+1.378*s,2.061,-13.57,.752)
  wall(p,s*6.041,-20.786,8.379,2.562)
  flag(p,x,2.775,-20.415,rust)
 }
 box(p,oak,-1.795,.479,-16.924,.949,.84,4.652)
 wood(p,0,-25.872,20.15,9.774,.027,0x996343)
 wall(p,0,-30.752,20.661,3.073)
 for(const x of [-7,-3.6,3.6,7]){
  desk(p,x,-24.733,false)
  box(p,0xffca78,x,1.285,-24.755,1.922,.282,.515)
  logs(p,x,.05,-28.677)
 }
 for(const s of [-1,1]){
  lamp(p,s*2.156,2.097,-20.315,.85);upright(p,s*1.77,-20.81,3.091)
  flag(p,s*3.452,3.12,-30.269)
 }
 box(p,ink,2.011,1,-20.386,.574,.966,.383)
}
export function jailSet(p:G){
 baked(p,hall);baked(p,corridor);baked(p,north)
 prisonSign(p)
 const holding=baked(p,a=>bars(a,0,0,1.646,2.647,0,true),5.015,0,19.776,pi/2)
 const entrance=baked(p,a=>bars(a,0,0,3.235,2.769,0,true),0,0,-20.793)
 const lever=baked(p,a=>{
  cyl(a,brass,0,.431,0,.079,.966)
  box(a,rust,0,.915,0,.534,.208,.221)
 },2.041,1.016,-20.116)
 const rooms=cells.map((key,j)=>{
  const [x,z]=posts[key].at
  const dirty=baked(p,clutter,x,.069,z,[0,2.81,-.37,.56,2.93,-.56][j]),clean=baked(p,cot,x,.067,z,x>0?pi:0)
  const door=baked(p,g=>bars(g,0,0,1.937,2.65,0,true),x<0?-2:2,0,z,pi/2)
  shade(p,x,z,7,5,.084,.4)
  return (s:State,work:boolean,dt:number)=>{
   dirty.visible=j>=s.cells;clean.visible=!dirty.visible
   const open=targetPost(s)===key&&work
   door.position.z+=((open?-1.9:0)+z-door.position.z)*(1-Math.exp(-dt*9))
  }
 })
 const courts=[-6.52,6.52].map(x=>{
  const before=baked(p,clutter,x,.086,-17),after=baked(p,a=>{
   desk(a,0,0);box(a,teal,0,.147,1.27,1.18,.205,1.12)
  },x,.068,-17.248)
  return (unlocked:boolean)=>{before.visible=!unlocked;after.visible=unlocked}
 })
 const damage=baked(p,g=>{
  for(let i=0;i<5;i++)puff(g,i%2?0x579899:0x4e9fb3,-3.429-.396*i,.137,5.072+Math.sin(i*3.71)*1.066,.983,.043,.738)
 })
 const drops=Array.from({length:8},()=>puff(p,0x6ce3f1,0,0,0,.103,.152,.103))
 const saws=[-3.6,3.6].map(x=>baked(p,g=>{
  box(g,0xbac6d2,0,0,0,.079,.32,1.334)
  box(g,ink,0,.111,-.788,.159,.192,.453)
  for(let i=-3;i<=3;i++)box(g,0x8993a5,0,-.159,.148*i,.078,.14,.107,0)
 },x,1.55,-24.72))
 return (s:State,dt:number,work:boolean)=>{
  rooms.forEach(a=>a(s,work,dt))
  courts[0](s.step>=10);courts[1](s.step>=27)
  const t=s.clock
  damage.visible=s.step>=15&&s.step<22
  drops.forEach((a,j)=>{
   a.visible=s.step===15
   const u=(t*1.81+j/8)%1
   a.position.set(-3.233-.646*u,1.152+u*3.4-u*u*4.406,3.678+u*1.753)
  })
  entrance.position.x+=((s.step>=12?-3.52:0)-entrance.position.x)*Math.min(1,dt*4.8)
  lever.rotation.x=s.step>=12?2.52:.57
  holding.position.z+=((targetPost(s)==='intake'&&work?21.38:19.776)-holding.position.z)*Math.min(1,dt*7)
  saws.forEach((a,j)=>{a.visible=s.step>=(j?15:13);a.position.z=-24.89+Math.sin(t*9+j)*.226})
 }
}
