import type {Group} from 'three'
import {Carpenter,beam,cedar,ink,wood,red,blue} from '../engine/edo-scenes/joinery'
import {cart} from '../engine/edo-scenes/procession'

// The diagonal camera sees the powder wagon beside the mine entrance
// and the wooded bank below. Keep both clear of the melee lanes.
export function ironRoad(root:Group){
 const b=new Carpenter(173),slate=[0x61565a,0x7f6b5d,0x99826d,0x5c5552]
 b.box(0x847b51,0,-.23,0,64,.4,68)
 b.box(0xc4a275,0,-.134,0,12,.26,54)
 for(let i=-8;i<=10;i++){
  const z=2*i
  for(const side of [-1,1]){
   const x=side*(6+b.rnd()*.8)
   b.ball(0xba966c,x,-.14,z,1.3,.16,2.2)
   if(side<0&&z>=-10&&z<0)continue
   b.ball(b.pick(slate),side*(8.9+b.rnd()),-.56,z,2.8,1.3+b.rnd()*2.6,2.7,true)
   if(i%2===0)b.tree(side*8.2,z,.9+b.rnd()*.38,i%4===0?4:0)
   for(let j=0;j<5;j++)b.scrub(x+side*b.rnd(),z+2*b.rnd(),.65+b.rnd(),.42+b.rnd()*.56,0,0xc8bf90)
  }
 }
 for(let i=0;i<195;i++){
  const x=(i%2?1:-1)*(6.2-6*b.rnd()**2),z=b.rnd()*31-13
  b.ball(b.pick([0xb09266,0xd6b887,0x9d835f]),x,.004,z,.04+.13*b.rnd(),.022,.06+.08*b.rnd())
 }
 for(let i=-8;i<=8;i++){
  b.ball(b.pick(slate),i*2,-.41,-14+Math.sin(i),3.1,3.3+2*b.rnd(),3.29,true)
  if(i<2)b.ball(b.pick(slate),-11,-.26,2*i,3.58,3+b.rnd()*2.48,3.05,true)
 }
 b.at(-9,0,-7.8,.99,()=>{
  b.box(0x271f20,0,1.56,0,4.5,3.16,.57)
  b.box(cedar,0,3.28,.29,5.1,.35,.5)
  for(const s of [-1,1]){
   b.box(beam,s*2,1.6,.32,.38,3.2,.38)
   b.bar(wood,[s*2,2.1,.49],[s*1.12,3.24,.49],.24,true)
   b.lantern(s*1.63,2.15,.82,.31)
  }
  for(let j=0;j<6;j++)b.box(wood,0,.04,.59+j*.78,1.85,.091,.24)
  for(const s of [-1,1])b.box(ink,s*.63,.129,2.56,.081,.108,4.64)
 })
 b.fence([-5.95,0,-.4],[-5.95,0,15.7],7,1.08)
 b.fence([5.92,0,-10],[5.92,0,17],12,1.08)
 b.banner(5.95,-3.11,-.7,red,.82)
 b.banner(5.95,8.6,-.7,blue,.85)
 b.flush(root,'铁山 · 矿道')
 const wagon=cart(root,false).body
 wagon.position.set(-6.9,.03,-2.95)
 wagon.rotation.y=-.54
}
