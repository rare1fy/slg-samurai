// Normal-speed checks through the real profile switch. No debug game commands.
import {chromium} from 'playwright-core'
import {tapPx,pxScreen} from './touch-px.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const dir=process.env.STATION_DEMO_CAPTURE||'.local/qa-station/free'
const html=process.env.SAMURAI_HTML||'dist/index.html'
const file=process.env.STATION_GATE_SAVE||'.local/qa-24/ride-horse/dojo.json'
const save=JSON.parse(readFileSync(file,'utf8'))
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
page.setDefaultTimeout(24000)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
const wait=ms=>page.waitForTimeout(ms)
async function state(){
 return page.evaluate(()=>{
  const d=document.querySelector('main').dataset
  return {pose:d.station?.split(',').map(Number),scene:d.scene,lens:d.lens,dialogue:d.talk,phase:d.phase,page:window.samuraiInspect?.page}
 })
}
async function shot(id){
 await wait(400)
 console.log(id,JSON.stringify(await state()))
 await page.screenshot({path:dir+'/'+id+'.jpg',quality:93})
}
async function go(x){
 const sign=Math.sign(x-(await state()).pose[0]),key=sign<0?'a':'d'
 await page.keyboard.down(key)
 try{
  await page.waitForFunction(([x,sign])=>{
   const d=document.querySelector('main').dataset
   if(d.lens!=='perspective'||document.querySelector('#wipe:not([hidden])'))throw Error('view changed')
   return sign*(x-Number(d.station.split(',')[0]))<.085
  },[x,sign],{timeout:13000})
 }finally{await page.keyboard.up(key)}
 assert.ok(Math.abs((await state()).pose[0]-x)<.38)
}
const active=scene=>page.waitForFunction(scene=>{
 const d=document.querySelector('main').dataset
 return d.scene===scene&&d.phase==='play'&&!d.talk&&!document.querySelector('#wipe:not([hidden])')
},scene,{timeout:65000})
async function profile(id){
 await tapPx(page,'头像')
 await pxScreen(page,'profile_avatar')
 await wait(500)
 await tapPx(page,id)
 await pxScreen(page,'profile_avatar',false)
}
try{
 await page.addInitScript(data=>{
  for(const [key,value] of Object.entries(data)){
   if(key==='akamatsu-story-v2'){
    const s=JSON.parse(value)
    s.saved=Date.now()
    localStorage.setItem(key,JSON.stringify(s))
   }else localStorage.setItem(key,value)
  }
 },save)
 await page.goto(pathToFileURL(html).href+'?intro=off&pxinspect=1',{timeout:120000})
 await active('room')
 await wait(850)
 await shot('01-story')
 const gate=await state()
 await profile('wing')
 await shot('02-still-here')
 assert.deepEqual((await state()).pose,gate.pose)
 await profile('切档')
 await active('city')
 await wait(900)
 await profile('wing')
 await wait(950)
 await shot('03-intro')
 await active('wing')
 await shot('04-workshop')
 assert.equal((await state()).lens,'perspective')
 await go(11.32)
 await shot('05-west-exit')
 await go(7.48)
 await shot('06-crossing')
 await go(.1)
 await shot('07-station')
 assert.equal((await state()).scene,'prison')
 await go(12.76)
 await shot('08-return')
 await go(18.95)
 await shot('09-workshop')
 assert.equal((await state()).scene,'wing')
 assert.deepEqual(errors,[])
 console.log('PASS story portal ignored, demo profile switch, workshop to station and back')
}catch(e){
 await shot('fail').catch(()=>{})
 throw e
}finally{await browser.close()}
