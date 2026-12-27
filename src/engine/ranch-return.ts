import * as T from 'three'
import {group} from './kit'
import {Person,type Role} from './people'
import {galleryResidents} from './prison-idle'
import {GroundedStride} from './grounded-stride'
import {BrushFX} from './brush-fx'
import {mount} from './edo-scenes/procession'
import {Carpenter,wood,beam,ink,paper,gold,red,sides,clamp,pi,ease} from './edo-scenes/joinery'
import {avenue,meadow,wallRun} from './edo-scenes/landscape'
import {homeRide,remount,lobbyWarning,breakOut,breakAt,order,blows} from '../ranch-timing.ts'
import {streetCues} from '../street-cues'

type Shot=[number,number,number,number,number,number]
type Pony=ReturnType<typeof mount>
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const pulse=(a:number,b:number,c:number,t:number)=>ease(a,b,t)-ease(b,c,t)
// Distance with a linear velocity ramp, then a steady run.
function runTime(t:number,ramp:number){
 return t<=0?0:t<ramp?.5*t*t/ramp:t-.5*ramp
}
const escapeSpeed=3.66
const departures=Array.from({length:12},(_,i)=>{
 const row=Math.floor(i/3),press=row===0?2.74:2.34
 const delay=row*.127+[.086,0,.158,.112,.038,.233][i%6]
 const start=-13.44-1.06*row
 return {i,delay,start,press,gate:delay+.325-(start+press)/escapeSpeed}
})
const targets=[0,2,3,5],posts=[-9.85,-11.29,-8.36,-5.54]
const doorX=-1.43,doorZ=2.78
// All three views use the same floor. Looking into the house hides the lintel
// first, so it never cuts across the rider's head on the way through the gate.
function station(root:T.Group){
 const b=new Carpenter(112)
 meadow(root,0,0,60,64,114)
 avenue(b,[0,26],[0,-1.1],7.4,.019)
 b.box(0x50413a,0,-.051,-9.27,17.4,.14,19)
 for(let i=0;i<53;i++)b.box([0x94674e,0x976850,0x96674e][i%3],0,.032,-.15-i*.35,17.27,.048,.343)
 for(let i=0;i<4;i++)for(let j=-2;j<3;j++)b.box((i+j)%2?0xb1a28c:0xc5b398,j*.715,.035,.18+.36*i,.701,.053,.343)
 wallRun(b,-9,-18.7,9,-18.7)
 b.at(0,0,-21,0,()=>b.house(13,4.1,2.98,0,red,false,false))
 for(const d of sides){
  wallRun(b,d*8.4,0,d*8.4,-18.7)
  b.box(0xe1c79d,d*5.19,1.15,-.05,6.54,2.32,.25)
  b.box(beam,d*5.2,.34,.087,6.56,.68,.08)
  b.box(beam,d*5.2,2.34,0,6.56,.14,.58)
  for(let i=0;i<4;i++)b.box(beam,d*(1.88+i*2.16),1.27,0,.23,2.54,.36)
  b.lantern(d*2.19,1.88,.47,.325)
  b.banner(d*3.81,1.25,-.18*d,red,1.04)
  b.tub(d*3.12,.06,.62,.37)
  b.box(wood,d*3.32,.58,-2.41,2.16,.15,1.1)
  for(const s of sides)b.box(beam,d*3.32+s*.81,.29,-2.41,.18,.58,.76)
  b.box(paper,d*3.24,.665,-2.31,.69,.045,.53,.2)
  b.box(ink,d*3.85,.68,-2.54,.23,.082,.31)
  b.rod(red,d*3.8,.81,-2.54,.075,.19)
  for(let i=0;i<3;i++)b.tub(d*(6.07+(i%2)*.84),.065,-1.3-i*.59,.41)
  // Cells have their own occupants. The escapees come down the aisle,
  // never out of the occupied rooms or through the bars.
  for(let i=0;i<4;i++){
   const z=-6.17-i*3.06
   b.box(beam,d*5.37,1.04,z,5.61,2.08,.14)
   for(let j=0;j<9;j++)b.box(0x412e28,d*2.62,1.08,z-.17-.34*j,.079,2.15,.083)
   for(const h of [.14,1.42,2.14])b.box(beam,d*2.62,h,z-1.53,.156,.133,3.09)
   b.box(wood,d*2.62,1.18,z,.225,2.38,.236)
   b.box(gold,d*2.53,1.12,z-1.97,.11,.32,.29)
   b.lantern(d*2.32,1.87,z,.21)
   b.box(wood,d*4.92,.16,z-1.76,2.22,.21,1.31)
   b.box(0x748290,d*4.92,.277,z-1.76,2.04,.084,1.18)
   b.box(paper,d*5.64,.39,z-1.76,.42,.132,.79)
  }
 }
 b.flush(root,'奉行所门前及牢廊')
 b.box(beam,0,2.61,.05,4.15,.35,.58)
 b.box(ink,0,2.6,.38,1.51,.59,.12)
 b.crest(0,2.62,.47,.242,gold)
 b.roof(5.22,1.77,2.82,.72,0,true)
 const roof=b.flush(root,'门楣')
 return roof
}

