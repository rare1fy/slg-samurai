import * as T from 'three'
import {Carpenter,blue,beam,gold,wood,ink,pi,cedar,paper,red,sides} from './joinery'
import {rng} from '../kit'
import type {Vec} from './stage'

const blocks=[0x817e78,0x918a80,0x706e6e,0xa39886,0x999185]
export function stone(b:Carpenter,w:number,d:number,y:number,layers=3,s=1){
 for(let k=0;k<layers;k++){
  const h=y+(k+.5)*.61*s,W=w-k*.29*s,D=d-k*.29*s
  b.box(0x514d4d,0,h,0,W-.14,.63*s,D-.14)
  for(let i=0;i<4;i++){
   const width=i%2?D:W,depth=i%2?W:D,n=Math.max(2,Math.round(width/(1.4*s))+(k%2))
   b.at(0,h,0,pi*i/2,()=>{
    for(let j=0;j<n;j++)b.box(b.pick(blocks),width*((j+.5)/n-.5),0,depth/2-.08,width/n-.027,.58*s,.17)
   })
  }
 }
}
export function wall(b:Carpenter,x:number,z:number,w:number,yaw=0,h=2.65){
 b.at(x,0,z,yaw,()=>{
  b.box(0x6d6664,0,h*.5,0,w,h,.46)
  b.box(paper,0,h*.62,0,w-.07,h*.7,.5)
  b.box(ink,0,h,0,w+.07,.18,.85)
  for(const j of sides)b.box(blue,0,h+.2,j*.212,w+.05,.12,.54,0,0,j*.5)
  b.box(0x617390,0,h+.34,0,w+.05,.13,.2)
  const n=Math.ceil(w/3.2)
  for(let i=0;i<=n;i++){
   const u=(i/n-.5)*w
   b.box(beam,u,h*.55,0,.176,h*.91,.56)
   if(i<n){
    b.box(0x4a3d3e,u+w/n*.5,h*.65,0,.28,.52,.512)
    b.box(cedar,u+w/n*.5,h*.55,0,.4,.08,.555)
   }
  }
 })
}
// Endpoints are wall centrelines. Runs meet inside a corner post or
// inside the solid cheek of a gate, including above its stone footing.
export function wallRun(b:Carpenter,x0:number,z0:number,x1:number,z1:number,h=2.65){
 const dx=x1-x0,dz=z1-z0
 wall(b,(x0+x1)/2,(z0+z1)/2,Math.hypot(dx,dz),Math.atan2(-dz,dx),h)
}
export const gateJoint=4.34
export function gate(b:Carpenter,tall=true,lintel=b){
 for(const j of sides){
  b.at(j*3.7,0,0,0,()=>stone(b,2.72,3.69,0,3))
  // A continuous jamb behind the red posts fills the slot between the
  // tapering stone plinth and the plaster. Leave the carriageway clear.
  b.box(beam,j*3.51,1.8,0,2.43,3.6,1.73)
  b.box(paper,j*3.57,2.66,0,2.15,2.03,2.78)
  for(const d of sides){
   b.box(red,j*2.28,2,d*1.276,.45,4,.45)
   b.box(ink,j*2.28,.3,d*1.276,.5,.6,.5)
   b.box(wood,j*4.46,2.67,d*1.35,.24,2.02,.24)
   b.box(beam,j*3.69,2.8,d*1.44,.68,.7,.12)
  }
  b.lantern(j*2.84,2.69,1.97,.349)
 }
 gateRoof(lintel,tall)
}
// A separate batch lets a following camera pass through the crossbeam
// without hiding the gateposts, stonework or lanterns.
function gateRoof(b:Carpenter,tall:boolean){
 b.box(beam,0,3.62,0,10.1,.52,3.31)
 b.box(red,0,3.81,0,10.64,.25,3.51)
 b.roof(11.64,4.57,4.2,1.47,0,true)
 b.box(gold,0,3.53,1.87,1.92,.95,.17)
 b.box(ink,0,3.53,1.97,1.8,.84,.09)
 b.crest(0,3.54,2.045,.381,gold)
 if(tall){
  b.at(0,4.68,0,0,()=>b.house(6.15,2.67,2.38,0,red,false,false))
  b.fence([-3.31,4.73,1.55],[3.31,4.73,1.55],7,.86,red)
 }
}
export function keep(b:Carpenter,levels=3,cloth=blue,trim=red){
 stone(b,17.9,14.59,0,5,1.28)
 const top=5*.61*1.28
 for(let i=0;i<15;i++)b.box(0xc1b8aa,0,(i+.5)*top/15,10.3-i*.241,6.32,top/15+.009,.34)
 for(const d of sides){
  b.bar(red,[d*3.09,.96,10.41],[d*3.09,4.86,6.61],.2,true)
  for(let j=0;j<=5;j++)b.box(red,d*3.09,.48+top*j/5,10.39-.758*j,.22,1.01,.22)
 }
 for(let k=0;k<levels;k++){
  const w=14-k*3.32,d=10.64-k*2.27,y=top+k*4.71,h=k?3.98:4.6
  b.at(0,y,0,0,()=>{
   b.box(beam,0,h*.5,0,w,h,d)
   b.box(paper,0,h*.61,0,w+.06,h*.72,d+.06)
   b.box(ink,0,.44,0,w+.24,.44,d+.24)
   for(let i=0;i<4;i++)b.at(0,0,0,i*pi/2,()=>{
    const u=(i%2?d:w)/2,v=(i%2?w:d)/2
    for(const j of sides){
     b.box(beam,u*j,h*.54,v,.34,h,.34)
     for(let p=1;p<=Math.floor(u/1.35);p++){
      const x=j*p*1.194
      if(i===0&&!k&&p<2)continue
      b.box(ink,x,h*.57,v+.081,.83,1.11,.178)
      for(let l=-1;l<=1;l++)b.box(cedar,x+l*.23,h*.57,v+.194,.054,1.09,.058)
      b.box(wood,x,h*.57-.58,v+.17,.97,.098,.24)
     }
    }
    for(let j=0;j<3;j++)b.box(j===1?red:beam,0,h-.32-j*.248,v+.118,u*2+.49,.165,.25)
    b.fence([-u,.39,v+.51],[u,.39,v+.51],Math.ceil(1.45*u),.89,red)
    b.box(beam,0,.21,v+.29,u*2+1.46,.27,.85)
   })
   b.roof(w+2.88,d+2.76,h,k===levels-1?2.87:2.53,0,true)
   if(k<levels-1)for(let i=0;i<4;i++){
    const depth=(i%2?w:d)/2+1.05,span=(i%2?d:w)*.237
    b.at(0,h+.08,0,i*pi/2,()=>{
     for(let j=0;j<14;j++){const u=j/14;b.box(paper,0,1.92*u,depth-.91,span*2*(1-u),.149,2.02)}
     for(const s of sides){
      const edge=span*s
      b.bar(beam,[edge,0,depth+.153],[0,1.96,depth+.153],.207,true)
      b.bar(paper,[edge*1.06,0,depth+.31],[0,2.056,depth+.31],.094,true)
      b.box(blue,edge*.5,1.047,depth-1,Math.hypot(1.984,span)+.34,.194,2.42,0,-s*Math.atan2(1.984,span))
     }
     b.box(ink,0,2.103,depth-.99,.291,.245,2.56)
     b.crest(0,.731,depth+.163,.45,cloth)
    })
   }
   if(!k){
    b.box(wood,0,1.75,d/2+.41,4.78,3.5,1.48)
    b.box(ink,0,1.54,d/2+1.22,3.72,3.32,.15)
    for(const s of sides){
     b.box(trim,s*2.03,1.78,d/2+1.41,.32,3.56,.34)
     b.lantern(s*2.46,2.45,d/2+1.68,.392)
     b.banner(s*5.06,d/2+1.16,0,cloth,1.29)
    }
    b.at(0,0,d/2+.64,0,()=>b.roof(6.83,3.44,3.75,1.07,1,true))
    b.crest(0,2.64,d/2+1.345,.505,gold)
   }else{
    for(const s of sides)b.box(trim,s*(w*.44),1.96,d/2+.41,.71,2.53,.081)
    b.crest(0,2.04,d/2+.23,.58,gold)
   }
   if(k===levels-1)for(const s of sides){
    const x=s*(w+2.88)*.27
    b.ball(gold,x,h+3.41,0,.37,.46,.34,true)
    b.bar(gold,[x,h+3.32,0],[x+.51*s,h+4.31,0],.193,true)
    b.box(gold,x+.56*s,h+4.23,0,.47,.32,.27,0,-s*.38)
   }
  })
 }
}
export function cross(b:Carpenter,w:number,len:number,high=1.2){
 const height=(u:number)=>.07+high*(1-u*u)
 for(let i=-16;i<=16;i++){
  const u=i/16.5
  b.box(i%3?0x86563b:0x765143,0,height(u),u*len/2,w,.183,len/33+.008,0,0,Math.atan(high*4*u/len))
 }
 for(const d of sides)for(let i=-5;i<=5;i++){
  const u=i/5,x=d*(w/2-.15),y=height(u)
  b.box(red,x,y+.59,u*len/2,.253,1.38,.253)
  b.rod(ink,x,y+1.29,u*len/2,.19,.181)
  b.ball(gold,x,y+1.46,u*len/2,.149,.18,.149,true)
  if(i<5)for(const h of [-.13,.48,1.07])b.bar(h<0?beam:red,[x,y+h,u*len/2],[x,height(u+.2)+h,(u+.2)*len/2],h<0?.36:.18,true)
 }
}
export function avenue(b:Carpenter,a:[number,number],e:[number,number],w:number,y=.023){
 const dx=e[0]-a[0],dz=e[1]-a[1],len=Math.hypot(dx,dz)
 b.at(a[0],y,a[1],Math.atan2(dx,dz),()=>{
  b.box(0x8b7762,0,-.065,len/2,w+.66,.119,len)
  b.box(0xb5a387,0,-.05,len/2,w,.106,len)
  const n=Math.ceil(len/1.8)
  for(const s of sides)for(let i=0;i<n;i++){
   b.box(b.pick([0xb59b7d,0xb6a583,0x958974]),s*(w*.5-.08),.018,(i+.5)*len/n,.31,.055,len/n-.046)
   const r=b.rnd()
   b.box(b.pick([0xaa967e,0xaf9e85,0xc1af90]),s*(.12+r*.29)*w,.012,(i+.16+r*.69)*len/n,.31+r*.86,.009,.22+r*.43,r*.3)
  }
 })
}
export function meadow(root:T.Group,x:number,z:number,w:number,d:number,seed=12){
 const step=w>300?2.48:1.6
 const g=new T.PlaneGeometry(w,d,Math.ceil(w/step),Math.ceil(d/step)),col=[],r=rng(seed)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i)
  const f=.41+.18*Math.cos(u*.18+v*.138)+.176*Math.sin(v*.27-u*.14)+.24*r()
  const c=new T.Color(0x474b38).lerp(new T.Color(0x9b9165),f)
  col.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const a=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
 a.rotation.x=-pi/2;a.position.set(x,-.014,z);a.receiveShadow=true;root.add(a)
}
export function river(b:Carpenter,w:number,d:number,bridgeHalfWidth=0){
 b.box(0x354f59,0,-.19,0,w,.22,d)
 for(const j of sides){
  b.box(0x586d6e,0,-.11,j*(d/2-.59),w,.084,1.18)
  const n=Math.ceil(w/2.3)
  for(let i=0;i<n;i++){
   const u=((i+.5)/n-.5)*w
   b.box(b.pick(blocks),u,-.19,j*(d/2-.16),w/n-.027,.63,.572)
   if(b.rnd()<.4&&Math.abs(u)>=bridgeHalfWidth)b.scrub(u,j*(d/2-.26),.82,.45+.45*b.rnd(),.092,0xc6d8b3)
  }
 }
 for(let i=0;i<w*d*.26;i++)b.box(b.pick([0x748f95,0x98b2ac,0x43606b,0x536d78]),(b.rnd()-.5)*w,-.072+b.rnd()*.014,(b.rnd()-.5)*(d-.65),.34+2*b.rnd(),.013,.039+.081*b.rnd())
}
export function horizon(b:Carpenter,x:number,z:number,r:number){
 for(let i=0;i<110;i++){
  const a=i*2*pi/110,d=r*(1+b.rnd()*.56),h=r*(.15+b.rnd()*.24)
  if(r>190&&Math.sin(a)-Math.cos(a)>.42)continue
  const u=x+d*Math.cos(a),v=z+d*Math.sin(a)
  b.ball(b.pick([0x346666,0x33735f,0x416e69,0x4a866d]),u,-3,v,r*.22,h,r*.22,true)
  if(i%3===0)b.ball(0x77a05a,u,h*.68,v,r*.113,h*.2,r*.123,true)
 }
}
export function interpolate(a:Vec,b:Vec,p:number):Vec{return [a[0]+p*(b[0]-a[0]),a[1]+p*(b[1]-a[1]),a[2]+p*(b[2]-a[2])]}
// Three broken lines. The first rank is low and light, the furthest is mostly
// cryptomeria, so the skyline never reads as a continuous hedge.
export function forestEdge(root:T.Group,x:number,z:number,span:number,turn:number,seed:number,breakAt?:number){
 const b=new Carpenter(seed)
 for(let row=0;row<3;row++){
  const stride=[2.85,3.53,4.19][row]
  let i=0
  for(let u=1.05+b.rnd();u<span;u+=stride*(.81+b.rnd()*.45)){
   if(breakAt!=null&&Math.abs(u-breakAt)<4.8+row*.51||b.rnd()<.09)continue
   const v=-row*4.57-b.rnd()*3.94-1.12*Math.sin(.34*u)
   const px=x+u*Math.cos(turn)+v*Math.sin(turn),pz=z+v*Math.cos(turn)-u*Math.sin(turn)
   const scale=1.19+row*.46+b.rnd()*.64
   b.tree(px,pz,scale,b.pick(row?[4,4,0,0,4,3,4,0,2]:[0,4,0,3,4,0,2,0]))
   if(!row)for(let j=0;j<3;j++)b.scrub(px-1.7+b.rnd()*3.4,pz-1.7+b.rnd()*3.4,.77+1.1*b.rnd(),.62+.69*b.rnd(),0,0xd1cab4)
   if(++i%12===0)b.flush(root,'杉林 · '+row)
  }
  b.flush(root,'林缘 · '+row)
 }
}
