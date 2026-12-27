// Capture the bundled five-scene rehearsal with a deterministic animation clock.
// Run after node tests/join-replay.mjs. No save game or in-game choice is touched.
import {chromium} from 'playwright-core'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const fps=Number(process.env.REEL_FPS||20)
const width=Number(process.env.REEL_WIDTH||540)
const local='.local/赤松招贤录.html'
const output='.local/招贤演出预览.mp4'
mkdirSync('.local',{recursive:true})
copyFileSync('dist/赤松招贤录.html',local)
const ffmpeg=execFileSync('python',['-c','import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim()
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const encoder=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','ignore','inherit'],windowsHide:true})
const done=once(encoder,'close')
let frames=0
const start=performance.now()
try{
 const page=await browser.newPage({viewport:{width,height:Math.round(width*16/9)}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const cdp=await page.context().newCDPSession(page)
 await page.addInitScript(()=>{
  let time=1000,id=0
  const pending=new Map()
  window.requestAnimationFrame=fn=>{pending.set(++id,fn);return id}
  window.cancelAnimationFrame=i=>pending.delete(i)
  window.advance=dt=>{
   time+=dt
   const batch=[...pending]
   pending.clear()
   for(const [,fn] of batch)fn(time)
   for(const a of document.getAnimations())if(a.playState!=='finished'&&a.effect.getTiming().iterations===1)a.finish()
   const section=document.querySelector('#land-scene')
   const button=section.querySelector('footer button')
   return {part:section.dataset.step,action:button?.dataset.case,text:section.querySelector('.siege-words')?.innerText}
  }
 })
 await page.goto(pathToFileURL(local).href)
 await page.waitForSelector('canvas',{state:'attached'})
 await page.evaluate(()=>document.fonts.ready)
 const capture=async count=>{
  const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:95,optimizeForSpeed:true,fromSurface:true})
  const bytes=Buffer.from(shot.data,'base64')
  for(let i=0;i<count;i++){
   if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
   frames++
  }
 }
 const seen=[],actions=[],lines=new Set()
 let last=0
 while(frames<fps*72){
  const state=await page.evaluate(dt=>window.advance(dt),1000/fps)
  if(errors.length)throw Error(errors.join('\n'))
  if(state.text)lines.add(state.text)
  if(seen.at(-1)!==state.part||state.action||frames-last>=fps*5){
   if(seen.at(-1)!==state.part)seen.push(state.part)
   console.log(state.part,state.action||'',frames/fps,'s',Math.round((performance.now()-start)/1000),'s elapsed')
   last=frames
  }
  if(!state.action){await capture(1);continue}
  actions.push(state.action)
  if(state.action==='pledge'){await capture(Math.round(2.5*fps));break}
  await capture(Math.round(.85*fps))
  const btn=page.locator('footer button').first()
  const pos=await btn.boundingBox()
  if(!pos)throw Error('Missing action '+state.action)
  await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2)
  await page.mouse.down()
  await capture(Math.round(.15*fps))
  await page.mouse.up()
 }
 if(seen.join()!=='entry,pay,post,range,join'||actions.join()!=='reveal,pledge')throw Error('Unexpected sequence '+seen+' / '+actions)
 console.log(lines.size,'callouts',frames,'frames',frames/fps,'s')
}finally{
 encoder.stdin.end()
 await browser.close()
 const [status]=await done
 if(status!==0)throw Error('ffmpeg exited with '+status)
}
