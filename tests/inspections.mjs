// Generate a portable hands-on sampler using exactly the game's scenes.
// The sampler never imports the main loop or opens the story / demo slots.
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {inspectObject} from './inspection-input.mjs'
import {busts} from '../src/cast-art.ts'

const entry=`
import {examine,exercises} from './src/inspection'
const play=document.querySelector('main')
const groups={入所:['wash'],赤松厅:['writ','aya','report','marks','cuffs','range'],源十郎案:['wolf','scroll','dust','prints']}
for(const [name,ids] of Object.entries(groups)){
 const list=document.createElement('div')
 list.innerHTML='<h2>'+name+'</h2>'
 for(const id of ids){
  const b=document.createElement('button')
  b.dataset.pick=id
  b.innerHTML=exercises[id].title+'<i>›</i>'
  b.onclick=()=>{
   play.dataset.completed=''
   examine(play,id,()=>{
    play.dataset.completed=id
    b.querySelector('i').textContent='✓'
    b.focus({preventScroll:true})
   },()=>b.focus({preventScroll:true}))
  }
  list.append(b)
 }
 play.querySelector('nav').append(list)
}
const pick=document.querySelectorAll('[data-pick]')
for(const b of pick)if(location.hash.slice(1)===b.dataset.pick)b.click()
`
const bank={}
for(const file of readdirSync('src/audio/fx')){
 if(!/\.(mp3|ogg)$/.test(file))continue
 bank['fx/'+file.slice(0,-4)]='data:audio/'+(file.endsWith('ogg')?'ogg':'mpeg')+';base64,'+readFileSync('src/audio/fx/'+file).toString('base64')
}
// Resolve the game's ESM URLs in Node before esbuild wraps the portable
// preview in a classic script. All portraits remain available offline.
const portraits=Object.fromEntries(Object.entries(busts).map(([id,src])=>[
 id,'data:image/webp;base64,'+readFileSync(new URL(src)).toString('base64')
]))
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,minify:true,write:false,
 plugins:[{name:'inspection-assets',setup(b){
  b.onLoad({filter:/audio-bank\.ts$/},()=>({contents:'export const bank='+JSON.stringify(bank),loader:'js'}))
  b.onLoad({filter:/cast-art\.ts$/},()=>({contents:'export const busts='+JSON.stringify(portraits),loader:'js'}))
 }}],
 loader:{'.css':'empty','.png':'dataurl'}})).outputFiles[0].text
const license=readFileSync('node_modules/three/LICENSE','utf8').replaceAll('--','—')
const css=['game','inspection/inspection','inspection/docket','inspection/compare']
 .map(f=>readFileSync('src/'+f+'.css','utf8')).join('\n')
