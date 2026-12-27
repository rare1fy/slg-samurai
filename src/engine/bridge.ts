import * as T from 'three'
import {group,box,cyl,bake,rng} from './kit'
import {Carpenter,pi,wood as oak,beam as dark,red as rust,gold,ink,cedar,blue} from './edo-scenes/joinery'
import {river as channel,wall,wallRun,avenue} from './edo-scenes/landscape'
import {inn,storehouse,ruin,market} from './edo-scenes/street'
import {Person} from './people'
import {BrushFX} from './brush-fx'

const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const ramp=(t:number,start:number,end:number)=>Math.max(0,Math.min(1,(t-start)/(end-start)))
function ease(t:number,start:number,end:number){
 const u=ramp(t,start,end)
 return u*u*(3-2*u)
}
const height=(z:number)=>.088+.824*Math.max(0,1-z*z/56.25)

// The final reverse angle looks downstream, past the last riverside inn.
// Close the far bank behind the towpath without changing the near trees' seed.
function easternBank(root:T.Group){
 const b=new Carpenter(4826)
 wallRun(b,18.69,-11.86,31.4,-11.86,2.45)
 wallRun(b,31.4,-11.86,31.4,-19.8,2.45)
 for(let i=0;i<10;i++){
  b.tree(23.1+i*1.52,-14.4-b.rnd()*4.2,1.12+b.rnd()*.76,i%3?4:0)
  b.scrub(19.7+i*1.63,-9.4-b.rnd()*1.2,1.3,.72,.025,0xb5c3a5)
 }
 for(let i=0;i<7;i++)b.tree(27.4+i*1.71,-8.6-b.rnd()*1.1,.81+b.rnd()*.57,i===2?1:0)
 const bank=b.flush(root,'朱桥 · 下游杉林')
 bank.children.forEach(mesh=>mesh.castShadow=false)
 // Atmospheric perspective over the eastern pass. Separate distances
 // keep the ridges in parallax through the camera's last turn.
 const haze=new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})
 function band(radius:number,top:number,crest:number,base:number,relief:number){
  const ridge=new T.CylinderGeometry(radius,radius,1,112,1,true,.48,pi)
  const pos=ridge.attributes.position,colors=[]
  for(let i=0;i<pos.count;i++){
   const a=Math.atan2(pos.getZ(i),pos.getX(i))
   const high=pos.getY(i)>0
   const slope=Math.cos(a*12+radius)+.62*Math.sin(a*27)+.48*(b.rnd()-.5)
   pos.setY(i,high?top+slope*relief:-2)
   const tint=new T.Color(high?crest:base)
   colors.push(tint.r,tint.g,tint.b)
  }
  ridge.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  root.add(new T.Mesh(ridge,haze))
 }
 band(116,28,0x8ab4c7,0xffe8c8,0)
 band(91,14.6,0x9cadb1,0xe1dbc5,1.44)
 band(68,9.57,0x7c9699,0xcbd0bf,1.34)
 band(49,5.7,0x597272,0x95a4a0,.89)
}

