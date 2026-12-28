import {scenes} from '../src/story.ts'
import {tapPx,pxScreen} from './touch-px.mjs'
import {walkPosts} from './move.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {points} from '../src/campaign.ts'
import {auto,createRoster} from '../src/battle/combat.ts'
import {beats,openStory,mainQuestCount} from '../src/land.ts'
import {start,demonstration} from '../src/game.ts'
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const folder=process.argv.includes('--capture')?'art/play':'.local/events'
mkdirSync(folder,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:432,height:768},hasTouch:true})
 page.setDefaultTimeout(90000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const url=pathToFileURL(process.cwd()+'/dist/index.html').href+'?intro=off&pxinspect=1'
 // Set up isolated save snapshots, then interact through the visible controls.
 await page.addInitScript(()=>{const data=sessionStorage.getItem("fixture");if(data){localStorage.setItem("akamatsu-story-v2",data);sessionStorage.removeItem("fixture")}})
 const fixture=async s=>{
  await page.evaluate(s=>sessionStorage.setItem("fixture",JSON.stringify(s)),s)
  await page.reload()
  await page.waitForSelector('main[data-step="'+s.step+'"]')
 }
 const snap=async n=>page.screenshot({path:folder+'/'+n+'.png'})
 await page.goto(url)
 await page.waitForSelector('main[data-step="0"]')
 const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
 if(!process.argv.includes('--rescue')){
 const s={...start(),step:2,dialogue:'',pos:[3.86,19.72],incident:{from:[3.86,19.72],time:0}}
 await fixture(s)
 await page.waitForSelector('main[data-phase=raid]')
 await page.waitForFunction(()=>document.querySelector('#markers').textContent.includes('街上有火枪'))
 await snap('commotion')
 await page.waitForFunction(line=>document.querySelector('#markers').textContent.includes(line),'见面礼')
 await snap('chase')
 await page.waitForFunction(()=>document.querySelector('#markers').textContent.includes('趴下'))
 await snap('throw')
 await page.waitForFunction(()=>document.querySelector('#markers').textContent.includes('杂货铺着火'))
 await snap('burst')
 await page.waitForSelector('main[data-talk="2"]')
 await page.keyboard.press('Escape')
 await page.waitForSelector('main[data-talk=""]')
 await page.waitForTimeout(480)
 await snap('payment')
 await page.keyboard.press('Space')
 await walkPosts(page,2)
 await page.waitForSelector('main[data-step="3"]')
 assert.equal((await save()).guards,1)
 s.step=32;s.incident={bridge:true,time:4.8,from:[0,0]}
 await fixture(s)
 await page.waitForSelector('[data-act="发令"]')
 assert.match(await page.locator('#markers').textContent(),/我没空跟你们磨牙/)
 await snap('bridge')
 await page.reload()
 await page.waitForSelector('[data-act="发令"]')
 await page.locator('[data-act="发令"]').tap()
 await page.waitForSelector('main[data-talk="32"]')
 assert.equal((await save()).hero,2)
 assert.equal(scenes[32].lines[1][0],'veteran')
 await page.waitForFunction(()=>document.querySelector('#say').textContent.includes('汉子'))
 const c=demonstration()
 openStory(c)
 c.land.cursor=beats.findIndex(b=>b.id===80)
 c.land.done=beats.slice(0,c.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 c.step=38+c.land.done.length
 c.campaign.opened=1
 await fixture(c)
 await page.keyboard.press('Space')
 await page.waitForSelector('button[data-act^="进军-"]')
 await page.waitForTimeout(680)
 await snap('fog')
 await page.locator('button[data-act^="进军-"]').click()
 await page.waitForSelector('main[data-talk="p1-1"]')
 await page.keyboard.press('Escape')
 await page.waitForSelector('#battle')
 await tapPx(page,'road_deploy_auto')
 await snap('formation')
 await tapPx(page,'train-3')
 await pxScreen(page,'road_profile')
 for(let i=0;i<4;i++)await tapPx(page,'road_profile_go')
 await tapPx(page,'road_profile_back')
 await tapPx(page,'road_deploy_start')
 await page.waitForTimeout(1800)
 await snap('cards')
 await tapPx(page,'road_action_skip')
 await tapPx(page,'ceremony_win_next')
 await page.waitForSelector('#battle',{state:'detached'})
 const state=await save()
 assert.deepEqual(state.campaign.won,[0])
 await page.waitForSelector('main[data-talk="a1-1"]')
 }
 // Win the actual final encounter of district four before checking its interactive ending.
 const r=demonstration(),roster=createRoster()
 r.step=mainQuestCount
 r.campaign.opened=4;r.campaign.cleared=3
 r.campaign.won=points.flatMap((p,i)=>p.area<=4&&p.label!=='4-3'?[i]:[])
 r.campaign.party=[-18,31]
 roster.levels.fill(15);auto(roster,19)
 await page.evaluate(q=>localStorage.setItem('akamatsu-battle-story-v1',JSON.stringify(q)),roster)
 await fixture(r)
 await page.keyboard.press('Space')
 await page.locator('button[data-act^="进军-"]').click()
 await page.waitForSelector('main[data-talk="p4-3"]')
 await page.keyboard.press('Escape')
 await tapPx(page,'road_deploy_start')
 await tapPx(page,'road_action_skip')
 await tapPx(page,'ceremony_win_next')
 await page.waitForSelector('main[data-talk="surrender"]')
 await page.keyboard.press('Escape')
 await page.waitForSelector('main[data-phase="rescue"] [data-act="发令"]')
 assert.match(await page.locator('#markers').textContent(),/三桥绢/)
 await snap('rescue')
 const afterClear=(await save()).artisans
 assert.equal(afterClear,r.artisans+3)
 await page.reload()
 await page.locator('[data-act="发令"]').tap()
 await page.waitForSelector('main[data-talk="b4-3"]')
 assert.equal((await save()).artisans,afterClear+1)
 await page.keyboard.press('Escape')
 await page.locator('#building-menu button[data-act="b-24"]').tap()
 await page.waitForSelector('button[data-act="修建-24"]')
 await page.locator('button[data-act="修建-24"]').click()
 assert.ok((await save()).campaign.ready.includes(24))
 await page.locator('#markers [data-act="finish-b-24"]').tap()
 assert.equal((await save()).campaign.levels[24],1)
 assert.deepEqual(errors,[])
 if(process.argv.includes('--rescue'))console.log('Passed rescue and repair')
 else console.log('Passed real-time street, cost pad, bridge recovery and first district battle, street rescue and fourth district repairs')
}finally{await browser.close()}
