import {attackType,type Skirmish} from './combat.ts'

// Keep one lead gesture and one contact per rendered frame. The time gates
// use real milliseconds, even when multiple simulation ticks run at 2x.
const priority={
 slash:1,bow:2,spear:3,skillRush:4,katana:5,fall:6,heal:7,boss:8,assist:9,
 impact:1,arrowHit:2,armorHit:3,block:4,crit:5,bomb:6
}
type Cue=keyof typeof priority
const prefer=(prev:Cue|undefined,cue:Cue)=>prev&&priority[prev]>=priority[cue]?prev:cue

export class BattleSounds{
 private motionAt=-Infinity
 private hitAt=-Infinity
 frame(sim:Skirmish,previous:number,now:number,play:(cue:Cue,gain?:number,cooldownMs?:number)=>void){
  if(sim.time<=previous)return
  let motion:Cue|undefined,hit:Cue|undefined
  for(const u of sim.units){
   if(!u.strike||u.strike.at<=previous)continue
   if(u.front)motion=prefer(motion,attackType(u)==='spear'?'spear':u.strike.special?'katana':'slash')
   else if(u.strike.special)motion=prefer(motion,u.boss?'boss':'skillRush')
  }
  // Volley arrows have distinct release times. A projectile already in
  // flight must not replay its launch when a cut-in is dismissed.
  let cartShot=false
  for(const arrow of sim.arrows){
   if(arrow.start<=previous||arrow.start>sim.time)continue
   if(sim.options.road&&sim.options.stage===13&&!arrow.from.ally&&arrow.from.slot===3)cartShot=true
   motion=prefer(motion,attackType(arrow.from)==='arrow'?'bow':'slash')
  }
  for(const {kind,unit,impact} of sim.events){
   if(kind==='ally')motion=prefer(motion,'assist')
   if(kind==='heal')motion=prefer(motion,'heal')
   if(!impact)continue
   if(unit.death===impact.at)motion=prefer(motion,'fall')
   hit=prefer(hit,impact.blocked?'block':impact.attack==='bomb'?'bomb':
    impact.heavy?'crit':impact.attack==='arrow'?'arrowHit':unit.front?'armorHit':'impact')
  }
  // A rare boss cast, heal or reinforcement can break through a volley.
  // The common shots and strikes still share the same budget at 1x and 2x.
  // Only the wagon's 105 ms sequence needs shorter spacing at both gates.
  // Keep the one-gesture budget and let louder hits or falls take priority.
  // A regular archer can release 50 ms before the wagon on its second pass.
  if(cartShot&&motion==='bow'&&now-this.motionAt>=40){
   play('bow',.2,40);this.motionAt=now
  }else if(motion&&now-this.motionAt>=(priority[motion]>=7?0:priority[motion]>=4?70:170)){
   play(motion);this.motionAt=now
  }
  if(hit&&now-this.hitAt>=(priority[hit]>=4?70:125)){
   play(hit);this.hitAt=now
  }
 }
}
