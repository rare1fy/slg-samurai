// Exercise the shipped entry points with ordinary campaign saves, without
// replacing any boot code or calling a renderer from the test.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {auto,createRoster,stageXp} from '../src/battle/combat.ts'
import {points,moveParty} from '../src/campaign.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'

const main='dist/index.html',preview='art/edo-ui/play/index.html'
assert(readFileSync(main).equals(readFileSync(preview)),'Playable builds differ')
const out='.local/ceremony/offline'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
async function test(file,stage,level,win){
 const page=await browser.newPage({viewport:{width:405,height:720},deviceScaleFactor:4/3,hasTouch:true})
 page.setDefaultTimeout(90000)
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
 const state=demonstration()
 const dst=points.filter(p=>p.kind!=='chest')[stage-4],index=points.indexOf(dst)
 assert(dst.kind==='boss')
 state.step=mainQuestCount
 Object.assign(state.campaign,{opened:dst.area,cleared:dst.area-1,won:points.slice(0,index).map((_,i)=>i),party:points[index-1].at.slice()})
 assert(moveParty(state,index))
 const roster=createRoster()
 roster.levels.fill(level)
 auto(roster,stage)
 await page.addInitScript(({game,army,state,roster})=>{
  localStorage.setItem(game,JSON.stringify({...state,saved:Date.now()}))
  localStorage.setItem(army,JSON.stringify(roster))
 },{game:autoSlot(false),army:battleSlot(),state,roster})
 const readArmy=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),battleSlot())
 try{
  await page.goto(pathToFileURL(process.cwd()+'/'+file).href+'?intro=off')
  const battle=page.locator('#battle'),result=battle.locator('.bt-report')
  await battle.locator('[data-battle=start]').tap()
  assert.match(await battle.locator('[data-battle=speed]').innerText(),/^1\s*×/)
  await result.waitFor()
  const confirm=result.locator('[data-battle=confirm]')
  await result.locator('[data-battle=confirm]:enabled').waitFor()
  await page.waitForTimeout(850)
  assert.equal(await result.locator('.honor-title').innerText(),win?'战斗胜利':'战斗失败')
  assert.equal(await result.locator('[role=tab][aria-selected=true]').innerText(),win?'奖励':'变强')
  assert.equal(await result.locator('[data-battle=train]').count(),win?0:1)
  const before=await readArmy()
  assert.equal(before.wins.includes(stage),win)
  assert.equal(before.experience-roster.experience,win?stageXp(stage):24)
  const key=win?'victory':'defeat'
  await page.screenshot({path:out+'/'+key+'.png'})
  for(const tab of ['stats','taken','prizes']){
   await result.locator('[data-battle='+tab+']').tap()
   await result.locator('[data-result='+tab+']').waitFor()
   assert.deepEqual(await readArmy(),before)
   if(tab==='stats'){
    await page.waitForTimeout(400)
    await page.screenshot({path:out+'/'+key+'-stats.png'})
   }
  }
  await confirm.tap()
  await battle.waitFor({state:'detached'})
  assert.deepEqual(await readArmy(),before)
  assert.deepEqual(errors,[])
  console.log(file,dst.label,key,'1×, tabs and return passed')
 }catch(error){
  await page.screenshot({path:out+'/failed-'+stage+'.png'})
  throw error
 }finally{await page.close()}
}
try{
 await test(main,7,8,true)
 await test(preview,47,1,false)
}finally{await browser.close()}
