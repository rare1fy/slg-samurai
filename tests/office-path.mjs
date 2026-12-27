import assert from 'node:assert/strict'
import {distance,posts} from '../src/design.ts'
import {start} from '../src/game.ts'
import {direct,EscortTrail,floor,slide,walkRoute} from '../src/path.ts'

const spawn=start().pos,door=posts.office.gate,front=posts.office.at
const passage=[13.58,16.12],cellDoor=[15.54,19.46],sideCell=[16.68,19.65]
const intake=posts.intake.gate
const close=(p,q)=>assert(distance(p,q)<1e-6,p+' missed '+q)
const checkFloor=p=>close(p,floor(...p))

// Neither floor projection nor a long pointer frame may cross the holding
// pen. The desk, the side cell grilles and the door jambs are also solid.
for(const [a,b] of [[spawn,door],[intake,front],[[3,19.46],front],[[12.5,16.12],[12.5,19.46]],
 [front,[13.58,20.7]],[[14.8,19.14],[16.6,19.14]],[[14.8,19.79],[16.6,19.79]]]){
 assert(!direct(a,b),a+' -> '+b)
 const p=[...a]
 slide(p,b[0]-p[0],b[1]-p[1],false)
 checkFloor(p)
 assert(distance(p,b)>.28)
}
assert.deepEqual(walkRoute([13.453,21.939],door),[]) // seated, no player navigation
assert(direct(door,front))
assert(direct(front,cellDoor)&&direct(cellDoor,sideCell))
assert(direct(front,sideCell))
assert(direct([13.58-.31,16.12],[13.58-.31,17.46]))
assert(direct([13.58+.31,16.12],[13.58+.31,17.46]))

function travel(a,b,dt,from){
 const lead=[...a],path=walkRoute(lead,b)
 const trail=from&&new EscortTrail()
 if(trail)trail.reset(from,lead)
 assert(path.length>=2)
 close(path[0],a)
 close(path.at(-1),b)
 for(const target of path.slice(1)){
  assert(direct(lead,target),lead+' blocked by '+target)
  const n=Math.max(1,Math.ceil(distance(lead,target)/(3.6*dt)))
  const dx=(target[0]-lead[0])/n,dz=(target[1]-lead[1])/n
  for(let j=0;j<n;j++){
   slide(lead,dx,dz,false)
   checkFloor(lead)
   if(trail){
    const back=trail.follow(lead)
    checkFloor(back)
    assert(distance(lead,back)>.9&&distance(lead,back)<1.8)
   }
  }
  close(lead,target)
 }
}
for(const dt of [1/60,1/15,.16]){
 travel(spawn,door,dt,[1.43,22.18])
 travel(passage,intake,dt,door)
 travel(front,intake,dt)
 travel(front,sideCell,dt)
 travel(sideCell,front,dt)
}
// Enter the new wing from both ends of the old playable area, including
// off-centre starts and the dead end east of the main doorway.
const places=[spawn,posts.lever.gate,posts.exit.gate,posts.fetch.gate,intake,[8.47,15.9],
 [18,16.4],passage,door,front,[12.14,19.34],cellDoor,sideCell,[17.3,20]]
for(const a of places)for(const b of places)if(a!==b)travel(a,b,1/30)
const locked=[0,-19.5]
slide(locked,0,-8,false)
close(locked,[0,-19.54])
console.log('奉行间与暂存牢房双向通行、押送、羁押室隔墙、案桌及工坊锁门通过')
