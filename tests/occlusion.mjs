import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const entry=`
import * as T from 'three'
import {protectView} from './src/engine/occlusion'
const r=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:false})
r.setSize(256,256)
const gl=r.getContext()
const sample=x=>{
 const a=new Uint8Array(4)
 gl.readPixels(x,128,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a)
 return [...a]
}
const s=new T.Scene()
function add(color,w,z){
 const x=new T.Mesh(new T.BoxGeometry(w,5,.1),new T.MeshBasicMaterial({color}))
 x.position.z=z;s.add(x);return x
}
add(0x0000ff,10,0)
const wall=add(0xff0000,10,3)
const inner=add(0x00ff00,.3,.48)
wall.userData.foreground=true
const wagon=add(0xff0000,.3,3.5)
wagon.material=wall.material
wagon.userData.noCut=true
wagon.visible=false
const shots=[]
wagon.userData.foreground=true
const ordinary=add(0xff0000,.3,3.7)
ordinary.material=wall.material
ordinary.visible=false
const time=performance.now.bind(performance)
let tick=0
Object.defineProperty(performance,'now',{value:()=>time()+tick})
for(const c of [new T.OrthographicCamera(-4,4,4,-4,.01,100),new T.PerspectiveCamera(45,1,.01,100)]){
 c.position.z=10
 inner.visible=false
 const render=(x=0)=>{
  tick+=240
  for(let i=0;i<3;i++)protectView(s,c,[x,0,0],.16,1.4)
  r.render(s,c);shots.push([sample(128),sample(193)])
 }
 render()
 inner.visible=true;render()
 render(14)
 wall.position.z=.88;render();wall.position.z=3
 wagon.visible=true;render();wagon.visible=false
 ordinary.visible=true;render();ordinary.visible=false
}
window.shots=shots
`
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450))})
 p.on('pageerror',e=>errors.push(e.message))
 await p.addScriptTag({content:js})
 const shots=await p.evaluate(()=>window.shots)
 assert.deepEqual(errors,[])
 for(let i=0;i<12;i++){
  const [center,outer]=shots[i]
  const n=i%6
  if(n===0)assert.deepEqual(center,outer,'frame must not have a hole at the actor')
  if(n===0||n===1){
   assert.ok(center[n===1?1:2]>175&&center[0]>2,'a complete occluder should become translucent '+center)
  }else assert.ok(center[0]>245,'cart, untagged prop, near wall or restored wall '+i+' '+center)
  if(n!==2&&n!==3)assert.ok(outer[2]>175,'uniform whole-object opacity '+i)
 }
 console.log('Both lenses fade only marked whole objects, preserving shared materials, props and the wagon.')
}finally{await browser.close()}
