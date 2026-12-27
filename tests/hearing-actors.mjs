// Observe the finished scene's actual WebGL uploads and sound playback.
import assert from 'node:assert/strict'
import {journey} from './journey.mjs'
import {aperture} from '../src/articulation.ts'
import {writeFileSync} from 'node:fs'
const dir=process.env.QA_HEARING||'.local/hearing'
for(const trial of [11,14]){
 const folder=dir+'/'+trial
 const {page,open,view,browser,shot,log,errors,wait}=await journey('tests/fixtures/edo-cast/hearing-'+trial+'.json',folder)
 try{
  await page.setViewportSize({width:360,height:740})
  // Observe only. Neither the renderer nor the playback clock is stepped.
  await page.addInitScript(()=>{
   const record=window.samples=[],gl=WebGL2RenderingContext.prototype
   const locate=gl.getUniformLocation,send=gl.uniform1fv,play=HTMLMediaElement.prototype.play
   const mouths=new WeakSet()
   let take
   HTMLMediaElement.prototype.play=function(...args){
    if(this.dataset.voice)take=this
    return play.apply(this,args)
   }
   gl.getUniformLocation=function(program,name){
    const loc=locate.call(this,program,name)
    if(loc&&name.startsWith('morphTargetInfluences'))mouths.add(loc)
    return loc
   }
   gl.uniform1fv=function(loc,values,...rest){
    if(mouths.has(loc)&&values[2]>0&&take&&!take.paused){
     record.push([take.dataset.voice,take.currentTime,...values])
    }
    return send.call(this,loc,values,...rest)
   }
  })
  await open()
  const counts=[]
  for(const [n,who] of ['lord',trial===11?'carpenter':'gang','lord',trial===11?'elder':'gang'].entries()){
   const cue=trial+'_'+n
   await page.waitForFunction(cue=>document.querySelector('#story')?.dataset.cue===cue,cue,{timeout:20000})
   await wait(1140)
   assert.equal((await view()).cue,cue)
   await shot(cue)
   const dots=await page.evaluate(()=>Array.from(document.querySelectorAll('.actor-talking:not([hidden])')).map(el=>[el.dataset.speaker,el.getBoundingClientRect().y]))
   log('dots',cue,dots)
   if(who==='elder')assert.deepEqual(dots,[],'cutaway must not leave a bubble over the prisoner')
   else{
    assert.deepEqual(dots.map(([speaker])=>speaker),[who])
    assert.ok(dots[0][1]>25&&dots[0][1]<320)
    const samples=await page.evaluate(cue=>window.samples.filter(v=>v[0]===cue),cue)
    const matches=samples.filter(([,time,,,value])=>Math.abs(aperture(cue,{time,playing:true})-value)<.08)
    log('mouth',cue,matches.length,'of',samples.length)
    counts.push([cue,matches.length])
   }
  }
  await page.waitForFunction(()=>!document.getElementById('story').dataset.cue)
  writeFileSync(folder+'/motion.json',JSON.stringify(await page.evaluate(()=>window.samples)))
  assert.deepEqual(errors,[])
  for(const [cue,n] of counts)assert.ok(n>=3,'voice movement '+cue+' '+n)
 }finally{await browser.close()}
}
