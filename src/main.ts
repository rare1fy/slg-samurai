import {doseLimit,useHerbs} from './stock-use'
import {messages} from './messages'
import {office,record} from './civic'
import {handleIndoor} from './indoor-rewards'
import {handleExpedition} from './expeditions'
import './expeditions.css'
import {handleService,peace} from './services'
import './game.css'
import './fonts/type.css'
import {loadGameFonts} from './pxui/typography'
import {examine,exercises,type Inspection} from './inspection'
import {soundEffect,mixGame} from './mix'
import {fx} from './foley'
import {breakGround,construction,payAtPad,postWork,roomWork,transfer,wingWork,wingDone} from './work-sounds'
import {cashDesk,needsCash,takeCash,inWard,wardAdmission} from './station'
import {mainGate,toStation,fromStation,walkStation,stationFrame,practiceOpen,insidePractice} from './station-floor'
import {showCashPickup} from './cash-pickup'
import {guidedSite,festivalEntry,towerDeparture,directedOffice} from './landRoute'
import {envoyReplyAt,secondRow,current,prisonTarget,onPlot,openStory,syncLand,mainQuestCount,landAct,landSceneEnd,landRoom,mayMarch,type Beat} from './land'
import './entry.css'
import './story.css'
import {scenes} from './story'
import {prepareVoice,voiceClock,voicePending} from './voice.ts'
import {paint,nextLine,watchDialogue,prepareHandoff} from './dialog'
import {slidePlayer} from './path'
import {officePose,seatedAt,backAt} from './office'
import {start, demonstration,task, free, visible,idleMinutes,workerReward,homeHandoff,collecting, finishPost, advance, order, confirmBuild, assign, collect, tick, dispatch, marches, marchDenied, train, targetPost, pickupAt,beginBeat} from './game'
import type {State,Cost} from './game'
import {posts,keys,lots,sites,home,distance} from './design'
import type {Point,Lot,Site,Scene} from './design'
import {View} from './view'
import {adjustScene,frameGate,mobile} from './engine/frame-budget'
import {stage,syncStage} from './viewport'
import {mineChapter,savedMineStop} from './case-mine'
import {newCase,openCase,syncMineProgress} from './judgment'
import {openJoin} from './join-scene'
import {opponents} from './engine/districts'
import {showBeaconDesk} from './beacon-desk'
import {showWolfWarrant} from './wolf-warrant'
import {openFirstTavern,offerHunter,claimRoadChest,chestItems} from './first-tavern'
import {encounterHints} from './feedback.js'
import {roadPay} from './battle/road-pay'
import {startWantedClock,startDefenseClock} from './field-status'
import {startFirstChapter,firstChapterNotice} from './first-chapter'
import {showWantedBoard,showExploration,showWolfBoard,wolfBoardStep} from './bounty-intro'
import {dojoEntry,dojoChangeAge,dojoChangeTime} from './dojo'
import {officeStart,recordSeat,hirePad} from './report-office'
import {playDojoBriefing} from './dojo-briefing'
import {startCampIncome,showCampIncome,scheduleArchive,finishArchive,collectArchive} from './camp-income'
import {playHorseFair} from './horse-fair'
import {roadHouse} from './road-house'
import {playWolfOffice} from './wolf-office'
import {horseCampAt,districtAt,campGate,battleStage} from './campaign'
import {autoSlot,battleSlot,validRoster,readManual,saveManual,replaceProgress} from './saves'
import {materials,tariff,leavePad,courtTime,workDuration,waiting,effects,effect,stepEffects,fraction} from './deposit'
import {migrateShot,resetShot,updateShot,shotFocus,holdsTarget} from './timeline'
import {newCampaign,arrive,develop,confirmDistrictBuild,guidedDistrictTime,production,buildings,nextPoint,zones,points,reveal,moveParty,resolvePoint,isChestOpen} from './campaign'
import {rescueAt} from './engine/rescue'
import {districtWork} from './districtStory'
import {wingTask,winWing,workWing} from './wings'
import {forces,note} from './game'
import './guide.css'
import {commandBridge,skippableRaid,triggerRaid,tickIncident,incidentOverlay,stopSounds,toggleSound} from './incident'
import {setup,markers} from './hud.js'
import {nearbyResources} from './feedback.js'
import './research.css'
import './field-actions.css'
import './shogun.css'
import './upgrade.css'
import {setStructure,setAward} from './pxui/ceremony'
import {bountyReward,defensePay,firstGift,festivalPay,mineVictoryPay,openingBattlePay,supplyPack,credit} from './quest-payout'
import {settleQuestXp,syncXpLedger} from './quest-xp'
import {handleResearch} from './research'
import {handleField} from './field-actions'
import {handleDaily} from './daily-ui'
import {handleRetainer} from './retainers'
import {buildingMenu} from './building-menu'
import {createSceneTransition} from './scene-transition'
import {createSamuraiUI} from './pxui/runtime'

const byId=(id:string)=>document.getElementById(id)!
const play=byId('play')
const marksEl=byId('markers')
const stick=byId('stick'),canvas=document.querySelector('canvas')!
setup()
function init(){
 try{return new View(canvas,voiceClock)}
 catch(error){
  const st=document.getElementById('ld-stage')
  if(st)st.textContent='需要支持 WebGL 的浏览器，请开启硬件加速'
  else byId('loading').textContent='需要支持 WebGL 的浏览器，请开启硬件加速'
  throw error
 }
}
let view:View
let entering=true
const reviewingLayout=!!(window as any).__PXUI_IN_EDITOR||new URLSearchParams(location.search).has('state')
const introMode=new URLSearchParams(location.search).get('intro')
let inBattle=false,panCity=false,shortAt=0,transitionLeft=0
const wipe=createSceneTransition(play,'wipe')
function transition(){
 if(!transitionLeft)transitionLeft=wipe.show()
}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
let demo=false,s:State=start(),page='',writable=true
let charge=0,pausedPost=false,clock=performance.now(),savedAt=0
let receiptReady=0,receiptClosed=-Infinity
let replay:State|null=null
let redrawScene=true,lastMarks='',lastStep=0
const held=new Set<string>()
let touch:{x:number,y:number,act:string,id:number,pad:boolean}|null=null,drag:Point|null=null
const slot=()=>autoSlot(demo)
const sendChat=messages(()=>s,()=>page==='记录')
// Only an action the player cannot finish should interrupt the HUD.
function toast(message:string){if(message)px.notify(message)}

