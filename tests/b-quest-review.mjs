// Isolated B artwork review. Uses real chapter metadata and state bindings,
// but does not advance the campaign or touch the browser's stored progress.
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {screens} from '../tools/pxui/quest.mjs'
import {questChapters} from '../src/quest-book.ts'
import assert from 'node:assert/strict'
const output='.local/b-quest-review'
mkdirSync(output,{recursive:true})
const layout=JSON.parse(readFileSync('ui/layout.json','utf8'))
// Read the merged editor output and detect stale proposals before rendering.
layout.screens=Object.fromEntries(Object.keys(screens).map(k=>[k,layout.screens[k]]))
assert.deepEqual(layout.screens,JSON.parse(JSON.stringify(screens)),'Merge the five quest screens before review')
const frames=layout.theme.frames
const assets={}
function add(src){
 if(!src||assets[src])return
 assert.ok(existsSync('ui/'+src),src)
 assets[src]='data:image/'+src.split('.').pop()+';base64,'+readFileSync('ui/'+src,'base64')
 assert.ok(layout.assets[src],src)
}
for(const key of ['paper','pine','seal','red','dark','dot']){
 const src='assets/b-'+key+'.webp',id=key==='dot'?'badge':'b_'+key
 assert.equal(frames[id].src,src)
 add(src)
}
function node(d){add(d.src);d.children?.forEach(node);if(d.template)node(d.template)}
for(const s of Object.values(screens))s.children.forEach(node)
for(const c of questChapters())for(const id of ['agent-','b-quest-portrait-'])add('assets/'+id+c.actor+'.webp')
for(const k of ['food','gem','wood','iron','coin','quest','sword','b-quest-battle'])add('assets/'+k+'.webp')
const source=`
 import {bindQuest} from './src/pxui/quest'
 import {surface} from './src/pxui/browser'
 import {createUI} from './src/vendor/pxui/pxui'
 import {syncStage} from './src/viewport'
 import {loadGameFonts} from './src/pxui/typography'
 import {start} from './src/game'
 import {story} from './src/design'
 import {openStory,beats} from './src/land'
 import font from './ui/font'
 window.make=async({assets,layout})=>{
  const host=document.querySelector('main')
  syncStage(host)
  await loadGameFonts()
  const {platform,gl,resize}=surface(host,document.querySelector('canvas'))
  const ui=createUI({platform,gl,font,assets})
  await ui.load(layout)
  const s=start()
  s.dialogue='';s.step=story.length
  openStory(s)
  s.land.active=true
  s.land.done=[];s.land.counts={}
  const bind=bindQuest(ui,()=>{},()=>{})
  window.scene=({name,id})=>{
   if(id==='奉书-领')s.land.commendationClaim=name==='second'?'wolf':'heir'
   if(id==='奉书-用'){
    s.land.commendationClaim=undefined
    s.land.commendationUse=name==='dojo'?'wolf':'heir'
   }
   if(id==='奉行令')s.land.cursor=beats.findIndex(b=>b.title===(name==='urgent'?'奉行所急报':'铁山复工'))
   const intake=start()
   intake.dialogue=''
   intake.step=story.findIndex(task=>task.where==='intake')
   const screen=bind(id==='p-intake'||name==='opening'?intake:s,id,false)
   if(!screen)throw Error(id)
   ui.only(...screen)
   return screen[0]
  }
  const loop=()=>{
   resize();gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
   ui.render();requestAnimationFrame(loop)
  }
  loop()
 }`
const js=(await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,minify:true})).outputFiles[0].text
const fonts=['land','reading','print'].map((file,i)=>'@font-face{font-weight:'+ [400,600,650][i]+';font-family:"'+['West Gate Kai','Akamatsu Sans','Akamatsu Song'][i]+'";src:url(data:font/woff;base64,'+readFileSync('src/fonts/'+file+'.woff','base64')+')}').join('')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:412,height:732}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent('<style>'+fonts+'body{margin:0;background:#453526}main,canvas{width:100vw;height:100vh}</style><main><canvas></canvas></main>')
 await p.addScriptTag({content:js})
 await p.evaluate(input=>window.make(input),{layout,assets})
 for(const [name,id,screen] of [
  ['opening','任务簿','book'],['book','任务簿','book'],['contents','任务簿-目录','book'],
  ['wanted','缉捕','wanted'],['letter','奉行令','order'],['urgent','奉行令','order'],
  ['post','p-intake','post'],['merit','奉书-领','merit'],['use','奉书-用','merit'],
  ['second','奉书-领','merit'],['dojo','奉书-用','merit']
 ]){
  assert.equal(await p.evaluate(input=>window.scene(input),{id,name}),'quest_'+screen)
  await p.waitForTimeout(360)
  assert.deepEqual(errors,[])
  await p.screenshot({path:output+'/'+name+'.png'})
  console.log(name,'ok')
 }
}finally{await b.close()}
