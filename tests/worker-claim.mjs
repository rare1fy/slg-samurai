import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {existsSync,readFileSync} from 'node:fs'
import {posts} from '../src/design.ts'
import {start,demonstration,finishPost,targetPost,workerReward,tick,capacity,woodProtection} from '../src/game.ts'
import {millHand,riceHand,worker} from '../src/workers.ts'
import {openingPay} from '../src/quest-payout.ts'
import {beats,current,openStory,landAct,syncLand} from '../src/land.ts'
import {directedOffice} from '../src/landRoute.ts'
import {buildings,develop,produce,districtCapacity} from '../src/campaign.ts'
import {buildingMenu} from '../src/building-menu.ts'

// Use the actual panel markup, omitting the browser's SVG and inspection host.
const hooks=registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.includes('/src/pxui/')&&existsSync(new URL(spec+'.ts',ctx.parentURL)))return next(spec+'.ts',ctx)
 if(/\.(css|webp|png)\b/.test(spec))return {url:'data:text/javascript,export default ""',shortCircuit:true}
 if(spec.endsWith('/hud.js'))return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
 if(ctx.parentURL?.endsWith('/panels.ts')){
  if(spec==='./inspection')return {url:'data:text/javascript,export const exercises={}',shortCircuit:true}
  if(!spec.endsWith('.ts'))return next(spec+'.ts',ctx)
 }
 return next(spec,ctx)
}})
const {bindCeremony}=await import('../src/pxui/ceremony.ts')
const {bindBuilding}=await import('../src/pxui/building.ts')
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

