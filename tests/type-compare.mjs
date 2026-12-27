// Compare the same earned campaign save in two standalone builds. All taps use
// live hit targets; storage exists only inside this temporary browser context.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {tapPx, pxScreen} from './touch-px.mjs'

const source=resolve(process.env.SAMURAI_HTML||'dist/index.html')
// Set TYPE_CAPTURE to .local/type-check/before or .local/type-check/after for tools/type-report.mjs.
const target=resolve(process.env.TYPE_CAPTURE||'.local/type-check/current')
const save=resolve(process.env.CASTLE_SAVE||'.local/qa-wolf/chain/castle.json')
const key='akamatsu-story-v2'
const input=readFileSync(save)
const snapshot=JSON.parse(input.toString())
const initial=JSON.parse(snapshot[key])
assert.equal(initial.levels.castle,4,'Use the town save just before upgrading castle 4 to 5')
assert.ok(!initial.order,'The saved town already has a building order')
const viewport={width:390,height:844}
const sha=data=>createHash('sha256').update(data).digest('hex')
const manifest={build:source,buildSha256:sha(readFileSync(source)),save,saveSha256:sha(input),viewport,captures:[],errors:[]}
mkdirSync(target,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch:true})
page.setDefaultTimeout(24000)
page.on('pageerror',e=>manifest.errors.push(e.message))
const delay=ms=>page.waitForTimeout(ms)
async function shot(name,screen){
 if(screen)await pxScreen(page,screen)
 await page.evaluate(()=>document.fonts.ready)
 await delay(660)
 const imagePath=join(target,name+'.png')
 const data=await page.evaluate(({key,screen})=>{
  const root=document.querySelector('main')
  const state=JSON.parse(localStorage.getItem(key))
  return {quest:root.dataset.quest,scene:root.dataset.scene,page:window.samuraiInspect?.page,
    screen,castle:state.levels.castle,hasOrder:!!state.order,
    active:screen?PXUI.isShown(screen):!window.samuraiInspect?.page,
    fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)}
 },{key,screen})
 assert.equal(data.scene,'city')
 assert.equal(data.active,true,name+' did not settle on the requested screen')
 assert.equal(data.castle,initial.levels.castle)
 assert.equal(data.hasOrder,false)
 const png=await page.screenshot({path:imagePath,type:'png'})
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[viewport.width,viewport.height])
 manifest.captures.push({name,...data})
 console.log(imagePath,data.page||'HUD')
}
async function wheel(){
 const castle=page.locator('#markers [data-act="l-castle"]').first()
 await castle.waitFor()
 const b=await castle.boundingBox()
 assert.ok(b,'Missing castle hit target')
 await page.touchscreen.tap(b.x+b.width*.5,b.y+b.height*.76)
 await pxScreen(page,'building_wheel')
 await delay(520)
}
try{
 await page.addInitScript(({snapshot,key})=>{
  // Avoid granting offline time. Do not change balances, progress, or save files.
  const state=JSON.parse(snapshot[key])
  state.saved=Date.now()
  for(const [k,v] of Object.entries(snapshot))localStorage.setItem(k,k===key?JSON.stringify(state):v)
 },{snapshot,key})
 await page.goto(pathToFileURL(source).href+'?intro=off&pxinspect=1',{timeout:90000})
 await page.waitForFunction(()=>{
  const d=document.querySelector('main')?.dataset
  return d?.scene==='city'&&d.phase==='play'&&!document.querySelector('#loading')?.getClientRects().length&&!!window.PXUI
 },null,{timeout:65000})
 await delay(990)
 await shot('01-city')
 await wheel()
 await shot('02-wheel','building_wheel')
 await tapPx(page,'l-castle')
 await shot('03-upgrade','building_upgrade')
 await tapPx(page,'building_close')
 await pxScreen(page,'building_upgrade',false)
 await delay(640)
 await wheel()
 await tapPx(page,'building_arc_3_item_1')
 await shot('04-duty','world_duty')
 assert.deepEqual(manifest.errors,[])
 console.log('PASS',manifest.captures.length,manifest.saveSha256)
}finally{
 writeFileSync(join(target,'capture.json'),JSON.stringify(manifest,null,2)+'\n')
 await browser.close()
}

