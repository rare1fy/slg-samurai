import * as T from 'three'
import {pi,group,box,cyl,puff,torus,shade,bake} from './kit'
import {popScale} from './brush-fx'
import {logs,coins} from './architecture'
import {examinationDesk} from './interrogation'
import {interiorKit as f,office,officeEntrance,grounds} from './edo-scenes/interior'
import {lamp,counter as desk,banner as flag,partition} from './indoor-craft'
import {cells,posts,keys} from '../design'
import type {State} from '../game'
import type {Person} from './people'
import {targetPost} from '../game'
import {atFirstShutter,practiceOpen} from '../station-floor'
import type {Point} from '../design'
const {iron,brass,oak,cedar,charcoal:dark,ivory:cream,ink,red:rust,gold,teal,amber:plank}=f
const tile=0x354459
type G=T.Group
// Shared post centres. Each wing is wider than the cell block, so its end
// wall needs to turn all the way out to the next wing's side wall.
const pitch=5.24,rowEnd=pitch*1.5,aisle=2.01,cellWall=9.213
const hallWall=10.866,south=24.18,holdingX=5.013,holdingZ=17.955
const courtWall=10.226,courtAisle=2.661,courtZ=-13.874,shopZ=-20.793,northZ=-30.752
const track=.17 // separate the sliding leaves from the .162-deep fixed frames

