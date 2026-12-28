import * as T from 'three'
import {group,rng} from './kit'
import {BrushFX} from './brush-fx'
import {Person} from './people'
import {Carpenter,beam,wood,blue,gold,ink,red,pi,ease,clamp,sides} from './edo-scenes/joinery'
import {cross,meadow,horizon} from './edo-scenes/landscape'
import {watch} from './edo-scenes/street'

type Shot=[number,number,number,number,number,number]
const bank=1.46,bed=-.86,half=3.55
const {sin,cos,abs}=Math

function valley(root:T.Group){
 const b=new Carpenter(863)
 horizon(b,0,-14,40)
 b.box(0xa17b56,0,bed-.17,-7,8,.34,66)
 for(let i=0;i<310;i++){
  const z=-b.rnd()*35,x=b.rnd()*7-3.5
  b.box(b.pick([0xb89972,0x927556,0xc2a17c]),x,bed+.01,z,.28+b.rnd(),.028,.08+b.rnd()*.3,b.rnd()*.4)
  if(i%3===0)b.ball(0x816854,x+.06,bed,z,.14,.08,.15)
 }
 for(const s of sides){
  meadow(group(root,0,bank,0),s*(half+20),-6,40,66,118+s)
  b.box(0x6b604f,s*(half+1.49),.15,-6,3,2.45,66)
  for(let j=-26;j<16;j++){
   const z=j*1.46
   for(let k=0;k<3;k++){
    const h=k*.74-.39
    b.ball(b.pick([0x665e51,0x847564,0x918576,0x786750]),s*(3.54+.19*k),h,z+b.rnd()*.38,
     .51+b.rnd()*.36,.6,1.1+b.rnd()*.5,true)
   }
   b.ball(b.pick([0x778046,0x6d793e,0x9c9059]),s*3.95,1.28,z,.59,.21,1.28,true)
   if(!(s<0&&z>-1.8&&z<4)&&abs(z+16)>2.6)b.scrub(s*3.84,z,.83,.68,1.41)
   if(j%3===1||j%3===-1)b.ball(0x786d5b,s*(2.71+b.rnd()*.35),bed+.29,z,.56,.81,.97,true)
  }
  b.at(0,bank,0,0,()=>{
   for(let i=0;i<32;i++)b.tree(s*(9+b.rnd()*11),-35+45*b.rnd(),1.22+b.rnd()*1.34,b.pick([0,4,3,1]))
   for(const z of [6,-7,-32])b.tree(s*(z===6?8.74:5.16),z,1.39,z===-7?0:1)
   for(const z of [-12,-26,-31])b.at(s*7.65,0,z,-s*1.37,()=>b.house(3.66,3.49,2.33,z===-26?2:0,s<0?red:blue))
   b.fence([s*4.45,0,-7],[s*4.45,0,-14.4],6,.71)
   b.fence([s*4.45,0,-18],[s*4.45,0,-25.5],6,.71)
   b.banner(s*5.77,-2.5,-.29*s,s<0?blue:red,.86)
   b.at(s*3.78,0,0,0,()=>{
    b.box(0x6c6158,0,.13,0,1.19,.28,1.87)
    b.box(beam,0,.91,0,.59,1.48,.67)
    for(const h of [.51,1.44])b.box(gold,0,h,0,.62,.15,.71)
    b.roof(1.58,1.57,1.7,.64,0)
    b.lantern(0,1.04,.56,.235)
   })
  })
  for(let k=0;k<7;k++)b.box(0x7c756e,3.43*s,-.48+.44*k,0,1.1,.429,2.15)
 }
 b.at(0,bank,-16,pi/2,()=>cross(b,2.52,8.24,.8))
 b.at(4.91,bank,-21,.1,()=>watch(b),.53)
 b.at(-6.11,bank,-21,0,()=>{
  b.box(0x63553c,0,.04,0,3.26,.08,5.4)
  for(let i=-2;i<=2;i++)for(let j=-4;j<=4;j++)b.rice(i*.61,j*.58,.73,.68,.05)
 })
 b.flush(root,'银川村 · 石滩与朱桥')
}

