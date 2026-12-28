import {axis,cityUnit,originX,siteAt} from '../city-plan'
import {firebox,residue} from './edo-scenes/haze'
import type {Group} from 'three'
import {group} from './kit'
import {keys,lots,sites,route,home,distance} from '../design'
import type {Point,Lot,Site} from '../design'
import {Carpenter,pi,sides,beam,ink,wood,cedar,red,blue,pine,gold,paper} from './edo-scenes/joinery'
import {keep,gate,meadow,avenue,cross,river} from './edo-scenes/landscape'
import {paddy,mill,damagedMill,waterWheel,streets} from './edo-scenes/town'
import {district,shed} from './edo-scenes/trades'
import {inn,storehouse,freight,ruin} from './edo-scenes/street'
import {scaffold} from './edo-scenes/siege'

// The campaign grid is in map units. Convert the same set pieces as the
// prologue at the boundary, leaving work stations and touch anchors intact.
function unit(p:Group,b:Carpenter,name:string,front=false){
 const g=b.flush(p,name)
 if(front)g.userData.foreground=true
 return g
}
// Temporary work on the occupied keep. Scaffolds sit clear of the stairs
// and can be hidden independently of the level and decoration variants.
export function keepWorks(parent:Group){
 const b=new Carpenter(117)
 b.at(0,0,0,0,()=>{
  scaffold(b,-9.65,0,-.21,12.56,13.55,-pi/2,false)
  scaffold(b,9.65,0,-.21,12.56,13.55,pi/2,false)
  for(const side of sides){
   scaffold(b,side*6.49,0,7.96,5.68,8.76,0,false)
   b.fence([side*10.82,0,-8.1],[side*10.82,0,10.74],7,1.48,gold)
   b.fence([side*10.82,0,10.74],[side*3.48,0,10.74],3,1.48,gold)
  }
  b.at(-6.67,.03,9.61,pi/2,()=>freight(b),.95)
 },.333)
 return unit(parent,b,'天守阁修缮')
}
export function wheel(p:Group){
 p.userData.prepared=true
 // The animated spindle in the mill is on local Z; the scene wheel turns on X.
 const a=waterWheel(p,0,0)
 a.position.setScalar(0)
 a.rotation.y=pi/2
 a.scale.setScalar(.493)
}
export function plot(p:Group,k:Exclude<Lot,'prison'>,level:number,banner=0){
 p.userData.prepared=true
 const b=new Carpenter(475)
 const name=lots[k].name
 if(!level&&k==='farm'){
  b.at(0,.041,-.38,pi,()=>paddy(b,0),.294)
  unit(p,b,name+' · 荒田')
  return
 }
 if(!level){
  b.box(0x978269,0,.025,0,4.81,.079,4)
  for(const s of sides){
   b.fence([s*2.22,0,-1.84],[s*2.22,0,1.84],3,.61)
   for(let j=0;j<4;j++)b.box(j%2?cedar:wood,.97*s,.13+j*.16,.28,1.36,.151,2.12)
  }
  if(k==='mill')b.at(0,0,-.41,0,()=>damagedMill(b),cityUnit)
  b.at(0,0,0,0,()=>scaffold(b,0,0,-3.4,8.36,3.21,0,false),.49)
  unit(p,b,name+' · 待建')
  return
 }
 if(k==='castle'){
  // Keep the stair toe clear of the first patrol waypoint.
  b.at(0,0,0,0,()=>{
   keep(b,level>=4?3:2,[undefined,0xbd3527,0x368f83][banner],[undefined,0x593225,0x193d51][banner])
   if(level===1)scaffold(b,-9.35,0,-.26,9.4,7.77,-pi/2)
  },.333)
 }else if(k==='house'){
  b.at(0,0,-.28,0,()=>{
   inn(b,7.31,5.51,blue)
   b.banner(3.69,3.71,-.34,red,1.12)
   b.tub(-3.48,0,3.79,.45)
  },.505)
 }else if(k==='mill'){
  // Match the wet race to the rotating wheel and leave the front for the sawyers.
  b.at(0,0,-.41,0,()=>mill(b),.32)
  b.box(0x3b5359,-.744,.217,1.97,2.87,.42,1.35)
  for(const s of sides)b.box(0x797268,-.744,.27,1.97+s*.71,2.99,.58,.138)
 }else{
  // Give the workers a dry berm at z=1.99. The drying rack sits on the far bank.
  b.at(0,.041,-.38,pi,()=>paddy(b,1),.294)
  b.box(0x807351,0,.186,1.98,4.52,.409,.657)
 }
 unit(p,b,name,k!=='farm').userData.site=true
}

