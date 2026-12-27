import assert from 'node:assert/strict'
import {distance} from '../src/design.ts'
import {direct,floor} from '../src/path.ts'
import {officeGuide} from '../src/engine/office-guide.ts'
import {shotFocus} from '../src/timeline.ts'

// The elder uses the north aisle; neither the side-cell grille nor the
// holding pen can serve as a short cut to the office during the handoff.
for(const fps of [15,30,60,120]){
 const dt=1/fps,guide=officeGuide()
 const s={step:0,pos:[0,21.58],dialogue:'0'}
 assert.equal(guide(s,dt,true),undefined)
 s.dialogue=''
 let p=[-1.45,21.02]
 for(let j=0;j<8*fps;j++){
  const next=guide(s,dt,false)
  assert.ok(direct(p,next.at),p+' through obstacle to '+next.at)
  assert.ok(distance(next.at,floor(...next.at))<1e-6)
  assert.ok(distance(next.at,p)<=dt*3.28+1e-6)
  p=next.at
 }
 s.step=1;s.pos=[13.58,16.12];s.dialogue='1'
 const handoff=guide(s,dt,false)
 assert.deepEqual(handoff.at,p)
 assert.deepEqual(handoff.face,s.pos)
 assert.deepEqual(officeGuide()(s,dt,true),handoff)
 s.dialogue=''
 for(const goal of [7.4,11.6,2.9]){
  while(Math.abs(s.pos[0]-goal)>1e-6){
   s.pos[0]+=Math.max(-3.6*dt,Math.min(3.6*dt,goal-s.pos[0]))
   const next=guide(s,dt,false)
   assert.ok(distance(next.at,p)<=3.6*dt+1e-6)
   assert.ok(distance(next.at,s.pos)>1.8)
   assert.ok(direct(p,next.at))
   p=next.at
  }
  assert.equal(guide(s,dt,false).walking,false)
  assert.ok(distance(officeGuide()(s,dt,true).at,p)<1e-6)
 }
 s.step=2;s.pos=[0,21.68];s.dialogue='2'
 const onDuty=guide(s,dt,false)
 assert.ok(distance(onDuty.at,s.pos)<2.5)
 s.step=3;s.pos=[2.2,21.68];s.dialogue='3'
 assert.deepEqual(guide(s,dt,false).at,onDuty.at)
 for(const i of [3,7]){
  s.step=i;s.pos=[2.2,21.68];s.dialogue=String(i)
  let prev=guide(s,dt,false)
  s.dialogue=''
  for(let j=0;j<6*fps;j++){
   const next=guide(s,dt,false)
   assert.ok(direct(prev.at,next.at))
   assert.ok(distance(prev.at,next.at)<=dt*3.6+1e-6)
   prev=next
  }
  s.step=i+1;s.dialogue=String(i+1);s.pos=[i===3?-.7:.7,5.24];s.leg=0
  const cell=guide(s,dt,false)
  assert.deepEqual(cell.at,prev.at)
  assert.ok(distance(s.pos,cell.at)>1.4&&distance(s.pos,cell.at)<3)
  assert.deepEqual(officeGuide()(s,dt,true),cell)
  s.dialogue=''
  for(let j=0;j<4*fps;j++){
   s.pos[1]=Math.min(16.12,s.pos[1]+3.6*dt)
   const next=guide(s,dt,false)
   assert.ok(distance(prev.at,next.at)<=dt*3.6+1e-6)
   assert.ok(distance(s.pos,next.at)>1.6)
   prev=next
  }
  s.leg=1
  for(let j=0;j<3*fps;j++)guide(s,dt,false)
  if(i===7)assert.equal(guide(s,dt,false),undefined)
  else{
   s.step=6;s.dialogue='6';s.pos=[-.2,16.72]
   const response=guide(s,dt,false)
   assert.ok(distance(s.pos,response.at)<3)
   s.dialogue=''
   for(let j=0;j<2*fps;j++)guide(s,dt,false)
   assert.deepEqual(guide(s,dt,false).at,onDuty.at)
  }
 }
}
// The officer returns to the same group after the pen cut, at either
// edge of the player's allowed approach from the aisle.
for(const pos of [[-.3,16.98],[.07,17.7],[1.2,15.55]]){
 const scene={pos,step:5,dialogue:'6',line:3,beatTime:5}
 const group=shotFocus(scene)
 const cut=beatTime=>shotFocus({...scene,step:6,line:4,beatTime})
 assert.deepEqual(cut(0),group)
 assert.ok(distance(cut(.8),[6.7,20.65])<1e-6)
 assert.deepEqual(cut(2),group)
}
console.log('Office guide route, stops, reversals, restored poses and release at 15–120 Hz passed')
