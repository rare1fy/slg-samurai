import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {produce,develop} from '../src/campaign.ts'

// Node doesn't load Vite's sprite atlas or stylesheet.
const hooks=registerHooks({
  resolve(specifier,ctx,next){
    if(ctx.parentURL?.endsWith('/judgment.ts')){
      if(specifier==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
      if(specifier==='./judgment.css')return {url:'data:text/javascript,export{}',shortCircuit:true}
    }
    return next(specifier,ctx)
  }
})
const {newCase,caseAction,openCase,syncMineProgress}=await import('../src/judgment.ts')
hooks.deregister()
const stock=()=>({iron:0,jade:0,wood:0,food:0})
const start=()=>({step:38,artisans:0,trial:newCase(),stock:stock(),campaign:{fixed:[],workers:[],levels:{},stored:{}}})
for(const escort of [true,false]){
  let s=start()
  if(!escort)s.campaign={fixed:[0],workers:[0],levels:{0:2},stored:{0:17}}
  const attempt=(act,valid=true)=>{
    const prev=structuredClone(s)
    assert.equal(caseAction(s,act),valid,act)
    if(!valid)assert.deepEqual(prev,s)
    s=JSON.parse(JSON.stringify(s))
  }
  attempt('collect',false)
  attempt(escort?'seal':'ledger')
  attempt(escort?'seal':'ledger',false)
  attempt('escort',false)
  attempt(escort?'ledger':'seal')
  attempt(escort?'escort':'decoy')
  attempt(escort?'tunnel':'bridge')
  assert.equal(s.trial.wrong,true)
  attempt('victory',false)
  attempt(escort?'bridge':'tunnel')
  attempt('defeat')
  assert.equal(s.trial.lost,true)
  attempt('repair',false)
  attempt('victory')
  attempt('victory',false)
  attempt('assign',false)
  assert.deepEqual(s.campaign.fixed,escort?[]:[0])
  attempt('repair')
  assert.deepEqual(s.campaign.fixed,[0])
  assert.equal(s.campaign.levels[0],escort?1:2)
  assert.deepEqual(s.campaign.workers,escort?[]:[0])
  attempt('repair',false)
  attempt('recruit')
  assert.deepEqual(s.campaign.workers,escort?[]:[0])
  attempt('collect',false)
  attempt('assign')
  assert.deepEqual(s.campaign.workers,[0])
  attempt('assign',false)
  const held=structuredClone(s)
  produce(s,3600)
  for(const action of ['修建','召回','入库'])assert.equal(develop(s,0,action),'')
  assert.deepEqual(s,held,'the first load belongs to the collection prompt')
  assert.deepEqual(s.stock,{iron:0,jade:50,wood:0,food:3000})
  attempt('collect')
  assert.equal(s.trial.done,true)
  assert.deepEqual(s.stock,{iron:1000,jade:50,wood:0,food:3000})
  assert.deepEqual(s.campaign.fixed,[0])
  assert.deepEqual(s.campaign.workers,[0])
  assert.equal(s.campaign.levels[0],escort?1:2)
  assert.equal(s.campaign.stored[0],escort?0:17)
  attempt('collect',false)
  assert.equal(s.step,38)
  produce(s,1)
  assert.ok(s.campaign.stored[0]>(escort?0:17))
  assert.ok(develop(s,0,'召回'))
  syncMineProgress(s)
  assert.deepEqual(s.campaign.workers,[],'loading a settled case must not undo recall')
}
// Older saves wrote construction and workers together on collection.
for(const [phase,mineStop,built,staffed] of [
  ['repair','wreck',false,false],['recruit','desk',true,false],['assign','slots',true,false],
  ['collect','assigned',true,true],['collect','produce',true,true],['collect','loot',true,true]
]){
  const s=start()
  Object.assign(s.trial,{phase,mineStop,chapterPaid:true})
  const trial=structuredClone(s.trial)
  syncMineProgress(s);syncMineProgress(s)
  assert.deepEqual(s.trial,trial)
  assert.deepEqual(s.stock,stock())
  assert.deepEqual(s.campaign.fixed,built?[0]:[])
  assert.deepEqual(s.campaign.workers,staffed?[0]:[])
  assert.equal(s.campaign.levels[0],built?1:undefined)
  if(staffed){
    assert.ok(caseAction(s,'collect'))
    syncMineProgress(s)
    assert.equal(caseAction(s,'collect'),false)
    assert.equal(s.stock.iron,1000)
  }
}
// Public entry and callbacks, including a loss and re-entering the case.
let layer,onBattle,checking,closed=0,saves=0
const s=start()
globalThis.document={createElement:()=>({setAttribute(){},querySelector(s){return s==='.jc-tale'&&this.innerHTML?.includes('class="jc-tale"')?{}:null},remove(){layer=null}})}
const open=()=>openCase({appendChild(el){layer=el}},s,cb=>onBattle=cb,()=>saves++,()=>closed++,(kind,complete)=>{checking={kind,complete}})
function click(key){
  assert.ok(layer.innerHTML.includes('data-case="'+key+'"'),key)
  layer.onclick({target:{closest:()=>({dataset:{case:key}})},stopPropagation(){}})
}
function readUntil(action){
  const text=[]
  for(let i=0;layer.innerHTML.includes('data-case="next"');i++){
    assert.ok(i<24,'dialogue must lead back to an action')
    text.push(layer.innerHTML)
    click('next')
    if(layer.hidden){
      assert.equal(checking.kind,'range')
      checking.complete()
    }
  }
  assert.ok(layer.innerHTML.includes('data-case="'+action+'"'),action)
  return text.join('')
}
open()
assert.match(layer.innerHTML,/荒木甚内/)
click('next')
assert.match(layer.innerHTML,/黑田佐助/)
click('exit')
open()
assert.match(layer.innerHTML,/黑田佐助/)
readUntil('seal')
assert.match(layer.innerHTML,/人相书/)
assert.match(layer.innerHTML,/jc-actor-171/)
click('ledger')
assert.equal(checking,undefined)
click('seal')
assert.equal(checking.kind,'aya')
click('seal')
click('exit')
assert.equal(s.trial.evidence,0)
assert.equal(closed,1)
checking.complete()
assert.equal(s.trial.evidence,1)
assert.doesNotMatch(layer.innerHTML,/data-case="ledger"[^>]*disabled/)
click('exit')
assert.equal(closed,2)
open()
click('ledger')
assert.equal(checking.kind,'marks')
assert.equal(s.trial.phase,'inspect')
checking.complete()
assert.equal(s.trial.phase,'judge')
assert.match(layer.innerHTML,/定罪收押/)
click('escort')
const offer=readUntil('pledge')
assert.match(offer,/荒木甚内/)
assert.match(offer,/招贤榜/)
assert.match(offer,/三箭全中靶心/)
assert.equal(checking.kind,'range')
click('pledge')
assert.match(readUntil('bridge'),/炸了他的铁山/)
click('bridge')
assert.match(readUntil('battle'),/朝仓义胤/)
click('battle')
assert.equal(layer.hidden,true)
onBattle(false)
assert.equal(layer.hidden,false)
click('battle');onBattle(true)
assert.match(readUntil('repair'),/少主已经关进重牢/)
for(const key of ['repair','recruit','assign','collect'])click(key)
assert.match(layer.innerHTML,/已过秤入库/)
click('exit')
assert.equal(closed,3)
assert.ok(saves>10)
assert.equal(s.trial.done,true)
console.log('一审画像与弹痕、招贤试射、追踪分路、战败重试、擒获少主、中途离开、存档恢复和收铁结算通过')
