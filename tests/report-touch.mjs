import {enemyCard} from './touch-px.mjs'
// Focused campaign fixtures through the offline game and its real pxui surface.
// Only the starting save is supplied. The simulation, presentation and controls run at 1×.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'
import {init as growth} from '../art/edo-ui/runtime/progression.mjs'
import {mainQuestCount} from '../src/land.ts'
import {auto,createRoster} from '../src/battle/combat.ts'
import {moveParty,points} from '../src/campaign.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {pxScreen,tapPx} from './touch-px.mjs'

const out=process.env.REPORT_CAPTURE||'.local/qa-report'
const url=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
async function run(stage,level,won){
 const game=demonstration(),r=createRoster()
 game.step=mainQuestCount
 const dst=points.filter(p=>p.kind!=='chest')[stage-4],index=points.indexOf(dst)
 Object.assign(game.campaign,{opened:dst.area,cleared:dst.area-1,won:points.slice(0,index).map((_,i)=>i),party:points[Math.max(index-1,0)].at.slice()})
 assert(moveParty(game,index))
 r.levels.fill(level)
 auto(r,stage)
 if(index<=14)r.road={slots:stage>=12?[3,4,-1,170,153]:[3,-1,-1,170,-1],aya:level,hunter:level}
 const page=await browser.newPage({viewport:{width:405,height:stage===13?873:720},hasTouch:true})
 page.setDefaultTimeout(50000)
 const cdp=await page.context().newCDPSession(page),errors=[]
 const snap=name=>page.screenshot({path:out+'/'+stage+'-'+name+'.png'})
 const roster=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),battleSlot())
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await page.addInitScript(({sid,bid,game,r})=>{
  localStorage.setItem(sid,JSON.stringify({...game,saved:Date.now()}))
  localStorage.setItem(bid,JSON.stringify(r))
  window.reportTrace=[]
  window.traceEvent=action=>reportTrace.push({
   t:Math.round(performance.now()),action,
   phase:document.querySelector('#battle')?.dataset.phase,
   screens:window.samuraiInspect?.screens,
   next:window.PXUI?.isShown('ceremony_win')&&PXUI.node('ceremony_win_next').visible
  })
  new MutationObserver(changes=>{
   for(const {target} of changes)
    if(target.id==='battle'&&['won','lost'].includes(target.dataset.phase))traceEvent('result')
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-phase']})
  let last=''
  function frame(){
   const k=window.samuraiInspect?.screens?.join(',')||''
   if(k.includes('ceremony_')){
    const visible=k.includes('ceremony_win')&&PXUI.node('ceremony_win_next').visible
    if(last!==k+visible){last=k+visible;traceEvent('frame')}
   }
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>{
   if(window.samuraiInspect?.screens.some(k=>k.startsWith('ceremony_')))traceEvent(type+' '+e.pointerType)
  },true)
 },{sid:autoSlot(false),bid:battleSlot(),game,r})
 const area=won?'ceremony_win':'ceremony_loss',name=s=>area+'_'+s
 const visible=s=>page.evaluate(k=>PXUI.node(k).visible,name(s))
 const tap=s=>tapPx(page,name(s))
 const battle=page.locator('#battle')
 const blank=()=>page.touchscreen.tap(18,69)
 const trace=()=>page.evaluate(()=>reportTrace)
 try{
  await page.goto(url,{timeout:120000})
  const city=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),autoSlot(false))
  let base,prior,ledger
  if(index<=14){
   if(stage===12){
    await page.waitForFunction(()=>window.PXUI?.isShown('inn_warrant')||document.querySelector('.wolf-warrant article,#battle'))
    if(!await battle.count()){
     await page.waitForTimeout(2500)
     await snap('warrant')
     const notice=page.locator('.wolf-warrant article')
     if(await notice.count())await notice.tap()
     else await tapPx(page,'inn-warrant')
    }
   }
   await pxScreen(page,'road_deploy')
   prior=await city()
   base=growth(await roster())
   await tapPx(page,'start')
  }else await battle.locator('[data-battle=start]').tap()
  if(index<=14){
   await pxScreen(page,'road_action')
   assert.equal(await page.evaluate(()=>PXUI.node('road_action_speed').vars.value),'1 ×')
  }else assert.match(await battle.locator('[data-battle=speed]').innerText(),/^1\s*×/)
  await page.waitForFunction(k=>PXUI.isShown(k),area,{timeout:120000})
  assert.equal(await page.locator('.bt-report').count(),0)
  assert.equal(await battle.getAttribute('data-phase'),won?'won':'lost')
  const paid=await roster()
  assert.equal(paid.speed,1)
  assert.equal(paid.wins.includes(stage),won)
  if(stage===12){
   assert.equal(await visible('scores'),true)
   for(const actor of [138,170]){
    await page.locator('.bt-wolf-talk[data-actor="'+actor+'"]').waitFor()
    await page.waitForFunction(id=>/[。！]$/.test(document.querySelector('.bt-wolf-talk[data-actor="'+id+'"] p')?.textContent||''),actor)
    assert.equal(await visible('next'),false)
    await snap('after-'+actor)
   }
   await page.locator('.bt-wolf-talk').waitFor({state:'detached'})
   await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
   await snap('win')
   const missing=await page.evaluate(()=>{
    const {img,assetMap}=PXUI._st
    return Array.from({length:10},(_,i)=>PXUI.node('ceremony_win_prize_'+i+'_icon').src)
     .filter(src=>!img.get(assetMap[src])?.ok)
   })
   assert.deepEqual(missing,[],'all ten images should already be decoded before selecting prizes')
   console.log('PASS 2-5 loaded all ten prize images before leaving damage stats')
  }else if(won){
   assert.equal(await visible('next'),false)
   await blank()
   await tap('stats')
   assert.equal(await visible('scores'),true)
   await tap('prizes')
   await tap('prize_0')
   await pxScreen(page,'shared_prize')
   await page.keyboard.press('Escape')
   await pxScreen(page,'shared_prize',false)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:18,y:69,id:1}]})
   assert.equal(await visible('next'),false)
   await snap('lock')
   await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   assert.equal(await battle.count(),1,'hold through unlock must not dismiss')
   const list=await trace(),start=list.find(e=>e.action==='result'),ready=list.find(e=>e.next)
   assert.ok(ready.t-start.t>=950,'continue hint shown too early')
   console.log('report lock (frame samples)',ready.t-start.t,'ms')
   await snap('win')
   await tap('prize_0')
   await pxScreen(page,'shared_prize')
   await page.waitForFunction(()=>!PXUI.node('ceremony_win_next').visible)
   await snap('tip')
   await blank()
   await pxScreen(page,'shared_prize',false)
   await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
   await tap('prize_0')
   await pxScreen(page,'shared_prize')
   await page.keyboard.down('Escape')
   await pxScreen(page,'shared_prize',false)
   await page.keyboard.down('Escape')
   await page.keyboard.up('Escape')
   assert.equal(await battle.count(),1)
  }else{
   await blank()
   assert.equal(await battle.count(),1)
   await snap('loss')
  }
  for(const tab of ['stats','taken','stats','prizes']){
   await tap(tab)
   assert.equal(await visible('scores'),tab!=='prizes')
   if(tab!=='prizes'){
    assert.equal(await visible('bar_0'),tab==='stats')
    assert.equal(await visible('taken_bar_0'),tab==='taken')
    const rows=await page.evaluate(area=>Array.from({length:6},(_,i)=>{
     const node=key=>PXUI.node(area+'_'+key+'_'+i)
     if(!node('score').visible)return
     return {name:node('name').vars.value,level:node('level').vars.value,grade:node('grade').frame}
    }).filter(Boolean),area)
    for(const hero of rows){
     const guest=hero.name==='援军'||hero.name==='町田辰吉'
     const rider=hero.name==='荒木甚内'
     assert.equal(hero.level,guest?'':'Lv.'+(rider?20:level))
     if(rider||hero.name==='玄次')assert.equal(hero.grade,'item_gold')
     if(hero.name==='重信')assert.equal(hero.grade,'item_blue')
    }
    if(stage===12)assert.ok(rows.length===5&&rows.some(u=>u.name==='荒木甚内'))
   }
   await snap(tab)
   assert.deepEqual(await roster(),paid)
  }
  if(won&&[4,12].includes(stage)){
   const entries=await page.evaluate(()=>Array.from({length:10},(_,i)=>{
    const k='ceremony_win_prize_'+i,n=s=>PXUI.node(k+s)
    if(n('').visible)return [n('_label').vars.value,Number(String(n('_qty').vars.value).replaceAll(',',''))]
   }).filter(Boolean))
   const last=stage===12
   const drops=[['修行经验',paid.experience-base.experience],
    [last?'弥七专属碎片':'重信专属碎片',paid.pieces[last?5:3]-base.pieces[last?5:3]],
    ['通用碎片',paid.wild.SR-base.wild.SR],['技能书',paid.books-base.books]]
   if(last)drops.push(['重信碎片',paid.road.shards[3]-(base.road.shards?.[3]||0)])
   assert.deepEqual(drops,last?[['修行经验',1104],['弥七专属碎片',6],['通用碎片',6],['技能书',300],['重信碎片',12]]:
    [['修行经验',648],['重信专属碎片',6],['通用碎片',6],['技能书',300]])
   const stock=last?[['铜钱',980],['稻米',380],['木材',380],['铁砂',300],['工匠',3]]:[['铜钱',180],['稻米',70],['木材',70]]
   assert.deepEqual(entries,[drops[0],...stock,...drops.slice(1)])
   for(const i of [1,entries.length-1]){
    await tap('prize_'+i)
    await pxScreen(page,'shared_prize')
    assert.equal(await page.evaluate(()=>PXUI.node('prize_title').vars.v),entries[i].join(' × '))
    if(i===1)assert.match(await page.evaluate(()=>PXUI.node('prize_content').vars.v),/返回地图后到账/)
    await snap(i===1?'map-item':'last-item')
    await blank();await pxScreen(page,'shared_prize',false)
   }
   assert.deepEqual(await roster(),paid)
   const beforeExit=await city()
   assert.deepEqual(beforeExit.stock,prior.stock)
   assert.equal(beforeExit.artisans,prior.artisans)
   ledger={entries,drops,stock,beforeExit:{...beforeExit.stock,artisans:beforeExit.artisans}}
  }
  if(won)await blank()
  else if(stage===13){
   assert.equal(await visible('tavern'),true)
   assert.ok(await page.evaluate(()=>PXUI.rect('ceremony_loss_recruit').y<PXUI.rect('ceremony_loss_train').y))
   await tap('retry')
   await page.locator('#battle[data-phase=formation]').waitFor()
   await pxScreen(page,area,false)
   await snap('retry')
   await tapPx(page,'exit')
  }else{
   assert.equal(await visible('tavern'),false)
   await tap('confirm')
  }
  await battle.waitFor({state:'detached'})
  await pxScreen(page,area,false)
  assert.deepEqual(await roster(),paid)
  if(ledger){
   const now=await city()
   const delta=key=>now.stock[key]-prior.stock[key]
   const map=[['铜钱',delta('coin')],['稻米',delta('food')],['木材',delta('wood')],['铁砂',delta('iron')],['工匠',now.artisans-prior.artisans]].filter(([,n])=>n)
   assert.deepEqual(map,ledger.stock)
   writeFileSync(out+'/'+stage+'-ledger.json',JSON.stringify({...ledger,afterExit:{...now.stock,artisans:now.artisans},map},null,2))
   console.log('PASS',stage,'visible prizes matched both ledgers across exit',ledger.entries.length)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',stage,dst.label,area,paid.experience-r.experience)
 }catch(error){
  console.log(await page.evaluate(()=>[document.querySelector('#battle')?.dataset.phase,window.samuraiInspect?.screens,window.samuraiInspect?.page]))
  await snap('failed')
  throw error
 }finally{
  writeFileSync(out+'/'+stage+'-trace.json',JSON.stringify(await trace(),null,2))
  await page.close()
 }
}
// Use the actual district entry for both "前往" routes. The direct campaign
// fixtures above do not have the player's district quest or tavern unlock.
async function roadBranches(){
 const page=await browser.newPage({viewport:{width:405,height:720},hasTouch:true})
 const url=pathToFileURL(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html').href+'?intro=off&pxinspect=1#blockade'
 const snap=name=>page.screenshot({path:out+'/road-'+name+'.png'})
 const army=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),battleSlot())
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(50000)
 try{
  await page.goto(url,{timeout:120000})
  const marker=page.locator('#markers [data-act="pt-11"]').first()
  await page.locator('main[data-quest="118"][data-talk="p3-0"]').waitFor()
  await page.locator('main[data-talk="p3-0"][data-line="9"]').waitFor({timeout:180000})
  await snap('intro')
  await page.locator('main[data-quest="118"][data-phase="play"][data-talk=""]').waitFor({timeout:180000})
  await marker.tap()
  await enemyCard(page).waitFor()
  await page.waitForTimeout(650)
  await snap('preview')
  await enemyCard(page).tap()
  const bt=page.locator('#battle')
  const fight=async name=>{
   await tapPx(page,'start')
   await pxScreen(page,'road_action')
   assert.equal(await page.evaluate(()=>PXUI.node('road_action_speed').vars.value),'1 ×')
   await pxScreen(page,'ceremony_loss')
   await snap(name)
   console.log('黄车',name,await page.evaluate(()=>PXUI.node('ceremony_loss_mission').vars.value))
  }
  await fight('first')
  const before=await army()
  for(const tab of ['stats','taken','prizes']){
   await tapPx(page,'ceremony_loss_'+tab)
   await snap(tab)
   assert.deepEqual(await army(),before)
  }
  await tapPx(page,'ceremony_loss_train')
  const tap=k=>tapPx(page,k)
  const seen=()=>page.evaluate(()=>PXUI.node('road_card_face').visible)
  const readPanel=async(name)=>{
   await pxScreen(page,'road_'+name)
   assert.equal(await page.locator('#road-house,.road-course').count(),0)
   await page.waitForTimeout(450)
  }
  await readPanel('profile')
  await snap('train')
  await tap('road_profile_next')
  await tap('road_profile_prev')
  await tap('road_profile_back')
  await page.locator('#battle[data-phase=formation]').waitFor()
  assert.deepEqual(await army(),before)
  const ranks=()=>page.evaluate(()=>[0,1,2,3].flatMap(i=>{
   const k='road_deploy_unit'+i,h=PXUI.node(k),rank=PXUI.node(k+'_rank')
   return h.visible&&rank.visible?[[h.ov.act,rank.vars.value]]:[]
  }))
  assert.deepEqual(await ranks(),[])
  await snap('formation')
  await fight('second')
  await tap('ceremony_loss_recruit')
  await readPanel('house')
  await snap('tavern')
  assert.equal(await bt.count(),0)
  const start=await army()
  const rewards=[[4,10],[-1,190],[170,1],[3,1],[-2,100]]
  assert.deepEqual(start.road.shards,{3:12})
  for(let i=0;i<5;i++){
   await tap(i?'road_card_draw':'road_house_draw')
   await pxScreen(page,'road_card')
   if(!i){
    await page.waitForTimeout(1500)
    await snap('back')
    await page.touchscreen.tap(310,546)
   }
   assert.equal(await seen(),false)
   const sealed=await army()
   assert.equal(sealed.pub.tickets,start.pub.tickets-i-1)
   const [id,amount]=rewards[i]
   assert.deepEqual(sealed.road.invitation,{id,amount,seen:false})
   await tap('road_card_flip')
   await page.waitForTimeout(450)
   assert.equal(await seen(),true)
   sealed.road.invitation.seen=true
   assert.deepEqual(await army(),sealed)
   if(!i)await snap('revealed')
  }
  const claimed=await army()
  assert.deepEqual(claimed.road.shards,{3:13,4:10,170:1})
  assert.equal(claimed.books,start.books+100)
  assert.equal(claimed.experience,start.experience+190)
  console.log('PASS 5 draws, no auto reveal or extra award.')
  await snap('book')
  await tap('road_card_team')
  await readPanel('team')
  await snap('team')
  await tap('road_team_filter1')
  await snap('front')
  await tap('road_team_filter0')
  // The first pull funds five steps for the second swordsman, not a star.
  await tap('pick4')
  await readPanel('profile')
  await tap('road_profile_tab1')
  for(let i=1;i<=5;i++){
   await tap('road_profile_go')
   const r=await army()
   assert.equal(r.road.shards[4],10-2*i)
   assert.equal(r.road.marks[4],i)
   assert.equal(r.road.shards[3],13)
  }
  await tap('road_profile_tab2')
  assert.equal(await page.evaluate(()=>PXUI.node('road_profile_go').disabled),true)
  assert.equal(await page.evaluate(()=>PXUI.node('road_profile_guide').vars.value),'一星可修习')
  await snap('genji-five')
  await tap('road_profile_back')
  await readPanel('team')
  await tap('pick3')
  await readPanel('profile')
  await snap('shigenobu')
  await tap('road_profile_tab1')
  await snap('star')
  const shards=(await army()).road.shards[3]
  for(let i=0;i<6;i++){
   await tap('road_profile_go')
   const r=await army()
   assert.equal(r.road.shards[3],shards-2*(i+1))
   assert.equal(r.road.marks[3],i+1)
   if(i===2)await snap('half')
  }
  await readPanel('tip')
  await snap('promote')
  await page.touchscreen.tap(316,600)
  await pxScreen(page,'road_tip')
  await tap('road_tip_ok')
  await tap('road_profile_tab2')
  await snap('skill')
  const books=(await army()).books
  await tap('road_profile_go')
  assert.equal((await army()).road.technique[3],1)
  assert.equal((await army()).books,books-100)
  await snap('learned')
  console.log('PASS 6 rank steps, -12 shards, +1 rank, -100 books, +1 skill.')
  await tap('road_profile_back')
  await readPanel('team')
  await snap('team-return')
  await tap('road_team_back')
  await pxScreen(page,'road_team',false)
  await page.locator('main[data-quest="118"]').waitFor()
  await page.waitForTimeout(700)
  await snap('return')
  assert.deepEqual((await army()).road.slots,before.road.slots)
  let savedSlots=before.road.slots
  async function checkRank(name){
   await marker.tap()
   await enemyCard(page).tap()
   await page.locator('#battle[data-phase=formation]').waitFor()
   await page.waitForTimeout(560)
   await pxScreen(page,'road_deploy')
   assert.deepEqual(await ranks(),[['hero-3','★1']])
   const r=await army()
   assert.equal(r.road.marks[3],6)
   assert.equal(r.road.marks[4],5)
   assert.deepEqual(r.road.shards,{3:1,4:0,170:1})
   assert.equal(r.road.technique[3],1)
   assert.deepEqual(r.road.slots,savedSlots)
   assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_ally').src),'assets/hero-face-0.webp')
   await snap(name)
   if(name==='ranked'){
    // At #1367 the two front-line retainers have exchanged places.
    await tap('slot-0');await tap('slot-1')
    savedSlots=[4,3,153,170,-1]
    assert.deepEqual((await army()).road.slots,savedSlots)
    await page.waitForTimeout(550)
    await snap('swapped')
   }
   await tap('exit')
   await page.locator('#battle').waitFor({state:'detached'})
   await marker.waitFor()
  }
  await checkRank('ranked')
  // The rehearsal page intentionally resets its in-memory saves on refresh.
  // Move the earned save to the actual offline entry once, then reload from disk.
  const saves=await page.evaluate(()=>Array.from({length:localStorage.length},(_,i)=>{
   const k=localStorage.key(i)
   return [k,localStorage.getItem(k)]
  }))
  const actual=new URL('index.html?intro=off&pxinspect=1',url)
  await page.addInitScript(data=>{
   if(sessionStorage.getItem('imported'))return
   for(const [k,v] of data)localStorage.setItem(k,v)
   sessionStorage.setItem('imported','1')
  },saves)
  await page.goto(actual.href,{timeout:120000})
  await marker.waitFor()
  await page.reload({timeout:120000})
  await marker.waitFor()
  await page.waitForTimeout(750)
  await checkRank('restored')
  await tap('英雄')
  await readPanel('team')
  await tap('pick3')
  await readPanel('profile')
  await tap('road_profile_tab1')
  assert.equal(await page.evaluate(()=>PXUI.node('road_profile_star0').src),'assets/star.webp')
  await snap('restored-star')
  await tap('road_profile_tab2')
  assert.match(await page.evaluate(()=>PXUI.node('road_profile_technique').vars.value),/Lv\.2$/)
  await snap('restored-skill')
  console.log('PASS ★1 in formation, exit, regular save reload, ★1 and Lv.2 skill in roster.')
  assert.deepEqual(errors,[])
  console.log('PASS road training, formation, recruitment and return')
 }catch(e){
  await snap('failed')
  console.log(await page.evaluate(()=>[document.querySelector('main')?.dataset,window.samuraiInspect?.screens]))
  throw e
 }finally{await page.close()}
}
try{
 if(process.argv.includes('--road'))await roadBranches()
 for(const args of [[4,10,true],[13,12,false],[47,1,false],[12,15,true]]){
  if(process.argv.length===2||process.argv.includes(String(args[0])))await run(...args)
 }
}finally{await browser.close()}