// The single-file build inlines these imports. On the web, load a scene
// only after its controller has suspended the previous input and clock.
function resumeAfterLoadError(error:unknown){
 console.warn('场景资源加载失败',error)
 inBattle=false;clock=performance.now();stopInput()
 toast('场景加载失败，请检查网络后重试')
}
function openBattle(...args:Parameters<typeof import('./battle').openBattle>){
 void import('./battle').then(m=>m.openBattle(...args),resumeAfterLoadError)
}
function openLandScene(...args:Parameters<typeof import('./land-scenes').openLandScene>){
 void import('./land-scenes').then(m=>m.openLandScene(...args),resumeAfterLoadError)
}
function save(){
 if(entering||replay||reviewingLayout)return
 s.saved=Date.now()
 try{localStorage.setItem(slot(),JSON.stringify(s))}
 catch{if(writable)toast('本次进度无法写入本地存档');writable=false}
}
function load(){
 try{
  const raw=localStorage.getItem(slot())
  if(raw){
   const data=JSON.parse(raw) as State
   if(data.step>=0&&data.step<=mainQuestCount&&data.scene in view.root&&data.stock&&data.levels&&data.pos?.length===2){
    if(!data.campaign){
     const old={...data}
     Object.assign(data,start(),old)
     data.stock.iron??=0
     // An older slot never budgeted for the new material stations.
     if(data.step<32){
      data.stock.food=Math.max(data.stock.food,500)
      data.stock.wood=Math.max(data.stock.wood,data.step>20?320:50)
      data.stock.coin=Math.max(data.stock.coin,500)
     }
     resetShot(data)
    }
    if(data.deposit)leavePad(data.deposit,.16)
    if(data.wingDeposit)leavePad(data.wingDeposit,.16)
    // Move only an untouched pre-layout spawn. Active routes retain their coordinates.
    const c=data.campaign
    if(!c.moving&&!c.won.length)c.party=newCampaign().party
    migrateShot(data)
    const seconds=clamp((Date.now()-data.saved)/1000,0,idleMinutes(data)*60),prev=data.step
    if(!data.dialogue&&!data.incident)tick(data,seconds,true)
    if(!visible(data).town&&!homeHandoff(data))data.scene='prison'
    if(prev!==data.step&&scenes[data.step])beginBeat(data,String(data.step))
    return data
   }
  }
 }catch{toast('未读到存档，已创建新进度')}
 return demo?demonstration():start()
}
function stopInput(){
 held.clear();panCity=false;touch=null;drag=null;stick.hidden=true;charge=0
}
const px=createSamuraiUI(play,byId('pxui') as HTMLCanvasElement,{
 state:()=>s,demo:()=>demo,page:()=>page,send:text=>{sendChat(text);save()},
 ready:()=>!entering&&!inBattle&&!s.office&&!s.dialogue&&!s.incident&&!transitionLeft&&performance.now()>=receiptReady,
 act:id=>{
  if(page==='clover'&&id==='关'){fx('uiBack');close(true);return}
  if(!page&&id!=='音效')fx('uiTap')
  act(id)
 }
})
const nameHoldMs=3000,nameFadeMs=200
let namesUntil=0,selectedBuilding=''
function pendingDistrict(id:string){
 return id.startsWith('b-')&&s.campaign.ready?.includes(Number(id.slice(2)))
}
function selectBuilding(id:string){
 if(pendingDistrict(id)){
  view.cityAim(districtAt(s,Number(id.slice(2))),.95);return
 }
 if(s.order?.left===0&&id==='l-'+s.order.lot){
  view.cityAim(lots[s.order.lot].at,1.06);return
 }
 const menu=buildingMenu(s,id)
 if(!menu){fx('uiDeny');toast('请先完成当前任务');return}
 stopInput();close()
 view.cityAim(menu.at,id.startsWith('b-')?.95:1.06)
 namesUntil=0;selectedBuilding=id;page='clover';px.notify('')
 px.select(menu)
 fx('uiOpen')
}
let prevSheetPage=''
function softClose(animate=false){
 if(receiptReady)receiptClosed=performance.now()
 receiptReady=0
 prevSheetPage=page
 px.dismiss(animate&&page==='clover')
 if(s.land?.heldDispatch!==undefined&&page==='staff-'+s.land.heldDispatch)delete s.land.heldDispatch
 if(page==='staff-farm'&&s.farmDispatchOpen){
  delete s.farmDispatchOpen
  s.produceAt=s.clock+2.6;s.harvestAt=s.produceAt+.68
 }
 if(page==='clover')selectedBuilding=''
 page=''
}
function close(animate=false){
 softClose(animate)
 prevSheetPage=''
}
function showReceipt(pay:Cost,go='关'){
 presentGamePanel('回报',setAward(pay,go))
}
function finishedStructure(id:string,name:string,level:number){
 // Keep guided construction on the map. Its next beat may already own the screen.
 if(page||s.dialogue||s.incident||!free(s)||s.land?.active||s.scene!=='city'||transitionLeft)return
 presentGamePanel('营造回执',setStructure(id,name,level))
}
function show(id:string){
 if(id.startsWith('pt-')){
  const i=Number(id.slice(3))
  if(s.campaign.moving||!mayMarch(s,i))return
  if(isChestOpen(s.campaign,i)){act('进军-'+i);return}
  stopInput();page=id;px.target(i,view);fx('map');return
 }
 if(id==='邮件'){s.read=true;office(s).mail=0}
 if(id==='记录')office(s).unread=0
 presentGamePanel(id)
}
function presentGamePanel(id:string,model=''){
 if(!px.open(id,model))return false
 stopInput()
 const previous=prevSheetPage||page
 page=id
 receiptReady=/^(回报|入库单-)/.test(id)?Math.max(performance.now()+250,receiptClosed+500):0
 if(id==='回报'||id==='营造回执')px.notify('')
 else if(id.startsWith('奉书-')){px.notify('');fx('decree')}
 else if(id==='奉行令'&&current(s)?.title==='奉行所急报')fx('interphone')
 else if(/^(任务簿|奉行令|记录|邮件|职人名册|战报|缉捕|人相书)/.test(id))fx('page')
 else if(/^(zone|pt-|s-|搜索|攻城)/.test(id))fx('map')
 else if(id==='编队')fx('cardSet')
 else if(!(/^(背包|囊-)/.test(id)&&/^(背包|囊-)/.test(previous)))fx('uiOpen')
 return true
}
// Picking a task, returning from a building and reopening a save must frame
// the same landmark. A hall's local coordinates never belong on the town map.
function aimLandSite(b:Beat){
 if(b.hall||b.kind==='post'){view.cityAim(lots.prison.at,.94);return}
 if(b.kind==='camp'){view.cityAim(horseCampAt[0],.86);return}
 const site=b.kind==='battle'?points[nextPoint(s.campaign)]?.at:
  (b.kind==='build'||b.kind==='assign'||b.kind==='second')&&b.index!==undefined?districtAt(s,b.index):
  b.scene==='return'?districtAt(s,22):b.at
 const at=site??b.at??(b.scene==='ranch'?campGate:b.scene==='rescue'?points[9].at:b.scene==='cart'?points[11].at:lots.prison.at)
 view.cityAim(at,b.kind==='explore'?1.18:b.kind==='battle'?.86:.98)
}
function aimTown(){
 const q=task(s)
 if(homeHandoff(s)){view.cityAim(lots.castle.at,1.14);return}
 const visit=current(s)
 if(!s.dialogue&&directedOffice(visit)){view.cityAim(lots.prison.at,visit?.scene==='rescue'?.96:.9);return}
 if(q.action==='land-case'){
  // Keep the tower and its court gate together, clear of the side menus.
  const [x,z]=lots.castle.at
  view.cityAim([x,z+(lots.prison.at[1]-z)*.32])
 }else if(visit&&!s.dialogue)aimLandSite(visit)
 else view.cityAim(lots[q.where as Lot]?.at??lots.castle.at)
}
function scene(kind:Scene){
 // The old free-play shortcut is shared by the profile, events and AFK
 // screens. A story save must never open the sandbox's duplicate halls.
 if(kind==='wing'&&s.land)kind='prison'
 if(s.wingDeposit)leavePad(s.wingDeposit,.16)
 leavePad(s.deposit,.16)
 if(kind==='world'&&!visible(s).world||kind==='city'&&!visible(s).town||kind==='wing'&&!free(s)){
  fx('uiDeny');toast('请先完成当前任务');return
 }
 const prev=s.scene
 if(prev!==kind&&s.land){
  // Record a deliberate detour to town or into the station independently of automatic handoffs.
  const b=current(s)
  if(kind==='city'&&(prev==='room'&&s.land.hall!=='blackwall'||prev==='prison')&&b?.kind==='hall'){
   s.land.townVisit=s.land.cursor
  }else if(kind==='prison'||kind==='room')delete s.land.townVisit
  if(kind==='prison'&&prev==='city'&&b&&!b.hall&&b.kind!=='post'){
   s.land.stationVisit=s.land.cursor
  }else if(kind!=='prison')delete s.land.stationVisit
  if(kind==='world'&&prev==='city'&&b&&!b.hall&&b.kind!=='post'){
   s.land.worldVisit=s.land.cursor
  }else if(kind!=='world')delete s.land.worldVisit
 }
 if(prev!==kind){
  fx(kind==='city'||kind==='world'?'map':'uiOpen')
  // Never cover a continuous walk between two rooms of the same station.
  if(!inBattle&&!entering&&(prev==='world'||kind==='world'||prev==='city'||kind==='city')){
   transition()
  }
 }
 stopInput();close();namesUntil=0;s.scene=kind;pausedPost=false;s.workTime=0
 if(kind==='city'){
  aimTown()
  if(s.step===16)cue('mill')
  if(s.step===18)cue('rebuild')
  if(s.step===32&&!s.bridgeEntry&&!s.incident?.bridge)cue('farm')
 }
 if(kind==='prison'&&prev==='city'){
  delete s.homeAt
  // The first farm hire enters from town along the lobby centre line.
  // Restoring a position inside the hall must not replay this arrival.
  if(s.step===34&&!s.progress)s.pos=[...posts.lobby.gate]
  else if(free(s)&&current(s)?.kind!=='post')s.pos=[...mainGate]
  if(s.step===17)cue('release')
  if(s.step===21&&!s.seen.includes('21'))cue('21') // legacy save at the entry
 }
 if(kind==='wing'){
  if(prev==='prison')s.wingPos=fromStation(s.pos,'practice')
  else if(prev!=='wing')s.wingPos=[0,4]
  s.pos=toStation(s.wingPos,'practice')
  if(insidePractice(s.pos))wingEvent()
 }
 if(prev!==kind)save()
}
// These lines now play over the siege. Keep their story receipts for old
// saves and the journal, but never open a second dialogue over the city.
function markDefense(victory:boolean){
 for(const id of victory?['panic','routed']:['alarm','allies']){
  if(!s.seen.includes(id))s.seen.push(id)
 }
}
function restoreDefense(){
 const stop=current(s)?.scene
 if(stop!=='heir'&&stop!=='escort')return
 if(['alarm','allies','panic','routed'].includes(s.dialogue)){
  s.dialogue='';s.line=0;resetShot(s)
 }
 const land=s.land!
 if(stop==='escort'||land.rallied||land.defended)markDefense(false)
 if(stop==='escort'){markDefense(true);return}
 // The report writes the battle save before the player confirms it. If
 // the page closed there, continue at the retreat without another payout.
 if(land.rallied&&!land.defended){
  try{
   const roster=JSON.parse(localStorage.getItem(battleSlot())||'null')
   if(validRoster(roster)&&roster.wins.includes(0))land.defended=true
  }catch{/* Without a readable win record keep the current formation. */}
 }
}
let skipSupplyConfirm=false
function refreshSlot(next?:State){
 skipSupplyConfirm=false
 stopInput();close();pausedPost=false
 shortAt=0;clock=performance.now();px.notify('')
 effects.length=0;transitionLeft=0;wipe.hide()
 // A manual save resumes at its original game time, without offline income.
 s=next??load()
 if(s.step===30&&s.deposit.id==='30-0-shop')s.deposit.id='30-0-bench'
 if(next)migrateShot(s)
 s.trial??=newCase()
 syncMineProgress(s)
 if(!demo&&s.step>=32&&s.step<=38&&(s.bridgeEntry||s.seen.includes('shortage')||s.step>32)&&
   !s.trial.chapterPaid&&['inspect','judge','pledge'].includes(s.trial.phase))startFirstChapter(s.trial)
 presented=pending=-1;arrivalDelay=0
 if(!demo){
  openStory(s);syncLand(s);restoreDefense();startCampIncome(s);finishArchive(s)
  // Legacy snapshots may have closed the chapter before deadlines were saved.
  const l=s.land
  if(l?.active){
   if(l.done.includes(80))startWantedClock(s)
   else if(!l.defensePaid&&!l.done.includes(64)&&(s.trial.done||s.trial.mineStop==='chapter'||s.trial.mineStop==='rebuildPlan'||s.trial.mineStop==='town'||s.trial.mineStop==='wreck'||['recruit','assign','collect'].includes(s.trial.phase)))startDefenseClock(s.trial)
  }
 }
 syncXpLedger(s,demo);settleQuestXp(s,demo)
 // Preserve paid materials, accepted testimony and the room on a legacy
 // east-west desk save. Move only the old footprints, once.
 if(s.scene==='room'&&s.land?.hall==='office'&&!s.land.officeRows){
  const i=current(s)?.id
  if(i===59&&distance(s.wingPos,[0,3])<.9&&(s.deposit.phase||s.deposit.dwell||Object.values(s.deposit.paid).some(Boolean)))s.wingPos=[...officeStart]
  if((i===60&&s.workTime)||s.dialogue==='petition')s.wingPos=[...recordSeat]
  else if(i===61||i===62)s.wingPos=distance(s.wingPos,[i===61?-5:5,0])<.9?hirePad(i-61):[0,3.84]
  if(i===60&&!s.workTime&&s.wingPos[0]>1&&s.wingPos[0]<3.2&&s.wingPos[1]<3.4)s.wingPos=[...officeStart]
  s.land.officeRows=true
 }
 prepareHandoff(s)
 if(s.scene==='city'){
  // Release and repairs already point to the next destination in the
  // quest list. A restored conversation still belongs at the sawmill.
  if(s.dialogue==='17'||s.dialogue==='21')view.cityAim(scenes[s.dialogue].look)
  else aimTown()
 }
 if(s.incident?.rescue)view.cityAim(rescueAt,.56)
 if(s.scene==='wing'&&s.land){
  // The deprecated entrance overwrote wingPos. The last station position,
  // paid materials and recurring income were stored separately.
  s.scene='prison'
  s.workTime=0
  if(s.land.hall!=='blackwall')s.wingPos=fromStation(s.pos,stationFrame(s))
  if(s.dialogue&&/^(clinic|dojo|range|stable)_/.test(s.dialogue)){s.dialogue='';s.line=0;s.phase='talk';s.beatTime=s.lineTime=0}
 }
 if(s.scene==='wing'&&!s.dialogue&&insidePractice(toStation(s.wingPos,'practice')))wingEvent()
 if(s.bridgeEntry==='progress')show('任务簿')
 if(!s.dialogue&&!current(s)&&workerReward(s)===2)show('招工')
 if(s.land?.heldDispatch!==undefined&&s.scene==='city'){
  const i=s.land.heldDispatch
  const at=!s.land.active?undefined:i===13&&!s.land.herdPending?undefined:typeof i==='number'?s.campaign.workers.includes(i)&&s.campaign.levels[i]&&buildings[i]&&districtAt(s,i):s.land.seconds.includes(i)&&lots[i]?.at
  if(at){view.cityAim(at,.95);show('staff-'+i)}
  else delete s.land.heldDispatch
 }
 if(s.land?.workerCard!==undefined&&s.scene==='prison'&&s.land.workerCard<workerReward(s))show('库管-'+s.land.workerCard)
 if(s.farmDispatchOpen&&s.step===36&&s.assigned.farm&&s.produceAt!==undefined)show('staff-farm')
 lastStep=s.step
 if(!next)save()
}
function objective(){return targetPost(s)}
function finishRaid(){
 if(replay){stopSounds();stopInput();s=replay;replay=null;return}
 if(s.incident?.rescue){
  delete s.incident;stopSounds();stopInput();s.artisans++;note(s,'已救下营造匠师三桥绢，工匠 +1')
  view.cityAim(rescueAt,.89);cue('b4-3');save();return
 }
 if(s.incident?.bridge){
  delete s.incident;stopSounds();stopInput();s.hero++
  note(s,'桥头误会已解，黑濑重信加入，武艺 +1')
  s.scene='city';aimTown();cue('32');save();return
 }
 delete s.incident;s.pos=[0,21.68];stopSounds();stopInput();transition();cue('2');save()
}
function cue(key:string,firstLine=0){
 if(s.dialogue||!scenes[key]||s.seen.includes(key))return
 stopInput();close();px.notify('')
 beginBeat(s,key);s.line=firstLine;resetShot(s)
 // At the bridge-to-gate cut, the regular paint() below starts the voice
 // in this same frame, after the renderer has submitted the new view.
 if(key!=='32')paint(s,0,s.phase!=='enter'&&!transitionLeft)
}
function line(skip=false){
 if(transitionLeft>0&&!skip)return
 const oldLine=s.line
 if(s.phase==='enter'){
  if(!skip)return
  paint(s,0,true,false)
 }
 const cutaway=holdsTarget(s.dialogue)?shotFocus(s):null
 const done=nextLine(s,skip)
 if(done&&cutaway)s.returnPan={from:cutaway,time:0}
 if(s.line!==oldLine)s.lineTime=0
 if(done){s.phase='talk';s.lineTime=0;s.beatTime=0}
 // The first four lines close the lobby task. The second exchange
 // starts once the guard has taken the suspect to the holding cell.
 if(s.step===5&&(done==='6'||s.dialogue==='6'&&oldLine===3&&s.line===4)){
  complete(finishPost(s,'lobby'))
 }
 if(done&&homeHandoff(s)){
  s.homeAt=s.clock+(s.step===17?.5:0)
  aimTown()
 }
 if((done==='11'&&s.step===10||done==='14'&&s.step===13)&&s.leg===1){
  fx('seal');complete(finishPost(s,'court'))
 }
 if(done==='0'&&s.step===0)s.approach={time:0,travel:0}
 if(done==='15'&&s.pipeRun){
  s.pos=[...posts.cell.gate]
  delete s.pipeRun
 }
 if(done==='workers'&&workerReward(s)===2)show('招工')
 if(done==='shortage'){
  startFirstChapter(s.trial??=newCase())
  s.bridgeEntry='progress';show('任务簿')
 }
 if(done==='surrender'){
  s.incident={rescue:true,time:0,from:[...points[19].at]}
  view.cityAim(rescueAt,.56)
 }
 if(done==='32'&&s.scene==='city')cue('farm')
 if(done==='mill'||done==='farm')view.cityAim(lots[done].at)
 if(done&&s.scene==='wing')wingEvent()
 if(done==='38')hearing()
 if(done&&s.scene==='city'&&free(s)&&!current(s)&&/^[ab]\d+-\d+$/.test(done)){
  const n=nextPoint(s.campaign)
  if(n>=0)view.cityAim(points[n].at,.91)
  else if(districtWork(s.campaign)>=0)focusCampaign()
 }
 // The second hearing ends on the same pad as the workshop pickup.
 if(done==='workers'||done==='14')pausedPost=false
 view?.syncDots(s.phase!=='enter'&&!transitionLeft&&s.dialogue?scenes[s.dialogue]?.lines[s.line]?.[0]??'':'')
 save()
}
watchDialogue(line)
function wingEvent(){
 const w=s.wings
 if(s.dialogue||s.scene!=='wing')return
 const q=wingTask(w)
 if(q?.site&&s.owned.includes(q.site))winWing(w,q.site)
 while(w.events.length&&!s.dialogue)cue(w.events.shift()!)
}
// Each change of objective gets one camera hand-off. Reopening a menu or leaving
// a hall does not move the player back, and closing a letter never consumes it.
let presented=-1,pending=-1,delay=0
function landFocus(b:Beat){
 if(b.before==='recover'&&inWard(s))return
 if(b.kind==='camp'){view.cityAim(horseCampAt[0],.86);return}
 if(b.kind==='post'){
  if(s.scene!=='prison'){
   // scene() saves on entry. Store the arrival point before that save, never
   // on a restored inside visit where the player has already walked away.
   const hiring=b.id===52||b.id===74||b.id===89||b.id===110
   if(hiring)s.pos=[.22,b.id===110?posts.claim.gate[1]:12.78]
   scene('prison')
   if(b.id===58){s.pos=[2.54,18.73];transition();save()}
   if(hiring)transition()
  }
  return
 }
 if(b.hall){
  if(s.scene!=='room'||s.land!.hall!==b.hall){
   const resumed=s.land!.hall===b.hall
   const visiting=resumed&&s.scene==='city'&&s.land!.townVisit===s.land!.cursor
   const within=b.hall!=='blackwall'&&(s.scene==='prison'||s.scene==='room'&&s.land!.hall!=='blackwall')
   const previous=s.scene==='prison'?s.pos:toStation(s.wingPos,stationFrame(s))
   s.land!.hall=b.hall
   if(within){
    stopInput()
    s.scene='room';s.workTime=0
   }else scene('room')
   if(visiting){
    // Keep the player's position, partial deposits and the route to the pad.
    s.pos=toStation(s.wingPos,stationFrame(s))
    save();return
   }
   if(onPlot(s)){
    if(!resumed||!s.land!.annexMap)s.wingPos=b.hall==='east'&&b.id===44?[2.54,20.04]:[...mainGate]
    s.land!.annexMap=true
   }else if(b.hall==='blackwall'){
    if(!resumed)s.wingPos=[0,b.transfer==='scan'?15:b.transfer==='gate'?5.4:b.transfer==='cell'?.8:-12.8]
    s.escorting=b.transfer!=='warden'
   }else if(b.hall==='dojo'){if(!resumed)s.wingPos=[...dojoEntry]}
   else if(b.hall==='office'&&b.id>=59&&b.id<=62){
    if(!resumed)s.wingPos=fromStation(mainGate,'office')
    s.land!.officeRows=true
   }else if(b.transfer==='report'){if(!resumed)s.wingPos=[0,4.7]}
   else if(b.id===103){if(!resumed){s.wingPos=[-1.13,4.68];s.land!.clinicAt=s.clock}}
   else if(!resumed)s.wingPos=fromStation(mainGate,stationFrame(s))
   if(within){
    s.wingPos=fromStation(previous,stationFrame(s))
    s.pos=[...previous]
   }else{
    if(b.hall!=='blackwall')s.pos=toStation(s.wingPos,stationFrame(s))
    transition()
   }
   save()
   if(b.id===44&&!s.seen.includes('plot44'))cue('east')
  }
  return
 }
 if(s.scene!=='city')scene('city')
 if(b.kind==='battle'&&s.campaign.opened<=2)startWantedClock(s)
 aimLandSite(b)
}
function officeAfterWolf(){
 stopInput();close();inBattle=true;px.notify('')
 // The conversation takes place at the real station desk. Keep the
 // overworld save and the party where the player left them.
 view.draw({...s,scene:'prison',pos:[0,19]},0,false)
 playWolfOffice(play,view,()=>{
  delete s.land!.wolfOffice
  delete s.land!.wolfVisit
  inBattle=false;clock=performance.now();stopInput()
  transition();save()
 },s.land!.wolfVisit,visit=>{s.land!.wolfVisit=visit;save()})
}
function wolfBoard(){
 if(inBattle||!wolfBoardStep(current(s)))return
 startWantedClock(s)
 stopInput();close();inBattle=true;px.notify('');save()
 showWolfBoard(px.warrantDisplay,s,save,()=>{
  inBattle=false;clock=performance.now();lastStep=s.step
  const b=current(s)
  if(b)landGuide(b,true)
 },demo)
}
function tavern(part:'host'|'staff'|'draw'){
 if(inBattle)return
 stopInput();close();inBattle=true;px.notify('');save()
 openFirstTavern(px.innDisplay,s,demo,part,msg=>{
  inBattle=false;clock=performance.now();lastStep=s.step
  if(!s.land?.firstTavern){pending=presented=-1}
  else if(s.land.firstTavern==='back'){pending=presented=s.land.cursor;delay=0}
  stopInput();complete(msg);save()
 })
}
async function openFestival(intro=false){
 const cursor=s.land!.cursor
 stopInput();close();inBattle=true;px.notify('');save()
 // Acquire the nested challenge before starting the fair. Network failures
 // must never go through the score callback or consume an attempt.
 const stage=await import('./land-scenes').catch(resumeAfterLoadError)
 if(!stage)return
 playHorseFair(play,s,demo,()=>{
  inBattle=false;clock=performance.now();stopInput()
  if(intro&&s.land?.cursor===cursor&&festivalEntry(current(s))){
   landAct(s,cursor);lastStep=s.step
  }
  save()
 },finish=>{
  stage.openLandScene(play,'ranch',result=>finish(Number(result)||0),{archery:true,chase:px.chaseDisplay,verified:0,record:()=>{}})
 },px.fairDisplay,save)
}
function landGuide(b:Beat,fromBoard=false){
 if(inBattle||s.campaign.moving)return
 if(festivalEntry(b)){openFestival(true);return}
 const resumeCase=b.scene==='wolf'&&(s.land?.wolfPanel==='hearing'||s.land?.wolfPanel==='checking'||!!s.land?.wolfEvidence)
 if(!fromBoard&&!resumeCase&&wolfBoardStep(b)){
  if(wolfBoardStep(b)==='poster'){view.cityAim(s.campaign.party,.85);return}
  wolfBoard();return
 }
 if(!b.scene||!['heir','escort','receipt','receiptWolf'].includes(b.scene))landFocus(b)
 if(b.kind==='case'){hearing();return}
 if(b.kind==='letter'&&((b.actor===170&&!b.id)||b.before==='pasture'||b.before==='roadblock'||(b.id===64||b.id===108)&&b.hall==='office')){
  complete(landAct(s,s.land!.cursor));save();return
 }
 if(b.kind==='post'){indicate();return}
 if(b.kind==='hall'){
  pausedPost=false
  if(s.scene==='room'&&s.land?.hall===b.hall){
   const target=prisonTarget(s,b).at
   const at=needsCash(s,b)?cashDesk:target&&toStation(target,stationFrame(s))
   if(at)view.showObjective(s,at)
  }
  return
 }
 if(b.scene==='rescue'){
  complete(landSceneEnd(s,'rescue','saved'));save();return
 }
 if(b.kind==='scene'){
  const id=b.scene!
  const fromOffice=id==='heir'&&s.scene==='room'&&s.land?.hall==='office'
  if(fromOffice)view.cityAim(buildings[6].at,.96)
  stopInput();close();inBattle=true;px.notify('');save()
  const town=['heir','escort','return','receipt','receiptWolf','cart'].includes(id)?()=>view.cityForOpening(s):undefined
  openLandScene(play,id,(result,rioterIds)=>{
   if(current(s)!==b)return
   inBattle=false;redrawScene=true;clock=performance.now()
   if(id==='heir'){markDefense(false);markDefense(true)}
   const message=landSceneEnd(s,id,result,rioterIds)
   if(id==='wolf'&&message){s.land!.wolfOffice=true;save();officeAfterWolf();return}
   if(s.escorting)transition()
   complete(message);save()
  },{town,onAlarmEnd:fromOffice&&!s.land!.defended?()=>{
   // Commit the move when the street alarm has actually finished.
   if(current(s)!==b)return
   s.scene='city';save()
  }:undefined,chase:id==='ranch'?px.chaseDisplay:undefined,paid:s.land!.defensePaid,display:px.mineDisplay,panel:s.land!.defensePanel,chapter:panel=>{
   if(current(s)!==b||id!=='escort')return
   const l=s.land!
   if(panel==='receipt'&&!l.defensePaid){credit(s,defensePay);l.defensePaid=true;fx('collect')}
   if(l.defensePanel===panel)return
   if(panel)l.defensePanel=panel
   else delete l.defensePanel
   save()
  },siege:s.land!.defended?'victory':undefined,verified:s.land!.wolfEvidence??0,
   checking:s.land!.wolfPanel==='checking',marks:s.land!.wolfMarks??0,
   note:mask=>{s.land!.wolfPanel='checking';s.land!.wolfMarks=mask;save()},
   record:n=>{s.land!.wolfEvidence=n;delete s.land!.wolfMarks;save()}})
  return
 }
 if(b.kind==='upgrade'||b.kind==='second'&&b.lot){selectBuilding('l-'+b.lot);return}
 if(b.kind==='battle'||b.kind==='flag'||b.title==='重燃烽火')return
 if((b.kind==='explore'||b.kind==='bounty')&&b.index!<=3){
  const cursor=s.land!.cursor
  const advanceMap=()=>{landAct(s,cursor);lastStep=s.step;save()}
  if(b.kind==='bounty'&&b.before==='recover'){
   stopInput();close();inBattle=true;px.notify('');save()
   offerHunter(px.innDisplay,()=>{
    inBattle=false;clock=performance.now();advanceMap()
    if(s.land!.cursor===cursor||!s.land!.members.includes(153))presented=pending=-1
   });return
  }
  if(b.index===3||b.kind==='explore'&&b.index!==1||b.kind==='bounty'&&s.land!.bounties.includes(b.index!)){
   advanceMap();return
  }
  startWantedClock(s)
  stopInput();close();inBattle=true;px.notify('');save()
  const after=()=>{inBattle=false;clock=performance.now();advanceMap()}
  if(b.kind==='explore')showWantedBoard(px.warrantDisplay,s,after)
  else showExploration(px.warrantDisplay,s,b.index!,after)
  return
 }
 if(b.kind==='reward'&&b.index===1){tavern('host');return}
 if(b.kind==='letter'&&b.index===1){landAct(s,s.land!.cursor);save();return}
 if(b.kind==='summon'){selectBuilding('b-21');return}
 if(guidedSite(b)||b.kind==='assign'&&(b.id===84||b.id>=90&&b.id<=92))return
 if(b.kind==='camp')return
 if(['assign','build','second'].includes(b.kind)){selectBuilding('b-'+b.index);return}
 show('奉行令')
}
function presentLand(dt:number){
 const b=current(s)
 if(!b||page||s.dialogue||s.incident||transitionLeft||s.campaign.moving||inBattle)return
 if(view.encounter.enteringTower(s))return
 // Speak over the registration desk only after the second receipt closes.
 // A save already in town or between the two assignments stays there.
 if(s.scene==='prison'&&b.id===111&&b.index===13&&!s.seen.includes('sendRiders')){
  cue('sendRiders');save();return
 }
 if((b.id===53&&s.seen.includes('sendKeepers')||b.id===75||b.id===90||b.id===111)&&(s.scene==='prison'||inWard(s)))return
 if(s.land?.briefing){
  if(!s.seen.includes('dojoOpen')){cue('dojoOpen');save();return}
  stopInput();close();inBattle=true;px.notify('');save()
  // A cold resume can reach the briefing before the first indoor draw.
  view.draw(s,0,false)
  const ambient={...s}
  playDojoBriefing(play,px.briefingDisplay,()=>{
   delete s.land!.briefing;inBattle=false;clock=performance.now();stopInput();save()
  },view,(time,dt)=>{
   // The procession behind the gate keeps walking. This visual clock
   // must not award extra cash or advance the player's quest.
   ambient.idle=(s.idle+time)%8
   ambient.clock=s.clock+time
   view.jail(ambient,ambient.clock,dt,false)
  })
  return
 }
 if(b.id===108&&b.transfer==='report'&&s.land?.credentials&&s.land.prisoners.includes(166)){
  // The hand-off was shown during the return trip. Consume the same receipt
  // once, without staging a second walk to another office.
  s.scene='room';s.land.hall='office'
  landRoom(s,b)
  const message=landAct(s,s.land.cursor)
  scene('city');complete(message);save();return
 }
 if(s.land?.wolfOffice){officeAfterWolf();return}
 if(s.land?.herdPending){
  if(!view.herding)view.startHerd(s,()=>{delete s.land!.herdPending;startCampIncome(s);save()})
  return
 }
 if(b.id===98&&onPlot(s)||b.id===106&&inWard(s)||b.id===117&&s.scene==='room'&&s.land?.hall==='dojo'&&s.seen.includes('advance'))return
 if(inWard(s)&&wardAdmission(s))return
 if(s.land?.commendationClaim){show('奉书-领');return}
 const cursor=s.land!.cursor
 if(presented===cursor)return
 if(s.scene==='city'&&s.land?.townVisit===cursor&&b.kind==='hall'&&b.hall!=='blackwall'){
  presented=pending=cursor;delay=0;return
 }
 if(s.scene==='prison'&&s.land?.stationVisit===cursor&&!b.hall&&b.kind!=='post'){
  presented=pending=cursor;delay=0;return
 }
 if(s.scene==='world'&&s.land?.worldVisit===cursor&&!b.hall&&b.kind!=='post'){
  presented=pending=cursor;delay=0;return
 }
 // A victory is saved before the cart rolls in. Older saves still have
 // the pre-battle 'gifts' marker here. Resume the cart, never the reward.
 // Exiting court or cancelling a battle does not enter the repair phase.
 if(b.kind==='case'&&s.trial&&!s.trial.done&&(s.trial.phase==='scout'||s.trial.phase==='repair'||savedMineStop(s.trial)||s.trial.phase==='inspect'&&(s.trial.page!==undefined||s.trial.evidence>0)||s.trial.phase==='judge'||s.trial.phase==='pledge')){
  presented=pending=cursor;delay=0;hearing();return
 }
 if(towerDeparture(b)){
  // The green plot is a real stopping point. Restore it on reload as well.
  pending=presented=cursor;delay=charge=0;pausedPost=false
  if(s.scene!=='city')scene('city')
  view.cityAim(s.campaign.party,1.22)
  return
 }
 if(s.land?.firstTavern){
  // A restored landlord or card must leave the camera at the inn until the
  // player closes the last panel. Defer the new objective to that moment.
  view.cityAim(buildings[21].at,.98)
  presented=cursor;tavern('draw');return
 }
 if(b.id===117&&s.scene==='room'&&s.land?.hall==='dojo'&&dojoChangeAge(s)<.6)return
 if(b.before&&!s.seen.includes(b.before)&&scenes[b.before]){
  // The speaker is still at the location where the last action finished.
  // Do not change rooms until the player has read the response.
  if(b.before==='drill'){scene('prison');s.pos=[1.51,30.68];transition()}
  if(['repairs','alliance'].includes(b.before)&&s.scene!=='city')scene('city')
  cue(b.before);save();return
 }
 if((b.id===102||b.id===112)&&!s.land!.commendationsUsed?.includes(b.id===102?'heir':'wolf')){
  s.land!.commendationUse=b.id===102?'heir':'wolf'
  save();show('奉书-用');return
 }
 if(pending!==cursor){
  const officeSettle=b.scene==='heir'&&s.land?.hall==='office'&&s.scene==='room'&&s.clock-(s.land.clerkAt?.[1]??-Infinity)<1.2
  pending=cursor;delay=festivalEntry(b)?0:officeSettle?1.15:b.delay??(['letter','bounty','flag','summon'].includes(b.kind)?.58:0);charge=0;pausedPost=false
  if(wolfBoardStep(b))view.cityAim(s.campaign.party,.85)
  else if(directedOffice(b)&&s.scene==='city')aimTown()
  else if(b.scene==='rescue')view.cityAim(lots.prison.at,.96)
  else if(b.kind!=='case'&&(!b.scene||!['heir','escort','receipt','receiptWolf'].includes(b.scene)))landFocus(b)
  save()
 }
 if(delay>0){delay-=dt;return}
 presented=cursor
 if(b.scene!=='rescue'&&!festivalEntry(b)&&['scene','letter','explore','reward','bounty'].includes(b.kind))landGuide(b)
}
// The quest cursor stays at this stop until the player finishes the close-up.
function handsOn(id:Inspection,done?:()=>void){
 stopInput();close();px.notify('')
 inBattle=true
 const resume=()=>{inBattle=false;clock=performance.now();stopInput()}
 if(done){
  save()
  examine(play,id,()=>{resume();done()})
 }else{
  const back=()=>{resume();show('亲手查验')}
  examine(play,id,back,back)
 }
}
// Pads and old saves use local coordinates. Movement and fee pickups
// always use the same floor, even when the objective is in a different bay.
function walkInterior(dx:number,dz:number){
 const h=stationFrame(s)
 const world=toStation(s.wingPos,h)
 if(dx||dz)walkStation(s,world,dx,dz)
 s.pos=world
 const local=fromStation(world,h)
 s.wingPos[0]=local[0];s.wingPos[1]=local[1]
 collectFees(world)
}
function collectFees(p:Point){
 const cash=takeCash(s,p)
 if(!cash)return
 showCashPickup(s,cash)
 transfer('coin');save()
}
function roomStick():Point{
 return drag||[+(held.has('d')||held.has('arrowright'))-+(held.has('a')||held.has('arrowleft')),
  +(held.has('s')||held.has('arrowdown'))-+(held.has('w')||held.has('arrowup'))]
}
function updateRoom(dt:number){
 const b=current(s)
 if(s.land&&s.land.hall!=='blackwall'&&b?.hall!==s.land.hall){
  const [x,z]=roomStick(),k=dt*4/(Math.hypot(x,z)||1)
  if(!wardAdmission(s))walkInterior(x*k,z*k)
  return
 }
 if(b?.kind!=='hall'||!b.hall||b.hall!==s.land!.hall||!b.at)return
 const target=prisonTarget(s,b),p=s.wingPos,at=target.at!,stop=s.land?.prisonStop
 if(onPlot(s)){
  // Old annex saves used coordinates relative to a detached room.
  if(!s.land!.annexMap&&b.hall==='west'&&p[0]<-7){
   p[0]=19.54;p[1]=-10.86;delete s.land!.survey
  }
  if(!s.land!.annexMap){
   if(p[1]>-4||b.hall==='east'&&b.id>44&&(p[0]>21.27||p[1]>-9.95||p[0]<15.05&&p[1]<-11.77)){
    p[0]=b.hall==='east'&&b.id>44?15.95:b.hall==='east'?7.57:19.54;p[1]=-10.86
   }
   s.land!.annexMap=true
  }
  s.pos=[...p]
  // Saves made during the old timed tour have not shown either line.
  if(s.land!.survey!==undefined){
   delete s.land!.survey
   if(b.id===44&&!s.seen.includes('plot44')&&!s.seen.includes('east')){
    if(distance(p,[7.57,-10.86])<.02){p[0]=12.41;p[1]=-10.86;s.pos=[...p]}
    cue('east');save();return
   }
  }
 }
 const [x,z]=roomStick()
 const treating=(b.id===65||b.id===356)&&s.land!.bandage
 const locked=(treating||b.id===60||b.id===113&&!!s.land?.weights)&&(s.workTime>0||distance(p,at)<.89)
 if(locked&&treating&&touch)stopInput()
 if(b.transfer==='report'&&!s.workTime)prepareVoice('land',b.actor===133?'report_clinic_0':'report_dojo_0')
 if(stop==='warden'&&!s.workTime)prepareVoice('land','blackwall_chief_0')
 if(b.transfer==='warden'&&!s.workTime)prepareVoice('land',b.actor===133?'blackwall_envoy_heir':'blackwall_envoy_wolf')
 if(locked||b.transfer==='warden'||b.transfer==='report'){
  const d=distance(p,at)
  if(d>.01){const f=Math.min(1,dt*3.6/d);p[0]+=(at[0]-p[0])*f;p[1]+=(at[1]-p[1])*f;return}
 }else if(b.hall==='blackwall'){
  if((x||z)&&!s.workTime){
   const k=dt*4.4/Math.hypot(x,z)
   const limits=stop==='outer'?[11.45,15.6]:b.transfer==='scan'?[7.67,15.6]:b.transfer==='gate'?[2.22,5.5]:stop==='warden'?[-2.65,2.16]:stop==='special'?[-9.77,2.16]:[-13.17,2.16]
   const passing=p[1]>-11&&p[1]<-8.3
   p[0]=clamp(p[0]+x*k,passing?-1.15:-2.03,p[1]<-11?4.44:passing?1.15:2.03)
   p[1]=clamp(p[1]+z*k,limits[0],limits[1])
  }
 }else if(x||z){
  const k=dt*4/Math.hypot(x,z)
  walkInterior(x*k,z*k)
 }else walkInterior(0,0)
 if(distance(p,at)>.89||b.id===113&&dojoChangeAge(s)<dojoChangeTime){
  leavePad(s.deposit,dt);s.workTime=0;charge=0;return
 }
 if(b.id===60&&!s.workTime)stopInput()
 if(b.cost){
  if(x||z){leavePad(s.deposit,.16);charge=0;return}
  if(b.id===94)s.land!.cellPad=secondRow.indexOf(target as Beat)
  // Pay into the selected bay on the far side of the aisle.
  const destination:Point=b.id===94||b.id===95?[at[0]+3.11,at[1]]:at
  const done=payAtPad(s,'hall'+s.land!.cursor,dt,b.cost,(m,age)=>effect(s,p,destination,m,'',age))
  charge=fraction(s.deposit,b.cost)
  if(b.id===94&&!charge)delete s.land!.cellPad
  if(!done){
   if(s.deposit.short&&!s.deposit.warned&&s.clock>shortAt){s.deposit.warned=true;shortAt=s.clock+2;fx('uiDeny');toast(needsCash(s,b)?'沿白点回放行桌收钱，已交材料保留。':s.deposit.blocked?.includes('coin')?'铜钱不足，去走廊收钱，已交的材料会保留。':'先回城收资源，已交的材料会保留。')}
   return
  }
 }else{
  const duration=target.seconds||1,before=s.workTime/duration
  s.workTime+=dt;charge=s.workTime/duration
  // Pause the handoff at the offered scroll. Wait for the envoy's spoken take
  // to finish naturally before interrupting with the merit scroll panel.
  if(b.transfer==='warden'&&b.actor===133&&!s.land!.commendationReply&&s.workTime>=envoyReplyAt){
   s.workTime=envoyReplyAt
   if(voicePending('land','blackwall_envoy_heir'))return
   stopInput();charge=0;px.notify('')
   s.land!.commendationClaim='heir'
   redrawScene=true;save();show('奉书-领');return
  }
  if((b.id===65||b.id===103)&&!treating){if(!before)fx('page')}
  else if(b.hall!=='blackwall')roomWork(b.hall,before,charge,b.id===113&&!s.land?.weights)
  else if(before===0)fx(stop?stop==='warden'?'page':'bolt':b.transfer==='scan'?'alert':b.transfer==='warden'?'page':'bolt')
  if(charge<1)return
  if((b.transfer==='report'||stop==='warden'||b.transfer==='warden')&&voicePending('land')){
   s.workTime=duration;charge=1;return
  }
 }
 settleRoom(b,at)
}
function settleRoom(b:Beat,at:Point){
 const stop=s.land?.prisonStop
 const msg=landRoom(s,b)
 if(msg){
  if(stop||b.id===65&&s.land?.bandage||b.id===113&&s.land?.weights){stopInput();charge=0;save();return}
  if(b.transfer==='cell'&&b.actor===166){
   // The second handover is complete when the cell shuts. Reuse the old
   // award beat atomically, so saves in that slot still resolve normally.
   const award=current(s)
   if(award?.actor===166&&award.transfer==='warden')landRoom(s,award)
   stopInput();charge=0;px.notify('');fx('seal');complete(msg);return
  }
  if(b.id===65||b.id===356||b.hall==='dojo')stopInput()
  if(b.transfer==='scan')s.wingPos=[1.37,5.22]
  if(b.transfer==='gate')s.wingPos=[0,1.86]
  charge=0
  if(b.hall!=='clinic'&&b.actor!==166&&b.id!==113)effect(s,at,at,'stamp','成')
  if(b.cost)fx(b.cost.food?'recruit':'buildDone')
  else fx(b.hall==='clinic'?'heal':'seal')
  complete(msg)
 }
}
function indicate(){
 const post=objective()
 if(!post)return
 pausedPost=false
 // The post's gate is the actual interaction pad. The patrolman in the
 // lobby is approached at his position instead of the visitor's marker.
 if(s.scene==='prison')view.showObjective(s,post==='lobby'&&current(s)?.id!==58?posts.lobby.at:posts[post].gate)
 if(s.step===1)toast('按住拖动，沿白点走到羁押室')
}
function guide(){
 close()
 if(s.step===15)return
 if(homeHandoff(s)){aimTown();return}
 const b=current(s)
 if(b&&s.scene!=='wing'){
  if(b.id===98&&onPlot(s)||b.id===106&&inWard(s)||b.id===117&&s.scene==='room'&&s.land?.hall==='dojo'){presented=pending=-1;scene('city');return}
  if((b.id===53||b.id===75||b.id===90||b.id===111)&&s.scene==='prison'){presented=pending=-1;scene('city');transition();return}
  if(pending!==s.land!.cursor||delay>0){presentLand(0);if(delay>0||page||inBattle||s.dialogue||presented===s.land!.cursor)return}
  landGuide(b);return
 }
 const q=task(s)
 if(s.scene==='wing'){
  const w=wingTask(s.wings)
  if(!w){scene('city');return}
  if(w.site){scene('world');show('s-'+w.site);return}
  pausedPost=false;view.showObjective(s,toStation(w.at,'practice'));return
 }
 if(free(s)&&s.scene==='city'){focusCampaign();return}
 if(free(s)&&s.scene==='prison'){indicate();return}
 if(s.march){scene('world');return}
 if(s.scene!==q.scene)scene(q.scene)
 if(s.dialogue)return
 if(q.scene==='prison')indicate()
 else if(q.scene==='city')aimTown()
 else show('s-'+q.where)
}
let arrivalDelay=0
// Completion records drive progression, saves and cues. They are not alerts.
function complete(msg:string){
 if(!msg)return
 if(s.land&&lastStep>=38){
  lastStep=s.step
  if(!s.land.active&&s.step===mainQuestCount&&msg.startsWith('解锁地块'))show('平定')
  save();return
 }
 if(s.step===17&&s.progress===1&&s.leg===0)cue('first')
 if(s.step===17&&s.leg===2)cue('workers')
 if(lastStep!==s.step){
  if(s.step===2){stopInput();close();px.notify('');triggerRaid(s);lastStep=2;save();return}
  if(s.step===32){
   stopInput();close();px.notify('');lastStep=32
   cue('shortage');save();return
  }
  if(homeHandoff(s)){
   // Keep the map and the current work site until the line is done.
   cue(String(s.step))
   if(!s.dialogue)aimTown()
  }else{
   if(!visible(s).town&&s.scene!=='prison')scene('prison')
   if(s.scene==='city'&&task(s).scene==='city'&&s.step!==38)view.cityAim(current(s)?.at??lots[task(s).where as Lot].at)
   if(s.step===38){
    if(!s.seen.includes('38'))s.seen.push('38')
    view.cityAim(lots.prison.at,.9)
    arrivalDelay=.82
   }
   else cue(String(s.step))
  }
  lastStep=s.step
 }
 save()
}
async function hearing(){
 if(inBattle||!free(s)||s.trial?.done)return
 if(s.trial?.phase==='inspect'&&s.trial.page===undefined&&!s.trial.evidence)s.trial.page=0
 stopInput();close();inBattle=true;save()
 // Only a real fight can call settle(). A load error is not a defeat.
 const stage=await import('./battle').catch(resumeAfterLoadError)
 if(!stage)return
 openCase(play,s,settle=>{
  settleQuestXp(s,demo)
  stage.openBattle(play,{title:'铁山 · 生擒朝仓义胤',stage:3,force:forces(s),boss:true,guided:true,victoryPay:s.trial&&!s.trial.done&&s.trial.phase==='fight'?mineVictoryPay:undefined,demo,onCancel:()=>settle(false)},settle)
 },()=>{syncLand(s);save()},()=>{
  syncLand(s);lastStep=s.step
  inBattle=false;clock=performance.now()
  if(s.trial?.done){
   note(s,'少主已被收押，铁山复工了')
   view.cityAim(buildings[0].at,.95)
  }
  save()
 },(kind,done)=>examine(play,kind,done,undefined,px.mineDisplay),
 (host,part,checkpoint,done,n)=>openJoin(host,part,checkpoint,done,n,px.mineDisplay,{view,game:s}),
 (...args)=>mineChapter(...args,px.mineDisplay,view,s))
}
function focusCampaign(){
 if(current(s)){guide();return}
 if(!s.trial?.done&&!s.campaign.opened){hearing();return}
 const c=s.campaign,n=nextPoint(c),work=districtWork(c)
 if(work>=0){selectBuilding('b-'+work);return}
 if(n>=0){view.cityAim(points[n].at,.87);show('pt-'+n);return}
 if(c.cleared>=zones.length){show('战报');return}
 view.cityAim(zones[c.cleared].at,1.08);show('zone')
}
function battle(index=-1){
 if(inBattle)return
 if(index>=0&&!mayMarch(s,index))return
 const p=points[index],intro=index<0,loss=p?.kind==='loss'
 stopInput();close();inBattle=true;settleQuestXp(s,demo);save()
 const restore=()=>{inBattle=false;clock=performance.now()}
 openBattle(play,{title:intro?task(s).title:zones[p.area-1].name+' · '+p.label,
  stage:intro?(s.step===16?1:2):battleStage(s.campaign,index),
  checkpoint:p,opponent:intro?undefined:opponents[p.label],
  roadRewards:!intro&&index<=14?roadPay(s,index):undefined,
  victoryPay:intro?openingBattlePay(s.step+1):undefined,
  road:!intro&&index<=14,guided:intro||!!s.land?.active,boss:!!p&&(p.kind==='boss'||loss),force:forces(s),scriptedLoss:loss,demo,onCancel:restore,onRecruit:index>=5&&index<=14?()=>act('酒馆'):undefined},won=>{
   restore()
   if(intro){
    if(won){if(s.step===32&&!s.seen.includes('33'))s.seen.push('33')
     transition();complete(advance(s))}
   }else{
    const prior=s.campaign.cleared
    const stock={...s.stock}
    const msg=resolvePoint(s,index,won)
    syncLand(s,won);settleQuestXp(s,demo);lastStep=s.step
    if(won)px.harvest.settle(stock,s.stock)
    if(msg)note(s,msg)
    if(won&&p.label==='4-3'){
     px.notify('');cue('surrender')
    }else if(loss||won&&p.label==='3-0')cue('ambush')
    else if(s.campaign.cleared!==prior){
     const b=buildings.find(b=>b.area===p.area)
     if(p.area>2){if(b)view.cityAim(b.at,.95);cue('b'+p.label)}
    }else if(won&&p.area!==1&&nextPoint(s.campaign)>=0){
     if(p.area>2){if(!s.campaign.waitingWave)view.cityAim(points[nextPoint(s.campaign)].at,.91);cue('a'+p.label)}
    }
   }
   save()
 })
}
function act(id:string){
 if(s.bridgeEntry==='progress'){
  if(page==='任务簿'&&(id==='令'||id==='关')){
   stopInput();close();s.workTime=0
   scene('city')
   s.bridgeEntry='contact';s.incident={bridge:true,time:0,from:[...s.pos]};save()
  }
  return
 }
 if(s.bridgeEntry==='contact'){
  if(id==='接应'&&s.workTime>=1.5){
   stopInput();delete s.bridgeEntry;s.workTime=0;save()
  }
  return
 }
 if(s.incident){if(id==='跳过事件'&&skippableRaid(s))finishRaid();if(id==='发令'&&commandBridge(s))save();return}
 if(inBattle||view.herding||view.raisingFlag||view.encounter.enteringTower(s)||s.office||s.dialogue||transitionLeft>0)return
 // A second tap can land on the map under the dismissed target card.
 // Reopening it here would suspend the march until another manual close.
 if(s.campaign.moving&&(id.startsWith('pt-')||id.startsWith('进军-')))return
 if(id.startsWith('囊-')&&s.civic?.unseen?.includes(id.split('-')[2])){
  s.civic.unseen=s.civic.unseen.filter(k=>k!==id.split('-')[2]);save()
 }
 if(id==='用药'&&free(s)&&doseLimit(s)>1){
  presentGamePanel('批量用药',page)
  return
 }
 if(page==='批量用药'&&id==='dose-confirm'){
  const {count:n,back}=px.dose
  if(useHerbs(s,n)){save();fx('heal')}
  else toast('体力或药草数量已变化')
  show(back);return
 }
 if(id==='音效'){if(toggleSound())fx('uiConfirm');return}
 const confirmed=id.startsWith('confirm-出阵-')&&page==='撤防-'+id.slice(8)
 if(confirmed)id=id.slice(8)
 const value=id.split('-')[1]
 const previous=page
 if(id==='兑换')id='折兑-1'
 if(skipSupplyConfirm&&id.startsWith('折兑-'))id='兑付-'+id.slice(3)
 if(id.startsWith('兑付-')){
  const accepted=previous.startsWith('折兑-')&&px.skipSupply
  close()
  const [,count,kind,lot]=id.split('-'),n=Number(count)
  if(!free(s)||!Number.isSafeInteger(n)||n<1||s.stock.jade<3*n){fx('uiDeny');toast('勾玉不足');show('背包');return}
  if(accepted)skipSupplyConfirm=true
  s.stock.jade-=3*n;credit(s,supplyPack(n))
  fx('collect');note(s,'稻米 +'+60*n+'　木材 +'+60*n);save()
  show('入库单-'+n+(kind==='l'?'-l-'+lot:''));return
 }
 softClose()
 try{
  actBody(id,value,previous,confirmed)
 }finally{prevSheetPage=''}
}
function actBody(id:string,value:string,previous:string,confirmed:boolean){
 if(id==='领取工人'&&(workerReward(s)>=3||current(s)?.id===110&&workerReward(s)===2)&&(previous==='招工'||previous.startsWith('库管-'))){
  const next=previous==='招工'?0:Number(previous.slice(3))+1
  if(next<workerReward(s)){
   if(s.land)s.land.workerCard=next
   show('库管-'+next);save();return
  }
  if(s.land)delete s.land.workerCard
  fx('recruit');complete(finishPost(s,'claim'));return
 }
 if(previous==='招工'&&id==='领取工人'&&workerReward(s)===1){show('新农夫');return}
 if((previous==='招工'||previous==='新农夫')&&id==='领取工人'&&workerReward(s)){
  fx('recruit');complete(finishPost(s,'claim'));return
 }
 if(id.startsWith('查验-')&&Object.prototype.hasOwnProperty.call(exercises,value)){
  handsOn(value as Inspection);return
 }
 if(id==='史料馆经验'){toast(collectArchive(s,demo,Date.now(),px.harvest.income));return}
 if(id==='马场比试'&&s.land?.done.includes(111)){openFestival();return}
 if(id==='营地物资'){
  stopInput();close();inBattle=true;px.notify('')
  showCampIncome(play,s,demo,()=>{
   inBattle=false;clock=performance.now();stopInput()
  },px.harvest.income)
  return
 }
 if(id==='追捕'){void opening();return}
 if(id==='街劫'){save();stopInput();replay=s;s={...start(),step:2,pos:[...posts.intake.gate],dialogue:''};triggerRaid(s);return}
 if(id==='关'){if(previous.startsWith('staff-'))save();fx('uiBack');return}
 if(id==='得力干将'){if(!demo&&firstChapterNotice(s))show(id);return}
 if(id==='止水'&&s.step===15&&s.scene==='prison'){
  if(!s.workTime){stopInput();s.workTime=Number.EPSILON;save()}
  return
 }
 if(id==='finish-b-11'&&s.land?.archiveDue)return
 if(id.startsWith('finish-b-')){
  if(s.scene!=='city'||s.warehouseAt!==undefined)return
  const i=Number(id.slice('finish-b-'.length)),msg=confirmDistrictBuild(s,i)
  if(!msg)return
  record(s,'build');fx(s.campaign.levels[i]>1?'upgrade':'buildDone')
  note(s,msg);syncLand(s);settleQuestXp(s,demo);lastStep=s.step;save()
  finishedStructure('b-'+i,buildings[i].name,s.campaign.levels[i])
  return
 }
 if(id.startsWith('finish-')){
  if(s.scene!=='city')return
  const k=value as Lot,msg=confirmBuild(s,k)
  if(msg){
   settleQuestXp(s,demo)
   fx(s.levels[k]>1?'upgrade':'buildDone');complete(msg);save()
   finishedStructure('l-'+k,lots[k].name,s.levels[k])
  }
  return
 }
 if(id==='烽火侦察'&&s.land?.active&&s.land.done.includes(108)&&s.levels.castle<6){
  stopInput();close();inBattle=true;px.notify('');save()
  showBeaconDesk(play,()=>{inBattle=false;clock=performance.now();stopInput()},true)
  return
 }
 if((id==='烽火侦察'||id==='瞭望')&&s.land?.active&&current(s)?.title==='重燃烽火'){
  const cursor=s.land.cursor
  stopInput();close();inBattle=true;px.notify('');save()
  showBeaconDesk(play,confirmed=>{
   inBattle=false;clock=performance.now()
   if(confirmed){landAct(s,cursor);lastStep=s.step;save()}
  })
  return
 }
 if(id==='源十郎缉捕'||id.startsWith('办妥-')&&wolfBoardStep(current(s))){wolfBoard();return}
 if(id==='插旗'){
  const b=current(s),cursor=s.land?.cursor
  if(b?.kind!=='flag'||cursor===undefined||s.scene!=='city'||s.campaign.cleared<b.index!)return
  stopInput();px.notify('')
  view.raiseFlag(s,b.index!,()=>{
   if(current(s)!==b)return
   const msg=landAct(s,cursor)
   if(msg){fx('seal');complete(msg);save()}
  })
  return
 }
 if(id==='令'){guide();return}
 if(id==='建造队列'){show(id);return}
 if(id==='奉书-收'&&s.land?.commendationClaim){
  if(current(s)?.transfer==='warden'){
   s.land.commendationReply=true
   s.workTime=envoyReplyAt
  }
  delete s.land.commendationClaim
  soundEffect('S02',.47);save();return
 }
 if(id==='奉书-用'&&s.land?.commendationUse){
  const kind=s.land.commendationUse
  s.land.commendationsUsed??=[]
  if(!s.land.commendationsUsed.includes(kind))s.land.commendationsUsed.push(kind)
  delete s.land.commendationUse
  soundEffect('S02',.47);fx('stampHeavy')
  save()
  const cur=current(s)
  if(cur)landGuide(cur)
  return
 }
 const panelApi={show,toast,save,close,act,go:act,previous,receipt:showReceipt}
 if(handleResearch(s,id,panelApi)||handleField(s,id,panelApi))return
 if(handleExpedition(s,id,panelApi)||handleService(s,id,panelApi)||handleIndoor(s,id,panelApi))return
 if(handleDaily(s,id,panelApi))return
 const b=current(s)
 if(b?.id===84&&b.kind==='assign'&&(id==='staff-21'||id==='b-21')){tavern('staff');return}
 if(b?.kind==='summon'&&(id==='酒馆'||id.startsWith('ret-pub-hero'))){tavern('draw');return}
 if((id==='英雄'||id==='酒馆'||id==='ret-pub-hero')&&s.land?.done.includes(57)&&!s.land.done.includes(121)){
  stopInput();close();inBattle=true;px.notify('');save()
  roadHouse(play,s,demo,id!=='英雄',()=>{inBattle=false;clock=performance.now();stopInput();save()})
  return
 }
 if(handleRetainer(s,id,panelApi,demo))return
 if(id.startsWith('办妥-')){
  const artisans=s.artisans,msg=landAct(s,Number(value))
  if(msg&&s.land?.cursor===+value&&artisans===s.artisans){fx('uiDeny');toast(msg)}
  else if(msg){
   const kind=b?.kind
   if(kind==='reward'){soundEffect('S02',.47);fx('decree')}
   else if(kind==='flag'||kind==='summon')soundEffect('S02',.47)
   else if(kind==='bounty')fx('stampHeavy')
   else fx(kind==='explore'?'fog':kind==='second'||kind==='camp'?'recruit':b?.id===129?'buildDone':'seal')
  }
  if(msg){
   settleQuestXp(s,demo)
   if(b?.kind==='camp'&&s.land?.herdPending&&previous==='staff-13')s.land.heldDispatch=13
   if(b?.kind==='second'&&s.land&&previous==='staff-'+(b.lot??b.index)&&s.land.seconds.includes(previous.slice(6))){
    s.land.heldDispatch=b.lot==='mill'||b.lot==='farm'?b.lot:b.index
   }
   complete(note(s,msg))
   if((b?.kind==='second'||b?.kind==='camp')&&previous.startsWith('staff-')&&!s.dialogue&&!page)show(previous)
   if(b?.kind==='reward'&&s.land?.rewards.includes(b.index!)&&!s.dialogue&&!page){
    const reward=bountyReward(b.index)
    if(Object.keys(reward).length)showReceipt(reward)
   }

  }
  return
 }
 if(b){
  if(id==='开雾'||id==='推图'||id==='zone'){guide();return}
  if(id==='审案'&&b.kind!=='case'){guide();return}
  if((id.startsWith('pt-')||id.startsWith('进军-'))&&!mayMarch(s,+value)){fx('uiDeny');toast('请先完成「'+b.title+'」');return}
  if(id==='b-21'&&b.kind==='summon'){selectBuilding(id);return}
  if(b.kind==='camp'&&(id==='b-13'||id==='b-14')){show('staff-13');return}
  if(id==='b-'+b.index&&guidedSite(b)){act('修建-'+b.index);return}
  const freeAssign=!!s.land?.done.includes(138)&&b.kind!=='assign'&&s.artisans>(s.land.done.includes(164)?0:1)
  if(id.startsWith('入驻-')&&!freeAssign&&(b.kind!=='assign'||b.index!==+value)||id.startsWith('召回-')&&[0,4,13,14].includes(+value)){
   fx('uiDeny');toast('任务期间，请按工牌派人驻守');return
  }
 }
 if(id==='待办'||id==='收起'){if(free(s))show('队列抽屉');return}
 if(id==='切档'){save();demo=!demo;refreshSlot();fx('uiConfirm');return}
 if(id==='存档'||id==='确认覆盖'){
  if(id==='存档'&&readManual(demo)!=='empty'){show('存档');return}
  const ok=saveManual(demo,s,presented)
  show('头像')
  fx(ok?'uiConfirm':'uiDeny')
  if(!ok)toast('存档失败，请检查本机存储空间')
  return
 }
 if(id==='确认读档'||id==='确认重开'){
  const manual=id==='确认读档'?readManual(demo):null
  if(typeof manual==='string'){
   show('头像');fx('uiDeny');toast('无法读取手动存档，已保留当前进度');return
  }
  const next=manual?.state??(demo?demonstration():start())
  next.trial??=newCase()
  syncMineProgress(next)
  if(!replaceProgress(demo,next,manual?.battle??null)){
   show('头像');fx('uiDeny');toast('无法更新本机存档，已保留当前进度');return
  }
  refreshSlot(next)
  fx('uiConfirm')
  if(manual){
   // Do not pull the player back to a quest they already saw before saving.
   if(manual.presented===s.land?.cursor){
    presented=manual.presented
    // A restored gate prompt has finished its camera move. Its first tap
    // must reach landGuide instead of re-arming the same presentation.
    if(s.scene==='city'&&directedOffice(current(s))){pending=presented;delay=0}
   }
  }else if(!demo&&introMode!=='off')void opening()
  return
 }
 if((id==='prison'||id==='wing')&&s.land){
  if(s.scene==='room'||s.scene==='prison'){close();return}
  if(s.scene==='city'&&directedOffice(b)){guide();return}
  if(b?.hall&&b.hall!=='blackwall'){close();landFocus(b);return}
 }
 if(['prison','city','world','wing'].includes(id)){
  if(id==='prison'&&homeHandoff(s)&&(s.homeAt??0)>s.clock)return
  const dispatchWorkers=id==='city'&&s.scene==='prison'&&(b?.id===53||b?.id===75||b?.id===90||b?.id===111)
  scene(id as Scene);if(dispatchWorkers){presented=pending=-1;transition()}return
 }
 if(id==='s-home'){scene('city');return}
 if(id==='zone'||id==='推图'){if(s.scene!=='city')scene('city');focusCampaign();return}
 if(id==='审案'){scene('city');hearing();return}
 if(id==='开雾'){
  if(!s.trial?.done&&!s.campaign.opened){hearing();return}
  if(districtWork(s.campaign)>=0){focusCampaign();return}
  if(s.levels.castle<zones[s.campaign.cleared]?.gate){selectBuilding('l-castle');return}
  const revealed=reveal(s)
  fx(revealed?'fog':'uiDeny');const n=nextPoint(s.campaign)
  if(n>=0)view.cityAim(points[n].at,.87)
  save();return
 }
 if(id.startsWith('pt-')){view.cityAim(points[+value].at,.87);show(id);return}
 if(id.startsWith('进军-')){
  if(moveParty(s,+value)){
   fx('assist');view.cityAim(points[+value].at,.9)
   if(points[+value].area>2)cue('p'+points[+value].label)
   save()
  }
  else fx('uiDeny')
  return
 }
 // Follow the active cell expansion only from duty. A legacy construction
 // order still has a real timer and a separate completion marker in town.
 if(id==='l-prison'&&previous==='轮值'&&s.order?.lot!=='prison'&&b?.kind==='hall'&&(b.hall==='east'||b.hall==='west')){
  guide();return
 }
 if(id.startsWith('l-')||id.startsWith('b-')){
  if(homeHandoff(s)||collecting(s)||task(s).action==='defend'){aimTown();return}
  if(s.scene!=='city')scene('city')
  if(s.dialogue||s.scene!=='city')return
  if(id==='l-prison'&&s.order?.lot==='prison'){
   view.cityAim(lots.prison.at,1.06)
   if(s.order.left>0)show(id)
   return
  }
  if(!previous||previous==='建造'||previous==='营造-生产'||previous==='同盟'||previous==='建造队列'||previous==='队列抽屉'||pendingDistrict(id)||s.order?.left===0&&id==='l-'+s.order.lot){selectBuilding(id);return}
  const at=id.startsWith('b-')?districtAt(s,+value):lots[value as Lot].at
  view.cityAim(at,id.startsWith('b-')?.95:1.06)
  if(previous==='职人名册'&&(id.startsWith('b-')?s.campaign.levels[+value]:s.levels[value as Lot])){
   show('staff-'+value);return
  }
  show(id);return
 }
 if(['修建','入驻','召回','入库'].includes(id.split('-')[0])){
  const i=+value,c=s.campaign,workers=c.workers.length,stored=c.stored[i]
  if(c.ready?.includes(i))return
  const m=develop(s,i,id.split('-')[0])
  if(c.ready?.includes(i)){
   if(i===11&&s.land?.done.includes(117))scheduleArchive(s)
   const secs=guidedSite(current(s))?5:guidedDistrictTime(s,i)
   if(current(s)?.index===i&&secs)s.warehouseAt=s.clock+secs
   view.cityAim(districtAt(s,i),.95);fx('uiConfirm');save();return
  }
  if(c.workers.length!==workers)fx(c.workers.length>workers?'recruit':'cardLift')
  else if(c.stored[i]<stored){
   const kind=production(i)
   transfer(kind,true)
   px.collect(id,kind,stored-c.stored[i])
  }
  else{fx('uiDeny');toast(m)}
  syncLand(s);lastStep=s.step
  if(m)note(s,m)
  const storyAssign=b?.kind==='assign'&&b.index===i
  if(id.startsWith('入驻-')&&c.workers.length>workers&&([3,4,5,15,18,1].includes(i)||storyAssign)&&previous==='staff-'+i){
   if(s.land?.active)s.land.heldDispatch=i
   show(previous)
  }
  save();return
 }
 if(id.startsWith('p-')&&value===objective()){indicate();return}
 if(id==='开战'&&task(s).action==='defend'){
  px.notify('');battle();return
 }
 if(id.startsWith('s-')&&s.scene!=='world')scene('world')
 let msg=''
 if(id.startsWith('建造-')){
  const before=s.order
  msg=order(s,value as Lot)
  if(s.order&&s.order!==before){
   breakGround(s.order.lot);save();return
  }
  fx('uiDeny');toast(msg)
 }
 else if(id.startsWith('派遣-')){msg=assign(s,value as 'farm'|'mill');fx(msg?'recruit':'uiDeny')}
 else if(id.startsWith('collect-')){
  const k=value as 'farm'|'mill',count=s.stockpile[k]
  msg=collect(s,k)
  if(s.stockpile[k]<count){
   const kind=k==='mill'?'wood':'food'
   transfer(kind,true)
   px.collect(id,kind,count-s.stockpile[k],s.step===21||s.step===37)
  }
  else{fx('uiDeny');toast(msg)}
 }
 else if(id==='换阵'){s.formation=(s.formation+1)%3;show(previous)}
 else if(id==='修习'){
  const level=s.hero
  msg=train(s)
  if(s.hero>level)fx('upgrade')
  else{fx('uiDeny');toast(msg)}
 }
 else if(id.startsWith('出阵-')){
  if(peace(s)&&!confirmed&&!marchDenied(s,value as Site)){show('撤防-'+id);return}
  const before=marches(s).length
  scene('world');msg=dispatch(s,value as Site)
  const sent=marches(s).length>before
  if(sent&&confirmed)office(s).shieldUntil=0
  if(!sent)toast(msg)
  fx(sent?'assist':'uiDeny')
 }
 else if(id==='领礼'&&!s.gift){
  fx('chest');s.gift=true;credit(s,firstGift);save();showReceipt(firstGift);return
 }
 else if(id==='开祭'&&s.stock.food>=20&&s.festival<=0){
  fx('collect')
  s.stock.food-=20;record(s,'festival');credit(s,festivalPay);s.festival=60;save();showReceipt(festivalPay);return
 }
 else if(id==='用药'&&free(s)&&useHerbs(s,1)){fx('heal');msg='已恢复体力';show(previous)}
 else show(id)
 complete(msg)
 if(id==='派遣-farm'&&msg&&s.assigned.farm&&!s.dialogue){
  show('staff-farm')
  if(s.step===36&&page==='staff-farm')s.farmDispatchOpen=true
 }
 save()
 if((previous==='队列抽屉'||previous==='任务簿-日常')&&id.startsWith('collect-')&&!s.dialogue&&!page)show(previous)
}
function tap(x:number,y:number){
 const pt=view.unproject(x,y)
 if(s.scene==='prison'){
  const target=objective()
  if(target&&distance(posts[target].gate,pt)<1.8){indicate();return}
  for(const k of keys(posts))if(distance(pt,posts[k].at)<2.412){
   if(target===k)indicate()
   else show('p-'+k)
   return
  }
  return
 }else if(s.scene==='room'){
  if(current(s)?.at&&distance(current(s)!.at!,pt)<1.5)guide()
 }else if(s.scene==='wing'){
  const q=wingTask(s.wings)
  if(q&&distance(q.at,pt)<2.1)guide()
 }else if(s.scene==='city'){
  if(directedOffice(current(s))&&distance(pt,lots.prison.at)<3.1){guide();return}
  if(free(s)){
   for(const [j,p] of points.entries())if(mayMarch(s,j)&&distance(pt,p.at)<1.35){act('pt-'+j);return}
   for(const [j,b] of buildings.entries())if(b.area<=s.campaign.cleared&&distance(pt,districtAt(s,j))<2.22){act('b-'+j);return}
  }
  for(const k of keys(lots)){
   if(k==='prison')continue
   const [u,v]=view.project(lots[k].at)
   if(Math.hypot(x-u,(y-v+32)*.88)<(k==='castle'?143:108)){act('l-'+k);return}
  }
 }else{
  if(distance(pt,home)<3.88){scene('city');return}
  for(const k of keys(sites)){
   const [u,v]=view.project(sites[k].at)
   if(Math.hypot(x-u,y-v+29)<100){act('s-'+k);return}
  }
 }
}
function officeTransfer(dt:number){
 const a=s.office!
 a.time=Math.min(a.returning?backAt:seatedAt,a.time+dt)
 s.pos=officePose(a).player
 if(a.returning){
  if(a.time<backAt)return
  delete s.office
  complete(advance(s));px.notify('')
  save()
 }else if(a.time>=seatedAt){
  handsOn('wash',()=>{
   a.returning=true;a.time=0
   save()
  })
 }
}
function updatePlayer(dt:number){
 if(s.returnPan)return
 if(s.office){officeTransfer(dt);return}
 if(s.approach&&s.approach.time<2){
  s.approach.time=Math.min(2,s.approach.time+dt)
  return
 }
 // Repair is an explicit command at the leak, independent of the player's pad.
 if(s.step===15){
  if(s.workTime>0){
   const duration=workDuration(s,'cell'),before=s.workTime
   s.workTime=Math.min(duration,before+dt);charge=s.workTime/duration
   postWork('cell',15,before/duration,charge)
   if(charge>=1){charge=0;fx('plank');complete(finishPost(s,'cell'))}
  }
  return
 }
 const dx=+(held.has('d')||held.has('arrowright'))-+(held.has('a')||held.has('arrowleft'))
 const dz=+(held.has('s')||held.has('arrowdown'))-+(held.has('w')||held.has('arrowup'))
 const input:Point=drag||[dx,dz],pos=s.pos
 let [x,z]=input
 const step=dt*3.6
 if(x||z){
  const k=step/Math.hypot(x,z)
  const before:Point=[...pos]
  if(s.land?.done.includes(44)||practiceOpen(s))walkStation(s,pos,x*k,z*k)
  else slidePlayer(pos,x*k,z*k,s.step>=12)
  if(practiceOpen(s)&&insidePractice(pos)){
   s.scene='wing';s.wingPos=fromStation(pos,'practice')
   charge=0;pausedPost=false;wingEvent();return
  }
  if(s.approach){
   s.approach.travel+=distance(pos,before)
   if(s.approach.travel>=3)delete s.approach
  }
 }
 collectFees(pos)
 const p=objective()
 const cost=tariff(s)
 if(s.step===0){
  if(pos[0]>8.64&&distance(pos,posts.office.gate)<=2.5){
   delete s.approach
   stopInput()
   s.office={from:[...pos],time:0,returning:false}
   save()
  }
  return
 }
 const lobby=p==='lobby'&&current(s)?.id!==58
 if(!p||distance(pos,lobby?posts.lobby.at:posts[p].gate)>(lobby?2:cost?.89:.825)){
  leavePad(s.deposit,dt);charge=0;pausedPost=false;s.workTime=0;return
 }
 if(pausedPost)return
 if(s.step===5&&p==='lobby'&&!s.seen.includes('6')){
  cue('6');save()
  return
 }
 if(p==='lobby'&&current(s)?.id===58){
  // The visitor starts talking as soon as the player reaches her.
  stopInput();charge=0;s.workTime=0;complete(finishPost(s,p));return
 }
 if(waiting(s)>0)return
 // Crossing the marker on the way down the aisle should not pull the
 // camera into a hearing or start the hand-off before the officer stops.
 if(p==='court'&&!cost&&!s.workTime&&(x||z))return
 const at=posts[p].gate
 if(cost){
  if(x||z){leavePad(s.deposit,.16);charge=0;return}
  const done=payAtPad(s,p,dt,cost,(k,age)=>effect(s,pos,at,k,'',age))
  charge=fraction(s.deposit,cost)
  if(!done){
   if(s.deposit.short&&!s.deposit.warned&&s.clock>shortAt){s.deposit.warned=true;
    shortAt=s.clock+2;fx('uiDeny')
    toast('材料不够，交过的会保留')
   }
   return
  }
  effect(s,at,at,'stamp','成')
 }else{
  const before=p==='lever'?s.leverTime:s.workTime,duration=workDuration(s,p)
  s.workTime=before+dt
  if(p==='lever')s.leverTime=s.workTime
  charge=s.workTime/duration
  if(p==='court'&&s.leg===1&&(s.step===10||s.step===13)&&s.workTime>=courtTime.enter){
   const key=String(s.step+1)
   if(!s.seen.includes(key)){
    s.workTime=courtTime.enter
    cue(key);save();return
   }
  }
  if(duration>1)postWork(p,s.step,before/duration,charge)
  if(charge<1)return
 }
 charge=0;s.workTime=0;pausedPost=true
 if(p==='claim'&&workerReward(s)){show('招工');return}
 const pickup=pickupAt(s)===p
 const message=finishPost(s,p)
 if(message){
  if(cost)fx(cost.food?'recruit':'buildDone')
  else if(p==='intake'||p==='fetch'||p.startsWith('cell'))soundEffect('latch',.43)
  else if(p==='lever')fx('bolt')
  else if(p==='shop')fx('saw')
  else if(p==='record'||p==='exit'||p.startsWith('court')&&!pickup)fx('seal')
  else if(p==='claim')fx('recruit')
 }
 // Queue 'first' dialogue via complete() BEFORE auto-advancing the second chained prisoner
 // so Yashichi's willingness line plays cleanly while Genji remains tethered beside the magistrate.
 const chainSecond=s.step===17&&p==='exit'&&s.progress===1&&!s.escorting&&targetPost(s)==='bench'
 pausedPost=chainSecond?false:p===objective()
 complete(message)
 if(chainSecond&&targetPost(s)==='bench'){
  finishPost(s,'bench')
  save()
 }
}
function updateWing(dt:number){
 const q=wingTask(s.wings)
 const p=s.wingPos
 const [x,z]=drag||[+(held.has('d')||held.has('arrowright'))-+(held.has('a')||held.has('arrowleft')),
  +(held.has('s')||held.has('arrowdown'))-+(held.has('w')||held.has('arrowup'))]
 if(x||z){
  const k=dt*4/Math.hypot(x,z)
  const world=toStation(p,'practice'),wasHere=insidePractice(world)
  walkStation(s,world,x*k,z*k)
  s.pos=world
  ;[p[0],p[1]]=fromStation(world,'practice')
  if(wasHere!==insidePractice(world)){
   charge=0;pausedPost=false
   if(wasHere){
    if(s.wingDeposit)leavePad(s.wingDeposit,.16)
    s.scene='prison'
   }else wingEvent()
   return
  }
 }
 if(!q||q.site)return
 const priced=materials(q.cost).length>0
 if(distance(p,q.at)>.9||priced&&(x||z)){
  if(s.wingDeposit)leavePad(s.wingDeposit,(x||z) ? .16 : dt)
  charge=0;pausedPost=false;return
 }
 if(pausedPost)return
 const before=charge
 if(priced){
  const done=payAtPad(s,'wing-'+q.wing+'-'+s.wings.phase+'-'+q.done,dt,q.cost,(k,age)=>effect(s,p,q.at,k,'',age),q.kind==='promote'?'seal':undefined)
  const d=s.wingDeposit!
  charge=fraction(d,q.cost)
  if(!done){
   if(d.short&&!d.warned&&s.clock>shortAt){d.warned=true;shortAt=s.clock+2;fx('uiDeny');toast('材料不足，已交部分保留')}
   return
  }
  effect(s,q.at,q.at,'stamp','成')
 }else{
  charge+=dt/q.seconds
  wingWork(q,before,charge)
  if(charge<1)return
 }
 charge=0;pausedPost=true
 const phase=s.wings.phase
 const msg=workWing(s.wings,s.stock,q.wing,q.post,priced?s.wingDeposit?.paid:undefined)
 if(priced&&msg)s.wingDeposit=undefined
 if(msg){
  if(s.wings.phase===phase&&s.wings.done===q.done)toast(msg)
  else wingDone(q)
  note(s,msg)
 }
 wingEvent();save()
}
function pointer(e:PointerEvent):Point{
 const r=play.getBoundingClientRect()
 return [(e.clientX-r.left)*824/r.width,(e.clientY-r.top)*stage.h/r.height]
}
function action(e:Event){return e.target instanceof Element?e.target.closest<HTMLElement>('[data-act]')?.dataset.act||'':''}
play.addEventListener('pointerdown',e=>{
 if(entering||px.reviewing||inBattle||view.herding||view.raisingFlag||s.office||s.dialogue||page||transitionLeft>0||!e.isPrimary||e.button!==0)return
 if(inWard(s)&&(wardAdmission(s)||s.land?.bandage&&s.workTime>0))return
 e.preventDefault()
 const [x,y]=pointer(e),id=action(e)
 const pad=id==='令'&&(s.scene==='room'||s.scene==='prison')&&e.target instanceof Element&&marksEl.contains(e.target)
 touch={x,y,id:e.pointerId,act:id,pad}
 if(!pad&&id&&id!=='音效')fx('uiTap')
 play.setPointerCapture(e.pointerId)
})
play.addEventListener('pointermove',e=>{
 if(!touch||touch.id!==e.pointerId||page||inBattle||s.incident)return
 const [x,y]=pointer(e),u=x-touch.x,v=y-touch.y,n=Math.hypot(u,v)
 if(touch.act==='队列抽屉'){
  if(u>35&&u>Math.abs(v)){stopInput();act('队列抽屉')}
  return
 }
 if(s.scene==='city'&&(panCity||n>9)){
  const a=view.unproject(touch.x,touch.y),b=view.unproject(x,y)
  view.cityGoal=[clamp(view.cityGoal[0]+a[0]-b[0],-40,18),clamp(view.cityGoal[1]+a[1]-b[1],-20,72)]
  touch.x=x;touch.y=y;panCity=true;namesUntil=0;return
 }
 // Indoor marker labels overlap the play surface. A joystick gesture
 // takes ownership once it leaves tap slop and cannot also issue a guide tap.
 if(touch.pad&&n>=13)touch.act=''
 if(touch.act||s.step===15||!['prison','wing','room'].includes(s.scene))return
 if(n<13&&!drag)return
 drag=[u,v];stick.hidden=false;stick.style.left=touch.x/8.24+'%';stick.style.top=touch.y/stage.h*100+'%'
 const a=25/Math.max(n,115)
 ;(stick.firstElementChild as HTMLElement).style.transform='translate('+u*a+'%,'+v*a+'%)'
})
play.addEventListener('pointerup',e=>{
 if(!touch||touch.id!==e.pointerId)return
 const {x,y,act:id,pad}=touch,wasDrag=drag
 touch=null;drag=null;stick.hidden=true
 if(panCity){panCity=false;namesUntil=performance.now()+nameHoldMs+nameFadeMs;return}
 if(page||wasDrag||inBattle||s.incident&&!id)return
 if(pad&&id)fx('uiTap')
 if(id)act(id)
 else tap(x,y)
})
play.addEventListener('pointercancel',stopInput)
window.addEventListener('keydown',e=>{
 if(entering||inBattle||transitionLeft||view.herding||view.raisingFlag||s.office||px.reviewing)return
 const key=e.key.toLowerCase()
 if(page.startsWith('奉书-')){
  if(!e.repeat&&(key===' '||key==='enter'))act(page.endsWith('领')?'奉书-收':'奉书-用')
  return
 }
 if(page==='批量用药'&&key==='escape'){act(px.dose.back);return}
 if(page==='招工'||page==='新农夫'||page.startsWith('库管-')||s.bridgeEntry){
  if(!e.repeat&&(key===' '||key==='enter'))act(page==='招工'||page==='新农夫'||page.startsWith('库管-')?'领取工人':s.bridgeEntry==='contact'?'接应':'令')
  else if(key==='escape'&&s.bridgeEntry==='progress')act('关')
  return
 }
 if(s.incident){if(key==='escape'&&skippableRaid(s))finishRaid();else if(!e.repeat&&(key===' '||key==='enter'))act('发令');return}
 if(s.dialogue){e.preventDefault();if(!e.repeat&&[' ','enter','escape'].includes(key))line(key==='escape');return}
 if(page&&['escape','enter',' '].includes(key)){
  if(px.active&&((key==='escape'&&px.back())||(!e.repeat&&px.next()))){e.preventDefault();return}
 }
 if(key==='escape'){
  if(page)fx('uiBack')
  if(page.startsWith('囊-')&&page.split('-')[2]){show(page.split('-').slice(0,2).join('-'));return}
  if(page.startsWith('总览-')){show('囊-'+page.split('-')[1]);return}
  const staff=page.startsWith('staff-')
  close()
  if(staff)save()
  return
 }
 if(page.startsWith('任务簿')&&key===' '&&!e.repeat&&!action(e)){e.preventDefault();act('令');return}
 if(page)return
 if(key===' '||key==='enter'){e.preventDefault();if(!e.repeat)act(action(e)||'令');return}
 if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].includes(key)){held.add(key);e.preventDefault()}
})
window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>{stopInput();save()})
window.addEventListener('pagehide',save)
let lastPlayW=0,lastPlayH=0
function syncLayout(){
 lastPlayW=play.clientWidth;lastPlayH=play.clientHeight
 syncStage(play)
 const vb='0 0 824 '+stage.h
 marksEl.setAttribute('viewBox',vb)
 redrawScene=true;lastMarks=''
 view?.resize()
}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(syncLayout).observe(play)
window.addEventListener('resize',syncLayout)
window.addEventListener('orientationchange',syncLayout)
window.visualViewport?.addEventListener('resize',syncLayout)
document.addEventListener('visibilitychange',()=>{
 if(entering)return
 if(document.hidden){stopSounds();stopInput();save()}
 else{clock=performance.now();if(!s.dialogue&&!s.incident&&!inBattle)complete(tick(s,clamp((Date.now()-s.saved)/1000,0,idleMinutes(s)*60),true))}
})
// Keep focused and pressed HUD nodes in place while counts and timers change.
const scratch=document.createElementNS('http://www.w3.org/2000/svg','svg')
function sync(a:Element,b:Element){
 if(a.childElementCount!==b.childElementCount){a.replaceChildren(...b.childNodes);return}
 if(!b.childElementCount&&a.textContent!==b.textContent)a.textContent=b.textContent
 for(let i=0;i<b.children.length;i++){
  const old=a.children[i],next=b.children[i]
  if(old.tagName!==next.tagName){old.replaceWith(next.cloneNode(true));continue}
  if(old.isEqualNode(next))continue
  for(const key of old.getAttributeNames())if(!next.hasAttribute(key))old.removeAttribute(key)
  for(const key of next.getAttributeNames())if(old.getAttribute(key)!==next.getAttribute(key))old.setAttribute(key,next.getAttribute(key)!)
  sync(old,next)
 }
}
function incidentDisplay(){
 if(s.bridgeEntry!=='contact')return incidentOverlay(s)
 if(s.workTime<1.5)return ''
 // Retain the opening cry as the contact cue. Its live audio continues
 // over the first bridge shot, with no extra take or invented line.
 return incidentOverlay(s)+'<g class="tap" data-act="接应" aria-label="接应">'+
  '<rect width="824" height="'+stage.h+'" fill="transparent"/>'+
  '<g fill="none" stroke="#ffe4a5" transform="translate(412 '+(stage.h-stage.safeBottom-214)+')" stroke-width="5">'+
  '<circle r="12" fill="#fff2cc"/><circle r="25"><animate attributeName="r" values="20;54" dur="1.2s" repeatCount="indefinite"/>'+
  '<animate attributeName="opacity" values="1;0" dur="1.2s" repeatCount="indefinite"/></circle></g></g>'
}
const mainDue=frameGate()
let lastInput=performance.now()
if(mobile){
 const interacted=()=>{lastInput=performance.now()}
 for(const type of ['pointerdown','pointerup','keydown','visibilitychange'])document.addEventListener(type,interacted,{capture:true,passive:true})
}
function frame(now:number){
 const idle=mobile&&!entering&&!inBattle&&!s.incident&&!s.dialogue&&!s.office&&!s.campaign.moving&&
  !touch&&!held.size&&!transitionLeft&&!charge&&!view.herding&&!view.raisingFlag&&now-lastInput>8000
 if(!mainDue(now,idle)){requestAnimationFrame(frame);return}
 const elapsed=Math.max(0,(now-clock)/1000),dt=Math.min(.16,elapsed)
 clock=now
 if(!document.hidden&&(!entering||play.dataset.opening))mixGame(s)
 // An encounter can take over before the city view advances again.
 if(inBattle){
  if(transitionLeft){transitionLeft=0;wipe.hide()}
  if(lastMarks){marksEl.innerHTML='';lastMarks=''}
 }
 if(entering||document.hidden||inBattle){requestAnimationFrame(frame);return}
 if(px.reviewing){view.draw(s,0,false);px.draw(view,false);requestAnimationFrame(frame);return}
 if(transitionLeft>0){transitionLeft=wipe.remaining();if(!transitionLeft)wipe.hide()}
 stepEffects(dt)
 if(!s.dialogue&&(!s.incident||s.bridgeEntry==='contact'&&s.workTime<1.5))prepareHandoff(s)
 if(s.bridgeEntry==='contact'){
  if(!transitionLeft)s.workTime=Math.min(1.5,s.workTime+dt)
 }
 else if(s.incident&&tickIncident(s,dt))finishRaid()
 const orderBefore=s.order,leftBefore=orderBefore?.left??0
 const result=s.dialogue||s.incident?'':tick(s,Math.min(elapsed,10))
 // A cold 3D load can outlast the walk. Start it after the admission title.
 if(transitionLeft&&inWard(s)&&current(s)?.id===103)s.land!.clinicAt=s.clock
 if(orderBefore)construction(s,orderBefore,leftBefore)
 if(s.land?.archiveDue&&finishArchive(s)){fx('buildDone');save()}
 if(s.warehouseAt!==undefined&&s.clock>=s.warehouseAt){
  const i=current(s)?.index;delete s.warehouseAt
  if(i!==undefined&&(guidedSite(current(s))||guidedDistrictTime(s,i))&&s.campaign.ready?.includes(i)){
   const msg=confirmDistrictBuild(s,i)
   if(msg){
    record(s,'build');fx(s.campaign.levels[i]>1?'upgrade':'buildDone');effect(s,districtAt(s,i),districtAt(s,i),'stamp','成')
    syncLand(s);settleQuestXp(s,demo);complete(msg)
   }
  }
 }
 if(s.order?.left===0&&s.scene==='city'&&!s.dialogue&&!s.incident&&
     (s.step===33&&s.order.lot==='farm'||current(s)?.id===69&&s.order.lot==='mill'||current(s)?.id===70&&s.order.lot==='farm'||
      (s.step===37||current(s)?.id===57||current(s)?.id===98||current(s)?.id===117)&&s.order.lot==='castle')){
  const k=s.order.lot
  close()
  const result=confirmBuild(s,k)
  settleQuestXp(s,demo)
  fx(k==='castle'?'upgrade':'buildDone')
  effect(s,lots[k].at,lots[k].at,'stamp','成')
  complete(result)
 }else if(s.order?.left===0){
  const id='l-'+s.order.lot
  if(selectedBuilding===id||page===id)close()
 }
 if(s.dialogue||s.incident)s.clock+=dt
 if(!transitionLeft&&!px.harvest.holding)updateShot(s,dt)
 if(!page&&!s.dialogue&&!s.incident&&s.scene==='city'&&s.campaign.moving){
  // A save made while reading the warrant must resume at the same manual
  // confirmation. The rider cannot move until the conversation ends.
  if(s.campaign.moving.index===10&&!s.seen.includes('p2-5')){
   inBattle=true
   view.draw(s,dt,false)
   showWolfWarrant(px.innDisplay,()=>{inBattle=false;clock=performance.now();cue('p2-5');save()})
   requestAnimationFrame(frame);return
  }
  // The first patrol challenges the rider once he comes within speaking
  // distance. This follows the first fight, even when the player goes north.
  const approach=s.campaign.moving,foe=points[approach.index]
  const patrol=current(s)?.id===100&&foe?.area===2&&foe.kind==='battle'&&approach.left<=.42&&!s.seen.includes('p2-1')
  if(patrol){cue('p2-1');save()}
  const i=patrol?-1:arrive(s.campaign,dt)
  if(i>=0){
   if(points[i].kind==='chest'){
     const {coin,jade}=s.stock
     const ok=i===2||i===8?claimRoadChest(s,demo,i):resolvePoint(s,i,true)
     if(ok){
      fx('chest');save()
      presentGamePanel('回报',setAward({jade:s.stock.jade-jade,coin:s.stock.coin-coin},'关',chestItems(i,demo)))
     }else toast('未能开箱，宝箱仍在原地')
    }
   else battle(i)
  }
 }
 if(result)complete(result)
 if(arrivalDelay>0){
  arrivalDelay=Math.max(0,arrivalDelay-dt)
  if(!arrivalDelay&&s.step===38){hearing();if(inBattle){requestAnimationFrame(frame);return}}
 }
 presentLand(dt)
 // A resumed hearing or borrowed town cutscene owns the shared scene graph.
 // Keep the saved overworld off that lens until the stage restores it.
 const atWolfDesk=inBattle&&(!!s.land?.wolfOffice||view.root.city.parent!==view.scene)
 if(!inBattle&&!s.dialogue&&!page&&!transitionLeft&&s.scene==='room')updateRoom(dt)
 if(!inBattle&&!s.dialogue&&!s.incident&&!page&&!transitionLeft&&s.scene==='prison')updatePlayer(dt)
 else if(!inBattle&&!s.dialogue&&!page&&!transitionLeft&&s.scene==='wing')updateWing(dt)
 // Keep the outgoing canvases on screen until the clouds cover the viewport.
 // Scene state and music can advance while the old frame is still visible.
 if(transitionLeft&&wipe.covering()){requestAnimationFrame(frame);return}
 if(play.clientWidth!==lastPlayW||play.clientHeight!==lastPlayH)syncLayout()
 if(s.scene==='room'&&s.land&&s.land.hall!=='blackwall')s.pos=toStation(s.wingPos,stationFrame(s))
 if(s.scene==='wing')s.pos=toStation(s.wingPos,'practice')
 if(!atWolfDesk&&(!page||page==='clover'||page==='平定'||/^(l-|b-|zone|pt-|p-)/.test(page)||s.scene!==view.kind||redrawScene)){
  if(mobile)adjustScene(view.renderer,now,idle,
   s.incident?.bridge?'bridge':s.incident?'raid':s.scene==='room'?'room-'+s.land?.hall:s.scene)
  view.draw(s,dt,charge>0)
 }
 const speaking=s.phase!=='enter'&&!transitionLeft&&!px.harvest.holding
 if(paint(s,dt,speaking))line()
 play.dataset.stop=s.land?.prisonStop??''
 play.dataset.talk=s.phase!=='enter'&&!transitionLeft?s.dialogue:'';play.dataset.leg=String(s.leg)
 play.dataset.phase=s.incident?.rescue?'rescue':s.incident?.bridge?'bridge':s.incident?'raid':s.office?'handover':s.dialogue?s.phase:page?'menu':'play'
 play.dataset.line=String(s.line)
 view.syncDots(s.phase!=='enter'&&!transitionLeft&&!px.harvest.holding&&s.dialogue?scenes[s.dialogue]?.lines[s.line]?.[0]??'':'')
 const selecting=page==='clover'||px.closing
 const talkingInPrison=s.land?.hall==='blackwall'&&s.scene==='room'&&s.workTime>0&&(s.land.prisonStop==='warden'||current(s)?.transfer==='warden')
 const returning=s.scene==='room'&&current(s)?.transfer==='report'
 px.draw(view,!!(view.herding||returning||talkingInPrison||selecting||s.office||s.dialogue||s.incident||inBattle))
 const keepMarkers=!page||page==='建造'||page==='营造-生产'||page==='队列抽屉'||/^(pt-|zone)/.test(page)
 const nameAlpha=panCity?1:clamp((namesUntil-now)/nameFadeMs,0,1)
 const moving=inBattle||view.herding||returning||talkingInPrison||s.office?'':
  selecting?nearbyResources(s,view,selectedBuilding):!keepMarkers?'':s.incident?incidentDisplay():s.dialogue&&!(s.scene==='room'&&s.land?.hall==='dojo'&&s.dialogue==='advance')?(s.scene==='city'?encounterHints(s,view):''):markers(s,view,charge,nameAlpha)
 redrawScene=false
 if(lastMarks!==moving){
  if(!s.incident){scratch.innerHTML=moving;sync(marksEl,scratch)}
  else marksEl.innerHTML=moving
  lastMarks=moving
 }
 if(now-savedAt>2000){save();savedAt=now}
 const pos=s.scene==='wing'||s.scene==='room'?s.wingPos:s.pos
 const inside=s.scene==='prison'||s.scene==='wing'||s.scene==='room'&&s.land?.hall!=='blackwall'
 if(inside){
  play.dataset.station=s.pos.map(n=>n.toFixed(3)).join(',')
  play.dataset.lens=view.kind==='prison'?'perspective':'orthographic'
 }else if(play.dataset.station){delete play.dataset.station;delete play.dataset.lens}
 const where=pos[0].toFixed(3)+','+pos[1].toFixed(3)
 if(play.dataset.position!==where)play.dataset.position=where
 const post=s.scene==='prison'?objective()||'':''
 if(play.dataset.post!==post)play.dataset.post=post
 play.dataset.quest=String(current(s)?.id||'');play.dataset.cursor=String(s.land?.cursor??'')
 play.dataset.scene=s.scene;play.dataset.step=String(s.step);play.dataset.task=task(s).action
 requestAnimationFrame(frame)
}
async function opening(){
 entering=true;stopInput();close();stopSounds()
 px.notify('')
 play.dataset.opening='playing'
 try{
  const {prologue}=await import('./prologue')
  await prologue(play,()=>view.cityForOpening(s))
 }
 catch(error){
  console.error('上任演出未能播放',error)
  byId('prologue')?.remove()
  toast('开场未能播放，已回到奉行所')
 }finally{
  delete play.dataset.opening;stopInput();clock=performance.now()
  entering=false
 }
 if(s.step===0)transition()
}

