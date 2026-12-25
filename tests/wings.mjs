import assert from 'node:assert/strict'
import {newWings, wingIds, wingNames, wingPads, wingTask, winWing, workWing, tickWings, wingPower} from '../src/wings.ts'
import {sites} from '../src/design.ts'

const copy=value=>JSON.parse(JSON.stringify(value))
const expected = [
  ['clinic','rice','金疮药箱',[2,1,1]],
  ['dojo','bamboo','樫木桩',[2,1,1]],
  ['range','port','绞丝弓弦',[2,1,1]],
  ['stable','fort','两匹军马',[2,2,2]]
]
let w=newWings()
const stock={coin:500,wood:100,food:40}
assert.deepEqual(wingIds,expected.map(row=>row[0]))
assert.deepEqual(w.events,['clinic_intro'])
assert.equal(wingPower(w),0)
assert.equal(new Set(Object.values(wingPads).map(pair=>pair.join())).size,4)
const snapshot=copy(w)
assert.equal(tickWings(w,stock,7200),'')
assert.equal(winWing(w,'rice'),'')
assert.equal(workWing(w,stock,'dojo','left'),'')
assert.equal(workWing(w,stock,'clinic','right'),'')
assert.deepEqual(w,snapshot)
const altered=wingTask(w)
altered.cost.coin=0
altered.at[0]=42
assert.equal(wingTask(w).cost.coin,20)
assert.deepEqual(wingTask(w).at,[-6,0])

const events=[]
let actions=0
for(const [index,[wing,site,gift,serviceCounts]] of expected.entries()){
  events.push(wing+'_intro')
  assert.deepEqual(w.events,events)
  const phases=[]
  while(!w.rooms[wing].auto){
    assert.ok(++actions<=50,'引导未能正常结束')
    const q=wingTask(w)
    assert.equal(q.wing,wing)
    assert.deepEqual(q.at,wingPads[q.post])
    assert.ok(q.done>=0&&q.done<q.count)
    phases.push(q.kind)
    const before=copy(w)
    if(q.site){
      assert.equal(q.kind,'battle')
      assert.equal(q.site,site)
      assert.ok(q.title.includes(sites[site].name))
      events.push(wing+'_trouble')
      assert.deepEqual(w.events,events)
      assert.equal(w.horses,0)
      assert.equal(w.rooms[wing].gift,'')
      assert.equal(workWing(w,stock,wing,q.post),'')
      assert.equal(winWing(w,site==='rice'?'fort':'rice'),'')
      assert.deepEqual(w,before)
      assert.ok(winWing(w,site).includes(gift))
      assert.equal(w.rooms[wing].gift,gift)
      assert.equal(w.horses,wing==='stable'?2:0)
      events.push(wing+'_found')
      assert.deepEqual(w.events,events)
      const won=copy(w)
      assert.equal(winWing(w,site),'')
      assert.deepEqual(w,won)
      assert.equal(wingTask(w).kind,'redeem')
    }else{
      assert.ok(q.seconds>0)
      for(const [resource,cost] of Object.entries(q.cost)){
        if(!cost)continue
        const short={...stock,[resource]:cost-1}
        const untouched=copy(short)
        assert.match(workWing(w,short,wing,q.post),/不足/)
        assert.deepEqual(short,untouched)
        assert.deepEqual(w,before)
      }
      if(q.kind==='redeem'){
        const missing=copy(w)
        missing.rooms[wing].gift=''
        assert.equal(workWing(missing,stock,wing,q.post),'')
      }
      const previous=copy(stock)
      assert.ok(workWing(w,stock,wing,q.post))
      for(const k of Object.keys(stock))assert.equal(stock[k],previous[k]-q.cost[k])
      if(q.kind==='redeem')assert.equal(w.rooms[wing].gift,'')
      if(q.kind==='chase')assert.equal(w.caught,true)
      if(q.done+1<q.count)assert.equal(wingTask(w).done,q.done+1)
    }
    // 任意一步，包括出征归来尚未交付时，都能用浏览器存档恢复。
    const loaded=copy(w)
    assert.deepEqual(wingTask(loaded),wingTask(w))
    w=loaded
  }
  assert.deepEqual(phases,wing==='stable'
    ? ['inspect','battle','redeem','serve','serve','hire','build','serve','serve','build','serve','serve','chase','promote']
    : ['build','serve','serve','hire','build','serve','battle','redeem','serve','promote'])
  const room=w.rooms[wing]
  assert.deepEqual(room.services,serviceCounts)
  assert.equal(room.served,serviceCounts.reduce((a,b)=>a+b,0))
  assert.equal(room.level,3)
  assert.equal(room.staff,2)
  assert.equal(wingPower(w),10*(index+1))
  assert.equal(w.caught,wing==='stable')
  events.push(wing+'_done')
  const idle=copy(w),money=copy(stock)
  const next=wingTask(idle)
  assert.ok(tickWings(idle,money,24))
  assert.deepEqual(wingTask(idle),next)
  for(const later of wingIds.slice(index+1))assert.deepEqual(idle.rooms[later],w.rooms[later])
}
assert.equal(actions,44)
assert.deepEqual(w.events,events)
assert.equal(wingTask(w),null)
assert.equal(winWing(w,'fort'),'')
assert.equal(workWing(w,stock,'stable','hire'),'')
assert.deepEqual(stock,{coin:40,wood:10,food:0})
assert.deepEqual(newWings(),snapshot)
const offline=copy(w),offlineStock=copy(stock)
for(const dt of [-1,0,NaN,Infinity])assert.equal(tickWings(w,stock,dt),'')
assert.deepEqual(w,offline)
assert.deepEqual(stock,offlineStock)
assert.ok(tickWings(offline,offlineStock,7201))
for(let i=0;i<7201;i++)tickWings(w,stock,1)
assert.deepEqual(w,offline)
assert.deepEqual(stock,offlineStock)
assert.deepEqual(stock,{coin:40+400*8+360*10,wood:10+327*4,food:300*5})
assert.equal(wingPower(w),40)
assert.deepEqual(w.events,events)
console.log(Object.values(wingNames).join('、')+'通过 44 次操作、16 段剧情、存档恢复、出征交付及离线收益测试')
