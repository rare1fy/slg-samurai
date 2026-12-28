import * as T from 'three'
import {bake,box,cyl,group,pi,torus} from '../engine/kit'
import {Person} from '../engine/people'
import {beam,ink,gold,wood} from '../engine/edo-scenes/joinery'
import {ids,roster} from '../../art/edo-cast/roster.js'
import type {Challenge,Unit} from './combat'
import {hunterPost,hunter} from './hunter-post'
import {aperture} from '../articulation'
import {voiceClock} from '../voice.ts'

export const innkeeper=148
// The first district has a chest between fights two and three. The fourth
// fight follows three prologue battles in the combat roster.
export const rescueAtInn=(o:Challenge)=>o.stage===7&&!!o.guided&&o.boss&&!o.drill
export const rescueTarget=(o:Challenge)=>o.road&&o.stage===11?hunter:rescueAtInn(o)?innkeeper:0
export type RescueTarget=ReturnType<typeof rescueTarget>
export type Line=readonly [number,string,string,string?]
function responder(units:Unit[]){
 return units.find(a=>a.ally&&a.hp>0&&a.hero===0)??units.find(a=>a.ally&&a.hp>0&&a.front)??units.find(a=>a.ally&&a.hp>0)
}
export function rescueLines(allies:Unit[],hostage:RescueTarget=innkeeper):Line[]{
 // The player's formation need not include the magistrate. Only a survivor
 // may answer, and Genji wears his warrior clothes on this field.
 const u=responder(allies)
 if(!u||!hostage)return []
 const id=u.role==='genji'?ids.gang:ids[u.role as keyof typeof ids]??Number(u.role)
 const owner=roster.get(String(hostage))!.fullName
 const speaker=roster.get(String(id))!.fullName
 if(hostage===hunter)return [
  [hunter,owner,'多谢搭救……我还以为得死在这根桩子上。','rescue_hunter_0'],
  [hunter,owner,'我叫山冈甚六。有人雇我巡山，进了山砦才看见赤鬼旗。','rescue_hunter_1'],
  [id,speaker,'你的肩膀还在流血。他们为什么绑你？','rescue_hunter_2'],
  [hunter,owner,'他们要给我烙上鬼印，逼我下山劫粮。我不肯，就挨了这顿打。','rescue_hunter_3'],
  [id,speaker,'扶着我，慢慢走。咱们回镇上，先把伤治好。','rescue_hunter_4']
 ]
 return [
  [innkeeper,owner,'多谢搭救！这绳子差点勒断我的手腕。','rescue_inn_0'],
  [id,speaker,'听这口音，你也是赤松人？','rescue_inn_1'],
  [innkeeper,owner,'我是酒屋的宗平。赤鬼众砸了我的店，连招牌都劈了。','rescue_inn_2'],
  [id,speaker,'跟我们回镇吧。那块招牌，咱们重新挂。','rescue_inn_3'],
  [innkeeper,owner,'好！我这就开坛老酒，把相熟的浪人都请来助阵！','rescue_inn_4']
 ]
}

export const hingeZ=-3.6,latchZ=-1.17
const railX=-5.18,restX=-6.12,restZ=-2.32
const ease=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b)
const arc=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

