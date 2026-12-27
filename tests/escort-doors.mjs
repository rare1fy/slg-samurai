// node tests/escort-doors.mjs                 Check the six sliding leaves.
// node tests/escort-doors.mjs --baseline      Capture the prior build.
// node tests/escort-doors.mjs --final         Repeat on the shared final build.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Group} from 'three'
import {cells,posts} from '../src/design.ts'
import {start} from '../src/game.ts'

async function checkDoors(){
 const hooks=registerHooks({
  resolve(spec,context,next){
   if(spec.startsWith('.')&&existsSync(new URL(spec+'.ts',context.parentURL)))return next(spec+'.ts',context)
   return next(spec,context)
  },
  load(url,context,next){
   if(/\.(css|webp|png|mp3|ogg|wav)$/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
   if(!url.endsWith('.ts'))return next(url,context)
   return {source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'}),format:'module',shortCircuit:true}
  }
 })
 const canvas=new Proxy({},{get:()=>()=>canvas})
 globalThis.document={createElement:()=>({getContext:()=>canvas})}
 const {jailSet}=await import('../src/engine/jail.ts')
 hooks.deregister()
 const root=new Group(),update=jailSet(root)
 const leaves=cells.map(key=>root.getObjectByName(key))
 assert.ok(leaves.every(Boolean))
 const s=Object.assign(start(),{dialogue:'',cells:2,leg:1,escorting:true})
 function expect(step,z,opened,{auto,work=false,age=10}={}){
  s.step=step
  s.pos=[0,z]
  for(let f=0;f<48;f++)update(s,1/60,work,age+f/60,false,auto)
  for(const [j,door] of leaves.entries()){
   const slide=posts[cells[j]].at[1]-door.position.z
   assert.ok(Math.abs(slide-(opened.includes(j)?1.9:0))<.01,
    'step '+step+' at z='+z+', '+door.name+' slid '+slide.toFixed(3))
  }
 }
 for(const step of [10,13]){
  s.leg=0
  s.escorting=false
  expect(step,5.24,[step===10?0:1],{work:true})
  s.leg=1
  s.escorting=true
  expect(step,5.24,[step===10?0:1])
  expect(step,0,[])
  expect(step,-5.24,[])
 }
 s.escorting=false
 expect(13,5.24,[])
 s.leg=0
 expect(5,5.24,[0],{age:0})
 expect(9,5.24,[1],{age:0})
 s.cells=6
 expect(30,0,[4],{auto:new Set([4])})
 expect(30,0,[])
 console.log('Six doors checked for admissions, pickups, escorts, detached escort and guard access.')
}

async function capture(build){
 const {chromium}=await import('playwright-core')
 const base='.local/qa-25',output=join(base,'doors',build)
 const file=join(base,build,'index.html')
 const source='.local/qa-18/fresh/2026-12-27T12-36-20-110Z/saves/step-13-talk-prison-0-1.json'
 const data=JSON.parse(readFileSync(source,'utf8')),slot='akamatsu-story-v2'
 const seed=JSON.parse(data[slot])
 assert.ok(seed.step===13&&seed.leg===1&&seed.escorting&&seed.cells===2)
 assert.ok(existsSync(file),'Missing '+file)
 mkdirSync(output,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
 const page=await browser.newPage({viewport:{width:390,height:740},deviceScaleFactor:2,hasTouch:true})
 const errors=[],shots=[]
 page.on('pageerror',error=>errors.push(error.message))
 async function shot(name,z){
  await page.waitForTimeout(700)
  const d=await page.evaluate(()=>({...document.querySelector('main').dataset}))
  const [x,y]=d.position.split(',').map(Number)
  console.log(name,d.scene,d.step,d.leg,d.position)
  await page.screenshot({path:join(output,name+'.png')})
  shots.push({name,time:new Date().toISOString(),scene:d.scene,step:d.step,leg:d.leg,post:d.post,x,z:y})
  assert.ok(d.scene==='prison'&&d.step==='13'&&d.leg==='1'&&d.phase==='play')
  assert.ok(Math.abs(y-z)<.55,'missed door at z='+z)
  assert.deepEqual(errors,[])
 }
 async function walk(key,axis,limit){
  await page.keyboard.down(key)
  try{
   await page.waitForFunction(([axis,limit])=>Number(document.querySelector('main').dataset.position.split(',')[axis])<=limit,[axis,limit],{timeout:11000})
  }finally{await page.keyboard.up(key)}
 }
 try{
  await page.addInitScript(({data,slot})=>{
   if(location.protocol==='file:'&&!localStorage.getItem(slot)){
    for(const [key,value] of Object.entries(data))localStorage.setItem(key,value)
   }
  },{data,slot})
  await page.goto(pathToFileURL(file).href+'?pxinspect=1',{timeout:120000})
  await page.waitForFunction(()=>document.querySelector('main[data-step="13"][data-phase="play"]')&&
   !document.querySelector('#wipe:not([hidden]),#loading:not([hidden])'),null,{timeout:45000})
  await page.waitForTimeout(900)
  await walk('a',0,.11)
  await shot('01-source',5.24)
  await walk('w',1,.12)
  await shot('02-middle',0)
  await walk('w',1,-5.12)
  await shot('03-north',-5.24)
  await walk('w',1,-8.1)
  await shot('04-clear',-8.22)
 }catch(e){
  await page.screenshot({path:join(output,'failure.png')}).catch(()=>{})
  throw e
 }finally{
  writeFileSync(join(output,'shots.json'),JSON.stringify({file,source,shots,errors},null,2))
  await browser.close()
 }
}
const mode=process.argv[2]
if(mode==='--baseline'||mode==='--final')await capture(mode.slice(2))
else await checkDoors()
