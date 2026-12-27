import assert from 'node:assert/strict'
import {start} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'
import {distance,story} from '../src/design.ts'
import {cashDesk,cabinet,patient,doorCoins} from '../src/station.ts'
import {dojoDoor,dojoRack,dojoPads} from '../src/dojo.ts'
import {officeStart,recordSeat,hirePad} from '../src/report-office.ts'
import {stationFrame,toStation,walkStation} from '../src/station-floor.ts'
import {stationPath} from '../src/station-guide.ts'

const s=start()
s.step=story.length
openStory(s)
const stage=id=>{s.land.cursor=beats.findIndex(b=>b.id===id);assert.ok(s.land.cursor>=0)}
const office=p=>toStation(p,'office'),dojo=p=>toStation(p,'dojo'),ward=p=>toStation(p,'clinic')
const gate=[1.51,30.68],door=dojo(dojoDoor),rack=dojo(dojoRack),pad=dojo(dojoPads[0]),drug=ward(cabinet)
const annex=[19.52,-26.11],checkout=[2.54,18.73]
let steps=0,count=0
function check(a,b,inspect=()=>{}){
 const start=[...a],end=[...b],path=stationPath(s,a,b)
 assert.ok(path.length>=2,'missing route '+a+' to '+b)
 assert.deepEqual(path[0],start)
 assert.deepEqual(path.at(-1),end)
 const p=[...a]
 for(const q of path.slice(1)){
  const n=Math.max(1,Math.ceil(distance(p,q)/.091))
  // Reproduce small stick motions at a different interval from the search.
  const dx=(q[0]-p[0])*.999999999/n,dz=(q[1]-p[1])*.999999999/n
  for(let j=0;j<n;j++){
   walkStation(s,p,dx,dz)
   inspect(p)
   steps++
  }
  assert.ok(distance(p,q)<1e-5,'wall before '+q+' at '+p+' on '+JSON.stringify(path))
 }
 assert.deepEqual(a,start);assert.deepEqual(b,end)
 count++
 return path
}
function both(a,b){check(a,b);check(b,a)}
const closed=(a,b)=>assert.deepEqual(stationPath(s,a,b),[])
stage(44)
closed(cashDesk,annex)
s.land.done.push(44)
both(cashDesk,annex)
closed(checkout,office(officeStart))
stage(59)
s.scene='room';s.land.hall='office'
both(checkout,office(officeStart))
s.land.done.push(59)
both(office(recordSeat),office(hirePad(0)))
both(office(hirePad(1)),cashDesk)
stage(64)
const report=beats.find(b=>b.id===64&&b.transfer==='report')
const reportPad=toStation(report.at,'report')
closed(cashDesk,reportPad)
s.land.cursor=beats.indexOf(report)
both(cashDesk,reportPad)
stage(102)
both(annex,ward([0,4.23]))
closed(annex,drug)
s.land.done.push(102)
both(annex,drug)
both(ward(patient),drug)
stage(112)
s.land.hall='dojo'
const before=structuredClone(s)
let south=false,aisle=false
const arrival=check(gate,door,([x,z])=>{
 if(Math.abs(z-24.18)<.06){south=true;assert.ok(Math.abs(x)<1.85,'missed south gate')}
 if(Math.abs(z-15.4)<.06){aisle=true;assert.ok(x> -9.90&&x< -6.72,'wrong side of desks')}
})
assert.ok(south&&aisle)
check(door,gate)
closed(gate,rack)
assert.deepEqual(s,before)
s.land.done.push(112)
stage(113)
const locations=[pad,rack,cashDesk,annex,drug,ward(patient),[16.91,19.46]]
for(let i=0;i<locations.length;i++)for(const b of locations.slice(i+1))both(locations[i],b)
for(const p of doorCoins)both(p,door)
both(dojo([-4.7,-1.28]),cashDesk)
both(dojo([3.19,-2.32]),drug)
// A moving player and reusable HUD arrays must not mutate cached links.
const pos=[...gate]
for(let i=0;i<15;i++){
 const route=check(pos,rack)
 route[1][0]=777
 route[0][1]=888
 pos[1]-=.11
}
check(gate,rack)
closed(gate,[-10.97,13.82])
closed(drug,[21.8,-15])
closed(cashDesk,[NaN,1])
// Sample free walking positions instead of assuming every detour starts
// on a registered interaction pad or at the centre of a doorway.
for(let x=-21.57;x<43.49;x+=.87)for(let z=-28.7;z<30.68;z+=.91){
 const p=[x,z]
 walkStation(s,p,.002,0)
 if(Math.abs(p[0]-x-.002)<1e-5)check(p,rack)
}
// Each construction trigger must be reachable before its own payment.
s.land.done=[]
for(const [cursor,b] of beats.entries()){
 if(b.kind!=='hall'||b.hall==='blackwall')continue
 s.land.cursor=cursor
 s.land.hall=b.hall
 both(cashDesk,toStation(b.at,stationFrame(s)))
 if(!b.part)s.land.done.push(b.id)
}
console.log('Station guide verified',count,'routes,',steps,'stick steps, south gate to dojo',arrival)
