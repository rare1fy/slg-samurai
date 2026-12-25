import assert from 'node:assert/strict'
import {demonstration} from '../src/game.ts'
import {develop,confirmDistrictBuild} from '../src/campaign.ts'
import {openStory} from '../src/land.ts'
import {createRoster} from '../src/battle/combat.ts'
import {readManual,saveManual,replaceProgress} from '../src/saves.ts'

const auto='akamatsu-story-v2',battle='akamatsu-battle-story-v1',manual='akamatsu-manual-story-v1'
const data=new Map()
let blocked=''
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem(key){return data.get(key)??null},
 setItem(key,value){
  if(blocked===key)throw new Error('quota exceeded')
  data.set(key,value)
 },
 removeItem(key){data.delete(key)}
}})

const state=demonstration()
openStory(state)
assert(develop(state,3,'修建'))
assert(develop(state,4,'修建'))
const paid={...state.stock}
state.deposit.paid.coin=7
const roster={...createRoster(),growthVersion:1,books:150,skills:[[2,1,1]]}
data.set(battle,JSON.stringify(roster))
assert.equal(readManual(false),'empty')
assert.equal(saveManual(false,state,0),true)
const raw=data.get(manual)
state.deposit.paid.coin=15
const copy=readManual(false)
assert.equal(copy.state.deposit.paid.coin,7)
assert.deepEqual(copy.state.land,state.land)
assert.deepEqual(copy.battle,roster)
assert.deepEqual(copy.state.campaign.ready,[3,4])
assert.equal(develop(copy.state,3,'修建'),'')
assert(confirmDistrictBuild(copy.state,4))
assert.deepEqual(copy.state.campaign.ready,[3])
assert.equal(confirmDistrictBuild(copy.state,4),'')
assert(confirmDistrictBuild(copy.state,3))
assert.deepEqual(copy.state.campaign.levels,{3:1,4:1})
assert.deepEqual(copy.state.stock,paid)
assert.deepEqual(readManual(false).state.campaign.ready,[3,4])

// A failed overwrite leaves the last good manual save unchanged.
blocked=manual
assert.equal(saveManual(false,state,0),false)
assert.equal(data.get(manual),raw)
data.set(auto,JSON.stringify(state))
const before=new Map(data)
for(const key of [battle,auto]){
 blocked=key
 assert.equal(replaceProgress(false,copy.state,createRoster()),false)
 assert.deepEqual(data,before)
}
assert.equal(replaceProgress(false,copy.state,null),false)
assert.deepEqual(data,before)

for(const broken of ['{',null,{...copy,version:2},{...copy,battle:{}},{...copy,state:{...state,campaign:null}},
 {...copy,state:{...state,campaign:{...state.campaign,ready:'3'}}}]){
 data.set(manual,typeof broken==='string'?broken:JSON.stringify(broken))
 assert.equal(readManual(false),'invalid')
 assert.equal(data.get(auto),before.get(auto))
 assert.equal(data.get(battle),before.get(battle))
}
Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('storage disabled')}})
assert.equal(readManual(false),'unavailable')
assert.equal(saveManual(false,state,0),false)
assert.equal(replaceProgress(false,state,null),false)
console.log('手动存档保留投料与养成，损坏档、禁用存储和写入失败均未替换原进度')
