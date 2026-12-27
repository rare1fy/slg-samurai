import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {autoSlot} from '../src/saves.ts'
import {tapPx,pxScreen} from './touch-px.mjs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const out=process.env.PXUI_CAPTURE||'.local/clouds/reel'
mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true})
 const s=demonstration();s.step=mainQuestCount;s.campaign.cleared=10;s.guards=0
 await p.addInitScript(({key,s})=>localStorage.setItem(key,JSON.stringify({...s,saved:Date.now()})),{key:autoSlot(),s})
 p.on('pageerror',e=>console.log('browser error',e.message))
 await p.clock.install({time:new Date()})
 await p.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?pxinspect=1&intro=off',{timeout:125000})
 await pxScreen(p,'home_city')
 await p.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000})
 await p.waitForTimeout(600)
 const t=await p.evaluate(()=>Date.now())
 await p.clock.pauseAt(new Date(t+600))
 await p.evaluate(()=>{
  const node=document.getElementById('wipe')
  new MutationObserver(()=>{
   if(!node.hidden){
    window.startWipe=performance.now()
    node.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=0})
   }
  }).observe(node,{attributes:true,attributeFilter:['data-open']})
 })
 let k=0
 for(const scene of ['world','city']){
  let previous=0
  for(let i=-12;i<=53;i++){
   if(i===0)await tapPx(p,'home_to_'+scene)
   const delta=i>0?Math.round(1000*i/30)-previous:i===0?0:33
   if(i>0)previous+=delta
   if(delta)await p.clock.fastForward(delta)
   const frame=await p.evaluate(()=>{
    const n=document.getElementById('wipe')
    const elapsed=n.hidden?0:performance.now()-window.startWipe
    if(!n.hidden)n.getAnimations({subtree:true}).forEach(a=>a.currentTime=elapsed)
    return [elapsed,document.getElementById('play').dataset.scene,n.hidden,getComputedStyle(n.querySelector('.passage-mist')).opacity]
   })
   if([0,8,12,18,21,29,33,44].includes(i))console.log(k,i,frame)
   if(i===21){assert.equal(frame[3],'1');assert.equal(frame[1],scene);assert.equal(frame[2],false)}
   await p.screenshot({path:out+'/'+String(k++).padStart(3,'0')+'.png'})
  }
 }
 const ff=execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8',windowsHide:true}).trim()
 execFileSync(ff,['-v','error','-y','-framerate','30','-i',out+'/%03d.png','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-an','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',out+'/clouds.mp4'],{windowsHide:true})
}finally{await b.close()}
