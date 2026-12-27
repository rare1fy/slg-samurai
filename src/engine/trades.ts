import * as T from 'three'
import {bake,box,cedar,cream,cyl,gold,group,ink,oak,pi,puff,rust,teal} from './kit'
import type {Person} from './people'
import {BrushFX} from './brush-fx'

const ease=(x:number,a:number,b:number)=>T.MathUtils.smoothstep(x,a,b)
const point=new T.Vector3()

// Work surfaces share the actor's modelling units, before shoulder and hip
// rotations. A slim apprentice and a heavy smith can use the same contact pose.
function hands(a:Person){
 const frame=a.nodes.Hips.parent!
 return (side:'L'|'R',x:number,y:number,z:number)=>a.reach(side,point.set(x,y,z),frame)
}

function hammer(a:Person,kind:string){
 const head=group(a.grip.R)
 cyl(head,cedar,0,0,.134,.037,.57,.04,8).rotation.x=pi/2
 cyl(head,gold,0,0,.262,.044,.052).rotation.x=pi/2
 if(kind==='lumber'){
  box(head,ink,0,-.023,.35,.106,.214,.165)
  box(head,0xc9dae5,0,-.148,.35,.054,.048,.206)
 }else{
  box(head,kind==='build'?oak:ink,0,-.013,.35,.191,.248,.166)
  box(head,kind==='build'?0xffc070:0xbec9dc,0,-.151,.35,.188,.042,.162)
 }
 bake(head)
 return head
}

// Split grain flies broadside and tumbles, ore sheds a short fan of grit,
// and the smith strikes a hot core with fine, rapidly cooling sparks.
function fragments(fx:BrushFX,x:number,y:number,z:number,age:number,kind:string){
 if(age<0||age>.98)return
 const hot=kind==='equip',stone=kind==='iron',smash=kind==='rail'
 const n=smash?14:hot?13:7,size=smash?2.05:1,u=age/(smash?.98:.38)
 if(u>1)return
 const flash=Math.max(0,1-u*4)
 fx.wash(x,y+.033,z,.39*size,.245*size,hot?0xff942a:stone?0xbbd0d6:0xffc779,.83*flash,3)
 if(hot)fx.wash(x,y+.066,z,.186,.173,0xfffaac,flash,2)
 for(let j=0;j<n;j++){
  const v=(u-.006*j)/(.61+.08*(j%6))
  if(v<=0||v>=1)continue
  const a=j*2.4+.65,r=size*(.5+.43*Math.cos(j*2.65))*(1-(1-v)**2)
  const dx=Math.sin(a),dz=Math.cos(a)
  const cx=x+dx*r,cy=y+size*v*(1-v)*(1.4+.29*(j%5))-(smash?y:.27)*v*v,cz=z+dz*r
  if(hot){
   fx.stroke(cx,cy,cz,-dx*.29*(1-v),.19*(v-.59),-dz*.18,.028*(1-v),0xfff7b0,0xff5c0b,1-v*v)
  }else{
   const spin=j+v*7.6,w=(stone?.089:.176)*size*(1-v*v)
   fx.stroke(cx,cy,cz,w*Math.sin(spin),w*Math.cos(spin),w*dz,.046*size*(1-v*v),
    stone?0x4c536e:0x8f4824,stone?0xacccdb:0xffce86,1-v*v*v)
  }
 }
}

// At impact the grip is .172 above and .35 behind the work. The head stays
// attached to the palm for the backswing, the stop and the smaller rebound.
function strike(a:Person,kind:string){
 const frame=a.nodes.Hips.parent!,reach=hands(a)
 const bench=group(frame),tool=hammer(a,kind)
 const forge=kind==='equip',ore=kind==='iron',build=kind==='build'
 const stock=forge||ore?0x515975:oak
 for(const s of [-1,1])box(bench,cedar,.32*s,.216,.725,.154,.432,.53)
 box(bench,stock,0,.463,.725,1.18,.153,.61)
 box(bench,forge?0xff7019:ore?0x98a7ba:0xeaa458,0,.595,.692,build?1.62:1,.11,.549)
 if(ore)for(const x of [-.4,.41])puff(bench,0x9ab8cd,x,.63,.8,.112,.085,.126)
 if(build)for(const x of [-.22,.64])cyl(bench,ink,x,.651,.87,.036,.009)
 if(!forge&&!ore){
  for(let j=0;j<4;j++){
   box(bench,j%2?0xcc8743:0xf6ba73,.082*Math.sin(j*3.8),.651,.478+j*.132,.52+.23*Math.cos(j*3.7),.004,.021,0)
  }
  if(!build)box(bench,cedar,-.22,.655,.87,.019,.01,.192,0)
 }
 bake(bench)
 const fx=new BrushFX(group(frame,-.22,.65,.87,pi/2),96)
 return (time:number,busy=true)=>{
  const t=time+a.phase,period=build?.91:forge?.84:ore?1.35:1.19,p=busy?t/period%1:0
  const lift=ease(p,.05,.43)*(1-ease(p,.49,.70))
  const hit=ease(p,.52,.7)*(1-ease(p,.75,1))
  const bounce=Math.sin(pi*ease(p,.71,.9))
  const glance=busy?0:.48*Math.sin(t*1.7)
  a.plant(.133,-.107,.696+.025*lift-.049*hit,-.012*lift+.041*hit,.064)
  a.nodes.Torso.rotation.set(.19-.134*lift+.193*hit,.145*hit-.195*lift,-.071*lift+.048*hit)
  a.head.rotation.set(.26-.156*hit-.15*Math.abs(glance),-.123+.096*lift+glance,0)
  reach('L',.23,.723,.452-.044*lift)
  reach('R',-.22-.304*lift,.822+.606*lift+.07*bounce,.52-.204*lift)
  tool.rotation.x=-(build?1.41:1.93)*lift-.205*bounce
  fx.begin()
  if(busy&&(!build||time>=.7*period))fragments(fx,0,0,0,((p+.3)%1)*period,kind)
  fx.end()
 }
}

