// Real touch input and wall-clock waits only. Each run imports the preceding game's untouched autosave once.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {recordHandoffs} from './readout.mjs'

export async function journey(source,folder){
const snapshot=JSON.parse(readFileSync(source,'utf8'))
const key='akamatsu-story-v2',keys=[key,'akamatsu-battle-story-v1']
const start=JSON.parse(snapshot[key])
mkdirSync(folder,{recursive:true})
writeFileSync(folder+'/events.log','Source '+source+'\n')
const log=(...args)=>{
 const line=[new Date().toISOString(),...args.map(x=>typeof x==='object'?JSON.stringify(x):x)].join(' ')
 console.log(line)
 appendFileSync(folder+'/events.log',line+'\n')
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
const cdp=await page.context().newCDPSession(page)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);log('error',e.stack)})
await recordHandoffs(page,log)
page.setDefaultTimeout(18000)
const wait=ms=>page.waitForTimeout(ms)
const view=()=>page.evaluate(()=>{
 const state=document.querySelector('main').dataset,film=document.querySelector('#land-scene')
 return {...state,page:window.samuraiInspect?.page,panels:window.samuraiInspect?.screens,
  marks:[...document.querySelectorAll('#markers [data-act]')].map(e=>e.dataset.act),
  frame:film?film.dataset.scene+'-'+film.dataset.step:'',
  cue:document.querySelector('#story:not([hidden])')?.dataset.cue||''}
})
const data=()=>page.evaluate(ks=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v)),keys)
async function save(name){
 const raw=await data()
 writeFileSync(folder+'/'+name+'.json',JSON.stringify(raw))
 const s=JSON.parse(raw[key])
 log('save',name,s.step,s.scene,s.dialogue,s.stock,'gate',s.campaign.levels[6],'castle',s.levels.castle,s.order||'-',s.campaign.ready)
 return s
}
const shot=async name=>{
 const v=await view()
 log('capture',name,v.quest,v.cursor,v.scene,v.position,v.cue,v.frame,v.page,v.marks)
 await page.screenshot({path:folder+'/'+name+'.jpg',quality:92})
}
async function waitFor(check,timeout=22000){
 const limit=Date.now()+timeout,seen=new Set()
 while(Date.now()<limit){
  const v=await view()
  if(check(v))return v
  if(v.cue&&!seen.has(v.cue)){
   seen.add(v.cue)
   await wait(1100)
   if((await view()).cue===v.cue)await shot(v.cue)
  }
  await wait(120)
 }
 throw Error('Awaiting '+check.toString()+' got '+JSON.stringify(await view()))
}
const ready=(q,scene)=>waitFor(v=>+v.quest===q&&(!scene||scene===v.scene)&&v.phase==='play'&&!v.talk&&!v.page,65000)
const mark=async act=>{
 const loc=page.locator('#markers [data-act="'+act+'"]').first()
 await loc.waitFor()
 log('tap',act)
 await loc.tap()
}
async function drag(axis,goal,origin,slant=0){
 const v=await view()
 const delta=goal-Number(v.position.split(',')[axis])
 if(Math.abs(delta)<.27)return
 const sign=Math.sign(delta),from=origin||{x:140,y:535},to={x:from.x+(axis?0:sign*85),y:from.y+(axis?sign*85:slant)}
 const touch=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
 log('drag',from,to,'from',v.position,'towards',axis,goal)
 await touch('touchStart',from)
 try{
  await touch('touchMove',to)
  await page.waitForFunction(([axis,goal,sign,q])=>{
   const v=document.querySelector('main').dataset
   return v.quest!==q||v.talk||sign*(goal-Number(v.position.split(',')[axis]))<.25
  },[axis,goal,sign,v.quest],{timeout:Math.ceil(3200+Math.abs(delta)*415)})
 }finally{await touch('touchEnd')}
 log('released',(await view()).position)
}
async function open(){
 await page.addInitScript(s=>{
  if(!sessionStorage.getItem('restored')){
   sessionStorage.setItem('restored','1')
   for(const [k,v] of Object.entries(s))localStorage.setItem(k,v)
  }
 },snapshot)
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1',{timeout:120000})
 await page.waitForSelector('main[data-step="'+start.step+'"]',{timeout:60000})
 await shot('start')
}
return {start,open,browser,page,cdp,errors,log,view,wait,shot,save,waitFor,ready,mark,drag,data}
}
