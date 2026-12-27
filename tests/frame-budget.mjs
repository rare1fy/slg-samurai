import assert from 'node:assert/strict'
import {SceneBudget,frameGate} from '../src/engine/frame-budget.ts'

// A 90 Hz display alternates 1/2 refreshes. Rounding each deadline to a
// refresh instead would accidentally cap active play at 45 Hz.
for(const refresh of [60,90,120,144]){
 const gate=frameGate(true)
 for(const [second,idle] of [false,true,false].entries()){
  let accepted=0
  for(let i=0;i<refresh;i++)accepted+=+gate(1000*(second+i/refresh),idle)
  assert.equal(accepted,idle?30:60,'frame gate at '+refresh+' Hz')
 }
 assert.ok(gate(30000),'resume')
}
const desktop=frameGate(false)
for(let i=0;i<200;i++)assert.ok(desktop(i,true))

const budget=new SceneBudget()
const r={
 domElement:{width:0,height:0},
 getPixelRatio:()=>3,
 setSize(w,h,css){
  assert.equal(css,false)
  this.domElement.width=Math.round(w*3)
  this.domElement.height=Math.round(h*3)
 }
}
function checkSize(width){
 budget.fit(r)
 const {width:w,height:h}=r.domElement
 assert.equal(w,width)
 assert.ok(Math.abs(w*budget.height/budget.width-h)<1)
}
budget.width=390;budget.height=844
let now=1000
function frames(n,ms,idle=false){
 for(let i=0;i<n;i++)budget.sample(now+=ms,idle)
}
checkSize(720)
frames(1,650);frames(120,16);checkSize(720)
frames(400,34,true);checkSize(720)
frames(64,25);checkSize(612)
frames(64,25);checkSize(504)
frames(300,16);checkSize(504)
frames(100,16);checkSize(612)
frames(400,16);checkSize(720)
frames(1,320);frames(100,16);checkSize(720)
frames(20,220);checkSize(612)
frames(1,1900);frames(400,16);checkSize(720)
budget.width=115;budget.height=140;checkSize(345)
budget.width=390;budget.height=1100
budget.fit(r)
assert.ok(r.domElement.width*r.domElement.height<=2.2*720**2+1500)
console.log('Mobile frame pacing, idle, sustained load, recovery and canvas size passed.')