// Group only the distant foliage. Every tree within the playable strip
// gets a separate root so fading one crown cannot affect its neighbours.
function tree(p:Group,x:number,z:number,size:number,kind:number){
 const b=new Carpenter(311+Math.round(9*x+27*z))
 b.tree(0,0,size,kind)
 const g=unit(p,b,'街树',true)
 g.position.set(x,0,z)
}
const [,westRoad]=siteAt(600)
function flank(p:Group,x:number,z:number,yaw:number,n:number,seed:number,gate=false){
 const b=new Carpenter(seed)
 for(let j=0;j<n;j++){
  const x=(j+b.rnd())*1.79
  // Keep the west approach clear even from the oblique town camera.
  // Scale down only roadside trees. The seed and neighbouring groves stay put.
  const lane=gate?Math.abs(z-x-westRoad-1.55):Infinity
  const height=lane<4.15?.075:lane<5.46?.43:1
  b.tree(x,-b.rnd()*2,height*(.59+b.rnd()*.54),b.pick([4,0,4,0,2,4]))
  b.scrub(x,.17,.68,.47)
  if(j%2)b.ball(0x77736a,x,.02,-.45,.69,.47,.63,true)
 }
 const g=b.flush(p,'林缘')
 g.position.set(x,0,z);g.rotation.y=yaw
}
function embankment(b:Carpenter,x:number,z:number,w:number,bridges:number[]){
 b.at(x,.076,z,0,()=>river(b,w/.385,8.19),.385)
 for(const u of bridges)b.at(u,.09,z,0,()=>cross(b,7.41,11.76,.88),.385)
}
export function city(p:Group){
 p.userData.prepared=true
 const b=new Carpenter(155)
 meadow(p,-10,23,155,163,451)
 const inner=group(p,originX,0,0)
 inner.scale.setScalar(cityUnit)
 b.box(0xa08a6e,-4.915,-.113,2.31,138.38,.218,136.66)
 b.box(0x877b57,-48,.001,-40,34,.013,34)
 b.box(0x938372,32,.001,-36,49,.013,34)
 b.box(0x8b835a,25,.001,24,33,.013,28)
 streets(b,inner,true)
 // Keep the outer campaign and all of its saved waypoints in map units.
 embankment(b,-9,24.9,86,[-4.9,-18,-32])
 embankment(b,-9,74.4,86,[-15])
 unit(p,b,'外堀')
 const embers:((t:number)=>void)[]=[]
 // Unoccupied parcels only. Functional buildings and their workers are
 // attached separately so a change of level never leaves a second roof.
 for(const [x,z,turn,style] of [
  [-57,-11,0,5],[-23,-12,0,-1],[-23,-32,1,1],[-23,-47,1,4],
  [16,-28,-1,-1],[51,-10,0,7],[16,-10,-1,5],[51,18,-1,4],[51,31,-1,-1],
  [-42,18,1,-1],[-58,50,0,-1],[-58,62,0,0],[11.3,50.92,-1,1],
  [52,-47,-1,5],[33,-49,0,3],[16,-53,0,-1],[-10,-33,1,3],[1,-33,-1,5],
  [-56,33,0,2],[-26,33,0,7],[32,-12,0,4],
  [50,51,-1,-1],[50,62,-1,7],[-16,63,0,2]
 ]){
  const parcel=group(inner,x,.06,z,turn*pi/2)
  if(style<0){
   ruin(b,7.88)
   b.tree(-3.73,-2.23,.91,3)
   embers.push(residue(inner,[x,.73,z,1.13],embers.length),firebox(inner,x,z,.72,embers.length+1))
  }else district(b,0,0,0,style)
  unit(parcel,b,style<0?'火烧町家':'町家',true)
 }
 for(const [x,z,k] of [[-18,-15,0],[9,-13,1],[-32,18,4],[-39,24,1],[-34,-12,0],
  [36,-7,0],[52,1,1],[53,-32,0],[-19,33,1],[8,33,0],[-62,31,4],[37,57,1],[-19,51,1],
  [-10,-18,1],[1,-18,0],[2,-25,0],[-21,-21,1],[13,-19,4],[20,-16,0],[14,-36,4],
  [39,-46,0],[49,-41,3],[46,-15,1],[-33,-47,4],[-65,-23,0],[-51,-18,1],[-39,-4,0],
  [-29,-5,0],[-39,13,1],[-23,11,0],[37,10,1],[44,24,4],[-20,57,1],[37,47,0]])
  tree(inner,x,z,1.4+b.rnd()*.45,k)
 // The wooded approach is also visible behind the gate in the low tracking shot.
 for(let i=0;i<320;i++){
  const z=-130+200*b.rnd(),x=-124+240*b.rnd()
  if(Math.abs(x-axis)<80&&z>-72||Math.abs(x-axis)<5||Math.abs(z-6.62)<4)continue
  b.tree(x,z,1.6+b.rnd()*2.1,b.pick([0,0,4,4,1,3]))
 }
 for(let j=0;j<180;j++){
  const z=14+b.rnd()*55
  if(Math.abs(z-42)<6)continue
  b.box(b.pick([0xa55332,0xd09a49,0xaa7749]),axis+b.pick(sides)*(.87+2.6*b.rnd()),.101,z,.14,.016,.18,b.rnd()*pi)
 }
 unit(inner,b,'城外林丘与落叶')
 for(let i=0;i<4;i++)flank(p,-30,21-i*14,pi/2,9,322+i,true)
 for(let i=0;i<4;i++)flank(p,-37+i*15,-23,0,9,502+i)
 for(let i=0;i<3;i++)flank(p,18,-19+i*15,-pi/2,9,400+i)
 for(let i=0;i<4;i++)flank(p,-41.6,69-i*15,pi/2,9,614+i)
 for(let i=0;i<3;i++)flank(p,6,28+i*15,-pi/2,9,712+i)
 return (t:number)=>{for(const step of embers)step(t)}
}

