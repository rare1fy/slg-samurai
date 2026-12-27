// Untouched autosaves from the normal opening. No input or clock changes:
// wait for each voice and let the game move to the next speaker itself.
import {journey} from './journey.mjs'
import assert from 'node:assert/strict'
const folder=process.env.MILL_REVIEW||'.local/qa-16/mill-check'
for(const [n,speakers] of [[17,['lord','elder','lord']],[19,['carpenter','gang']]]){
 const {open,browser,page,errors,log,wait,shot}=await journey('tests/fixtures/edo-cast/'+n+'.json',folder+'/'+n)
 try{
  await page.setViewportSize(n===17?{width:390,height:844}:{width:320,height:568})
  await open()
  const shots=[]
  for(const [i,who] of speakers.entries()){
   await page.waitForSelector('#story[data-cue="'+n+'_'+i+'"]:not([hidden])')
   await wait(820)
   const q=await page.evaluate(()=>{
    const face=document.querySelector('#speech .story-card')
    const bubble=document.querySelector('.actor-talking:not([hidden])')
    const pos=bubble?.getBoundingClientRect()
    const rect=face.querySelector('img').getBoundingClientRect()
    return {speaker:face.dataset.speaker,body:bubble?.dataset.speaker,x:pos?.x,y:pos?.y,
     edge:pos?.bottom,right:pos?.right,left:rect.x,bust:rect.y,flipped:getComputedStyle(face).getPropertyValue('--facing').trim()}
   })
   log('dialogue',n,i,q)
   await shot(n+'-'+i)
   assert.equal(q.speaker,who)
   assert.equal(q.body,who)
   assert.ok(q.x>0&&q.y>0&&(q.edge<q.bust||q.right<q.left),'speaker marker should clear the portrait')
   if(n===19)assert.equal(q.flipped,'-1')
   if(i)assert.ok(Math.abs(q.x-shots.at(-1).x)>16)
   shots.push(q)
  }
  await page.waitForSelector('#story[data-cue="'+n+'_'+(speakers.length-1)+'"]:not([hidden])',{state:'hidden',timeout:30000})
  assert.deepEqual(errors,[])
  log('PASS',n)
 }finally{await browser.close()}
}