function harvest(a:Person,feed:boolean){
 const frame=a.nodes.Hips.parent!,reach=hands(a)
 const field=group(frame),sheaf=group(frame),sickle=group(a.grip.R)
 const chaff=new BrushFX(group(frame,.136,.493,.637,pi/2),64)
 cyl(field,0xb97732,.586,.216,.29,.269,.435,.204,10)
 for(const y of [.116,.378])cyl(field,cedar,.586,y,.29,.27,.036,.27,10)
 box(field,0x88a246,.136,.031,.637,.59,.063,.335)
 for(let j=-1;j<=1;j++){
  const x=j*.084
  puff(field,gold,.586+x,.43,.29,.108,.109,.151)
  cyl(field,0x9ca73c,.136+x,.142,.637,.041,.285)
  cyl(sheaf,0xb2b242,x,-.066,0,.034,.72)
  puff(sheaf,gold,x,.263,0,.073,.173,.081)
 }
 if(!feed){
  cyl(sickle,cedar,0,0,.046,.03,.4).rotation.x=pi/2
  for(let j=0;j<5;j++){
   const beta=.32-.27*j
   box(sickle,0xdae4fc,.045+j*.088,0,.25+.02*j-.013*j*j,.115,.033,.061,.01).rotation.y=-beta
  }
  bake(sickle)
 }
 bake(field);bake(sheaf)
 return (time:number,busy=true)=>{
  const t=time+a.phase,p=busy?(t/2.54)%1:.04
  const cut=ease(p,.225,.358)*(1-ease(p,.4,.61))
  const bend=ease(p,.015,.225)*(1-ease(p,.373,.603))
  const lift=ease(p,.37,.585),drop=ease(p,.668,.8),back=ease(p,.82,.972)
  const carry=ease(p,.538,.751)
  const x=.136+.45*carry,y=.676+.418*lift-.36*drop,z=.637-.347*carry-.074*lift*(1-carry)
  a.plant(.129,-.12,.694-.139*bend-.134*drop*(1-back),.069*bend,.057)
  a.nodes.Torso.rotation.set(.133+.48*bend,.56*carry*(1-back)+.09*cut,-.071*carry*(1-back))
  a.head.rotation.set(.272-.185*bend,.135+.206*carry*(1-back)+.068*Math.sin(t*2.51),0)
  // One hand collects the stalks while the other sweeps the blade below
  // the grasp. Release the bundle in the basket before reaching back.
  const grasp=ease(p,.025,.21)*(1-back)
  reach('L',.24+(x-.24)*grasp,.904+(y-.904)*grasp+.12*Math.sin(pi*back),.417+(z-.417)*grasp)
  reach('R',-.37+.205*cut,.883-.39*bend,.374+.114*bend-.054*cut)
  sickle.rotation.y=.447-.658*cut
  sheaf.position.set(x,y,z)
  const returned=p>=.891
  const height=returned?ease(p,.891,1):1-ease(p,.798,.89)
  if(returned)sheaf.position.set(.136,.25+.426*height,.637)
  else sheaf.position.y-=.32*(1-height)
  sheaf.scale.setScalar(height)
  chaff.begin()
  const chaffAge=busy?(p-.325)/.247:0
  if(chaffAge>0&&chaffAge<1){
   for(let j=0;j<7;j++){
    const v=chaffAge*(1+.097*(j%4))
    if(v>=1)continue
    const wind=j*2.47+v*6.3
    chaff.stroke(v*Math.sin(j*2.4)*.46,v*(1-v)*1.68,.051+v*Math.cos(j)*.34,
      .108*Math.sin(wind),.093*Math.cos(wind),.025,.029*(1-v),j%2?0xc39527:0x698434,0xffeca3,1-v*v)
   }
  }
  chaff.end()
 }
}

