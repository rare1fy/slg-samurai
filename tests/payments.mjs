import {readFileSync,mkdirSync} from 'node:fs'
import {createServer} from 'vite'
import hudSkin from '../art/edo-ui/runtime/hud.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {join} from 'node:path'

const dir=process.env.QUEST_SHOTS
if(dir)mkdirSync(dir,{recursive:true})
const sprites='art/edo-ui/slices/'
const tiles=JSON.parse(readFileSync(sprites+'compact.json','utf8'))
for(const {key} of JSON.parse(readFileSync(sprites+'manifest.json','utf8')).entries){
 tiles[key]??='data:image/webp;base64,'+readFileSync(sprites+'webp/'+key+'.webp').toString('base64')
}
const server=await createServer({plugins:[hudSkin(tiles)],server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{include:['three']},configFile:false,logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:375,height:667},hasTouch:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(90000)
 p.on('pageerror',e=>console.error(e.message))
 const html=readFileSync('index.html','utf8').replace('<script type="module" src="/src/main.ts"></script>','')
 await p.route('**/payment-test.html',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto(server.resolvedUrls.local[0]+'payment-test.html')
 await p.evaluate(async()=>{
  const [{View},{setup,markers},{posts},{contribute,effect,effects,stepEffects,fraction,tariff},{start,power}]=await Promise.all(['/src/view.ts','/src/hud.js','/src/design.ts','/src/deposit.ts','/src/game.ts','/src/game.css','/src/guide.css'].map(p=>import(p)))
  const [{createUI},{surface},{bindHome},{default:font},{default:layout}]=await Promise.all([
   '/src/vendor/pxui/pxui.js','/src/pxui/browser.ts','/src/pxui/home.ts','/ui/font.js','/ui/layout.json?import'
  ].map(p=>import(p)))
  setup()
  document.getElementById('loading').hidden=true
  const view=new View(document.querySelector('canvas'))
  // Use the live WebGL profile binder. The SVG below holds only world-space
  // payment markers and cargo particles. It does not own the resource strip.
  const {platform,gl}=surface(document.querySelector('#play'),document.querySelector('#pxui'))
  const images=[],loadImage=platform.loadImage
  platform.loadImage=src=>{const ready=loadImage(src);images.push(ready);return ready}
  const ui=createUI({platform,gl,font})
  await ui.load(layout,{base:'/ui/'})
  const profile=bindHome(ui,()=>{})
  let powerSlot
  function drawHeader(s){
   ui.only(...profile(s,false,true))
   gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
   ui.render()
   if(!ui.isShown('home_profile'))throw Error('No visible resource strip in '+s.scene)
   const strip=ui.layout.screens.home_profile.children
   const expected={...s.stock,gem:s.stock.jade,power:power(s)}
   return strip.filter(n=>n.children?.some(child=>child.id===n.id+'_value')&&ui.node(n.id)._get('visible')!==false).map(n=>{
    const key=n.id.slice(5),shown=ui.node(n.id+'_value').vars.v
    const rect=ui.rect(n.id)
     if(key==='power')powerSlot=rect
     if(key==='coin'&&(!powerSlot||rect.x!==powerSlot.x||rect.y!==powerSlot.y||n.act!=='背包'))throw Error('Wrong interior balance slot or tap target')
    if(!rect||rect.w<=0||rect.h<=0||Number(String(shown).replaceAll(',',''))!==expected[key])throw Error('Bad resource '+key+' in '+s.scene+' '+shown)
    return key
   })
  }
  // The standalone test has no continuous draw loop. Queue both sets of
  // images now and let pxui upload them in the next render before capture.
  for(const scene of ['city','prison','room','wing','world','city']){
   const state={...start(),scene};state.stock.coin=10250
   drawHeader(state)
  }
  await Promise.all(images)
  window.renderPayment=(step,elapsed)=>{
   const s=start(),post=step===2?'staff':'cell',at=posts[post].gate
   s.step=step;s.pos=[at[0]-.43,at[1]+.38];s.dialogue='';s.clock=elapsed+1
   effects.length=0
   const counts={coin:0,wood:0,food:0}
   for(let j=0;j<Math.round(elapsed*100);j++){
    stepEffects(.01)
    const done=contribute(s,post,.01,()=>{},tariff(s),(m,age)=>{counts[m]++;effect(s,s.pos,at,m,'',age)})
    if(done)effect(s,at,at,'stamp','成')
   }
   view.draw(s,.99,true)
   const charge=fraction(s.deposit,tariff(s))
   const resources=['city','world','prison','wing','room'].map(scene=>drawHeader({...s,scene}))
   drawHeader(s)
   const loop=[]
   const amounts=[]
   const time=s.clock
   for(const t of [0,.25,.5,.75,1]){
    s.clock=time+t
    document.querySelector('#markers').innerHTML=markers(s,view,charge)
    loop.push(document.querySelector('.price-corners')?.getAttribute('transform'))
    amounts.push(document.querySelector('.price-ground .price-row')?.innerHTML)
   }
   s.clock=time
   document.querySelector('#markers').innerHTML=markers(s,view,charge)
   const active=[...document.querySelectorAll('.cargo-flight use')].map(e=>e.getBoundingClientRect())
   const price=document.querySelector('.price-bubble')?.getBoundingClientRect()
   if(price&&active.some(b=>b.right>price.left&&b.left<price.right&&b.bottom>price.top&&b.top<price.bottom))throw Error('flight hides payment balance')
   const pips=document.querySelectorAll('.price-bubble .price-row')
   return {visible:active.length,largest:Math.max(...active.map(r=>r.width)),spent:s.deposit.paid,rows:pips.length,
    paid:document.querySelectorAll('.price-bubble .price-check').length,loop,stable:new Set(amounts).size,counts,resources}
  }
 })
 for(const [step,t,name] of [[2,.94,'05-coin'],[2,1.27,'06-rice'],[3,1.24,'07-wood'],[3,1.39,'08-landing']]){
  const result=await p.evaluate(([i,t])=>window.renderPayment(i,t),[step,t])
  const material=step===2?'food':'wood'
  const launched=t<1?0:Math.floor((t-1)*16)+1
  assert.equal(result.counts.coin,8)
  assert.equal(result.counts[material],launched)
  assert.equal(result.visible,8+launched-Math.max(0,Math.floor((t-1.2)*16)+1))
  assert(result.largest>=10&&result.largest<=25)
  assert.equal(result.rows,2)
  assert.equal(result.spent.coin,t===.94?8:10)
  assert.equal(result.spent[material],t===.94?0:t===1.39?7:t===1.27?5:4)
  assert.equal(result.paid,t<1?0:1)
  assert.deepEqual(result.loop,['scale(1.0500)','scale(1.1000)','scale(1.0500)','scale(1.0000)','scale(1.0500)'])
  assert.equal(result.stable,1)
  for(const [i,keys] of result.resources.entries())assert.deepEqual(keys,i<2?['food','wood','iron','power','gem']:['food','wood','iron','coin'])
  if(dir){
   await p.waitForTimeout(180)
   await p.screenshot({path:join(dir,name+'.png')})
  }
 }
 console.log('Passed mobile payment: currency, rice, lumber, balance and breath loop, interior coin / outdoor power in 5 scenes')
}finally{await browser.close();await server.close()}
