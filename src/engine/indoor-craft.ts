import type {Group} from 'three'
import {bake,group} from './kit'
import {Carpenter,sides} from './edo-scenes/joinery'
import {wallRun} from './edo-scenes/landscape'
import {interiorKit as f} from './edo-scenes/interior'

// Keep the mobile game's station footprints. The timber, paper lattice,
// register, stitching, crest and lacquer colours come from the arrival set.
export function counter(root:Group,x:number,z:number,ledger=true){
 const desk=f.desk(root,x,z,2.61,1.29,f.cedar,0,1.146)
 if(ledger)f.writing(desk,2.61)
 return desk
}
export function lamp(root:Group,x:number,y:number,z:number,s=1){
 const mount=group(root,x,y,z)
 mount.scale.setScalar(s)
 f.lantern(mount,0,0,0)
}
export function banner(root:Group,x:number,y:number,z:number,dye=f.teal){
 const cloth=group(root,x,y,z)
 f.b(cloth,f.charcoal,0,0,0,1.56,.067,.072)
 f.b(cloth,dye,0,-.98,0,1.19,1.93,.041)
 for(const sign of [-1,1]){
  f.b(cloth,f.brass,sign*.72,0,0,.089,.114,.112)
  f.b(cloth,f.linen,0,-.98+sign*.79,.021,1.16,.038,.016)
  f.b(cloth,f.brass,sign*.51,-.98,.021,.027,1.76,.014)
 }
 f.crest(cloth,0,-.861,.036,.34,f.ivory,dye)
}

// Use this only on separately baked walls, lintels and sliding gates. Never
// tag a whole room, its floor, inventory, or a guest standing in that room.
export function partition(root:Group,name:string,draw:(g:Group)=>void,x=0,z=0,yaw=0){
 const g=group(root,x,0,z,yaw)
 g.name=name
 draw(g)
 bake(g)
 g.userData.foreground=true
 return g
}

// A continuous garden behind and beside the playable board. Origins, columns,
// courtyards and shutters all stay outside the service lanes. The southern
// trees are set back far enough that their crowns never pass over a guest.
export function garden(root:Group,annex:boolean){
 const c=new Carpenter(annex?611:324),base=-.246
 c.box(0x625f49,0,base-.153,0,80,.3,90)
 const moss=[0x596140,0x646849,0x55573f,0x787357]
 const stones=[0x766e64,0x807567,0x736f65,0x656258]
 function bed(x:number,z:number,w:number,d:number){
  c.box(0x4d513e,x,base+.001,z,w,.03,d)
  for(let i=0;i<w*d*.27;i++){
   const X=x+w*(c.rnd()-.5),Z=z+d*(c.rnd()-.5)
   c.box(c.pick(moss),X,base+.021+c.rnd()*.009,Z,.4+c.rnd()*1.39,.024,.41+c.rnd()*.62,c.rnd()*.7)
   if(i%4===0)f.sedge(c,X,base+.05,Z,.73+.68*c.rnd(),i%8===0)
   if(i%7===0)c.ball(c.pick(stones),X,base+.093,Z,.32,.224,.413)
   if(i%8===0)f.drift(c,X,base+.069,Z)
  }
 }
 // Northern runoff channel. Break up the two masonry banks with sedges.
 c.box(0x324846,0,base+.024,-11.7,54,.11,3.19)
 for(let i=0;i<111;i++){
  const x=c.rnd()*38-19
  c.box(c.pick([0x506864,0x506460,0x69766e]),x,base+.084+c.rnd()*.005,-12.88+c.rnd()*2.39,.23+c.rnd()*1.319,.018,.034+c.rnd()*.047)
 }
 for(const d of sides){
  for(let j=-20;j<=20;j++){
   const x=j*.932,z=-11.7+d*1.61
   c.box(c.pick(stones),x,base+.157,z,.929,.38+c.rnd()*.066,.478,c.rnd()*.112)
   if((j+d)%3===0)f.sedge(c,x,base+.047,z+d*.344,.913,j%2===0)
  }
 }
 bed(0,-8.848,38,1.635)
 bed(0,-14.854,38,2.018)
 // Set the plaster on the garden grade. Both returns share the north
 // wall's endpoints and ridge height, with square caps over the tile joins.
 const edge=17.721,north=-16.35,south=17.85,height=1.739-base
 c.at(0,base,0,0,()=>{
  wallRun(c,-edge,north,edge,north,height)
  for(const d of sides){
   const x=d*edge
   wallRun(c,x,north,x,south,height)
   c.box(f.cedar,x,height/2,north,.598,height,.598)
   c.box(f.ink,x,height+.038,north,1.004,.196,1.004)
   c.box(0x526075,x,height+.344,north,.58,.171,.58)
  }
 })
 c.flush(root,'北庭 · 石渠')
 for(const d of sides){
  c.tree(3.55*d,-9.094,.739,d<0?0:2,base)
  c.tree(11.78*d,-8.594,.972,4,base)
  for(let j=0;j<6;j++){
   const x=(1.278+j*3.056+c.rnd())*d
   c.tree(x,-14.628-c.rnd(),.825+c.rnd()*.352,[0,4,3,4,2,0][j],base)
   f.brush(c,x-1.024,base+.04,-14.083,1.027)
  }
 }
 c.flush(root,'北庭 · 溪松')
 for(const d of sides){
  bed(14.603*d,.796,8.123,14.193)
  bed(10.736*d,21.094,16.882,25.717)
  for(let j=0;j<8;j++){
   const x=(12.385+c.rnd()*2.754)*d,z=-6.309+j*2.097
   if(j%2===0)c.tree(x,z,.831+c.rnd()*.133,j?0:4,base)
   f.brush(c,10.844*d,base+.023,z,.784+c.rnd()*.438)
  }
  for(let j=0;j<24;j++){
   const z=8.483+j*1.014
   c.box(c.pick(stones),d*1.964,base+.117,z,.417,.202,1.004,c.rnd()*.06)
   if(j%3===0)f.brush(c,(2.842+c.rnd()*.46)*d,base+.054,z,.851+c.rnd()*.451)
   else f.sedge(c,(2.39+c.rnd()*.49)*d,base+.052,z,.95,j%5===0)
   if(j%2===0)f.drift(c,(1.543+c.rnd()*.15)*d,base+.112,z)
  }
  for(let j=0;j<6;j++){
   const z=11.797+j*3.237+c.rnd()*.611
   c.tree((4.818+c.rnd()*1.549)*d,z,.752+c.rnd()*.253,j%3===1?4:0,base)
   c.tree((10.114+c.rnd()*3.038)*d,z-.851,.816+c.rnd()*.266,j%3===2?0:4,base)
  }
  c.flush(root,d<0?'西庭 · 松径':'东庭 · 松径')
 }
 const from=annex?7.03:9.466
 for(let j=0;j<35;j++)for(let k=-1;k<=1;k++){
  c.box(c.pick([0x8b9298,0xa5a3a1,0x9f9d99,0x93989c,0x9a9fa0]),k*1.127,-.206,from+.414+j*.828,1.112,.076,.811)
 }
 c.flush(root,'南庭 · 甬道')
}
