// node tests/prison-routes.mjs
import assert from 'node:assert/strict'
import {cells,distance,posts} from '../src/design.ts'
import {escortPositions,hearings,toRelease,releaseWindow,releaseWatch} from '../src/engine/prison-routes.ts'

let frames=0,minGap=Infinity,maxStep=0
const players=[[14,-7],[0,0],[1,5.24],[-1,5.24],[.91,-2.46],[0,-5.24],posts.exit.gate,[-2.993,11.222]]
function sample(route,seconds,guardEnd,prisonerEnd){
 const cross=escortPositions(route,.45,[14,-7]).guard.position[1]
 for(const at of [...players,null]){
  const passing={side:0}
  let previous
  for(let i=0;i<=seconds*120;i++){
   const player=at??[Math.max(-1.16,Math.min(1.16,(i/120-seconds*.45)*4)),cross]
   const p=escortPositions(route,i/(seconds*120),player,passing)
   const gap=distance(p.guard.position,p.inmate.position)
   minGap=Math.min(minGap,gap)
   assert.ok(gap>.87,'Overlap at '+i+' '+JSON.stringify(p))
   for(const id of ['guard','inmate']){
    const {position:[x,z],yaw,traveled}=p[id]
    assert(Number.isFinite(yaw))
    if(previous){
     maxStep=Math.max(maxStep,distance([x,z],previous[id].position))
     assert(traveled>=previous[id].traveled-1e-6)
    }
    if(z>=-8.14&&z<=8.14)assert(Math.abs(x)<=1.16,'Hit a cell jamb')
    if(Math.abs(z+13.874)<.29){
     const dx=Math.abs(x)
     assert(dx<1.45||Math.abs(dx-6.501)<.66,'Hit a hearing-room grille')
    }
    if(Math.abs(z+20.793)<.34)assert(Math.abs(x)<1.14)
    if(route===toRelease&&player[0]<-2.9)assert(distance([x,z],player)>.85,'Blocked release pad')
   }
   previous=p
   frames++
  }
  assert(distance(previous.guard.position,guardEnd)<1e-6)
  assert(distance(previous.inmate.position,prisonerEnd)<1e-6)
 }
}
for(const h of hearings){
 for(const [i,key] of cells.entries()){
  const [x,z]=posts[key].at
  const p=escortPositions(h.entries[i],0,players[0])
  assert(distance(p.guard.position,[Math.sign(x)*1.13,z-.87])<1e-6)
  assert(distance(p.inmate.position,[-.46,z])<1e-6)
  sample(h.entries[i],3.8,h.post,h.chair)
 }
 sample(h.workshop,4,[.48,-22.53],[.48,-21.55])
 sample(h.waiting,4,[.48,-18.61],[.48,-17.63])
}
sample(toRelease,6.2,releaseWatch,releaseWindow)
assert(maxStep<.12)
console.log({frames,minGap,maxStep})
