import assert from 'node:assert/strict'
import {start} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'
import {cashDesk,cabinet,patient} from '../src/station.ts'
import {posts,story} from '../src/design.ts'
import {dojoDoor,dojoRack,dojoPads} from '../src/dojo.ts'
import {officeEntry,officeStart,recordSeat,hirePad} from '../src/report-office.ts'
import {toStation,fromStation,stationOrigin,walkStation} from '../src/station-floor.ts'

const s=start()
const near=(p,q)=>assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-5,p+' did not reach '+q)
let steps=0
function walk(p,...route){
 for(const q of route){
  const n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.137))
  const dx=(q[0]-p[0])/n,dz=(q[1]-p[1])/n
  for(let i=0;i<n;i++){
   const [x,z]=p
   walkStation(s,p,dx,dz)
   assert.ok(Math.hypot(x-p[0],z-p[1])<=Math.hypot(dx,dz)+1e-6,'unexpected position reset')
   steps++
  }
  near(p,q)
 }
}

// The early game keeps the original six-cell floor and the office in the east.
const first=[0,21.58]
walk(first,[0,16.12],[13.58,16.12],posts.office.gate,[13.58,16.12],[0,16.12],posts.gate.gate)
walkStation(s,first,0,5)
assert.ok(first[1]<=22.18)
assert.deepEqual(stationOrigin('report'),[31.6,-14.78])
for(const hall of ['dojo','clinic','office','report','east','west','blackwall',undefined]){
 const here=[1.65,-.9],point=toStation(here,hall)
 near(fromStation(point,hall),here)
 near(toStation([0,0],hall),stationOrigin(hall))
 assert.notEqual(point,here)
}
s.step=story.length
const demo=[0,-10.86]
walk(demo,[10.86,-10.86],[18.95,-10.86],[12.95,-10.86],[12.95,-14.86])
walkStation(s,demo,-5,0)
assert.ok(demo[0]>=10.73,'walked through the side wall of the teaching room')
walk(demo,[12.95,-14.86],[12.95,-10.86],[0,-10.86])
openStory(s)
assert.ok(s.land)
const stage=id=>{s.land.cursor=beats.findIndex(b=>b.id===id);assert.ok(s.land.cursor>=0)}
stage(44)
const access=[8,-10.86]
walkStation(s,access,13,0)
assert.ok(access[0]<9.2)
s.land.done.push(44)
walk(access,[15.95,-10.86],[15.95,-26.11],[15.95,-10.86])
const early=[0,16.12]
walkStation(s,early,-19,0)
assert.ok(early[0]>=-8.64,'crossed the old west wall')
walk(early,[0,16.12],[0,11.35],cashDesk,[0,11.35],[0,21.7])
walkStation(s,early,0,9)
assert.ok(early[1]<=22.18,'walked around the closed office')
const closed=()=>{
 const p=[19.52,-10.86]
 walkStation(s,p,21,0)
 assert.ok(p[0]>21.2&&p[0]<21.27,'unbuilt east passage')
}
closed()
stage(59)
const desk=p=>toStation(p,'office')
const office=[0,17.7]
s.scene='room';s.land.hall='office'
walk(office,[0,21.6],[desk(officeEntry)[0],21.6],desk(officeEntry))
walk(office,desk([.43,4.13]),desk([0,4.13]),desk(officeStart))
s.land.done.push(59)
walk(office,desk([0,4.13]),desk([3.61,4.13]),desk([3.61,1.58]),desk(recordSeat))
walk(office,desk([3.25,4.28]),desk([-1.84,4.28]),desk(hirePad(0)),desk(hirePad(1)))
const obstacle=desk([0,1.58])
walkStation(s,obstacle,6,0)
assert.ok(fromStation(obstacle,'office')[0]<1)

// Begin with the outer prison handoff. Only the subsequent report opens
// the approach, independently of the money paid for the clinic itself.
const ward=p=>toStation(p,'clinic')
const medDoor=ward([0,4.23])
stage(64)
closed()
s.land.cursor=beats.findIndex(b=>b.id===64&&b.transfer==='report')
const report=toStation(beats[s.land.cursor].at,'report')
walk(access,[31.6,-10.86],report)
s.land.cursor++
walk(access,[31.6,-10.86],medDoor,[19.52,-10.86])
stage(102)
const payment=structuredClone(s.deposit)
s.deposit.paid.coin=250
walk(access,medDoor)
walkStation(s,access,0,-5)
assert.ok(fromStation(access,'clinic')[1]>=3.53)
walk(access,medDoor,[19.52,-10.86])
assert.equal(s.deposit.paid.coin,250)
s.deposit=payment
s.land.hall='clinic'
stage(65)
walk(access,medDoor)
s.land.done.push(102)
s.scene='prison'
walk(access,medDoor,ward([-3.6,4.23]),ward(cabinet),ward(patient),ward([-3.6,4.23]))
s.land.done.push(66,93)
walk(access,[19.52,-10.86],[19.52,-26.11],[19.52,-10.86],[0,-10.86])
for(const key of ['cell5','cell3','cell']){
 const [x,z]=posts[key].gate
 walk(access,[0,z],[x,z],[-x,z],[0,z])
}
walk(access,[0,11.35],cashDesk)
stage(112)
const training=p=>toStation(p,'dojo')
const before=structuredClone(s)
const p=[1.29,25.96]
walk(p,[0,25.96],[0,21.6],[-7.95,21.6],[-7.95,10.55],[-13.093,10.55],training(dojoDoor))
walkStation(s,p,0,-8)
assert.ok(p[1]>=8.28,'closed training door')
assert.deepEqual(s,before)
s.land.done.push(112)
stage(113)
walk(p,training([0,-.9]),training(dojoRack),training(dojoPads[0]))
walkStation(s,p,-6,0)
assert.ok(fromStation(p,'dojo')[0]> -2.06,'crossed a cutting stand')
walk(p,training([0,-.9]),training(dojoDoor),[-13.093,10.55],[0,10.55],[0,11.35],cashDesk)
walk(p,[0,11.35],[0,-10.86],medDoor,[0,-10.86],[0,21.6],[-13.093,21.6],[-13.093,25.96],[0,25.96],[0,21.6])
console.log('Station floor verified',steps,'steps from entrances to desks, dojo, cash, cells, annex and clinic')
