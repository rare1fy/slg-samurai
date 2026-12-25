import type {Role} from '../engine/people.ts'
import {roster as cast} from '../../art/edo-cast/roster.js'
import {commanders} from './commanders.ts'

export interface Challenge {
 stage:number
 title:string
 boss:boolean
 force:number
 scriptedLoss?:boolean
 guided?:boolean
 demo?:boolean
 onCancel?:()=>void
}
export type Roster = {
 experience:number
 seals:number
 levels:number[]
 stars:number[]
 wins:number[]
 slots:number[]
 speed:1|2
 lessons?:{farmDeployed?:boolean,deployed?:boolean,rematch?:{id:number,level:number}}
}
type Hero={role:Role,name:string,skill:string,description:string,front:boolean,hp:number,attack:number,period:number}
export const heroes:Hero[]=[
 {role:'lord',name:'景久',skill:'月轮矢',description:'向三名敌人各射出一支破甲箭。',front:false,hp:820,attack:131,period:1.13},
 {role:'guard',name:'千代',skill:'破阵枪',description:'突刺面前的敌人，并以枪势抵挡伤害。',front:true,hp:1270,attack:103,period:1.17},
 {role:'elder',name:'源藏',skill:'回春散',description:'为伤势最重的两名同伴疗伤。',front:false,hp:790,attack:82,period:1.3},
 {role:'ronin',name:'重信',skill:'雁返',description:'瞄准体力最低的敌人连发三箭。',front:false,hp:754,attack:119,period:1.03},
 {role:'genji',name:'玄次',skill:'赤鬼斩',description:'挥刀横扫周围的敌人，越过前排破阵。',front:true,hp:1140,attack:115,period:1.12},
 {role:'carpenter',name:'弥七',skill:'焙烙玉',description:'投出火器，炸伤目标和身边的敌人。',front:false,hp:842,attack:136,period:1.25},
]
export const slots=[[-1.9,2],[1.9,2],[-3,4.8],[0,5],[3,4.8]]
const frontOrder=[0,1,3,2,4],backOrder=[3,2,4,0,1]
export const available=(stage:number)=>stage===1?[0,1]:stage===2?[0,1,3]:stage===3?[0,1,3,4]:[1,4,3,2,5]
export const cost=(level:number)=>25+level*10
export const power=(hp:number,attack:number)=>Math.round(hp*.15+attack*1.45)
export const vitality=(units:Unit[])=>units.reduce((s,u)=>s+u.hp,0)/Math.max(1,units.reduce((s,u)=>s+u.max,0))
export function createRoster():Roster{
 return {experience:80,seals:0,levels:heroes.map(()=>1),stars:heroes.map(()=>1),slots:[-1,-1,-1,0,-1],wins:[],speed:1}
}
export function usableLineup(r:Roster,stage:number){
 const allowed=available(stage)
 return slots.map((_,index)=>{
  const id=r.slots[index]
  return allowed.includes(id)&&r.slots.indexOf(id)===index?id:-1
 })
}
export function deploy(r:Roster,id:number){
 if(r.slots.includes(id))return
 const pos=(heroes[id].front?frontOrder:backOrder).find(i=>r.slots[i]===-1)
 if(pos!==undefined)r.slots[pos]=id
}
export function auto(r:Roster,stage:number){
 r.slots=slots.map(()=>-1)
 for(const id of available(stage))deploy(r,id)
}
export function strengthen(r:Roster,id:number,star:boolean){
 if(star){
  if(r.seals<r.stars[id]||r.stars[id]>=5)return
  r.seals-=r.stars[id]++
 }else{
  if(r.experience<cost(r.levels[id])||r.levels[id]>=25)return
  r.experience-=cost(r.levels[id]++)
 }
}
export function stats(r:Roster,id:number,force:number){
 const hero=heroes[id]
 const scale=1+.095*(r.levels[id]-1)+.22*(r.stars[id]-1)+Math.max(0,Math.min(480,force-70))*.001
 return {hp:Math.round(hero.hp*scale),attack:Math.round(hero.attack*scale)}
}
export function reward(r:Roster,o:Challenge,won:boolean){
 const first=won&&!r.wins.includes(o.stage)
 const xp=won?Math.round((116+o.stage*5)*(first?1:.4)):o.scriptedLoss?0:24
 const seals=first&&o.boss?1:0
 if(first)r.wins.push(o.stage)
 if(o.guided&&o.stage===8){
  // A defeat, unlike the later story retreat, sends the player back to
  // this very formation. Offer the carpenter first, then the weakest ally.
  const lessons=r.lessons??={}
  delete lessons.rematch
  if(!won&&!o.scriptedLoss){
   const id=r.levels[5]<5?5:available(8).sort((a,b)=>r.levels[a]-r.levels[b])[0]
   if(r.levels[id]<25)lessons.rematch={id,level:Math.min(25,Math.max(5,r.levels[id]+1))}
  }
 }
 r.experience+=xp
 r.seals+=seals
 return {xp,seals,first}
}

