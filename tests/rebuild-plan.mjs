// Reload the real mid-chapter checkpoint and let the recorded line finish.
// The prior declaration, completed chapter notice and town exit must not replay.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {recordHandoffs} from './readout.mjs'
import {tapPx,pxScreen} from './touch-px.mjs'
const key='akamatsu-story-v2'
const src=process.env.PLAN_SAVE||'.local/qa-notice-timed/rebuild-plan.json'
const snapshot=JSON.parse(readFileSync(src,'utf8')),original=JSON.parse(snapshot[key])
assert.equal(original.trial.mineStop,'rebuildPlan')
const dir=process.env.PLAN_CAPTURE||'.local/qa-plan-resume'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio','--autoplay-policy=no-user-gesture-required']})
const p=await browser.newPage({viewport:{width:360,height:720},hasTouch:true})
const events=[],errors=[]
p.on('pageerror',e=>errors.push(e.message))
await recordHandoffs(p,line=>events.push(line))
p.setDefaultTimeout(45000)
const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:91})
try{
 await p.addInitScript(data=>{
  if(sessionStorage.once)return
  for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)
  sessionStorage.once='yes'
 },snapshot)
 await p.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1&subtitles=ja')
 await p.waitForSelector('#mine-chapter[data-beat="rebuildPlan"][data-ready="yes"]')
 await shot('plan')
 assert.equal(events.filter(l=>l.includes('trial_rebuild_plan ended')).length,1)
 assert(!events.some(l=>l.includes('trial_rebuild_declare')))
 const quote=await p.evaluate(()=>PXUI.node('mine_quote').vars.v)
 assert.match(quote,/^まずは鉄山/)
 await tapPx(p,'mine_tap')
 await pxScreen(p,'mine_return')
 await p.waitForTimeout(650)
 await shot('town')
 assert.equal((await save()).trial.mineStop,'town')
 await p.reload()
 await pxScreen(p,'mine_return')
 await p.waitForTimeout(880)
 await shot('town-reload')
 assert.equal(events.filter(l=>l.includes('trial_rebuild_plan playing')).length,1)
 assert.equal((await save()).trial.defenseUntil,original.trial.defenseUntil)
 assert.equal((await save()).stock.jade,original.stock.jade)
 assert.deepEqual(errors,[])
 events.push('PASS: one complete plan, no duplicate speech or chapter payment, same deadline')
 console.log(events.at(-1))
}finally{
 writeFileSync(dir+'/events.log',events.join('\n')+'\n')
 await browser.close()
}
