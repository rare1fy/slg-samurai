import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {posts} from '../src/design.ts'
import {start,finishPost,targetPost,workerReward,tick} from '../src/game.ts'
import {millHand,riceHand,worker} from '../src/workers.ts'
import {openingPay} from '../src/quest-payout.ts'

// Use the actual panel markup, omitting the browser's SVG and inspection host.
const hooks=registerHooks({resolve(spec,ctx,next){
 if(ctx.parentURL?.endsWith('/panels.ts')){
  if(spec==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
  if(spec==='./inspection')return {url:'data:text/javascript,export const exercises={}',shortCircuit:true}
  if(!spec.endsWith('.ts'))return next(spec+'.ts',ctx)
 }
 return next(spec,ctx)
}})
const {panel}=await import('../src/panels.ts')
hooks.deregister()

function unavailable(s){
 const before=structuredClone(s)
 assert.equal(workerReward(s),0)
 assert.equal(panel(s,'招工',false),'')
 assert.equal(finishPost(s,'claim'),'')
 assert.deepEqual(s,before)
}

function receipt(s,people){
 assert.equal(targetPost(s),'claim')
 assert.equal(workerReward(s),people.length)
 const before=structuredClone(s)
 const html=panel(s,'招工',false)
 assert.deepEqual(html.match(/data-act="[^"]+"/g),['data-act="领取工人"'])
 assert.equal(html.match(/class="edict-portrait"/g)?.length,people.length)
 for(const person of people)assert(html.includes(person.fullName))
 assert.deepEqual(before,s)

 const loaded=JSON.parse(JSON.stringify(s))
 tick(loaded,7200)
 assert.equal(loaded.artisans,s.artisans)
 assert.equal(loaded.step,s.step)
 assert.equal(panel(loaded,'招工',false),html)
 const {released,stock:{coin}}=loaded
 assert(finishPost(loaded,'claim'))
 assert.equal(loaded.step,s.step+1)
 assert.equal(loaded.released,released)
 assert.equal(loaded.stock.coin,coin+openingPay(loaded.step).coin)
 assert.equal(loaded.artisans,s.artisans+people.length)
 assert.equal(loaded.secondReleased,undefined)
 unavailable(loaded)
}

// #18: both releases settle at their seals. The receipt needs no third trip.
const seals={...start(),step:17,dialogue:'',pos:[...posts.exit.gate]}
const coins=seals.stock.coin
for(let i=1;i<=2;i++){
 unavailable(seals)
 assert(finishPost(seals,'bench'))
 unavailable(seals)
 assert(finishPost(seals,'exit'))
 assert.equal(seals.released,i)
 assert.equal(seals.stock.coin,coins+60*i)
 assert.equal(seals.artisans,0)
}
assert.equal(seals.secondReleased,true)
receipt(seals,[millHand,worker('142-work')])

// #35: the city handoff cannot redeem the farmer. Other workers are retained.
const farm={...start(),step:34,dialogue:'',scene:'city',artisans:1,guards:2}
unavailable(farm)
farm.scene='prison'
farm.pos=[...posts.claim.gate]
receipt(farm,[riceHand])
console.log('Workers: release fees, indoor receipts, restored claims and double taps passed')