function club(p:Person){
 if(p.spear)p.spear.visible=false
 const b=new Carpenter(4)
 b.rod(beam,0,.36,0,.045,1.19)
 b.rod(ink,0,.87,0,.062,.21)
 for(let i=0;i<3;i++)b.rod(gold,0,.118+i*.3,0,.053,.027)
 return b.flush(p.grip.R,'捕棍')
}

// Transfer the hips across the saddle and sweep the far leg over the croup.
// The same seat, stirrup and landing marks are used for both transitions.
function vault(p:Person,m:Pony,t:number,f:number,side:number){
 const yaw=m.body.rotation.y,sin=Math.sin(yaw),cos=Math.cos(yaw)
 const across=ease(.22,.93,f),down=clamp((f-.52)/.48)**2
 const lift=Math.sin(pi*ease(.02,.9,f))
 const z=-.125*(1-across),x=side*.98*across
 p.pose(m.body.position.x+x*cos+z*sin,m.body.position.z+z*cos-x*sin,yaw-.48*side*lift,t,0,0,.058,'battle')
 p.sit()
 const n=p.nodes
 p.rig.position.y=0
 const scale=n.Hips.parent!.scale.y
 n.Hips.position.y=mix((1.307+.24*lift+m.trunk.position.y)/scale,.733,down)
 n.Torso.rotation.set(.115+.28*lift,.08*lift,-side*.25*lift)
 for(const leg of ['L','R']){
  const k=leg==='L'?1:-1
  const sweep=k===-side?Math.sin(pi*ease(.07,.84,f)):0
  n['Leg_'+leg].rotation.set(-.93+.72*across+1.74*sweep,0,k*(.56-.47*across)+side*.71*sweep,'ZXY')
  n['Shin_'+leg].rotation.x=1.09-.68*across-.81*sweep
  n['Foot_'+leg].rotation.set(-.16-.56*sweep,0,-k*.21*(1-across))
 }
 p.reach(side===1?'R':'L',v(-side*.21,-.12,.36-.24*across))
}

