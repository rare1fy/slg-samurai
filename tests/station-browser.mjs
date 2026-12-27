import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'
import {openStory,beats} from '../src/land.ts'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const out='.local/station-review'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']})
const errors=[]
const shot=async(page,name)=>page.screenshot({path:out+'/'+name+'.jpg',quality:92})
async function seed(id){
 const s=demonstration()
 openStory(s)
 s.levels.mill=s.levels.farm=1
 s.stock.wood=s.stock.food=9000;s.stock.coin=id===47?60:2600
 s.cells=9;s.guards=6;s.stock.iron=1000
 s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
 const l=s.land
 l.cursor=beats.findIndex(b=>b.id===id)
 l.done=beats.slice(0,l.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 s.step=38+l.done.length;l.members=[170];l.commendationsUsed=['heir']
 l.deskCoin=800;l.cellCoins=[50,40,40,70,50,80,300,400,450]
 s.scene='room'
 if(id===47){
  l.hall='east';l.annexMap=true;s.wingPos=[17.2,-13.05];s.pos=[...s.wingPos]
 }else l.hall='office'
 const page=await browser.newPage({viewport:{width:390,height:694}})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.setDefaultTimeout(45000)
 await page.addInitScript(data=>{
  localStorage.setItem('akamatsu-story-v2',data)
  const raf=window.requestAnimationFrame
  let time=0,prev=-1
  window.requestAnimationFrame=f=>raf(t=>{if(t!==prev){prev=t;time+=86}f(time)})
 },JSON.stringify(s))
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off')
 await page.waitForSelector('main[data-quest="'+id+'"]')
 return page
}
const walk=(page,x,z)=>page.waitForFunction(([x,z])=>{
 const v=document.querySelector('main').dataset.position
 const [u,w]=v.split(',').map(Number)
 let key
 if(Math.abs(x-u)>.22)key=x>u?'d':'a'
 else if(Math.abs(z-w)>.22)key=z>w?'s':'w'
 if(window.down!==key){
  if(window.down)window.dispatchEvent(new KeyboardEvent('keyup',{key:window.down}))
  window.down=key
  if(key)window.dispatchEvent(new KeyboardEvent('keydown',{key}))
 }
 return !key
},[x,z])
const state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
let page
try{
 page=await seed(102)
 await page.waitForSelector('main[data-scene="room"] .price-ground',{timeout:2500}).catch(()=>{})
 await shot(page,'wall')
 await walk(page,0,3.6)
 await page.waitForSelector('main[data-quest="65"]')
 for(const n of [1,2]){
  await page.waitForSelector('[data-care="supply"]')
  await shot(page,'queue'+n)
  await walk(page,-3.6,.07)
  await page.waitForSelector('[data-care="patient"]')
  await page.waitForFunction(()=>!document.querySelector('[data-care="supply"]'))
  assert((await state(page)).land.bandage)
  await shot(page,'carry'+n)
  await page.keyboard.down('s')
  await page.waitForFunction(()=>Number(document.querySelector('[data-care="patient"]')?.getAttribute('aria-valuenow'))>10)
  await page.keyboard.up('s')
  await page.keyboard.down('d')
  await shot(page,'wrap'+n)
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).land.counts[65]===n,n)
  await page.keyboard.up('d')
  const r=await state(page)
  assert.equal(r.land.wounded,4-n)
  assert(!r.land.bandage&&Math.abs(r.wingPos[0]+3.6)<.18)
 }
 await page.waitForSelector('main[data-quest="66"][data-talk="doctor"]')
 await shot(page,'doctor')
 await page.waitForSelector('main[data-quest="66"][data-talk=""]')
 await walk(page,0,3.15)
 await page.waitForSelector('main[data-quest="69"]')
 await shot(page,'hire')
 await page.waitForSelector('main[data-scene="city"]')
 await shot(page,'town')
 console.log('Clinic hire → town', (await state(page)).land.done.slice(-6))
 await page.close()
 page=await seed(47)
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).deposit.paid.coin===60)
 assert.equal((await state(page)).stock.coin,0)
 await shot(page,'empty')
 for(const [x,z] of [[17.2,-10.9],[0,-10.9],[0,11.28]])await walk(page,x,z)
 await shot(page,'desk')
 await walk(page,-3.1,11.28)
 const paid=await state(page)
 assert.equal(paid.land.deskCoin,0)
 assert(paid.stock.coin>=800)
 assert.equal(paid.deposit.paid.coin,60)
 await shot(page,'collected')
 for(const [x,z] of [[0,11.28],[0,-10.9],[17.2,-10.9],[17.2,-13.05]])await walk(page,x,z)
 await page.waitForSelector('main[data-quest="48"]')
 await shot(page,'rehired')
 console.log('Desk to annex payment OK')
 assert.deepEqual(errors,[])
}catch(e){
 if(page&&!page.isClosed()){
  await shot(page,'failed')
  console.log(await page.locator('main').evaluate(el=>({...el.dataset})))
 }
 throw e
}finally{await browser.close()}
