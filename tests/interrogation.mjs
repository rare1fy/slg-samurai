import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'

// Use the live renderer, camera and projected SVG. No gameplay slot is touched.
const entry=`
import {View} from './src/view'
import {start,demonstration} from './src/game'
import {markers,setup} from './src/hud.js'
import {workDuration} from './src/deposit'
const view=new View(document.querySelector('canvas'))
setup()
const hud=document.querySelector('#markers')
let s
window.sample=(i,job,dialogue='',line=0)=>{
 const patrol=i===38
 if(!s||s.step!==i){
  s=patrol?demonstration():start()
  Object.assign(s,{pos:[-6.52,-12.53],step:i,scene:'prison',cells:patrol?6:2,escorting:[10,13].includes(i),
    leg:[10,13].includes(i)?1:0,duty:patrol?3:0})
 }
 Object.assign(s,{dialogue,line,phase:'talk',workTime:job,clock:job+2.39,beatTime:1.13,lineTime:.84})
 view.draw(s,.6,job>0)
 const markup=dialogue?'':markers(s,view,job/workDuration(s,'court'))
 hud.innerHTML=markup
 const bubbles=Array.from(hud.querySelectorAll('.court-bubble')).map(el=>{
  const b=el.getBoundingClientRect()
  return {x:b.x,y:b.y,w:b.width,h:b.height,live:el.dataset.speaking==='true'}
 })
 return {bubbles,progress:hud.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow'),
  heads:view.hearing?.heads.map(v=>v.toArray()),zoom:view.hearing?.mix,
  pin:markup.includes('p-court'),time:workDuration(s,'court')}
}
`
const result=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,
 loader:{'.png':'dataurl','.webp':'dataurl','.mp3':'empty','.css':'empty'},logLevel:'silent'})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const capture=process.argv.includes('--capture'),folder='.local/hearing-review/'
if(capture)mkdirSync(folder,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:486,height:864}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setContent('<style>canvas,svg{position:absolute;inset:0;width:100%;height:100%}text{font-family:Microsoft Yahei;font-weight:bold}</style><canvas></canvas><svg id="defs" hidden></svg><svg id="markers" viewBox="0 0 824 1464"></svg><div id="speech" hidden></div>')
 await page.addScriptTag({content:result.outputFiles[0].text})
 assert.deepEqual(errors,[])
 const frame=async(name,...p)=>{
  const data=await page.evaluate(args=>window.sample(...args),p)
  if(capture)await page.screenshot({path:folder+name+'.png'})
  return data
 }
 for(const step of [10,13,38]){
  const entry=await frame('enter-'+step,step,.72)
  assert.equal(entry.bubbles.length,0)
  let before=-1
  for(const [j,job] of [1.78,2.54,3.32,4.12].entries()){
   const r=await frame('hearing-'+step+'-'+j,step,job)
   assert.equal(r.zoom,1)
   assert.equal(r.pin,false)
   assert.equal(r.bubbles.length,2)
   assert.equal(r.bubbles[0].live,j%2===0)
   assert.equal(r.bubbles[1].live,j%2!==0)
   assert.ok(Number(r.progress)>before)
   before=Number(r.progress)
   const [l,h]=r.bubbles
   assert.ok(l.x>0&&l.x+l.w<h.x&&h.x+h.w<486&&l.y>96&&h.y>96)
   const [a,b]=r.heads
   assert.ok(a[0]<-7&&b[0]>-6&&Math.abs(a[2]-b[2])<.21)
   assert.ok(a[1]<1.4&&b[1]<1.4)
  }
  if(step===38){
   const left=await frame('patrol-leave',step,entry.time-.1)
   assert.equal(left.bubbles.length,0)
   assert.ok(left.zoom<.05)
  }else{
   const talk=await frame('statement-'+step,step+1,0,String(step+1),1)
   assert.equal(talk.zoom,1)
   assert.equal(talk.bubbles.length,0)
   if(step===10)await frame('latch',11,0,'11',4)
   await frame('wait-'+step,step+1,0)
   await frame('gate-'+step,step+2,1.2)
  }
 }
 assert.deepEqual(errors,[])
 console.log('Both story hearings, seated dialogue, alternating progress bubbles and patrol exit passed')
}finally{await browser.close()}
