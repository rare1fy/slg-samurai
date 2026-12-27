import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'
import {posts} from '../src/design.ts'
import {beats,openStory} from '../src/land.ts'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const dir='.local/check-film/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:360,height:640}})
const errors=[]
page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
page.setDefaultTimeout(18000)
await page.addInitScript(()=>{if(window.name)localStorage.setItem('akamatsu-story-v2',window.name)})
try{
 for(const [id,talk,who] of [[59,'complaint',['shop','lord','shop','elder']],[61,'petition',['shop','lord','shop','elder']]]){
  const s=demonstration()
  openStory(s);s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
  s.land.cursor=beats.findIndex(b=>b.id===id)
  s.land.done=beats.slice(0,s.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
  s.step=38+s.land.done.length
  s.dialogue=talk;s.line=0;s.phase='talk';s.lineTime=0;s.beatTime=0
  s.land.hall=id===59?'east':'office'
  s.scene=id===59?'prison':'room';s.pos=[...posts.lobby.gate];s.wingPos=[-2.4,0]
  await page.evaluate(data=>window.name=data,JSON.stringify(s))
  await page.goto(pathToFileURL('dist/index.html').href+'?intro=off&slot='+id)
  await page.waitForSelector('main[data-talk="'+talk+'"]')
  for(const [i,role] of who.entries()){
   if(i){
    await page.keyboard.press('Space')
    await page.waitForTimeout(110)
    if(await page.locator('[data-cue="'+talk+'_'+(i-1)+'"]').count())await page.keyboard.press('Space')
   }
   await page.locator('[data-cue="'+talk+'_'+i+'"]').waitFor()
   await page.waitForTimeout(795)
   const seen=await page.locator('.actor-talking:visible').evaluateAll(els=>els.map(e=>[e.dataset.speaker,e.style.left,e.style.top]))
   console.log(talk,i,seen)
   await page.screenshot({path:dir+talk+i+'.jpg',quality:92})
   if(seen.length!==1||seen[0][0]!==role)errors.push(talk+i+' '+role)
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