// The world map is a navigable miniature, built with the same timber,
// layered eaves, stone-lined watercourses and foliage as the chase.
export function terrain(p:Group){
 p.userData.prepared=true
 const b=new Carpenter(47)
 meadow(p,0,0,56,66,77)
 b.at(-10,.064,0,pi/2,()=>river(b,126,9.5),.42)
 for(const z of [-12,-4,4,12])b.at(-10,.067,z,pi/2,()=>cross(b,4.71,11.96,.43),.42)
 const roads=new Set<string>()
 function road(a:Point,d:Point){
  const key=[a.join(),d.join()].sort().join('/')
  if(roads.has(key))return
  roads.add(key)
  b.at(0,0,0,0,()=>avenue(b,[a[0]/.34,a[1]/.34],[d[0]/.34,d[1]/.34],2.46,.10+roads.size*.003),.34)
 }
 for(const k of keys(sites)){
  const r=route(k)
  for(let i=1;i<r.length;i++)road(r[i-1],r[i])
 }
 road(sites.rice.at,sites.port.at);road(sites.port.at,sites.fort.at);road(sites.fort.at,sites.bamboo.at)
 road(sites.fort.at,[9,-19]);road(sites.rice.at,[-7,21]);road(home,[7,21]);road(sites.port.at,[-8,-4])
 for(let i=0;i<17;i++){
  const x=b.rnd()*16-8,h=1.48+b.rnd()*3.9
  b.ball(b.pick([0x5a6462,0x655f55,0x657267]),x,-.1,-19-b.rnd()*3,2.37,h,2.84,true)
 }
 unit(p,b,'驿道与白川')
 for(let i=0;i<3;i++){
  flank(p,-15,19-i*13,pi/2,8,281+i)
  flank(p,10,-20+i*13,-pi/2,8,427+i)
 }
 for(let i=0;i<110;i++){
  const x=b.rnd()*16-7.8,z=b.rnd()*38-19
  if([home,...keys(sites).map(k=>sites[k].at)].some(a=>distance(a,[x,z])<3.28))continue
  if(Math.abs(x)>6.6||z<-15)tree(p,x,z,.45+b.rnd()*.28,b.pick([0,4,2,4]))
  else{
   b.ball(i%2?0x767569:0x96866e,x,.045,z,.226,.184,.247,true)
   b.scrub(x+.15,z,.548,.311)
  }
 }
 unit(p,b,'郊野 · 草石')
}
export function token(p:Group,k:Site|'home',won:boolean){
 p.userData.prepared=true
 const b=new Carpenter(511)
 const isHome=k==='home',r=isHome?3.17:2.32,c=won?pine:k==='fort'?red:gold
 b.rod(0x675a50,0,.107,0,r,.22)
 b.rod(c,0,.246,0,r-.041,.136)
 b.rod(0xb5a387,0,.319,0,r-.135,.107)
 unit(p,b,'据点地标')
 const q=group(p,0,.374,0,.21)
 if(isHome)b.at(0,0,0,0,()=>keep(b,3),.266)
 if(k==='rice'){
  b.at(-.66,0,.47,pi,()=>paddy(b,0),.131)
  b.at(.63,0,-.7,0,()=>inn(b,5.6,3.29,red),.293)
 }
 if(k==='bamboo'){
  b.at(0,0,-.42,0,()=>shed(b,7.37,4.91,3.95),.404)
  b.at(.52,0,.81,-.55,()=>freight(b),.359)
 }
 if(k==='port'){
  b.at(0,0,-.52,0,()=>storehouse(b),.378)
  for(let j=0;j<9;j++)b.box(j%2?cedar:wood,-1.21+j*.298,.119,1.25,.279,.245,.917)
  b.rod(beam,-.5,1.06,1.23,.058,2.12)
  b.box(paper,-.5,1.41,1.23,1.18,1.21,.057)
  b.crest(-.5,1.41,1.266,.437,red)
 }
 if(k==='fort')b.at(0,0,0,0,()=>gate(b),.377)
 unit(q,b,isHome?'赤松城':sites[k].name,true).userData.site=true
 if(!isHome){
  for(const s of sides)b.banner(1.52*s,1.14,0,c,.626)
  unit(q,b,'阵旗')
 }
}
