// Play through the office, street attack and first hire with the game's own clock.
// OFFICE_SAVE is an unmodified localStorage map captured indoors. Use
// --cells to continue through the second hire and cell, or resume after #3.
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {walkPosts} from './move.mjs'
import {washMud} from './inspection-input.mjs'
import assert from 'node:assert/strict'

const dir=process.env.OFFICE_CAPTURE||'.local/office-speaker'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const viewport={width:+process.env.OFFICE_WIDTH||360,height:740}
const page=await browser.newPage({viewport,hasTouch:true})
page.setDefaultTimeout(60000)
const errors=[],pending=new Set(),ended=[]
page.on('pageerror',e=>errors.push(e.message))
await page.exposeFunction('voiceState',(what,id)=>{
 if(what==='play')pending.add(id)
 else pending.delete(id)
 if(what==='ended')ended.push(id)
 if(what==='error')errors.push('media '+id)
})
await page.addInitScript(()=>{
 const play=HTMLMediaElement.prototype.play,seen=new WeakSet()
 HTMLMediaElement.prototype.play=function(...args){
  if(this.dataset.voice&&!seen.has(this)){
   seen.add(this)
   for(const what of ['play','ended','error'])this.addEventListener(what,()=>window.voiceState(what,this.dataset.voice))
  }
  return play.apply(this,args)
 }
})
const restore=process.env.OFFICE_SAVE
const fromCell=restore&&JSON.parse(JSON.parse(readFileSync(restore,'utf8'))['akamatsu-story-v2']).step===3
if(restore)await page.addInitScript(archive=>{
 if(sessionStorage.getItem('resumed'))return
 sessionStorage.setItem('resumed','1')
 for(const [k,v] of Object.entries(archive))localStorage.setItem(k,v)
},JSON.parse(readFileSync(restore,'utf8')))
const snap=async (id,expected='',surface=page)=>{
 const status=await surface.evaluate(()=>{
  const main=document.querySelector('main').dataset
  const speakers=[...document.querySelectorAll('.actor-talking:not([hidden])')].map(n=>{
   const r=n.getBoundingClientRect()
   return [n.dataset.speaker,Math.round(r.x+r.width/2),Math.round(r.bottom)]
  })
  return {position:main.position,cue:document.querySelector('#story')?.dataset.cue,phase:main.phase,speakers}
 })
 console.log(new Date().toISOString(),id,JSON.stringify(status))
 await surface.screenshot({path:dir+'/'+id+'.jpg',quality:94})
 if(expected&&status.speakers.map(a=>a[0]).join()!==expected)errors.push(id+' missing '+expected)
 if(['3_0','5_0','6_1','6_2','6_4','7_0'].includes(id)&&status.speakers[0]?.[2]>viewport.height*.42)errors.push(id+' too low behind portrait')
}
const save=async id=>writeFileSync(dir+'/'+id+'.json',JSON.stringify(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('akamatsu-'))))))
const atLine=async(id,actor,wait=900)=>{
 await page.waitForSelector('#story:not([hidden])[data-cue="'+id+'"]')
 await page.waitForTimeout(wait)
 await snap(id,actor)
}
const play=()=>page.waitForSelector('main[data-phase="play"][data-talk=""]')
async function cells(){
 await play()
 await save('start-cells')
 await Promise.all([walkPosts(page,3),(async()=>{
  await page.waitForTimeout(2600)
  await snap('approach-cell')
 })()])
 await atLine('4_0','elder')
 await save('first-cell')
 await play()
 await Promise.all([walkPosts(page,4),(async()=>{
  await page.waitForTimeout(1200)
  await snap('to-holding')
  await page.waitForSelector('main[data-step="4"][data-leg="1"]')
  await page.waitForTimeout(500)
  await snap('pickup')
  await page.waitForSelector('main[data-step="4"][data-leg="2"]')
  await snap('escort')
 })()])
 await atLine('5_0','soji',750)
 await play()
 await walkPosts(page,5,0,'6')
 for(const [i,who] of ['soji','gang','gang','lord','soji','elder','lord'].entries()){
  if(i===4){
   await page.waitForSelector('main[data-step="6"][data-phase="enter"]')
   await page.waitForTimeout(770)
   await snap('to-cell')
  }
  await atLine('6_'+i,who)
  if(i===4)await save('delivered')
  if(i===5){
   await page.waitForTimeout(2000)
   await snap('off-duty','elder')
  }
 }
 await play()
 await snap('before-second-hire')
 await walkPosts(page,6)
 for(const [i,who] of ['guard','lord','elder','elder','elder'].entries()){
  // The closing cutaway deliberately holds on the room itself.
  await atLine('7_'+i,i===4?'':who)
  if(i===4)assert.equal(await page.locator('.actor-talking:not([hidden])').count(),0)
  if(i===2)await save('second-hire')
 }
 await play()
 await Promise.all([walkPosts(page,7),(async()=>{
  await page.waitForTimeout(2000)
  await snap('return-cell')
 })()])
 await atLine('8_0','elder')
 await play()
 await save('second-cell')
 await snap('second-cell')
 return ['4_0','5_0',...Array.from({length:7},(_,i)=>'6_'+i),...Array.from({length:5},(_,i)=>'7_'+i),'8_0']
}
async function opening(){
 if(!restore){
  await page.waitForSelector('#prologue',{state:'attached'})
  const handled=new Set()
  const before=Date.now()
  while(await page.locator('#prologue').count()){
   if(Date.now()-before>260000)throw Error('opening timeout')
   const {wait,line}=await page.evaluate(()=>({...document.querySelector('#prologue')?.dataset}))
   const id=wait==='talk'?line:wait
   if(!handled.has(id)){
    if(wait==='horse'||wait==='capture'){
     await page.waitForTimeout(650)
     await page.locator('#prologue [data-action="'+wait+'"]').first().tap()
     handled.add(id)
    }else if(wait==='talk'){
     await page.waitForTimeout(2600)
     if(!pending.size&&await page.locator('#prologue[data-wait="talk"][data-line="'+line+'"]').count()){
      await page.touchscreen.tap(179,657)
      handled.add(id)
     }
    }
    if(handled.has(id))console.log('opening',id)
   }
   await page.waitForTimeout(120)
  }
 }
 await atLine('0_0','elder')
 await save('indoor')
 await page.waitForSelector('main[data-phase="play"]')
 await Promise.all([walkPosts(page,0),(async()=>{
  await page.waitForTimeout(1600)
  await snap('pan')
  await page.waitForFunction(()=>Number(document.querySelector('main').dataset.position?.split(',')[0])>5)
  await snap('follow')
  await page.waitForSelector('main[data-phase="handover"]')
  await snap('turn')
  await page.waitForTimeout(2000)
  await snap('desk')
 })()])
 await washMud(page)
 await page.waitForTimeout(1920)
 await snap('return')
 await atLine('1_0','elder',600)
 await save('handoff')
 await page.waitForTimeout(1600)
 await snap('listen','elder')
 await page.waitForSelector('main[data-phase="play"]')
 for(const [key,x,id] of [['a',9.9,'pause'],['d',12.3,'reverse']]){
  await page.keyboard.down(key)
  try{
   await page.waitForFunction(([k,x])=>{
    const pos=Number(document.querySelector('main').dataset.position.split(',')[0])
    return k==='a'?pos<=x:pos>=x
   },[key,x])
  }finally{await page.keyboard.up(key)}
  await page.waitForTimeout(510)
  await snap(id)
 }
 await Promise.all([walkPosts(page,1),(async()=>{
  await page.waitForTimeout(700)
  await snap('lead')
  await page.waitForTimeout(1380)
  await snap('aisle')
 })()])
 await atLine('2_0','elder',660)
 await page.waitForSelector('main[data-talk="2"][data-phase="talk"]')
 await snap('pan-back','elder')
 await atLine('2_1','lord')
 await atLine('2_2','elder')
 await page.waitForSelector('main[data-phase="play"]')
 await walkPosts(page,2)
 await atLine('3_0','soji')
 await atLine('3_1','lord')
 await atLine('3_2','lord',2100)
 await atLine('3_3','elder')
 await page.waitForSelector('main[data-phase="play"]')
 await page.waitForTimeout(1150)
 await snap('leave')
 await save('after-hire')
 return ['0_0','1_0','2_0','2_1','2_2','3_0','3_1','3_2','3_3']
}
try{
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href,{timeout:120000})
 const ids=fromCell?[]:await opening()
 if(fromCell||process.argv.includes('--cells'))ids.push(...await cells())
 console.log('Voice ends',ended.join(' '))
 for(const id of ids)if(ended.filter(v=>v===id).length!==1)errors.push(id+' must finish once')
 // Resume the real handoff in its own save slot, without replaying the wash
 // or interrupting a line in the natural playthrough.
 const restored=await browser.newPage({viewport,hasTouch:true})
 await restored.addInitScript(archive=>{
  for(const [k,v] of Object.entries(archive))localStorage.setItem(k,v)
 },JSON.parse(readFileSync(dir+(fromCell?'/second-hire.json':'/handoff.json'),'utf8')))
 await restored.goto(page.url(),{timeout:120000})
 await restored.waitForSelector('#story:not([hidden])[data-cue="'+(fromCell?'7_2':'1_0')+'"]')
 await restored.waitForTimeout(1300)
 await snap('resumed','elder',restored)
 await restored.waitForSelector(fromCell?'main[data-phase="play"][data-step="7"][data-post="cell2"]':'main[data-phase="play"][data-step="1"][data-post="intake"]')
 await restored.close()
 assert.deepEqual(errors,[])
 console.log('PASS speaker markers, voice completions and resume',ids.join(' '))
}catch(e){
 await snap('failure').catch(()=>{})
 throw e
}finally{await browser.close()}
