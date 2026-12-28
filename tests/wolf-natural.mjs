// Normal-speed input playback from the existing #wolf segment. An optional
// WOLF_RELOAD=1 pass reopens key receipts, the investigation and the march.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {beats,prisonStops} from '../src/land.ts'
import {bountyPay} from '../src/quest-payout.ts'
import {enemyCard,tapPx,pxScreen} from './touch-px.mjs'
const html=process.env.SAMURAI_HTML||'dist/index.html'
const source=process.env.WOLF_SAVE
const dir=process.env.WOLF_CAPTURE||'.local/qa-wolf/current'
const reload=process.env.WOLF_RELOAD==='1',boardOnly=process.env.WOLF_BOARD_ONLY==='1'
const key=autoSlot(false),party=battleSlot(false),keys=[key,party]
function initial(){
 if(source)return JSON.parse(readFileSync(source,'utf8'))
 const doc=readFileSync(process.env.WOLF_FIXTURE||'dist/城外试玩.html','utf8')
 const i=doc.indexOf('const list='),j=doc.indexOf(';const k=location.hash',i)
 assert.ok(i>0&&j>i,'Run npm run build:review before using #wolf')
 const [s,r]=JSON.parse(doc.slice(i+11,j)).wolf
 s.saved=Date.now()
 return {[key]:JSON.stringify(s),[party]:JSON.stringify(r)}
}
const snap=initial()
const seed=JSON.parse(snap[key]),start=beats[seed.land.cursor]
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/events.log','Source '+(source||'review #wolf')+' package '+html+' reload '+reload+'\n')
const log=(...a)=>{const s=new Date().toISOString()+' '+a.join(' ');console.log(s);appendFileSync(dir+'/events.log',s+'\n')}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
const cdp=await page.context().newCDPSession(page)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);log(e.stack)})
page.setDefaultTimeout(23000)
const wait=ms=>page.waitForTimeout(ms)
const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
const roster=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),party)
const view=()=>page.evaluate(()=>{
 const f=document.querySelector('#land-scene'),d=document.querySelector('main').dataset
 const phase=id=>document.querySelector(id)?.dataset
 const ui=window.PXUI
 // A paid receipt shares the same quest cursor as the trial prompt. Read
 // what is actually rendered, including the interval before claim appears.
 const board=ui?.isShown('ceremony_reward')?'receipt':ui?.isShown('warrant_board')?
  ui.node('warrant_post').visible?'poster':ui.node('warrant_claim').visible?'claim':
  ui.node('warrant_trial').visible?'trial':ui.node('warrant_hits').visible?'punch':undefined:undefined
 return {...d,page:window.samuraiInspect?.page,
  board,office:phase('#wolf-office')?.phase,
  mode:phase('#inspection')?.mode,pct:phase('#inspection')?.progress,
  film:f?f.dataset.scene+'-'+f.dataset.step:'',actor:document.querySelector('.film-speech:not([hidden])')?.dataset.actor,
  marks:[...document.querySelectorAll('#markers [data-act]')].map(m=>m.dataset.act)}
})
async function save(name){
 const data=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v)),keys)
 writeFileSync(dir+'/'+name+'.json',JSON.stringify(data))
 const s=JSON.parse(data[key]),l=s.land
 log('save',name,l.cursor,JSON.stringify(s.stock),l.prisonStop,l.credentials,l.prisoners,l.commendationClaim,l.commendationUse,l.wolfEvidence,l.rewards,l.wantedUntil)
 return s
}
async function shot(name,ms=0){
 if(ms)await wait(ms)
 const d=await view()
 log('shot',name,d.cursor,d.scene,d.stop,d.position,d.film,d.actor,d.page,d.board,d.office,d.mode,d.pct,d.talk,d.line,d.marks)
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:91})
 return d
}
const visible=s=>page.locator(s).first().waitFor()
const tap=async s=>{log('tap',s);await page.locator(s).first().tap()}
const marker=s=>'#markers [data-act="'+s+'"]'
async function swipe(x,y,u,v,ms){
 log('swipe',x,y,u,v,ms)
 const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]})
 await touch('touchStart',{x,y})
 try{
  for(let i=1;i<=12;i++){
   await wait(ms/12)
   await touch('touchMove',{x:x+(u-x)*i/12,y:y+(v-y)*i/12})
  }
 }finally{await touch('touchEnd')}
}
async function again(selector,name){
 if(!reload)return
 log('reload',name)
 await page.reload({timeout:120000})
 if(typeof selector==='function')await selector()
 else await visible(selector)
 await shot(name+'-reload',845)
}
async function battle(){
 const bt=page.locator('#battle'),action=k=>tapPx(page,k)
 await visible('main[data-quest="106"][data-phase="play"][data-talk=""]')
 await shot('866-map',1550)
 await tap(marker('pt-10'))
 await enemyCard(page).waitFor();await shot('867-preview',570)
 await enemyCard(page).tap()
 await pxScreen(page,'inn_warrant')
 await shot('868-warrant',2720)
 await tapPx(page,'inn-warrant')
 await page.waitForFunction(()=>window.PXUI?.isShown('road_deploy'),null,{timeout:90000})
 await shot('873-formation',700)
 if(!await page.evaluate(()=>PXUI.node('road_deploy_start').ov.act))await action('auto')
 await action('train-153')
 await pxScreen(page,'road_profile')
 for(let i=0;i<12&&((await roster()).road.hunter??1)<13;i++){
  await tapPx(page,'road_profile_go')
  if((await roster()).road.hunter===10){
   await pxScreen(page,'road_tip')
   await tapPx(page,'road_tip_ok')
  }
 }
 assert.equal((await roster()).road.hunter,13)
 await shot('883-ready',670)
 await tapPx(page,'road_profile_back')
 await pxScreen(page,'road_profile',false)
 await action('start')
 await pxScreen(page,'road_action')
 assert.equal(await page.evaluate(()=>PXUI.node('road_action_speed').vars.value),'1 ×')
 await shot('884-battle',900)
 await visible('.bt-wolf-talk[data-actor="137"]')
 await shot('885-relief',720)
 await page.locator('.bt-wolf-talk').waitFor({state:'detached'})
 await shot('886-five',462)
 await pxScreen(page,'ceremony_win')
 await page.waitForFunction(()=>PXUI.node('ceremony_win_next').visible)
 await shot('895-report',735)
 await page.touchscreen.tap(15,56)
 await bt.waitFor({state:'detached'})
 await visible(marker('源十郎缉捕'))
 await shot('896-flag',1510)
 await save('board')
}
async function boardPhase(name){
 const node={poster:'warrant_post',punch:'warrant_hits',claim:'warrant_claim',receipt:'ceremony_reward_next',trial:'warrant_trial'}[name]
 await pxScreen(page,name==='receipt'?'ceremony_reward':'warrant_board')
 await page.waitForFunction(id=>PXUI.node(id).visible,node)
 assert.equal((await view()).board,name)
}
async function pressBoard(id){
 log('tap pxui',id)
 await tapPx(page,id)
}
// Sample each step of the red seal without changing the board timer. The seal
// stays up after the last character, so count its visible children separately.
async function watchHits(){
 return page.evaluateHandle(()=>{
  const frames=[]
  document.addEventListener('pointerup',()=>{
   const t0=performance.now()
   const sample=()=>{
    const t=Math.round(performance.now()-t0)
    const node=k=>PXUI.node('warrant_'+k)
    const claim=node('claim').visible
    const marks=node('hits').visible?[0,1,2].filter(i=>{
     const hit=node('hit'+i)
     return hit.visible&&(hit._get('opacity')??1)>0
    }).length:0
    const last=frames.at(-1)
    if(last?.marks!==marks||last?.claim!==claim)frames.push({t,marks,claim})
    if(!claim&&t<4000)requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  },{capture:true,once:true})
  return frames
 })
}
async function board(){
 let hits
 if(start.kind==='battle'||start.kind==='letter'){
  await visible(marker('源十郎缉捕'))
  if(start.kind==='letter')await shot('896-flag',950)
  await tap(marker('源十郎缉捕'))
  await boardPhase('poster')
  await shot('897-wall',1270)
  hits=await watchHits()
  await pressBoard('warrant_post')
  await boardPhase('punch')
  await shot('898-punch',260)
 }
 let a
 if(start.scene!=='wolf'){
  await boardPhase('claim')
  await shot('898-claim',760)
  if(hits){
   const frames=await hits.jsonValue()
   await hits.dispose()
   log('seal frames ms',JSON.stringify(frames))
   assert.deepEqual(frames.filter(f=>f.marks&&!f.claim).map(f=>f.marks),[1,2,3])
   assert.equal(frames.at(-1).claim,true)
  }
  a=await save('claim')
  await again(()=>boardPhase('claim'),'898-claim')
  await pressBoard('warrant_claim')
 }
 if(a||seed.land.wolfPanel==='receipt'){
  await boardPhase('receipt')
  await shot('899-receipt',930)
  const b=await save('receipt')
  assert.equal(b.stock.jade,a?a.stock.jade+bountyPay.jade:seed.stock.jade)
  assert.equal(b.land.wolfPanel,'receipt')
  assert.equal(b.land.rewards.filter(id=>id===2).length,1)
  await pressBoard('ceremony_reward_prize_0')
  await pxScreen(page,'shared_prize')
  await shot('899-prize',520)
  const info=await page.evaluate(()=>{
   const tip=PXUI.rect('prize_card'),icon=PXUI.rect('ceremony_reward_prize_0')
   return {name:PXUI.node('prize_title').vars.v,count:PXUI.node('prize_count').vars.v,
    apart:tip.y+tip.h<=icon.y||tip.y>=icon.y+icon.h}
  })
  log('prize',JSON.stringify(info))
  assert.ok(info.apart)
  assert.ok(info.name.includes(String(bountyPay.jade)))
  assert.ok(info.count.includes(b.stock.jade.toLocaleString('zh-CN')))
  await pressBoard('prize_clear')
  await pxScreen(page,'shared_prize',false)
  await boardPhase('receipt')
  await shot('899-closed',480)
  assert.equal((await read()).land.wolfPanel,'receipt')
  await again(()=>boardPhase('receipt'),'899-receipt')
  const c=await read()
  assert.equal(c.stock.jade,b.stock.jade)
  assert.equal(c.land.wantedUntil,b.land.wantedUntil)
  await pressBoard('ceremony_reward_next')
 }
 await boardPhase('trial')
 await shot('900-return',990)
 const t=await save('trial')
 assert.equal(t.land.wolfPanel,undefined)
 assert.equal(t.land.rewards.filter(id=>id===2).length,1)
 await again(()=>boardPhase('trial'),'900-trial')
 await pressBoard('warrant_trial')
 await pxScreen(page,'warrant_board',false)
}
async function trial(){
 await visible('#land-scene[data-step=hearing]')
 await shot('901-hearing',1140)
 await visible('#inspection[data-mode=unroll]')
 await shot('903-scroll',1240)
 await page.touchscreen.tap(196,495)
 assert.equal((await shot('903-no-press',425)).pct,'0%')
 await swipe(193,511,193,251,532)
 assert.equal((await shot('905-open',690)).pct,'50%')
 await again('#inspection[data-mode=unroll]','905-scroll')
 assert.equal((await view()).pct,'50%')
 await page.touchscreen.tap(193,488)
 await shot('907-flame',620)
 await shot('907-scene',1090)
 await shot('908-running',730)
 await shot('909-exit',630)
 await visible('#inspection[data-mode=compare]')
 await shot('913-print',1130)
 await save('print')
 await swipe(230,298,318,339,612)
 assert.equal((await shot('914-half',470)).pct,'50%')
 await again('#inspection[data-mode=compare]','914-half')
 assert.equal((await view()).pct,'50%')
 await swipe(306,347,230,384,690)
 assert.equal((await shot('915-full',354)).pct,'100%')
 await visible('#land-scene[data-step=testimony]')
 await shot('917-testimony',1250)
 await visible('#land-scene[data-step=sentence]')
 await shot('918-stamp',399)
 await shot('919-taken',724)
 await shot('920-lockup',890)
 await shot('921-out',448)
}
async function office(){
 await visible('#wolf-office[data-phase=offer]')
 await shot('922-left',810)
 // His portrait already faces left. Sample the actual line, even if the
 // preceding voice or scene took longer than on the first capture.
 const actor='#wolf-office .film-speech[data-actor="137"] img'
 await visible(actor)
 await shot('923-right',760)
 const facing=await page.locator(actor).evaluate(img=>{
  const style=getComputedStyle(img)
  const sign=style.scale==='none'?1:parseFloat(style.scale)
  const x=style.transform==='none'?1:new DOMMatrix(style.transform).a
  return sign*x
 })
 assert.ok(facing>0,'Jinnai must face the speaker on his left')
 await visible('.wo-dismiss')
 await shot('928-card',751)
 await save('card')
 await again('.wo-dismiss','928-card')
 await tap('.wo-dismiss')
 await shot('929-star',422)
 await visible('#wolf-office[data-phase=order]')
 await shot('931-order',1110)
 await visible('.wo-home')
 await shot('933-home',1100)
 await save('home')
 await again('.wo-home','933-home')
 await tap('.wo-home')
}
async function tower(){
 if(start.title!=='重燃烽火'){
  await visible(marker('修建-22'))
  await shot('934-tower',1550)
  await save('tower')
  await tap(marker('修建-22'))
  await shot('935-works',910)
  await shot('936-works',1220)
  await shot('937-ready',3640)
 }
 await visible(marker('烽火侦察'))
 await shot('942-beacon',1300)
 await save('beacon')
 await tap(marker('烽火侦察'))
 await visible('.bd-task')
 await shot('943-monitor',1320)
 assert.ok(await page.locator('.bd-route').isHidden())
 const r=await page.locator('.bd-target').boundingBox()
 await page.touchscreen.tap(r.x+r.width/2,r.y+r.height*.53)
 await shot('945-ignored',650)
 assert.ok(await page.locator('.bd-route').isHidden())
 await tap('.bd-task')
 await visible('.bd-go')
 await shot('946-route',960)
 await tap('.bd-route .bd-close')
 await tap('.bd-table .bd-close')
 await visible(marker('烽火侦察'))
 await shot('946-back',560)
 await tap(marker('烽火侦察'))
 await tap('.bd-task')
 await shot('946-reopen',630)
 await tap('.bd-go')
}
async function arrival(){
 await visible('#land-scene[data-step=inbound]')
 await shot('947-depart',830)
 await shot('948-road',3130)
 await visible('#land-scene[data-step=arrive]')
 await shot('949-arrive',733)
 await page.waitForFunction(()=>document.querySelector('main')?.dataset.stop==='outer'&&!document.querySelector('#land-scene'))
 await shot('950-outer',1600)
 await save('outside')
}
async function prison(){
 for(let i=0;i<7;i++){
  const v=await view(),b=beats[+v.cursor]
  if(b.hall!=='blackwall'||v.page)break
  const target=prisonStops[v.stop]||b,id=v.stop||(b.transfer==='warden'?'envoy':b.transfer)
  if(id==='cell')await drag(1,target.at[1],target.at)
  if(b.transfer!=='warden'){
   await drag(0,target.at[0],target.at);if(id!=='cell')await drag(1,target.at[1],target.at)
  }
  await shot(id)
  const reached=await view(),[x,z]=reached.position.split(',').map(Number)
  if(b.transfer!=='warden'&&reached.cursor===v.cursor&&reached.stop===v.stop&&Math.hypot(x-target.at[0],z-target.at[1])>.89){
   await drag(0,target.at[0],target.at)
   await drag(1,target.at[1],target.at)
  }
  await filmUntil(w=>w.stop!==v.stop||w.cursor!==v.cursor||w.page,18000)
  await save('after-'+id)
  await shot('after-'+id,280)
  if(reload&&(id==='scan'||id==='special')){
   const prior=await read()
   await page.reload({timeout:120000})
   await page.waitForFunction(cursor=>document.querySelector('main')?.dataset.cursor===String(cursor),prior.land.cursor)
   await shot('after-'+id+'-reload',1200)
   assert.equal((await read()).land.prisonStop,prior.land.prisonStop)
  }
 }
 await merit(page)
 await shot('979-claim',800)
 const a=await save('merit')
 assert.ok(a.land.prisoners.includes(166))
 assert.equal(a.land.commendationClaim,'wolf')
 assert.ok(!a.land.commendationsUsed?.includes('wolf'))
 if(reload){
  await page.reload({timeout:120000})
  await merit(page)
  await shot('979-reload',850)
 }
 await tapPx(page,'奉书-收')
 await filmUntil(v=>v.quest==='109',26000)
 await shot('982-return',1600)
 const b=await save('flag')
 assert.equal(b.land.commendationClaim,undefined)
 assert.equal(b.land.commendationUse,undefined)
 assert.ok(!b.land.commendationsUsed?.includes('wolf'))
 assert.ok(b.land.prisoners.includes(166))
 assert.ok(!b.land.credentials)
 assert.equal(b.land.rewards.filter(id=>id===2).length,1)
}
const frames={}
async function filmUntil(test,timeout=54000){
 const limit=Date.now()+timeout
 while(Date.now()<limit){
  const v=await view()
  if(test(v))return
  const id=v.film||v.actor&&'speaker-'+v.actor||v.stop||beats[+v.cursor]?.transfer
  if(id){
   frames[id]=(frames[id]??0)+1
   await shot(id+'-'+String(frames[id]).padStart(2,'0'))
  }
  await wait(428)
 }
 throw Error('Waiting '+test+' saw '+JSON.stringify(await view()))
}
async function drag(axis,goal,at){
 const v=await view(),delta=goal-Number(v.position.split(',')[axis])
 if(Math.abs(delta)<.29)return
 const sign=Math.sign(delta),origin={x:152,y:524}
 const to={x:origin.x+(axis?0:sign*85),y:origin.y+(axis?sign*85:0)}
 const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]})
 log('drag',axis,goal,'from',v.position)
 await touch('touchStart',origin)
 try{
  await touch('touchMove',to)
  await page.waitForFunction(([axis,goal,sign,pos,stop,at])=>{
   const d=document.querySelector('main').dataset
   const [x,z]=d.position.split(',').map(Number)
   return d.cursor!==pos||d.stop!==stop||Math.hypot(x-at[0],z-at[1])<.89||sign*(goal-[x,z][axis])<.27
  },[axis,goal,sign,v.cursor,v.stop,at],{timeout:6000})
 }finally{await touch('touchEnd')}
}
const merit=page=>page.waitForFunction(()=>window.samuraiInspect?.screens.includes('quest_merit'))
try{
 await page.addInitScript(data=>{
  if(!sessionStorage.entered){
   sessionStorage.entered='1'
   for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)
  }
 },snap)
 await page.goto(pathToFileURL(html).href+'?intro=off&pxinspect=1',{timeout:120000})
 await visible('main[data-cursor]')
 if(start.id===106)await battle()
 if(start.id===106||start.index===2||start.scene==='wolf'){
  await board()
  if(!boardOnly)await trial()
 }
 if(boardOnly){
  await visible('#land-scene[data-step=hearing]')
  await shot('901-hearing',1140)
 }else{
  if(start.id===106||start.index===2||start.scene==='wolf'||seed.land.wolfOffice)await office()
  if(!seed.land.done.includes(107)||start.title==='重燃烽火')await tower()
  if(start.hall!=='blackwall'&&!seed.land.commendationClaim)await arrival()
  await prison()
 }
 assert.deepEqual(errors,[])
 log(boardOnly?'PASS board through start of hearing':'PASS through task 108 and before 109')
}catch(e){
 log(e.stack)
 await shot('failed').catch(()=>{})
 await save('last').catch(()=>{})
 throw e
}finally{await browser.close()}
