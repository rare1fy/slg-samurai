// SAMURAI_HTML=dist/index.html node tests/scene-audio-browser.mjs [town|win|loss|reward]
// Actual game input plus a read-only media probe. Chrome mutes the output device,
// not the players. No fake audio, timers, or game controller calls.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {demonstration} from '../src/game.ts'
import {beats,mainQuestCount,openStory} from '../src/land.ts'
import {auto,createRoster} from '../src/battle/combat.ts'
import {moveParty,points} from '../src/campaign.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {pxScreen,tapPx} from './touch-px.mjs'

const out=process.env.AUDIO_CAPTURE||'.local/scene-audio-qa'
const url=(process.env.QA_URL||pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href)+'?intro=off&pxinspect=1'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--mute-audio']})
const findings=[]
async function run(name){
 const game=demonstration(),roster=createRoster()
 game.step=mainQuestCount
 if(name==='town'){game.campaign.cleared=10;game.guards=0}
 else if(name==='reward'){
  game.step=38;openStory(game)
  game.land.cursor=beats.findIndex(b=>b.id===102)
  game.land.done=beats.slice(0,game.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
  game.step=38+game.land.done.length
  game.land.prisoners=[133]
  game.land.commendationUse='heir'
  game.scene='room';game.land.hall='blackwall';game.artisans=3
 }else{
  const won=name==='win',stage=won?4:13,level=won?10:12
  const dst=points.filter(p=>p.kind!=='chest')[stage-4],index=points.indexOf(dst)
  Object.assign(game.campaign,{opened:dst.area,cleared:dst.area-1,won:points.slice(0,index).map((_,i)=>i),party:points[Math.max(index-1,0)].at.slice()})
  assert(moveParty(game,index))
  roster.levels.fill(level);auto(roster,stage)
  roster.road={slots:stage>=12?[3,4,-1,170,153]:[3,-1,-1,170,-1],aya:level,hunter:level}
 }
 const page=await browser.newPage({viewport:{width:405,height:720},hasTouch:true})
 page.setDefaultTimeout(30000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(({game,roster,sid,bid})=>{
  localStorage.setItem(sid,JSON.stringify({...game,saved:Date.now()}))
  localStorage.setItem(bid,JSON.stringify(roster))
  const tracks=new Set(),log=[],gains=new WeakMap(),trims=new WeakMap(),ramps=new WeakMap()
  // Observe actual Web Audio gain as well as volume on the media element.
  const connect=AudioNode.prototype.connect,ramp=AudioParam.prototype.linearRampToValueAtTime
  AudioNode.prototype.connect=function(target,...args){
   if(this.mediaElement)gains.set(this.mediaElement,target)
   if(this instanceof GainNode&&target instanceof GainNode)trims.set(this,target)
   return connect.call(this,target,...args)
  }
  const cancel=AudioParam.prototype.cancelScheduledValues
  AudioParam.prototype.cancelScheduledValues=function(at){
   ramps.set(this,(ramps.get(this)??[]).filter(t=>t<at))
   return cancel.call(this,at)
  }
  AudioParam.prototype.linearRampToValueAtTime=function(value,at){
   if(value===0||value===1)ramps.set(this,[...(ramps.get(this)??[]),at])
   return ramp.call(this,value,at)
  }
  const level=a=>{
   const fade=gains.get(a)
   return a.volume*(fade?.gain.value??1)*(trims.get(fade)?.gain.value??1)
  }
  const expires=a=>{
   const node=gains.get(a)
   if(!node)return null
   const now=node.context.currentTime
   return Math.round(1000*((ramps.get(node.gain)?.find(t=>t>=now)??0)-now))
  }
  let key=''
  const tag=a=>a.dataset.track||a.dataset.effect||a.dataset.voice||'?'
  const sample=(event='')=>{
   const active=[...tracks].filter(a=>!a.ended&&!a.paused&&!a.muted&&level(a)>.001&&a.readyState>=2)
   const scene=document.querySelector('#battle')?.dataset.phase||document.querySelector('#land-scene')?.dataset.scene||document.querySelector('#play')?.dataset.scene
   const list=active.map(tag),state=scene+' '+list.join(',')
   if(key!==state||event){
    key=state
    log.push({t:Math.round(performance.now()),scene,event,list,levels:active.map(a=>+level(a).toFixed(4)),remaining:active.map(expires),length:active.map(a=>+a.duration.toFixed(2))})
   }
   return {scene,list,levels:active.map(level)}
  }
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
   if(!tracks.has(this)){
    tracks.add(this)
    for(const ev of ['playing','pause','ended','error'])this.addEventListener(ev,()=>sample(ev+' '+tag(this)))
   }
   return play.apply(this,args)
  }
  window.audioQA={log,sample}
  function tick(){sample();requestAnimationFrame(tick)}
  requestAnimationFrame(tick)
 },{game,roster,sid:autoSlot(),bid:battleSlot()})
 const check=async (step,id)=>{
  // A cold stream may still have the outgoing music under it. Require
  // the intended loop to settle alone within a bounded time.
  await page.waitForFunction(id=>{
   const {list,levels}=window.audioQA.sample()
   const music=list.filter(k=>/^(?:S0[123]|0[1-9])$/.test(k))
   const expected={'01':.085,'04':.068,'05':.079,'06':.082,'07':.079,S01:.092,S02:.084,S03:.082}
   const level=levels[list.indexOf(id)]
   return music.length===1&&music[0]===id&&level>expected[id]*.95&&level<expected[id]*1.01
  },id,{timeout:8000})
  const {scene,list}=await page.evaluate(step=>window.audioQA.sample('@'+step),step)
  const music=list.filter(k=>/^(?:S0[123]|0[1-9])$/.test(k))
  console.log(name,step,scene,music)
  if(music.length!==1||music[0]!==id)findings.push([name,step,id,music])
 }
 try{
  await page.goto(url,{timeout:120000})
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:70000})
  if(name==='town'){
   await pxScreen(page,'home_city')
   await check('town','04')
   for(const place of ['world','city','world','city']){
    await tapPx(page,'home_to_'+place)
    await pxScreen(page,'home_'+place)
    await page.waitForFunction(()=>document.querySelector('#wipe')?.hidden)
    await page.waitForTimeout(230)
    await check('to_'+place,place==='city'?'04':'05')
   }
   const castle=page.locator('#markers [data-act=l-castle]').first()
   const box=await castle.boundingBox()
   assert.ok(box,'Castle building must be visible')
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height*.78)
   await pxScreen(page,'building_wheel')
   await page.waitForTimeout(850)
   await tapPx(page,'prison')
   await pxScreen(page,'home_prison')
   await page.waitForFunction(()=>document.querySelector('#wipe')?.hidden)
   await page.waitForTimeout(240);await check('enter_prison','01')
   await tapPx(page,'home_to_city')
   await pxScreen(page,'home_city')
   await page.waitForFunction(()=>document.querySelector('#wipe')?.hidden)
   await page.waitForTimeout(240);await check('leave_prison','04')
  }else if(name==='reward'){
   await pxScreen(page,'quest_merit')
   await page.waitForTimeout(750);await check('before_claim','01')
   await tapPx(page,'奉书-用')
   await page.waitForSelector('main[data-quest="102"][data-scene=room]')
   await page.waitForTimeout(430);await check('claim','S02')
   await page.waitForFunction(()=>window.audioQA.log.some(e=>e.event==='ended S02'),null,{timeout:15000})
   await check('after_claim','01')
  }else{
   await pxScreen(page,'road_deploy')
   await page.waitForTimeout(480);await check('formation','06')
   await tapPx(page,'start')
   await pxScreen(page,'road_action')
   await page.waitForTimeout(480);await check('fight','07')
   await page.waitForFunction(name=>PXUI.isShown('ceremony_'+name),name,{timeout:130000})
   await page.waitForTimeout(410);await check('report',name==='win'?'S01':'S03')
   if(name==='win'){
    await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
    await page.touchscreen.tap(18,69)
   }else{
    await tapPx(page,'ceremony_loss_retry')
    await pxScreen(page,'road_deploy')
    await page.waitForTimeout(480);await check('retry','06')
    await tapPx(page,'exit')
   }
   await page.locator('#battle').waitFor({state:'detached'})
   await page.waitForTimeout(510)
   await check('after_report','04')
  }
  assert.deepEqual(errors,[])
 }catch(e){
  console.log(await page.evaluate(()=>[document.querySelector('#play')?.dataset,document.querySelector('#battle')?.dataset.phase,window.samuraiInspect?.screens]))
  await page.screenshot({path:out+'/'+name+'.png'})
  throw e
 }finally{
  const log=await page.evaluate(()=>window.audioQA.log)
  writeFileSync(out+'/'+name+'.json',JSON.stringify(log,null,2))
  const transitions=[]
  let since,deadline
  for(const row of log){
   const music=row.list.flatMap((id,i)=>/^(?:S0[123]|0[1-9])$/.test(id)?[row.levels[i]]:[])
   if(music.length>2||music.reduce((n,g)=>n+g,0)>.1002)findings.push([name,'unbounded mix',row])
   if(music.length===2){
    since??=row.t
    const remaining=row.list.flatMap((id,i)=>/^(?:S0[123]|0[1-9])$/.test(id)?[row.remaining[i]]:[])
    if(remaining.every(n=>n!==null)){
     assert.ok(remaining.every(n=>n>=-50&&n<=1255),'audio ramp overshot its window')
     deadline=row.t+Math.max(...remaining)
    }
   }
   else if(since!==undefined){
    // A scene load can block paint after the audio thread finishes.
    transitions.push(Math.min(row.t,deadline??Infinity)-since)
    since=deadline=undefined
   }
  }
  if(!transitions.length||transitions.some(x=>x>2200))findings.push([name,'missing or prolonged fades',transitions])
  if(name==='reward'){
   assert.equal(log.filter(e=>e.event==='playing 01').length,1,'Reward must retain the room loop')
   const report=log.find(e=>e.event==='@claim'),i=report?.list.indexOf('S02')
   assert.ok(i>=0&&report.remaining[i]>0,'Missing audio-clock return from reward')
  }
  console.log('Crossfade windows',name,transitions)
  await page.close()
 }
}
try{
 for(const name of ['town','win','loss','reward'])if(process.argv.length===2||process.argv.includes(name))await run(name)
 console.log('Audio checks:',JSON.stringify(findings))
 assert.equal(findings.length,0,'Unexpected music routing, level or fade duration')
}finally{await browser.close()}