export function ranchReturn(root:T.Group,hero:Person,pony:Pony,player:(role:Role)=>Person){
 const set=group(root),roof=station(set),dust=new BrushFX(set,560)
 // The first guard and the clerk are speakers 1 and 5 in streetCues.
 const guards=Array.from({length:4},(_,i)=>player(`watch-${11+i}`)),clerk=player('elder')
 const mob=departures.map(({i})=>player(`escape-${i}`))
 const fugitives=departures.slice().sort((a,b)=>b.gate-a.gate).map(({i})=>mob[i])
 for(let i=15;i<=18;i++)guards.push(player(`watch-${i}`))
 const clubs=guards.map(club)
 const inmates=galleryResidents.flat().map(role=>player(role))
 const all=[...guards,clerk,...mob,...inmates]
 const calls=streetCues('ranch')
 const stride=new GroundedStride(hero)
 const brush=v(0,0,0)
 const up=v(0,1,0),contact=v(0,0,0),aim=v(0,0,0),swing=new T.Quaternion()
 const enter=(t:number)=>1-(1-clamp(t))**1.6
 let riding=false
 function onRoad(){
  if(riding)return
  riding=true;set.visible=false
  for(const p of all)p.root.visible=false
  pony.trunk.add(hero.root)
 }
 function pose(s:string,u:number,t:number):Shot{
  const arrive=s==='homeRide',warning=s==='warning',rush=s==='signal',resolve=s==='order',go=s==='prepare'
  const a=arrive?homeRide*u:homeRide,b=warning?lobbyWarning*u:0
  const c=arrive||warning?0:rush?breakOut*u:breakOut
  const e=go?remount*u:0
  const age=warning?b:rush?c:resolve?u*order:e
  const call=calls.find(m=>m.step===s&&age>=m.at&&age<m.at+m.span)
  // Keep one clock as the last row runs past, the officer calls out and
  // the camera follows him to the horse. Zero is the start of the order.
  const chase=c-breakOut+(resolve?order*u:go?order+e:0)
  const retreat=ease(breakAt-.18,breakAt+.67,c)
  const advance=ease(0,1.67,c)
  const pier=doorX+.98
  const dodge=ease(breakAt-.18,breakAt+.72,c)
  const returnToLane=ease(-.85,.42,chase)
  const toSaddle=ease(order-1.46,order+1.24,chase)
  const leave=runTime(chase+.85,.58)-runTime(e-1,.58)
  const out=clamp(leave/(order+.85+1))
  const cx=mix(pier,.37,ease(2.27,4.16,a))-.37*advance+1.89*(dodge-returnToLane)+pier*toSaddle
  const cz=mix(doorZ,-3.03,ease(2.27,4.16,a))-3.89*advance+(doorZ+6.92)*out
  dust.begin()
  // Brake on the forecourt. On departure turn under the rider before
  // accelerating. The horse is left standing outside throughout the rush.
  const arrival=enter(a/1.62),turn=ease(2.38,3.26,e)
  const away=clamp((e-2.93)/1.93)**1.55
  const speed=1-ease(.63,1.63,a)+.54*pulse(2.4,2.92,3.43,e)+ease(2.93,3.67,e)
  pony.move([[0,0,0],[40,0,200]],t,0,speed)
  const px=doorX-.7*(1-arrival)+.54*turn+.96*away,pz=doorZ+7.36*(1-arrival)+.42*turn+9.23*away
  pony.body.position.set(px,.052,pz)
  pony.body.rotation.y=pi-.095*(1-arrival)-pi*turn
  if(speed>.2)for(let i=0;i<2;i++)dust.dust(px+.19*(i?1:-1),.12,pz+Math.cos(pony.body.rotation.y)*(-.76-i*.43),(t+i*.33)%.66,.46)
  if(a<2.27||e>=1.67){
   stride.reset()
   vault(hero,pony,t,go?1-ease(1.67,2.48,e):ease(1.45,2.27,a),-1)
   hero.nodes.Torso.rotation.x+=speed*.15
   if(call?.actor===0)hero.reply(age-call.at)
  }else{
   const inside=ease(2.27,4.16,a)
   const heading=pi-.14*pulse(2.27,2.56,4.14,a)+1.28*ease(3.84,4.22,a)*(1-ease(0,.42,c))
    +.1*advance-.72*pulse(breakAt-.29,breakAt+.2,breakAt+.8,c)+.4*dodge
   const faceLane=mix(heading,2*pi-.98,ease(-1.3,-.81,chase))
   const yaw=faceLane+.98*ease(-.65,.43,chase)-.13*pulse(order-1.46,order-.11,order+1.24,chase)-pi*ease(1.42,1.69,e)
   const moving=inside>0&&inside<1||advance>0&&advance<1||dodge>0&&dodge<1||out>0&&out<1
   hero.pose(cx,cz,yaw,t,moving?1:0,0,.059,'battle',inside*5.87+advance*3.91+dodge*1.89+out*9.7+returnToLane*.79)
   hero.nodes.Torso.rotation.x+=.25*pulse(2.27,2.34,2.62,a)
   if(call?.actor===0)hero.reply(age-call.at)
   if(rush){
    const ward=pulse(1.32,2.18,breakOut-.88,c)
    hero.nodes.Torso.rotation.y+=.24*ward
    if(ward>0)hero.reach('R',brush.set(-.25,-.21+.17*ward,.17+.19*ward))
   }
   stride.update(t)
   dust.dust(pier,.087,doorZ,a-2.27,.55)
  }
  roof.visible=a<2.36||e>1.76
  const aside=ease(.33,1.62,c),turnHead=1.29+3.17*ease(0,.43,c)-2.02*ease(1.46,1.97,c)
  clerk.pose(-1.04-aside*1.88,-3.42-.48*aside,turnHead,t,aside>0&&aside<1?.8:0,0,.058,'idle',aside*1.94)
  if(call?.actor===5)clerk.reply(age-call.at)
  for(const [i,p] of inmates.entries()){
   const side=i%2?1:-1
   p.pose(side*3.34,-7.28-3.06*Math.floor(i/2),-side*pi*.5,t,0,0,.058,'idle')
   p.restless()
  }
  // Pose the crowd before the officers. The same man supplies the target
  // for the swing, recoil and sparks. The centre file stays clear.
  const strain=1-ease(breakAt-.16,breakAt+.25,c)
  for(const {i,start,delay,press} of departures){
   const p=mob[i],d=i%3-1
   const release=escapeSpeed*runTime(chase+breakOut-breakAt-delay,.65)
   let jolt=0
   for(const [k,when] of blows.entries()){
    if(targets[k%4]===i)jolt+=pulse(when,when+.11,when+.43,c)
   }
   const shoulder=.1*Math.sin(i*4.36)+.1*Math.sin(i+t*6.23)
   const z=start+advance*press+release+strain*(shoulder-.22*jolt)
   p.root.visible=z<17
   const x=d*(.85+.08*strain)+.072*Math.sin(t*3+i)+.079*Math.sin(i*2.2)+.66*ease(-1.71,2.1,z)
   p.pose(x,z,.26*strain*Math.sin(i+t*2.46),t,release||advance<1?1:.42,0,.057,jolt>.1?'hurt':'angry',advance*press+release+strain*.12*Math.sin(7*t+i))
   p.nodes.Torso.rotation.x+=.16*strain-.47*jolt
   p.nodes.Torso.rotation.z+=.09*strain*Math.sin(6*t+2*i)
   if(i<6&&strain>.01)p.nodes.Arm_R.rotation.x-=strain*(1.25+.54*Math.cos(t*6+i))
   if(i<3)dust.dust(x,.21,z,c-breakAt-.19,.63)
  }
  for(const [i,p] of guards.entries()){
   const d=i%2?1:-1,line=Math.floor(i/2)
   let strike=0,brace=0,hit=-1
   for(const [k,when] of blows.entries()){
    if(k%4!==i)continue
    strike+=pulse(when-.3,when,when+.27,c)
    brace+=pulse(when,when+.12,when+.5,c)
    if(c>=when&&c<when+.21)hit=c-when
   }
   // Two more pairs guard the clear aisle, with space in the middle for
   // the officer to step aside. Only the nearest three follow him outside.
   const post=posts[line]
   const following=i>=5
   const wait=i===6?2.02:i===7?2.44:2.27
   const travel=following?4.36*runTime(chase-wait,.59):0
   const gz=post+.1*brace+travel
   const stand=d*(1.93-.09*strike+.12*retreat)
   const lane=i===6?.06:i===7?1.16:.58
   const gather=ease(0,3.62,travel),outside=ease(.18,3.32,gz)
   const guardX=mix(stand,lane,gather)+outside*(i===6?.66:i===7?1.01:.66)
   const turn=following?ease(wait-.45,wait,chase):0
   const heading=Math.atan2(lane-stand,3.62)*(1-gather)+.28*pulse(.18,1.77,3.32,gz)
   const angle=mix(-d*(line<2?2.19:2.12),heading,turn)
   p.pose(guardX,gz,angle,t,travel>0?1:0,0,.06,'battle',travel)
   if(i===0&&call?.actor===1)p.reply(age-call.at)
   p.nodes.Torso.rotation.x+=.16*strike-.24*brace
   const stick=clubs[i]
   stick.rotation.set(.37-.42*brace,0,-.17*d)
   brush.set(-.18,.1,.2)
   if(strike>0){
    // Aim in the officer's own rig space. Placing the grip a baton
    // length short keeps a larger officer from swinging through the row.
    contact.set(0,.2,.035)
    mob[targets[i]].nodes.Torso.localToWorld(contact)
    p.nodes.Torso.worldToLocal(aim.copy(contact))
    const shoulder=p.nodes.Arm_R.position
    const ahead=Math.atan2(aim.x-shoulder.x,aim.z-shoulder.z)
    aim.x-=.955*Math.sin(ahead);aim.z-=.955*Math.cos(ahead)
    aim.y-=.135
    brush.lerp(aim,strike)
   }
   if(travel)p.steady('R')
   else p.reach('R',brush)
   if(strike>0){
    stick.parent!.worldToLocal(aim.copy(contact))
    swing.setFromUnitVectors(up,aim.normalize())
    stick.quaternion.slerp(swing,strike)
    if(hit>=0){
     root.worldToLocal(contact)
     for(let j=0;j<7;j++){
      const f=hit/.21,angle=j*2.4,r=.14+f*.48
      dust.stroke(contact.x+r*Math.sin(angle),contact.y+r*Math.cos(angle),contact.z+.34*f,
       .47*Math.sin(angle),.44*Math.cos(angle),.06,.051,0xfff7cf,0xfac241,1-f)
     }
    }
   }
  }
  dust.end()
  if(arrive){
   const hall=ease(2.29,4.2,a)
   return [mix(-.83,0,hall),.94,mix(pz-.51,-3.04,hall),19.2+.82*arrival,46+9*hall,6*(1-arrival)]
  }
  if(warning)return [0,.97,-3.04,20.02,55,0]
  const pan=ease(.01,1.93,c),back=ease(breakAt-.2,breakOut-.45,c)
  const outside=ease(0,1.79,e)
  const follow=mix(-3.04-7.67*pan,cz+1.45,back)
  return [mix(.32*(dodge-returnToLane),-.29,outside)+away*.46,1,
   mix(follow,pz-.15-4.35*away,outside),20.02+3.94*pan-4.75*back+1.15*outside,55+5*pan-14*outside,0]
 }
 return {onRoad,pose,fugitives}
}
