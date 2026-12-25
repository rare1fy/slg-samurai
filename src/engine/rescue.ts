import * as T from 'three'
import {BrushFX} from './brush-fx'
import {bake,box,cyl,group,puff,shade,torus,pi,cream,ink,rust,cedar,oak,dark,gold} from './kit'
import {Person} from './people'
import type {Point} from '../design'

export const rescueAt:Point=[-19,35.5]
function phase(t:number,a:number,b:number){
 const k=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return k*k*(3-2*k)
}

// The cart runs parallel to the south fence. Its near side opens towards the
// player. Reconstruct both halves from the event clock, including the wheels.
export function rescue(root:T.Group){
 const scene=group(root,rescueAt[0],.106,rescueAt[1])
 scene.visible=false
 scene.scale.setScalar(.695)
 const team=group(scene),cart=group(team,-1.21,0,0),cage=group(cart)
 shade(cart,0,0,5.55,3.41,.018,.55)
 for(let i=-3;i<=3;i++)box(cage,oak,i*.433,.829,0,.417,.239,1.91)
 for(const side of [-1,1]){
  box(cage,cedar,side*1.384,1.943,0,.192,.189,1.96)
  box(cage,dark,0,2.942,side*.885,3.16,.235,.238)
  box(cage,rust,0,.931,side*.885,3.16,.145,.181)
  for(let i=-2;i<=2;i++){
   box(cage,cedar,side*1.376,1.94,i*.394,.166,2.048,.144)
  }
  box(cage,oak,2.547,.963,side*.604,3.271,.135,.123)
 }
 for(let j=-3;j<=3;j++)box(cage,dark,j*.432,1.926,-.862,.133,2.133,.142)
 for(const s of [-1,1])box(cage,dark,1.327*s,1.927,.861,.174,2.08,.181)
 box(cage,ink,0,3.117,0,3.479,.204,2.221)
 box(cage,0x655779,0,3.265,0,3.218,.12,2.034)
 for(const s of [-1,1])box(cage,gold,s*1.344,2.856,.914,.304,.271,.253)
 bake(cage)
 const door=group(cart,1.304,.989,.905)
 for(let j=0;j<6;j++)box(door,dark,-.225-.426*j,.93,0,.109,1.861,.116)
 for(const y of [.23,1.65])box(door,cedar,-1.301,y,0,2.591,.146,.155)
 bake(door)
 const lock=group(cart,-1.244,1.882,1.045)
 torus(lock,gold,0,.107,0,.179,.052)
 box(lock,gold,0,-.072,0,.493,.347,.189)
 box(lock,dark,0,-.056,.107,.084,.154,.032)
 bake(lock)
 const wheels=[-1,1].map(side=>{
  const g=group(cart,-.48,.721,side*1.143)
  torus(g,ink,0,0,0,.658,.081)
  torus(g,oak,0,0,0,.553,.076)
  for(let j=0;j<5;j++)box(g,cedar,0,0,0,.077,1.131,.124).rotation.z=j*pi/5
  cyl(g,gold,0,0,0,.175,.339).rotation.x=pi/2
  bake(g);return g
 })
 const horse=group(team,2.157,0,0)
 shade(horse,0,0,4.84,2.27,.014,.49)
 const chest=group(horse,0,1.16,0)
 box(chest,0x87422a,0,0,0,2.086,.886,1.045,.242)
 box(chest,dark,-.52,.121,0,.168,.928,1.102)
 box(chest,0xa95231,.821,.468,0,.771,1.343,.686,.169).rotation.z=-.353
 box(chest,ink,.603,.779,0,.355,1.082,.429,.124).rotation.z=-.42
 box(chest,0xa95231,1.267,1.115,0,1.055,.71,.746,.166).rotation.z=-.329
 box(chest,0xf4c38f,1.669,.94,0,.531,.509,.788,.094)
 box(chest,rust,1.437,1.066,0,.173,.668,.811).rotation.z=-.334
 for(const s of [-1,1]){
  box(chest,dark,1.138,1.149,s*.374,.104,.154,.045)
  box(chest,cedar,.969,1.533,s*.249,.15,.364,.166).rotation.x=s*.36
  box(chest,ink,.437,.432,s*.478,2.109,.048,.053).rotation.z=.377
 }
 box(chest,ink,-1.27,-.143,0,1.021,.268,.302,.098).rotation.z=.47
 bake(chest)
 const legs=Array.from({length:4},(_,j)=>{
  const leg=group(horse,j<2?.616:-.616,1.062,j%2?.332:-.332)
  box(leg,cedar,0,-.498,0,.256,.997,.214)
  box(leg,cream,0,-.831,0,.269,.176,.238)
  box(leg,ink,.048,-.988,0,.329,.156,.249)
  bake(leg);return leg
 })
 // The engineer is freed before the party sets off for the dam.
 const prisoner=new Person(cart,'151',.801)
 const helper=new Person(scene,'guard',.841)
 const fx=new BrushFX(scene)
 const shaft=helper.spear!,point=new T.Vector3()
 const up=new T.Vector3(0,1,0)
 return (time:number,helped:boolean)=>{
  scene.visible=time>=0
  if(!scene.visible)return
  const t=helped?1.5:time,h=helped?time:0
  const run=Math.min(1,t/1.152),speed=1-phase(t,.843,1.152)
  const skid=Math.sin(pi*phase(t,1,1.49))
  const stride=Math.sin(t*16)*speed,rear=Math.sin(pi*phase(t,.858,1.491))
  const travel=-10.43*(1-run)*(1-.33*run)
  team.position.x=travel
  cart.rotation.z=-.123*skid
  cart.position.z=.224*skid
  chest.position.y=1.16+.112*Math.abs(stride)+rear*.38+.044*Math.sin((t+h)*4)
  chest.rotation.z=.43*rear
  legs.forEach((leg,j)=>{
   leg.rotation.z=(j===0||j===3?1:-1)*stride*.719+(j<2?.892*rear:0)
   leg.position.y=1.062+(j<2?.603*rear:0)
  })
  wheels.forEach(w=>w.rotation.z=-travel/.721)
  fx.begin()
  if(!helped)for(let j=0;j<9;j++){
   const age=(t*.96+.618*j)%1,r=(.19+.48*age)*(1-phase(t,1.13,1.5))
   const trail=Math.max(0,1-(t-age*.29)/1.152)
   fx.wash((j%3?1.74:-1.69)-10.43*trail*(.67+.33*trail),.091+r*.47,
     (j%2?1:-1)*(.75+.64*age),1.42*r,.86*r,j%2?0xe6b781:0xffdaa8,.73*(1-age),j+t)
  }
  const strike=.246,unlock=phase(h,strike,.64),open=phase(h,.274,.58)
  lock.visible=h<.713
  lock.position.set(-1.244-.52*unlock,1.882-1.746*unlock*unlock,1.045+.422*unlock)
  lock.rotation.z=unlock*4.1
  door.rotation.y=1.833*open
  const line=phase(h,.25,.55),exit=phase(h,.56,1.13),leave=phase(h,1.517,2)
  helper.root.visible=helped
  const rush=phase(h,0,.188),jab=phase(h,.121,strike)-phase(h,.279,.61)
  helper.pose(-3.35-1.02*(1-rush)-1.87*leave,2.29,2.54-4.13*leave,h,+(rush<1||leave>0),0,.041)
  if(helped&&leave===0){
   helper.plant(.212,-.173,.731-.095*jab,.061*jab,.045)
   helper.nodes.Torso.rotation.set(.079+.12*jab,-.29*jab,0)
   helper.reach('L',point.set(.098,.222,.174+.341*jab))
   // The spear tip points into the hasp, then sweeps aside to clear the door.
   const aim=shaft.parent!.worldToLocal(scene.localToWorld(point.set(-2.454-.75*unlock,1.882+.6*unlock,1.045)))
   shaft.quaternion.setFromUnitVectors(up,aim.normalize())
   helper.reach('R',point.set(0,-.346,0),shaft)
  }
  const struggle=helped?0:Math.sin(time*9)*.115
  // The axle sits behind the left half of the opening. Step to its right
  // while the panel swings, then jump down only after clearing the sill.
  const drop=phase(h,.873,1.13)
  prisoner.pose(struggle+.625*line-3.52*leave,.241+1.993*exit,.07-1.37*exit-.273*leave,
   time,+(line>0&&exit<1||leave>0),0,.971-.934*drop+.162*Math.sin(pi*exit))
  if(!helped||h<.55){
   prisoner.bound();prisoner.rig.rotation.z=struggle
   prisoner.mouth.visible=true
  }else{
   const land=Math.sin(pi*phase(h,1.064,1.511))
   if(drop===1&&!leave)prisoner.plant(.178,-.085,.74-.221*land,.091*land,.079)
   prisoner.bow(.829*land)
   prisoner.nodes.Arm_L.rotation.z+=.79*Math.sin(pi*exit)
   prisoner.nodes.Arm_R.rotation.z-=.78*Math.sin(pi*exit)
  }
  const age=h-strike
  if(age>=0&&age<.53)for(let j=0;j<15;j++){
   const u=phase(age,0,.24+j*.02)
   const k=1-(1-u)**3,dx=Math.cos(j*2.4),dy=Math.sin(j*2.4),d=k*(.536+.193*(j%4))
   fx.stroke(-2.455+d*dx,1.877+d*dy-.88*u*u,1.078+.26*k,.34*dx,.32*dy-.14*u,.16,
    .057*(1-u),0xfffcd1,j%2?0xed8f2e:0xffb740,1-u*u)
  }
  fx.dust(-.61,.067,2.1,h-1.106,.89)
  fx.end()
 }
}