function riverside(root:T.Group){
 const g=group(root),rand=rng(4825)
 const b=new Carpenter(4825)
 b.at(0,-.584,0,0,()=>channel(b,78,14.77))
 for(const s of [-1,1]){
  b.box(0xa18b71,0,-.612,23.55*s,78,1.261,32.48)
  for(let i=-17;i<=17;i++){
   b.box(i%2?0x867d72:0x776f68,i*1.42,-.34,s*7.364,1.401,1.055,.492)
   if(Math.abs(i)>2&&i%4!==3){
    const x=i*1.38+.24*Math.sin(i*2.41)
    b.scrub(x,s*(7.409+.16*Math.sin(i*1.68)),.75+.51*Math.cos(i*5.13),.56+.31*Math.sin(i*4.11),.17,0xc8ba9b)
    for(let j=0;j<5;j++){
     const u=x+Math.sin(j+i)*.41,z=s*(7.31+.14*Math.cos(j)),h=.48+.18*Math.sin(j*2.64+i)
     b.bar(0x837658,[u,.15,z],[u+.22,h,z+s*.14],.016,true)
     b.bar(0xb7a879,[u+.22,h,z+s*.14],[u+.38,h+.11,z+s*.16],.033,true)
    }
   }
  }
  for(let j=0;j<5;j++)for(let i=-1;i<=1;i++)
   b.box((i+j)%3?0xb5a387:0x958974,1.738*i,.035,s*(8.071+j*1.381),1.721,.071,1.367)
  for(let i=-2;i<=2;i++){
   // The first shot looks back through the centre of the southern street.
   if(!i&&s>0)continue
   b.at(i*5.95,.035,s*16.6,s>0?pi:0,()=>{
    const k=i*s
    if(k===2)ruin(b,6.71)
    else if(k===1)storehouse(b)
    else if(k===0)inn(b,6.31,5.74,blue)
    else if(k===-1){
     market(b,0x675947,true)
     b.banner(3.42,2.94,.16,blue)
    }else inn(b,6.37,4.37,0x763f33)
   },.7)
  }
  // Keep the courier's exit clear on the near bank.
  for(const x of (s>0?[-10.6,-7.3,8.18,11.42]:[-10.2,-5.3,5.3,10.2]))
   b.tree(x,s*(8.86+rand()*1.56),s>0?.76:1.01,Math.abs(x)<10?1:0)
  for(const x of [-2.664,2.664]){
   b.box(dark,x,1.344,7.62*s,.282,2.78,.288)
   b.box(ink,x,2.705,7.62*s,.449,.237,.436)
   b.lantern(x*.828,2.177,7.62*s,.271)
   b.box(oak,x*.918,2.589,7.62*s,.842,.133,.168)
  }
 }
 // End the distant sightline in a row of cedars. The open space between
 // the paving and the parapet belongs to the patrol.
 avenue(b,[-23,-11.53],[29,-11.53],2.16,.064)
 wall(b,0,-20.72,52,0,3.24)
 wall(b,18.69,-16.29,8.86,pi/2,2.45)
 for(let i=-4;i<=6;i++){
  b.tree(i*3.86,-22.71-b.rnd()*1.29,1.12+b.rnd()*.68,i%3?4:0)
 }
 for(let i=0;i<4;i++)b.tree(19.76+i*1.82,-12.74-i*1.86,1.17+b.rnd()*.49,i?0:2)
 for(let j=0;j<11;j++)b.scrub(17.88,-12.56-j*.64,.86,.62)
 b.flush(root,'朱桥 · 柳岸与沿街町家')
 easternBank(root)
 // A shallow arched deck. Feet, arrows, chips and floor boards share its height.
 for(let i=-14;i<=14;i++){
  const z=i*.514,y=height(z)
  const slope=Math.atan(.0293*z)
  box(g,i%2?0x86563b:0x765143,0,y-.13,z,5.275,.261,.497,.023).rotation.x=slope
  for(const s of [-1,1]){
   box(g,dark,s*2.252,y-.418,z,.489,.418,.562).rotation.x=slope
   for(const d of [.382,.87])
    box(g,rust,s*2.481,y+d,z,.154,.158,.574).rotation.x=slope
   if(i%2===0){
    box(g,rust,s*2.48,y+.544,z,.182,1.18,.182)
    box(g,gold,s*2.48,y+1.104,z,.226,.088,.226)
    box(g,ink,s*2.48,y+1.196,z,.249,.131,.249)
   }
   if(i%6===0)cyl(g,cedar,s*2.247,y-.997,z,.176,1.936)
  }
 }
 bake(g)
 const foam=Array.from({length:44},()=>box(root,0x95afb1,0,0,0,.45+rand()*.98,.027,.09,.013))
 const petals=Array.from({length:32},(_,j)=>box(root,j%2?0xc54c26:0xd59738,0,0,0,.158,.042,.086,.021))
 return (t:number)=>{
  foam.forEach((a,j)=>a.position.set(((t*2.57+j*7.8)%28)-14,-.615,6.51*Math.sin(j*4.41)))
  petals.forEach((a,j)=>{
   const u=(t*.19+j/32)%1
   a.position.set(Math.sin(j*2.42)*7+u*4-2,6.83-7.39*u,1.018+Math.cos(j)*9.57+Math.sin(u*9))
   a.rotation.set(u*11.26,u*6.83,u*14.7)
  })
 }
}

