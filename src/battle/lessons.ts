import {roadLesson} from './road.ts'
import {cost,ironPass,strengthen,type Challenge,type Roster} from './combat.ts'

// Derive each prompt from the saved lineup and actual levels. A reload
// between the two lessons at the inn cannot charge for the first one again.
export function quickDeploy(r:Roster,o:Challenge){
 if(!o.guided||r.wins.includes(o.stage))return false
 if(o.road)return o.stage===8&&!r.slots.includes(4)||o.stage===12&&!r.slots.includes(153)
 if(ironPass(o))return !r.lessons?.ironDeployed
 return o.stage===2?!r.lessons?.farmDeployed:o.stage===4&&!r.lessons?.deployed
}

// The farm prompt acknowledges the button press, even with a full lineup.
// It must never satisfy the later inn lesson.
export function confirmDeployment(r:Roster,o:Challenge){
 if(!quickDeploy(r,o))return
 const done=r.lessons??={}
 if(o.stage===2)done.farmDeployed=true
 else if(ironPass(o))done.ironDeployed=true
 else done.deployed=true
}

export function formationRules(r:Roster,o:Challenge,owned:number[]){
 const opening=!!o.guided&&(o.stage===1||o.stage===2)
 const deployed=r.slots.filter(id=>id>=0).length
 const required=Math.min(r.slots.length,owned.length)
 const missing=deployed<required
 const deployFirst=quickDeploy(r,o),next=lesson(r,o)
 const guided=deployFirst||!!next
 const ready=!guided&&deployed>0&&(opening||!o.guided||!missing)
 return {opening,missing,deployFirst,next,guided,ready}
}

export function lesson(r:Roster,o:Challenge){
 if(!o.guided||r.wins.includes(o.stage)||quickDeploy(r,o))return
 if(o.road)return roadLesson(r,o)
 // The last stretch spans eight districts. Reuse the dojo after each
 // pair of districts, spending the same XP available to manual training.
 const target=o.stage<19?0:Math.min(12,6+2*Math.floor((o.stage-19)/8))
 const steps=target?[1,4,3,2,5].map(id=>({id,level:target})):o.stage===4?[{id:1,level:5}]:
  o.stage===7?[{id:4,level:5},{id:3,level:5}]:
  o.stage===8&&r.lessons?.rematch?[r.lessons.rematch]:[]
 const next=steps.find(({id,level})=>r.levels[id]<level)
 if(!next)return
 let tuition=0
 for(let lv=r.levels[next.id];lv<next.level;lv++)tuition+=cost(lv)
 return {...next,tuition,subsidy:Math.max(0,tuition-r.experience)}
}

export function takeLesson(r:Roster,o:Challenge,id:number){
 const q=lesson(r,o)
 if(!q||id!==q.id)return false
 // Only the required lesson gets a subsidy. Never leave spendable XP
 // in the account if a player backs out, retries or reloads the battle.
 r.experience+=q.subsidy
 for(let lv=r.levels[id];lv<q.level;lv++)strengthen(r,id,false)
 if(o.stage===8&&r.lessons)delete r.lessons.rematch
 return true
}
