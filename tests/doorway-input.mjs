import assert from 'node:assert/strict'
import {slide,slidePlayer,floor} from '../src/path.ts'
const blocked=[-.84,-13.025]
const guard=blocked.slice()
slide(guard,-.48,0,true)
assert.deepEqual(guard,blocked,'NPC motion must stay on its planned route')
for(const fps of [15,30,60,120]){
 for(const [x,z,sign] of [[-.84,-13.025,-1],[1.48,-13.025,1],[-1.16,-8.73,-1],[1.16,-8.73,1]]){
  const p=[x,z],step=3.6/fps
  for(let n=0;n<fps;n++){
   const before=p.slice()
   slidePlayer(p,step*sign,0,true)
   assert.ok(Math.hypot(p[0]-before[0],p[1]-before[1])<=step+1e-6)
   assert.deepEqual(floor(...p,true),p)
  }
  assert.ok((p[0]-x)*sign>3.4,'held input should round the corner at '+fps+' Hz')
 }
 const wall=[-.84,-13.25],away=[-.84,-13.03],idle=blocked.slice()
 for(let i=0;i<fps;i++){
  slidePlayer(wall,-3.6/fps,0,true)
  slidePlayer(away,-3.6/fps,-.18/fps,true)
  slidePlayer(idle,0,0,true)
 }
 assert.deepEqual(wall,[-.84,-13.25])
 assert.ok(away[1]<-13.20&&away[0]===-.84)
 assert.deepEqual(idle,blocked)
}
const locked=[-.84,-19.54]
slidePlayer(locked,-.5,0,false)
assert.deepEqual(locked,[-.84,-19.54])
console.log('Doorway input passed at 15/30/60/120 Hz. Wall, NPC, idle and locked passage unchanged.')
