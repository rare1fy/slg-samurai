import assert from 'node:assert/strict'
import {start,demonstration,tick,costs} from '../src/game.ts'
import {fieldPanel,fieldStatus,handleField} from '../src/field-actions.ts'
import {openStory} from '../src/land.ts'
import {shiftPay} from '../src/quest-payout.ts'
import {saveManual,readManual} from '../src/saves.ts'

const raw=new Map()
globalThis.localStorage={getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,v)}
let s=demonstration(),page='',notice='',next='',saves=0
const controls={show:id=>{page=id},close:()=>{page=''},save:()=>{saves++},toast:t=>{notice=t},act:id=>{next=id}}
const act=id=>assert.equal(handleField(s,'field-'+id,controls),true,id)
const render=id=>{
 const before=JSON.stringify(s)
 const view=fieldPanel(s,id)
 assert(view?.includes('class="field-view '),id)
 assert.doesNotMatch(view,/\b(undefined|NaN|Infinity)\b/)
 assert.doesNotMatch(view,/data-act="(?!field-)/)
 assert.equal(JSON.stringify(s),before,id+' changed on open')
 return view
}
const restore=()=>{
 assert(saveManual(true,s,-1))
 const data=readManual(true)
 assert.equal(typeof data,'object')
 s=data.state
}
assert.equal(fieldPanel(start(),'马车贸易'),undefined)
assert.equal(fieldPanel(s,'建造队列'),undefined)
assert.equal(handleField(s,'令',controls),false)
for(const id of ['马车贸易','秘密行动','瞭望','field-history','field-brief-rice','field-treasure'])render(id)
assert.equal(s.field,undefined)
const starting={...s.stock}
assert.match(render('field-quote-2'),/field-send-2-1/)
const over='send-'+(Math.floor(s.stock.jade/3)+1)+'-1'
for(const id of [over,'send-0-1','send-1.5-1','send-2-99','send-abc-1'])act(id)
assert.deepEqual(s.stock,starting)
act('send-2-1')
act('send-2-1')
assert.equal(saves,1)
assert.equal(s.stock.jade,starting.jade-6)
assert.equal(s.stock.wood,starting.wood)
assert.equal(fieldStatus(s).trade,0)
act('receive-1')
assert.match(notice,/路上/)
restore()
tick(s,s.field.cart.end-s.clock)
assert.equal(fieldStatus(s).trade,1)
assert.match(render('马车贸易'),/签收货物/)
act('receive-1')
act('receive-1')
act('send-2-1')
assert.equal(saves,2)
assert.equal(s.stock.food,starting.food+120)
assert.equal(s.stock.wood,starting.wood+120)
assert.equal(s.stock.jade,starting.jade-6)
assert.equal(fieldStatus(s).trade,0)
assert.match(render('field-history'),/第 1 车/)
act('send-1-2')
tick(s,100)
act('receive-1')
assert.equal(fieldStatus(s).trade,1)
act('receive-2')
s.stock.jade=1
assert.match(render('马车贸易'),/勾玉不足/)

const energy=s.energy
act('dispatch-rice-132')
act('dispatch-fort-132')
act('dispatch-rice-147')
act('dispatch-unknown-147')
act('dispatch-fort-170')
assert.equal(s.energy,energy-costs[s.formation])
act('dispatch-port-147')
assert.equal(s.field.orders.length,2)
act('report-all')
assert.equal(s.field.reports.length,0)
restore()
tick(s,6)
assert.equal(fieldStatus(s).secret,1)
assert.match(render('秘密行动'),/field-report-rice/)
tick(s,10)
assert.equal(fieldStatus(s).secret,2)
assert.match(render('秘密行动'),/field-report-all/)
const original={...s.stock}
act('report-all')
act('report-rice')
act('report-all')
act('dispatch-rice-147')
for(const [k,n] of Object.entries(shiftPay))assert.equal(s.stock[k],original[k]+n*2)
assert.equal(s.field.orders.length,0)
assert.equal(s.field.reports.length,2)
s.energy=0
act('dispatch-fort-147')
assert.equal(s.energy,0)
assert.equal(s.field.orders.length,0)
assert.match(render('field-brief-fort'),/体力不足/)

assert.match(render('瞭望'),/尚未启用/)
act('site-bamboo')
assert.equal(next,'')
s.campaign.cleared=2
s.campaign.opened=3
s.campaign.levels[22]=1
s.campaign.won=[0,1,3,4,5,6,7,9,10]
assert.equal(fieldStatus(s).tower,true)
assert.equal(fieldStatus(s).radar,2)
s.scene='world'
assert.equal(fieldStatus(s).radar,0)
assert.match(render('field-treasure'),/field-home/)
act('home')
assert.equal(next,'city')
s.scene='city'
assert.match(render('field-radar-port'),/field-site-port/)
act('site-port')
assert.equal(next,'s-port')
act('search')
assert.equal(next,'搜索')
act('point-2')
assert.equal(next,'pt-2')
s.campaign.won.push(2)
next=''
act('point-2')
act('point-12')
assert.equal(next,'')
assert.equal(fieldStatus(s).radar,1)
openStory(s)
s.campaign.waitingWave='302'
assert.equal(fieldStatus(s).radar,0)
act('point-8')
assert.equal(next,'')
act('close')
assert.equal(page,'')
console.log('Checked local orders, duplicate receipts, save/restore, scout assignments, stamina, tower gates and real campaign routes.')