function ledger(a:Person){
 const reach=hands(a),book=group(a.grip.L)
 box(book,teal,-.186,.021,0,.446,.062,.322)
 box(book,cream,-.189,.059,0,.417,.023,.31)
 for(let i=0;i<5;i++)box(book,i?ink:rust,-.326+i*.067,.072,0,.014,.008,.209,0)
 bake(book)
 return (time:number)=>{
  const t=time+a.phase,p=t%4,look=ease(p,2.21,2.63)*(1-ease(p,3.5,4))
  a.nodes.Torso.rotation.x+=.098-.104*look
  a.head.rotation.x=.342-.418*look+.029*Math.sin(8*t)
  a.head.rotation.y=.065*Math.sin(5*t)+.46*look*Math.sin(t*2)
  reach('L',.21,.918-.066*look,.448)
  a.reach('R',point.set(-.305+.054*Math.cos(3*t),.132+.204*look,.079*Math.sin(5*t)),book)
 }
}

export function trade(actor:Person,style:string){
 if(style==='farm'||style==='ranch')return harvest(actor,style==='ranch')
 if(['iron','equip','lumber','build'].includes(style))return strike(actor,style)
 return ledger(actor)
}

// A raider runs down his lane, brakes on the front foot and breaks his
// section of the barricade. Wood fragments start at the actual blow.
export function raider(a:Person,lane:number,fx:BrushFX){
 const parent=a.root.parent!,frame=a.nodes.Hips.parent!,reach=hands(a)
 const tool=hammer(a,'iron')
 const scale=a.root.scale.x,depth=frame.scale.z*scale
 const rail=group(parent,0,0,2.13)
 box(rail,oak,0,.491,0,1.246,.193,.23)
 for(const s of [-1,1])box(rail,cedar,s*.463,.213,0,.139,.426,.147)
 bake(rail)
 return (arrival:number,t:number,farm:boolean)=>{
  const x=rail.position.x=lane*1.24+(farm?0:1.05)
  const impact=arrival-1.73
  const run=1-T.MathUtils.clamp(arrival/1.24,0,1)
  rail.visible=impact<=0
  a.root.visible=arrival>=0
  const turn=ease(impact,.22,.71),ready=ease(arrival,1.08,1.46)
  const lift=ready*(1-ease(impact,-.188,0)),hit=ease(impact,-.182,0)*(1-ease(impact,.072,.42))
  const idle=1-ready+ease(impact,.046,.46)
  const breath=turn*Math.sin(t*3.9+lane)
  // In the mill yard the three attackers file in past the gate on the
  // right. The paddy has a direct approach, ending before the warehouse.
  // Keep the same rail, hammer contact and impact clock in both scenes.
  const endX=x-.22*depth,endZ=2.13+.87*depth
  const dx=farm?0:(lane<0?1.12:lane===0?2.16:2.47)-endX
  const dz=farm?2.69:(lane<0?3.05:lane===0?3.57:4.16)-endZ
  const length=Math.hypot(dx,dz),travel=length*(1-run)
  const angle=pi+Math.atan2(dx,dz)*(1-ease(arrival,1.06,1.34))
  const face=farm?-.24*lane:-2.24
  const z=endZ+run*dz
  a.pose(endX+run*dx,z,angle+(farm?face-pi:face+pi)*turn,t,+!!run,0,0,'battle',travel)
  if(!run){
   a.plant(.193,-.125,.671-.082*hit+.053*lift+.016*breath,.068*hit,.075)
   a.nodes.Torso.rotation.set(.151-.192*lift+.382*hit,.244*hit-.34*lift+.073*breath,-.134*lift)
   a.head.rotation.x=.158-.25*hit-.23*turn
   reach('L',.35+.17*hit,.738+.139*lift,.308+.042*lift)
  }
  reach('R',-.22-.316*lift-.167*idle,.5875/(scale*frame.scale.y)+.172+.418*lift+.103*idle+.032*breath,.52-.192*lift-.145*idle)
  tool.rotation.x=-2.32*lift-1.16*idle
  fragments(fx,x,.5875,2.13,impact,'rail')
  fx.dust(x,.025,2.13,impact,.61,lane)
  if(arrival>0&&arrival<1.52){
   const step=1.01*depth,back=travel%step/length
   const age=back*1.24+Math.max(0,arrival-1.24)
   fx.dust(endX+(run+back)*dx,.03,z+back*dz,age*2.41,.32,lane+1)
  }
 }
}
