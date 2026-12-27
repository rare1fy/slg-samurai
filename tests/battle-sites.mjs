import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {points,zones} from '../src/campaign.ts'
import {pathToFileURL} from 'node:url'

const dir=process.env.BATTLE_SITE_OUT||'art/edo-ui/experience/edo-regions'
mkdirSync(dir,{recursive:true})
mkdirSync('.local/qa-21',{recursive:true})
const doc='docs/战场实景对照.html'
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
import {Field} from './src/battle/field'
import {battleSite} from './src/battle/sites'
import {Skirmish,createRoster,auto,ironPass,ironSlots} from './src/battle/combat'
import {rescueTarget} from './src/battle/sake-yard'
import {wolfRoad} from './src/battle/wolf-relief'
import {prepareRoad} from './src/battle/road'
import {opponents} from './src/engine/districts'
import {points} from './src/campaign'
import * as T from 'three'
window.capture=(stage,index,drill)=>{
 const p=points[index],o={stage,checkpoint:p,opponent:p&&opponents[p.label],drill,force:11000,boss:stage===3||p?.kind==='boss',title:'',guided:!drill&&stage<17,road:!!p&&index<=14}
 const s=battleSite(o),iron=ironPass(o),rescue=rescueTarget(o),r=createRoster()
 const checks=p&&p.area<=2&&[1,2,3].includes(s.ordinal)?[4,5,8,9,10].map(j=>battleSite({...o,stage:j}).label):[]
 if(iron)r.slots=ironSlots(true)
 else if(o.road)prepareRoad(r,stage,true)
 else auto(r,stage)
 const sim=new Skirmish(o,r)
 const c=document.createElement('canvas')
 c.style.cssText='width:360px;height:640px';document.body.append(c)
 const f=new Field(c,o.boss,iron,rescue,wolfRoad(o),!!o.road,s)
 try{
  f.reset()
  f.setFormation(true,r.slots,-1,sim.units.filter(u=>!u.ally))
  const shot=()=>c.toDataURL('image/jpeg',.91).split(',')[1]
  const clipped=[]
  function check(view){
   const ray=new T.Raycaster(),target=new T.Vector3()
   const scenery=f.yard.getObjectByName(s.label)
   if(!scenery)return
   if(view==='deploy')for(const [i,pad] of f.allyPads.entries()){
    const eye=f.camera.position
    for(const x of [-.997,0,.997])for(const z of [-.997,0,.997]){
     const p=pad.root.position
     target.set(p.x+x,p.y,p.z+z)
     ray.far=target.distanceTo(eye)-.005;ray.set(eye,target.sub(eye).normalize())
     if(ray.intersectObject(scenery).length)clipped.push(['pad',i,x,z])
    }
   }
   for(const [n,rig] of [...f.rigs.values()].entries()){
    if(!rig.actor.root.visible)continue
    rig.actor.head.getWorldPosition(target)
    const eye=f.camera.position,dist=target.distanceTo(eye)
    ray.far=dist-.06;ray.set(eye,target.sub(eye).normalize())
    if(ray.intersectObject(scenery).length)clipped.push([view,n])
   }
  }
  f.draw(sim,0,0,true)
  const deploy=shot()
  check('deploy')
  // Fixed board with the end lens. This is a geometry check, not a timed playthrough.
  f.pads.visible=false
  f.draw(sim,0,0,false,0,1.5)
  const fight=shot()
  check('fight')
  return {deploy,fight,label:s.label,checks,clipped,draws:f.r.info.render.calls}
 }finally{f.destroy();c.remove()}
}`},write:false,bundle:true,loader:{'.png':'empty','.webp':'empty','.mp3':'empty','.ogg':'empty','.jpg':'empty','.wav':'empty','.woff2':'empty'},define:{'import.meta.env.DEV':'false','import.meta.url':'"https://localhost/"'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const scenes=[],seen=new Set(),failures=[]
try{
 const page=await browser.newPage({viewport:{width:360,height:640}})
 page.on('pageerror',e=>{console.error(e.message);failures.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,230))})
 await page.setContent('<body style="margin:0"></body>')
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const cases=[[1,-1,'shop','杂货铺失火'],[2,-1,'paddy','保卫稻田'],[3,-1,'iron','铁山'],[3,-1,'drill','演练场']]
 let stage=4
 for(const [index,p] of points.entries())if(p.kind!=='chest')cases.push([stage++,index,p.label,zones[p.area-1].name+' '+p.label])
 for(const [stage,index,id,title] of cases){
  if(process.argv.length>2&&!process.argv.includes(id))continue
  const {deploy,fight,label,checks,clipped,draws}=await page.evaluate(args=>window.capture(...args),[stage,index,id==='drill'])
  assert.equal(label,id);assert.ok(checks.every(k=>k===label))
  if(clipped.length)failures.push({id,clipped})
  for(const [kind,data] of Object.entries({deploy,fight})){
   assert.ok(data.length>8500);assert.ok(!seen.has(data),id+' repeated image');seen.add(data)
   writeFileSync(dir+'/'+id+'-'+kind+'.jpg',Buffer.from(data,'base64'))
  }
  scenes.push({id,title,draws})
  console.log(id,title,draws,clipped)
 }
 if(!process.argv[2]){
  assert.equal(scenes.length,48)
  const fig=({id,title})=>'<figure><figcaption>'+title+'</figcaption>'+['deploy','fight'].map(k=>{const path='../'+dir+'/'+id+'-'+k+'.jpg';return '<a href="'+path+'"><img src="'+path+'"></a>'}).join('')+'</figure>'
  writeFileSync(doc,'<!DOCTYPE html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>战场实景对照</title><style>body{margin:16px;color:#f3e6ce;background:#1d2023;font:16px system-ui}h1{font-size:23px}p{color:#d7c6b3}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:12px}figure{margin:0}figcaption{padding:6px 0}img{width:49.8%;vertical-align:top}a+a img{margin-left:.4%}</style><h1>武士 · 战场实景对照</h1><p>左图为布阵，右图为交锋镜头。使用游戏的三维渲染器和同一组静止站位，对照场景与视线。点图可查看原尺寸。此页不含界面和动作时序。</p><main>'+scenes.map(fig).join('')+'</main></html>')
  const sheet=await browser.newPage({viewport:{width:1320,height:1110}})
  await sheet.goto(pathToFileURL(doc).href)
  for(let n=0;n<4;n++){
   await sheet.evaluate(n=>document.querySelectorAll('figure').forEach((f,i)=>f.hidden=Math.floor(i/12)!==n),n)
   await sheet.screenshot({path:'.local/qa-21/atlas-'+n+'.jpg',quality:90})
  }
 }
 assert.deepEqual(failures,[])
 console.log('OK',scenes.length,'fields',seen.size,'views')
}finally{await browser.close()}
