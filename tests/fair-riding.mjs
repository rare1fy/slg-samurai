// Use the ordinary rehearsal entrance, original clock and on-screen controls.
// No scene shortcuts. The horse steers from genuine held touch points.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {pxScreen,tapPx,touchPoint} from './touch-px.mjs'

const out=process.env.FAIR_CAPTURE||'.local/qa-fair-riding'
const url=pathToFileURL(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html').href
const width=Number(process.env.FAIR_WIDTH)||390,height=Number(process.env.FAIR_HEIGHT)||740
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const video=process.env.FAIR_VIDEO?{dir:out,size:{width,height}}:undefined
const page=await browser.newPage({viewport:{width,height},hasTouch:true,recordVideo:video})
const cdp=await page.context().newCDPSession(page)
page.setDefaultTimeout(30000)
const events=[],errors=[]
const note=(kind,value)=>{events.push({at:new Date().toISOString(),kind,value});console.log(kind,value)}
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
const text=k=>page.evaluate(key=>PXUI.node('fair_'+key).vars.v,k)
const tap=k=>tapPx(page,'fair_'+k)
const panel=k=>pxScreen(page,'fair_'+k)
const ride=page.locator('#horse-fair[data-mode=ride]')
const canvas=ride.locator('canvas')
const time=()=>text('ride_timer')
const paused=on=>page.waitForFunction(v=>PXUI.node('fair_ride_break').visible===v,on)
const balance=()=>{
 const needle=PXUI.rect('fair_ride_needle'),track=PXUI.rect('fair_ride_track')
 return needle&&track?(needle.x+needle.w/2-track.x)/track.w:NaN
}
const shot=async name=>page.screenshot({path:out+'/'+name+'.jpg',quality:92})
const clock=()=>page.waitForTimeout(440)
const start=(x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
const move=(x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y,id:1}]})
const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
async function preview(index,name){
 await panel('main')
 await clock()
 if(index===2){
  // Last round is partially below the viewport until the player scrolls.
  const {x,y}=await touchPoint(page,'fair_row1')
  await start(x,y)
  for(let i=1;i<=6;i++)await move(x,y-width*i*.036)
  await release();await clock()
 }
 await tap('row'+index);await panel('preview');await clock()
 assert.equal(await text('preview_name'),name)
 await shot('preview-'+index)
 await tap('preview_rules');await panel('info');await clock()
 const lines=await Promise.all([0,1,2].map(i=>text('line'+i)))
 note('rules',lines)
 assert.match(lines.join(''),index===2?/阵旗/:/收缰/)
 await shot('rules-'+index)
 await tap('info_back');await panel('preview');await clock()
 await tap('play');await ride.waitFor();await panel('ride');await clock()
 assert.equal(await ride.locator(':scope > :not(canvas)').count(),0)
 assert.equal(await page.evaluate(()=>PXUI.node('fair_ride_controls').visible),index===1)
 assert.equal(await page.evaluate(()=>PXUI.node('fair_ride_meter').visible),index===1)
 if(index===1){
  // Relative vertical positioning must not stretch the strip behind the seal.
  const sizes=await page.evaluate(()=>{
   const ink=PXUI.rect('fair_ride_meter_ink'),button=PXUI.rect('fair_ride_reins')
   return ink&&button&&[ink.h/ink.w,ink.y+ink.h<button.y]
  })
  assert(sizes&&Math.abs(sizes[0]-42/350)<.01&&sizes[1])
 }
 assert.match(await text('ride_hint'),index===2?/按住场地/:/收缰/)
 assert.equal(await time(),index===2?'01:00':'00:20')
 await shot('start-'+index)
}
async function result(name,expected){
 await panel('result');await clock()
 const message=await text('result_message'),score=Number(await text('score_total'))
 note(name,{message,score});await shot(name)
 assert.match(message,expected)
 return score
}
async function pause(){
 await tap('ride_pause');await paused(true)
 const before=await time()
 await page.touchscreen.tap(width*.82,height*.81)
 await paused(true)
 await shot('paused-'+(await page.evaluate(()=>PXUI.node('fair_ride_controls').visible)?'reins':'flags'))
 await page.waitForTimeout(1150)
 assert.equal(await time(),before)
 await tap('ride_continue');await paused(false)
 note('resumed',before)
}
try{
 await page.goto(url+'?intro=off&pxinspect=1#fair',{timeout:120000})
 await panel('main')
 const total=Number(await text('total'))
 await preview(1,'御马术')
 const button=await touchPoint(page,'fair_ride_reins')
 const tighten=()=>page.touchscreen.tap(button.x,button.y)
 await tighten()
 await page.waitForTimeout(400)
 await pause()
 // Read the rendered indicator, then tap as it drifts down towards centre.
 let captured=false
 const begin=Date.now()
 while(await ride.count()&&Date.now()-begin<44000){
  const v=await page.evaluate(balance)
  if(v<.47)await tighten()
  if(!captured&&Date.now()-begin>1400){await shot('reins');captured=true}
  await page.waitForTimeout(45)
 }
 note('rein-time-ms',Date.now()-begin)
 assert.equal(await result('steady',/^稳缰 20\.0 秒/),200)
 await tap('again');await panel('ride');await clock()
 await tighten()
 await page.waitForFunction(()=>PXUI.node('fair_ride_reins').disabled)
 assert(await page.evaluate(balance)<.02)
 await page.waitForTimeout(320)
 await shot('falling')
 const fallen=await result('fall',/^稳缰 /)
 assert(fallen>0&&fallen<100)
 assert.equal(await text('result_message'),'稳缰 '+(fallen/10).toFixed(1)+' 秒')
 await tap('ok')
 await preview(2,'回旗竞速')
 // Pausing or dismissing the overlay must not also press the ground.
 await pause()
 await page.waitForTimeout(1120)
 assert.equal(await time(),'01:00')
 assert.equal(await page.evaluate(()=>PXUI.node('fair_ride_prompt').visible),true)
 const bounds=await canvas.boundingBox()
 function project(x,z){
  return [bounds.x+bounds.width*(.5+x/13.42),bounds.y+bounds.height*.5+bounds.width*z*Math.sin(1.159)/13.42]
 }
 const steer=async(x,z,ms)=>{
  await move(...project(x,z))
  await page.waitForTimeout(ms)
 }
 await start(...project(-2.94,3.45))
 const collision=await page.evaluate(async()=>{
  let before=60
  const deadline=performance.now()+7500
  while(performance.now()<deadline){
   const [min,sec]=PXUI.node('fair_ride_timer').vars.v.split(':').map(Number)
   const after=min*60+sec
   const hint=PXUI.node('fair_ride_hint').vars.v
   if(PXUI.node('fair_ride_prompt').visible&&hint.includes('撞倒阵旗'))return {before,after,hint}
   before=after
   await new Promise(requestAnimationFrame)
  }
 })
 note('collision',collision)
 assert.match(collision.hint,/罚时 5 秒/)
 // The impact can also cross a whole-second boundary on the same frame.
 assert([5,6].includes(collision.before-collision.after))
 await page.waitForTimeout(420);await shot('hit')
 await release();await pause()
 await tap('ride_pause');await paused(true)
 await tap('ride_retire')
 assert.equal(await result('retire',/已绕过 0 \/ 5 面旗/),0)
 await tap('again');await panel('ride');await clock()
 const began=Date.now()
 await start(...project(-4.65,4.52))
 await page.waitForTimeout(1730)
 for(const [i,[x,z]] of [[-4.52,3.45],[.19,-.26],[-2.18,-6.95],[4.31,-5.69],[1.58,1.58]].entries()){
  if(i===1)await steer(-4,2.1,560)
  await move(...project(x,z))
  await page.waitForFunction(n=>PXUI.node('fair_ride_count').vars.v===(n===5?'返回起点':'绕旗 '+n+'/5'),i+1,{timeout:5500})
  note('flag',[await text('ride_count'),await time()])
  await page.waitForTimeout(260)
  if(i===0||i===4)await shot('flag-'+(i+1))
 }
 await move(...project(0,6.54));await panel('result')
 await release()
 note('route-ms',Date.now()-began)
 assert.equal(await result('finish',/^用时 /),200)
 await tap('ok');await panel('main')
 assert.equal(Number(await text('total')),total+400+fallen)
 assert.match(await text('count1'),/1 \/ 3$/)
 assert.match(await text('count2'),/1 \/ 3$/)
 assert.deepEqual(errors,[])
 note('PASS','御马术稳缰和落马，回旗竞速撞旗罚时、暂停和五旗回场')
}catch(e){
 await shot('failed')
 note('last',await page.evaluate(()=>[document.querySelector('#horse-fair')?.dataset.mode,window.PXUI?.node('fair_ride_count').vars,window.samuraiInspect?.screens]))
 throw e
}finally{
 writeFileSync(out+'/events.json',JSON.stringify({events,errors},null,2)+'\n')
 const capture=page.video()
 await page.close()
 if(capture)await capture.saveAs(out+'/riding.webm')
 await browser.close()
}
