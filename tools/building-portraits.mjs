// Render the game's own meshes once. No extra WebGL context on phones.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'

const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:0},optimizeDeps:{exclude:['three']},
 plugins:[{name:'building-painter',enforce:'pre',transform(code,id){
  if(id.replaceAll('\\','/').endsWith('/engine/districts.ts'))return code+'\nexport {model}\n'
 }}]})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 const page=await browser.newPage()
 page.on('console',msg=>{if(['error','info'].includes(msg.type()))console.log(msg.text().slice(0,240))})
 await page.route('**/portraits.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
 await page.goto(server.resolvedUrls.local[0]+'portraits.html')
 const data=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {model}=await import('/src/engine/districts.ts')
  const {buildings}=await import('/src/campaign.ts')
  const {plot,wheel}=await import('/src/engine/outdoors.ts')
  const {precinct}=await import('/src/engine/edo-scenes/street.ts')
  const w=320,h=240,n=7
  const keys=['castle','house','mill','farm','prison','castle-4',...buildings.map((_,i)=>i)]
  const target=document.createElement('canvas')
  target.width=w*n;target.height=h*Math.ceil(keys.length/n)
  const paint=target.getContext('2d')
  const render=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  render.setSize(w*2,h*2);render.setClearColor(0,0)
  const camera=new T.OrthographicCamera(-1,1,1,-1,.05,400)
  const scene=new T.Scene()
  const sun=new T.DirectionalLight(0xffedcd,3.05)
  sun.position.set(-4,7,4)
  const rim=new T.DirectionalLight(0xfff1d2,1.15)
  rim.position.set(3,3,-4)
  scene.add(new T.HemisphereLight(0xe4f0ff,0xf4c39e,1.77),sun,rim)
  for(const [j,key] of keys.entries()){
   const obj=new T.Group()
   if(typeof key==='number')model(obj,key)
   else if(key==='prison')precinct(obj,0,0,true)
   else if(key==='castle-4')plot(obj,'castle',4)
   else plot(obj,key,key==='castle'?2:1)
   if(key==='mill'){
    const rotor=new T.Group()
    wheel(rotor);rotor.position.set(-.744,1.68,1.984)
    obj.add(rotor)
   }
   scene.add(obj);obj.updateMatrixWorld(true)
   const focus=new T.Box3().setFromObject(obj).getCenter(new T.Vector3())
   camera.position.set(key==='mill'?33:-34,key==='farm'?42:30,60).add(focus)
   camera.lookAt(focus);camera.updateMatrixWorld()
   const box=new T.Box3(),v=new T.Vector3(),mv=new T.Matrix4(),m=new T.Matrix4()
   obj.traverse(o=>{
    if(!o.isMesh)return
    const pos=o.geometry.attributes.position
    for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
     mv.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
     if(o.isInstancedMesh){o.getMatrixAt(k,m);mv.multiply(m)}
     for(let i=0;i<pos.count;i++)box.expandByPoint(v.fromBufferAttribute(pos,i).applyMatrix4(mv))
    }
   })
   if(box.isEmpty())throw Error('Missing '+key)
   const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3())
   const scale=Math.max(size.x/w,size.y/h)*.529
   Object.assign(camera,{left:c.x-w*scale,right:c.x+w*scale,top:c.y+h*scale,bottom:c.y-h*scale})
   camera.updateProjectionMatrix()
   render.render(scene,camera)
   paint.drawImage(render.domElement,j%n*w,Math.floor(j/n)*h,w,h)
   scene.remove(obj)
  }
  render.dispose()
  return target.toDataURL('image/webp',.94)
 })
 mkdirSync('art/shogun',{recursive:true})
 if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP encoding unsupported')
 writeFileSync('art/shogun/buildings.webp',Buffer.from(data.split(',')[1],'base64'))
 console.log('Building sheet rendered')
}finally{await browser?.close();await server.close()}
