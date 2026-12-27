import {enemyCard} from './touch-px.mjs'
// Run the road duel or convoy in a fresh rehearsal. All observations are external.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {battleSlot} from '../src/saves.ts'
import {tapPx,pxScreen} from './touch-px.mjs'
const out=process.env.RIDER_CAPTURE||'.local/qa-rider'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
async function test(kind){
 const wolf=kind==='wolf',size={width:405,height:720}
 const page=await browser.newPage({viewport:size,hasTouch:true,recordVideo:{dir:out,size}})
 page.setDefaultTimeout(80000)
 const issues=[]
 page.on('pageerror',e=>{issues.push(e.message);console.error(e.message)})
 const shot=async k=>{
  await page.screenshot({path:out+'/'+kind+'-'+k+'.png'})
  console.log(k,await page.evaluate(()=>[document.querySelector('main')?.dataset.quest,document.querySelector('#battle')?.dataset.phase,document.querySelector('.bt-time')?.textContent,window.samuraiInspect?.screens]))
 }
 const roster=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),battleSlot())
 const bt=page.locator('#battle'),action=k=>tapPx(page,k)
 const time=t=>page.waitForFunction(v=>parseFloat(document.querySelector('.bt-time')?.textContent)>=v,t,{timeout:80000})
 const talk=id=>page.locator('.bt-wolf-talk[data-actor="'+id+'"]').waitFor()
 try{
  await page.goto(pathToFileURL(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html').href+'?intro=off&pxinspect=1#'+kind,{timeout:120000})
  await page.locator('main[data-quest="'+(wolf?106:118)+'"]').waitFor({timeout:170000})
  if(!wolf){
   for(const n of [0,1,3,9]){
    await page.locator('main[data-talk="p3-0"][data-line="'+n+'"]').waitFor({timeout:180000})
    await page.waitForTimeout(510)
    await shot('arrival-'+n)
   }
  }
  await page.locator('main[data-phase="play"][data-talk=""]').waitFor({timeout:90000})
  await page.waitForTimeout(1600)
  await shot('field')
  await page.locator('#markers [data-act="pt-'+(wolf?10:11)+'"]').first().tap()
  await enemyCard(page).waitFor()
  await page.waitForTimeout(570);await shot('preview')
  await enemyCard(page).tap()
  if(wolf){
   await pxScreen(page,'inn_warrant')
   await page.waitForTimeout(970)
   await shot('warrant')
   await action('inn-warrant')
  }
  await pxScreen(page,'road_deploy')
  await page.waitForTimeout(630)
  await shot('formation')
  if(!await page.evaluate(()=>PXUI.node('road_deploy_start').ov.act))await action('auto')
  {
   const target=wolf?13:17
   if(!wolf)assert.equal((await roster()).road.hunter,13)
   await action('train-153')
   await pxScreen(page,'road_profile')
   for(let i=0;i<12&&((await roster()).road.hunter??1)<target;i++){
    await tapPx(page,'road_profile_go')
    if((await roster()).road.hunter===10){
     await pxScreen(page,'road_tip')
     await tapPx(page,'road_tip_ok')
    }
   }
   assert.equal((await roster()).road.hunter,target)
   await shot('hunter')
   await tapPx(page,'road_profile_back')
   await pxScreen(page,'road_profile',false)
  }
  await shot('deployed')
  const lineup=await roster()
  assert.deepEqual(lineup.road.slots,[3,4,153,170,-1])
  await page.evaluate(()=>{
   const samples=window.observations=[]
   let last=''
   function collect(){
    const b=document.querySelector('#battle')
    if(!b)return
    const phase=b.dataset.phase,t=b.querySelector('.bt-time')?.textContent
    const line=document.querySelector('.bt-wolf-talk')?.dataset.actor||''
    const at=k=>PXUI.node('road_action_'+k)
    const deck=PXUI.isShown('road_action')&&at('main').visible
    const cards=[]
    if(deck)for(let i=0;i<5;i++){
     const k='slot'+i
     if(at(k).visible){
      const hp=at(k+'_hp')
      cards.push([i,at(k+'_level').vars?.value,at(k+'_timer').visible?at(k+'_timer').vars?.value:'',hp.value,hp.max])
     }
    }
    const key=[phase,t,line,cards.length].join('|')
    if(last!==key){
     last=key
     const heads=[]
     if(deck)for(let i=0;i<10;i++){
      if(!at('head'+i).visible)continue
      const h=at('health'+i)
      heads.push([i,h.value,h.max])
     }
     const labels=deck?Array.from({length:20},(_,i)=>at('float'+i).visible?at('ink'+i).vars?.value:null).filter(Boolean):[]
     samples.push({ms:Math.round(performance.now()),phase,t,line,deck,cards,heads,labels,html:b.querySelectorAll('.bt-fx .bt-float').length})
    }
    requestAnimationFrame(collect)
   }
   requestAnimationFrame(collect)
  })
  await action('start')
  await pxScreen(page,'road_action')
  assert.equal(await page.evaluate(()=>PXUI.node('road_action_speed').vars.value),'1 ×')
  await time(.6);await shot('first')
  assert.equal(await bt.locator('.bt-hp>div').count(),0)
  assert.ok(await page.evaluate(()=>observations.some(s=>s.heads.length>=7)))
  if(wolf){
   await time(7.6);await shot('before')
   await time(8.3);await shot('enter')
   await talk(137);await page.waitForTimeout(850);await shot('talk')
   await page.locator('.bt-wolf-talk').waitFor({state:'detached'})
   await shot('rush')
   await time(9.65);await shot('break')
   await time(10.1);await page.waitForTimeout(1010);await shot('end')
   await pxScreen(page,'ceremony_win')
   const samples=await page.evaluate(()=>window.observations)
   assert.ok(samples.some(s=>s.cards.length===4&&parseFloat(s.t)>=8&&parseFloat(s.t)<9))
   assert.ok(samples.some(s=>s.line==='137'&&!s.deck&&!s.heads.length))
   assert.ok(samples.some(s=>s.cards.length===5&&s.cards[4][1]==='Lv.20'&&s.cards[4][2]===''))
   assert.ok(!samples.some(s=>s.cards.length>4&&parseFloat(s.t)<9))
   assert.ok(!samples.some(s=>s.deck&&s.line))
   assert.ok(samples.some(s=>s.cards.some(c=>c[3]<c[4])))
   await pxScreen(page,'road_action',false)
   for(const speaker of [138,170]){await talk(speaker);await page.waitForTimeout(1960);await shot('reply-'+speaker)}
   await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
   await shot('report')
   const saved=await roster()
   assert.ok(saved.wins.includes(12))
   assert.equal(saved.road.slots.includes(137),false)
   assert.equal(saved.slots.includes(137),false)
   assert.deepEqual(saved.road.slots,lineup.road.slots)
   await page.touchscreen.tap(15,56)
   await bt.waitFor({state:'detached'})
   await page.waitForTimeout(1180);await shot('return')
   assert.equal(await page.locator('.bt-wolf-talk,.bt-relief').count(),0)
  }else{
   for(const n of [1.1,1.8,2.7,3.7,4.5]){
    await page.waitForFunction(n=>parseFloat(document.querySelector('.bt-time')?.textContent)>=n||PXUI.isShown('ceremony_loss'),n)
    if(await page.evaluate(()=>PXUI.isShown('ceremony_loss')))break
    await shot('t'+n)
   }
   await pxScreen(page,'ceremony_loss')
   await shot('loss')
   const samples=await page.evaluate(()=>window.observations)
   const rounds=samples.filter(s=>s.cards.length===4)
   assert.ok(rounds.some(s=>s.labels.some(v=>/\d/.test(v))),'Damage must appear in pxui')
   assert.ok(!rounds.some(s=>s.html),'No duplicate DOM damage')
   const first=rounds.find(s=>s.cards[0][3]<s.cards[0][4]&&s.cards[1][3]<s.cards[1][4])
   assert.ok(first&&first.cards.slice(2).every(c=>c[3]===c[4]),'Opening salvo must hit the front, both archers protected')
   assert.ok(rounds.some(s=>s.cards.slice(0,2).every(c=>!c[3])&&s.cards.slice(2).every(c=>c[3]>0)))
   assert.ok(rounds.some(s=>s.cards.filter(c=>c[3]>0).length===1))
   assert.ok(!rounds.some(s=>s.cards.some(c=>['就绪','发动'].includes(c[2]))))
   assert.ok(rounds.some(s=>parseFloat(s.t)>=4.6)&&rounds.every(s=>parseFloat(s.t)<=5.4))
   assert.ok(!samples.some(s=>s.cards.some(c=>c[2]==='0.0秒'||!c[3]&&c[2])))
   await tapPx(page,'ceremony_loss_retry')
   await pxScreen(page,'road_deploy')
   await page.waitForTimeout(500)
   await shot('retry')
   await pxScreen(page,'road_action',false)
   assert.equal(await bt.locator('.bt-deck [data-bt-id]').count(),0)
   assert.deepEqual((await roster()).road.slots,lineup.road.slots)
  }
  assert.deepEqual(issues,[])
  console.log('PASS',kind)
 }catch(e){
  await shot('failed')
  console.log(await page.evaluate(()=>[document.querySelector('main')?.dataset,[...document.querySelectorAll('#markers [data-act]')].map(k=>k.dataset.act),document.body.innerText.slice(-320)]))
  throw e
 }finally{
  writeFileSync(out+'/'+kind+'.json',JSON.stringify(await page.evaluate(()=>window.observations||[])))
  const video=page.video()
  await page.close()
  await video.saveAs(out+'/'+kind+'.webm')
 }
}
try{
 for(const k of process.argv.length>2?process.argv.slice(2):['wolf','blockade'])await test(k)
}finally{await browser.close()}
