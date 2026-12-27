import {doseLimit,useHerbs} from './stock-use'
import {messages} from './messages'
import {office,record} from './civic'
import {handleIndoor,hasIncome} from './indoor-rewards'
import {handleExpedition} from './expeditions'
import './expeditions.css'
import {handleService,peace} from './services'
import './game.css'
import {examine,exercises,type Inspection} from './inspection'
import {score,soundEffect,mixGame} from './mix'
import {fx} from './foley'
import {breakGround,construction,postWork,roomWork,transfer,wingWork,wingDone} from './work-sounds'
import {needsCash,takeCash,walkAnnex,walkWard,inWard,wardAdmission} from './station'
import {secondRow,current,halls,prisonTarget,onPlot,openStory,syncLand,mainQuestCount,landAct,landSceneEnd,landRoom,mayMarch,type Beat} from './land'
import {openLandScene} from './land-scenes'
import './entry.css'
import {prologue} from './prologue'
import './story.css'
import {scenes} from './story'
import {paint,nextLine,watchDialogue,prepareHandoff} from './dialog'
import {slidePlayer,slideHall} from './path'
import {officePose,seatedAt,backAt} from './office'
import {start, demonstration,task, free, visible,idleMinutes,workerReward,homeHandoff,collecting, finishPost, advance, order, confirmBuild, assign, collect, tick, dispatch, marches, marchDenied, train, targetPost, pickupAt,beginBeat} from './game'
import type {State,Cost} from './game'
import {posts,keys,lots,sites,home,distance} from './design'
import type {Point,Lot,Site,Scene} from './design'
import {View} from './view'
import {stage,syncStage} from './viewport'
import {mineChapter} from './case-mine'
import {newCase,openCase} from './judgment'
import {openJoin} from './join-scene'
import {openBattle} from './battle'
import {showBeaconDesk} from './beacon-desk'
import {showWolfWarrant} from './wolf-warrant'
import {openFirstTavern,offerHunter,claimRoadChest} from './first-tavern'
import {encounterHints} from './feedback.js'
import {createEncounter} from './encounter'
import {showWantedBoard,showExploration,showWolfBoard,wolfBoardStep} from './bounty-intro'
import {walkDojo} from './dojo'
import {playDojoBriefing} from './dojo-briefing'
import {startCampIncome,showCampIncome,scheduleArchive,finishArchive,collectArchive} from './camp-income'
import {playHorseFair} from './horse-fair'
import {roadHouse} from './road-house'
import {playWolfOffice} from './wolf-office'
import {horseCampAt,districtAt,campGate,battleStage} from './campaign'
import {autoSlot,battleSlot,validRoster,readManual,saveManual,replaceProgress} from './saves'
import {materials,tariff,contribute,leavePad,courtTime,workDuration,waiting,effects,effect,stepEffects,fraction} from './deposit'
import {migrateShot,resetShot,updateShot,shotFocus} from './timeline'
import {newCampaign,arrive,develop,confirmDistrictBuild,production,buildings,nextPoint,zones,points,reveal,moveParty,resolvePoint,isChestOpen} from './campaign'
import {rescueAt} from './engine/rescue'
import {districtWork} from './districtStory'
import {wingTask,winWing,workWing} from './wings'
import {forces,note} from './game'
import './guide.css'
import {commandBridge,skippableRaid,triggerRaid,tickIncident,incidentOverlay,stopSounds,toggleSound} from './incident'
import {setup,markers} from './hud.js'
import './research.css'
import './field-actions.css'
import './shogun.css'
import './upgrade.css'
import {setStructure,setAward} from './pxui/ceremony'
import {bountyPay,defensePay,firstGift,festivalPay,supplyPack,credit} from './quest-payout'
import {handleResearch} from './research'
import {handleField} from './field-actions'
import {handleDaily} from './daily-ui'
import {handleRetainer} from './retainers'
import {buildingMenu} from './building-menu'
import {createSamuraiUI} from './pxui/runtime'

