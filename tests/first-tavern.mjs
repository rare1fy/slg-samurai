import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {demonstration,power} from '../src/game.ts'
import {beats,current,openStory,syncLand} from '../src/land.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {createRoster} from '../src/battle/combat.ts'
import {pubRecord} from '../src/retainer-pub.ts'
import {bountyReward} from '../src/quest-payout.ts'
import {init} from '../art/edo-ui/runtime/progression.mjs'

const hooks=registerHooks({resolve(spec,ctx,next){
 if(spec.endsWith('.css'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
 return next(spec,ctx)
}})
const {tavernOrder}=await import('../src/first-tavern.ts')
hooks.deregister()
const slots=new Map()
let blocked=''
globalThis.localStorage={
 getItem:key=>slots.get(key)??null,
 setItem(key,value){if(key===blocked)throw Error('quota');slots.set(key,value)},
 removeItem:key=>slots.delete(key)
}
const roster=init(createRoster())
roster.pub=pubRecord({tickets:2})
roster.pub.count.worker=5
roster.pieces[4]=6
const battle=battleSlot(false),town=autoSlot(false)
const read=()=>JSON.parse(slots.get(battle))
slots.set(battle,JSON.stringify(roster))
const save=demonstration()
openStory(save)
save.land.cursor=beats.findIndex(b=>b.kind==='reward'&&b.index===1)
save.land.done=beats.slice(0,save.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
save.step=38+save.land.done.length
save.campaign.cleared=save.campaign.opened=1
save.scene='city';save.artisans=3
const now=Date.now()
let s=structuredClone(save)
function step(action,phase,id){
 assert.equal(tavernOrder(s,false,action,now),'')
 s=JSON.parse(slots.get(town))
 assert.equal(s.land.firstTavern,phase)
 assert.equal(current(s)?.id,id)
}
function reject(action){
 const before=structuredClone({s,slots})
 assert(tavernOrder(s,false,action,now))
 assert.deepEqual({s,slots},before)
}
step('next','host',84)
assert.equal(s.stock.jade,save.stock.jade+(bountyReward(1).jade??0))
assert.deepEqual(s.land.rewards,[1])
reject('next')
step('confirm',undefined,84)
reject('dispatch')
s.campaign.levels[21]=1
syncLand(s)
assert.equal(current(s).kind,'assign')
const empty=structuredClone(s)
empty.artisans=0
assert.equal(tavernOrder(empty,false,'dispatch',now),'')
assert.equal(empty.artisans,0)
assert(empty.campaign.workers.includes(21))
step('dispatch','ready',85)
assert.equal(s.artisans,2)
reject('dispatch')
step('close',undefined,85)
const jade=s.stock.jade,score=power(s)
blocked=town
reject('free')
blocked=''
step('free','back',85)
assert.equal(read().pub.next.hero,now+(72*60-125)*60000)
assert.equal(read().pub.count.hero,1)
assert.equal(read().pub.tickets,2)
assert(!read().recruits[4])
reject('free');reject('recruit');reject('two')
step('flip','face',85)
reject('flip')
blocked=battle
reject('recruit')
blocked=''
step('recruit','signed',86)
assert.equal(power(s)-score,8)
assert.deepEqual(s.land.members,[142])
assert(read().recruits[4])
assert.equal(read().pub.tickets,2)
assert.equal(read().pub.count.worker,5)
assert.deepEqual(read().pieces,roster.pieces)
reject('recruit')
step('close','return',86)
const paid=structuredClone(s),before=read()
step('close',undefined,86)
assert.equal(s.stock.jade,jade)
reject('close');reject('free')
assert.deepEqual(read(),before)
assert.equal(tavernOrder(paid,false,'two',now),'')
assert.equal(read().pub.tickets,0)
assert.equal(read().pub.last.pieces.reduce((a,b)=>a+b,0),6)
assert.equal(read().pub.count.hero,3)
assert.equal(read().pub.next.hero,before.pub.next.hero)
assert(tavernOrder(paid,false,'one',now))
console.log('First tavern passed: restored receipts, dispatch, one free invitation, manual reveal, confirmation, two closes and rollback.')
