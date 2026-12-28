import * as T from 'three'
import {dialogue,subtitleLanguage,voiceLanguage} from '../lines'
import {fx,prepareFx,type FxName} from '../foley'
import {taunts,type OpeningLine} from '../prologue-lines'
import {roster} from '../../art/edo-cast/roster.js'
import {Person,type Role} from './people'
import {ease} from './edo-scenes/joinery'
import {arrivalAsides,arrivalThreatAt} from './edo-scenes/opening-clock'
import './roadside.css'

type Stop=readonly [cast:Role,side:-1|1,z:number,start:number,zh?:string,ja?:string,neighbour?:Role]
// Positions are in the road's coordinates. Each speaker keeps their spot as
// the wagon passes at a steady 1.0x town trot (~3.9 m/s, zero speed-warping).
const street:Stop[]=[
 ['127',-1,44.6,3.85,,,'112'],
 arrivalAsides[0],arrivalAsides[1],
 ['130', 1,30.4,7.20],
 arrivalAsides[2],
 ['142', 1,18.2,10.45,,,'113'],
 arrivalAsides[3]
]
// The camera, speech bubbles and playback guard share the same cue points.
export const streetVoices=street.flatMap(([actor,,,at])=>{
 const line=taunts.find(entry=>entry.actor===Number(actor))
 return line?[{line,at}]:[]
})
const heir:Stop[]=[
 ['130',-1,1.08,.12,'真是赤鬼众的少主！','赤鬼衆の若様だ！'],
 ['108', 1,-1.38,1.24,'押他去黑壁狱！','黒壁獄に送れ！'],
 ['136',-1,-5.35,2.39,'大人，一路当心！','道中お気をつけて！']
]
const wolf:Stop[]=[
 ['136',-1,1.08,.12,'源十郎落网了！','源十郎を捕えたぞ！'],
 ['106', 1,-1.38,1.24,'黑壁狱等着他呢！','黒壁獄がお待ちだ！'],
 ['130',-1,-5.35,2.39,'等你们平安回来！','無事に戻ってくれ！']
]

