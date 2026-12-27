// Rebuild clean, high-resolution stills from the project's own 3D stages.
import {build} from 'esbuild'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
const dir='art/ui-review/story-assets/'
const entry=`
import {openJoin} from './src/join-scene'
import {examine} from './src/inspection'
import {landStage} from './src/engine/land-stage'
import {Pursuit} from './src/pursuit'
import {mineChapter} from './src/case-mine'
import {ride} from './src/horse-fair'
import {Skirmish,createRoster} from './src/battle/combat'
import {prepareRoad} from './src/battle/road'
import {Field} from './src/battle/field'
const h=document.querySelector('main')
let frames=[],time=1
window.requestAnimationFrame=f=>frames.push(f)
window.next=(n=1,dt=65)=>{
 for(let i=0;i<n;i++){const q=frames;frames=[];time+=dt;window.drop=i<n-1;q.forEach(f=>f(time))}
}
window.run=(a,b,c,d)=>{
 if(a==='join'){openJoin(h,b,()=>{},()=>{});window.next(5,100);if(b==='post')h.querySelector('[data-case=reveal]').click();window.next(c,100)}else if(a==='inspect'){
   examine(h,b,()=>{})
   window.next(c||3)
   if(b==='wash'){window.sample.pointer('down',.55,.48);window.next(6);window.sample.pointer('move',.445,.42);window.next(4)}
 }else if(a==='mine'){
   window.start=b;mineChapter(h,{phase:'attack'},()=>{},()=>{},()=>{},m=>{window.hud=m})
   window.next(c||4)
 }else if(a==='race'||a==='buck'){
   ride(h,a==='race',()=>{})
   window.next(2)
   if(a==='buck')document.querySelector('[data-fair=reins]').click()
   window.next(7)
 }else{
   const field=document.createElement('canvas');h.append(field)
   if(a==='combat'){
    const s=createRoster();prepareRoad(s,13,true)
    s.road.aya=15;s.road.hunter=15;s.levels[3]=15;s.levels[4]=15
    const sim=new Skirmish({title:'',road:true,stage:13,guided:true,boss:false,force:304},s)
    const stage=new Field(field,false)
    stage.setFormation(!b,s.slots,0,sim.units.filter(u=>!u.ally))
    stage.draw(sim,0,0,!b)
    if(b)for(let i=0;i<b;i++){window.drop=i<b-1;sim.tick();stage.draw(sim,.025,sim.time,false)}
    window.hud=sim.units.map(u=>[u.name,Math.round(u.hp/u.max*100),stage.projectUnit(u,2.5)])
   }else{
    const r=new Pursuit(b==='cow')
    if(a==='ranch')r.step(c)
    const stage=landStage(field,a,r)
    stage.draw(a==='ranch'?'swing':b,c,d,0,'confess',.085,{hidden:true},d)
   }
 }
 const canvas=h.querySelector('canvas')
 window.result=canvas.toDataURL('image/jpeg',.967)
}
`
const plugin={name:'photo',setup(b){
 b.onLoad({filter:/audio-bank\.ts$/},()=>({loader:'ts',contents:'export const bank={}'}))
 b.onLoad({filter:/voice\.ts$/},()=>({loader:'ts',contents:'export const speak=()=>{},stopVoice=()=>{},prepareVoice=()=>{},voicePending=()=>false'}))
 b.onLoad({filter:/foley\.ts$/},()=>({loader:'ts',contents:'export const fx=()=>{}'}))
 b.onLoad({filter:/cast-art\.ts$/},()=>({loader:'ts',contents:'export const busts='+JSON.stringify(Object.fromEntries([166,171].map(n=>[n,'data:image/webp;base64,'+fs.readFileSync('art/edo-cast/busts/'+n+'.webp').toString('base64')])))+',fulls={},avatars=new Proxy({},{get:()=>String(0)})'}))
 b.onLoad({filter:/(join-scene|land-stage|case-mine|host|field|horse-fair)\.ts$/},({path})=>{
 let s=fs.readFileSync(path,'utf8')
 if(path.endsWith('horse-fair.ts'))s=s.replace('function ride(layer','export function ride(layer').replace('Math.min(824,','Math.min(1236,')
 if(path.endsWith('field.ts'))s=s.replace('Math.min(840,','Math.min(1236,')
 if(path.endsWith('case-mine.ts'))s=s.replace('const start=resume(t)','const start=window.start')
 if(path.endsWith('host.ts'))s=s.replace(' const game=exercise.create',' const game=window.sample=exercise.create')
 return {loader:'ts',contents:s.replace(/renderer.setPixelRatio\(.*/g,m=>'renderer.setPixelRatio(3)'+(m.includes(';')?m.slice(m.indexOf(';')):'')).replaceAll('canvas,antialias:true','canvas,preserveDrawingBuffer:true,antialias:true').replaceAll('canvas,alpha:true','canvas,preserveDrawingBuffer:true,alpha:true').replaceAll('renderer.render(scene,','if(!window.drop)renderer.render(scene,').replaceAll('this.r.render(this.scene,','if(!window.drop)this.r.render(this.scene,')}
 })
}}
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,define:{'import.meta.url':JSON.stringify('file:///E:/GameProtos/slg-samurai/src/case-mine.ts')},minify:true,write:false,plugins:[plugin],loader:{'.css':'empty','.png':'dataurl','.webp':'dataurl'},logLevel:'error'})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']})
let shots={arrival:['join','entry',96],notice:['join','post',42],joined:['join','join',30],recruit:['join','join',63],formation:['combat',0],battle:['combat',56],...Object.fromEntries(['wash','writ','report','aya','cuffs','range','marks','scroll','dust','prints','wolf'].map(i=>[i,['inspect',i,i==='range'?36:i==='aya'?16:8]])),...Object.fromEntries(['town','tasks','battle','desk','jail','chapter','build','loot','cart','wreck'].map(i=>['mine'+i,['mine',i,i==='build'?39:11]])),buck:['buck'],race:['race'],cow:['ranch','cow',1.51,1.51],chase:['ranch','chase',2.03,2.03],escort:['escort','inbound',.25,12.5],board:['escort','board',.61,1.48],fire:['rescue','beam',0,3],court:['wolf','hearing',.65,3.02],defense:['heir','breach',.45,32],counter:['heir','counter',.29,29],join:['heir','arrest',.37,22]}
for(const [name,args] of Object.entries(shots)){
 if(process.argv.length>2&&!process.argv.includes(name))continue
 if(process.argv.length===2&&fs.existsSync(dir+name+'.jpg'))continue
 const p=await browser.newPage({viewport:{width:412,height:732},deviceScaleFactor:3})
 try{
  p.on('pageerror',e=>console.log('ERR',e.message.slice(0,170)))
  await p.setContent('<!doctype html><meta charset="utf-8"><style>*{padding:0;margin:0}main,#inspection,#mine-chapter,#land-scene,canvas{width:412px;height:732px;position:relative;overflow:hidden}</style><main></main>')
  await p.addScriptTag({content:js})
  const r=await p.evaluate(async a=>{window.run(...a);await new Promise(r=>setTimeout(r,160));if(a[0]==='inspect'){window.next(1);window.result=document.querySelector('canvas').toDataURL('image/jpeg',.97)}return {src:window.result,hud:window.hud}},args)
  const data=Buffer.from(r.src.split(',')[1],'base64')
  console.log(name,data.length,r.hud&&JSON.stringify(r.hud))
  if(data.length>22000)fs.writeFileSync(dir+name+'.jpg',data)
 }catch(e){console.log('failed',name,e.message.slice(0,340))}finally{await p.close()}
}
await browser.close()





