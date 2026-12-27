// node tests/mine-clouds.mjs   (SAMURAI_HTML, PXUI_CAPTURE are optional)
// Resume the saved town checkpoint. The chapter advances to wreck by itself.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {story} from '../src/design.ts'
import {demonstration} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'
import {autoSlot} from '../src/saves.ts'
import {tapPx} from './touch-px.mjs'

const out=process.env.PXUI_CAPTURE||'.local/clouds/mine-test'
mkdirSync(out,{recursive:true})
const game=demonstration()
game.step=story.length
openStory(game)
game.step++
Object.assign(game.land,{cursor:beats.findIndex(b=>b.id===40),done:[39],counts:{39:1},members:[170]})
game.trial={phase:'repair',mineStop:'town',evidence:3,ruling:'escort',done:false,lost:false,wrong:false,chapterPaid:true}
const url=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(({key,game})=>{
  game.saved=Date.now()
  game.trial.defenseUntil=game.saved+86400000
  localStorage.setItem(key,JSON.stringify(game))
  const log=window.mineClouds=[]
  function sample(event){
   const host=document.getElementById('mine-chapter'),wipe=document.getElementById('mine-wipe')
   if(!host||!wipe)return
   const mist=wipe.querySelector('.passage-mist')
   const beat=host.dataset.beat,hidden=wipe.hidden
   const open=wipe.hasAttribute('data-open'),releasing=wipe.hasAttribute('data-release')
   const text=wipe.textContent.trim()
   const prev=log.at(-1)
   if(!event&&prev?.beat===beat&&prev.hidden===hidden&&prev.open===open&&prev.releasing===releasing&&prev.text===text)return
   log.push({at:performance.now(),event,beat,hidden,open,releasing,text,
    title:[getComputedStyle(wipe,'::before').content,getComputedStyle(wipe,'::after').content]
     .some(content=>!['normal','none','""',"''"].includes(content)),
    opacity:mist?Number(getComputedStyle(mist).opacity):null,
    visible:!!mist&&mist.getBoundingClientRect().height>0})
  }
  // Observe the real handoff in the same frame as the first new scene.
  new MutationObserver(()=>sample('')).observe(document,{subtree:true,attributes:true,
   attributeFilter:['data-beat','data-open','data-release','hidden'],childList:true,characterData:true})
  for(const type of ['pointerdown','pointerup'])window.addEventListener(type,()=>sample(type),true)
 },{key:autoSlot(false),game})
 const shot=name=>page.screenshot({path:out+'/mine-clouds-'+name+'.png'})
 try{
  await page.goto(url,{waitUntil:'commit',timeout:120000})
  // Wait past the chapter's own 160 ms tap guard. A correct result now
  // depends on the curtain actually blocking the underlying marker.
  await page.waitForFunction(()=>{
   const swap=window.mineClouds.find(e=>e.beat==='wreck'&&e.releasing)
   return swap&&performance.now()-swap.at>=210&&window.PXUI?.isShown('mine_field')
  },null,{timeout:90000})
  await tapPx(page,'mine_marker')
  await page.waitForSelector('#mine-wipe[hidden]',{state:'attached',timeout:5000})
  const log=await page.evaluate(()=>window.mineClouds)
  assert.ok(log.some(e=>e.beat==='town'&&e.open&&!e.hidden),'Clouds never closed over the old scene')
  const swap=log.find(e=>e.beat==='wreck')
  assert.ok(swap.visible&&!swap.hidden&&swap.opacity===1,'New scene exposed at swap: '+JSON.stringify(swap))
  assert.ok(log.every(e=>e.hidden||!e.text&&!e.title),'Unexpected text in mine curtain')
  const blocked=log.filter(e=>e.event)
  assert.deepEqual(blocked.map(e=>e.event),['pointerdown','pointerup'])
  assert.ok(blocked.every(e=>e.beat==='wreck'&&e.releasing&&!e.hidden),'Tap missed the cloud release: '+JSON.stringify(blocked))
  assert.equal(await page.locator('#mine-chapter').getAttribute('data-beat'),'wreck','Tap went through the clouds')
  await shot('wreck')
  await tapPx(page,'mine_marker')
  await page.waitForSelector('#mine-chapter[data-beat=build]',{timeout:5000})
  await shot('build')
  assert.deepEqual(errors,[])
  console.log('Mine town → wreck, opaque text-free swap, tap blocked during release and accepted afterwards.')
 }catch(e){
  await shot('failure')
  throw e
 }finally{
  const log=await page.evaluate(()=>window.mineClouds||[]).catch(()=>[])
  writeFileSync(out+'/mine-clouds.json',JSON.stringify(log,null,2))
 }
}finally{await browser.close()}