// The hostage lives outside the combat roster. He can react to the fight
// without receiving a health bar, attracting arrows or affecting turn order.
function innYard(root:T.Group){
 const owner=new Person(root,'148',1.13,.74)
 owner.root.name='赤松酒屋 · 酒井宗平'
 const door=group(root,railX,0,hingeZ)
 const width=latchZ-hingeZ
 for(const y of [.32,1.05])box(door,wood,0,y,width/2,.13,.19,width-.17)
 box(door,beam,0,.73,width-.15,.16,1.17,.15)
 box(door,beam,0,.7,.16,.16,1.17,.15)
 box(door,wood,.084,.67,width/2,.082,.115,width-.32).rotation.x=-.34
 for(const y of [.32,1.05])box(door,ink,.074,y,.18,.08,.21,.31)
 box(door,gold,.103,.94,width-.18,.104,.18,.13)
 bake(door)
 door.name='酒屋侧门'
 const store=group(root)
 box(store,beam,railX,.73,latchZ,.26,1.52,.26)
 box(store,ink,railX,1.48,latchZ,.31,.16,.31)
 box(store,gold,railX,1.34,latchZ,.27,.074,.27)
 // Charred oak casks bound with plaited straw. A broken shop sign rests
 // against the rear pair, leaving a clear lane to the gate.
 for(const [x,z,r] of [[-6.16,-4.62,.51],[-7.23,-4.98,.47],[-7.28,-3.92,.43]]){
  cyl(store,wood,x,r,z,r,r*1.95,r*.93,12)
  for(const y of [.22,.49,1.45,1.69])torus(store,0xd0ac62,x,y*r,z,r*.988,.037).rotation.x=pi/2
  cyl(store,0xc7a064,x,1.98*r,z,r*.9,.036,r*.9,12)
  cyl(store,ink,x+.08,2.02*r,z,.071,.074)
 }
 const board=group(store,-6.63,.55,-3.75,-.34)
 board.rotation.x=-.37;board.rotation.z=-.25
 box(board,0x4d241c,0,0,0,1.04,.83,.12)
 torus(board,gold,0,0,.063,.265,.03)
 for(let j=0;j<3;j++)box(board,gold,0,.112*(j-1),.062,.26,.055,.05)
 bake(store)
 function draw(t:number,age:number,voice:number,voiceAt:number,opening?:number){
  const open=ease(age,.24,.97),walk=ease(age,.65,1.97)
  const turn=ease(age,1.32,2.08),bow=Math.sin(pi*ease(age,1.98,2.97))
  const x=restX+1.87*walk,z=restZ+.18*walk
  const yaw=1.34+.13*walk-.53*turn
  door.rotation.y=-1.66*open
  owner.pose(x,z,yaw,t,walk>0&&walk<1?.73:0,0,.055,age<.66?'hurt':'idle',1.89*walk)
  if(age<.64){
   owner.bound()
   owner.nodes.Torso.rotation.x=.18+.081*Math.sin(4.4*t)
   owner.head.rotation.set(-.2+.104*Math.sin(6*t),.27*Math.sin(t*2.9),0)
   owner.face('talk',t)
  }else if(walk===1){
   if(voice===innkeeper)owner.reply(t-voiceAt,opening)
   else owner.head.rotation.x+=.09*Math.sin(t*4.1)
   owner.bow(.54*bow)
  }
 }
 return {owner,draw}
}

export function rescueScene(root:T.Group,id:Exclude<RescueTarget,0>){
 const post=id===hunter?hunterPost(root):null
 const scene=post??innYard(root),owner=scene.owner
 const target=new T.Vector3()
 let voice=-1,voiceAt=0,voiceCue='',helper:Unit|undefined
 function speak(id:number,t:number,cue=''){voice=id;voiceAt=t;voiceCue=cue}
 const mouth=()=>voiceCue?aperture(voiceCue,voiceClock(voiceCue,'story')):undefined
 function draw(t:number,won:boolean,tail:number,units:Unit[]){
  helper=post&&won?responder(units):undefined
  scene.draw(t,won?tail:0,voice,voiceAt,mouth())
 }
 function cheer(actor:Person,u:Unit,tail:number,t:number){
  const turn=ease(tail,.58,1.79)
  if(!turn)return
  const pos=actor.root.position,p=owner.root.position
  const face=Math.atan2(p.x-pos.x,p.z-pos.z)
  actor.root.rotation.y+=arc(face-actor.root.rotation.y)*turn
  const id=ids[actor.role as keyof typeof ids]??Number(actor.role)
  const talking=voice===id
  const salute=turn*(.55+.45*Math.sin(t*4.75+u.id*1.9))*(1-ease(tail,1.7,3))
  const hand=actor.spear||!u.front?'R':'L'
  const sign=hand==='R'?-1:1
  const helping=u===helper&&post?.assist(actor,u,tail,t)
  if(salute>0&&!helping){
   actor.reach(hand,target.set(sign*.28,.12+.57*salute,.3-.21*salute))
   actor.nodes.Torso.rotation.z+=sign*.062*salute
  }
  if(talking){
   actor.face('talk',t-voiceAt,mouth())
   actor.head.rotation.x+=.11*Math.sin((t-voiceAt)*6.4)
  }
 }
 return {id,owner,draw,cheer,speak}
}
