// Touch-only replays from local saves preserved by second-row, clinic and hunter runs.
import {journey} from './journey.mjs'
import {tapPx} from './touch-px.mjs'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
const html=process.env.SAMURAI_HTML||'dist/index.html'
process.env.SAMURAI_HTML=html
const cases={
 clinic:['clinic-flow/final/2-carrying',65],hunter:['hunter-flow/aid/carrying',356],doors:['qa-row/after/built-1',95]
}
const runs=process.argv.length>2?process.argv.slice(2):Object.keys(cases)
for(const name of runs){
 assert.ok(Object.hasOwn(cases,name),'Choose doors, hunter or clinic')
 const [file,q]=cases[name]
 const folder=(process.env.HALL_CAPTURE||'.local/qa-hall')+'/'+name
 const {open,start,browser,log,view,page,shot,wait,waitFor,ready,drag,errors,save}=await journey('.local/'+file+'.json',folder)
 async function timed(prefix,times,base=Date.now()){
  for(const t of times){
   if(base+t>Date.now())await wait(Math.max(1,base+t-Date.now()))
   await shot(prefix+'-'+String(Date.now()-base).padStart(5,'0'))
  }
 }
 try{
  log('package',html,statSync(html).size,'checkpoint',start.clock,start.land.cursor,start.wingPos)
  await open()
  await ready(q,'room')
  log('ready',await view())
  if(name==='doors'){
   await timed('before',Array.from({length:7},(_,i)=>i*570))
   await drag(1,-26.11)
   await ready(96,'room')
   await wait(1620)
   await shot('desk-open')
   await drag(0,17.72)
   await drag(1,-12.74)
   await ready(97,'room')
   await wait(970)
   await shot('new-guard')
   await drag(0,18.24)
   await drag(1,-18.45)
   await timed('mid',Array.from({length:19},(_,i)=>i*520))
   await drag(1,-26.14)
   await ready(98,'room')
   const stamp=Date.now()
   const before=await save('desk-arrival')
   await timed('desk',Array.from({length:79},(_,i)=>i*560))
   let end=await save('end')
   while((await view()).quest==='98'&&Date.now()-stamp<53000&&end.clock-before.clock<42){
    await wait(550);end=await save('end')
   }
   assert.ok(end.clock-before.clock>=42)
   log('elapsed',end.clock-before.clock,(Date.now()-stamp)/1000)
   assert.equal((await view()).quest,'98')
   await tapPx(page,'city')
   await ready(98,'city')
   await wait(1750)
   await shot('home')
   await save('home')
  }else{
   await wait(1650)
   await shot('held')
   const held=await save('held')
   assert.equal(held.land.bandage,true)
   await drag(1,2.42)
   await timed('wrap',[120,540,980,1400])
   if(name==='clinic'){
    await waitFor(v=>v.quest==='66')
    const base=Date.now()
    log('after wrap',await view())
    await timed('door',[0,400,780,1100,1450,1900,2150,2310,2510,2690,2940,3240,3670,4320,5140,6150],base)
    await ready(66,'room')
    const post=await save('hire')
    assert.equal(post.land.wounded,2)
    assert.equal(post.land.counts[65],2)
    await shot('hire')
   }else{
    await waitFor(v=>v.panels?.includes('inn_hunter'),62000)
    await wait(870)
    await shot('invite')
    const before=await save('invite')
    assert(before.land.done.includes(356))
    assert.ok(!held.land.members.includes(153)&&!before.land.members.includes(153))
    await tapPx(page,'inn-recruit')
    await wait(1230)
    await shot('recruited')
    const after=await save('recruited')
    assert.equal(after.land.members.filter(id=>id===153).length,1)
    log('after recruit',await view())
    assert.equal((await view()).quest,'106')
   }
  }
  assert.deepEqual(errors,[])
  log('PASS',name)
 }catch(e){
  log('FAIL',String(e),await view())
  await shot('error')
  process.exitCode=1
 }finally{await browser.close()}
}