// Keep the cap and the bindings attached to their log sections. All fragments
// move downstream, away from the signal party standing on the high bank.
function timber(root:T.Group){
 const b=new Carpenter(992)
 const logs=Array.from({length:12},(_,i)=>{
  const side=i%2?1:-1,row=i>>1
  const plank=group(root)
  b.box(row%2?wood:0x935a39,0,0,0,3.17,.54,.78)
  b.box(beam,.98*side,0,.41,.32,.56,.13)
  for(const y of [-.13,.13])b.box(gold,.98*side,y,.49,.081,.081,.047)
  b.box(ink,-1.34*side,0,.415,.071,.55,.07)
  if(row===5)b.box(beam,0,.32,0,3.23,.127,.96)
  if(row===4){
   b.box(red,-1.17*side,-.13,.48,.82,1.24,.136)
   b.box(gold,-1.27*side,-.15,.58,.14,.94,.051,0,.58*side)
  }
  b.flush(plank,'截水坝 · 木栅')
  const delay=.19+.066*(5-row)+.07*b.rnd(),speed=2.05+b.rnd()*1.3
  return (time:number)=>{
   const v=Math.max(0,time-delay),h=-.035+row*.551+v*(speed-6.4*v)
   plank.visible=h>-2
   plank.position.set(side*(1.58+Math.min(.58,v*speed*.47)),h,-v*(speed+row*.34))
   plank.rotation.set(v*3.15,v*side*speed,side*v*(.29*row-.8))
  }
 })
 return (time:number)=>logs.forEach(move=>move(time))
}

// A travelling wet front fills the riverbed. Only the upstream pool exists
// before the release. Its surface falls as the flood reaches the village.
function current(root:T.Group){
 const nx=25,nz=160
 const g=new T.PlaneGeometry(half*2,56,nx,nz).rotateX(-pi/2)
 g.translate(0,0,-10)
 const pos=g.attributes.position
 const rgb=new T.BufferAttribute(new Float32Array(pos.count*3),3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('color',rgb)
 const water=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 water.name='银川 · 活水'
 root.add(water)
 const pool=new T.Color(0x237d89),shallow=new T.Color(0x74c9b8),foam=new T.Color(0xe0fff5),c=new T.Color()
 const splashes=new BrushFX(root,2600)
 const rnd=rng(656)
 const glints=Array.from({length:145},()=>[rnd()*6.31-3.15,rnd()*46,.12+rnd()*.57])
 return (elapsed:number,t:number)=>{
  const discharge=ease(.23,.71,elapsed)
  const edge=.04-Math.max(0,elapsed-.31)*7.81
  const level=1.16-.87*ease(.52,4.4,elapsed)
  const height=(x:number,z:number)=>{
   const d=z-edge-.08*discharge*(x*x+sin(x*5))
   if(d<-.36)return bed-.24
   const wave=sin(2.33*z+1.9*t+elapsed*8+sin(x*5.4))+.64*sin(z*3.89+t*2.13+x)
   const h=.14+(level-.14)*ease(-2.7,.03,z)+.036*wave+.38*discharge*ease(2.15,0,d)
   return bed-.24+(h-bed+.24)*ease(-.36,.07,d)
  }
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=height(x,z)
   pos.setY(i,y)
   const ripples=sin(z*5.5+t*1.47+elapsed*8+sin(x*4.38))*.065+.09*sin(x*2.78+z+t)
   const white=discharge*ease(1.4,.08,z-edge)*(.85+.14*cos(x*3+t))
   c.copy(pool).lerp(shallow,clamp(.28+ripples+.5*(x/half)**4)).lerp(foam,white)
   rgb.setXYZ(i,c.r,c.g,c.b)
  }
  pos.needsUpdate=rgb.needsUpdate=true
  splashes.begin()
  for(const [x,start,len] of glints){
   const z=11-(start+t*.29+elapsed*4.5)%46
   if(z>edge+.14){
    const shine=.44+.29*sin(t*2.19+start*5)
    splashes.stroke(x,height(x,z)+.06,z,.19*cos(x+start),.015,len,.021,0xfaffde,0x8ee3e1,shine)
    if(len>.45)splashes.stroke(x+.06,height(x,z)+.065,z,.2,.013,.04,.038,0xe2fff5,0x74c9b8,shine*.92)
   }
  }
  const pulse=ease(.15,.31,elapsed)-ease(.4,1.24,elapsed)
  if(pulse>0){
   splashes.wash(0,2.26,.9,3.8,3.97,0xffbd67,pulse,1)
   splashes.wash(0,2.24,1,2.08,2.08,0xfff5ca,pulse,2)
   for(let i=-2;i<=2;i++)splashes.dust(i,1.82,.53,elapsed-.245,1.75,73+i)
  }
  if(discharge>0){
   for(let i=0;i<68;i++){
    const life=(elapsed*1.39+i*.649)%1,x=sin(i*1.715)*2.87
    const z=i%2?edge+.68+2.8*life:1.21-4.11*life
    if(z<edge)continue
    const a=i%2?1:1-ease(.85,3.42,elapsed)
    const h=height(x,z)+.13+a*(2.2+6.5*(i%9)/9)*life*(1-life)
    splashes.wash(x,h,z,.24,.23,0xf8ffff,a*discharge*(1-life),i+t,.78,.35)
    splashes.stroke(x,h,z,.07,.28*(.56-life),.12,.055,0xe5fffd,0x9cdccc,a*discharge)
   }
  }
  // The village answers from the bell platform, beyond the bridge.
  for(let i=0;i<38;i++){
   const age=i/38,born=elapsed-3.29-2.2*age
   if(born<=0)continue
   const a=(1-age)*ease(0,.3,born),w=.29+age*.59
   const x=4.64-2.94*age*age+.22*sin(11*age-2*t)
   splashes.wash(x,6.84+5.9*age,-21,w,.68*w,0x364252,.84*a,t+age,.97)
   splashes.wash(x-.27*w,6.92+5.9*age,-21,w*.62,.43*w,0xffebc9,.46*a,t+age,.97)
  }
  splashes.end()
 }
}

