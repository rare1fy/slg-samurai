import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {buildings} from '../src/campaign.ts'
import {record} from '../src/civic.ts'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:405,height:720},hasTouch:true,deviceScaleFactor:4/3})
page.setDefaultTimeout(24000)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
const output=process.env.PXUI_CAPTURE||'.local/pxgame'
mkdirSync(output,{recursive:true})
const snap=async name=>{await page.waitForTimeout(380);await page.screenshot({path:output+'/'+name+'.png'})}
const find=selector=>page.locator(selector).first()
const state=demonstration()
state.step=mainQuestCount
state.campaign.cleared=10
state.guards=0
state.civic.away={seconds:3900,wood:33,food:25,coin:568,herb:20}
state.wings.rooms.clinic.auto=true
state.energy=5
state.order={lot:'castle',time:600,left:510}
for(const [i,b] of buildings.entries())if(['camp','alliance','barracks','clinic','training','institute','radar'].includes(b.style)){
 state.campaign.levels[i]=b.style==='institute'?8:2
 if(!state.campaign.fixed.includes(i))state.campaign.fixed.push(i)
}
Object.assign(state.stock,{food:45003,wood:33882,coin:32000,herb:30,iron:5555,jade:55})
record(state,'trade')
const url=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1'
try{
 await page.addInitScript(s=>{
  if(!sessionStorage.getItem('tested')){
   localStorage.setItem('akamatsu-story-v2',JSON.stringify({...s,saved:Date.now()}))
   sessionStorage.setItem('tested','1')
  }
 },state)
 await page.goto(url,{timeout:60000})
 page.on('console',e=>{if(/pxui|error/i.test(e.text()))console.log(e.text().slice(0,130))})
 await page.waitForFunction(()=>window.samuraiInspect?.screens.length&&!document.querySelector('#loading').getClientRects().length)
 const info=()=>page.evaluate(()=>{
  const root=document.querySelector('#pxui'),sheet=document.querySelector('#sheet')
  const hits=PXUI._ed.hits().filter(({sid,rect:r})=>PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid)
  return [samuraiInspect.page,samuraiInspect.active,samuraiInspect.screens.join(' '),!sheet,root.width,root.height,PXUI.missingGlyphs,hits.map(k=>k.sid+':'+(PXUI.node(k.sid)._get('act')||'')).join(',')]
 })
 const hit=async name=>{
  await page.waitForFunction(name=>PXUI._ed.hits().some(({sid,rect:r})=>(sid===name||PXUI.node(sid)._get('act')===name)&&PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid),name,{timeout:5500}).catch(async()=>{
   throw Error('没有命中 '+name+' '+JSON.stringify(await info()).slice(0,380))
  })
  const [x,y]=await page.evaluate(name=>{
   const c=document.querySelector('#pxui'),b=c.getBoundingClientRect()
   const target=PXUI._ed.hits().find(({sid,rect:r})=>(sid===name||PXUI.node(sid)._get('act')===name)&&PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid)
   if(!target)throw Error('没有命中 '+name)
   const {rect:r}=target
   return [b.x+2*(r.x+r.w/2)*b.width/c.width,b.y+2*(r.y+r.h/2)*b.height/c.height]
  },name)
  await page.touchscreen.tap(x,y)
 }
 // Inspect the same touch targets the player can reach after layout and clipping.
 const checkControls=async name=>{
  const visible=await page.evaluate(()=>PXUI._ed.hits()
   .filter(({sid,rect:r})=>PXUI.hitTest(r.x+r.w/2,r.y+r.h/2)===sid)
   .map(({sid,rect:r})=>({sid,x:r.x+r.w/2,y:r.y+r.h/2,act:PXUI.node(sid)._get('act')})))
  const point=id=>{
   const matching=visible.filter(v=>v.sid===id)
   assert.equal(matching.length,1,name+' 的可点击节点 '+id)
   return matching[0]
  }
  if(name==='wheel'){
   const arc=Array.from({length:5},(_,i)=>point('building_arc_5_item_'+i))
   assert.ok(arc.slice(1).every((p,i)=>p.x>arc[i].x),'建筑按钮横向错序')
   const [a,b,c,d,e]=arc
   assert.ok(a.y<b.y&&b.y<c.y&&c.y>d.y&&d.y>e.y,'建筑按钮应朝下呈弧形')
   assert.ok(!visible.some(v=>v.sid==='home_hero'),'展开建筑功能盘时主城按钮应收起')
   return
  }
  const city=name!=='world'
  const column=['daily','trade','secret','radar',city?'tools':'search','quest_book'].map(k=>point('home_'+k))
  assert.ok(column.slice(1).every((p,i)=>p.y>column[i].y),'左下功能区错序')
  assert.ok(!visible.some(v=>v.sid===(city?'home_search':'home_tools')),'建造和世界搜索只能出现一个')
  if(city){
   assert.equal(point('home_research').act,'研究')
   assert.ok(point('home_research').y>point('home_construction').y,'研究入口应在建造队列下方')
  }
 }
 const baseline=[
  'ss:city','home_drawer','is:ledger_queues','ss:queues','esc',
  'home_daily','is:ledger_events','ss:events','ledger_event_0_go','is:ledger_daily','ss:daily',
  'ledger_stop_1','is:ledger_box','ss:box','ledger_box_return','ledger_duty_0_take','is:ceremony_reward','ss:reward',
  'ceremony_reward_prize_0','is:shared_prize','check:anchor','ss:item','esc','ceremony_reward_next','is:ledger_daily','esc',
  'home_hero','is:hero_list','ss:hero','hero_list_card_0','is:hero_attr','ss:attr','hero_attr_tab_1','is:hero_rank','ss:rank',
  'hero_rank_tab_2','is:hero_skill','ss:skill','hero_skill_back','hero_list_recruit','is:hero_pub','ss:pub','esc',
  'home_research','is:study_list','ss:study','study_class_0','is:study_tree','ss:tree','study_subject_1001','is:study_info','ss:research','esc','is:study_tree','esc','esc',
  'home_tools','is:building_catalog','ss:catalog','esc','xy:202,298','wait:750','is:building_wheel','ss:wheel','building_arc_5_item_0','is:building_upgrade','ss:up','esc',
  'home_bag','is:ledger_bag','ss:bag','ledger_item_4','用药','is:misc_dose','misc_dose_more','ss:dose','misc_dose_submit','is:ledger_bag','esc',
  'ledger_replenish','is:misc_supply','ss:exchange','misc_supply_mute','misc_supply_go','is:ceremony_reward','ceremony_reward_next','is:ledger_bag','esc',
  'home_chat','is:misc_chat','misc_chat_input','compose','esc','home_mail','is:profile_mail','esc',
  'home_trade','is:field_trade','ss:trade','esc','home_secret','is:field_secret','ss:secret','esc','home_radar','is:field_radar','ss:radar','esc',
  'home_to_world','wait:1300','is:home_world','ss:world','home_search','is:world_search','ss:search','esc','home_to_city','wait:1350','is:home_city',
  'tall','is:home_city','ss:tall','home_drawer','is:ledger_queues','swipe','esc','home_quest_book','is:quest_book','ss:quests'
 ]
 const steps=process.argv.length>2?process.argv.slice(2):baseline
 for(const step of steps){
  if(step==='esc')await page.keyboard.press('Escape')
  else if(step.startsWith('is:')){
   await page.waitForFunction(screen=>samuraiInspect.screens.includes(screen),step.slice(3),{timeout:5000}).catch(async()=>{throw Error(step+' '+JSON.stringify(await info()).slice(0,460))})
   const data=await info()
   assert.ok(data[3],'旧 DOM 对话框仍在游戏中')
   assert.deepEqual(data[6],[])
   console.log('ok',step);continue
  }
  else if(step==='check:anchor'){
   assert.ok(await page.evaluate(()=>{
    const a=PXUI.rect('prize_card'),b=PXUI.rect('ceremony_reward_prize_0')
    return a.y+a.h<=b.y||a.y>=b.y+b.h
   }),'道具说明遮住了选中的格子')
  }
  else if(step==='compose'){
   await page.keyboard.insertText('本地联调 [item]');await page.keyboard.press('Enter')
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).civic.messages.at(-1).text==='本地联调 [item]')
  }
  else if(step==='tall')await page.setViewportSize({width:405,height:878})
  else if(step==='swipe'){
   await page.mouse.move(118,542);await page.mouse.down()
   await page.mouse.move(117,314,{steps:6});await page.mouse.up()
   assert.ok((await info())[2].includes('ledger_queues'))
  }
  else if(step.startsWith('ss:')){const name=step.slice(3);await snap(name);if(['city','wheel','world','tall'].includes(name))await checkControls(name);console.log(step,(await info())[2]);continue}
  else if(step.startsWith('xy:'))await page.touchscreen.tap(...step.slice(3).split(',').map(Number))
  else if(step.startsWith('wait:'))await page.waitForTimeout(+step.slice(5))
  else await hit(step)
  await page.waitForTimeout(310)
 }
 if(steps===baseline){const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')));assert.equal(save.stock.herb,22);assert.equal(save.stock.jade,53)}
 assert.deepEqual(errors,[])
}finally{await browser.close()}
