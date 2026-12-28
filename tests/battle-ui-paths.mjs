// Exercise the shipped renderer through real touches. Standalone combat tests
// have no PXUI host and cannot detect a legacy panel taking over one route.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import {demonstration,start} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {auto,createRoster} from '../src/battle/combat.ts'
import {moveParty,points} from '../src/campaign.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {pxScreen,tapPx,touchPoint} from './touch-px.mjs'

const out='.local/battle-ui-paths'
mkdirSync(out,{recursive:true})
const server=await preview({configFile:false,build:{outDir:resolve(process.argv[2]||'dist/online')},preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
async function run(stage,width,height){
 const farm=stage===2,road=stage===4
 const game=farm?start():demonstration(),r=createRoster()
 if(farm){
  Object.assign(game,{scene:'city',step:32,dialogue:'',phase:'talk',seen:['shortage','32','farm'],cells:6,guards:7,released:2,pos:[0,21.58]})
  Object.assign(game.stock,{coin:9000,food:3000,wood:1200,iron:120,jade:100})
  Object.assign(game.levels,{mill:1,prison:2})
  game.assigned.mill=true
  r.wins=[1]
 }else{
  game.step=mainQuestCount
  const dst=points.filter(p=>p.kind!=='chest')[stage-4],index=points.indexOf(dst)
  Object.assign(game.campaign,{opened:dst.area,cleared:dst.area-1,won:points.slice(0,index).map((_,i)=>i),party:points[Math.max(index-1,0)].at.slice()})
  assert(moveParty(game,index))
  auto(r,stage)
  if(road)r.road={slots:[3,-1,-1,170,-1],aya:1,hunter:1}
 }
 r.experience=9000
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:'Android 14 Mobile'})
 page.setDefaultTimeout(22000)
 const errors=[]
 // The mobile build names each image after its content. Lose the farm's
 // first request and require the real sprite to recover on this screen.
 const hash=createHash('sha256').update(readFileSync('ui/assets/mono-upgrade.webp')).digest('hex').slice(0,24)
 let requests=0
 if(farm)await page.route('**/assets/'+hash+'.webp',route=>++requests===1?route.abort('failed'):route.continue())
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const shot=name=>page.screenshot({path:out+'/'+stage+'-'+name+'.png'})
 const tap=k=>tapPx(page,k)
 await page.addInitScript(({sid,bid,game,r})=>{
  localStorage.setItem(sid,JSON.stringify({...game,saved:Date.now()}))
  localStorage.setItem(bid,JSON.stringify(r))
 },{sid:autoSlot(false),bid:battleSlot(),game,r})
 try{
  await page.goto(server.resolvedUrls.local[0]+'?intro=off&pxinspect=1',{waitUntil:'commit'})
  await page.locator('#loading').waitFor({state:'hidden'})
  if(farm)await page.locator('#markers [data-act="开战"]').first().tap()
  await pxScreen(page,'road_deploy')
  if(farm)assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_start').disabled),true)
  await tap('road_deploy_auto')
  await page.waitForFunction(()=>{
   const {img,assetMap}=PXUI._st,icon=PXUI.node('road_deploy_tag0_arrow').src
   return icon==='assets/mono-upgrade.webp'&&img.get(assetMap[icon])?.ok&&!PXUI.node('road_deploy_start').disabled
  })
  assert.equal(await page.locator('#battle .bt-up-btn,#battle .bt-card,#battle .bt-deck:visible').count(),0)
  if(farm)assert.ok(requests>=2,'upgrade sprite must recover after an interrupted request')
  const count=farm||road?2:5
  for(let i=0;i<count;i++){
   const {x,y}=await touchPoint(page,'road_deploy_unit'+i)
   assert.ok(x>0&&x<width&&y>0&&y<height)
  }
  const upgrades=await page.evaluate(()=>PXUI._ed.hits().filter(({sid})=>/^road_deploy_tag\d_up$/.test(sid)).map(({sid})=>sid))
  assert.equal(upgrades.length,count)
  for(const id of upgrades)await touchPoint(page,id)
  await page.waitForTimeout(350)
  await shot('formation')
  if(!farm&&!road){
   for(const i of [1,2,0])await tap('road_deploy_filter'+i)
   await tap('road_deploy_buff')
   await shot('buff')
   await tap('road_deploy_clear')
  }
  await tap('road_deploy_start')
  await pxScreen(page,'road_action')
  await page.waitForFunction(()=>PXUI.node('road_action_speed').vars.value==='1 ×')
  await tap('road_action_speed')
  await page.waitForFunction(()=>PXUI.node('road_action_speed').vars.value==='2 ×')
  await page.waitForTimeout(1000)
  await shot('fighting')
  await tap('road_action_skip')
  await page.waitForFunction(()=>PXUI.isShown('ceremony_win')||PXUI.isShown('ceremony_loss'),undefined,{timeout:90000})
  await shot('result')
  assert.deepEqual(errors,[])
  console.log('PASS',stage,width,height,upgrades.length,'upgrades, cards, HUD, speed, settlement')
 }catch(e){
  await shot('failed')
  console.error(stage,errors,await page.evaluate(()=>[document.querySelector('#battle')?.dataset.phase,window.samuraiInspect?.screens,window.PXUI?._ed.hits().map(h=>h.sid).slice(-25)]))
  throw e
 }finally{await page.close()}
}
try{
 for(const args of [[2,390,844],[47,320,568],[4,412,823]])if(!process.argv[3]||process.argv.includes(String(args[0])))await run(...args)
}finally{
 await browser.close()
 server.httpServer.closeAllConnections()
 server.httpServer.close()
}
