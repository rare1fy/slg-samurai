import {inspectObject} from './inspection-input.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {start,task,tick,advance,assign,order,confirmBuild,collect,finishPost,itinerary} from '../src/game.ts'
import {tariff,contribute} from '../src/deposit.ts'
import {beats,mainQuestCount} from '../src/land.ts'
import {zones} from '../src/campaign.ts'
import {story} from '../src/design.ts'
const key='akamatsu-story-v2',folder=process.env.SAMURAI_RUN_DIR||'.local/land',capture=process.argv.includes('--capture')
mkdirSync(folder,{recursive:true})
const checkpoint=folder+'/browser.json'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:405,height:720},reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
try{
 const prev=process.argv.includes('--resume')&&existsSync(checkpoint)?JSON.parse(readFileSync(checkpoint)):null
 const s=start()
 for(const [i] of story.entries()){
  const q=task(s),k=q.where
  s.scene=q.scene
  if(q.action==='build'||q.action==='upgrade'){order(s,k);tick(s,12);assert.ok(confirmBuild(s,k))}
  else if(q.action==='assign')assign(s,k)
  else if(q.action==='collect'){tick(s,1.5);collect(s,k)}
  else if(q.action==='prologue'||q.action==='defend')advance(s)
  else for(let j=0;j<q.count;j++)for(const p of itinerary(s)){
   tick(s,4);if(tariff(s))assert(contribute(s,p,2,()=>{}))
   finishPost(s,p)
  }
  assert.equal(s.step,i+1)
 }
 s.dialogue='';s.pos=[0,21.7];s.saved=Date.now()
 const seed=prev||{[key]:JSON.stringify(s)}
 await page.addInitScript(({seed:data,fast})=>{
  // Optional input regression: keep scene updates and layout, skip rasterization between captures on software GPUs.
  if(fast)for(const gl of [WebGLRenderingContext,WebGL2RenderingContext])for(const op of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
   const draw=gl.prototype[op]
   if(draw)gl.prototype[op]=function(...args){if(window.captureFrame)return draw.apply(this,args)}
  }
  if(!sessionStorage.seeded){for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);sessionStorage.seeded='1'}
  const raf=window.requestAnimationFrame.bind(window)
  let last=performance.now(),stamp=last
  window.requestAnimationFrame=f=>raf(t=>{if(t>last){stamp+=155;last=t}f(stamp)})
 },{seed,fast:process.argv.includes('--fast')})
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off')
 await page.waitForSelector('main[data-cursor]')
 page.on('console',msg=>{if(msg.text().startsWith('drive'))console.log(msg.text())})
 let index=Number(await page.locator('main').getAttribute('data-cursor'))
 const shot=async name=>{
  await page.evaluate(()=>new Promise(resolve=>{window.captureFrame=true;requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))}))
  await page.screenshot({path:folder+'/'+name+'.png',animations:'disabled'})
  await page.evaluate(()=>{window.captureFrame=false})
 }
 while(index<beats.length){
  const b=beats[index]
  console.log(index,b.id,b.title)
  if(capture&&[44,49,60,65,80,105,110,115,122,123,127,136,151,157,171,178,179].includes(b.id)&&!b.part)await shot('step'+b.id)
  const drive=()=>page.waitForFunction(({b,index})=>{
   const d=document.querySelector('main').dataset
   if((window.driverTime||0)+12000<performance.now()){
    window.driverTime=performance.now();console.log('drive',d.cursor,d.phase,d.position,document.querySelector('#battle')?.dataset.phase,document.querySelector('#sheet:not([hidden])')?.innerText.slice(0,60))
   }
   const keys=window.testHeld??=new Set()
   const press=k=>{
    for(const j of keys)if(j!==k){window.dispatchEvent(new KeyboardEvent('keyup',{key:j}));keys.delete(j)}
    if(k&&!keys.has(k)){keys.add(k);window.dispatchEvent(new KeyboardEvent('keydown',{key:k}))}
   }
   const pick=(selector)=>[...document.querySelectorAll(selector)].find(e=>e.getClientRects().length&&!e.disabled)
   const choose=(selector)=>{const el=pick(selector);if(el){el.click();return true}return false}
   const command=key=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
   if(+d.cursor!==index){press();return true}
   if(pick('#inspection')){press();return pick('#inspection').dataset.kind}
   if(pick('#wipe'))return false
   if(pick('#land-scene')){
    if(pick('#land-scene[data-step=swing]')&&!pick('#land-scene[data-ready=true]'))return false
    choose('#land-scene button[data-land-action]:not([data-land-action=confess])')||choose('#land-scene button[data-case]')

    return false
   }
   if(pick('#battle')){
    if(choose('#battle .bt-prompt[data-battle^="choose-"]'))return false
    for(const id of ['continue','skip','level','back','auto','train','start','confirm']){
     const prompt=['level','train','auto'].includes(id)?'.bt-prompt':''
     if(choose((pick('#battle .bt-mask')?'#battle .bt-mask ':'#battle ')+prompt+'[data-battle="'+id+'"]'))return false
    }
    return false
   }
   if(pick('.judgment')){
    for(const id of ['next','seal','ledger','escort','pledge','bridge','battle','repair','recruit','assign','collect'])if(choose('[data-case='+id+']'))return false
    choose('.jc-choices [data-case=exit]');return false
   }
   if(d.talk){command('Escape');return false}
   const marker=pick('#markers [data-act^="finish-"],#markers [data-act="发令"]')
   if(marker&&!pick('#sheet')){
    press()
    const {left,top,width,height}=marker.getBoundingClientRect()
    return {marker:marker.dataset.act,x:left+width/2,y:top+height/2}
   }
   if(choose('#building-menu:not([hidden]) button:only-of-type'))return false
   if(pick('#sheet')){
    if(choose('#sheet button[data-act=领取工人]')||choose('#sheet button[data-act=奉书-收]')||choose('#sheet button[data-act=奉书-用]')||choose('#sheet button[data-act=审案]'))return false
    if(choose('#sheet button[data-act^="办妥-"]'))return false
    const id=b.kind==='build'?'修建-'+b.index:b.kind==='assign'?'入驻-'+b.index:b.kind==='upgrade'?'建造-'+b.lot:b.kind==='battle'?'进军-'+b.index:'关'
    if(!choose('#sheet button[data-act="'+id+'"]'))command('Escape')
    return false
   }
   if(b.post||b.kind==='hall'){
    if(d.scene!==(b.hall?'room':'prison')){command(' ');return false}
    if(b.transfer==='warden'||b.transfer==='report'){press();return false}
    const [x,z]=d.position.split(',').map(Number),[u,v]=({outer:[0,11.7],warden:[-1.4,-2.3],special:[0,-9.5]})[d.stop]??b.at
    if(b.transfer==='cell'&&!d.stop&&z>-11.95){press('w');return false}
    // The ledger desks form a solid row. Cross south of the chairs.
    if(b.id===60&&x<3.19){press(z<3.65?'s':'d');return false}
    if(b.id===61&&x>1.06){press(z<3.65?'s':'a');return false}
    const dx=(b.post&&Math.abs(z-v)>.42?0:u)-x,dz=v-z
    if(Math.abs(dx)>.39)press(dx>0?'d':'a')
    else if(Math.abs(dz)>.39)press(dz>0?'s':'w')
    else press()
    return false
   }
   if(!['scene','letter','reward','explore','flag','bounty','summon'].includes(b.kind)&&!pick('#hud')?.textContent.includes('营造中'))command(' ')
   return false
  },{b,index},{timeout:50000})
  let resumed=false
  while(true){
   const state=await (await drive()).jsonValue()
   if(b.id===65)assert.equal(state,true,'bedside care should finish without a close-up')
   if(state?.marker){
    // The map handles pointer capture on press and release, not a synthetic click.
    await page.mouse.click(state.x,state.y)
    continue
   }
   if(state==='prints'&&!resumed){
    assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).land.wolfEvidence,key),1)
    await page.reload()
    await page.waitForSelector('main[data-cursor="'+index+'"]')
    resumed=true
    continue
   }
   if(resumed)assert.notEqual(state,'wolf','verified portrait was replayed after reload')
   if(state===true)break
   await inspectObject(page,state)
  }
  assert.deepEqual(errors,[])
  index=Number(await page.locator('main').getAttribute('data-cursor'))
  const snap=await page.evaluate(()=>({...localStorage}))
  writeFileSync(checkpoint,JSON.stringify(snap))
  if(b.id===54||b.id===105)await page.reload().then(()=>page.waitForSelector('main[data-cursor]'))
 }
 await page.waitForSelector('main[data-step="'+mainQuestCount+'"]')
 const final=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
 assert.deepEqual(final.land.seals,zones.map((_,i)=>i+1))
 assert.equal(final.campaign.cleared,zones.length)
 assert.equal(final.land.active,false)
 assert.deepEqual(final.land.prisoners,[133,166,126,156])
 for(const id of [170,151,158])assert.ok(final.land.members.includes(id),'missing member '+id)
 for(const key of ['respect','complaint','petition','allies','surrender','b4-3','safe','victory'])assert.ok(final.seen.includes(key),'missing story '+key)
 assert.deepEqual(errors,[])
 if(capture)await shot('final')
 console.log('Main story finished',final.step,final.land.done.length,final.campaign.won.length)
}catch(e){
 console.error(await page.evaluate(()=>[document.querySelector('main')?.dataset,document.querySelector('#sheet:not([hidden])')?.innerText,document.querySelector('#land-scene')?.dataset,document.querySelector('#battle')?.dataset]))
 await page.screenshot({path:folder+'/error.png'})
 throw e
}finally{await browser.close()}
