import {ironPass,reward,type Roster,type Skirmish,type Unit} from './combat.ts'

// Keep the last field and its receipt in the same storage write as the
// experience and seal. Stage 3 is shared with drills, so wins alone cannot
// prove that the story fight has ended, or that the player closed its report.
export type IronEnding={time:number,units:Unit[],paid?:ReturnType<typeof reward>}
export function holdIronVictory(r:Roster,sim:Skirmish):IronEnding|undefined{
 if(!ironPass(sim.options)||sim.result!==true)return
 return r.ironEnding??={time:sim.time,units:sim.units}
}
export function payIronVictory(r:Roster,sim:Skirmish){
 const end=holdIronVictory(r,sim)
 if(end)return end.paid??=reward(r,sim.options,true)
}
export function restoreIronVictory(r:Roster,sim:Skirmish){
 const end=r.ironEnding
 if(!ironPass(sim.options)||!end)return
 const {units,time,paid}=end
 if(!Number.isFinite(time)||time<=0||!Array.isArray(units)||units.length!==sim.units.length||
    !units.every((u,i)=>u&&u.id===i&&u.role===sim.units[i].role&&u.ally===sim.units[i].ally&&
     [u.x,u.z,u.hp,u.damage,u.taken].every(Number.isFinite))||
    units.some(u=>!u.ally&&u.hp>0)||!units.some(u=>u.ally&&u.hp>0)||
    paid&&(!r.wins.includes(sim.options.stage)||!Number.isSafeInteger(paid.xp)||paid.seals!==undefined&&!Number.isSafeInteger(paid.seals))){
  delete r.ironEnding
  return
 }
 sim.units=units;sim.time=time;sim.result=true
 return paid?'report':'threat'
}
