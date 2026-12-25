// Sample the in-game camera and actor rigs at known source times, independent
// of wall-clock speed. This test never opens the main game or a save.
import {build} from 'esbuild'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const entry=`
import {stageView} from './src/prologue'
import {escort} from './src/engine/edo-scenes/postroad'
import {arrival} from './src/engine/edo-scenes/street'
import * as T from 'three'
const r=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true})
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFSoftShadowMap
document.body.style.margin=0
r.setSize(396,704)
document.body.append(r.domElement)
let last,view
window.frame=([part,t])=>{
 if(last!==part){
  view?.dispose()
  view=stageView(r,part,part==='arrival'?arrival:escort)
  last=part
 }
 view.draw(t)
 return r.info.render.triangles
}
`
const code=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.css':'empty','.png':'empty'},plugins:[{name:'camera',setup(api){
 api.onLoad({filter:/prologue\.ts$/},({path})=>({loader:'ts',contents:readFileSync(path,'utf8').replace('function stageView(','export function stageView(')}))
}}]})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:396,height:704}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await p.addScriptTag({content:code.outputFiles[0].text})
 mkdirSync('.local/places',{recursive:true})
 for(const [name,at] of [['escort',7.53],['escort',8.34],['arrival',40.92],['arrival',41.97],['arrival',42.5],['arrival',44.45]]){
  const count=await p.evaluate(arg=>window.frame(arg),[name,at])
  assert.ok(count>10000)
  await p.screenshot({path:'.local/places/'+name+'-'+at+'.png'})
  console.log(name,at,count)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
