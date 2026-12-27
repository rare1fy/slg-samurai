import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {demonstration} from '../src/game.ts'
import {posts} from '../src/design.ts'
import {beats,openStory} from '../src/land.ts'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const dir='.local/warehouse-test/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:360,height:640}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
p.setDefaultTimeout(13000)
const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
const shot=async name=>p.screenshot({path:dir+name+'.jpg',quality:91})
const ui=id=>p.locator('[data-act="'+id+'"]:visible').first()
const tap=async id=>{console.log(id);await ui(id).click()}
const task=id=>p.locator('main[data-quest="'+id+'"]').waitFor()
const s=demonstration()
openStory(s);s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
s.land.cursor=beats.findIndex(b=>b.id===49);s.land.done=beats.slice(0,s.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
s.step=38+s.land.done.length
s.stock.coin=s.stock.wood=s.stock.iron=s.stock.food=5000
s.scene='city';s.dialogue='';s.levels.castle=2
s.seen.push('stores','storekeepers','sendKeepers','fortify')
await p.addInitScript(()=>{if(window.name)localStorage.setItem('akamatsu-story-v2',window.name)})
const open=async data=>{
 await p.evaluate(s=>window.name=s,JSON.stringify(data))
 await p.goto(pathToFileURL('dist/index.html').href+'?intro=off&start='+data.step)
}
try{
 await open(s)
 let q=49
 for(const i of [4,5,3]){
  await task(q);await p.waitForTimeout(920)
  await tap('修建-'+i);await p.waitForTimeout(400);await shot('works'+i)
  assert((await state()).campaign.ready.includes(i))
  await task(++q)
 }
 const data=await state()
 data.scene='prison';data.pos=[...posts.claim.gate];data.workTime=0
 await open(data)
 for(let k=0;k<4;k++){
  await ui('领取工人').waitFor();await p.waitForTimeout(430)
  if(k===0){
   const positions=await p.locator('#sheet .prize-frame').evaluateAll(els=>els.map(e=>e.offsetTop))
   assert(positions.length===3&&new Set(positions).size===1)
  }
  await shot('hire'+k);await tap('领取工人')
 }
 for(const i of [4,5,3]){
  await task(++q);await p.waitForTimeout(1250)
  await tap('staff-'+i)
  const slots=p.locator('#sheet .join-slots>span')
  assert.equal(await slots.count(),4)
  await tap('入驻-'+i);await p.waitForTimeout(290)
  assert.equal(await p.locator('#sheet .join-slots img').count(),1)
  assert(await ui('入驻-'+i).isDisabled())
  await shot('post'+i)
  await tap('关')
 }
 await task(56)
 for(const i of [4,5,3])assert((await state()).campaign.workers.includes(i))
 assert.deepEqual(errors,[])
 console.log('Three builds, four cards, three four-slot assignments passed')
} catch(e){
 await shot('error');console.error(await p.evaluate(()=>[document.querySelector('main')?.dataset,document.querySelector('#sheet:not([hidden])')?.innerText]))
 throw e
} finally{await browser.close()}

