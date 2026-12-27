// Real pointer input, one disposable Chrome page and three untouched saves.
// node tests/first-chapter-browser.mjs
import assert from 'node:assert/strict'
import {appendFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {pxScreen,touchPoint} from './touch-px.mjs'

const html=process.env.SAMURAI_HTML||'.local/qa-25/mine2/index.html'
const directory=process.env.FIRST_CHAPTER_SAVES||'.local/qa-18/fresh/2026-12-27T12-36-20-110Z/saves'
const output=join('.local/qa-25/chapter-audit',new Date().toISOString().replace(/[:.]/g,'-'))
mkdirSync(output,{recursive:true})
function log(event,detail){
 const entry=JSON.stringify({time:new Date().toISOString(),event,...detail})
 appendFileSync(join(output,'events.jsonl'),entry+'\n')
 console.log(entry)
}
const files={intro:'step-32-talk-prison-0-0.json',bridge:'step-32-talk-city-0-0.json',farm:'step-34-talk-prison-0-0.json'}
const fixtures=Object.fromEntries(Object.entries(files).map(([key,file])=>[key,JSON.parse(readFileSync(join(directory,file),'utf8'))]))
const slot='akamatsu-story-v2'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
page.setDefaultTimeout(30000)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);log('error',{error:e.stack})})
log('start',{html,output,directory,files})
const inspect=()=>page.evaluate(slot=>{
 const d=document.querySelector('main')?.dataset,ui=window.PXUI
 const read=id=>ui?.node(id)?.vars?.v
 const state=JSON.parse(localStorage.getItem(slot)||'null')
 const model=window.samuraiInspect
 return {
  step:d?.step,scene:d?.scene,phase:d?.phase,position:d?.position,talk:d?.talk,modal:model?.page,screens:model?.screens,
  title:read('mine_title'),marks:[0,1,2,3].map(i=>read('mine_mark_'+i)).join(''),button:read('mine_accept'),
  badge:read('home_defense_time'),clock:read('mine_expiry'),deadline:state?.trial?.firstUntil,
  siege:state?.trial?.defenseUntil,paid:state?.trial?.chapterPaid,trial:state?.trial?.phase,
  hero:state?.hero,seen:state?.seen.slice(-3),bridge:state?.bridgeEntry,
  cue:document.querySelector('#story:not([hidden])')?.dataset.cue,
  contact:!!document.querySelector('[data-act="接应"]'),
  battle:!!document.querySelector('#battle,#mine-chapter,#inspection')
 }
},slot)
async function snap(name){
 const state=await inspect()
 log('shot',{name,...state})
 await page.screenshot({path:join(output,name+'.png')})
 assert.deepEqual(errors,[])
 return state
}
async function press(key){
 const p=await touchPoint(page,key)
 log('touch',{key,...p})
 await page.touchscreen.tap(p.x,p.y)
}
async function ready(name){
 const seed=JSON.parse(fixtures[name][slot])
 await page.waitForFunction(({step,scene})=>{
  const d=document.querySelector('main')?.dataset
  return d?.step===String(step)&&d.scene===scene&&window.samuraiInspect&&
   !document.querySelector('#loading:not([hidden]),#wipe:not([hidden])')
 },{step:seed.step,scene:seed.scene},{timeout:90000})
 await pxScreen(page,name==='intro'?'mine_board':'home_defense')
 await page.waitForTimeout(850)
}
async function open(name){
 const url=pathToFileURL(html)
 url.search='?intro=off&pxinspect=1&chapterSave='+name
 await page.goto(url.href,{timeout:120000})
 await ready(name)
}
function seconds(value){
 assert.match(value,/^\d\d:\d\d:\d\d$/)
 return value.split(':').reduce((sum,n)=>sum*60+Number(n),0)
}
function board(state,marks,intro){
 assert.ok(state.screens.includes('mine_board')&&!state.screens.includes('quest_book'))
 assert.equal(state.title,'得力干将')
 assert.equal(state.marks,marks)
 assert.equal(state.button,intro?'前往':'知道了')
 assert.ok(seconds(state.clock)>0)
 assert.ok(!state.paid&&!state.siege)
}
function play(state,seed){
 assert.equal(state.step,String(seed.step))
 assert.equal(state.scene,seed.scene)
 assert.equal(state.hero,seed.hero)
 assert.equal(state.trial,seed.trial.phase)
 assert.deepEqual(state.seen,seed.seen.slice(-3))
 assert.equal(state.phase,'play')
 assert.ok(state.screens.includes('home_defense')&&!state.screens.includes('home_city'))
 assert.ok(!state.modal&&!state.talk&&!state.cue&&!state.contact&&!state.battle&&!state.bridge)
 assert.ok(!state.paid&&!state.siege)
 assert.ok(seconds(state.badge)>0)
}
async function progress(name,marks){
 const seed=JSON.parse(fixtures[name][slot])
 await open(name)
 const initial=await snap(name+'-badge')
 play(initial,seed)
 await press('home_defense')
 await pxScreen(page,'mine_board')
 await page.waitForTimeout(580)
 const card=await snap(name+'-goals')
 board(card,marks,false)
 assert.ok(seconds(card.clock)<=seconds(initial.badge))
 await press('mine_accept')
 await pxScreen(page,'mine_board',false)
 await pxScreen(page,'home_defense')
 await page.waitForTimeout(1700)
 const closed=await snap(name+'-closed')
 play(closed,seed)
 assert.equal(closed.position,initial.position)
 assert.ok(seconds(closed.badge)<seconds(initial.badge))

 // pagehide persists the game's actual save, including migration of an
 // old slot that didn't have the clock. Don't reimport the fixture.
 await page.reload({timeout:120000})
 await ready(name)
 const resumed=await snap(name+'-resumed')
 play(resumed,seed)
 assert.ok(Number.isFinite(resumed.deadline),'missing persisted deadline')
 if(closed.deadline)assert.equal(resumed.deadline,closed.deadline)
 assert.ok(seconds(resumed.badge)<=seconds(closed.badge),'timer restarted')
 await press('home_defense')
 await pxScreen(page,'mine_board')
 await page.waitForTimeout(550)
 const again=await snap(name+'-resumed-goals')
 board(again,marks,false)
 assert.equal(again.deadline,resumed.deadline)
 assert.ok(seconds(again.clock)<=seconds(resumed.badge))
 await press('mine_accept')
 await pxScreen(page,'mine_board',false)
 await pxScreen(page,'home_defense')
 await page.waitForTimeout(650)
 play(await inspect(),seed)
 const saved=await page.evaluate(key=>localStorage.getItem(key),slot)
 writeFileSync(join(output,name+'-resumed.json'),JSON.stringify({[slot]:saved}))
}
try{
 await page.addInitScript(saves=>{
  const key=new URL(location.href).searchParams.get('chapterSave')
  if(!key||!saves[key]||sessionStorage.getItem('chapterSeed')===key)return
  for(const [k,v] of Object.entries(saves[key]))localStorage.setItem(k,v)
  sessionStorage.setItem('chapterSeed',key)
 },fixtures)
 await open('intro')
 board(await snap('intro'),'！！！！',true)
 await press('mine_accept')
 await pxScreen(page,'mine_board',false)
 await page.waitForSelector('[data-act="接应"]',{state:'attached'})
 assert.ok((await snap('intro-contact')).contact)
 await progress('bridge','✓！！！')
 await progress('farm','✓✓！！')
 log('pass',{errors,output})
}catch(error){
 log('failed',{message:error.stack})
 await snap('failure').catch(()=>{})
 throw error
}finally{await browser.close()}