const byId=(id:string)=>document.getElementById(id)!
const play=byId('play')
const marksEl=byId('markers')
const stick=byId('stick'),canvas=document.querySelector('canvas')!
setup()
function init(){
 try{return new View(canvas)}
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
const wipe=document.createElement('div')
wipe.id='wipe';wipe.hidden=true;play.append(wipe)
function transition(text:string){
 wipe.hidden=false;wipe.textContent=text;transitionLeft=1.02
 wipe.getAnimations().forEach(a=>a.cancel())
 wipe.animate([{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:1000,fill:'forwards'})
}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
let demo=false,s:State=start(),page='',offline='',writable=true
let charge=0,pausedPost=false,clock=performance.now(),savedAt=0
let receiptReady=0,receiptClosed=-Infinity
let replay:State|null=null
let redrawScene=true,lastMarks='',noticeUntil=0,lastStep=0
const held=new Set<string>()
let touch:{x:number,y:number,act:string,id:number}|null=null,drag:Point|null=null
const slot=()=>autoSlot(demo)
const sendChat=messages(()=>s,()=>page==='记录')
function toast(message:string){
 if(!message)return
 px.notify(message);noticeUntil=performance.now()+1750
}
function save(){
 if(entering||replay||reviewingLayout)return
 s.saved=Date.now()
 try{localStorage.setItem(slot(),JSON.stringify(s))}
 catch{if(writable)toast('本次进度无法写入本地存档');writable=false}
}
function load(){
 offline=''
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
    const seconds=clamp((Date.now()-data.saved)/1000,0,idleMinutes(data)*60),before=data.stock.coin,prev=data.step
    const msg=data.dialogue||data.incident?'':tick(data,seconds,true)
    if(!visible(data).town&&!homeHandoff(data))data.scene='prison'
    if(prev!==data.step&&scenes[data.step])beginBeat(data,String(data.step))
    if(msg)offline=msg
    else if(seconds>15&&hasIncome(data))offline='奉行所 · 有挂机收益可领取'
    else if(seconds>15&&before<data.stock.coin)offline='轮值入账 · 铜钱 +'+(data.stock.coin-before)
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
const encounter=createEncounter(play,()=>view,act)
let namesUntil=0,selectedBuilding=''
function pendingDistrict(id:string){
 return id.startsWith('b-')&&s.campaign.ready?.includes(Number(id.slice(2)))
}
function selectBuilding(id:string){
 if(pendingDistrict(id)){
  view.cityAim(buildings[Number(id.slice(2))].at,.95);return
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
 encounter.close()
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
  if(!mayMarch(s,i))return
  if(isChestOpen(s.campaign,i)){act('进军-'+i);return}
  px.dismiss();stopInput();page=id;encounter.open(s,i,demo);fx('map');return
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
 else if(id.startsWith('嘉奖令-')){px.notify('');fx('decree')}
 else if(id==='奉行令'&&current(s)?.title==='奉行所急报')fx('interphone')
 else if(/^(任务簿|奉行令|记录|邮件|职人名册|战报|悬赏)/.test(id))fx('page')
 else if(/^(zone|pt-|s-|搜索|攻城)/.test(id))fx('map')
 else if(id==='编队')fx('cardSet')
 else if(!(/^(背包|囊-)/.test(id)&&/^(背包|囊-)/.test(previous)))fx('uiOpen')
 return true
}
function aimTown(){
 const q=task(s)
 if(homeHandoff(s)){view.cityAim(lots.castle.at,1.14);return}
 if(q.action==='land-case'){
  // Keep the tower and its court gate together, clear of the side menus.
  const [x,z]=lots.castle.at
  view.cityAim([x,z+(lots.prison.at[1]-z)*.32])
 }else view.cityAim(lots[q.where as Lot]?.at??lots.castle.at)
}
function scene(kind:Scene){
 if(s.wingDeposit)leavePad(s.wingDeposit,.16)
 leavePad(s.deposit,.16)
 if(kind==='world'&&!visible(s).world||kind==='city'&&!visible(s).town||kind==='wing'&&!free(s)){
  fx('uiDeny');toast('请先完成当前任务');return
 }
 const prev=s.scene
 if(prev!==kind)fx(kind==='city'||kind==='world'?'map':'uiOpen')
 stopInput();close();namesUntil=0;s.scene=kind;pausedPost=false;s.workTime=0
 if(kind==='city'){
  aimTown()
  if(s.step===16)cue('mill')
  if(s.step===18)cue('rebuild')
  if(s.step===32)cue('farm')
 }
 if(kind==='prison'&&prev==='city'){
  delete s.homeAt
  if(s.step===17)cue('release')
  if(s.step===21&&!s.seen.includes('21'))cue('21') // legacy save at the entry
  save()
 }
 if(kind==='wing'){s.wingPos=[0,4];wingEvent()}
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
 effects.length=0;transitionLeft=0;wipe.hidden=true
 // A manual save resumes at its original game time, without offline income.
 s=next??load()
 if(s.step===30&&s.deposit.id==='30-0-shop')s.deposit.id='30-0-bench'
 if(next)migrateShot(s)
 s.trial??=newCase()
 presented=pending=-1;arrivalDelay=0
 if(!demo){openStory(s);syncLand(s);restoreDefense();startCampIncome(s);finishArchive(s)}
 prepareHandoff(s)
 if(s.scene==='city')aimTown()
 if(s.incident?.rescue)view.cityAim(rescueAt,.56)
 if(s.scene==='wing'&&!s.dialogue)wingEvent()
 if(s.bridgeEntry==='progress')show('任务簿')
 if(!s.dialogue&&!current(s)&&workerReward(s)===2)show('招工')
 if(s.land?.heldDispatch!==undefined&&s.scene==='city'&&s.campaign.workers.includes(s.land.heldDispatch)){
  const i=s.land.heldDispatch
  view.cityAim(buildings[i].at,.95);show('staff-'+i)
 }
 if(s.land?.workerCard!==undefined&&s.scene==='prison'&&s.land.workerCard<workerReward(s))show('库管-'+s.land.workerCard)
 if(s.farmDispatchOpen&&s.step===36&&s.assigned.farm&&s.produceAt!==undefined)show('staff-farm')
 lastStep=s.step
 if(!next){
  if(offline)toast(offline)
  save()
 }
}
function objective(){return targetPost(s)}
function finishRaid(){
 if(replay){stopSounds();stopInput();s=replay;replay=null;return}
 if(s.incident?.rescue){
  delete s.incident;stopSounds();stopInput();s.artisans++;note(s,'已救下营造匠师三桥绢，工匠 +1')
  view.cityAim(scenes['b4-3'].look,.89);cue('b4-3');save();return
 }
 if(s.incident?.bridge){
  delete s.incident;stopSounds();stopInput();s.hero++
  note(s,'桥头误会已解，黑濑重信加入，武艺 +1')
  s.scene='city';aimTown();cue('32');save();return
 }
 delete s.incident;s.pos=[0,21.68];stopSounds();stopInput();cue('2');save()
}
function cue(key:string,firstLine=0){
 if(s.dialogue||!scenes[key]||s.seen.includes(key))return
 stopInput();close();px.notify('')
 beginBeat(s,key);s.line=firstLine;resetShot(s);paint(s,0,s.phase!=='enter'&&!transitionLeft)
}
function line(skip=false){
 if(transitionLeft>0&&!skip)return
 const oldLine=s.line
 if(s.phase==='enter'){
  if(!skip)return
  paint(s,0,true,false)
 }
 const cutaway=s.dialogue==='7'||s.dialogue==='22'||s.dialogue==='9'?shotFocus(s):null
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
 if(done==='shortage'){s.bridgeEntry='progress';show('任务簿')}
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
   scene('prison')
   if(b.id===52||b.id===74||b.id===89||b.id===110){s.pos=[.22,12.78];transition('招募工人')}
  }
  return
 }
 if(b.hall){
  if(s.scene!=='room'||s.land!.hall!==b.hall){
   const resumed=s.land!.hall===b.hall
   s.land!.hall=b.hall
   scene('room')
   if(onPlot(s)){
    if(!resumed||!s.land!.annexMap)s.wingPos=[b.hall==='east'?7.57:19.54,-10.86]
    s.land!.annexMap=true;s.pos=[...s.wingPos]
    if(b.id===44&&!s.seen.includes('plot'+b.id))s.land!.survey=s.clock
   }else if(b.hall==='blackwall'){
    if(!resumed)s.wingPos=[0,b.transfer==='scan'?15:b.transfer==='gate'?5.4:b.transfer==='cell'?.8:-12.8]
    s.escorting=b.transfer!=='warden'
   }else if(b.hall==='dojo'){if(!resumed)s.wingPos=[2.28,5.28]}
   else if(b.id===103){s.wingPos=[-1.13,4.68];s.land!.clinicAt=s.clock}
   else s.wingPos=b.id===102?[-3.1,3.55]:[0,4.7]
   transition(b.id===103?'救治伤员':b.id===93?'扩建奉行所':halls[b.hall])
  }
  return
 }
 if(s.scene!=='city')scene('city')
 const at=(b.kind==='battle'?points[nextPoint(s.campaign)]?.at:b.at)??(b.scene==='ranch'?campGate:b.scene==='rescue'?points[9].at:b.scene==='cart'?points[11].at:lots.prison.at)
 view.cityAim(at,b.kind==='explore'?1.18:b.kind==='battle'?.86:.98)
}
function officeAfterWolf(){
 stopInput();close();inBattle=true;px.notify('')
 playWolfOffice(play,()=>{
  delete s.land!.wolfOffice
  inBattle=false;clock=performance.now();stopInput()
  transition('赤松城下');save()
 })
}
function wolfBoard(){
 if(inBattle||!wolfBoardStep(current(s)))return
 stopInput();close();inBattle=true;px.notify('');save()
 showWolfBoard(play,s,save,()=>{
  inBattle=false;clock=performance.now();lastStep=s.step
  const b=current(s)
  if(b)landGuide(b,true)
 })
}
function tavern(part:'host'|'staff'|'draw'){
 if(inBattle)return
 stopInput();close();inBattle=true;px.notify('');save()
 openFirstTavern(play,s,demo,part,msg=>{
  inBattle=false;clock=performance.now();lastStep=s.step
  stopInput();complete(msg);save()
 })
}
const guidedSite=(b?:Beat)=>!!b&&b.kind==='build'&&(b.id>=49&&b.id<=51||b.id>=84&&b.id<=88||b.id===107)
function landGuide(b:Beat,fromBoard=false){
 if(inBattle||s.campaign.moving)return
 if(!fromBoard&&wolfBoardStep(b)){
  if(wolfBoardStep(b)==='poster'){view.cityAim(s.campaign.party,.85);return}
  wolfBoard();return
 }
 landFocus(b)
 if(b.kind==='case'){hearing();return}
 if(b.kind==='letter'&&((b.actor===170&&!b.id)||b.before==='pasture'||b.before==='roadblock'||(b.id===64||b.id===108)&&b.hall==='office')){
  complete(landAct(s,s.land!.cursor));save();return
 }
 if(b.kind==='post'){indicate();return}
 if(b.kind==='hall'){pausedPost=false;toast(b.detail);return}
 if(b.scene==='rescue'){
  complete(landSceneEnd(s,'rescue','saved'));save();return
 }
 if(b.kind==='scene'){
  stopInput();close();inBattle=true;px.notify('');save()
  const id=b.scene!
  openLandScene(play,id,result=>{
   if(current(s)!==b)return
   inBattle=false;clock=performance.now()
   if(id==='heir'){markDefense(false);markDefense(true)}
   const message=landSceneEnd(s,id,result)
   if(id==='wolf'&&message){s.land!.wolfOffice=true;save();officeAfterWolf();return}
   if(s.escorting)transition('黑壁狱 · 押送入狱')
   complete(message);save()
  },{paid:s.land!.defensePaid,claim:()=>{
   if(current(s)!==b||id!=='escort'||s.land!.defensePaid)return
   credit(s,defensePay);s.land!.defensePaid=true;save()
  },siege:s.land!.defended?'victory':undefined,verified:s.land!.wolfEvidence??0,record:n=>{s.land!.wolfEvidence=n;save()}})
  return
 }
 if(b.kind==='upgrade'||b.kind==='second'&&b.lot){selectBuilding('l-'+b.lot);return}
 if(b.kind==='battle'||b.kind==='flag'||b.title==='重燃烽火')return
 if((b.kind==='explore'||b.kind==='bounty')&&b.index!<=3){
  const cursor=s.land!.cursor
  const advanceMap=()=>{landAct(s,cursor);lastStep=s.step;save()}
  if(b.kind==='bounty'&&b.before==='recover'){
   stopInput();close();inBattle=true;px.notify('');save()
   offerHunter(play,()=>{inBattle=false;clock=performance.now();advanceMap();toast('山冈甚六加入')});return
  }
  if(b.index===3||b.kind==='explore'&&b.index!==1||b.kind==='bounty'&&s.land!.bounties.includes(b.index!)){
   advanceMap();return
  }
  stopInput();close();inBattle=true;px.notify('');save()
  const after=()=>{inBattle=false;clock=performance.now();advanceMap()}
  if(b.kind==='explore')showWantedBoard(play,after)
  else showExploration(play,b.index!,after)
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
 if((b.id===53&&s.seen.includes('sendKeepers')||b.id===75||b.id===90||b.id===111)&&(s.scene==='prison'||inWard(s)))return
 if(s.land?.briefing){
  stopInput();close();inBattle=true;px.notify('');save()
  playDojoBriefing(play,()=>{delete s.land!.briefing;inBattle=false;clock=performance.now();stopInput();save()})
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
 if(s.land?.commendationClaim){show('嘉奖令-领');return}
 const cursor=s.land!.cursor
 if(presented===cursor)return
 if(s.land?.firstTavern){presented=cursor;tavern('draw');return}
 if(b.before&&!s.seen.includes(b.before)&&scenes[b.before]){
  // The speaker is still at the location where the last action finished.
  // Do not change rooms until the player has read the response.
  if(b.before==='drill'){scene('prison');s.pos=[1.29,25.96]}
  if(['repairs','alliance'].includes(b.before)&&s.scene!=='city')scene('city')
  cue(b.before);save();return
 }
 if((b.id===102||b.id===112)&&!s.land!.commendationsUsed?.includes(b.id===102?'heir':'wolf')){
  s.land!.commendationUse=b.id===102?'heir':'wolf'
  save();show('嘉奖令-用');return
 }
 if(pending!==cursor){
  pending=cursor;delay=b.scene==='heir'&&s.land?.hall==='office'&&s.scene==='room'?2.14:b.delay??(['letter','bounty','flag','summon'].includes(b.kind)?.58:0);charge=0;pausedPost=false
  if(wolfBoardStep(b))view.cityAim(s.campaign.party,.85)
  else if((b.id===52||b.id===93||b.id===110)&&s.scene==='city')view.cityAim(lots.prison.at,.9)
  else if(b.scene==='rescue')view.cityAim(lots.prison.at,.96)
  else if(b.kind!=='case'&&b.scene!=='heir')landFocus(b)
  save()
 }
 if(delay>0){delay-=dt;return}
 presented=cursor
 if(b.scene!=='rescue'&&['scene','letter','explore','reward','bounty'].includes(b.kind))landGuide(b)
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
// The access strip joins the same corridor as the original six cells.
function walkPlot(p:Point,dx:number,dz:number){
 walkAnnex(p,dx,dz,!!s.land?.done.includes(44),!!s.land?.done.includes(93))
}
function collectFees(p:Point){
 const cash=takeCash(s,p)
 if(!cash)return
 effect(s,p,p,'word','+'+cash.toLocaleString('zh-CN'))
 transfer('coin');save()
}
function roomStick():Point{
 return drag||[+(held.has('d')||held.has('arrowright'))-+(held.has('a')||held.has('arrowleft')),
  +(held.has('s')||held.has('arrowdown'))-+(held.has('w')||held.has('arrowup'))]
}
function updateRoom(dt:number){
 const b=current(s)
 if(inWard(s)&&s.land?.done.includes(66)&&b?.hall!=='clinic'){
  const [x,z]=roomStick(),k=dt*4/(Math.hypot(x,z)||1)
  if(!wardAdmission(s))walkWard(s.wingPos,x*k,z*k,true,false)
  return
 }
 if(b?.kind!=='hall'||!b.hall||b.hall!==s.land!.hall||!b.at)return
 const target=prisonTarget(s,b),p=s.wingPos,at=target.at!,stop=s.land?.prisonStop
 if(onPlot(s)){
  // Old annex saves used coordinates relative to a detached room.
  if(b.hall==='west'&&p[0]<-7){
   p[0]=19.54;p[1]=-10.86;delete s.land!.survey
  }
  if(!s.land!.annexMap){
   if(p[1]>-4||b.hall==='east'&&b.id>44&&(p[0]>21.27||p[1]>-9.95||p[0]<15.05&&p[1]<-11.77)){
    p[0]=b.hall==='east'&&b.id>44?15.95:b.hall==='east'?7.57:19.54;p[1]=-10.86
   }
   s.land!.annexMap=true
  }
  s.pos=[...p]
  const survey=s.land!.survey
  if(survey!==undefined){
   if(s.clock-survey<6.95)return
   s.seen.push('plot'+b.id);delete s.land!.survey;save()
  }
 }
 const [x,z]=roomStick()
 const treating=(b.id===65||b.id===356)&&s.land!.bandage
 const locked=(treating||b.id===113&&!!s.land?.weights)&&(s.workTime>0||distance(p,at)<.89)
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
  const obs:[number,number,number][]=[]
  if((b.hall==='east'||b.hall==='west')&&s.land!.done.includes(b.hall==='west'?96:47))obs.push([-3.26,-1.04,.82])
  if(onPlot(s)){walkPlot(p,x*k,z*k);s.pos=[...p]}
  else if(b.hall==='dojo')walkDojo(p,x*k,z*k,s)
  else if(b.hall==='clinic')walkWard(p,x*k,z*k,b.id!==102,b.id===103||b.id===356)
  else slideHall(p,x*k,z*k,obs,false)
 }
 if(onPlot(s))collectFees(p)
 if(distance(p,at)>.89){
  leavePad(s.deposit,dt);s.workTime=0;charge=0;return
 }
 if(b.id===60&&s.workTime===0){
  const d=distance(p,at)
  if(d>.04){
   const k=Math.min(1,dt*3.4/d);p[0]+=(at[0]-p[0])*k;p[1]+=(at[1]-p[1])*k;return
  }
 }
 if(b.cost){
  if(x||z){leavePad(s.deposit,.16);charge=0;return}
  if(b.id===94)s.land!.cellPad=secondRow.indexOf(target as Beat)
  const done=contribute(s,'hall'+s.land!.cursor,dt,()=>{},b.cost,(m,age)=>{effect(s,p,at,m,'',age);transfer(m)})
  charge=fraction(s.deposit,b.cost)
  if(b.id===94&&!charge&&!s.deposit.phase)delete s.land!.cellPad
  if(!done){
   if(s.deposit.short&&!s.deposit.warned&&s.clock>shortAt){s.deposit.warned=true;shortAt=s.clock+2;fx('uiDeny');toast(needsCash(s,b)?'沿白点回放行桌收钱，已交材料保留。':s.deposit.blocked?.includes('coin')?'铜钱不足，去走廊收钱，已交的材料会保留。':'先回城收资源，已交的材料会保留。')}
   return
  }
 }else{
  const duration=target.seconds||1,before=s.workTime/duration
  s.workTime+=dt;charge=s.workTime/duration
  if((b.id===65||b.id===103)&&!treating){if(!before)fx('page')}
  else if(b.hall!=='blackwall')roomWork(b.hall,before,charge)
  else if(before===0)fx(stop?stop==='warden'?'page':'bolt':b.transfer==='scan'?'alert':b.transfer==='warden'?'page':'bolt')
  if(charge<1)return
 }
 settleRoom(b,at)
}
function settleRoom(b:Beat,at:Point){
 const stop=s.land?.prisonStop
 const msg=landRoom(s,b)
 if(msg){
  if(stop||b.id===65&&s.land?.bandage||b.id===113&&s.land?.weights){stopInput();charge=0;save();return}
  if(b.id===65||b.id===356||b.hall==='dojo')stopInput()
  if(b.transfer==='scan')s.wingPos=[1.37,5.22]
  if(b.transfer==='gate')s.wingPos=[0,1.86]
  charge=0;effect(s,at,at,'stamp','成')
  if(b.cost)fx(b.cost.wood||b.cost.iron?'buildDone':'recruit')
  else fx(b.hall==='dojo'?'block':b.hall==='clinic'?'heal':'seal')
  complete(msg)
 }
}
function indicate(){
 const post=objective()
 if(!post)return
 pausedPost=false
 toast(s.step===1?'按住拖动，跟着地面指引走到羁押室':'跟着地面指引走到'+posts[post].name+'，站进圈里')
}
function guide(){
 close()
 if(s.step===15)return
 if(homeHandoff(s)){aimTown();return}
 const b=current(s)
 if(b&&s.scene!=='wing'){
  if(b.id===98&&onPlot(s)||b.id===106&&inWard(s)||b.id===117&&s.scene==='room'&&s.land?.hall==='dojo'){presented=pending=-1;scene('city');return}
  if((b.id===53||b.id===75||b.id===90||b.id===111)&&s.scene==='prison'){presented=pending=-1;scene('city');transition('调派新工人');return}
  if(pending!==s.land!.cursor||delay>0){presentLand(0);if(delay>0||page||inBattle||s.dialogue||presented===s.land!.cursor)return}
  landGuide(b);return
 }
 const q=task(s)
 if(s.scene==='wing'){
  const w=wingTask(s.wings)
  if(!w){scene('city');return}
  if(w.site){scene('world');show('s-'+w.site);return}
  pausedPost=false;toast('跟着地面指引走到'+w.title);return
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
function complete(msg:string){
 if(!msg)return
 toast(msg)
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
   if(s.step===38){if(!s.seen.includes('38'))s.seen.push('38');arrivalDelay=.82}
   else cue(String(s.step))
  }
  lastStep=s.step
 }
 save()
}
function hearing(){
 if(inBattle||!free(s)||s.trial?.done)return
 stopInput();close();inBattle=true;save()
 openCase(play,s,settle=>{
  openBattle(play,{title:'铁山 · 生擒朝仓义胤',stage:3,force:forces(s),boss:true,guided:true,demo,onCancel:()=>settle(false)},settle)
 },()=>{syncLand(s);save()},()=>{
  syncLand(s);lastStep=s.step
  inBattle=false;clock=performance.now()
  if(s.trial?.done){
   note(s,'少主已被收押，铁山复工了')
   view.cityAim(buildings[0].at,.95)
  }
  save()
 },(kind,done)=>examine(play,kind,done),openJoin,(...args)=>mineChapter(...args,px.mineDisplay))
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
 stopInput();close();inBattle=true;save()
 const restore=()=>{inBattle=false;clock=performance.now()}
 openBattle(play,{title:intro?task(s).title:zones[p.area-1].name+' · '+p.label,
  stage:intro?(s.step===16?1:2):battleStage(s.campaign,index),
  road:!intro&&index<=14,guided:intro||!!s.land?.active,boss:!!p&&(p.kind==='boss'||loss),force:forces(s),scriptedLoss:loss,demo,onCancel:restore,onRecruit:index>=5&&index<=14?()=>act('酒馆'):undefined},won=>{
   restore()
   if(intro){
    if(won){if(s.step===32&&!s.seen.includes('33'))s.seen.push('33')
     transition(s.step===16?'火熄了，返回奉行所':'稻田保住了');complete(advance(s))}
    else toast('先回城，准备好了再打')
   }else{
    const prior=s.campaign.cleared
    const msg=resolvePoint(s,index,won)
    syncLand(s);lastStep=s.step
    if(msg)toast(note(s,msg))
    if(won&&p.label==='4-3'){
     px.notify('');cue('surrender')
    }else if(loss)cue('ambush')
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
 if(inBattle||view.herding||view.raisingFlag||s.office||s.dialogue||transitionLeft>0)return
 if(id.startsWith('囊-')&&s.civic?.unseen?.includes(id.split('-')[2])){
  s.civic.unseen=s.civic.unseen.filter(k=>k!==id.split('-')[2]);save()
 }
 if(id==='用药'&&free(s)&&doseLimit(s)>1){
  presentGamePanel('批量用药',page)
  return
 }
 if(page==='批量用药'&&id==='dose-confirm'){
  const {count:n,back}=px.dose
  if(useHerbs(s,n)){save();fx('heal');toast('已恢复体力')}
  else toast('体力或药草数量已变化')
  show(back);return
 }
 if(id==='音效'){const on=toggleSound();if(on)fx('uiConfirm');toast(on?'游戏声音已开启':'游戏声音已关闭');return}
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
 if(id==='史料馆经验'){toast(collectArchive(s,demo));return}
 if(id==='马场比试'&&s.land?.done.includes(111)){
  stopInput();close();inBattle=true;px.notify('');save()
  playHorseFair(play,s,demo,()=>{inBattle=false;clock=performance.now();stopInput();save()},finish=>{
   openLandScene(play,'ranch',result=>finish(Number(result)||0),{livestock:true,verified:0,record:()=>{}})
  },save)
  return
 }
 if(id==='营地物资'){
  stopInput();close();inBattle=true;px.notify('')
  showCampIncome(play,s,demo,message=>{
   inBattle=false;clock=performance.now();stopInput()
   if(message)toast(message)
  })
  return
 }
 if(id==='追捕'){void opening();return}
 if(id==='街劫'){save();stopInput();replay=s;s={...start(),step:2,pos:[...posts.intake.gate],dialogue:''};triggerRaid(s);return}
 if(id==='关'){if(previous.startsWith('staff-'))save();fx('uiBack');return}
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
  note(s,msg);syncLand(s);lastStep=s.step;save()
  finishedStructure('b-'+i,buildings[i].name,s.campaign.levels[i])
  return
 }
 if(id.startsWith('finish-')){
  if(s.scene!=='city')return
  const k=value as Lot,msg=confirmBuild(s,k)
  if(msg){
   fx(s.levels[k]>1?'upgrade':'buildDone');complete(msg);save()
   finishedStructure('l-'+k,lots[k].name,s.levels[k])
  }
  return
 }
 if(id==='烽火侦察'&&s.land?.done.includes(108)&&s.levels.castle<6){
  stopInput();close();inBattle=true;save()
  showBeaconDesk(play,()=>{inBattle=false;clock=performance.now();stopInput()},true)
  return
 }
 if(id==='烽火侦察'&&current(s)?.title==='重燃烽火'){
  const cursor=s.land!.cursor
  stopInput();close();inBattle=true;save()
  showBeaconDesk(play,confirmed=>{
   inBattle=false;clock=performance.now()
   if(confirmed){landAct(s,cursor);lastStep=s.step;save()}
  })
  return
 }
 if(id==='黑狼悬赏'||id.startsWith('办妥-')&&wolfBoardStep(current(s))){wolfBoard();return}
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
 if(id==='嘉奖-收'&&s.land?.commendationClaim){
  delete s.land.commendationClaim
  soundEffect('S02',.47);toast('已收下幕府嘉奖令');save();return
 }
 if(id==='嘉奖-用'&&s.land?.commendationUse){
  const kind=s.land.commendationUse
  s.land.commendationsUsed??=[]
  if(!s.land.commendationsUsed.includes(kind))s.land.commendationsUsed.push(kind)
  delete s.land.commendationUse
  soundEffect('S02',.47);fx('stampHeavy')
  toast(kind==='heir'?'嘉奖令生效 · 已获批修建疗伤所':'嘉奖令生效 · 已获批开设武道训练场')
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
 if((id==='英雄'||id==='酒馆'||id==='ret-pub-hero')&&s.land?.done.includes(106)&&!s.land.done.includes(121)){
  stopInput();close();inBattle=true;px.notify('');save()
  roadHouse(play,s,demo,id!=='英雄',()=>{inBattle=false;clock=performance.now();stopInput();save()})
  return
 }
 if(handleRetainer(s,id,panelApi,demo))return
 if(id.startsWith('办妥-')){
  const artisans=s.artisans,msg=landAct(s,Number(value))
  if(msg&&s.land?.cursor===+value&&artisans===s.artisans)fx('uiDeny')
  else if(msg){
   const kind=b?.kind
   if(kind==='reward'){soundEffect('S02',.47);fx('decree')}
   else if(kind==='flag'||kind==='summon')soundEffect('S02',.47)
   else if(kind==='bounty')fx('stampHeavy')
   else fx(kind==='explore'?'fog':kind==='second'||kind==='camp'?'recruit':'seal')
  }
  if(msg){
   complete(note(s,msg))
   if((b?.kind==='second'||b?.kind==='camp')&&previous.startsWith('staff-')&&!s.dialogue&&!page)show(previous)
   if(b?.kind==='reward'&&s.land?.rewards.includes(b.index!)&&!s.dialogue&&!page)showReceipt(bountyPay)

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
  if(id.startsWith('入驻-')&&(b.kind!=='assign'||b.index!==+value)||id.startsWith('召回-')&&[0,4,13,14].includes(+value)){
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
  toast(ok?'已保存当前进度':'存档失败，请检查本机存储空间')
  return
 }
 if(id==='确认读档'||id==='确认重开'){
  const manual=id==='确认读档'?readManual(demo):null
  if(typeof manual==='string'){
   show('头像');fx('uiDeny');toast('无法读取手动存档，已保留当前进度');return
  }
  const next=manual?.state??(demo?demonstration():start())
  next.trial??=newCase()
  if(!replaceProgress(demo,next,manual?.battle??null)){
   show('头像');fx('uiDeny');toast('无法更新本机存档，已保留当前进度');return
  }
  refreshSlot(next)
  fx('uiConfirm')
  if(manual){
   // Do not pull the player back to a quest they already saw before saving.
   if(manual.presented===s.land?.cursor)presented=manual.presented
   toast('已读取手动存档')
  }else if(!demo&&introMode!=='off')void opening()
  else toast('已从头开始')
  return
 }
 if(id==='回廊收钱'&&s.scene==='room'&&current(s)?.cost){
  scene('prison');s.pos=[.2,13.28];save();return
 }
 if(id==='疗伤所'&&s.land?.done.includes(66)&&s.scene==='prison'&&!current(s)?.hall){
  scene('room');s.land.hall='clinic';s.wingPos=[0,4.65]
  // Looking in on the physician must not start the next city objective.
  pending=presented=s.land.cursor
  save();return
 }
 if(['prison','city','world','wing'].includes(id)){
  if(id==='prison'&&homeHandoff(s)&&(s.homeAt??0)>s.clock)return
  const dispatchWorkers=id==='city'&&s.scene==='prison'&&(b?.id===53||b?.id===75||b?.id===90||b?.id===111)
  scene(id as Scene);if(dispatchWorkers){presented=pending=-1;transition('调派新工人')}return
 }
 if(id==='s-home'){scene('city');return}
 if(id==='zone'||id==='推图'){if(s.scene!=='city')scene('city');focusCampaign();return}
 if(id==='审案'){scene('city');hearing();return}
 if(id==='开雾'){
  if(!s.trial?.done&&!s.campaign.opened){hearing();return}
  if(districtWork(s.campaign)>=0){focusCampaign();return}
  if(s.levels.castle<zones[s.campaign.cleared]?.gate){selectBuilding('l-castle');return}
  const revealed=reveal(s)
  fx(revealed?'fog':'uiDeny');toast(revealed);const n=nextPoint(s.campaign)
  if(n>=0)view.cityAim(points[n].at,.87)
  save();return
 }
 if(id.startsWith('pt-')){view.cityAim(points[+value].at,.87);show(id);return}
 if(id.startsWith('进军-')){
  if(moveParty(s,+value)){fx('assist');view.cityAim(points[+value].at,.9);if(+value===10&&!s.seen.includes('p2-5')){
    inBattle=true;save()
    showWolfWarrant(play,()=>{inBattle=false;clock=performance.now();cue('p2-5');save()})
   }else if(points[+value].area>2)cue('p'+points[+value].label)
   save()}
  else fx('uiDeny')
  return
 }
 if(id.startsWith('l-')||id.startsWith('b-')){
  if(homeHandoff(s)||collecting(s)||task(s).action==='defend'){aimTown();return}
  if(s.scene!=='city')scene('city')
  if(s.dialogue||s.scene!=='city')return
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
   if(current(s)?.index===i&&guidedSite(current(s)))s.warehouseAt=s.clock+5
   view.cityAim(buildings[i].at,.95);fx('uiConfirm');save();return
  }
  if(c.workers.length!==workers)fx(c.workers.length>workers?'recruit':'cardLift')
  else if(c.stored[i]<stored)transfer(production(i),true)
  else fx('uiDeny')
  syncLand(s);lastStep=s.step
  if(m){const at=buildings[+value].at;effect(s,at,at,'word',m);note(s,m)}
  if(id.startsWith('入驻-')&&c.workers.length>workers&&[3,4,5,15,18,1].includes(i)&&previous==='staff-'+i){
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
  fx('uiDeny')
 }
 else if(id.startsWith('派遣-')){msg=assign(s,value as 'farm'|'mill');fx(msg?'recruit':'uiDeny')}
 else if(id.startsWith('collect-')){
  const k=value as 'farm'|'mill',count=s.stockpile[k]
  msg=collect(s,k)
  if(s.stockpile[k]<count)transfer(k==='mill'?'wood':'food',true)
  else fx('uiDeny')
 }
 else if(id==='换阵'){s.formation=(s.formation+1)%3;show(previous)}
 else if(id==='修习'){const level=s.hero;msg=train(s);fx(s.hero>level?'upgrade':'uiDeny')}
 else if(id.startsWith('出阵-')){
  if(peace(s)&&!confirmed&&!marchDenied(s,value as Site)){show('撤防-'+id);return}
  const before=marches(s).length
  scene('world');msg=dispatch(s,value as Site)
  const sent=marches(s).length>before
  if(sent&&confirmed)office(s).shieldUntil=0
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
 if(msg&&['派遣','collect'].includes(id.split('-')[0])){
  const a=lots[value as Lot].at;effect(s,a,a,'word',msg)
 }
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
  if((current(s)?.id===52||current(s)?.id===93||current(s)?.id===110||current(s)?.scene==='rescue')&&distance(pt,lots.prison.at)<3.1){guide();return}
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
  if((Math.abs(pos[0])>8&&pos[1]<-4&&pos[0]>0)&&s.land?.done.includes(44)){
   if(Math.abs(pos[0])<9.1&&Math.sign(x)!==Math.sign(pos[0]))slidePlayer(pos,x*k,z*k,s.step>=12)
   else walkPlot(pos,x*k,z*k)
  }else slidePlayer(pos,x*k,z*k,s.step>=12)
  if(s.land?.done.includes(59)&&pos[1]>=15.58&&pos[1]<=20.46)pos[0]=Math.max(-5.64,pos[0])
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
 if(!p||distance(pos,p==='lobby'?posts.lobby.at:posts[p].gate)>(p==='lobby'?2:cost?.89:.825)){
  leavePad(s.deposit,dt);charge=0;pausedPost=false;s.workTime=0;return
 }
 if(pausedPost)return
 if(s.step===5&&p==='lobby'&&!s.seen.includes('6')){
  cue('6');save()
  return
 }
 if(waiting(s)>0)return
 // Crossing the marker on the way down the aisle should not pull the
 // camera into a hearing or start the hand-off before the officer stops.
 if(p==='court'&&!cost&&!s.workTime&&(x||z))return
 const at=posts[p].gate
 if(cost){
  if(x||z){leavePad(s.deposit,.16);charge=0;return}
  const done=contribute(s,p,dt,()=>{},cost,(k,age)=>{effect(s,pos,at,k,'',age);transfer(k)})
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
 const coins=s.stock.coin,pickup=pickupAt(s)===p
 const message=finishPost(s,p)
 if(message){
  if(cost)fx(cost.food?'recruit':'buildDone')
  else if(p==='intake'||p==='fetch'||p.startsWith('cell'))soundEffect('latch',.43)
  else if(p==='lever')fx('bolt')
  else if(p==='shop')fx('saw')
  else if(p==='record'||p==='exit'||p.startsWith('court')&&!pickup)fx('seal')
  else if(p==='claim')fx('recruit')
 }
 if(s.stock.coin>coins)effect(s,at,at,'word','铜钱 +'+(s.stock.coin-coins))
 // Queue 'first' dialogue via complete() BEFORE auto-advancing the second chained prisoner
 // so Yashichi's willingness line plays cleanly while Genji remains tethered beside the magistrate.
 const chainSecond=s.step===17&&p==='exit'&&s.progress===1&&!s.escorting&&targetPost(s)==='bench'
 pausedPost=chainSecond?false:p===objective()
 complete(message)
 if(s.step===7&&p==='staff')toast('新家臣加入 · 清水千代（前排枪将）')
 if(chainSecond&&targetPost(s)==='bench'){
  finishPost(s,'bench')
  save()
 }
}
function updateWing(dt:number){
 const q=wingTask(s.wings)
 if(!q||q.site)return
 const p=s.wingPos
 const [x,z]=drag||[+(held.has('d')||held.has('arrowright'))-+(held.has('a')||held.has('arrowleft')),
  +(held.has('s')||held.has('arrowdown'))-+(held.has('w')||held.has('arrowup'))]
 if(x||z){
  const k=dt*4/Math.hypot(x,z)
  const r=s.wings.rooms[q.wing]
  const obs:[number,number,number][]=(q.kind==='hire'||r.staff>0)?[[1.47,3.17,.85]]:[]
  slideHall(p,x*k,z*k,obs,true)
 }
 const priced=materials(q.cost).length>0
 if(distance(p,q.at)>.9||priced&&(x||z)){
  if(s.wingDeposit)leavePad(s.wingDeposit,(x||z) ? .16 : dt)
  charge=0;pausedPost=false;return
 }
 if(pausedPost)return
 const before=charge
 if(priced){
  const done=contribute(s,'wing-'+q.wing+'-'+s.wings.phase+'-'+q.done,dt,()=>{},q.cost,(k,age)=>{effect(s,p,q.at,k,'',age);transfer(k)})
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
 const msg=workWing(s.wings,s.stock,q.wing,q.post,priced?s.wingDeposit?.paid:undefined)
 if(priced&&msg)s.wingDeposit=undefined
 if(msg){
  wingDone(q)
  effect(s,p,p,'word',msg);note(s,msg)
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
 e.preventDefault()
 const [x,y]=pointer(e);touch={x,y,id:e.pointerId,act:action(e)}
 if(touch.act&&touch.act!=='音效')fx('uiTap')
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
  touch.x=x;touch.y=y;panCity=true;namesUntil=performance.now()+1500;return
 }
 if(touch.act||s.step===15||!['prison','wing','room'].includes(s.scene))return
 if(n<13&&!drag)return
 drag=[u,v];stick.hidden=false;stick.style.left=touch.x/8.24+'%';stick.style.top=touch.y/stage.h*100+'%'
 const a=25/Math.max(n,115)
 ;(stick.firstElementChild as HTMLElement).style.transform='translate('+u*a+'%,'+v*a+'%)'
})
play.addEventListener('pointerup',e=>{
 if(!touch||touch.id!==e.pointerId)return
 const {x,y,act:id}=touch,wasDrag=drag
 touch=null;drag=null;stick.hidden=true
 if(panCity){panCity=false;namesUntil=performance.now()+1500;return}
 if(page||wasDrag||inBattle||s.incident&&!id)return
 if(id)act(id)
 else tap(x,y)
})
play.addEventListener('pointercancel',stopInput)
window.addEventListener('keydown',e=>{
 if(entering||inBattle||view.herding||view.raisingFlag||s.office||px.reviewing)return
 const key=e.key.toLowerCase()
 if(page.startsWith('嘉奖令-')){
  if(!e.repeat&&(key===' '||key==='enter'))act(page.endsWith('领')?'嘉奖-收':'嘉奖-用')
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
  close();return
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
function frame(now:number){
 const elapsed=Math.max(0,(now-clock)/1000),dt=Math.min(.16,elapsed)
 clock=now
 if(!document.hidden&&(!entering||play.dataset.opening))mixGame(s)
 if(entering||document.hidden||inBattle){requestAnimationFrame(frame);return}
 if(px.reviewing){view.draw(s,0,false);px.draw(view,false);requestAnimationFrame(frame);return}
 if(transitionLeft>0){transitionLeft=Math.max(0,transitionLeft-dt);if(!transitionLeft)wipe.hidden=true}
 stepEffects(dt)
 if(!s.dialogue&&(!s.incident||s.bridgeEntry==='contact'&&s.workTime<1.5))prepareHandoff(s)
 if(s.bridgeEntry==='contact')s.workTime=Math.min(1.5,s.workTime+dt)
 else if(s.incident&&tickIncident(s,dt))finishRaid()
 const orderBefore=s.order,leftBefore=orderBefore?.left??0
 const result=s.dialogue||s.incident?'':tick(s,Math.min(elapsed,10))
 if(orderBefore)construction(s,orderBefore,leftBefore)
 if(s.land?.archiveDue&&finishArchive(s)){fx('buildDone');save()}
 if(s.warehouseAt!==undefined&&s.clock>=s.warehouseAt){
  const i=current(s)?.index;delete s.warehouseAt
  if(i!==undefined&&guidedSite(current(s))&&s.campaign.ready?.includes(i)){
   const msg=confirmDistrictBuild(s,i)
   if(msg){
    record(s,'build');fx('buildDone');effect(s,buildings[i].at,buildings[i].at,'stamp','成')
    syncLand(s);complete(msg)
   }
  }
 }
 if(s.order?.left===0&&s.scene==='city'&&!s.dialogue&&!s.incident&&
     (s.step===33&&s.order.lot==='farm'||(s.step===37||current(s)?.id===98||current(s)?.id===117)&&s.order.lot==='castle')){
  const k=s.order.lot
  close()
  const result=confirmBuild(s,k)
  fx(k==='castle'?'upgrade':'buildDone')
  effect(s,lots[k].at,lots[k].at,'stamp','成')
  complete(result)
 }else if(s.order?.left===0){
  const id='l-'+s.order.lot
  if(selectedBuilding===id||page===id)close()
 }
 if(s.dialogue||s.incident)s.clock+=dt
 if(!transitionLeft)updateShot(s,dt)
 if(!page&&!s.dialogue&&!s.incident&&s.scene==='city'&&s.campaign.moving){
  const i=arrive(s.campaign,dt)
  if(i>=0){
   if(points[i].kind==='chest'){
     const {coin,jade}=s.stock
     const ok=i===2||i===8?claimRoadChest(s,demo,i):resolvePoint(s,i,true)
     if(ok){
      fx('chest');save()
      presentGamePanel('回报',setAward({jade:s.stock.jade-jade,coin:s.stock.coin-coin},'关',i===2||i===8?'招募券 × '+(i===8?3:2)+'　已收入酒屋':''))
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
 if(!inBattle&&!s.dialogue&&!page&&!transitionLeft&&s.scene==='room')updateRoom(dt)
 if(!inBattle&&!s.dialogue&&!s.incident&&!page&&!transitionLeft&&s.scene==='prison')updatePlayer(dt)
 if(!s.dialogue&&!page&&s.scene==='wing')updateWing(dt)
 if(play.clientWidth!==lastPlayW||play.clientHeight!==lastPlayH)syncLayout()
 if(!page||page==='clover'||page==='平定'||/^(l-|b-|zone|pt-|p-)/.test(page)||s.scene!==view.kind||redrawScene)view.draw(s,dt,charge>0)
 const speaking=s.phase!=='enter'&&!transitionLeft
 if(paint(s,dt,speaking))line()
 play.dataset.stop=s.land?.prisonStop??''
 play.dataset.talk=s.phase!=='enter'&&!transitionLeft?s.dialogue:'';play.dataset.leg=String(s.leg)
 play.dataset.phase=s.incident?.rescue?'rescue':s.incident?.bridge?'bridge':s.incident?'raid':s.office?'handover':s.dialogue?s.phase:page?'menu':'play'
 play.dataset.line=String(s.line)
 encounter.draw()
 const selecting=page==='clover'||px.closing
 const courtLive=!!view.hearing&&view.hearing.mix>0&&view.hearing.progress!==null&&(s.dialogue==='11'||s.dialogue==='14')
 const talkingInPrison=s.land?.hall==='blackwall'&&s.scene==='room'&&s.workTime>0&&(s.land.prisonStop==='warden'||current(s)?.transfer==='warden')
 const returning=s.scene==='room'&&current(s)?.transfer==='report'
 px.draw(view,!!(view.herding||returning||talkingInPrison||selecting||s.office||s.dialogue||s.incident||inBattle))
 const keepMarkers=!page||page==='建造'||page==='营造-生产'||page==='队列抽屉'||/^(pt-|zone)/.test(page)
 const moving=view.herding||returning||talkingInPrison||selecting||s.office||!keepMarkers?'':s.incident?incidentDisplay():s.dialogue?(courtLive?markers(s,view,charge,false):s.scene==='city'?encounterHints(s,view):''):markers(s,view,charge,panCity||performance.now()<namesUntil)
 redrawScene=false
 if(lastMarks!==moving){
  if(!s.incident){scratch.innerHTML=moving;sync(marksEl,scratch)}
  else marksEl.innerHTML=moving
  lastMarks=moving
 }
 if(noticeUntil&&now>=noticeUntil){px.notify('');noticeUntil=0}
 if(now-savedAt>2000){save();savedAt=now}
 const pos=s.scene==='wing'||s.scene==='room'?s.wingPos:s.pos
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
 try{await prologue(play,()=>view.cityForOpening(s))}
 catch(error){
  console.error('上任演出未能播放',error)
  byId('prologue')?.remove()
  toast('开场未能播放，已回到奉行所')
 }finally{
  delete play.dataset.opening;stopInput();clock=performance.now()
  entering=false
 }
 if(s.step===0)transition('初到赤松牢屋敷')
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
 const setLoad=(pct:number,label:string)=>{
  if(fillEl)fillEl.style.width=pct+'%'
  if(pctEl)pctEl.textContent=pct+'%'
  if(stageEl)stageEl.textContent=label
 }
 const startTime=performance.now()
 setLoad(18,'整备赤松奉行所…')
 await nextPaint();await nextPaint()
 view=init()
 syncLayout()
 setLoad(56,'点检家臣与兵甲…')
 await nextPaint()
 let fresh=true
 try{fresh=!localStorage.getItem(slot())}catch{}
 const showIntro=!reviewingLayout&&(introMode==='on'||(fresh&&introMode!=='off'))
 if(reviewingLayout){demo=true;refreshSlot(demonstration())}
 else refreshSlot()
 frame(performance.now())
 setLoad(86,'启封音律与卷宗…')
 const minShow=showIntro?1280:420
 const left=Math.max(0,minShow-(performance.now()-startTime))
 if(left>180)await new Promise(resolve=>setTimeout(resolve,left-180))
 setLoad(100,'奉行入城…')
 await new Promise(resolve=>setTimeout(resolve,180))
 const cut=load.animate([{opacity:1},{opacity:0}],{duration:showIntro?620:280,fill:'forwards'})
 void cut.finished.then(()=>{load.hidden=true})
 if(showIntro)await opening()
 entering=false
 clock=performance.now();save()
 // Only the isolated, memory-backed rehearsal page supplies a starting panel.
 const rehearsal=document.documentElement.dataset.rehearsal
 if(rehearsal&&current(s)?.id===118){
  const startPanel=new Map([['fair','马场比试'],['camp','营地物资'],['squad','英雄'],['patrol','烽火侦察']]).get(rehearsal)
  if(startPanel)requestAnimationFrame(()=>act(startPanel))
 }
}
void enter()
