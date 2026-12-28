// Standalone rehearsal, no main entry, game state or save slots.
import {inspectObject} from './inspection-input.mjs'
import {tapPx,pxScreen} from './touch-px.mjs'
import {build} from 'esbuild'
import {replayCss} from './replay-css.mjs'
import {audioSource} from '../audio-source.mjs'
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const order=['heir','escort','receipt','rescue','wolf','return','receiptWolf','ranch','cart']
// Copy just the saved chase screen and its dependencies. Replays should never
// import the city controller, other HUDs, or a second definition of this panel.
const {pxui,unit,column,theme,screens,assets}=JSON.parse(readFileSync('ui/layout.json','utf8'))
const fair_chase=screens.fair_chase
const frames={},images={},metadata={}
function collect(n){
 if(n.frame)frames[n.frame]=theme.frames[n.frame]
 for(const src of [n.src,frames[n.frame]?.src])if(src&&!metadata[src]){
  metadata[src]=assets[src]
  images[src]='data:image/'+src.split('.').pop()+';base64,'+readFileSync('ui/'+src).toString('base64')
 }
 n.children?.forEach(collect)
}
collect(fair_chase)
const layout={pxui,unit,column,theme:{palette:theme.palette,frames},screens:{fair_chase},assets:metadata}
const entry=`
import {openLandScene} from './src/land-scenes'
import {loadGameFonts} from './src/pxui/typography'
import {score} from './src/mix'
import {surface} from './src/pxui/browser'
import {createUI} from './src/vendor/pxui/pxui'
import {bindChase} from './src/pxui/chase'
import {syncStage} from './src/viewport'
import font from './ui/font.js'
const host=document.querySelector('main')
let chaseDisplay
function prepareChase(){
 const canvas=document.createElement('canvas')
 canvas.id='pxui'
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:130;pointer-events:none'
 canvas.hidden=true
 host.append(canvas)
 syncStage(host)
 const {platform,gl,resize,hook}=surface(host,canvas)
 const ui=createUI({platform,gl,font,assets:${JSON.stringify(images)}})
 ui.load(${JSON.stringify(layout)})
 let handler
 const update=bindChase(ui,id=>handler?.(id),matchMedia('(prefers-reduced-motion: reduce)').matches)
 hook(()=>!!handler,(x,y)=>ui.hitTest(x,y),()=>!!handler,()=>{})
 new ResizeObserver(()=>syncStage(host)).observe(host)
 return (model,send)=>{
  if(!model){
   handler=undefined;canvas.hidden=true;ui.only()
  }else{
   if(!handler){canvas.hidden=false;ui.only('fair_chase')}
   handler=send
   update(model)
  }
  resize()
  gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  ui.render()
 }
}
function run(id){
 document.body.dataset.result=''
 if(id==='ranch'&&!chaseDisplay)chaseDisplay=prepareChase()
 openLandScene(host,id,result=>{score('');document.body.dataset.result=result},
   id==='ranch'?{chase:chaseDisplay,verified:0,record:()=>{}}:undefined)
}
const titles=['赤松保卫战','押解朝仓义胤','少主收押 · 返衙','火场救出猎户','二审 · 源十郎','押解望月源十郎','源十郎收押 · 返衙','牢中暴动 · 追逃','空甲疑阵 · 追车']
const actions=['守城','押送','交接','破锁','判决','验押','交接','撒网','查验']
loadGameFonts().then(()=>{
for(const [i,id] of ${JSON.stringify(order)}.entries()){
 const b=document.createElement('button')
 b.innerHTML='<em>0'+(i+1)+'</em><strong>'+titles[i]+'</strong><small>'+actions[i]+'　›</small>'
 b.dataset.open=id
 b.onclick=()=>run(id);host.querySelector('nav').append(b)
}
const id=location.hash.slice(1)||${process.argv.includes('--siege')?"'heir'":"''"}
if(document.querySelector('[data-open="'+id+'"]'))run(id)
})
`
const script=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,minify:true,write:false,plugins:[{name:'replay-audio',setup(build){build.onLoad({filter:/cast-art\.ts$/},()=>({contents:'export const busts='+JSON.stringify(Object.fromEntries([133,137,139,141,155,162,170,176].map(id=>[id,'data:image/webp;base64,'+readFileSync('art/edo-cast/busts/'+id+'.webp').toString('base64')]))),loader:'js'}));build.onLoad({filter:/audio-bank\.ts$/},()=>({contents:audioSource(true),loader:'js'}))}}],loader:{'.css':'empty','.png':'dataurl'}})).outputFiles[0].text
const license=readFileSync('src/fonts/OFL.txt','utf8').replaceAll('--','—')
const css=replayCss('engine/roadside','inspection/inspection')
const file=process.argv.includes('--siege')?'dist/赤松保卫战.html':'.local/land-scenes.html'
mkdirSync('.local/ui-review',{recursive:true})
writeFileSync(file,`<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>赤松奉行所 · 演出回看</title>
<!-- ${license} -->
<style>${css}
#play{background:radial-gradient(ellipse at top right,#4b6867,#1c3540 54%,#152833);border:.6cqw double #ad8453}
#play>header{margin:8cqw 6cqw 4cqw;display:flex;justify-content:space-between;align-items:center;color:#e5c598;letter-spacing:.5cqw;font-size:3cqw}
#play>header b{border:1px solid #ebbf8a;padding:1.2cqw 2cqw;background:#913827;color:#ffecd3;font:700 4cqw var(--script)}
#play>h1{margin:0 6cqw 4cqw;font:700 8.3cqw var(--script);letter-spacing:1cqw}
#play>nav{margin:0 6cqw;display:grid;background:var(--ledger);border:1px solid #ad8453;padding:0 3cqw;box-shadow:0 2cqw 4cqw #0d1b2380}
#play>nav button{display:grid;grid-template-columns:10cqw 1fr auto;align-items:center;color:#1f363e;background:none;border:0;border-bottom:1px solid #96673859;box-shadow:none;margin:0;padding:0;height:13.2cqw;text-align:left;border-radius:0}
#play>nav button:last-child{border:0}
#play>nav button:hover,#play>nav button:focus-visible{background:#b9996828}
#play>nav em{font:600 4.4cqw Georgia;color:#983524}
#play>nav strong{font:700 4.8cqw var(--script)}
#play>nav small{font-size:3cqw;letter-spacing:.18cqw;color:#766047}
#play>footer{margin-top:5cqw;color:#ddceb6;font-size:3.1cqw;text-align:center}
</style>
<main id="play"><header><b>赤松奉行所</b>地块壹至叁</header><h1>演出回看</h1><nav></nav><footer>选择片段亲自操作　·　不写入主线存档</footer></main><script>${script}</script>`)
console.log(pathToFileURL(file).href)
if(process.argv.includes('--preview'))process.exit(0)
const capture=process.argv.includes('--capture')
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await browser.newPage({viewport:{width:360,height:640},reducedMotion:'reduce',hasTouch:true})
 p.setDefaultTimeout(50000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.goto(pathToFileURL(file).href)
 const act=token=>p.locator('[data-land-action="'+token+'"]')
 const snap=async name=>{
  if(capture)await p.screenshot({path:'.local/ui-review/ld-'+name+'.png'})
 }
 await snap('menu')
 assert(await p.locator('main>footer').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
 const required={heir:[],escort:['claim'],rescue:['beam','shackle'],wolf:['inspect'],
  return:[],receipt:[],receiptWolf:[],cart:['inspect']}
 for(const id of process.argv.includes('--ranch')?['ranch']:order){
  await p.locator('[data-open="'+id+'"]').tap()
  if(id==='ranch'){
   // Real time from the doorway to the stopped horse, including the first-throw hold.
   await pxScreen(p,'fair_chase')
   await p.waitForTimeout(1500)
   assert.deepEqual(await p.evaluate(()=>[
    PXUI.node('chase_hand').visible,PXUI.node('chase_timer').vars.v,
    PXUI.node('chase_count').vars.v,PXUI.node('chase_pause').visible,
    PXUI.node('chase_net').visible,PXUI.node('chase_bow').visible,PXUI.node('chase_hint').vars.v
   ]),[true,'00:30','擒获 0',false,true,false,'靠近逃犯时撒网'])
   await snap('ranch-guide')
   await tapPx(p,'chase_throw')
   await p.waitForFunction(()=>PXUI.node('chase_count').vars.v==='擒获 1')
   await snap('ranch-hit')
   await p.waitForSelector('#land-scene[data-step=caught]')
   assert.equal(await p.evaluate(()=>PXUI.node('chase_timer').vars.v),'00:00')
   assert.equal(await p.evaluate(()=>PXUI.node('chase_controls').visible),false)
   await snap('ranch-stop')
   await p.waitForFunction(()=>document.body.dataset.result==='1')
   await pxScreen(p,'fair_chase',false)
   assert.equal(await p.locator('#land-scene').count(),0)
   console.log('ranch guide / swing / stop 1')
   continue
  }
  const expected=id==='wolf'?'confess':'done'
  const seen=[]
  for(let guard=0;guard<20;guard++){
   const status=await p.evaluate(()=>{
    const layer=document.getElementById('land-scene')
    if(!layer)return {result:document.body.dataset.result}
    if(document.getElementById('inspection'))return {current:'inspect'}
    const current=layer.dataset.step
    const next=layer.querySelector('[data-land-action=next]')
    if(!next.hidden){next.click();return {fast:true}}
    return {current}
   })
   if(status.fast)continue
   if(status.result){assert.equal(status.result,expected);break}
   const step=status.current
   seen.push(step)
   if(id==='wolf'){
    await inspectObject(p,'scroll')
    await inspectObject(p,'dust')
   }else{
    const token=step
    const btn=act(token)
    const box=await btn.boundingBox()
    assert.ok(box&&box.x+box.width/2>1&&box.x+box.width/2<359&&box.y+box.height/2>1&&box.y+box.height/2<639,id+' '+step)
    if(!seen.slice(0,-1).length||step==='verdict'||step==='miss'||step==='bind')await snap(id+'-'+step)
    await btn.tap()

   }
  }
  assert.deepEqual(seen,required[id])
  assert.equal(await p.locator('#land-scene').count(),0)
  console.log(id,seen.join(' / '),expected)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
