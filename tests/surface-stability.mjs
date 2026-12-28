// node tests/surface-stability.mjs
// Check the final GPU output at a phone-sized pixel pitch. No game saves.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const bundle=await build({bundle:true,write:false,stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {bake,group} from './src/engine/kit'
import {interiorKit as f} from './src/engine/edo-scenes/interior'
import {drawWarm,releaseWarm} from './src/engine/warm-render'
import {daylight} from './src/engine/edo-scenes/daylight'

window.measure=mobile=>{
 const width=512,height=312,span=10,pitch=55*Math.PI/180
 const r=new T.WebGLRenderer(),gl=r.getContext()
 r.setSize(width,height,false)
 const scene=new T.Scene(),{sun}=daylight(scene,512)
 sun.position.set(-11,18,8)
 const y=span*height/width/2
 const cam=new T.OrthographicCamera(-span/2,span/2,y,-y,.1,120)
 function read(){
  drawWarm(r,scene,cam,'station',24)
  const pixels=new Uint8Array(width*height*4)
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  return pixels
 }
 // An unshadowed square on a uniform background isolates phantom copies
 // from the real contact shadow, DoF, overlapping clothing and animation.
 const wall=new T.Mesh(new T.PlaneGeometry(18,12),new T.MeshLambertMaterial({color:0x997963}))
 scene.add(wall)
 cam.position.z=24
 const reference=read(),actor=new T.Mesh(new T.PlaneGeometry(1.25,1.25),wall.material)
 actor.userData.castActor=true
 actor.position.z=.45
 scene.add(actor)
 const withActor=read()
 let outside=0,rim=0
 for(let y=-45;y<45;y++)for(let x=-45;x<45;x++){
  const distance=Math.max(Math.abs(x+.5),Math.abs(y+.5))-32
  const k=((y+height/2)*width+x+width/2)*4
  const change=reference[k]-withActor[k]
  if(distance>2)outside=Math.max(outside,change)
  if(Math.abs(distance)<=1)rim=Math.max(rim,change)
 }
 scene.remove(wall,actor)
 function floor(stone){
  const root=group(scene)
  if(stone)f.stoneFloor(root,0,0,16,14)
  else f.boards(root,0,0,16,14,.026,true)
  const mesh=bake(root)
  // Move exactly one projected texel in eight increments. Compare each
  // sample with the expected fractional translation of the reference.
  function sample(t){
   const dz=t*span/width/Math.sin(pitch)
   cam.position.set(0,24*Math.sin(pitch),dz+24*Math.cos(pitch))
   cam.lookAt(0,0,dz)
   return read()
  }
  const start=sample(0)
  let squares=0,count=0,jumps=0
  for(let i=1;i<=8;i++){
   const t=i/8,a=sample(t)
   for(let y=80;y<height-80;y++)for(let x=12;x<width-12;x++){
    const k=(width*y+x)*4+1
    const err=a[k]-start[k]*(1-t)-start[k-width*4]*t
    squares+=err*err;count++
    if(Math.abs(err)>25)jumps++
   }
  }
  scene.remove(root)
  mesh.geometry.dispose()
  return {rms:Math.sqrt(squares/count),jumps}
 }
 const wood=floor(false),stone=floor(true)
 // Compile the shadow-enabled material variant from the first frame,
 // as in the game, independently of the unshadowed baseline above.
 releaseWarm(r)
 // Keep the view still and slide the shadow frustum independently. This
 // isolates light-space crawling from the camera's subpixel movement.
 const bars=group(scene)
 f.boards(bars,0,0,16,14,.026,true)
 f.screen(bars,0,-.65,6.35,2.008)
 f.screen(bars,-3,1.4,4,2.008,Math.PI/2)
 const screen=bake(bars)
 cam.position.set(0,24*Math.sin(pitch),24*Math.cos(pitch))
 cam.lookAt(0,0,0)
 r.shadowMap.enabled=true
 r.shadowMap.type=T.PCFSoftShadowMap
 sun.shadow.mapSize.set(mobile?768:2048,mobile?768:2048)
 Object.assign(sun.shadow.camera,{left:-20,right:20,bottom:-23,top:23,near:.2,far:56})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00022;sun.shadow.normalBias=.029
 function cast(t){
  const aim=sun.target.position.set(t*.095,0,-t*.16).clone()
  const pos=sun.position.set(-11,18,8.1).add(aim).clone()
  const pixels=read()
  if(!sun.target.position.equals(aim)||!sun.position.equals(pos))throw Error('light transform leaked')
  return pixels
 }
 screen.castShadow=false
 const unlit=cast(0)
 screen.castShadow=true
 const first=cast(0)
 let shaded=0,jumps=0
 for(let k=1;k<first.length;k+=4)if(unlit[k]-first[k]>20)shaded++
 for(const t of [.25,.5,.75,1,3.5,-2]){
  const a=cast(t)
  for(let k=1;k<first.length;k+=4)if(Math.abs(a[k]-first[k])>18)jumps++
 }
 releaseWarm(r);r.dispose();r.forceContextLoss()
 return {outside,rim,wood,stone,shaded,jumps}
}
`}})
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
try{
 for(const mobile of [true,false]){
  const p=await b.newPage(mobile?{userAgent:'Android Mobile'}:{})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,240))})
  await p.addScriptTag({content:bundle.outputFiles[0].text})
  const m=await p.evaluate(mobile=>window.measure(mobile),mobile)
  console.log(mobile?'Phone':'Desktop',JSON.stringify(m))
  assert.deepEqual(errors,[])
  assert.ok(m.outside<5,'Occlusion leaked beyond the outline')
  assert.ok(m.rim>24,'The light outline disappeared')
  assert.ok(m.shaded>500,'Cell shadows disappeared')
  assert.ok(m.jumps<10,'Static cell shadows crawl when the light follows the camera')
  for(const floor of [m.wood,m.stone]){
   assert.ok(floor.rms<3&&floor.jumps<10,'Floor shimmers while moving')
  }
  await p.close()
 }
}finally{await b.close()}