// A courier reaches the magistrate on the near bank. While he approaches,
// the patrol bars a returning soldier's way. The caller waits at t=5 until
// the player orders the intervention. Every pose is sampled by scene time.
export function bridge(root:T.Group){
 const river=riverside(root)
 const lord=new Person(root,'lord',1.05),courier=new Person(root,'124',.9)
 const soji=new Person(root,'147',.94),chiyo=new Person(root,'guard',.93)
 const veteran=new Person(root,'138',1.05)
 const scuff=new BrushFX(root,384)
 const left=new T.Vector3(),right=new T.Vector3()
 return (t:number,camera:T.PerspectiveCamera)=>{
  river(t)
  const arrived=ease(t,8.39,9.16)
  const stop=ease(t,8.77,9.22)-ease(t,9.97,10.77)
  const run=ramp(t,5.1,8.67)
  const rush=ramp(t,0,1),clear=ramp(t,1.72,3)
  const z=mix(9.84,2.24,run)
  lord.pose(-.52+.44*run,z,pi-.83*(1-ease(t,1.3,1.73)),t,+(run>0&&run<1),0,height(z))
  if(t>=9)lord.reply(t-9)
  lord.nodes.Arm_L.rotation.x-=1.63*stop
  lord.nodes.Arm_L.rotation.z+=.58*stop
  const cz=mix(5.6,8.94,rush)
  courier.pose(.83+4.4*clear,cz,-.96*ease(t,.8,1.1)+2.5*ease(t,1.55,1.9),t,+(rush<1||clear>0&&clear<1),0,height(cz))
  if(t>=1&&t<1.72){
   courier.reply(t-1)
   courier.bow(.75*Math.sin(pi*ramp(t,1,1.72)))
  }
  // Raise the shafts across the road. The soldier checks the weapons with
  // open hands. Nobody draws a blade and both patrolmen step clear on cue.
  const step=ease(t,2.15,3.15)
  const thrust=ease(t,5.55,6.29)-ease(t,6.4,6.93)
  const parry=ease(t,6.15,6.39)-ease(t,6.7,7.39)
  const recoil=Math.sin(pi*ramp(t,6.32,6.97))
  const blocked=ease(t,2.06,2.78)-ease(t,8.97,9.57)
  const vz=-4.19+3.29*step+.27*thrust+.32*parry+.55*arrived
  veteran.pose(0,vz,-.47+.78*ease(t,4.74,5.56)-.32*arrived,t,+(step>0&&step<1),0,height(vz),parry?'battle':'idle')
  if(t>=3.38&&t<5)veteran.reply(t-3.38)
  if(t>=6.96&&t<8.84)veteran.reply(t-6.96)
  if(parry>0){
   veteran.plant(.24,-.18,.72-.13*parry,.038,.06)
   veteran.nodes.Torso.rotation.y-=.36*parry
   veteran.reach('R',right.set(-.345-.22*parry,.02+.21*parry,.22+.41*parry))
   veteran.reach('L',left.set(.345+.27*parry,.02+.15*parry,.2+.32*parry))
  }
  veteran.bow(.43*(ease(t,9.58,10.02)-ease(t,10.21,10.81)))
  for(const [actor,side] of [[soji,-1],[chiyo,1]] as const){
   const x=side*(1.21-.46*step+.25*recoil+.66*arrived)
   const z=.99-.34*step-.36*thrust+.43*recoil+.34*arrived
   actor.pose(x,z,pi+side*(.58-.46*arrived)+side*2.27*arrived,t,
     step>0&&step<1||arrived>0&&arrived<1?.63:0,0,height(z))
   if(t>=1.68&&t<3.31&&side<0)actor.reply(t-1.68)
   if(t>5&&t<6.64&&side>0)actor.reply(t-5)
   if(blocked>0&&actor.spear){
    actor.plant(.19,-.12,.73-.11*thrust,.068*thrust,.071)
    actor.nodes.Torso.rotation.x+=.28*thrust-.34*recoil
    actor.reach('L',left.set(.33-.17*blocked,.06+.12*blocked,.16+.3*blocked))
    actor.spear.rotation.set(.11+1.19*blocked-.56*recoil,0,side*(.64*blocked-.68*parry),'ZXY')
    actor.reach('R',right.set(0,-.447,0),actor.spear)
   }
  }
  scuff.begin()
  scuff.dust(0,height(-.9),-.9,t-3.1,.52)
  scuff.dust(-.75,height(.59),.59,t-6.36,.56,3)
  scuff.dust(.75,height(.59),.59,t-6.36,.62,2)
  scuff.dust(0,height(2.24),2.24,t-8.67,.47)
  scuff.end()
  const sweep=ease(t,1.46,2.92),close=ease(t,3.06,4.65),support=ease(t,5,6.04)
  const x=-.11+.11*sweep
  const targetZ=9.28-9.28*sweep+.49*support+.57*arrived
  const y=1.18+.56*sweep+.32*arrived
  const yaw=.08-.99*sweep+.26*support-.35*arrived
  const pitch=.44+.1*sweep-.09*close-.18*arrived
  const distance=10.68-2.69*close+2.46*support-2.66*arrived
  camera.fov=47
  camera.userData.focusDistance=distance
  camera.position.set(x+distance*Math.sin(yaw)*Math.cos(pitch),y+distance*Math.sin(pitch),targetZ+distance*Math.cos(yaw)*Math.cos(pitch))
  camera.lookAt(x,y,targetZ);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
}