export type Unit={
 id:number,hero:number,slot:number,role:Role,ally:boolean,front:boolean,boss:boolean,
 name:string,hp:number,max:number,attack:number,period:number,
 x:number,z:number,angle:number,walking:boolean,guard:number,damage:number,taken:number,healed:number,
 swing:number,flash:number,death:number,skill:number,cooldown:number,next:number,windup:number,aim:number,target:number
 // Render samples only. Never feed these back into range, AI or damage.
 prevX?:number,prevZ?:number
 strike?:{at:number,angle:number,special:boolean,high:boolean,target:number}
 hit?:Impact
 mended?:number
}
export type Arrow={from:Unit,to:Unit,start:number,end:number,x:number,z:number,multiplier:number,special:boolean,crit:boolean}
export type Attack='arrow'|'bomb'|'spirit'|'fire'|'spear'|'sword'
export type Impact={at:number,x:number,z:number,angle:number,heavy:boolean,blocked:boolean,attack:Attack,source:number}
export type Event={unit:Unit,kind:'hit'|'crit'|'skill'|'heal'|'ally',text:string,impact?:Impact,critical?:boolean,direction?:number}
export function attackType(u:Unit):Attack{
 if(u.front)return u.hero===1?'spear':'sword'
 if(u.hero===5)return 'bomb'
 if(u.hero===2)return 'spirit'
 return u.boss&&u.role!=='174'?'fire':'arrow'
}
const dt=1/40
export const windup=.22,burstInterval=.105
const dist=(a:Unit,b:Unit)=>Math.hypot(a.x-b.x,a.z-b.z)

