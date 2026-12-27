import assert from 'node:assert/strict'
import {lots,distance} from '../src/design.ts'
import {start,demonstration,order,advance,tick} from '../src/game.ts'
import {contribute,tariff,leavePad} from '../src/deposit.ts'
import {newCampaign,points,zones,nextPoint,reveal,moveParty,arrive,resolvePoint,isChestOpen,develop,confirmDistrictBuild,buildings} from '../src/campaign.ts'
import {officePose,backAt,seatedAt} from '../src/office.ts'
import {shotFocus,resetShot,updateShot,migrateShot,cityShot} from '../src/timeline.ts'

const s=start()
resetShot(s)
updateShot(s,.89)
assert.equal(s.phase,'enter')
updateShot(s,.01)
assert.equal(s.phase,'talk')
assert.equal(shotFocus(s),null,'the elder speaks at the gate')
const standing={from:[13.58,17.14],time:0,returning:false}
assert.deepEqual(officePose(standing).player,standing.from)
assert.deepEqual(officePose({...standing,from:[13.58,17.46]}).player,[13.58,17.46])
const seated=officePose({...standing,time:seatedAt})
assert.equal(seated.seated,1)
assert.deepEqual(officePose({...standing,returning:true}),seated)
const handoverFocus=office=>shotFocus({...s,dialogue:'',office,pos:officePose(office).player})
for(const time of [2.5,3.2,seatedAt]){
 const office={...standing,time},[x]=handoverFocus(office)
 const pose=officePose(office)
 for(const p of [pose.player,pose.prisoner])assert(Math.abs(p[0]-x)<3,'office actor at edge of frame')
}
assert.deepEqual(handoverFocus({...standing,time:seatedAt}),handoverFocus({...standing,returning:true}))
assert.equal(handoverFocus({...standing,returning:true,time:backAt}),null)
const back=officePose({...standing,time:backAt,returning:true})
assert.deepEqual(back.player,[13.58,16.12])
assert.deepEqual(back.prisoner,[13.58,17.46])
const legacy={...start(),seen:['0'],line:1}
migrateShot(legacy)
assert(!legacy.dialogue&&!legacy.seen.includes('0'))
const washed={...start(),dialogue:'0',step:1,line:2}
migrateShot(washed)
assert.equal(washed.dialogue,'1')
assert.equal(washed.line,0)
const released={...start(),dialogue:'17',scene:'prison',step:17,line:1}
migrateShot(released)
assert.equal(released.dialogue,'release')
assert.equal(released.line,0)
for(const [dialogue,line,scene,wait] of [
 ['3',2,'prison',1],['6',4,'prison',1.53],['10',0,'prison',1],
 ['release',0,'prison',.5],['20',0,'city',1],['21',0,'city',.5],['22',0,'prison',1.5],
 ['28',0,'prison',5],['37',0,'city',.5]
]){
 const u={...start(),dialogue,step:dialogue==='release'?17:+dialogue,scene,line}
 resetShot(u);updateShot(u,wait-.01)
 assert.equal(u.phase,'enter',dialogue)
 updateShot(u,.02)
 assert.notEqual(u.phase,'enter',dialogue)
 assert(Math.abs(u.lineTime-.01)<1e-6)
 if(dialogue==='37')assert(distance(cityShot(u).at,lots.castle.at)<1e-6)
}
for(const dialogue of ['7','9','22']){
 const s={...start(),step:+dialogue,dialogue,line:dialogue==='7'?4:0}
 resetShot(s);updateShot(s,dialogue==='9'?2.5:1.5)
 const held=shotFocus(s)
 updateShot(s,12)
 assert.deepEqual(shotFocus(s),held)
 s.dialogue='';s.returnPan={from:held,time:0}
 updateShot(s,.25)
 assert(distance(shotFocus(s),s.pos)>1)
 updateShot(s,.25)
 assert.equal(shotFocus(s),null)
}
const firstPan={...start(),dialogue:'',approach:{travel:0,time:1.5}}
assert(distance(shotFocus(firstPan),[13.58,19.46])<1e-6)
const runner={...start(),step:15,dialogue:'15',pos:[0,-22.26]}
resetShot(runner)
updateShot(runner,6)
assert.equal(shotFocus(runner),null)
assert.deepEqual(runner.pos,[0,-22.26])
runner.line=1
resetShot(runner)
updateShot(runner,1.6)
assert.deepEqual(runner.pos,[0,-22.26])
updateShot(runner,runner.pipeRun.duration/2)
assert.equal(runner.phase,'enter')
assert(runner.pos[1]>-22&&runner.pos[1]<5)
const resume=structuredClone(runner)
updateShot(resume,runner.pipeRun.duration/2+.01)
assert(distance(resume.pos,[-1.01,5.24])<1e-6)
assert.notEqual(resume.phase,'enter')
const service={...start(),step:17,scene:'city',service:[4,4]}
tick(service,30);assert.deepEqual(service.service,[.96,.96])
service.scene='prison';tick(service,1)
assert.deepEqual(service.service,[0,0])
const [leakX,leakZ]=shotFocus({...s,step:15,dialogue:''})
assert(Math.hypot(leakX+2.18,leakZ-8.42)<1e-6)
const {officeGuide}=await import('../src/engine/office-guide.ts')
const guide=officeGuide(),pipeAtArrival=guide(resume,0,true)
assert(pipeAtArrival&&!pipeAtArrival.walking)
assert(distance(pipeAtArrival.at,resume.pos)>1.4)
assert.deepEqual(officeGuide()({...resume,line:4},0,true),pipeAtArrival)
assert.deepEqual(guide({...resume,step:16,dialogue:'16',beatTime:0},0,false).at,pipeAtArrival.at)
assert.equal(guide({...resume,step:16,dialogue:'16',beatTime:6},0,false),undefined)
assert(distance(shotFocus({...s,step:16,dialogue:'16',line:0,beatTime:.6}),s.pos)<1e-6)
assert(distance(shotFocus({...s,step:16,dialogue:'16',line:0,beatTime:2.6}),[-.65,18.72])<1e-6)
assert.equal(shotFocus({...s,step:16,dialogue:'16',line:1,beatTime:2.6,lineTime:.5}),null)
s.step=2;s.dialogue=''
const paid=[]
const work=(s,t)=>contribute(s,'staff',t,(k,n)=>paid.push([k,n]))
work(s,.49)
assert.equal(s.stock.coin,500)
leavePad(s.deposit,.14);work(s,.11)
assert.equal(s.stock.coin,498)
leavePad(s.deposit,.16);work(s,.4)
assert.equal(s.stock.coin,498)
const mid=structuredClone(s)
assert(work(mid,1.2))
assert.deepEqual(mid.deposit.paid,{coin:10,food:10,wood:0,iron:0})
assert.deepEqual(paid.map(row=>row[0]),['coin','coin','food'])
assert.deepEqual(paid.map(row=>row[1]),[2,8,10])
const short=start();short.step=3;short.stock.wood=4
assert.equal(contribute(short,'cell',2,()=>{}),false)
assert.equal(short.deposit.short,true)
assert.equal(short.stock.wood,0)
short.stock.wood=6
assert(contribute(short,'cell',2,()=>{}))
assert.equal(short.stock.coin,490)
assert.equal(short.stock.wood,0)
const t=demonstration(),c=t.campaign
assert.equal(points.length,55)
assert.equal(points.filter(p=>p.kind==='loss').length,0)
assert.equal(moveParty(t,-1),false)
assert.equal(develop(t,buildings.findIndex(b=>b.area===1),'修建'),'')
for(const [i,z] of zones.entries()){
 t.levels.castle=z.gate-1
 assert.equal(reveal(t),'')
 t.levels.castle++
 assert(reveal(t))
 assert.equal(reveal(t),'')
 const chest=points.findIndex(p=>p.area===i+1&&p.kind==='chest')
 assert(!isChestOpen(c,chest))
 while(nextPoint(c)>=0){
  const k=nextPoint(c)
  assert(moveParty(t,k))
  assert.equal(arrive(c,.05),-1)
  assert.equal(arrive(c,5),k)
  if(points[k].kind!=='loss'){
   resolvePoint(t,k,false)
   assert.equal(nextPoint(c),k)
  }
  assert(resolvePoint(t,k,points[k].kind!=='loss'))
  assert.equal(resolvePoint(t,k,true),'')
 }
 assert.equal(c.cleared,i+1)
 assert(isChestOpen(c,chest))
 assert(resolvePoint(t,chest,true))
 const b=buildings.findIndex(b=>b.area===i+1)
 assert(develop(t,b,'修建'));assert(confirmDistrictBuild(t,b));assert(develop(t,b,'入驻'))
 tick(t,10)
 assert(c.stored[b]>10)
 assert(develop(t,b,'入库'))
}
assert.equal(c.won.length,55)
console.log('Camera timing, partial costs, shortfall recovery, eleven gates, 44 encounters and 11 optional chests passed')
