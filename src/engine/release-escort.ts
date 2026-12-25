import {along,distance,posts,type Point} from '../design.ts'
import {floor} from '../path.ts'
import type {State} from '../game.ts'
import type {Person} from './people.ts'

// Use the north end of the waiting bench and the left of the release pad.
// The middle of the aisle and the player's hiring spot stay clear.
const seat=posts.bench.gate[1]-1.316
const route:Point[]=[[-.76,seat],[1,seat],[1,8.85],[.62,9.43],
 [-3.86,9.64],[posts.exit.gate[0]-1.62,10.1],[posts.exit.gate[0]-1.62,11.1]]
const length=route.slice(1).reduce((sum,p,i)=>sum+distance(p,route[i]),0)
const gap=distance(route[0],route[1])
const at=(d:number)=>along(route,Math.min(1,d/length))
const unit=(x:number)=>Math.max(0,Math.min(1,x))

function giveWay([x,z]:Point,[px,pz]:Point):Point{
 // Pass on the other side of the aisle, then round the corner into the hall.
 if(x>.5&&px>0&&px<2){
  const lane=px<=.54?Math.max(1,px+.84):Math.min(1,px-.9)
  const weight=unit((2.6-Math.abs(z-pz))/1.7)*unit((z-seat)/1.05)*unit((x-.5)*2)
  x+=(lane-x)*weight
 }
 if(z>8.85&&pz>8&&pz<11){
  const lane=pz<9.75?Math.max(z,pz+.88):Math.min(z,pz-.88)
  z+=(lane-z)*unit((2.1-Math.abs(x-px))/1.2)*unit((z-8.85)/.58)*unit((11.1-z)/1.3)
 }
 return floor(x,z)
}

// One visible hand-off between the two hires. It never stamps papers,
// advances the quest, awards a worker or runs another income timer.
export function releaseEscort(s:State,escort:Person,prisoner:Person,t:number,afterTalk:number){
 const working=s.step===31
 const elapsed=working&&!s.dialogue?afterTalk:0
 const walk=Math.min(length-gap,Math.max(0,elapsed-.55)*3.65)
 const moving=walk>0&&walk<length-gap
 function lead(a:Person,d:number){
  const p=at(d),before=at(d-.3),after=at(d+.3)
  let yaw=Math.atan2(after[0]-before[0],after[1]-before[1])
  if(!walk&&a===escort)yaw=-Math.PI/2
  const [x,z]=giveWay(p,s.pos)
  a.root.visible=true
  a.pose(x,z,yaw,t,moving?1:0,0,.06,'idle',walk)
 }
 lead(escort,walk+gap)
 prisoner.root.visible=working
 if(!working)return
 if(elapsed<.55){
  const u=elapsed/.55
  prisoner.pose(-1.404+.644*u,seat,Math.PI/2,t,0,0,.034+.026*u)
  prisoner.plant(.31-.23*u,-.21+.13*u,.569+.164*u,0,.018)
 }else lead(prisoner,walk)
 prisoner.bound()
}
