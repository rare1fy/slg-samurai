// Exercise both queues using the portrait skin and the actual battle plugin.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import edoPlugins from '../art/edo-ui/runtime/merged.mjs'

const server=await createServer({
 configFile:false,plugins:edoPlugins(),logLevel:'error',
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}
})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome'})
 for(const [width,height] of [[320,568],[412,915]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/src/main.ts*',route=>route.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(server.resolvedUrls.local[0])
  const effects=await page.evaluate(async()=>{
   await import('/src/game.css')
   await import('/src/research.css')
   await import('/src/shogun.css')
   const {setup}=await import('/src/hud.js')
   const {researchPanel,handleResearch,tickResearch,battleResearch}=await import('/src/research.ts')
   const {start}=await import('/src/game.ts')
   const {story}=await import('/src/design.ts')
   const {buildings}=await import('/src/campaign.ts')
   const {createRoster,Skirmish}=await import('/src/battle/combat.ts')
   const {init}=await import('/art/edo-ui/runtime/progression.mjs')
   setup()
   document.querySelector('#loading').hidden=true
   document.querySelector('#sheet').hidden=false
   const panel=document.querySelector('#sheet>section')
   const s=Object.assign(start(),{scene:'city',step:story.length,dialogue:'',artisans:1})
   s.levels.farm=2
   s.campaign.cleared=10
   s.campaign.levels[buildings.findIndex(b=>b.style==='institute')]=8
   s.research={levels:{2001:2,2002:2,2003:2,2004:2,2005:2,2006:2,3002:2,3004:1}}
   Object.assign(s.stock,{wood:500000,food:500000,iron:500000})
   const api={show(id){api.previous=id;panel.innerHTML=researchPanel(s,id)},toast(){},close(){panel.innerHTML=''},save(){}}
   document.addEventListener('click',e=>{
    const id=e.target.closest('[data-act]')?.dataset.act
    if(id)handleResearch(s,id,api)
   })
   window.advance=(seconds,target)=>{tickResearch(s,seconds);api.show(target)}
   api.show('研究')
   const roster=init(createRoster())
   roster.slots=[1,-1,-1,-1,-1]
   roster.levels[1]=10
   const before=JSON.stringify(roster)
   const fight=study=>new Skirmish({stage:4,force:120,study},roster).units[0]
   const plain=fight(),boosted=fight(battleResearch(s))
   return [plain.attack<boosted.attack,plain.incoming>boosted.incoming,before===JSON.stringify(roster)]
  })
  assert.deepEqual(effects,[true,true,true])
  const tap=act=>page.locator('#sheet [data-act="tech-'+act+'"]:visible').last().tap()
  const advance=(seconds,target)=>page.evaluate(([n,t])=>window.advance(n,t),[seconds,target])
  const inspect=async key=>{
   const clipped=await page.locator('.study-view').evaluate(panel=>[...panel.querySelectorAll('.study-row,.study-pop,.study-row-info,.study-caption,.study-cost,.study-name')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText))
   assert.deepEqual(clipped,[])
   if(process.argv.includes('--screens'))await page.screenshot({path:'.local/study-check/'+width+'-'+key+'.png'})
  }
  await tap('tree-2')
  await inspect('tree')
  await tap('info-2007')
  await inspect('requirements')
  await tap('start-2007-1')
  await page.locator('.study-dismiss').tap()
  await tap('info-2002')
  await tap('start-2002-3')
  await advance(800,'研究')
  await inspect('parallel')
  await tap('claim-2002-3')
  await advance(3000,'研究')
  await tap('claim-2007-1')
  await tap('field-assign')
  await advance(100,'tech-info-2007')
  await inspect('field')
  await tap('field-recall')
  await tap('field-collect')
  assert.match(await page.locator('.study-pop').innerText(),/0\s*\/\s*320/)
  assert.deepEqual(errors,[])
  await page.close()
 }
 console.log('PASS academy touch controls, two queues, harvest, hero combat modifiers and unmodified roster')
}finally{
 await browser?.close()
 await server.close()
}
