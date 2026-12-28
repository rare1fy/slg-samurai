// Exercise the live scene independently of the save game and the full build.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {mkdirSync,readFileSync} from 'node:fs'
import {streetLines} from '../src/raid-cues.ts'
import {impacts} from '../src/engine/raid-timing.ts'
import {axis,gateZ,cityAt,cityUnit} from '../src/city-plan.ts'

const body=`
 import * as T from 'three'
 import {raid} from './src/engine/raid'
 import {streetPreviews} from './src/raid-cues'
 import {precinct} from './src/engine/edo-scenes/street'
 import {impacts} from './src/engine/raid-timing'
 import {axis,gateZ,cityAt,cityUnit} from './src/city-plan'
 import {incidentOverlay,streetAt,raidLength} from './src/incident'
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,9/16,.1,160)
 const root=new T.Group(),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 r.setSize(432,768)
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
 document.body.prepend(r.domElement)
 const sun=new T.DirectionalLight(0xffeed9,2.24),rim=new T.DirectionalLight(0xe0e1ff,1.21)
 sun.position.set(-40,76,36);sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.06;sun.shadow.bias=-.00022
 Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:.2,far:170})
 sun.shadow.camera.updateProjectionMatrix()
 rim.position.set(-3,4,10)
 scene.add(root,sun,sun.target,rim,new T.HemisphereLight(0xfffced,0xffd6bb,1.41))
 scene.background=new T.Color(0xbcc5c8)
 const town=new T.Group()
 scene.add(town)
 const gate=new T.Group()
 town.add(root,gate)
 const [gx,gz]=cityAt(axis,gateZ)
 gate.position.set(gx,0,gz);root.position.copy(gate.position)
 gate.scale.setScalar(cityUnit);root.scale.copy(gate.scale)
 const draw=raid(root,precinct(gate,0,0,true))
 if(root.getObjectByName('赤松御役所・御門'))throw Error('duplicate gate')
 const loc=p=>root.localToWorld(new T.Vector3(...p)).toArray()
 const local=name=>root.worldToLocal(get(name).getWorldPosition(new T.Vector3())).toArray()
 const get=name=>root.getObjectByName(name)
 const render=(t,preview)=>{
  draw(t,camera)
  const m=camera.userData
  scene.fog=new T.Fog(0xbcc5c8,m.fogNear,m.fogFar)
  if(preview)r.render(scene,camera)
  const overlay=document.querySelector('svg')
  overlay.innerHTML=incidentOverlay({incident:{time:streetAt+t}})
  const pos=name=>get(name).getWorldPosition(new T.Vector3()).toArray()
  const project=point=>{
   const p=new T.Vector3(...point).project(camera)
   return [Math.round(412*(1+p.x)),Math.round(732*(1-p.y))]
  }
  const bomb=get('尾车飞弹'),held=get('尾车待掷')
  const label=overlay.textContent,count=overlay.querySelectorAll('polygon').length/2
  const speakers=[],ids=[]
  root.traverse(o=>{
   if(o.userData.actorId)ids.push(o.userData.actorId)
   if(o.userData.speaking)speakers.push(o.userData.actorId)
  })
  return {speakers,ids,count,held:held.visible,flying:bomb.visible,attendant:get('elder').userData.actorId,
   aim:m.aim,fov:camera.fov,shot:m.shot,label,raidLength,hand:pos('尾车待掷'),bomb:pos('尾车飞弹'),
   wagon:local('尾车'),hero:local('hero'),clerk:local('elder'),door:gate.getObjectByName('引き戸').parent.position.x,
   points:[pos('尾车'),pos('尾车飞弹'),...impacts.map(i=>loc(i.point))].map(project)}
 }
 window.render=render
 window.checkPreviews=()=>{
  const frustum=new T.Frustum(),projection=new T.Matrix4()
  const visibleAt=(time,visit)=>{
   draw(time,camera)
   root.updateMatrixWorld(true)
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   root.traverseVisible(node=>{
    if(node.isMesh&&(!node.frustumCulled||frustum.intersectsObject(node)))visit(node)
   })
  }
  const missing=[]
  for(const aspect of [9/16,390/740,320/568,412/900]){
   camera.aspect=aspect
   const prepared=new Set()
   for(const t of streetPreviews)visibleAt(t,node=>prepared.add(node))
   for(const t of [0,1.4,1.99,2.03,2.05,2.06,2.17,2.4,2.98,3.12]){
    visibleAt(t,node=>{
     if(!prepared.has(node)&&missing.length<8)missing.push([aspect,t,node.name,node.parent?.name])
    })
   }
  }
  camera.aspect=9/16
  return missing
 }
`
const test=await build({stdin:{contents:body,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.mp3':'empty'}})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:432,height:768}})
 p.setDefaultTimeout(120000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent('<body style="margin:0"><svg viewBox="0 0 824 1464" style="position:absolute;inset:0;width:100%;height:100%"></svg></body>')
 await p.addScriptTag({content:test.outputFiles[0].text})
 const capture=process.argv.includes('--capture')
 if(capture)mkdirSync('.local/ui-review',{recursive:true})
 const frame=async(t,show=false)=>{
  const m=await p.evaluate(([t,render])=>window.render(t,render),[t,show])
  if(show){
   console.log(t,m.shot,m.label,JSON.stringify(m.points))
   if(capture)await p.screenshot({path:'.local/ui-review/raid-'+t+'.png'})
  }
  return m
 }
 assert.deepEqual(await p.evaluate(()=>window.checkPreviews()),[],'first rider cut should not upload new meshes')
 const bang=await frame(-1.16)
 assert.equal(bang.count,0,'no comic starburst polygons')
 const start=await frame(0,true)
 assert.equal(start.raidLength,15)
 assert.equal(start.fov,37.84922)
 const [gx,gz]=cityAt(axis,gateZ)
 assert.ok(Math.abs(start.aim[0]-gx)<cityUnit&&Math.abs(start.aim[2]-gz)<3*cityUnit)
 assert.ok(Math.abs(start.door)>2.6)
 assert.ok(start.hero[1]>1&&start.hero[2]>0)
 assert.equal(start.attendant,'130')
 assert.ok(!start.ids.includes('147')&&!start.ids.includes('163'))
 assert.equal(new Set(start.ids).size,start.ids.length,'no duplicate actors in market')
 const script=JSON.parse(readFileSync('voice/recording/script.json','utf8'))
 const spoken=script.filter(r=>r.id.startsWith('street_'))
 assert.equal(spoken.length,streetLines.length)
 const speaker={spokesman:'130',lord:'141',gang:'cart-leader'}
 for(const [i,l] of streetLines.entries()){
  assert.equal(l.text,spoken[i].zh)
  assert.equal(l.speaker,spoken[i].speaker)
  assert.deepEqual((await frame(l.at+.08)).speakers,[speaker[spoken[i].speaker]],l.id)
 }
 for(const t of [1.98,4.35,9.33,11.51,15.23])assert.deepEqual((await frame(t)).speakers,[])
 await frame(1.43,true)
 await frame(2.39,true)
 const wide=await frame(3.3,true)
 assert.ok(Math.abs(wide.aim[0]-gx)<cityUnit&&wide.aim[2]>gz+10*cityUnit)
 assert.ok(Math.abs(wide.door)<1.1&&wide.hero[2]>5)
 assert.ok((await frame(7.74)).wagon[1]>1,'wagon follows bridge arch')
 await frame(4.75,true)
 const taunt=await frame(6.21,true)
 assert.match(taunt.label,/见面礼/)
 const before=await frame(7.64,true)
 assert.equal(before.held,true)
 assert.equal(before.flying,false)
 const release=await frame(7+2/3)
 assert.equal(release.held,false)
 assert.equal(release.flying,true)
 assert.ok(Math.hypot(...release.hand.map((x,i)=>x-release.bomb[i]))<1e-5,'release at the hand')
 for(let i=230;i<264;i++){
  const f=await frame(i/30),[x,y]=f.points[1]
  assert.equal(f.flying,true,'flight at frame '+i)
  assert.ok(x>0&&x<824&&y>0&&y<1464,'bomb must stay in view at frame '+i)
  if(i===230)assert.ok(f.points[0][1]<1464,'last vehicle visible at release')
 }
 const thrown=await frame(7.98,true)
 assert.match(thrown.label,/趴下/)
 assert.equal(thrown.count,0,'unified subtitle bar without comic starburst')
 await frame(8.42,true)
 const last=await frame(8.799)
 assert.equal(last.flying,true)
 const [x,y,z]=impacts.at(-1).point
 assert.ok(Math.hypot(last.bomb[0]-gx-x*cityUnit,last.bomb[1]-y*cityUnit,last.bomb[2]-gz-z*cityUnit)<.02)
 assert.equal((await frame(8.8)).flying,false)
 const burst=await frame(8.91,true)
 assert.equal(burst.flying,false)
 assert.equal(burst.count,0)
 const end=await frame(12.54,true)
 assert.ok(end.aim[2]<wide.aim[2]&&end.aim[2]>gz)
 const back=await frame(15)
 assert.ok(Math.abs(back.door)>2.6&&back.hero[2]<0&&back.clerk[2]<0,'return through open gate')
 assert.match(end.label,/杂货铺着火/)
 assert.deepEqual((await frame(7.98)).bomb,thrown.bomb,'independent of playback speed')
 assert.deepEqual(errors,[])
 console.log('raid OK')
}finally{await browser.close()}