async function enter(){
 const nextPaint=()=>new Promise<void>(done=>requestAnimationFrame(()=>done()))
 const load=byId('loading')
 const stageEl=document.getElementById('ld-stage'),pctEl=document.getElementById('ld-pct')
 const fillEl=document.getElementById('ld-fill'),tipEl=document.getElementById('ld-tip')
 const tips=[
  '提示：合理搭配前排与后排家臣，可激活全队阵型羁绊加成。',
  '提示：刑满放免的熟手工匠可派往制材所与稻田，助推赤松町复兴。',
  '提示：收押、审讯、劳役与释放串联运转，可源源不断筹措军资。',
  '提示：战前点击或拖拽阵位可调换家臣站位，克制赤鬼众伏兵。',
  '提示：招募专职牢头与书吏后，奉行可腾出手来亲率家臣收复失地。'
 ]
 if(tipEl)tipEl.textContent=tips[Math.floor(Math.random()*tips.length)]
 const progress=document.getElementById('ld-progress')
 // Completed startup tasks, not an estimate of the remaining download.
 // The inline cover uses an indeterminate animation until this module runs.
 const finished=(count:number,label:string)=>{
  const pct=Math.floor(100*count/5)
  if(fillEl)fillEl.style.width=pct+'%'
  if(pctEl)pctEl.textContent=pct+'%'
  if(stageEl)stageEl.textContent=label
  progress?.setAttribute('aria-valuenow',String(pct))
 }
 load.removeAttribute('data-waiting')
 finished(1,'整备赤松奉行所…')
 let fresh=true
 try{fresh=!localStorage.getItem(slot())}catch{}
 const showIntro=!reviewingLayout&&(introMode==='on'||(fresh&&introMode!=='off'))
 const introReady=showIntro?import('./prologue').catch(()=>undefined):undefined
 const webBuild=import.meta.env?.MODE==='mobile'
 // The split build can play while the full CJK fonts arrive. The loader
 // uses its own subsets, and the HUD re-rasterises fallback glyphs once.
 const fontsReady=webBuild?undefined:loadGameFonts()
 if(webBuild)void Promise.resolve(introReady).then(loadGameFonts).then(px.refreshGlyphs)
 await nextPaint();await nextPaint()
 if(fontsReady)await fontsReady
 finished(2,'点检家臣与兵甲…')
 await nextPaint()
 view=init()
 syncLayout()
 finished(3,'读取存档…')
 await nextPaint()
 if(reviewingLayout){demo=true;refreshSlot(demonstration())}
 else refreshSlot()
 finished(4,'绘制城町…')
 await nextPaint()
 if(!reviewingLayout&&s.scene==='prison'&&((!webBuild&&!mobile&&s.step<2)||s.step===2&&s.incident)){
  view.prepareStreet(s)
  await nextPaint()
 }
 // A fresh journey has already built the town. After a cold reload in
 // the second cell block or on the bridge, build it under the loader so
 // the gate scene doesn't block the first voice, subtitle and actor pose.
 if(!showIntro&&(s.incident?.bridge||s.step>=21&&s.step<=32)&&s.scene==='prison')view.prepareGate(s)
 // frame() intentionally skips simulation while entering. Prime the actual
 // canvas and HUD under the cover before handing off to that loop.
 if(!showIntro||!mobile&&!webBuild)view.draw(s,0,false)
 if(!showIntro)px.draw(view,!!(s.dialogue||s.office||s.incident))
 // Keep the loading cover until the scene code has arrived. opening()
 // handles a failed import and falls back to the playable station.
 if(introReady)await introReady
 await nextPaint()
 finished(5,'奉行入城…')
 await nextPaint()
 requestAnimationFrame(frame)
 const cut=load.animate([{opacity:1},{opacity:0}],{duration:showIntro?620:280,fill:'forwards'})
 void cut.finished.then(()=>{load.hidden=true})
 if(showIntro)await opening()
 entering=false
 lastInput=performance.now()
 clock=performance.now();save()
 // Only the isolated, memory-backed rehearsal page supplies a starting panel.
 const rehearsal=document.documentElement.dataset.rehearsal
 if(rehearsal&&current(s)?.id===118){
  const startPanel=new Map([['fair','马场比试'],['camp','营地物资'],['squad','英雄'],['patrol','烽火侦察']]).get(rehearsal)
  if(startPanel)requestAnimationFrame(()=>act(startPanel))
 }
}
void enter()