export function riverEnding(root:T.Group,hero:Person,focus:T.Vector3,cast?:Person[]){
 valley(root)
 const breakDam=timber(root),flow=current(root)
 const engineer=new Person(root,'151',1,.82),scout=new Person(root,'158',1,.34)
 const neighbours=[new Person(root,'111',1,.1),new Person(root,'116',1,.7)]
 cast?.push(engineer,scout,...neighbours)
 for(const p of [engineer,scout,...neighbours])p.root.traverse(node=>{if(node instanceof T.Mesh&&!node.material.transparent)node.castShadow=true})
 focus.set(0,2.09,.64)
 return (step:string,u:number,t:number):Shot=>{
  const elapsed=step==='flow'?u*6:0
  const signal=ease(.01,.25,elapsed)-ease(.61,1.35,elapsed)
  const look=ease(1.15,2.3,elapsed)
  hero.pose(-4.29,1.47,1.95+look*.68,t,0,0,bank)
  hero.nodes.Arm_R.rotation.x-=signal*1.97
  hero.nodes.Forearm_R.rotation.x-=signal*.43
  engineer.pose(-4.43,2.88,2.12+look*.49,t,0,0,bank)
  scout.pose(-5.28,-1.45,1.42+look*1.25,t,0,0,bank)
  if(step==='banks'&&u>=.08&&u<=.9)scout.reply((u-.08)*3.5)
  // Once the crest passes the high bridge the villagers run out and wave.
  neighbours.forEach((person,i)=>{
   const walk=ease(3.25+i*.13,5.09+i*.13,elapsed),wave=ease(.86,1,walk)
   const side=i?1:-1,x=side*(5.4-4.66*walk)
   person.root.visible=walk>0
   person.pose(x,-16.16,-side*pi/2*(1-wave),t,wave===1?0:1,0,bank+.16+.8*clamp(1-(x/4.12)**2),'soft',walk*4.66)
   person.nodes.Arm_R.rotation.x-=wave*2.5
   person.ground(t)
   person.nodes.Arm_R.rotation.z+=wave*(.77+.48*sin(t*8+i))
  })
  breakDam(elapsed);flow(elapsed,t)
  if(step==='banks'){
   const pan=ease(0,1,u)
   return [-1.42,1.31,-3.5+pan*3.22,32.6-6.39*pan,53-19*pan,-15+11*pan]
  }
  const follow=ease(.78,5.78,elapsed)
  const jolt=(ease(.21,.31,elapsed)-ease(.31,.89,elapsed))*.25
  return [-1.42+2.73*follow+jolt*sin(45*elapsed),1.31+4.05*follow+jolt*cos(53*elapsed),
   -.28-16.26*follow,26.21-5.34*follow,34+6*ease(.45,1.51,elapsed)-25*follow,-4-5*follow]
 }
}