const folder='.local/inspections',output=folder+'/index.html'
mkdirSync(folder,{recursive:true})
writeFileSync(output,`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>赤松奉行所 · 亲手查验</title><style>${css}
main{background:radial-gradient(ellipse at top right,#406564,transparent 62%),#132938}
#play>header{margin:9cqw 7cqw 5cqw;display:flex;align-items:center;gap:4cqw}
#play>header b{color:#ffebc0;background:#993523;box-shadow:inset 0 0 0 .52cqw #993523,inset 0 0 0 .8cqw #ffe7af;
 font:700 5cqw/1.1 var(--script);writing-mode:vertical-lr;letter-spacing:.3cqw;text-align:center;padding:1.65cqw}
h1,h2{position:static;display:block;color:inherit;letter-spacing:.35cqw;margin:0;padding:0;background:none;border:0}
h1{font:700 8cqw/1.2 var(--script)}header small{font:600 3.4cqw/1.5 var(--reading);letter-spacing:1.24cqw;color:#ecc689}
nav{background:var(--ledger);margin:0 6cqw;padding:0 4cqw;border:.5cqw double #c29358;box-shadow:0 2cqw 5cqw #0a192d88}
nav div{display:grid;grid-template-columns:22cqw 1fr;align-items:center;padding:1.25cqw 0;border-bottom:1px solid #b68b5688}
nav div:last-child{border:0}
nav h2{font:700 5cqw var(--script);color:var(--seal)}
nav button{grid-column:2;height:11cqw;background:none;color:#172f3e;border:0;margin:0;box-shadow:none;justify-content:space-between;font:600 4.2cqw var(--reading)}
nav button+button{border-top:1px dashed #b68b5677}
nav button i{font:6cqw Georgia;color:#34665b}
nav button:hover,nav button:focus-visible{background:#bd976329}
#play>footer{color:#ebdaba;text-align:center;margin-top:6cqw;font-size:3.4cqw;letter-spacing:.27cqw}
</style><main id="play"><header><b>赤松</b><div><small>赤松奉行所</small><h1>亲手查验</h1></div></header><nav></nav>
<footer>点选场景即可试玩　·　不影响主线进度</footer></main><script>${js}</script><!--
${license}
--></html>`)
const url=pathToFileURL(output).href
console.log(url)
if(process.argv.includes('--preview'))process.exit(0)
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await browser.newPage({viewport:{width:405,height:720},hasTouch:true})
 p.setDefaultTimeout(90000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
 await p.goto(url)
 const inspect=p.locator('#inspection')
 const shot=async name=>{
  if(process.argv.includes('--capture'))await p.screenshot({path:folder+'/'+name+'.png'})
 }
 await shot('index')
 const ids=await p.locator('[data-pick]').evaluateAll(xs=>xs.map(el=>el.dataset.pick))
 assert.deepEqual(ids,['wash','writ','aya','report','marks','cuffs','range','wolf','scroll','dust','prints'])
 // The overlays pass pointer events through to the Three.js canvas.
 async function center(selector){
  const rect=await inspect.locator(selector).boundingBox()
  assert.ok(rect?.width&&rect?.height,selector+' must have a visible layout')
  return [rect.x+rect.width/2,rect.y+rect.height/2]
 }
 async function tap(selector){await p.touchscreen.tap(...await center(selector))}
 async function portraitsVisible(selector,expected){
  const images=inspect.locator(selector)
  assert.equal(await images.count(),expected)
  await images.evaluateAll(list=>Promise.all(list.map(img=>img.decode())))
  assert.ok(await images.evaluateAll(list=>list.every(img=>img.src.startsWith('data:image/webp;')&&img.naturalWidth>0&&img.width>0)))
 }
 async function verify(id){
  if(id==='writ'){
   const box=await inspect.boundingBox()
   await p.touchscreen.tap(box.x+box.width/2,box.y+box.height*.35)
   await p.waitForSelector('#inspection[data-portrait="166"]')
   await inspect.getByText('点画像提审').waitFor()
   assert.equal(await inspect.getAttribute('data-portrait'),'171')
   await shot('writ-poster')
   await tap('canvas')
  }else if(id==='aya'){
   if(await inspect.getAttribute('data-compare')==='listen'){
    await p.waitForSelector('#inspection[data-line=trial_poster][data-ready=yes]')
    await p.mouse.click(...await center('canvas'))
   }
   await p.waitForSelector('#inspection[data-compare="unwrap"]')
   await tap('.sasuke-hood')
   await inspect.locator('.sasuke-pair').waitFor()
   await portraitsVisible('.sasuke-pair img',2)
   await shot('aya-match')
   await tap('.sasuke-sketch [data-trait="scar"]')
   await tap('.sasuke-sketch [data-trait="scar"]')
   assert.equal(await inspect.getAttribute('data-progress'),'50%')
   await tap('.sasuke-sketch [data-trait="seam"]')
  }else if(id==='report'){
   const [x,y]=await center('.file-print')
   const box=await inspect.boundingBox()
   await p.mouse.move(x,y)
   await p.mouse.down()
   await p.mouse.move(x,y-box.height*.36,{steps:9})
   await p.mouse.up()
  }else if(id==='cuffs'){
   await tap('.sasuke-lock')
   await p.waitForSelector('#inspection[data-compare="take"]')
  }else return inspectObject(p,id)
  await inspect.waitFor({state:'detached',timeout:15000})
 }
 for(const id of ids){
  await p.locator('[data-pick='+id+']').tap()
  await inspect.waitFor()
  await p.waitForTimeout(1100)
  await shot(id)
  await verify(id)
  assert.equal(await p.locator('main').getAttribute('data-completed'),id)
  console.log('Completed',id)
 }
 await p.locator('[data-pick=wash]').tap()
 await inspect.waitFor()
 await p.keyboard.down('Space')
 await p.waitForFunction(()=>parseInt(document.querySelector('#inspection').dataset.progress)>0)
 await p.keyboard.down('Control')
 await p.keyboard.up('Space')
 await p.keyboard.up('Control')
 const paused=await inspect.getAttribute('data-progress')
 await p.waitForTimeout(450)
 assert.equal(await inspect.getAttribute('data-progress'),paused,'release must stop the spray even with a modifier held')
 await p.keyboard.press('Escape')
 await inspect.waitFor({state:'detached'})
 assert.equal(await p.locator('main').getAttribute('data-completed'),'')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
