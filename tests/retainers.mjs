// Component test in a new Chromium context. Uses the actual game skin and
// combat transforms, without bundling a game or starting the world scene.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import edoPlugins from '../art/edo-ui/runtime/merged.mjs'

const server=await createServer({
 configFile:false,plugins:edoPlugins().filter(p=>p.name!=='akamatsu-hud-slices'),server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 logLevel:'error',optimizeDeps:{noDiscovery:true,include:[]}
})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome'})
 const tab=await browser.newPage({viewport:{width:360,height:640}})
 const errors=[]
 tab.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await tab.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
 await tab.goto(server.resolvedUrls.local[0])
 await tab.evaluate(async()=>{
  await import('/src/game.css')
  const {retainerPanel,handleRetainer}=await import('/src/retainers.ts')
  const {demonstration}=await import('/src/game.ts')
  const {battleSlot}=await import('/src/saves.ts')
  const {beats,openStory,landAct}=await import('/src/land.ts')
  const {default:install}=await import('/art/edo-ui/runtime/panels.js')
  const {setup}=await import('/src/hud.js')
  setup()
  install()
  document.querySelector('#loading').hidden=true
  const s=demonstration(),panel=document.querySelector('#sheet>section')
  document.querySelector('#sheet').hidden=false
  const api={show:id=>{panel.innerHTML=retainerPanel(s,id,true)},toast:console.log,save(){},close(){}}
  document.addEventListener('click',e=>{
   const id=e.target.closest('[data-act]')?.dataset.act
   if(!id)return
   if(id.startsWith('办妥-'))landAct(s,Number(id.split('-')[1]))
   else handleRetainer(s,id,api,true)
  })
  window.t={s,api,demo:battleSlot(true),story:battleSlot(false),openStory,beats}
  handleRetainer(s,'英雄',api,true)
 })
 await tab.addStyleTag({content:'#play #sheet > section:has(>.retainer-view){width:100%;height:100%;max-height:100%;padding:0;border:0;overflow:hidden}'})
 const panel=tab.locator('.retainer-view')
 const tap=async key=>tab.locator('[data-act="'+key+'"]').first().click({timeout:3500})
 const see=async name=>{
  await panel.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())))
  if(process.argv.includes('--screens'))console.log(name+' '+(await panel.screenshot({type:'jpeg',quality:86,animations:'disabled'})).toString('base64'))
  const overflow=await panel.evaluate(view=>[...view.querySelectorAll('button')].filter(el=>{
   const r=el.getBoundingClientRect(),b=view.getBoundingClientRect()
   return r.left<b.left-1||r.right>b.right+1||r.bottom>b.bottom+1||r.top<b.top-1
  }).map(el=>el.dataset.act))
  assert.deepEqual(overflow,[])
 }
 await see('list')
 assert.equal(await panel.locator('.rt-card').count(),6)
 await tap('ret-detail-0-0-0-0')
 await see('attr')
 await tap('ret-level-0-0')
 const roster=()=>tab.evaluate(()=>JSON.parse(localStorage.getItem(window.t.demo)))
 assert.equal((await roster()).levels[0],2)
 assert.equal((await roster()).experience,45)
 await tap('ret-detail-0-1-0-0')
 await see('star')
 await tap('ret-star-0-0')
 assert.equal((await roster()).steps[0],1)
 assert.equal((await roster()).pieces[0],4)
 await tap('ret-detail-0-2-0-0')
 await see('skill')
 await tap('ret-skill-0-0-0')
 assert.equal((await roster()).skills[0][0],2)
 assert.equal((await roster()).books,1100)
 await tap('ret-list-0')
 await tap('ret-recruit-2-0')
 assert.equal((await roster()).recruits[2],true)
 assert.equal((await roster()).pieces[2],0)
 await tap('ret-list-0')
 await tap('ret-pub-hero-0')
 await see('pub')
 await tap('ret-pub-worker-0')
 await see('worker')
 await tab.setViewportSize({width:320,height:568})
 await tap('ret-pub-hero-0')
 await tap('ret-recruit-5-0')
 assert.equal((await roster()).recruits[5],true)
 await tap('ret-list-0')
 await tap('ret-list-2')
 assert.equal(await panel.locator('.rt-card').count(),3)
 await tap('ret-detail-3-0-2-0')
 await tap('ret-detail-3-1-2-0')
 await see('mixed')
 await tap('ret-mixed-3-2')
 assert.equal((await roster()).wild.SR,23)
 assert.equal((await roster()).pieces[3],0)
 await tab.evaluate(()=>{
  const {api,demo}=window.t
  const r=JSON.parse(localStorage.getItem(demo))
  r.stars[0]=10
  localStorage.setItem(demo,JSON.stringify(r))
  api.show('ret-detail-0-0-0-0')
 })
 await tap('ret-detail-0-3-0-0')
 await see('awake')
 await tap('ret-awake-0-0')
 assert.equal((await roster()).awake[0],1)
 assert.equal((await roster()).awakePieces[0],0)
 assert.equal(await tab.evaluate(()=>localStorage.getItem(window.t.story)),null)
 await tab.evaluate(()=>{
  const {s,api,openStory,beats}=window.t
  openStory(s)
  s.land.cursor=beats.findIndex(b=>b.kind==='summon')
  api.show('酒馆')
 })
 await tab.locator('[data-act^="办妥-"]').click({timeout:3000})
 assert.deepEqual(await tab.evaluate(()=>window.t.s.land.members),[142])
 assert.deepEqual(errors,[])
 console.log('Retainer controls passed')
}finally{
 await browser?.close()
 await server.close()
}
