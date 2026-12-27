import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {copyFileSync,writeFileSync} from 'node:fs'
const shifts=process.argv.includes('--shifts')
const fields=process.argv.includes('--fields')
const script=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {Person} from './src/engine/people'
import {daylight} from './src/engine/edo-scenes/daylight'
import {attachFace} from './art/edo-cast/face.js'
import {roster} from './art/edo-cast/roster.js'
const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
r.setSize(440,480);r.setClearColor(0,0)
const camera=new T.OrthographicCamera(-.729,.729,.795,-.795,.1,25)
camera.position.set(0,1.72,5);camera.lookAt(0,1.14,0)
const scene=new T.Scene(),{sun}=daylight(scene,512)
scene.background=null;sun.position.set(-4,6,4)
window.paint=(role)=>{
 const p=new Person(scene,role)
 // Distant workers use simplified heads in town. For their named cards
 // render the full face from the same hair, costume, expression and seed.
 if(${fields}){
  p.head.getObjectByName('FaceSculpt')?.removeFromParent()
  attachFace(p.head,{...roster.get(role),id:'portrait-'+role})
 }
 p.pose(0,0,.27,.54)
 p.head.rotation.y=-.28
 r.render(scene,camera)
 const url=r.domElement.toDataURL('image/webp',.95)
 scene.remove(p.root)
 return url.split(',')[1]
}`},bundle:true,write:false,loader:{'.png':'dataurl','.webp':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
try{
 const p=await browser.newPage()
 p.on('pageerror',e=>console.error(e))
 await p.addScriptTag({content:script.outputFiles[0].text})
 for(const id of fields?['107','111','118']:shifts?['104','113','119','123']:['122','124','125']){
  const encoded=await p.evaluate(id=>window.paint(id),id)
  const path=fields||shifts?'ui/assets/ceremony-'+id+'.webp':'art/edo-cast/busts/'+id+'.webp'
  writeFileSync(path,Buffer.from(encoded,'base64'))
 }
 if(shifts)copyFileSync('art/edo-cast/busts/117.webp','ui/assets/ceremony-117.webp')
}finally{await browser.close()}