function baked(p:G,create:(a:G)=>void,x=0,y=0,z=0,yaw=0){
 const a=group(p,x,y,z,yaw)
 create(a);bake(a);return a
}
function upright(p:G,x:number,z:number,h=2.56){
 f.post(p,x,z,h,cedar,.264)
}
function bars(p:G,x:number,z:number,len:number,h:number,angle=0,lock=false){
 const frame=group(p,x,.057,z,angle)
 f.screen(frame,0,0,len,h)
 if(lock)f.heavyLock(frame,0,h*.55,.015,.62)
}
function span(p:G,[x,z]:Point,[endX,endZ]:Point,h:number,style:'paper'|'wood'|'bars'='paper'){
 const width=Math.hypot(endX-x,endZ-z),yaw=Math.atan2(z-endZ,endX-x)
 const cx=(x+endX)/2,cz=(z+endZ)/2
 if(style==='bars')bars(p,cx,cz,width,h,yaw)
 else f.wall(p,cx,cz,width,h,yaw,style==='paper')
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
 // Keep the mat at the outer rail and the escort path at the aisle clear.
 f.tatami(a,-1.66,0,1.38,2.94,.218)
 f.b(a,cream,-1.66,.344,-1.012,1.073,.199,.486)
 f.b(a,f.blue,-1.66,.338,.56,1.38,.198,1.56)
 f.b(a,f.linen,-1.66,.445,.046,1.36,.019,.105)
 f.pail(a,-2.51,1.825,.89)
 f.stocks(a,.19,-1.775,.11)
}
function corridor(p:G){
 box(p,0x292535,0,-.611,0,61,1,96)
 // Carry the same floorboard pitch and stitched runner through all six cells.
 f.boards(p,0,0,2*aisle,2*rowEnd,.021,true)
 f.rug(p,0,0,1.818,15.84,.024,0x533b34,0xbb905e)
 for(const s of [-1,1]){
  span(p,[s*aisle,-rowEnd],[s*courtWall,-rowEnd],1.872)
  span(p,[s*cellWall,-rowEnd],[s*cellWall,rowEnd],2.28)
  for(let i=1;i<4;i++){
   const z=-rowEnd+i*pitch
   const height=i===3?1.99:1.26
   span(p,[s*6.721,z],[s*(i===3&&s>0?hallWall:cellWall),z],height-.107,'wood')
   span(p,[s*aisle,z],[s*6.721,z],height,'bars')
   upright(p,s*aisle,z,2.161)
  }
  for(let i=0;i<3;i++){
   const z=pitch*(i-1)
   f.boards(p,s*(aisle+cellWall)/2,z,cellWall-aisle,pitch,.067)
   for(const d of [-1,1]){
    const jamb=z+1.077*d
    span(p,[s*aisle,jamb],[s*aisle,z+pitch*d/2],2.008,'bars')
    upright(p,s*aisle,jamb,2.161)
   }
   f.b(p,cedar,s*aisle,.044,z,.283,.078,2.166)
   lamp(group(p,s*(aisle-.24),0,z-1.893,-s*pi/2),0,2.04,0,.936)
   for(let j=-1;j<=1;j++)f.b(p,brass,s*.666,.061,z+j*.182,.092,.007,.092).rotation.y=pi/4
   const tally=(2-i)*2+Number(s>0)+1
   f.b(p,f.indigo,s*2,2.106,z-.695,.268,.079,.783)
   for(let k=0;k<tally;k++)f.b(p,gold,s*2+(k%2-.5)*.126,2.156,z-.902+Math.floor(k/2)*.205,.082,.022,.129)
  }
 }
}
function hall(p:G){
 f.boards(p,0,(rowEnd+24.55)/2,22.221,24.55-rowEnd,.026,true)
 // The west intake opens onto the training mats beside the first jail row.
 f.boards(p,-16.66,(rowEnd+24.55)/2,11.1,24.55-rowEnd,.026,true)
 span(p,[-22.21,rowEnd],[-22.21,south],2.51)
 span(p,[-22.21,south],[-15.13,south],.895,'wood')
 span(p,[-11.06,south],[-hallWall,south],.895,'wood')
 for(const x of [-15.13,-11.06]){upright(p,x,south,2.36);lamp(p,x,1.88,south+.22)}
 f.stoneFloor(p,-13.09,25.11,4.1,1.8,.006)
 box(p,0xaf865c,-16.7,-.226,30.62,11.24,.31,12.2)
 const lacquer=0x873d30
 f.rug(p,0,16.249,2.717,16.19,.027,lacquer,0xd0b084)
 for(const z of [9.14,15.5,20.23,23.36])f.crest(group(p,0,.064,z).rotateX(-pi/2),0,0,0,.332,0xdbba80,lacquer)
 // A low evidence desk, weapon rack and posted cases flank the entrance.
 f.arrestRack(p,-3.328,23.48,0,.871)
 f.notice(p,-5.621,23.406)
 f.swordRack(p,3.72,23.592)
 f.bamboo(p,9.827,23.385,1.094)
 for(const s of [-1,1]){
  if(s>0){
   span(p,[hallWall,rowEnd],[hallWall,14.725],2.51)
   span(p,[hallWall,17.465],[hallWall,south],2.51)
  }
  span(p,[s*2.354,south],[s*hallWall,south],.895,'wood')
  f.b(p,cedar,s*(aisle+6.721)/2,2.119,rowEnd,6.721-aisle,.133,.257)
  const frame=group(p,2.803*s,2.138,rowEnd+.149)
  flag(frame,0,0,0,s<0?teal:rust)
  lamp(p,3.676*s,1.724,rowEnd+.343,.88)
 }
 // Two gates on different faces of the holding cage.
 span(p,[holdingX,holdingZ],[holdingX,18.88],2.175,'bars')
 span(p,[holdingX,20.67],[holdingX,south],2.175,'bars')
 for(const z of [18.88,20.67,south])upright(p,holdingX,z,2.38)
 f.boards(p,(holdingX+hallWall)/2,(holdingZ+south)/2,hallWall-holdingX,south-holdingZ,.073)
 f.tatami(p,8.51,23.171,2.263,1.182,.133)
 for(const s of [-1,1])f.cushion(p,8.52+s*.509,.149,23.264,s>0?teal:f.indigo)
 f.stocks(p,5.915,23.219,-.252)
 // Record counter, folding screen and change of clothes.
 desk(p,4.351,10.86)
 f.tatami(p,7.421,10.44,4.176,2.135,.073)
 f.wall(p,7.31,9.118,3.651,1.742,0,false)
 const shelf=f.desk(p,7.56,10.669,2.19,1.117,cedar,0,.691)
 for(let j=0;j<2;j++)for(let i=0;i<3+j;i++){
  f.b(shelf,[f.blue,f.teal,f.ivory,f.red][i],j*.864-.432,.081+i*.161,0,.775,.157,.726)
  f.b(shelf,plank,j*.864-.432,.081+i*.161,0,.089,.159,.731)
 }
 f.archive(p,9.85,10.19,-pi/2)
 f.crest(p,7.32,1.411,9.248,.236,f.ivory,f.red)
 // Discharge window and ledger on the left.
 const d=group(p,-4.911,0,13.374,1.123)
 const ledger=f.desk(d,0,0,2.61,1.247,cedar,0,.883)
 f.writing(group(ledger,0,0,-.324),2.61)
 coins(d,-.674,.892,.38)
 box(d,cedar,0,.181,-.991,.568,.324,.49)
 box(d,teal,0,.36,-.991,.598,.071,.523)
 for(const i of [-1,1])upright(d,i*1.64,0,2.03)
 for(const j of [-1,1])lamp(d,j*1.641,1.663,.31,.87)
 f.archive(p,-19.69,8.48)
 f.scrolls(p,-20.04,1.612,8.48)
 f.bamboo(p,-21.67,22.97)
 for(const i of [-1,1])crate(p,-18.67+i*.831,22.86)
 // The lintel sits beyond the hand-over so both prisoners are visible on approach.
 const lintel=group(p,0,0,2.35)
 for(let i=0;i<20;i++)box(p,i%2?0x716b72:0x7e7678,0,-.143,24.847+i*1.131,23,.253,1.129)
 for(const s of [-1,1]){
  upright(lintel,s*2.898,26.461,3.887)
  lamp(lintel,s*2.898,2.801,26.793,.912)
  for(let j=0;j<4;j++)box(p,0x926344,s*5.954,.063,27.2+j*1.242,3.71,.146,1.162)
  box(p,cedar,2.138*s,.044,25.693,.218,.109,3.133)
  for(let j=0;j<4;j++){upright(p,s*4.705,25.497+j*2.657,1.021)}
  box(p,rust,s*4.705,.853,29.345,.167,.187,8.694)
 }
}
// Bake the roof separately so the whole sign and beam cut away together.
function southRoof(lintel:G){
 box(lintel,dark,0,3.849,26.461,7.234,.568,.619)
 box(lintel,tile,0,4.188,26.461,7.833,.265,1.124)
 for(let j=-9;j<=9;j++)cyl(lintel,0x58516c,j*.414,4.324,26.466,.107,1.222).rotation.x=pi/2
 box(lintel,brass,0,3.746,26.727,3.589,1.215,.296)
 box(lintel,ink,0,3.751,26.812,3.41,1.038,.203)
}
function prisonSign(p:G){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=160
 const ctx=canvas.getContext('2d')!
 ctx.font='bold 94px "West Gate Kai",KaiTi,STKaiti,SimSun,serif';ctx.textAlign='center'
 ctx.fillStyle='#ffda8c';ctx.fillText('赤松奉行所',256,116)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const plate=new T.Mesh(new T.PlaneGeometry(3.367,.988),new T.MeshBasicMaterial({map,transparent:true}))
 plate.position.set(0,3.735,26.939)
 p.add(plate)
}
function north(p:G){
 f.stoneFloor(p,0,(courtZ-rowEnd)/2,2*courtWall,-rowEnd-courtZ,.019)
 const center=(courtZ+shopZ)/2,depth=courtZ-shopZ
 f.boards(p,0,center,2*courtAisle,depth,.028)
 f.rug(p,0,-17.3,1.58,6.644,.029,teal,gold)
 for(const s of [-1,1]){
  const x=s*6.501
  f.boards(p,s*(courtWall+courtAisle)/2,center,courtWall-courtAisle,depth,.06)
  span(p,[s*courtWall,northZ],[s*courtWall,-12.28],2.711)
  span(p,[s*courtWall,-9.44],[s*courtWall,-rowEnd],2.711)
  for(const z of [-12.28,-9.44])upright(p,s*courtWall,z,2.74)
  span(p,[s*courtAisle,shopZ],[s*courtAisle,courtZ],2.086)
  f.tatami(p,x,-17.232,6.789,5.703,.081)
  span(p,[s*1.77,shopZ],[s*courtWall,shopZ],1.256,'wood')
  f.archive(p,x+2.299*s,-19.842)
  f.bamboo(p,x-2.212*s,-19.842)
 }
 for(const z of [-18.951,-16.924,-14.897])box(p,cedar,-1.795,.237,z,.644,.395,.169)
 box(p,oak,-1.795,.417,-16.924,.949,.102,4.652)
 f.boards(p,0,(shopZ+northZ)/2,2*courtWall,shopZ-northZ,.027)
 span(p,[-courtWall,northZ],[courtWall,northZ],3.073)
 f.b(p,cedar,0,.035,shopZ,3.54,.069,.271)
 for(const x of [-6,-2.2,2.2,6]){
  f.notice(p,x,-30.29)
  logs(p,x,.05,-29.18)
 }
 for(const s of [-1,1]){
  upright(p,s*1.77,shopZ,3.091)
  lamp(p,s*1.77,2.097,shopZ+.348,.85)
  flag(p,s*3.452,3.094,northZ+.137)
 }
 box(p,ink,2.12,1,-20.386,.574,.966,.383)
}
// The lever unlocks the workshop for good. The sliding leaf itself is
// spring-returned, and must wait for the *last* body through the opening.
function workshopDoor(p:G){
 const z=shopZ
 partition(p,'工坊门楣',g=>{
  f.b(g,cedar,0,2.923,0,4.06,.266,.365)
  f.b(g,iron,0,3.098,0,4.18,.11,.566)
 },0,z)
 const entrance=partition(p,'工坊格扉',g=>{
  bars(g,0,0,3.235,2.087)
  box(g,iron,1.404,1.204,.106,.235,.243,.09)
  box(g,brass,1.404,1.204,.169,.126,.182,.058)
 },0,z)
 const lock=baked(p,g=>f.heavyLock(g,0,0,0,.91),1.676,1.091,z+.252)
 const bolt=group(p,1.676,1.204,z+.218)
 box(bolt,brass,.12,0,0,.44,.105,.094)
 bolt.name='工坊回闩'
 const previous=new Map<G,number>()
 let open=0,hold=0
 return (s:State,dt:number,age:number,crew:Person[])=>{
  const locked=s.step<12
  lock.visible=locked
  // Show the first opening during the reveal, even if the player never
  // steps forward. Pausing on the dialogue cannot leave the gate ajar.
  let request=s.step===12&&age<1.38,clearance=0,inside=false,outside=false
  for(const {root,role} of crew){
   if(!root.visible||Math.abs(root.position.x)>1.86){
    previous.delete(root)
    continue
   }
   const dz=root.position.z-z,d=Math.abs(dz),last=previous.get(root)
   // The officer steps aside during a handoff, then returns to the pad.
   // Only walking under player control indicates an intent to cross again.
   const approach=role==='lord'?Math.abs(s.pos[1]-z):d
   previous.set(root,approach)
   if(d>1.94)continue
   if(dz<0)inside=true
   else outside=true
   // The shop drop-off can be just 0.64 units beyond the sill. Approach
   // opens the leaf early; simply standing on that pad must not prop it up.
   const approaching=last!==undefined&&last>approach+.0001
   if(d<.615||approaching){
    request=true
    // A loaded save, a reversal or a long frame can start mid-crossing.
    clearance=Math.max(clearance,T.MathUtils.clamp((1.55-d)/.935,0,1))
   }
  }
  if(inside&&outside){request=true;clearance=1}
  hold=locked?0:request?.125:Math.max(0,hold-dt)
  open=locked?0:T.MathUtils.clamp(Math.max(clearance,open+(hold?dt/.31:-dt/.426)),0,1)
  // Withdraw the bolt before the leaf slides, return it after the stop.
  bolt.position.x=1.676+.409*T.MathUtils.smoothstep(open,0,.14)
  entrance.position.x=-3.52*T.MathUtils.smoothstep(open,.14,1)
 }
}
export function jailSet(p:G){
 baked(p,hall);baked(p,corridor);baked(p,north)
 const west=baked(p,g=>span(g,[-hallWall,rowEnd],[-hallWall,south],2.51))
 const shutters=[1,-1].map(side=>baked(p,g=>{
  span(g,[side*courtWall,-12.28],[side*courtWall,-9.44],2.71,'wood')
  for(const d of [-1,1])box(g,oak,side*(courtWall-.14),1.34,-10.86,.13,.21,3.41).rotation.x=d*.63
  box(g,rust,side*(courtWall-.25),1.43,-10.86,.15,.98,.63)
 }))
 grounds(p,true)
 f.stoneFloor(p,15.36,23.97,8.22,1.63,.006)
 baked(p,g=>office(g,true))
 partition(p,'奉行间门楣',officeEntrance)
 const roof=partition(p,'奉行所南门门楣',southRoof,0,2.35)
 // Multiple overlapping courses of tile otherwise darken each other.
 roof.userData.cutOpacity=.024
 prisonSign(roof)
 // Doors retain their own moving origins. Keep masonry and the ceiling beam
 // separate so the foreground system can fade one structural piece at a time.
 for(const s of [-1,1]){
  partition(p,'南门灯柱',g=>{
   f.post(g,0,0,2.494,rust,.29)
   lamp(g,0,2.042,-.277)
  },s*2.354,south)
  partition(p,'审讯间格扇',g=>{
   for(const d of [-1,1]){
    const edge=(s===d?courtWall:courtAisle)-6.501
    span(g,[1.134*d,0],[s*edge,0],1.892,'bars')
    upright(g,1.134*d,0,2.135)
   }
   lamp(g,1.134*s,2.04,.361,.918)
  },s*6.501,courtZ)
 }
 partition(p,'羁押室北格扇',g=>{
  span(g,[0,0],[hallWall-7.164,0],2.173,'bars')
  upright(g,0,0,2.38)
 },7.164,holdingZ)
 partition(p,'羁押室门楣',g=>{
  upright(g,0,0,2.38)
  f.b(g,cedar,(hallWall-holdingX)/2,2.379,0,hallWall-holdingX+.314,.172,.289)
  lamp(group(g,0,0,0,pi),0,2.08,.381)
 },holdingX,holdingZ)
 // The sliding leaves travel on the outside of the stationary screens.
 const holding=partition(p,'羁押室侧门',a=>bars(a,0,0,1.646,2.178,0,true),holdingX-track,19.776,-pi/2)
 const fetch=partition(p,'提人格扇',a=>bars(a,0,0,1.88,2.178,0,true),6.106,holdingZ-track,pi)
 const workshop=workshopDoor(p)
 const rooms=cells.map((key,j)=>{
  const [x,z]=posts[key].at
  const dirty=baked(p,clutter,x,.069,z,[0,2.81,-.37,.56,2.93,-.56][j]),clean=baked(p,cot,x,.067,z,x>0?pi:0)
  const door=partition(p,key,g=>bars(g,0,0,1.937,2.008,0,true),Math.sign(x)*(aisle-track),z,x<0?pi/2:-pi/2)
  shade(p,x,z,7,5,.084,.4)
  let wasClean:boolean|null=null,popAge=1
  return (s:State,work:boolean,dt:number,age:number,autoOpen=false)=>{
   const isClean=j<s.cells
   if(wasClean===false&&isClean)popAge=0
   else popAge=Math.min(1,popAge+dt)
   wasClean=isClean
   dirty.visible=!isClean;clean.visible=isClean
   if(isClean)clean.scale.setScalar(popScale(popAge))
   const cleaning=targetPost(s)===key&&dirty.visible?s.deposit.phase?.time??0:0
   dirty.scale.setScalar(1-.96*T.MathUtils.smoothstep(cleaning,.08,1))
   const kick=age<1.88&&((s.step===5&&j===0)||(s.step===9&&j===1))
    // Hold only the cell the escort is leaving while the prisoner clears it.
    const departing=s.escorting&&((s.step===10&&j===0)||(s.step===13&&j===1))
   const open=targetPost(s)===key&&work||kick||autoOpen
      ||(s.step===16&&j===0&&age<1.28)
      ||departing&&Math.abs(s.pos[1]-z)<1.16
   const targetZ=(open?-1.9:0)+z
   if(kick&&age<.06)door.position.z=targetZ
   else door.position.z+=(targetZ-door.position.z)*(1-Math.exp(-dt*(open?16:9)))
  }
 })
 const courts=[-6.52,6.52].map(x=>{
  const before=baked(p,clutter,x,.086,-17)
  const table=examinationDesk(p,x)
  let wasUnlocked:boolean|null=null,popAge=1
  return (unlocked:boolean,dt:number,cleaning:number)=>{
   if(wasUnlocked===false&&unlocked)popAge=0
   else popAge=Math.min(1,popAge+dt)
   wasUnlocked=unlocked
   before.visible=!unlocked;table.visible=unlocked
   before.scale.setScalar(1-.96*T.MathUtils.smoothstep(cleaning,.08,1))
   if(unlocked)table.scale.setScalar(popScale(popAge))
  }
 })
 const lights=baked(p,g=>{
  for(const x of [-6,-2.2,2.2,6]){
   f.b(g,iron,x,3.064,northZ+.399,.078,.086,.799)
   lamp(g,x,2.71,northZ+1.04,.771)
  }
 })
 let holdTime=0,fetchTime=0
 function animate(s:State,dt:number,work:boolean,age:number,handover:boolean,autoOpenCells?:Set<number>,autoFetch=false){
  west.visible=!(s.land?.done.includes(59)||s.scene==='room'&&['office','dojo'].includes(s.land?.hall??''))
  shutters.forEach((wall,j)=>wall.visible=j===1||!s.land?.done.includes(44)&&!atFirstShutter(s)&&!practiceOpen(s))
  rooms.forEach((a,j)=>a(s,work,dt,age,!!autoOpenCells?.has(j)))
  const progress=s.deposit.phase?.time??0
  courts[0](s.step>=10,dt,s.step===9?progress:0)
  courts[1](s.step>=27,dt,s.step===26?progress:0)
  const target=targetPost(s)
  lights.visible=s.step>=12
  // Let a trailing prisoner clear the threshold before the bar slides back.
  const transfer=target==='intake'&&work||handover
  const taking=target==='fetch'&&work||autoFetch||s.escorting&&(s.step===4||s.step===8)&&s.pos[1]>14
  holdTime=transfer?.36:Math.max(0,holdTime-dt)
  fetchTime=taking?.25:Math.max(0,fetchTime-dt)
  holding.position.z+=((holdTime?21.38:19.776)-holding.position.z)*(1-Math.exp(-dt*10))
  fetch.position.x+=((fetchTime?8.21:6.106)-fetch.position.x)*(1-Math.exp(-dt*10))
 }
 return Object.assign(animate,{workshop})
}