// Exercise the canvas bindings against the actual layout, without a browser.
const layout=JSON.parse(readFileSync(new URL('../ui/layout.json',import.meta.url)))
const nodes=new Map()
function addNode(n){
 nodes.set(n.id,{...n,data:n,set(props){return Object.assign(this,props)},on(event,fn){this[event]=fn;return this}})
 for(const c of n.children||[])addNode(c)
}
for(const screen of Object.values(layout.screens))for(const n of screen.children)addNode(n)
const node=id=>{assert(nodes.has(id),id);return nodes.get(id)}
const ui={node,world:()=>({follow(){}})}
const hire=bindCeremony(ui,()=>{},()=>{})
const building=bindBuilding(ui,()=>{})
function storyAt(id){
 const s=demonstration()
 openStory(s)
 s.land.cursor=beats.findIndex(b=>b.id===id)
 s.land.done=beats.slice(0,s.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 s.step=38+s.land.done.length
 s.scene='prison';s.pos=[...posts.claim.gate]
 return s
}
function review(s,roles){
 const snapshot=structuredClone(s)
 assert.equal(workerReward(s),roles.length)
 assert.deepEqual(hire(s,'招工',false),['ceremony_hire'])
 const receipt=panel(s,'招工',false)
 let width=0
 for(const [i,id] of roles.entries()){
  const portrait=node('ceremony_hire_portrait_'+i).src
  assert.equal(portrait,'assets/ceremony-'+id+'.webp')
  assert(layout.assets[portrait]&&existsSync(new URL('../ui/'+portrait,import.meta.url)))
  const slot=node('ceremony_hire_worker_'+i)
  assert(slot.visible)
  width+=slot.w+(i?6:0)
  assert(receipt.includes(worker(String(id)).fullName))
 }
 assert(width<=node('ceremony_hire_staff').w)
 assert.equal(node('ceremony_hire_worker_3').visible,roles.length===4)
 for(const [i,id] of roles.entries()){
  const page='库管-'+i
  assert.deepEqual(hire(s,page,false),['ceremony_hire'])
  assert(panel(s,page,false).includes(worker(String(id)).fullName))
  assert.equal(node('ceremony_hire_claim').vars.value,'确认')
  if(current(s).id===52){
   assert.equal(node('ceremony_hire_contract_name').vars.value,worker(String(id)).fullName)
   assert.equal(node('ceremony_hire_contract').frame,i===2?'item_green':'item_silver')
   assert.equal(node('ceremony_hire_contract_bonus').vars.value,['木材保护 +1.3%','铁砂保护 +1.3%','稻米保护 +2.5%'][i])
  }
  if(roles.length===4||current(s).id===89){
   assert.equal(node('ceremony_hire_contract_name').vars.value,worker(String(id)).fullName)
   assert.equal(node('ceremony_hire_contract_portrait').src,'assets/ceremony-'+id+'.webp')
   const detail=node('ceremony_hire_contract_bonus').vars.value
   if(current(s).id===89)assert(detail.includes(i===0?'16.8%':'8.5%'))
   else assert(detail.includes(i===3?'1.3%':'产量'))
  }
 }
 assert.deepEqual(s,snapshot)
}
const hires=storyAt(74)
for(const id of [52,58,74,93,110])assert.equal(directedOffice(beats.find(b=>b.id===id)),true,'city gate '+id)
assert.equal(directedOffice(beats.find(b=>b.scene==='rescue')),true)
assert.equal(directedOffice(beats.find(b=>b.id===89)),false,'third workshop returns to the desk automatically')
const gate=structuredClone(hires)
gate.scene='city';gate.seen.push('shifts')
tick(gate,600,true);syncLand(gate)
assert.equal(gate.scene,'city')
assert.equal(current(gate).id,74)
assert.equal(workerReward(gate),0)
assert.equal(gate.artisans,hires.artisans)
hires.artisans=1
hires.levels.mill=hires.levels.farm=hires.campaign.levels[0]=hires.campaign.levels[4]=2
hires.assigned.mill=hires.assigned.farm=true
hires.campaign.workers=[0,4]
const roles=[104,113,119,123]
review(hires,roles)
const city=JSON.parse(JSON.stringify(hires))
tick(city,600,true)
assert.equal(city.artisans,1)
assert.equal(capacity(city,'mill'),18315) // the first keeper is already on duty
review(city,roles)
assert(finishPost(city,'claim'))
assert.equal(city.artisans,5)
assert.equal(city.scene,'prison')
unavailable(city)
city.scene='city'
for(const [i,key] of ['mill','farm','0','4'].entries()){
 assert.equal(current(city).id,75+i)
 const cursor=city.land.cursor,page='staff-'+key
 assert.equal(buildingMenu(city,(i<2?'l-':'b-')+key).actions[0].act,page)
 assert.deepEqual(building.panel(city,page,false),['building_service'])
 const go=node('building_service_go')
 assert(!go.disabled)
 assert.equal(go.act,'办妥-'+cursor)
 assert(node('building_post_0_person').visible&&node('building_post_1_plus').visible)
 const before=node('building_info_0_value').vars.v
 const duration=node('building_info_1_value').vars.v
 assert(landAct(city,cursor))
 assert.equal(landAct(city,cursor),'')
 assert.equal(city.artisans,4-i)
 assert.deepEqual(building.panel(city,page,false),['building_service'])
 assert(go.disabled&&node('building_post_1_person').visible&&node('building_post_2_plus').visible)
 assert.equal(node('building_post_1_pic').src,'assets/ceremony-'+roles[i]+'.webp')
 assert(panel(city,page,false).includes(worker(String(roles[i])).fullName))
 const after=node('building_info_0_value').vars.v
 const next=node('building_info_1_value').vars.v
 if(i===3){
  assert.deepEqual([before,after,duration,next],['+1.3%','+2.6%','1 / 4','2 / 4'])
  assert.equal(woodProtection(city),2.6)
  assert.equal(capacity(city,'mill'),18550)
 }else{
  assert(Number(after.replaceAll(',',''))>Number(before.replaceAll(',','')))
  assert.notEqual(duration,next)
 }
}
assert.equal(current(city).id,79)
assert.deepEqual(city.land.seconds,['mill','farm','0','4'])
const recall=structuredClone(hires)
recall.campaign.workers.push(5,3)
recall.campaign.levels[3]=recall.campaign.levels[5]=1
const limits=()=>[capacity(recall,'mill'),capacity(recall,'farm'),districtCapacity(2,0,recall)]
assert.deepEqual(limits(),[18315,18532,18315])
tick(recall,36000,true)
for(const i of [3,4,5])assert(develop(recall,i,'召回'))
assert.deepEqual(limits(),[18080,18080,18080])
tick(recall,36000,true)
assert.deepEqual([recall.stockpile.mill,recall.stockpile.farm,recall.campaign.stored[0]],[18315,18532,18315])
const keepers=storyAt(52)
review(keepers,[122,124,125])
assert(finishPost(keepers,'claim'))
unavailable(keepers)
// The miner appears first on the receipt and takes the third appointment.
// The first three sites still use the warehouse clerk flow above.
const expansion=storyAt(89)
expansion.artisans=0
expansion.campaign.cleared=1
for(const site of [15,18,1])expansion.campaign.levels[site]=1
review(expansion,[118,107,111])
assert(finishPost(expansion,'claim'))
assert.equal(expansion.artisans,3)
unavailable(expansion)
expansion.scene='city'
for(const [i,site] of [15,18,1].entries()){
 const page='staff-'+site,who=buildings[site].staff
 assert.equal(current(expansion).id,90+i)
 assert.equal(buildingMenu(expansion,'b-'+site).actions[0].act,page)
 const fields=()=>[0,1].map(n=>node('building_info_'+n+'_value').vars.v)
 const go=node('building_service_go')
 assert.deepEqual(building.panel(expansion,page,false),['building_service'])
 assert.deepEqual(fields(),['+0','—'])
 assert.equal(go.act,'入驻-'+site)
 assert(!go.disabled)
 for(let j=0;j<4;j++)assert(node('building_post_'+j+'_plus').visible)
 assert(develop(expansion,site,'入驻'))
 assert.equal(develop(expansion,site,'入驻'),'')
 syncLand(expansion)
 assert.equal(expansion.artisans,2-i)
 assert.deepEqual(building.panel(expansion,page,false),['building_service'])
 assert(go.disabled&&node('building_post_0_person').visible)
 assert.equal(node('building_post_0_pic').src,'assets/ceremony-'+who.role+'.webp')
 assert(panel(expansion,page,false).includes(who.fullName))
 assert.deepEqual(fields(),i===2?['+168','3 小时']:['+156','3 小时 13 分'])
}
assert.equal(current(expansion).id,93)
produce(expansion,3600)
for(const i of [15,18,1])assert.equal(expansion.campaign.stored[i],i===1?168:156)
produce(expansion,18000)
for(const i of [15,18,1]){
 assert.equal(districtCapacity(1,i),504)
 assert.equal(expansion.campaign.stored[i],504)
 const material=i===1?'iron':i===15?'wood':'food',before=expansion.stock[material]
 assert(develop(expansion,i,'入库'))
 assert.equal(expansion.stock[material],before+504)
 assert.equal(expansion.campaign.stored[i],0)
}
// These assignments use a building summary, not the four worker slots.
// With the next flag pending a reload must retain the close-only sheet.
for(const [id,site,area] of [[137,25,5],[164,29,9]]){
 const s=storyAt(id),page='staff-'+site
 s.scene='city'
 s.artisans=1
 s.campaign.opened=s.campaign.cleared=area
 s.campaign.levels[site]=1
 assert.equal(current(s).index,site)
 const go=node('building_service_go')
 assert.deepEqual(building.panel(s,page,false),['building_service'])
 assert.equal(go.act,'入驻-'+site)
 assert(develop(s,site,'入驻'))
 assert.equal(develop(s,site,'入驻'),'')
 syncLand(s)
 assert.equal(current(s).id,id+1)
 s.land.heldDispatch=site
 const reloaded=JSON.parse(JSON.stringify(s))
 for(const held of [s,reloaded]){
  assert.deepEqual(building.panel(held,page,false),['building_service'])
  assert.equal(held.artisans,0)
  assert.equal(held.campaign.workers.filter(i=>i===site).length,1)
  assert(!go.visible&&go.disabled)
  assert(node('building_assigned_strip').visible)
  assert(node('building_dispatch_close_hand').visible)
  assert(!node('building_dispatch_close').disabled)
  assert(!panel(held,page,false).includes('召回-'+site))
 }
 delete reloaded.land.heldDispatch
 assert.deepEqual(building.panel(reloaded,page,false),['building_service'])
 assert(go.visible&&!go.disabled)
 assert.equal(go.act,'召回-'+site)
 assert(!node('building_dispatch_close_hand').visible)
 assert(!node('building_assigned_strip').visible)
}
console.log('Workers: release fees, restored claims, four shifts, three new production sites, capacities and double taps passed')
