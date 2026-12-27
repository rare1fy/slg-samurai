// Check the live scene handoff, then scrub a copy of the cloud animation.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {autoSlot} from '../src/saves.ts'
import {tapPx,pxScreen} from './touch-px.mjs'
const out=process.env.PXUI_CAPTURE||'.local/passage/capture'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const url=(process.env.SAMURAI_URL||pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href)+'?intro=off&pxinspect=1'
 const short=process.argv.includes('--short')
 const page=await browser.newPage({viewport:short?{width:320,height:568}:{width:390,height:844},hasTouch:true,isMobile:true,
   ...(short?{userAgent:'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36'}:{})})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const main=demonstration();main.step=mainQuestCount;main.campaign.cleared=10;main.guards=0
 await page.addInitScript(({key,s})=>localStorage.setItem(key,JSON.stringify({...s,saved:Date.now()})),{key:autoSlot(),s:main})
 await page.goto(url,{timeout:120000})
 await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:75000})
 await pxScreen(page,'home_city')
 await page.evaluate(()=>{
  const play=document.getElementById('play'),wipe=document.getElementById('wipe')
  window.timeline=[]
  new MutationObserver(()=>{
   if(wipe.hidden||!wipe.hasAttribute('data-open'))return
   if(!window.sampleSheet)window.sampleSheet=wipe.cloneNode(true)
   const mist=wipe.querySelector('.passage-mist')
   const box=mist.getBoundingClientRect(),frame=play.getBoundingClientRect()
   window.timeline.push({at:Math.round(performance.now()),scene:play.dataset.scene,caption:wipe.textContent.trim(),
    covered:box.left<=frame.left+.5&&box.top<=frame.top+.5&&box.right>=frame.right-.5&&box.bottom>=frame.bottom-.5,
    opacity:Number(getComputedStyle(mist).opacity)*Number(getComputedStyle(wipe).opacity)})
  }).observe(play,{attributes:true,subtree:true,attributeFilter:['data-scene','data-open']})
 })
 const timelines=[]
 for(const place of ['world','city','world']){
  const reduced=timelines.length===2
  if(reduced)await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(()=>{window.sampleSheet=null;window.timeline.length=0})
  await tapPx(page,'home_to_'+place)
  await pxScreen(page,'home_'+place)
  await page.waitForFunction(()=>document.querySelector('#wipe')?.hidden&&window.sampleSheet)
  const events=await page.evaluate(()=>window.timeline)
  const swap=events.find(e=>e.scene===place)
  console.log(place,reduced,events[0],swap)
  assert.ok(swap,'New scene did not render during the transition')
  assert.ok(events.every(e=>!e.caption),'Unexpected text in the clouds')
  assert.ok(swap.covered&&swap.opacity===1,'Exposed scene change: '+JSON.stringify(swap))
  timelines.push(events)
  await page.evaluate(()=>{
   const node=window.sampleSheet
   node.id='wipe-sample'
   document.querySelector('#play').append(node)
  })
  const samples=[]
  for(const ratio of [.20,.50,.78]){
   const data=await page.evaluate(ratio=>{
    const node=window.sampleSheet
    const time=getComputedStyle(node).getPropertyValue('--passage-duration').trim()
    const duration=parseFloat(time)*(time.endsWith('ms')?1:1000)
    for(const a of node.getAnimations({subtree:true})){a.pause();a.currentTime=duration*ratio}
    const clouds=[...node.querySelectorAll('.passage-cloud')]
    const positions=clouds.map(c=>{
     const rect=c.getBoundingClientRect()
     return [rect.left+rect.width/2,rect.top+rect.height/2]
    })
    return {duration,positions,art:clouds.every(c=>getComputedStyle(c).backgroundImage!=='none'),
     legacy:!!node.querySelector('.passage-caption,.passage-riders,.passage-art,.passage-foil,.passage-crest')}
   },ratio)
   assert.ok(!data.legacy&&data.art&&data.positions.length>=2,'Expected only cloud layers and mist')
   if(!reduced)assert.ok(data.duration>1000,'Travel should allow time for the clouds to gather and clear')
   samples.push(data.positions)
   const key=ratio===.50?(reduced?'reduced':'to-'+place):!reduced&&place==='world'?(ratio<.50?'cloud-in':'cloud-out'):null
   if(key)await page.screenshot({path:out+'/'+key+'.png'})
  }
  for(const edge of [samples[0],samples[2]]){
   const movement=Math.max(...edge.map(([x,y],i)=>Math.hypot(x-samples[1][i][0],y-samples[1][i][1])))
   if(reduced)assert.ok(movement<1,'Reduced motion must not pan the clouds')
   else assert.ok(movement>5,'Clouds must both arrive and depart')
  }
  await page.evaluate(()=>window.sampleSheet.remove())
 }
 writeFileSync(out+'/passage.json',JSON.stringify(timelines,null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
