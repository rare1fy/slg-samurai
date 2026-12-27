// Follow the formation gestures at #1344, #1351, #1363 and #1367. This
// check enters and leaves deployment without starting another battle.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {battleSlot} from '../src/saves.ts'
import {enemyCard,pxScreen,tapPx,touchPoint} from './touch-px.mjs'

const dir=process.env.BLOCKADE_CAPTURE||'.local/qa-blockade-return'
const url=pathToFileURL(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html').href
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:740}})
page.setDefaultTimeout(120000)
const cdp=await page.context().newCDPSession(page)
const marker=page.locator('#markers [data-act="pt-11"]').first()
const army=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),battleSlot())
const events=[],errors=[]
page.on('pageerror',e=>errors.push(e.message))
async function capture(name,slots){
 await page.waitForTimeout(520)
 const {road,experience,wins}=await army()
 events.push({name,slots:road.slots,experience,wins})
 await page.screenshot({path:dir+'/'+name+'.png'})
 if(slots)assert.deepEqual(road.slots,slots)
}
async function open(){
 await marker.tap()
 await enemyCard(page).tap()
 await pxScreen(page,'road_deploy')
 await page.waitForTimeout(480)
}
async function exit(){
 await tapPx(page,'exit')
 await page.locator('#battle').waitFor({state:'detached'})
 await marker.waitFor()
 await page.waitForTimeout(720)
}
async function drag(a,b,cancel=false){
 const start=await touchPoint(page,'slot-'+a),end=await touchPoint(page,'slot-'+b)
 const now=Date.now()
 for(let i=0;i<=8;i++){
  const x=start.x+(end.x-start.x)*i/8,y=start.y+(end.y-start.y)*i/8
  await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y,id:1}]})
  await page.waitForTimeout(38)
 }
 await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
 events.push({start,end,cancel,ms:Date.now()-now})
 await page.waitForTimeout(410)
}
try{
 await page.goto(url+'?intro=off&pxinspect=1#blockade')
 await page.locator('main[data-talk="p3-0"][data-line="9"]').waitFor()
 await page.locator('main[data-phase="play"][data-talk=""]').waitFor()
 await page.waitForTimeout(1600)
 await open()
 const before=await army()
 const front=[4,3,153,170,-1],back=[153,170,4,3,-1]
 await drag(1,4);await drag(0,1);await drag(4,0)
 await capture('1344-swapped',front)
 await drag(2,0,true)
 assert.deepEqual((await army()).road.slots,front)
 await drag(2,0);await drag(3,1)
 await capture('1352-reversed',back)
 await exit();await open()
 await capture('1362-reopened',back)
 await drag(2,0);await drag(3,1)
 await capture('1364-front',front)
 await exit()
 await marker.tap()
 await enemyCard(page).waitFor()
 await capture('1366-target',front)
 await enemyCard(page).tap()
 await pxScreen(page,'road_deploy')
 await capture('1367-saved',front)
 await exit()
 await capture('1368-map',front)
 const after=await army()
 assert.equal(after.experience,before.experience)
 assert.deepEqual(after.wins,before.wins)
 assert(!after.wins.includes(13))
 assert.deepEqual(errors,[])
 console.log('PASS retained formation, cancelled drag, reversed and restored occupied slots, no combat or XP change.')
}finally{
 writeFileSync(dir+'/events.json',JSON.stringify({events,errors},null,2)+'\n')
 await browser.close()
}
