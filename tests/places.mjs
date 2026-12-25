// Direct camera/visibility review using the real scene factories and a clean state.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {lots} from '../src/design.ts'
import {readFileSync,mkdirSync} from 'node:fs'
const dir='.local/places'
mkdirSync(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0},configFile:false,logLevel:'error'})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 const p=await browser.newPage({viewport:{width:414,height:736},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,330));console.log(errors.at(-1))}})
 p.setDefaultTimeout(95000)
 const html=readFileSync('index.html','utf8').replace('<script type="module" src="/src/main.ts"></script>','')
 await p.route('**/places.html',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto(server.resolvedUrls.local[0]+'places.html')
 await p.evaluate(async()=>{
  const [{View},{demonstration,start},{openStory},hud]=await Promise.all(['/src/view.ts','/src/game.ts','/src/land.ts','/src/hud.js','/src/game.css','/src/guide.css'].map(p=>import(p)))
  hud.setup()
  document.getElementById('loading').hidden=true
  const v=new View(document.querySelector('canvas'))
  window.take=(scene,step,x,z,t,zoom)=>{
   const s=step===null?demonstration():start()
   if(scene==='room'){openStory(s);s.land.hall='east'}
   s.scene=scene;s.clock=t;s.idle=t;s.beatTime=2;s.dialogue=''
   if(step!==null)s.step=step
   s.pos=[x,z]
   if(scene==='city'){v.cityAim([x,z],zoom);if(z===32)s.campaign.opened=t>2?1:0}
   if(scene==='wing'||scene==='room')s.wingPos=[x,z]
   if(scene==='bridge'){s.scene='prison';s.incident={time:5,from:[0,0],bridge:true}}
   if(scene==='handover'){
    s.scene='prison';s.step=0;s.pos=[0,z]
    v.jail(s,0,1/60,false)
    s.step=1
    for(let i=1;i<=70;i++){
     s.pos=[x*i/70,z];v.jail(s,i/60,1/60,false)
    }
    for(let i=0;i<t;i++){
     s.workTime=i/60;v.jail(s,2+s.workTime,1/60,true)
    }
    s.workTime=t/60;s.clock=2+s.workTime
   }
   v.draw(s,scene==='handover'?1/60:1,true)
   if(z===32&&t>2){s.clock=t+1;v.draw(s,1,true)}
   const log={draw:v.renderer.info.render.calls,faces:v.renderer.info.render.triangles,blended:[],markers:0}
   v.scene.traverseVisible(o=>{
    if(o.userData.foreground){
     log.markers++
     let active=false
     o.traverseVisible(m=>{if(m.material?.opacity<.2)active=true})
     if(active)log.blended.push(o.name)
    }
   })
   return log
  }
 })
 const frames=[
  ['sidestep','handover',1,3.86,19.72,19],['doorway','handover',1,3.86,19.72,31],
  ['lobby','prison',1,0,21.7,1.12],['intake','prison',2,3.86,19.72,1.15],
  ['cells','prison',7,0,7.1,2.1],['workshop','prison',15,0,-19.8,2.8],
  ['annex','room',null,0,4,1],['wing','wing',null,0,4,1],
  ['castle','city',null,...lots.castle.at,2,1],['riverside','city',null,...lots.mill.at,3,1],
  ['gate','city',null,...lots.prison.at,2,1],['rice','city',null,...lots.farm.at,2,1],
  ['mist','city',null,-4,32,1,1.1],['cleared','city',null,-4,32,3,1.1],['world','world',null,0,0,1],['bridge','bridge',32,0,0,1]]
 for(const [name,...args] of frames){
  if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
  const info=await p.evaluate(v=>window.take(...v),args)
  assert.ok(info.faces>1000,'missing scene '+name)
  await p.screenshot({path:dir+'/'+name+'.png'})
  console.log(name,JSON.stringify(info))
 }
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}
