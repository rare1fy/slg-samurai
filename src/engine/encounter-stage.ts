import {buildings,points,zones,isChestOpen,mayMarch,nextPoint,campGate,horseCampAt,rescueAt} from '../campaign.ts'
import {axis,cityAt,cityWidth} from '../city-plan.ts'
import {distance,type Point} from '../design.ts'
import {inWave} from '../districtStory.ts'
import type {State} from '../game.ts'
import {current} from '../landRoute.ts'

// The town, map labels and the camera all use the same reveal. The party is
// saved at the end of the bridge. Only a live departure plays the crossing.
const start=cityAt(axis,61.5)
const mix=(a:Point,b:Point,t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const clamp=(v:number)=>Math.min(1,Math.max(0,v))
const ease=(v:number)=>{const k=clamp(v);return k*k*(3-2*k)}
const depot:Point=[-.32,43.63]
const roadShot={at:[-14.31,43.31] as Point,scale:.873}
const pasture:Point=[-6.13,40.74]
export const herdDuration=6.65
type FlagRun={s:State,area:number,from:Point,to:Point,start:number,duration:number,done:()=>void}
export class EncounterStage{
 private opened?:number
 private departure=-Infinity
 private origin=start
 private pressed=-Infinity
 private savedInnkeeper?:boolean
 private rescuedAt=-Infinity
 returning=false
 focus(i:number):Point{
  const [x,z]=points[i].at
  return i===4&&this.returning?[x-1.38,z+.09]:points[i].at
 }
 selected:number|null=null
 pressAge=0
 crossing=false
 // The exploration tap updates the ledger one frame before update() starts
 // moving the horse. A cold load already has the party at the far gate.
 enteringTower(s:State){
  return current(s)?.before==='tower'&&s.campaign.opened===2&&(this.opened===1||this.crossing)
 }
 rider:Point=[0,0]
 route?:Point
 travel=0
 flag?:FlagRun
 flagAge=-Infinity
 herd?:{s:State,start:number,done:()=>void}
 herdAge=-Infinity
 startHerd(s:State,done:()=>void){
  if(this.herd||this.flag||!s.land?.seals.includes(2))return false
  this.herd={s,start:s.clock,done}
  this.herdAge=0
  return true
 }
 raiseFlag(s:State,area:number,done:()=>void){
  const c=s.campaign
  if(this.flag||!zones[area-1]||current(s)?.kind!=='flag'||current(s)?.index!==area||
   c.cleared<area||c.moving||s.land?.seals.includes(area))return false
  const from=c.party,to=zones[area-1].at,duration=Math.max(.36,distance(from,to)/5.5)
  this.flag={s,area,from,to,start:s.clock,duration,done}
  this.flagAge=-duration
  return true
 }
 select(index:number|null,time:number){
  if(this.selected===index)return
  this.selected=index
  this.pressed=time
 }
 update(s:State){
  const c=s.campaign
  if(this.herd){
   const run=this.herd
   if(run.s!==s)this.herd=undefined
   else if((this.herdAge=s.clock-run.start)>=herdDuration){
    this.herd=undefined
    run.done()
   }
  }
  if(this.opened!==undefined&&c.opened===this.opened+1&&c.opened<=2){
   this.departure=s.clock
   this.origin=c.opened===1?start:zones[0].at
  }
  this.opened=c.opened
  const rescued=c.won.includes(4)
  if(this.savedInnkeeper===false&&rescued&&c.opened===1)this.rescuedAt=s.clock
  this.savedInnkeeper=rescued
  this.returning=rescued&&s.clock-this.rescuedAt<.43
  this.pressAge=s.clock-this.pressed
  const progress=clamp((s.clock-this.departure)*5.95/Math.max(.001,distance(this.origin,c.party)))
  this.crossing=progress<1&&c.opened>0&&!c.moving&&!this.flag
  if(!this.crossing)this.departure=-Infinity
  this.rider=this.crossing?mix(this.origin,c.party,progress):c.party
  this.route=this.crossing?c.party:c.moving?.to
  if(this.herd||s.dialogue==='pasture'||s.dialogue==='roadblock'||current(s)?.kind==='camp')this.rider=campGate
  // Never move the mount through a loaded wagon. The interaction anchor is
  // the axle, but the party halts in front of the leading horse.
  if(c.moving?.index===11){
   const halt:Point=[-11.35,43.87]
   this.rider=mix(campGate,halt,clamp((1-c.moving.left/c.moving.time)*1.49))
   this.route=c.moving.left/c.moving.time>.33?halt:undefined
  }else if(c.opened===3&&!c.won.includes(11)&&distance(c.party,points[11].at)<.01){
   this.rider=campGate
  }
  this.travel=distance(this.rider,c.moving?.from??this.origin)
  const run=this.flag
  if(!run)return
  if(run.s!==s){this.flag=undefined;return}
  this.flagAge=s.clock-run.start-run.duration
  this.rider=mix(run.from,run.to,clamp(1+this.flagAge/run.duration))
  this.route=this.flagAge<0?run.to:undefined
  this.travel=distance(this.rider,run.from)
  const to=run.area===2?campGate:run.to
  const leg=distance(run.to,to)
  if(leg&&this.flagAge>=1.06){
   const progress=clamp((this.flagAge-1.06)*5.1/leg)
   this.rider=mix(run.to,to,progress)
   this.route=progress<1?to:undefined
   this.travel+=distance(run.to,this.rider)
  }
  if(this.flagAge>=1.46+leg/5.1){
   c.party=[...to]
   this.flag=undefined
   run.done()
  }
 }
 shot(s:State,goal:Point,zoom:number):{at:Point,scale:number}|null{
  const c=s.campaign
  if(!c.opened||s.incident)return null
  if(s.dialogue==='p2-1'&&c.moving){
   const [x,z]=mix(c.party,c.moving.to,.5),offset=cityWidth*.34
   return {at:[x-offset,z+offset],scale:1}
  }
  if(c.moving?.index===10){
   // The preview card has closed. Keep both the rider and the outlaw above
   // the alternating portraits, with room for the active speaker's bubble.
   const [x,z]=mix(c.moving.from,points[10].at,.5),offset=cityWidth*.39
   return {at:[x-offset,z+offset],scale:1}
  }
  if(this.selected!==null){
   // Raise the camera aim along its projected up axis. Leave the highlighted
   // feet on the lower third and a clear slot for the anchored attack card.
   const index=this.selected
   if(index===11)return {at:[-11.94,40.82],scale:.935}
   const [x,z]=points[index].at,offset=cityWidth*(index===10?.302:.263)
   return {at:[x+offset,z-offset],scale:1}
  }
  const beat=current(s)
  if(s.dialogue==='p3-0'||c.moving?.index===11||beat?.id===118&&distance(goal,points[11].at)<.01&&zoom<=1)
   return roadShot
  if(this.flag?.area===2){
   const k=ease((this.flagAge-.82)/1.45)
   return {at:mix(this.flag.to,campGate,k),scale:1.24-k*.17}
  }
  if(this.herd){
   const k=ease((this.herdAge-.79)/2.18)-ease((this.herdAge-4.04)/1.52)
   return {at:mix(depot,pasture,k),scale:1.1-.147*k}
  }
  if(s.land?.seals.includes(2)&&c.opened===2){
   if(s.dialogue==='roadblock')return s.line===0?{at:depot,scale:1.1}:roadShot
   if(s.dialogue==='pasture'){
    const k=s.line<2?0:s.line===2?ease((s.lineTime-.22)/.88):1
    return {at:mix(campGate,[-2.4,43.43],k),scale:1.07+.09*k}
   }
   if(beat?.kind==='camp'||beat?.before==='pasture'){
    if(horseCampAt.some(a=>distance(a,goal)<.01)||beat.at&&distance(goal,beat.at)<.01)
     return {at:depot,scale:1.1}
   }
  }
  if(beat?.kind==='flag'&&beat.at&&!s.dialogue&&
    (this.flag||distance(goal,beat.at)<.01))return {at:beat.at,scale:1.22}
  if(c.moving&&s.dialogue&&c.opened>=4&&c.opened<=5){
   const [x,z]=c.moving.to,offset=cityWidth*.14
   return {at:[x-offset,z+offset],scale:1}
  }
  if(!c.moving&&s.dialogue&&c.opened>=4&&c.opened<=5){
   const focus:Record<string,Point>={
    surrender:points[19].at,'b4-3':rescueAt,alliance:buildings[24].at,
    fences:zones[3].at,downstream:zones[3].at,'b5-4':buildings[25].at
   }
   const at=focus[s.dialogue]
   if(at){
    const offset=cityWidth*.14
    return {at:[at[0]-offset,at[1]+offset],scale:1}
   }
  }
  if(s.dialogue){
   if(c.moving&&points[c.moving.index]?.area>=6&&s.dialogue==='p'+points[c.moving.index].label){
    const [x,z]=points[c.moving.index].at,offset=cityWidth*.2
    return {at:[x-offset,z+offset],scale:1}
   }
   const post=/^b(\d+)-/.exec(s.dialogue),postArea=post?Number(post[1]):0
   if(postArea>=6){
    const landmark=buildings.find(b=>b.area===postArea)
    if(landmark){
     const [x,z]=landmark.at,offset=cityWidth*.18
     return {at:[x-offset,z+offset],scale:1}
    }
   }
  }
  if(c.moving||this.crossing||this.returning||s.dialogue==='guide')return {at:this.rider,scale:1}
  if(c.opened===2&&(s.dialogue==='tower'||beat?.kind==='bounty'&&beat.before==='tower'))
   return {at:[-5.07,42.92],scale:1.32}
  if(!beat||beat.kind!=='battle'||s.dialogue||beat.index===undefined)return null
  // Reframe automatic battle goals only. Keep manual panning free.
  if(zoom<.85||zoom>.92||!points.some(p=>distance(p.at,goal)<.01))return null
  if(c.opened===1&&!c.won.length)return {at:[-4.22,29.96],scale:1.04}
  if(c.opened===2&&!c.won.some(i=>points[i].area===2))return {at:[-5.07,42.92],scale:1.32}
  if(beat.index===10)return {at:[-5.7,43.8],scale:1.21}
  if(c.opened===1||c.opened===2){
   // At either end of the open patrol groups, centring the rider clips the other
   // touch target. Pan just enough along screen X to keep the group in frame.
   // The rider and the location of every selectable target stay unchanged.
   const [x,z]=this.rider,span=cityWidth*1.04*.38
   let left=0,right=0
   for(let i=0;i<points.length;i++){
    if(points[i].area!==c.opened||!encounterState(s,i,this))continue
    const [u,v]=points[i].at
    const delta=(u-x+v-z)*Math.SQRT1_2
    left=Math.min(left,delta);right=Math.max(right,delta)
   }
   const pan=(Math.min(0,left+span)+Math.max(0,right-span))*Math.SQRT1_2
   return {at:[x+pan,z+pan],scale:1.04}
  }
  if(c.won.some(i=>points[i].area===c.opened)){
   if(c.opened>=6){
    const [x,z]=this.rider,span=cityWidth*1.04*.3
    let left=0,right=0
    for(let i=0;i<points.length;i++){
     if(points[i].area!==c.opened||!encounterState(s,i,this))continue
     const [u,v]=points[i].at
     const delta=(u-x+v-z)*Math.SQRT1_2
     left=Math.min(left,delta);right=Math.max(right,delta)
    }
    const pan=(Math.min(0,left+span)+Math.max(0,right-span))*Math.SQRT1_2
    return {at:[x+pan,z+pan],scale:1.04}
   }
   return {at:this.rider,scale:1.04}
  }
  return null
 }
}

// The hostage stays visible while the outlying patrols are being cleared.
// Non-interactive people, loot and actual fights use distinct map cues.
export function encounterState(s:State,i:number,stage?:EncounterStage){
 const p=points[i],c=s.campaign
 if(stage?.returning&&i===4)return 'rescue'
 if(p.area>c.opened||c.won.includes(i))return null
 if(p.kind==='chest')return !stage?.herd&&!s.land?.herdPending&&s.dialogue!=='pasture'&&s.dialogue!=='roadblock'&&s.dialogue!=='p3-0'&&current(s)?.kind!=='camp'&&isChestOpen(c,i)?'cache':null
 if(p.label==='2-4')return mayMarch(s,i)&&nextPoint(c)===i?'rescue':'surrounded'
 if(p.area===1){
  if(p.label==='1-4')return inWave(c,p)&&nextPoint(c)===i&&mayMarch(s,i)?'rescue':'surrounded'
  if(stage?.crossing||s.dialogue==='guide'||current(s)?.kind==='bounty')return null
 }else if(!inWave(c,p))return null
 if(p.area===2&&p.kind==='battle'&&!c.waitingWave)return 'fight'
 return mayMarch(s,i)&&(s.land?.active||i===nextPoint(c))?'fight':'watch'
}
