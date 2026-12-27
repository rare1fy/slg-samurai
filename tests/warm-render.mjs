// node tests/warm-render.mjs — real WebGL, with no game saves or asset server.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const bundle=await build({bundle:true,write:false,stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {drawWarm,releaseWarm} from './src/engine/warm-render'
window.checkWarm=()=>{
 const r=new T.WebGLRenderer(),gl=r.getContext()
 const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe9ce,2.48)
 sun.position.set(-4,6,2);sun.castShadow=true
 const saved=sun.position.clone(),sky=new T.Color(0xaabbcc)
 scene.background=sky;scene.fog=new T.Fog(sky,12,23)
 const geo=new T.BoxGeometry(1,1,1),base=new T.MeshLambertMaterial({color:0xb46932})
 let compiled=0
 base.onBeforeCompile=()=>compiled++
 const a=new T.Mesh(geo,base),b=new T.Mesh(geo,base)
 a.userData.castActor=true
 b.position.x=1.1
 scene.add(a,b,sun,sun.target,new T.HemisphereLight(0xffffff,0x8090aa,1))
 const ortho=new T.OrthographicCamera(-2,2,3,-3,.05,35)
 const lens=new T.PerspectiveCamera(45,2/3,.05,35)
 const expect=(ok,detail)=>{if(!ok)throw Error(detail)}
 const pixel=()=>{
  const c=new Uint8Array(4)
  gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,c)
  expect(gl.getError()===gl.NO_ERROR,'WebGL error')
  return c.join(',')
 }
 const restored=()=>{
  expect(!r.getRenderTarget()&&r.info.autoReset,'renderer state leaked')
  expect(a.material===base&&b.material===base,'shared material changed')
  expect(sun.position.equals(saved)&&scene.background===sky&&scene.fog.color.equals(sky),'light or sky changed')
 }
 for(const [i,cam] of [ortho,lens].entries()){
  r.setSize(144+48*i,216+72*i,false)
  cam.position.set(0,2,4);cam.lookAt(0,0,0)
  r.render(scene,cam)
  const unstyled=pixel()
  const draw=()=>{drawWarm(r,scene,cam,i?'battle':'city');restored();return pixel()}
  const first=draw(),count=compiled,textures=r.info.memory.textures
  expect(first!==unstyled&&first.endsWith(',255'),'warm pass missing or alpha leaked')
  for(let j=0;j<5;j++)expect(draw()===first,'unstable pixels')
  expect(count===compiled&&textures===r.info.memory.textures,'resources recreated per frame')
  expect(r.info.render.triangles===26,'lost scene draw statistics')
  drawWarm(r,scene,cam,'station',cam.position.length())
  const indoor=pixel()
  expect(indoor!==first,'lighting did not change with the scene')
  a.userData.lanterns=[new T.Vector3(0,.3,.64)]
  drawWarm(r,scene,cam,'station',cam.position.length())
  expect(pixel()!==indoor,'local lantern did not illuminate the actor')
  expect(draw()===first,'indoor lighting leaked into daylight')
  delete a.userData.lanterns
 }
 const nested=new T.WebGLRenderTarget(32,32)
 r.setRenderTarget(nested)
 drawWarm(r,scene,ortho,'outdoor')
 expect(r.getRenderTarget()===nested&&r.info.render.triangles===24,'portrait target intercepted')
 r.setRenderTarget(null);nested.dispose()
 const expected=Error('interrupted scene draw')
 scene.onBeforeRender=()=>{throw expected}
 try{drawWarm(r,scene,lens,'outdoor');throw Error('missing render')}
 catch(e){if(e!==expected)throw e}
 restored()
 base.dispose();geo.dispose();releaseWarm(r)
 expect(r.info.memory.textures===0&&r.info.memory.geometries===0,'render resources leaked')
 r.dispose();r.forceContextLoss()
}
`}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const compact of [false,true]){
  const p=await browser.newPage(compact?{userAgent:'Android'}:{})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addScriptTag({content:bundle.outputFiles[0].text})
  await p.evaluate(()=>window.checkWarm())
  assert.deepEqual(errors,[])
  await p.close()
 }
 console.log('Warm renderer passed both sampling profiles, resize, nested draws, restore and disposal.')
}finally{await browser.close()}
