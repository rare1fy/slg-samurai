// Real time, regular touches. Start with an archive exported by gate-natural.
// No calls to scene internals, no fixture patches or skipped performances.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {tapPx,pxScreen} from './touch-px.mjs'
import {recordHandoffs} from './readout.mjs'
import {beats,prisonStops} from '../src/land.ts'
import {defensePay} from '../src/quest-payout.ts'
const dir=process.env.ESCORT_CAPTURE||'.local/qa-escort'
const source=process.env.ESCORT_SAVE||'.local/qa-gate/current/claim.json'
const key='akamatsu-story-v2',keys=[key,'akamatsu-battle-story-v1']
const snap=JSON.parse(readFileSync(source,'utf8')),start=JSON.parse(snap[key])
assert.ok(start.land.done.includes(62))
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/events.log','Source '+source+'\n')
const log=(...a)=>{const s=new Date().toISOString()+' '+a.join(' ');console.log(s);appendFileSync(dir+'/events.log',s+'\n')}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
const cdp=await page.context().newCDPSession(page)
await recordHandoffs(page,log)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);log(e.stack)})
page.setDefaultTimeout(24000)
const wait=ms=>page.waitForTimeout(ms)
const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
const view=()=>page.evaluate(()=>{
 const f=document.querySelector('#land-scene'),d=document.querySelector('main').dataset
 return {...d,page:window.samuraiInspect?.page,panels:window.samuraiInspect?.screens,
   film:f?f.dataset.scene+'-'+f.dataset.step:'',actor:document.querySelector('.film-speech:not([hidden])')?.dataset.actor}
})
async function save(name){
 const data=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v)),keys)
 writeFileSync(dir+'/'+name+'.json',JSON.stringify(data))
 const s=JSON.parse(data[key])
 log('save',name,s.land.cursor,s.land.defensePanel,JSON.stringify(s.stock),s.land.prisonStop)
 return s
}
async function shot(name){
 const d=await view()
 log('shot',name,d.cursor,d.scene,d.stop,d.position,d.film,d.actor,d.page,d.panels?.join(','))
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:91})
}
const frames={}
async function filmUntil(test,timeout=54000){
 const limit=Date.now()+timeout
 while(Date.now()<limit){
  const v=await view()
  if(test(v))return
  const id=v.film||v.actor&&'speaker-'+v.actor||v.stop||beats[+v.cursor]?.transfer
  if(id){
   frames[id]=(frames[id]??0)+1
   await shot(id+'-'+String(frames[id]).padStart(2,'0'))
  }
  await wait(428)
 }
 throw Error('Waiting '+test+' saw '+JSON.stringify(await view()))
}
async function drag(axis,goal,at){
 const v=await view(),delta=goal-Number(v.position.split(',')[axis])
 if(Math.abs(delta)<.29)return
 const sign=Math.sign(delta),origin={x:152,y:524}
 const to={x:origin.x+(axis?0:sign*85),y:origin.y+(axis?sign*85:0)}
 const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]})
 log('drag',axis,goal,'from',v.position)
 await touch('touchStart',origin)
 try{
  await touch('touchMove',to)
  await page.waitForFunction(([axis,goal,sign,pos,stop,at])=>{
   const d=document.querySelector('main').dataset
   const [x,z]=d.position.split(',').map(Number)
   return d.cursor!==pos||d.stop!==stop||Math.hypot(x-at[0],z-at[1])<.89||sign*(goal-[x,z][axis])<.27
  },[axis,goal,sign,v.cursor,v.stop,at],{timeout:6000})
 }finally{await touch('touchEnd')}
}
const merit=page=>page.waitForFunction(()=>window.samuraiInspect?.screens.includes('quest_merit'))
try{
 await page.addInitScript(data=>{
  if(!sessionStorage.entered){
   sessionStorage.entered='1'
   for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)
  }
 },snap)
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1',{timeout:120000})
 await page.waitForSelector('main[data-step="'+start.step+'"]')
 if(beats[start.land.cursor].scene==='escort'){
  if(!start.land.defensePaid){
   await filmUntil(v=>v.film==='escort-claim')
   await pxScreen(page,'mine_board')
   await wait(600);await shot('claim')
   const before=await save('claim')
   assert.equal(before.land.defensePanel,'claim')
   await page.touchscreen.tap(88,42);await wait(630)
   assert.equal((await view()).film,'escort-claim')
   assert.ok(!(await read()).land.defensePaid)
   await tapPx(page,'mine_accept')
   await pxScreen(page,'ceremony_reward')
   const paid=await save('paid')
   assert.equal(paid.land.defensePanel,'receipt')
   for(const [k,n] of Object.entries(defensePay))assert.equal(paid.stock[k]-before.stock[k],n,k)
   assert.ok(paid.land.defensePaid)
  }
  if((await read()).land.defensePanel==='receipt'){
   await pxScreen(page,'ceremony_reward')
   await wait(1240);await shot('paid')
   await tapPx(page,'ceremony_reward_prize_0')
   await pxScreen(page,'shared_prize')
   await shot('details')
   await page.touchscreen.tap(46,575)
   await pxScreen(page,'shared_prize',false)
   assert.equal((await view()).film,'escort-receipt')
   await tapPx(page,'ceremony_reward_next')
  }
  await filmUntil(v=>v.stop==='outer'&&!v.film)
  await wait(1200);await shot('outside');await save('outside')
 }
 for(let i=0;i<7;i++){
  const v=await view(),b=beats[+v.cursor]
  if(b.hall!=='blackwall'||v.page)break
  const target=prisonStops[v.stop]||b,id=v.stop||(b.transfer==='warden'?'envoy':b.transfer)
  if(id==='cell')await drag(1,target.at[1],target.at)
  if(b.transfer!=='warden'){
   await drag(0,target.at[0],target.at);if(id!=='cell')await drag(1,target.at[1],target.at)
  }
  await shot(id)
  await filmUntil(w=>w.stop!==v.stop||w.cursor!==v.cursor||w.page,18000)
  await save('after-'+id)
  await wait(295);await shot('after-'+id)
 }
 if(!(await read()).land.commendationUse){
  await merit(page)
  await wait(850);await shot('merit')
  const a=await save('merit')
  assert.ok(a.land.prisoners.includes(133))
  assert.equal(a.land.commendationClaim,'heir')
  assert.ok(!a.land.commendationsUsed?.includes('heir'))
  const during=beats[a.land.cursor].transfer==='warden'
  if(during){
   assert.equal(!!a.land.commendationReply,false)
   await wait(1020)
   assert.equal((await view()).page,'嘉奖令-领')
   await page.reload()
   await merit(page)
   await wait(820);await shot('merit-reload')
  }
  await tapPx(page,'嘉奖-收')
  if(during){
   await page.waitForSelector('.film-speech[data-actor="141"]:not([hidden])')
   await wait(504);await shot('reply')
   const reply=await save('reply')
   assert.equal(reply.land.commendationReply,true)
   assert.equal(reply.land.commendationClaim,undefined)
  }
  await filmUntil(v=>v.page==='嘉奖令-用')
 }
 await merit(page)
 await wait(540);await shot('use')
 assert.equal((await save('use')).land.commendationUse,'heir')
 await tapPx(page,'嘉奖-用')
 await page.waitForSelector('main[data-quest="102"][data-scene=room]')
 await wait(1540);await shot('clinic')
 const full=await save('clinic')
 assert.deepEqual(full.land.commendationsUsed.filter(k=>k==='heir'),['heir'])
 assert.deepEqual(errors,[])
 log('PASS chapter payout, wagon, prison, commendation, return and use')
}catch(e){
 log(e.stack)
 await shot('failed').catch(()=>{})
 await save('last').catch(()=>{})
 throw e
}finally{await browser.close()}