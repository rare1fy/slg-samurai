import assert from 'node:assert/strict'
import {start} from '../src/game.ts'
import {battleSlot,autoSlot,replaceProgress} from '../src/saves.ts'
import {init,attributes} from '../art/edo-ui/runtime/progression.mjs'
import {createRoster,heroes} from '../src/battle/combat.ts'
import {cooldown,freeIntervals,pubRecord,pubQueues,transactPub} from '../src/retainer-pub.ts'

const storage=new Map(),time=Date.UTC(2026,11,1,23,59,59),realTime=Date.now
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
let fail=false,now=time,writes=0
const cache={
 getItem:key=>storage.get(key)??null,
 setItem(key,value){
  writes++
  if(fail&&key===autoSlot(false))throw Error('quota')
  storage.set(key,value)
 },
 removeItem:key=>storage.delete(key)
}
try{
 Object.defineProperty(globalThis,'localStorage',{value:cache,configurable:true})
 Date.now=()=>now
 assert.deepEqual(pubQueues().map(q=>q.act),['ret-pub-hero','ret-pub-worker'])
 assert.equal(writes,0)
 const r=init(createRoster())
 r.pub=pubRecord()
 assert.equal(r.pub.tickets,0)
 assert.equal(pubRecord(undefined,true).tickets,20)
 const act=(pool,action,jade=6)=>transactPub(r,pool,action,jade,now,()=>.4)
 function reject(pool,action,jade){
  const before=structuredClone(r)
  assert.equal(typeof act(pool,action,jade),'string')
  assert.deepEqual(r,before)
 }
 reject('hero','one')
 reject('worker','box10')
 reject('hero','box50')
 const prev=r.pieces[2]
 assert.deepEqual(act('hero','free'),{spent:0,workers:0})
 assert.equal(r.pieces[2],prev+3)
 assert.equal(r.pub.tickets,0)
 reject('hero','free')
 reject('hero','one')
 reject('hero','ten')
 r.pub.tickets=10
 const s=start()
 assert(replaceProgress(false,s,r))
 assert.deepEqual(pubQueues().map(q=>q.left),[86400,0])
 assert.deepEqual(pubQueues(true).map(q=>q.left),[0,0])
 assert.equal(writes,2)
 assert.equal(act('worker','free').workers,1)
 assert.equal(cooldown(r.pub,'worker'),freeIntervals.worker)
 assert.equal(act('hero','ten').spent,0)
 assert.equal(r.pieces[2],prev+33)
 assert.equal(r.pub.count.hero,11)
 reject('worker','ten')
 reject('worker','one')
 reject('worker','box10')
 assert.equal(act('hero','box10').spent,0)
 assert.equal(r.pub.tickets,2)
 reject('hero','box10')
 reject('worker','deal',5)
 const books=r.books,wild=r.wild.UR
 assert.equal(act('hero','deal').spent,6)
 assert.equal(r.pub.tickets,7)
 assert.equal(r.books,books+100)
 assert.equal(r.wild.UR,wild+2)
 reject('worker','deal')
 now+=1000
 assert.equal(act('worker','deal').spent,6)
 assert.equal(cooldown(r.pub,'hero'),86399)
 now=time+freeIntervals.worker*1000-1
 assert.equal(cooldown(r.pub,'worker'),1)
 reject('worker','free')
 now++
 assert.equal(act('worker','free').workers,1)
 assert.equal(cooldown(r.pub,'hero'),freeIntervals.hero-freeIntervals.worker)
 r.pub.tickets=40
 for(let j=0;j<4;j++)assert.equal(act('hero','ten').spent,0)
 assert.equal(act('hero','box50').spent,0)
 assert.equal(r.pub.tickets,10)
 reject('hero','box50')
 reject('worker','box50')
 // A failed town write after a successful roster write must restore both keys.
 const previous=storage.get(battleSlot(false)),town=storage.get(autoSlot(false))
 fail=true
 assert.equal(replaceProgress(false,{...s,artisans:s.artisans+1},r),false)
 assert.equal(storage.get(battleSlot(false)),previous)
 assert.equal(storage.get(autoSlot(false)),town)
 const old=attributes(r,0,70,heroes[0])
 r.equipped[0].fill(true)
 const gear=attributes(r,0,70,heroes[0])
 const upgraded=attributes(r,0,70,heroes[0],{attack:5,defense:5})
 assert(gear.hp>old.hp&&gear.attack>old.attack&&gear.troops>old.troops&&gear.defense>old.defense)
 assert(upgraded.attack>gear.attack&&upgraded.defense>gear.defense)
 console.log('Recruitment, cooldowns, save rollback, equipment and research passed')
}finally{
 Date.now=realTime
 if(original)Object.defineProperty(globalThis,'localStorage',original)
 else delete globalThis.localStorage
}