export class Skirmish{
 units:Unit[]=[]
 arrows:Arrow[]=[]
 events:Event[]=[]
 time=0
 result:boolean|null=null
 readonly options:Challenge
 private reserve=false
 private tickCount=0
 private attackCount=0
 constructor(o:Challenge,r:Roster){
  if(o.guided&&o.stage===13)o={...o,boss:true,scriptedLoss:true}
  this.options=o
  for(const [slot,id] of r.slots.entries()){
   if(id<0)continue
   this.spawn(slot,id,{...heroes[id],...stats(r,id,o.force)})
  }
  const layout=o.stage===1?[0,1,3]:o.stage===2?[0,1,2,3]:[0,1,2,3,4]
  for(const i of layout){
   const boss=(o.boss||o.scriptedLoss)&&i===3
   const front=i<2
   // The watchtower vanguard is a real stat check. Its attributes stay
   // fixed on retry, so an already developed squad can win immediately.
   const scale=(o.stage<=3?[.91,.78,.86,.92][o.stage]:1+(o.stage-4)*.032)*(o.boss?1.08:1)*(o.guided&&o.stage===8?2.225:1)
   const hp=(boss?1670:front?922:645)*scale*(o.scriptedLoss?7:1)
   const attack=(boss?112:front?74:80)*scale*(o.scriptedLoss&&!o.guided?1.55:1)
   const leader=boss&&o.guided?commanders[o.stage]:undefined
   const name=leader?cast.get(leader.role)!.fullName:boss?'赤鬼大将':front?'浪人':'野伏'
   this.spawn(i,-1,{name,role:leader?.role??(boss?'bandit':front?'genji':'bandit'),
      hp:Math.round(hp),attack:Math.round(attack),period:front?1.24:1.33,front},!!boss)
  }
 }
 private spawn(slot:number,hero:number,spec:Pick<Hero,'hp'|'attack'|'period'|'name'|'role'|'front'>,boss=false){
  const [x,z]=slots[slot],ally=hero>=0
  const u:Unit={...spec,hero,id:this.units.length,slot,boss,ally,max:spec.hp,x,z:ally?z:-z-.8,
   angle:ally?Math.PI:0,walking:false,damage:0,taken:0,healed:0,guard:0,
   swing:0,flash:0,death:0,skill:3.45+slot*.48,cooldown:6+slot*.33,next:.18+slot*.1,windup:0,target:-1,aim:0}
  this.units.push(u)
  return u
 }
 private impact(a:Unit,b:Unit,mul:number,crit:boolean,special:boolean){
  if(!b.hp)return
  const base=a.attack*mul*(crit?1.6:1)*(b.guard>0?.48:1)
  const amount=Math.min(b.hp,Math.round(base))
  b.hp-=amount
  a.damage+=amount;b.taken+=amount
  b.flash=.14
  // Absolute timestamps keep simultaneous hits on the same frame regardless
  // of which fighter has already taken their turn in the fixed-step loop.
  b.hit={at:this.time,x:b.x,z:b.z,angle:Math.atan2(a.x-b.x,a.z-b.z),heavy:crit||special,blocked:b.guard>0,attack:attackType(a),source:a.id}
  if(!b.hp)b.death=this.time
  this.events.push({kind:crit||special?'crit':'hit',text:(crit?'会心 ':'−')+amount,unit:b,impact:b.hit,critical:crit,direction:b.x-a.x})
 }
 private shoot(a:Unit,b:Unit,multiplier:number,special:boolean,delay=0){
  const crit=++this.attackCount%8===0
  if(a.front){this.impact(a,b,multiplier,crit,special);return}
  const start=this.time+delay
  this.arrows.push({from:a,to:b,start,end:start+dist(a,b)/20,x:a.x,z:a.z,multiplier,crit,special})
 }
 private strike(u:Unit,target:Unit){
  u.swing=.29;u.next=u.period
  const special=u.skill<=0&&(u.ally||u.boss)
  u.strike={at:this.time,angle:u.angle,special,high:u.strike?!u.strike.high:u.slot%2===0,target:target.id}
  if(!special){this.shoot(u,target,1,false);return}
  u.skill=u.cooldown
  const name=u.boss?'鬼火阵':heroes[u.hero].skill
  this.events.push({kind:'skill',unit:u,text:name})
  const foes=this.units.filter(b=>b.ally!==u.ally&&b.hp>0)
  switch(u.hero){
   case 1:
    u.guard=2.4;this.shoot(u,target,2.1,true);break
   case 2:{
    const injured=this.units.filter(b=>b.ally&&b.hp>0&&b.hp<b.max).sort((a,b)=>a.hp/a.max-b.hp/b.max)
    for(const b of injured.slice(0,2)){
     const amount=Math.min(b.max-b.hp,Math.round(u.attack*2.65))
     u.healed+=amount;b.hp+=amount;b.mended=this.time
     this.events.push({kind:'heal',unit:b,text:'+'+amount})
    }
    break
   }
   case 3:{
    const weak=foes.sort((a,b)=>a.hp-b.hp)[0]
    u.strike.angle=Math.atan2(weak.x-u.x,weak.z-u.z)
    u.strike.target=weak.id
    for(let i=0;i<3;i++)this.shoot(u,weak,1.03,true,i*burstInterval)
    break
   }
   case 4:case 5:
    for(const b of foes)if(dist(target,b)<3.65)this.shoot(u,b,1.92,true)
    break
   default:
    for(const b of foes.slice(0,u.boss?5:3))this.shoot(u,b,u.boss?1.15:1.48,true)
  }
 }
 private act(u:Unit){
  u.prevX=u.x;u.prevZ=u.z
  u.flash=Math.max(0,u.flash-dt);u.swing=Math.max(0,u.swing-dt)
  u.guard=Math.max(0,u.guard-dt);u.skill=Math.max(0,u.skill-dt);u.next-=dt
  u.walking=false
  if(!u.hp)return
  let target:Unit|undefined=this.units[u.target]
  u.aim-=dt
  if(!target?.hp||u.aim<=0&&u.windup<=0){
   const score=(b:Unit)=>dist(u,b)*(b.id===u.target?.8:1)
   target=this.units.filter(b=>b.ally!==u.ally&&b.hp>0).sort((a,b)=>score(a)-score(b))[0]
   if(!target)return
   u.target=target.id;u.aim=.55
  }
  const x=target.x-u.x,z=target.z-u.z,d=Math.max(.01,Math.hypot(x,z))
  u.angle=Math.atan2(x,z)
  if(d>(u.front?1.95:9.5)){
   u.walking=true;u.windup=0
   const step=dt*(u.front?3.2:2.35)/d
   u.x+=x*step;u.z+=z*step
   for(const other of this.units){
    if(other===u||!other.hp||other.ally!==u.ally)continue
    const gap=dist(u,other)
    if(gap<1.38&&gap>.001){
     const push=(1.38-gap)*.55/gap
     u.x+=(u.x-other.x)*push;u.z+=(u.z-other.z)*push
    }
   }
  }else if(u.windup>0){
   u.windup-=dt
   if(u.windup<=0)this.strike(u,target)
  }else if(u.next<=0)u.windup=windup
 }
 // Both playback and skip advance this exact simulation, including delayed shots.
 tick(){
  if(this.result!==null)return
  this.time=++this.tickCount*dt
  // The rallied townsman enters from the right alley with his spear
  // after the first exchange. Other boss fights keep their relief archer.
  const town=this.options.stage===0&&this.options.guided
  if(this.options.boss&&!this.reserve&&this.time>=(town?2.4:7.2)&&!this.options.scriptedLoss){
   this.reserve=true
   const ally=town
    ?this.spawn(4,1,{...heroes[1],role:'130',name:'町田辰吉',hp:830,attack:131})
    :this.spawn(4,0,{...heroes[0],name:'援军',hp:830,attack:131})
   ally.x=town?6.4:3.76;ally.z=town?1.4:7
   this.events.push({unit:ally,kind:'ally',text:town?'町众参战':'援军抵达'})
  }
  for(const u of this.units)this.act(u)
  this.arrows=this.arrows.filter(a=>{
   if(this.time<a.end)return true
   this.impact(a.from,a.to,a.multiplier,a.crit,a.special)
   return false
  })
  const allies=this.units.filter(u=>u.ally)
  if(this.options.guided&&this.options.stage===13&&this.time>=5.5)this.result=false
  else if(this.options.scriptedLoss&&this.time>=5.5&&(vitality(allies)<.35||this.time>=10))this.result=false
  else if(!allies.some(a=>a.hp)||this.time>=90)this.result=false
  else if(!this.units.some(u=>!u.ally&&u.hp))this.result=!this.options.scriptedLoss
 }
 skip(){
  while(this.result===null)this.tick()
  this.events=[]
 }
}
export const step=dt