export function roadside(root:T.Group,canvas:HTMLCanvasElement,scene:'arrival'|'escort'|'return',ground=(z:number)=>.061){
 const town=scene==='arrival',lines=town?street:scene==='escort'?heir:wolf
 const van=root.getObjectByName('竹笼押车')!.parent!
 const point=new T.Vector3()
 const crowd=lines.map(([id,side,z,from,zh,ja,friend],i)=>{
  // Aya walks the entire road at x = -1.93. Leave a full stride between
  // her and the bystanders, including while the cart clears the gate.
  const x=town?.87+side*(i===6?3.92:2.93):side<0?-3.06:2.63
  const line=town?streetVoices.find(entry=>entry.at===from)?.line:undefined
  const caption=line?dialogue(line.id,line.zh):subtitleLanguage==='ja'?ja:zh
  const bubble=caption?document.createElement('span'):null
  if(bubble&&caption){
   bubble.className=line?'street-talk':'street-talk street-murmur'
   bubble.dataset.side=side<0?'left':'right'
   bubble.dataset.resident=id
   if(line){
    bubble.dataset.line=line.id
    bubble.dataset.speaker=id==='127'?'赤鬼众地痞':roster.get(id)!.fullName
   }
   bubble.textContent=caption
   bubble.hidden=true
   if(line)canvas.after(bubble)
   else canvas.parentElement?.append(bubble)
  }
  const to=from+(town&&line?(id==='142'?2.75:2.35):2.05)
  function resident(role:Role,offset:number){
   const person=new Person(root,role,1,.63*i+offset)
   person.root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true})
   const depth=z+offset,y=ground(depth)
   return {person,act(t:number,weight:number,filmTime=t){
    // Look up the street, follow the prisoner, then turn to the neighbour.
    const turn=Math.atan((van.position.z-depth)*.24)
    const glance=side*turn
    person.pose(x+offset*side*.16,depth,-side*Math.PI/2+glance*.5,t,0,0,y)
    if(bubble&&weight>0&&!offset)person.reply(filmTime-from)
    const n=person.nodes
    n.Head.rotation.y+=glance*.55+(offset?-.66:friend?.38:0)*side*weight
    n.Torso.rotation.y+=glance*.16
    if(!offset&&weight>0){
     const accent=Math.sin((filmTime-from)*6)*weight
     if(town&&i<2)n.Head.rotation.y+=accent*.33
     else n.Arm_R.rotation.x-=(.61+.14*accent)*weight
    }
    if(town&&id==='142'&&weight>0){
     const hit=arrivalThreatAt
     if(!offset){
      // Heavy forward stomp & commanding right-arm thrust on arrivalThreatAt.
      const plantBlend=ease(hit-.34,hit-.20,filmTime)*(1-ease(hit+1.05,to,filmTime))
      const lift=ease(hit-.34,hit-.14,filmTime)*(1-ease(hit-.10,hit,filmTime))
      const stance=ease(hit-.12,hit,filmTime)*(1-ease(hit+.95,to,filmTime))
      const step=ease(hit-.32,hit,filmTime)*(1-ease(hit+.95,to,filmTime))
      const jolt=ease(hit-.05,hit+.03,filmTime)*(1-ease(hit+.07,hit+.28,filmTime))
      if(plantBlend>0){
       const hipsY=n.Hips.position.y*(1-plantBlend)+(.745-.085*stance-.035*jolt)*plantBlend
       person.plant(-.14*stance,.26*step,hipsY,.09*stance,.06*stance,0,.22*lift)
      }
      const wind=ease(hit-.34,hit-.14,filmTime)*(1-ease(hit-.10,hit+.02,filmTime))
      const thrust=ease(hit-.14,hit,filmTime)
      const armEnv=ease(hit-.34,hit-.18,filmTime)*(1-ease(hit+.95,to,filmTime))
      n.Torso.rotation.x+=.20*stance+.12*jolt-.08*wind
      n.Torso.rotation.y+=.24*wind-.26*stance
      n.Arm_R.rotation.x+=(-2.15*(1-thrust)+(-1.48-.22*jolt)*thrust-n.Arm_R.rotation.x)*armEnv
      n.Arm_R.rotation.z+=(-0.35*(1-thrust)-.52*thrust-n.Arm_R.rotation.z)*armEnv
      n.Forearm_R.rotation.x+=(-1.15*(1-thrust)-.18*thrust-n.Forearm_R.rotation.x)*armEnv
      n.Arm_L.rotation.x+=.28*stance
      n.Arm_L.rotation.z+=.24*stance
     }else{
      const react=ease(hit+.04,hit+.22,filmTime)*(1-ease(hit+.95,to,filmTime))
      n.Torso.rotation.x+=.12*react
      n.Arm_R.rotation.x-=.48*react
      n.Forearm_R.rotation.x-=.22*react
     }
    }
   }}
  }
  const speaker=resident(id,0),listener=friend?resident(friend,1.23):undefined
  const murmur=(!town&&voiceLanguage==='ja'?(`roadside_${scene==='escort'?'heir':'wolf'}_${i}` as FxName):undefined)
  return {id,bubble,line,side,from,to,speaker,listener,murmur,fired:false}
 })
 if(!town&&voiceLanguage==='ja'){
  prepareFx(crowd.map(c=>c.murmur).filter((m):m is FxName=>!!m))
 }
 return {
  pose(t:number,active=true,ambient=t){
   let cue:OpeningLine|undefined
   for(const c of crowd){
    const weight=active?ease(c.from,c.from+.14,t)-ease(c.to-.19,c.to,t):0
    c.speaker.act(ambient,weight,t)
    c.listener?.act(ambient,weight,t)
    if(!c.bubble)continue
    if(weight>0&&c.line)cue=c.line
    if(c.murmur){
     if(active&&t>=c.from&&!c.fired){c.fired=true;fx(c.murmur,undefined,undefined,c.side*.45)}
     else if(!active||t<c.from)c.fired=false
    }
    const opacity=weight*ease(c.from+.11,c.from+.30,t)
    c.bubble.hidden=opacity<=0
    if(opacity>0)c.bubble.style.opacity=String(opacity)
   }
   return cue
  },
  project(camera:T.Camera){
   // Keep bubbles bound to true on-screen head positions; exit cleanly once
   // off-screen and stay clear of the top chapter banner & central cart lane.
   for(const {bubble,speaker,side} of crowd){
    if(!bubble||bubble.hidden)continue
    speaker.person.head.localToWorld(point.set(0,.56,0)).project(camera)
    const x=50*(1+point.x),y=50*(1-point.y)
    if(point.z>1||x<-15||x>115||y<4||y>96){bubble.hidden=true;continue}
    // Once the speaker is below the moving party, follow the head back
    // toward the middle so the tip doesn't remain behind on the roof.
    const leftLimit=16+32*ease(72,88,y)
    const desired=town?(side<0?Math.max(20,Math.min(27,x)):Math.min(80,Math.max(73,x))):
     side<0?Math.max(15,Math.min(leftLimit,x)):Math.min(78,Math.max(77,x))
    // Individual lines have different widths. Keep the tip pointing at
    // the speaker even when the panel hits the screen edge.
    const inset=town?1.5+54*bubble.offsetWidth/Math.max(1,canvas.clientWidth):0
    const center=Math.max(inset,Math.min(100-inset,desired))
    bubble.style.left=center+'%'
    bubble.style.top=(town?Math.max(24,Math.min(84,y)):y)+'%'
    bubble.style.setProperty('--tip',(x-center)+'cqw')
   }
  },
  actor(id:Role){return crowd.find(c=>c.id===id)?.speaker.person.root},
  dispose(){for(const c of crowd)c.bubble?.remove()}
 }
}
