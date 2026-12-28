import type {Role} from '../engine/people.ts'
import {ids,roster as cast} from '../../art/edo-cast/roster.js'
import {roadCombatant} from './road.ts'
import {commanders} from './commanders.ts'
import {araki,arakiId,breakLine,ride,rideIn,takeWolf,wolfRoad} from './wolf-relief.ts'

export interface Challenge {
 // Enemy strength follows cleared posts. The location follows the selected map point.
 checkpoint?:import('../campaign.ts').Checkpoint
 stage:number
 title:string
 boss:boolean
 force:number
 study?:readonly {attack:number,defense:number}[]
 drill?:boolean
 scriptedLoss?:boolean
 guided?:boolean
 road?:boolean
 levelCap?:number
 opponent?:Role
 roadRewards?:import('./road-pay.ts').RoadPay
 victoryPay?:import('../game.ts').Cost
 demo?:boolean
 onCancel?:()=>void
 onRecruit?:()=>void
}
export type Roster = {
 ironEnding?:import('./iron-save.ts').IronEnding
 experience:number
 seals:number
 levels:number[]
 stars:number[]
 wins:number[]
 slots:number[]
 speed:1|2
 road?:{slots:number[],aya:number,hunter?:number,shards?:Record<number,number>,marks?:Record<number,number>,technique?:Record<number,number>,invitation?:{id:number,amount:number,seen:boolean}}
 pub?:import('../retainer-pub.ts').PubRecord
 lessons?:{farmDeployed?:boolean,ironDeployed?:boolean,deployed?:boolean,rematch?:{id:number,level:number}}
 xpClaims?:string[]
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
// The training hall also uses stage 3. Aya joins only the story encounter
// and never occupies a seventh position in the permanent growth tables.
export const ironPass=(o:Challenge)=>o.stage===3&&!!o.guided&&!o.drill
export const ayaId=170,hunterId=153
// The original swordsman receives the first promotion. These shards are
// distinct from permanent retainer pieces. Never remap a saved inventory.
export const wolfShards={hero:3,amount:12} as const
export const wolfTickets=1
const hunter:Hero={role:'153',name:'山冈甚六',skill:'连珠箭',description:'向同一目标连射两箭。',front:false,hp:925,attack:136,period:1.18}
const aya:Hero={role:'170',name:'关口绫',skill:'穿云矢',description:'一箭直取敌将。',front:false,hp:790,attack:120,period:1.16}
const swordsman:Hero={...heroes[3],front:true,skill:'燕返斩',description:'架住敌刃，反手劈向面前的敌人。'}
export const ironHeroes=[0,3,ayaId]
export const ironSlots=(deployed:boolean)=>[3,-1,deployed?ayaId:-1,0,-1]
export function fighter(o:Challenge,id:number){
 if(id===3&&(o.stage===2||ironPass(o)||o.road))return swordsman
 if(id===ayaId&&(ironPass(o)||o.road))return aya
 if(id===hunterId&&o.road)return hunter
 return heroes[id]
}
export const roadMerit=(r:Roster,id:number)=>r.road?.marks?.[id]??0
export const meritBonus=(r:Roster,id:number)=>1+.08*roadMerit(r,id)
export const techniqueBonus=(r:Roster,id:number)=>1+.4*Math.floor(roadMerit(r,id)/6)+.04*(r.road?.technique?.[id]??0)
export const slots=[[-1.9,2],[1.9,2],[-3,4.8],[0,5],[3,4.8]]
const frontOrder=[0,1,3,2,4],backOrder=[3,2,4,0,1]
export const available=(stage:number)=>stage===1?[0,1]:stage===2?[0,3]:stage===3?[0,1,3,4]:[1,4,3,2,5]
// Calibrated to the observed leveling milestones from opening through Area 3 entry
// (Lv.1->5 = 750, Lv.1->10 = 5,250, Lv.10->15 = 20,900, Lv.13->14 = 5,200, Lv.15->16 = 8,000).
const levelCosts=[0,100,150,200,300,450,650,900,1150,1350,2200,3100,4100,5200,6300,8000,10200,12500,15000,18000,21500,25000,29000,33500,38500]
export const cost=(level:number)=>levelCosts[level]??38500+Math.max(0,level-24)*5500
const stageXpTable=[2000,2000,3000,3000,5000,6500,8000,9500,11000,12500,14000,15500,17000,18000,18500,20000,21500]
export const stageXp=(stage:number)=>stageXpTable[stage]??23000+Math.max(0,stage-17)*1500
const checkpointXpTable:Record<number,number>={
 101:5000,102:6500,104:8000,105:9500,
 201:11000,202:12500,203:14000,205:15500,206:17000,
 301:18000,302:18500,303:20000,304:21500,
}
export const pointXp=(checkpoint?:Pick<import('../campaign.ts').Checkpoint,'adventure'>)=>
 checkpoint?.adventure!=null?checkpointXpTable[checkpoint.adventure]:undefined
export const power=(hp:number,attack:number)=>Math.round(hp*.15+attack*1.45)
export type FormationBuff={title:string,desc:string,atkPct:number,hpPct:number,deployed:number,frontRow:number,backRow:number}
export function formationBuff(lineup:number[]):FormationBuff{
 const deployed=lineup.filter(id=>id>=0).length
 const frontRow=[0,1].filter(i=>lineup[i]>=0).length
 const backRow=[2,3,4].filter(i=>lineup[i]>=0).length
 if(deployed>=5&&frontRow===2&&backRow===3){
  return {title:'五将满阵',desc:'前2后3满编出阵：全军攻击 +10%、体力 +10%',atkPct:10,hpPct:10,deployed,frontRow,backRow}
 }
 if(frontRow>=1&&backRow>=1){
  return {title:'前后呼应',desc:`前排${frontRow}人护阵、后排${backRow}人策应：全军攻击 +5%、体力 +5%`,atkPct:5,hpPct:5,deployed,frontRow,backRow}
 }
 if(deployed>=2){
  return {title:'同袍并进',desc:`已上阵${deployed}名家臣：全军攻击 +3%`,atkPct:3,hpPct:0,deployed,frontRow,backRow}
 }
 return {title:'单骑出阵',desc:'前排(1-2号位)与后排(3-5号位)各至少 1 人可激活「前后呼应」(+5% 攻/体)；五将满阵激活 +10% 攻/体',atkPct:0,hpPct:0,deployed,frontRow,backRow}
}
export const vitality=(units:Unit[])=>units.reduce((s,u)=>s+u.hp,0)/Math.max(1,units.reduce((s,u)=>s+u.max,0))
export function createRoster():Roster{
 return {experience:0,seals:0,levels:heroes.map(()=>1),stars:heroes.map(()=>1),slots:[-1,-1,-1,0,-1],wins:[],speed:1}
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
 const pos=(id!==ayaId&&id!==hunterId&&heroes[id].front?frontOrder:backOrder).find(i=>r.slots[i]===-1)
 if(pos!==undefined)r.slots[pos]=id
}
export function auto(r:Roster,stage:number){
 r.slots=slots.map(()=>-1)
 for(const id of available(stage))deploy(r,id)
 if(stage===2)r.slots=[3,-1,-1,0,-1]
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
 const baseXp=pointXp(o.checkpoint)??stageXp(o.stage)
 const xp=won?Math.round(baseXp*(first?1:o.road?0:.4)):o.scriptedLoss||o.road?0:24
 const seals=first&&o.boss?1:0
 let tickets=0
 if(first)r.wins.push(o.stage)
 if(first&&o.road&&o.stage===12){
  if(r.road){
   const fragments=r.road.shards??={}
   const {hero,amount}=wolfShards
   fragments[hero]=(fragments[hero]??0)+amount
  }
  tickets=wolfTickets
  const pub=r.pub??={tickets:0,next:{hero:0,worker:0},count:{hero:0,worker:0},claimed:{hero:0,worker:0},offerDay:0}
  pub.tickets=(Number.isSafeInteger(pub.tickets)&&pub.tickets>=0?pub.tickets:0)+tickets
 }
 if(o.guided&&!o.road&&o.stage===8){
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
 return {xp,seals,tickets,first}
}

export type Unit={
 abilityReady?:boolean,technique?:number,incoming?:number,ability?:number,level?:number,
 id:number,hero:number,slot:number,role:Role,ally:boolean,front:boolean,boss:boolean,
 name:string,hp:number,max:number,attack:number,period:number,
 x:number,z:number,angle:number,walking:boolean,guard:number,damage:number,taken:number,healed:number,
 swing:number,flash:number,death:number,skill:number,cooldown:number,next:number,windup:number,aim:number,target:number
 // A substitute for an escort's appearance only. The role still owns its weapon.
 model?:Role
 // Render samples only. Never feed these back into range, AI or damage.
 prevX?:number,prevZ?:number
 strike?:{at:number,angle:number,special:boolean,high:boolean,target:number,volley?:boolean}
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
export const windup=.22
// Both the archer's hands and the delayed projectiles use these release
// offsets. The road version of Shigenobu fights with a blade instead.
const triple=[0,.105,.21] as const,pair=[0,.22] as const
export const cartBurst=triple
export const bowBurst=(u:Unit)=>u.front?undefined:u.hero===3?triple:u.hero===hunterId?pair:undefined
export const skillReady=(u:Unit,after=0)=>(u.boss||u.ally&&u.abilityReady!==false)&&u.skill<=after+1e-6
// A bow in the vanguard still needs its full draw. Formation only staggers the opening.
export function skillClock(slot:number,blockade=false,front=slot<2){
 const skill=blockade?((front?55:76)+2*slot)/10:3.45+slot*.48
 return {skill,cooldown:6+slot*.33}
}
const isBlockade=(o:Challenge)=>o.road===true&&o.stage===13
const earlyRoad=(o:Challenge)=>o.road===true&&o.stage>=4&&o.stage<=13
// Areas 1-2 road encounters (Stages 4..12): [durability, threat, frontPeriod, backPeriod, level].
// Stage 13 (3-0) and later stages remain untouched.
const earlyRoadSpec:readonly [number,number,number,number,number][]=[
 [1.10,.23,.96,1.05,4],
 [.97,.30,.82,.90,8],
 [1.04,.31,1.12,1.20,7],
 [.84,.20,1.05,1.15,9],
 [2.66,.44,.96,1.04,10],
 [2.56,.44,.96,1.04,10],
 [2.46,.44,.96,1.04,10],
 [2.60,1.07,1.10,1.18,14],
 [1,2.655,3.55,3.65,15],
]
const dist=(a:Unit,b:Unit)=>Math.hypot(a.x-b.x,a.z-b.z)

// Reserve the commander first, even when he is spawned behind his escorts.
// Numeric and named roles can resolve to the same face (bandit = 171).
// Each spare uses the same build as the original for hand and foot placement.
const alternate:Partial<Record<number,Role>>={171:'163',155:'154'}
const actorId=(role:Role)=>ids[role as keyof typeof ids]??Number(role)
function dressEscorts(enemies:Unit[]){
 const lead=enemies.find(u=>u.boss)??enemies[0]
 const seen=new Set([actorId(lead.role)])
 for(const u of enemies){
  if(u===lead)continue
  const id=actorId(u.role),spare=alternate[id]
  if(seen.has(id)&&spare)u.model=spare
  seen.add(actorId(u.model??u.role))
 }
}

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
 private volleys=0
 constructor(o:Challenge,r:Roster){

  this.options=o
  const iron=ironPass(o)
  // An older auto-deployed team may still contain the drill's four
  // permanent retainers. The story always fields the same three actors.
  const lineup=iron?ironSlots(!!r.lessons?.ironDeployed||r.slots.some(id=>id>0&&id!==3)):r.slots
  const buff=formationBuff(lineup)
  const hpMul=1+buff.hpPct/100,atkMul=1+buff.atkPct/100
  for(const [slot,id] of lineup.entries()){
   if(id<0)continue
   if(o.road){this.spawn(slot,id,roadCombatant(r,o,id,buff));continue}
   const hero=fighter(o,id)
   if(iron&&id===ayaId){
    this.spawn(slot,id,{...hero,hp:Math.round(hero.hp*hpMul),attack:Math.round(hero.attack*atkMul)})
    continue
   }
   const base=stats(r,id,o.force)
   this.spawn(slot,id,{...hero,...base,hp:Math.round(base.hp*hpMul*(hero===swordsman?1.62:1)),attack:Math.round(base.attack*atkMul)})
  }
  const wolf=wolfRoad(o)
  const layout=o.road&&o.stage<=11?o.stage===4?[0,2,4]:[0,1,3]:o.stage===1||o.stage===2||iron?[0,1,3]:[0,1,2,3,4]
  for(const i of layout){
   const boss=(o.boss||o.scriptedLoss||wolf)&&i===3
   const front=wolf?i!==3:i<2
   // The watchtower vanguard is a real stat check. Its attributes stay
   // fixed on retry, so an already developed squad can win immediately.
   const scale=o.road?([1.04,1.15,1.24,1.35,1.82,1.92,2.03,1.58,1.68,2.05,2.1,2.21,2.22][o.stage-4]??1):(o.stage<=3?[.91,.78,.86,.92][o.stage]:1+(o.stage-4)*.032)*(o.boss?1.08:1)*(o.guided&&o.stage===8?2.225:1)
   const roadSpec=o.road&&o.stage>=4&&o.stage<=12?earlyRoadSpec[o.stage-4]:undefined
   // The cart is the armored repeating-crossbow platform. Escort and wagon
   // carry real health, attack and stage level rather than hidden burst hacks.
   const blockade=isBlockade(o)
   const durability=blockade?(i===3?3.8:front?1.05:.65):o.road&&o.stage>=13?1.93:roadSpec?roadSpec[0]:1
   const threat=blockade?2.2:o.road&&o.stage>=13?1.46:roadSpec?roadSpec[1]:1
   const hp=(boss?1670:front?922:645)*(wolf?1.72:scale)*durability*(o.scriptedLoss?7:1)
   const attack=(boss?112:front?74:80)*scale*threat*(o.scriptedLoss&&!o.guided?1.55:1)
   const leader=(boss&&(o.guided||wolf)||blockade&&i===0)?commanders[o.stage]:undefined
   const name=blockade&&i===3?'铁甲弓车':leader?cast.get(leader.role)!.fullName:boss?'赤鬼大将':iron?'赤鬼众':front?'浪人':'野伏'
   // Post order is chosen by the player. Use the tapped post's face, even
   // when the same combat difficulty was reached via a different route.
   const head=leader?.role??o.opponent
   const first=!o.boss&&!o.scriptedLoss&&!wolf&&i===0
   const escort:Role=i===0?'155':i===1?(head==='162'?'155':'162'):i===2?'171':'127'
   const archer:Role=i===2?'archer':i===4&&head!=='174'?'174':'bandit'
   const role:Role=boss?head??'boss':first&&head?head:front?escort:archer
   const enemy=this.spawn(i,-1,{name,role,
      hp:Math.round(hp),attack:Math.round(attack),period:roadSpec?(front?roadSpec[2]:roadSpec[3]):front?1.24:1.33,front},!!boss)
   if(earlyRoad(o))enemy.level=roadSpec?roadSpec[4]:22
   if(wolf)enemy.guard=takeWolf+1
   if(blockade){
    enemy.guard=5.2
    if(!front&&i!==3){
     // The flank archers start with arrows nocked.
     enemy.windup=.1
     enemy.period=1.15
    }
   }
  }
  dressEscorts(this.units.filter(u=>!u.ally))
 }
 private spawn(slot:number,hero:number,spec:Pick<Hero,'hp'|'attack'|'period'|'name'|'role'|'front'>,boss=false){
  const [x,z]=slots[slot],ally=hero>=0
  const u:Unit={...spec,hero,id:this.units.length,slot,boss,ally,max:spec.hp,x,z:ally?z:-z-.8,
   angle:ally?Math.PI:0,walking:false,damage:0,taken:0,healed:0,guard:0,
   swing:0,flash:0,death:0,...skillClock(slot,ally&&isBlockade(this.options),spec.front),next:.18+slot*.1,windup:0,target:-1,aim:0}
  this.units.push(u)
  return u
 }
 private impact(a:Unit,b:Unit,mul:number,crit:boolean,special:boolean){
  if(!b.hp)return
  const ironWall=b.guard>0&&!b.ally&&wolfRoad(this.options)
  const escort=!b.ally&&isBlockade(this.options)
  // In the opening two districts and the Area 3 roadblock, higher-level garrisons
  // punish under-leveled retainers and front-row archers take exposed damage.
  const early=earlyRoad(this.options)
  const gap=early&&!a.ally&&b.ally&&a.level&&b.level?a.level-b.level:0
  const levelPressure=gap>0?1+Math.min(1.2,gap*.13):1
  const exposed=early&&b.ally&&!b.front&&b.slot<2?1.25:1
  const base=a.attack*mul*(special?(a.ability??1):1)*(b.incoming??1)*levelPressure*exposed*(crit?1.6:1)*(ironWall?.023:escort&&b.guard>0?.18:b.guard>0?.48:1)
  const amount=Math.min(b.hp,Math.round(base*(special?a.technique??1:1)))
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
  // Each bolt already has a fixed weight. Don't advance party criticals for it.
  const escort=!a.ally&&isBlockade(this.options)
  const crit=!escort&&++this.attackCount%8===0
  if(a.front){this.impact(a,b,multiplier,crit,special);return}
  const start=this.time+delay
  this.arrows.push({from:a,to:b,start,end:start+dist(a,b)/(escort?25:20),x:a.x,z:a.z,multiplier,crit,special})
 }
 private strike(u:Unit,target:Unit){
  u.swing=.29;u.next=u.period
  const special=skillReady(u)
  u.strike={at:this.time,angle:u.angle,special,high:u.strike?!u.strike.high:u.slot%2===0,target:target.id}
  // The wagon fires three volleys under cover. While the crew reloads
  // the guard drops, leaving the convoy vulnerable to a counterattack.
  if(!u.ally&&isBlockade(this.options)){
   // Guards chasing archers past the front rank leave the cart's cover.
   if(!u.guard||u.front&&target.z>slots[0][1]+1){
    this.shoot(u,target,u.slot===3?.9:.65,false)
   }else if(u.slot===3){
    u.strike.volley=true
    this.volleys++
    u.next=this.volleys===3?10.5:1.325
    if(this.volleys===1)this.events.push({kind:'skill',unit:u,text:'连弩齐射'})
    for(const delay of cartBurst)this.shoot(u,target,.9,false,delay)
   }else{
    this.shoot(u,target,u.front?(u.slot===0?1.46:1.41):1.8,false)
   }
   return
  }
  if(!special){this.shoot(u,target,1,false);return}
  u.skill=u.cooldown
  const name=u.boss?'鬼火阵':fighter(this.options,u.hero).skill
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
    if(u.front){
     u.guard=2.4;this.shoot(u,target,2.6,true);break
    }
    const weak=foes.sort((a,b)=>a.hp-b.hp)[0]
    u.strike.angle=Math.atan2(weak.x-u.x,weak.z-u.z)
    u.strike.target=weak.id
    for(const delay of triple)this.shoot(u,weak,1.03,true,delay)
    break
   }
   case hunterId:
    for(const delay of pair)this.shoot(u,target,1.56,true,delay)
    break
   case ayaId:{
    const leader=foes.find(b=>b.boss)??target
    u.strike.angle=Math.atan2(leader.x-u.x,leader.z-u.z)
    u.strike.target=leader.id
    this.shoot(u,leader,2.5,true)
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
   const escort=!u.ally&&isBlockade(this.options)
   // Each flank has a firing lane. The archer can shoot through a gap
   // even if the other side of the front rank is still holding.
   const flank=escort&&!u.front&&u.slot!==3
   const screen=flank?this.units.find(b=>b.ally&&b.slot===(u.slot===2?0:1)):undefined
   const score=(b:Unit)=>{
    const range=dist(u,b)*(b.id===u.target?.8:1)
    if(!escort)return range
    if(b.slot>1&&b.z>slots[0][1]+1&&(!flank||screen?.hp))return range+12
    return range+(flank?Math.abs(u.x-b.x):0)
   }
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
   if(u.windup<=1e-8){u.windup=0;this.strike(u,target)}
  }else if(u.next<=0)u.windup=windup
 }
 // Both playback and skip advance this exact simulation, including delayed shots.
 private charge(u:Unit){
  ride(u,this.time)
  const foes=this.units.filter(b=>!b.ally&&b.hp)
  for(const foe of foes){
   const at=foe.boss?takeWolf:breakLine+(foe.slot%2)*.06+(foe.slot>1?.08:0)
   if(this.time+1e-6<at)continue
   foe.guard=0
   if(!u.strike||foe.boss){
    u.strike={at:this.time,angle:u.angle,special:true,high:!foe.boss,target:foe.id}
    this.events.push({unit:u,kind:'skill',text:foe.boss?'擒狼':'破阵'})
   }
   this.impact(u,foe,foe.boss?2:1,true,true)
  }
 }
 tick(){
  if(this.result!==null)return
  this.time=++this.tickCount*dt
  // The rallied townsman enters from the right alley with his spear
  // after the first exchange. Other boss fights keep their relief archer.
  const town=this.options.stage===0&&this.options.guided
  if(wolfRoad(this.options)){
   if(!this.reserve&&this.time>=rideIn){
    this.reserve=true
    const unit=this.spawn(4,arakiId,araki)
    this.events.push({unit,kind:'ally',text:'荒木甚内驰援'})
   }
  }else if(!this.options.road&&this.options.boss&&!this.reserve&&!ironPass(this.options)&&this.time>=(town?2.4:7.2)&&!this.options.scriptedLoss){
   this.reserve=true
   const ally=town
    ?this.spawn(4,1,{...heroes[1],role:'130',name:'町田辰吉',hp:830,attack:131})
    :this.spawn(4,0,{...heroes[0],name:'援军',hp:830,attack:131})
   ally.x=town?6.4:3.76;ally.z=town?1.4:7
   this.events.push({unit:ally,kind:'ally',text:town?'町众参战':'援军抵达'})
  }
  for(const u of this.units)if(u.hero===arakiId)this.charge(u);else this.act(u)
  this.arrows=this.arrows.filter(a=>{
   if(this.time<a.end)return true
   this.impact(a.from,a.to,a.multiplier,a.crit,a.special)
   return false
  })
  const allies=this.units.filter(u=>u.ally)
  if(this.options.scriptedLoss&&this.time>=5.5&&(vitality(allies)<.35||this.time>=10))this.result=false
  else if(!allies.some(a=>a.hp)||this.time>=90)this.result=false
  else if(!this.units.some(u=>!u.ally&&u.hp))this.result=!this.options.scriptedLoss
 }
 skip(){
  while(this.result===null)this.tick()
  this.events=[]
 }
}
export const step=dt
