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
const ease=(x:number)=>unit(x)**2*(3-2*unit(x))
const detours=new WeakMap<Person,{time:number,dx:number,dz:number}>()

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
  // Turn into the actual sidestep rather than dragging the shoes sideways
  // while looking along the original straight aisle.
  const p=at(d),before=giveWay(at(d-.36),s.pos),after=giveWay(at(d+.36),s.pos)
  let yaw=Math.atan2(after[0]-before[0],after[1]-before[1])
  if(!walk&&a===escort)yaw=-Math.PI/2+(yaw+Math.PI/2)*ease((elapsed-.06)/.49)
  const desired=giveWay(p,s.pos)
  let dx=desired[0]-p[0],dz=desired[1]-p[1]
  // The player can cross the lane centre while the two men are alongside.
  // Limit the sidestep independently from forward travel, even if the
  // preferred side changes by the full width of the aisle in a single tick.
  const last=detours.get(a),dt=last?elapsed-last.time:0
  if(last&&dt>=0&&dt<.2&&moving){
   const k=unit(dt*4/Math.max(.00001,Math.hypot(dx-last.dx,dz-last.dz)))
   dx=last.dx+(dx-last.dx)*k;dz=last.dz+(dz-last.dz)*k
  }
  detours.set(a,{time:elapsed,dx,dz})
  const [x,z]=floor(p[0]+dx,p[1]+dz)
  a.root.visible=true
  a.pose(x,z,yaw,t,moving?1:0,0,.06,'idle',walk)
 }
 lead(escort,walk+gap)
 prisoner.root.visible=working
 if(!working)return
 if(elapsed<.55){
  const rise=ease(elapsed/.42),step=ease((elapsed-.14)/.41)
  prisoner.pose(-1.404+.644*step,seat,Math.PI/2,t,step>0?.62:0,0,.034+.026*rise,'idle',.644*step)
  prisoner.plant(.31-.23*step,.29-.37*step,.569+.164*rise,0,.018)
 }else lead(prisoner,walk)
 prisoner.bound()
}
