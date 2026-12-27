// Real clock and pointer input, using the unmodified town save at task 38.
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {tapPx} from './touch-px.mjs'
import {recordHandoffs} from './readout.mjs'
const source=process.env.JOIN_SAVE||'.local/natural-38/2026-12-27T04-21-51-897Z/auto.json'
const folder=process.env.JOIN_CAPTURE||'.local/join-flow/current'
const key='akamatsu-story-v2',snap=JSON.parse(readFileSync(source,'utf8'))
const resumed=JSON.parse(snap[key]).trial
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:Number(process.env.JOIN_WIDTH||390),height:740},hasTouch:true})
const cdp=await page.context().newCDPSession(page)
const errors=[]
mkdirSync(folder,{recursive:true});writeFileSync(folder+'/events.log','Source '+source+'\n')
const log=(...a)=>{const s=new Date().toISOString()+' '+a.join(' ');console.log(s);appendFileSync(folder+'/events.log',s+'\n')}
page.on('pageerror',e=>{errors.push(e.message);log(e.stack)})
await recordHandoffs(page,log)
page.setDefaultTimeout(43000)
const wait=n=>page.waitForTimeout(n)
const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]})
const state=()=>page.evaluate(()=>{
 const film=document.querySelector('#land-scene'),probe=document.querySelector('#inspection'),mine=document.querySelector('#mine-chapter')
 const layer=film||probe||mine
 const b=document.querySelector('.siege-bubble:not([hidden])')
 return {...layer?.dataset,where:layer?.id,mode:film?.dataset.step||probe?.dataset.kind||mine?.dataset.beat||'city',
  head:b?.dataset.actor,heads:document.querySelectorAll('.siege-bubble:not([hidden])').length,
  word:b?.textContent,letter:probe?.dataset.portrait,
  cue:document.querySelector('#story:not([hidden])')?.dataset.cue,
  panel:window.samuraiInspect?.screens?.join(',')}
})
const save=async name=>{
 const storage=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('akamatsu-'))))
 writeFileSync(folder+'/'+name+'.json',JSON.stringify(storage))
 return JSON.parse(storage[key])
}
const shot=async name=>{
 const d=await state()
 log(name,d.mode,d.compare,d.head,d.word,d.letter,d.line||d.cue,d.ready,d.panel)
 await page.screenshot({path:folder+'/'+name+'.jpg',quality:92})
 return d
}
const tap=async (x=.5,y=.47)=>{
 const b=await page.locator('#play').boundingBox()
 await page.touchscreen.tap(b.x+x*b.width,b.y+y*b.height)
}
const point=async selector=>{
 const b=await page.locator(selector).boundingBox()
 assert.ok(b&&b.width&&b.height,selector)
 await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
}
const indices={}
const film=async until=>{
 const end=Date.now()+95000
 while(Date.now()<end){
  const d=await state()
  if(until(d))return
  indices[d.mode]=(indices[d.mode]??0)+1
  await shot(d.mode+'-'+String(indices[d.mode]).padStart(2,'0'))
  await wait(486)
 }
 throw Error('Waiting '+until+' saw '+JSON.stringify(await state()))
}
const ready=id=>page.waitForSelector('#inspection[data-kind="'+id+'"]')
async function speak(id,actor,early=false){
 await page.waitForSelector('[data-line="'+id+'"]')
 if(early){
  await wait(650)
  await shot(id+'-playing')
  await tap(.85,.88)
  await wait(190)
  assert.equal((await state()).line,id)
  await page.waitForFunction(id=>!document.querySelector('[data-line="'+id+'"]'),id)
  return
 }
 await page.waitForSelector('[data-line="'+id+'"][data-ready=yes]')
 await wait(745)
 const frame=await shot(id)
 assert.equal(frame.line,id)
 assert.equal(frame.panel,'mine_dialog')
 if(actor){assert.equal(frame.head,actor);assert.equal(frame.heads,1)}
 await tap(.87,.865)
}
try{
 await page.addInitScript(data=>{
  if(!sessionStorage.loaded){
   sessionStorage.loaded='yes'
   for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)
  }
 },snap)
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1',{timeout:130000})
 await page.waitForSelector('main[data-step=\"38\"]')
 await wait(850);await shot('start')
 if((await state()).mode==='city'&&!(await state()).cue)await tap(.21,.87)
 if(!resumed||resumed.phase==='inspect'){
 await film(d=>d.mode==='writ')
 await wait(540);await shot('writ')
 await save('writ')
 await tap(.5,.35)
 for(let i=0;i<3;i++){await wait(i?396:267);await shot('scroll-'+i)}
 await page.getByText('点画像提审').waitFor()
 await wait(640);assert.equal((await shot('identified')).letter,'171')
 await tap(.5,.51)
 await film(d=>d.mode==='aya')
 const layer=page.locator('#inspection')
 await wait(1040);await shot('hood')
 await speak('trial_poster')
 await wait(670);assert.equal((await shot('unwrap')).compare,'unwrap')
 await wait(1400);assert.equal((await shot('idle')).compare,'unwrap')
 await point('.sasuke-hood')
 await page.waitForSelector('#inspection[data-compare=match]')
 await wait(560);await shot('match')
 await point('.sasuke-live [data-trait=scar]')
 await wait(460);assert.equal((await shot('wrong')).progress,'0%')
 await point('.sasuke-sketch [data-trait=scar]')
 await wait(410);assert.equal((await shot('one')).progress,'50%')
 await point('.sasuke-sketch [data-trait=seam]')
 await wait(150);await shot('two')
 await ready('report')
 await wait(690);await shot('report')
 assert.equal((await save('report')).trial.evidence,1)
 const box=await layer.boundingBox()
 const at=(x,y)=>({x:box.x+box.width*x,y:box.y+box.height*y})
 await touch('touchStart',at(.51,.73))
 try{for(let i=1;i<=9;i++){await touch('touchMove',at(.51,.73-.045*i));await wait(39)}}finally{await touch('touchEnd')}
 await shot('trace')
 await ready('cuffs')
 await wait(910);await shot('cuffs')
 assert.equal((await save('cuffs')).trial.evidence,3)
 await tap(.5,.8)
 }
 await film(d=>d.mode==='post')
 await wait(690);await shot('notice')
 await save('notice')
 await tap(.5,.51)
 await film(d=>d.line==='trial_challenge')
 await speak('trial_challenge','139',!!process.env.JOIN_EARLY)
 await speak('trial_range','170')
 await film(d=>d.mode==='join')
 await speak('trial_shots','141')
 await speak('trial_offer','170')
 await speak('trial_welcome','141')
 await page.waitForFunction(()=>window.PXUI?.isShown('mine_pledge'))
 await wait(780);await shot('enlist')
 assert.equal((await save('enlist')).land.members.includes(170),false)
 await tap(.13,.25);await wait(530)
 assert.equal((await state()).panel,'mine_pledge')
 await tapPx(page,'mine_enlist')
 await wait(170);await shot('after-tap')
 await wait(325);await shot('to-town')
 await page.waitForSelector('#mine-chapter[data-beat=return]')
 await wait(730);await shot('badge')
 const town=await save('town')
 assert.ok(town.land.members.includes(170))
 await tapPx(page,'mine_badge')
 await page.waitForSelector('#mine-chapter[data-beat=tasks]')
 await wait(820);await shot('tasks')
 await save('tasks')
 assert.deepEqual(errors,[])
 log('PASS join sequence')
}catch(e){
 log(e.stack)
 await shot('failed').catch(()=>{});await save('failed').catch(()=>{})
 throw e
}finally{await browser.close()}
