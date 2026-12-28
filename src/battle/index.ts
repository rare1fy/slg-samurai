import {fitSpeech} from '../speech-fit.ts'
import {acting} from '../expressions'
import {frameGate} from '../engine/frame-budget'
import {battlePortrait} from '../engine/portraits'
import {roadSave,prepareRoad,roadParty,roadLevel,roadLevelCap} from './road'
import {roadRating} from '../../art/edo-ui/runtime/progression.mjs'
import {roadCourse} from '../road-house'
import './road.css'
import {hand} from '../feedback.js'
import {BattleNumbers} from './numbers.ts'
import './battle.css'
import './heroes.css'
import gold0 from '../../ui/assets/b-petal-5-0.webp?inline'
import red0 from '../../ui/assets/b-petal-5-0-red.webp?inline'
import gold1 from '../../ui/assets/b-petal-5-1.webp?inline'
import red1 from '../../ui/assets/b-petal-5-1-red.webp?inline'
import gold2 from '../../ui/assets/b-petal-5-2.webp?inline'
import red2 from '../../ui/assets/b-petal-5-2-red.webp?inline'
import gold3 from '../../ui/assets/b-petal-5-3.webp?inline'
import red3 from '../../ui/assets/b-petal-5-3-red.webp?inline'
import gold4 from '../../ui/assets/b-petal-5-4.webp?inline'
import red4 from '../../ui/assets/b-petal-5-4-red.webp?inline'
import gold5 from '../../ui/assets/b-petal-5-5.webp?inline'
import red5 from '../../ui/assets/b-petal-5-5-red.webp?inline'
import '../ceremony.css'
import {relief,clearPrize,inspectPrize} from '../items.ts'
import {battlePrizes,performanceList,reportHeader,tabs,setBattleReport} from './report.ts'
import {battleAction} from '../pxui/road'
import {battleDeploy} from '../pxui/deploy'
import {battleOverlay,closeBattleTip} from '../pxui/battle.ts'
import {ids as characterIds,roster as cast} from '../../art/edo-cast/roster.js'
import {busts,fulls,raiderFaces} from '../cast-art.ts'
const kagehisa=fulls[141],chiyo=fulls[132],genzo=fulls[139],veteran=busts[138],bountyHunter=busts[137],genji=fulls[142],yashichi=fulls[149]
import {Skirmish,step,slots,heroes,available,createRoster,usableLineup,auto,deploy,power,formationBuff,vitality,stats,cost,strengthen,reward,
 ayaId,fighter,ironHeroes,ironPass,ironSlots,roadMerit} from './combat'
import type {Challenge,Roster,Unit} from './combat'
import {Field} from './field'
import {battleSite} from './sites'
import {rescueTarget,rescueLines,type Line} from './sake-yard'
import {hunter} from './hunter-post'
import {arakiId,challengeAt,rideIn,wolfRoad} from './wolf-relief'
import {wolfTalk} from './wolf-talk'
import {fx as playCue,stopFx} from '../foley'
import {BattleSounds} from './sounds'
import {farmLines,fieldLettersPerSecond,victoryDialogue} from './victory-dialogue'
import {dialogue as localizeLine} from '../lines.ts'
import {speak as speakVoice,stopVoice} from '../voice.ts'
import {holdIronVictory,payIronVictory,restoreIronVictory} from './iron-save'
import {lesson,quickDeploy,confirmDeployment,formationRules,takeLesson} from './lessons'
import {battleSlot as slot,validRoster} from '../saves'

const illustrations:Partial<Record<string,string>>={lord:kagehisa,guard:chiyo,elder:genzo,ronin:veteran,genji,carpenter:yashichi}
const offices:Record<string,string>={lord:'赤松奉行',guard:'枪士',elder:'老牢番',ronin:'归乡武士',genji:'赤鬼众',carpenter:'木匠'}
const troopTag=(role:string,front:boolean)=>role==='guard'?'枪':role==='genji'||role==='ronin'&&front?'刀':role==='elder'?'医':role==='carpenter'?'火':front?'盾':'弓'
// Shared by the standalone training panel and the gallery injected by hero21.
// The red series replaces a gold socket one petal at a time from star five.
const goldPetals=[gold0,gold1,gold2,gold3,gold4,gold5],redPetals=[red0,red1,red2,red3,red4,red5]
function rankPetal(petals:number,red=false){
 const art=(red?redPetals:goldPetals)[petals]
 return '<img class="bt-petal" src="'+art+'" alt="" draggable="false">'
}
function rankPetals(r:Roster&{steps?:number[]},i:number){
 const n=r.stars[i],part=r.steps?.[i]??0
 const slots=Array.from({length:5},(_,k)=>{
  const red=n>=5&&k<=n-5
  const petals=red?(k<n-5?5:part):k<n?5:k===n?part:0
  return rankPetal(petals,red)
 })
 return '<span class="x-stars bt-petals" role="img" aria-label="'+n+'星'+part+'阶">'+slots.join('')+'</span>'
}
function read(o:Challenge){
 const r=createRoster()
 try{
  const data=JSON.parse(localStorage.getItem(slot(o.demo))||'null') as Roster|null
  if(validRoster(data))Object.assign(r,data)
 }catch{/* The encounter can run with an in-memory roster. */}
 r.slots=usableLineup(r,o.stage)
 if(o.road)return prepareRoad(r,o.stage)
 if(ironPass(o)){
  r.slots=ironSlots(!quickDeploy(r,o))
  return r
 }
 if(o.stage===0)auto(r,o.stage)
 else if(o.stage===2&&quickDeploy(r,o))r.slots=[-1,-1,-1,0,-1]
 else if(o.stage===4&&quickDeploy(r,o))r.slots.fill(-1)
 else if(o.stage===1&&!r.wins.includes(1))r.slots=[-1,-1,-1,0,-1]
 else if(r.slots.every(id=>id<0))auto(r,o.stage)
 else if(o.stage<=3&&!r.slots.includes(0))deploy(r,0)
 if(!quickDeploy(r,o)&&o.stage>1&&!(o.guided&&o.stage===2)&&!r.wins.includes(o.stage))for(const id of available(o.stage))deploy(r,id)
 return r
}

type Phase='formation'|'fighting'|'won'|'lost'
const button=(key:string,label:string,style='',blocked=false)=>`<button type="button" data-battle="${key}" class="${style}" ${blocked?'disabled':''}>${label}</button>`
const total=(units:Unit[],road=false)=>units.reduce((n,u)=>n+(road?roadRating(u):power(u.max,u.attack)),0)
const percent=(value:number)=>Math.max(0,Math.min(100,value*100))+'%'

export function openBattle(parent:HTMLElement,o:Challenge,finish:(won:boolean)=>void){
 const due=frameGate()
 if(parent.querySelector('#battle'))return

 const iron=ironPass(o),rescue=rescueTarget(o),wolf=wolfRoad(o),site=battleSite(o)
 const objective=rescue?'救出'+cast.get(String(rescue))!.fullName:o.guided&&o.stage===12?'擒拿望月源十郎':o.guided&&o.stage===16?'夺回刀锻冶':''
 const layer=document.createElement('div')
 layer.id='battle';layer.tabIndex=-1;layer.dataset.site=site.label
 if(iron)layer.dataset.field='iron'
 if(wolf)layer.dataset.field='wolf'
 if(rescue)layer.dataset.field=rescue===hunter?'hunter':'sake'
 layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true')
 layer.setAttribute('aria-label',o.title)
 layer.innerHTML=`<canvas aria-label="战场"></canvas>
  <div class="bt-top">
   <div class="bt-head">${button('exit','撤回','bt-small')}<div><small>${o.boss?'首领战':'第 '+(o.road?o.stage-3:o.stage)+' 战'}</small><strong></strong></div><span class="bt-time"></span></div>
   <div class="bt-total">
    <div class="bt-side bt-side-ally"><figure class="bt-av bt-av-ally"></figure><div class="bt-meter"><span></span><i></i></div></div>
    <em>战</em>
    <div class="bt-side bt-side-foe"><div class="bt-meter"><span></span><i></i></div><figure class="bt-av bt-av-foe"></figure></div>
   </div>
   <div class="bt-synergy"></div>
  </div>
  <div class="bt-positions"></div><div class="bt-hp"></div><div class="bt-fx"></div>
  <div class="bt-banner" hidden></div><div class="bt-deck"></div><div class="bt-mask" hidden></div>`
 parent.append(layer);layer.focus({preventScroll:true})
 const el=(query:string)=>layer.querySelector<HTMLElement>(query)!
 if(objective)el('.bt-head small').textContent=objective
 el('.bt-head strong').textContent=o.title
 const positions=el('.bt-positions'),heads=el('.bt-hp'),fx=el('.bt-fx')
 const banner=el('.bt-banner'),deck=el('.bt-deck'),modal=el('.bt-mask')
 const numbers=new BattleNumbers(fx)
 const field=new Field(layer.querySelector('canvas')!,o.boss,iron,rescue,wolf,!!o.road,site)
 const cry=rescue?document.createElement('div'):undefined
 if(cry){
  cry.className='bt-cry'
  cry.innerHTML='<b>救命！</b>'
  cry.hidden=true
  positions.before(cry)
 }
 const sounds=new BattleSounds()
 const roster=read(o),owned=available(o.stage)
 const team=iron?ironHeroes:o.road?roadParty(o.stage):owned
 const level=(id:number)=>roadLevel(roster,id)
 const maxLevel=25
 const levelLimit=o.road?roadLevelCap(o):maxLevel
 let sim:Skirmish,allies:Unit[],foes:Unit[],phase:Phase='formation',selected=-1,training=-1,roleFilter:'all'|'front'|'back'='all'
 let buffOpen=false,allyPower=0,foePower=0,suppressClick=false
 type DragState={kind:'slot'|'hero',index:number,heroId:number,x:number,y:number,active:boolean,over:number,pointerId:number,ghost?:HTMLElement}
 let drag:DragState|null=null
 let now=performance.now(),duration=0,acc=0,clock=0,raf=0,closed=false
 let report:ReturnType<typeof reward>|null=null
 let overlay=false,confirmAt=0,hud=false,forming=false
 function clearDeploy(){if(forming){forming=false;battleDeploy()}}
 const projectHead=(u:Unit)=>field.projectUnit(u,u.boss||u.hero===arakiId?3.48:2.65)
 const showAction=()=>battleAction({sim,r:roster,numbers,project:projectHead,bannerVisible:()=>!banner.hidden},act)
 function clearAction(){if(hud){hud=false;battleAction()}}
 function leaveReport(){
  if(!overlay)return
  overlay=false
  setBattleReport()
  battleOverlay('')
 }
 let signalDue=wolf||!!o.guided&&o.stage===12,skipAfterSignal=false
 let wolfLine:ReturnType<typeof wolfTalk>|undefined
 const reportReady=()=>!wolfLine&&performance.now()>=confirmAt
 // The lesson remembers Aya. Keep the shared formation limited to retainers
 // that the tavern, manual save and training hall can all resolve.
 const persist=()=>{try{localStorage.setItem(slot(o.demo),iron?JSON.stringify({...roster,slots:ironSlots(false)}):o.road?JSON.stringify(roadSave(roster)):JSON.stringify(roster))}catch{}}
 const unitIcon=(u:Unit)=>u.role==='130'?`<img src="${battlePortrait('spokesman')}" alt="" draggable="false">`:u.hero===arakiId?`<img class="bt-araki" src="${busts[arakiId]}" alt="荒木甚内" draggable="false">`:icon(u.hero)
 const icon=(id:number)=>`<img src="${id>=100?busts[id]:field.portraits[id]}" alt="" draggable="false" ${id===ayaId?'class="bt-aya"':''}>`
 function close(cancel:boolean){
  if(closed)return
  speech?.close()
  wolfLine?.remove()
  stopVoice('land')
  cancelTraining();leaveReport();clearAction();clearDeploy()
  closed=true;cancelAnimationFrame(raf);persist()
  stopFx('battle')
  playCue(cancel?'uiBack':'uiConfirm')
  window.removeEventListener('keydown',keyboard,true)
  numbers.clear();field.destroy();layer.remove()
  if(cancel&&o.onCancel)o.onCancel()
  else finish(!cancel&&phase==='won')
  if(iron&&roster.ironEnding){delete roster.ironEnding;persist()}
 }
 function mark(next:Phase){layer.dataset.phase=phase=next}
 function totals(){
  allies=sim.units.filter(u=>u.ally);foes=sim.units.filter(u=>!u.ally)
  const allyPow=total(allies,!!o.road),foePow=total(foes,!!o.road)
  allyPower=allyPow;foePower=foePow
  el('.bt-side-ally span').textContent='我方  '+allyPow
  el('.bt-side-foe span').textContent='敌方  '+foePow
  const allyLead=allies.find(u=>u.hero===0)||allies[0]
  const foeLead=foes.find(u=>u.boss)||foes[0]
  el('.bt-av-ally').innerHTML=allyLead?unitIcon(allyLead):icon(0)
  // Use the same commander as the target card, including the square
  // portraits for captains without speaking parts.
  const enemyId=foeLead&&(Number(foeLead.role)||characterIds[foeLead.role as keyof typeof characterIds])
  const face=enemyId&&(busts[enemyId]||raiderFaces[enemyId])
  el('.bt-av-foe').innerHTML=face?'<img src="'+face+'" alt="" draggable="false">':relief('hero')
  return {allyPow,foePow}
 }
 function layout(initial=false){
  mark('formation');field.reset();modal.hidden=true;banner.hidden=true
  signalDue=wolf||!!o.guided&&o.stage===12;skipAfterSignal=false
  heads.hidden=false;deck.hidden=false;el('.bt-top').hidden=false
  if(rescue){
   deck.hidden=false;el('.bt-top').hidden=false
   callIndex=0;callTime=0;fieldLines=[];call.hidden=true;call.replaceChildren()
  }
  sim=new Skirmish(o,roster)
  heads.replaceChildren();numbers.clear();report=null
  const {allyPow,foePow}=totals()
  const {opening,missing,deployFirst,next,guided,ready}=formationRules(roster,o,team)
  if(guided||next)roleFilter='all'
  const buff=formationBuff(roster.slots)
  const buffSummary=buff.atkPct||buff.hpPct
   ?`${buff.title} · 攻+${buff.atkPct}%${buff.hpPct?` 体+${buff.hpPct}%`:''}`
   :`${buff.title} · 前${buff.frontRow}后${buff.backRow}`
  const underpowered=!iron&&!o.scriptedLoss&&allyPow<foePow&&!deployFirst
  const tiers=[
   {name:'五将满阵',req:'出阵满5将且前排≥1、后排≥1',fx:'全队攻+10% · 体+10%',on:buff.title==='五将满阵'},
   {name:'前后呼应',req:'前排≥1 且 后排≥1',fx:'全队攻+5% · 体+5%',on:buff.title==='前后呼应'},
   {name:'同袍并进',req:'任意出阵≥2名家臣',fx:'全队攻+3%',on:buff.title==='同袍并进'}
  ]
  field.setFormation(true,roster.slots,selected,foes)
  // The same overlay serves town, drill, story and expedition encounters.
  // Pose the units before the first projection so cards cannot cover a blank field.
  if(initial)field.draw(sim,0,clock,true)
  forming=battleDeploy({o,r:roster,team,selected,filter:roleFilter,allyPow,foePow,levelLimit,
   foe:el('.bt-av-foe img')?.getAttribute('src')||'',buffOpen,tiers,
   project:(i,h)=>field.project(slots[i][0],slots[i][1],h),
   highlight:i=>field.setDragTarget(i),drop:resolveDrop},act)
  if(forming){
   deck.hidden=true;deck.replaceChildren();el('.bt-top').hidden=true
   el('.bt-time').textContent='布 阵';positions.replaceChildren()
   persist()
   return
  }
  // Standalone combat previews have no host PXUI renderer.
  const synergyPop=buffOpen?`<div class="bt-synergy-pop" role="region" aria-label="阵型羁绊详情">
   <div class="bt-sp-head"><strong>阵型羁绊</strong><span>当前 前${buff.frontRow} · 后${buff.backRow}</span></div>
   ${tiers.map(t=>`<div class="bt-sp-row ${t.on?'is-on':''}"><div><b>${t.name}</b><small>${t.req}</small></div><em>${t.on?'已生效 ':''}${t.fx}</em></div>`).join('')}
   <p>加成实时计入出阵战力与战场攻防。</p>
  </div>`:''
  el('.bt-synergy').innerHTML=`<button type="button" class="bt-buff ${buffOpen?'is-open':''}" data-battle="buff" aria-expanded="${buffOpen}" title="${buff.desc}"><b>阵</b>${buffSummary}<i></i></button>`+
   (underpowered?`<button type="button" class="bt-warn" data-battle="train">战力偏低 · 前往养成</button>`:`<span class="bt-count">已出阵 ${buff.deployed}/${Math.min(5,team.length)}</span>`)+synergyPop
  el('.bt-synergy').hidden=false
  const guide=iron?(deployFirst?'点「一键上阵」，让关口绫入阵':'重信迎敌，景久和绫放箭'):
   deployFirst&&o.stage===2?'点「一键上阵」，重信在前，景久压阵':deployFirst?'点「一键上阵」，前排持枪挡敌，后排压阵':
   next?'点箭头，将'+fighter(o,next.id).name+'升到 '+next.level+' 级':
   selected!==-1?(opening?'点另一阵位交换':'点另一阵位交换，点原位撤下'):
   missing?'拖拽或点击武将上阵，或一键布阵':opening?'拖拽或点选阵位换位':'拖拽或点选调换阵位，点原位撤下'
  const front=(id:number)=>fighter(o,id).front
  const visibleOwned=team.filter(id=>roleFilter==='all'||(roleFilter==='front'?front(id):!front(id)))
  const cards=visibleOwned.map(id=>{
   const h=fighter(o,id),index=roster.slots.indexOf(id)
   const badge=index>=0?'<span class="bt-checked"></span> '+(id===0?'督':index+1):'待命'
   const tag=troopTag(h.role,h.front)
   // The district roster earns a full star every six marks, independently of city ranks.
   const earned=o.road?Math.floor(roadMerit(roster,id)/6):0
   const star=earned?'<b class="x-deck-rank">'+rankPetal(5)+earned+'</b> ':''
   const rank=o.road?'<small>'+star+'Lv.'+level(id)+' '+(h.front?'前':'后')+'</small>':
    id>=100?'<small>Lv.'+level(id)+' · 后</small>':`<small>Lv.${roster.levels[id]} · ${h.front?'前':'后'}</small>`
   return button('hero-'+id,`<b class="bt-type ${h.front?'is-front':'is-back'}">${tag}</b><em>${badge}</em><span class="bt-thumb">${icon(id)}</span><strong>${h.name}</strong>${rank}`,'bt-card '+(index>=0?'bt-active':'')+(next?.id===id?' bt-prompt':''),iron||guided&&next?.id!==id)
  }).join('')
  const filters=`<div class="bt-filters" role="tablist" aria-label="兵种筛选">
   ${(['all','front','back'] as const).map(k=>{
    const name=k==='all'?'全部':k==='front'?'前排':'后排'
    return `<button type="button" class="bt-ftab ${roleFilter===k?'is-on':''}" data-battle="filter-${k}" role="tab" aria-selected="${roleFilter===k}" ${guided?'disabled':''}>${name}</button>`
   }).join('')}
   <span class="bt-tip-inline">${guide}</span>
  </div>`
  const canUpgrade=!!next||team.some(id=>level(id)<levelLimit&&roster.experience>=cost(level(id)))
  deck.innerHTML=`${filters}<div class="bt-strip">${cards}</div>
    <div class="bt-actions">${iron?'':button('train','养成'+(canUpgrade?'<i></i>':''),'bt-plain bt-train-btn'+(next?' bt-prompt':''),deployFirst)}
     ${button('auto','一键上阵','bt-gold '+(deployFirst||missing&&!next?'bt-prompt':''),!!next)}
     ${button('start','出 战',ready&&!missing?'bt-prompt':'',!ready)}</div>`
  if(iron)deck.querySelector('.bt-actions .bt-prompt')?.insertAdjacentHTML('beforeend',
   '<svg class="iron-guide" aria-hidden="true" viewBox="-85 -85 210 210"><g transform="scale(1 -1)">'+hand()+'</g></svg>')
  const slotLocs=slots.map(([x,z])=>field.project(x,z,0))
  const emptyLocs=slots.map((_,i)=>roster.slots[i]<0?slotLocs[i]:null).filter((v):v is {left:number,top:number}=>!!v)
  const slotButtons=guided||iron?'':slots.map((_,i)=>{
   const loc=slotLocs[i],occ=roster.slots[i]>=0
   return `<button class="bt-cell ${occ?'bt-occupied':'bt-empty'} ${i===selected?'bt-selected':''}" data-battle="slot-${i}" style="left:${loc.left}%;top:${loc.top}%" aria-label="${i+1}号位">${occ?'':`<i></i><span>${i+1}</span>`}</button>`
  }).join('')
  const allyBoxes:{left:number,top:number}[]=[]
  const allyTags=slots.map(([x,z],i)=>{
   const id=roster.slots[i]
   if(id<0)return ''
   const h=fighter(o,id),loc=field.project(x,z,2.14)
   let top=loc.top
   for(const empty of emptyLocs){
    if(Math.abs(loc.left-empty.left)<12&&Math.abs(top-empty.top)<5.5)top=empty.top+5.8
   }
   for(const box of allyBoxes){
    if(Math.abs(loc.left-box.left)<13&&Math.abs(top-box.top)<3.8)top=box.top+3.9
   }
   allyBoxes.push({left:loc.left,top})
   const up=!iron&&(next?.id===id||(!guided&&level(id)<levelLimit&&roster.experience>=cost(level(id))))
   return `<div class="bt-utag bt-utag-ally ${i===selected?'is-sel':''}" style="left:${loc.left}%;top:${top}%"><b class="${h.front?'is-front':'is-back'}">${troopTag(h.role,h.front)}</b><span>Lv.${level(id)}</span><em title="${i+1}号位">${i+1}</em>${up?`<button type="button" class="bt-up-btn" data-battle="train-${id}" aria-label="养成${h.name}"></button>`:''}</div>`
  }).join('')
  const foeItems=foes.map(u=>({u,loc:field.project(u.x,u.z,u.boss?3.18:2.35)})).sort((a,b)=>a.loc.top-b.loc.top)
  const foePlaced:{left:number,top:number}[]=[]
  const foeTags=foeItems.map(({u,loc})=>{
   let top=Math.max(17.8,loc.top)
   for(const prev of foePlaced){
    if(Math.abs(loc.left-prev.left)<15&&Math.abs(top-prev.top)<3.8)top=Math.max(top,prev.top+3.9)
   }
   foePlaced.push({left:loc.left,top})
   return `<div class="bt-utag bt-utag-foe ${u.boss?'is-boss':''}" style="left:${loc.left}%;top:${top}%"><b>${u.boss?'将':u.front?'前':'后'}</b><span>${u.name}</span></div>`
  }).join('')
  positions.innerHTML=slotButtons+allyTags+foeTags
  el('.bt-time').textContent='布 阵'
  el('[data-battle=exit]').hidden=false
  persist()
 }
 function toggle(id:number){
  const pos=roster.slots.indexOf(id)
  if(pos>=0&&formationRules(roster,o,owned).opening){playCue('uiDeny');return}
  if(pos>=0){
   if(id!==0)roster.slots[pos]=-1
  }else if(selected>=0&&roster.slots[selected]===-1)roster.slots[selected]=id
  else deploy(roster,id)
  playCue(pos>=0?id===0?'uiDeny':'cardLift':roster.slots.includes(id)?'cardSet':'uiDeny')
  selected=-1;layout()
 }
 function pick(index:number){
  if(selected<0){
   playCue(roster.slots[index]<0?'uiTap':'cardLift')
   selected=index
  }
  else if(selected===index){
   const occupied=roster.slots[index]>=0
   const locked=roster.slots[index]===0||occupied&&formationRules(roster,o,owned).opening
   playCue(locked?'uiDeny':occupied?'cardLift':'uiBack')
   if(!locked)roster.slots[index]=-1
   selected=-1
  }else{
   const previous=roster.slots[selected]
   playCue(previous<0&&roster.slots[index]<0?'uiTap':'cardSet')
   roster.slots[selected]=roster.slots[index];roster.slots[index]=previous
   selected=-1
  }
  layout()
 }
 let cancelTraining=()=>{}
 let trainingRoad:ReturnType<typeof roadCourse>|undefined
 function roadCard(id:number){
  cancelTraining()
  if(!team.includes(id))return
  clearDeploy()
  training=id;modal.hidden=true
  trainingRoad=roadCourse(roster,o,team,id,persist,()=>{
   trainingRoad=undefined;training=-1;cancelTraining=()=>{}
   modal.replaceChildren();layout()
  })
  cancelTraining=()=>trainingRoad?.dispose()
 }
 function train(id:number,completed=false){
  training=id
  const h=heroes[id],lv=roster.levels[id],stars=roster.stars[id],points=cost(lv)
  const {hp,attack}=stats(roster,id,o.force)
  const canTrain=owned.includes(id),next=lesson(roster,o)
  const chosen=next?.id===id
  const guide=next?(chosen?(next.subsidy?'奉行所补足 '+next.subsidy+' 经验':'需 '+next.tuition+' 经验'):'点选'+heroes[next.id].name+'，继续修行'):
   completed?h.name+'已升到 '+lv+' 级，回阵迎敌':''
  const levelText=next?'升至 '+next.level+' 级':lv>=25?'等级已满':'升级 · '+points+'经验'
  const fullName=cast.get(String(characterIds[(h.role==='genji'?'gang':h.role) as keyof typeof characterIds]))?.fullName
  const members=owned.includes(0)?owned:[0,...owned]
  const strip=members.map(i=>button('choose-'+i,icon(i)+'<strong>'+heroes[i].name+'</strong>','bt-card '+(i===id?'bt-active':'')+(next?.id===i&&!chosen?' bt-prompt':''),!!next&&next.id!==i)).join('')
  modal.innerHTML=`<div class="bt-window bt-gallery bt-training">
   <div class="bt-ribbon">家臣修行</div>
   <div class="bt-earn">${guide||'经验 '+roster.experience+'　·　朱印 '+roster.seals}</div>
   <div class="bt-strip">${strip}</div>
   <div class="bt-scroll">
    <img class="bt-standing" alt="${h.name}全身立绘" draggable="false">
    <div class="bt-dossier">
      <small>${offices[h.role]}　·　${canTrain?(h.front?'前阵':'后阵'):'本战留守'}</small>
      <h3>${fullName||h.name} <sup>Lv.${lv}</sup>${rankPetals(roster,id)}</h3>
      <div class="bt-numbers"><div>体力 <b>${hp}</b></div><div>攻击 <b>${attack}</b></div><div class="bt-training-power">战力 <b>${power(hp,attack)}</b></div></div>
      <div class="bt-ability"><strong>${h.skill}</strong>${h.description}</div>
    </div>
   </div>
   <div class="bt-actions">
    ${button('level',levelText,chosen?'bt-prompt':'',!canTrain||lv>=25||(next?!chosen:completed||roster.experience<points))}
    ${button('star',stars>=5?'已满星':'升星 · '+stars+'朱印','bt-gold',!!next||!canTrain||stars>=5||roster.seals<stars)}
   </div>
   ${button('back','回到布阵','bt-plain'+(!next&&completed?' bt-prompt':''),!!next)}
  </div>`
  modal.querySelector<HTMLImageElement>('.bt-standing')!.src=illustrations[h.role]!
  modal.hidden=false
 }
 function start(){
  if(!formationRules(roster,o,team).ready)return
  clearDeploy()
  mark('fighting');selected=-1;buffOpen=false
  field.setFormation(false,[-1,-1,-1,-1,-1],-1)
  el('.bt-synergy').hidden=true
  playCue('battleStart')
  duration=1.05;acc=0
  positions.replaceChildren()
  el('[data-battle=exit]').hidden=true
  banner.hidden=false;banner.textContent=wolf?'望月队 · 铁壁阵':objective||(o.boss?'迎战大将':'开 战')
  now=performance.now()
  hud=showAction()
  if(hud){
   deck.hidden=true;deck.replaceChildren()
   el('.bt-top').hidden=true
   return
  }
  const cards=allies.map(u=>`<div class="bt-card" data-bt-id="${u.id}">${unitIcon(u)}
   <strong>${fighter(o,u.hero).skill}</strong>${iron||o.road?'<small class="bt-countdown"></small>':''}<i></i><i></i></div>`).join('')
  deck.innerHTML=`<div class="bt-strip">${cards}</div>
   <div class="bt-actions">${button('speed',roster.speed+' ×','bt-plain')}<div class="bt-auto">自动战斗</div>${button('skip','跳过','bt-plain')}</div>`
 }
 // The signal belongs to battle time, including fast-forward. Pause the
 // simulation on that frame until the player dismisses the illustration.
 function signal(skip:boolean){
  stopFx('battle')
  signalDue=false;skipAfterSignal=skip
  banner.hidden=true
  if(wolf){
   numbers.clear();sim.events=[];heads.hidden=true;deck.hidden=true;el('.bt-top').hidden=true
   const resumeAction=hud
   clearAction()
   field.speak(arakiId,clock,false,'wolf_battle_0')
   wolfLine=wolfTalk(parent,()=>{
    wolfLine=undefined
    if(resumeAction)hud=showAction()
    heads.hidden=false;deck.hidden=hud;el('.bt-top').hidden=hud
    field.speak(-1,clock);playCue('skillRush')
   },()=>field.speakerHead(arakiId))
   return
  }
  clearAction()
  speakVoice('land','signal_araki_0')
  modal.innerHTML=`<div class="bt-signal">
   <img alt="荒木甚内封住山口" draggable="false">
   <div><small>烽火台　荒木甚内</small><strong>退路归我。</strong>
    <p>山道已封。<br>源十郎跑不了。</p>
    ${button('continue','合围源十郎','bt-gold')}</div></div>`
  modal.querySelector('img')!.src=bountyHunter
  modal.hidden=false
 }
 function skipFight(){
  if(wolf){
   if(sim.result!==null||sim.time>=rideIn)return
   // Skip the exchange of blows, preserving the ride and capture.
   banner.hidden=true;duration=0;acc=0
   while(sim.time<rideIn-.05&&sim.result===null)sim.tick()
   sim.events=[]
   if(sim.result!==null)finishBattle()
   return
  }
  if(signalDue){
   while(sim.time<5&&sim.result===null)sim.tick()
   field.draw(sim,0,clock,false);bars()
   signal(true)
   return
  }
  if(rescue&&sim.result!==null)return
  sim.skip();totals();banner.hidden=true;field.draw(sim,0,clock,false)
  if(rescue&&sim.result)celebrate()
  else finishBattle()
 }
 function celebrate(){
  clearAction()
  duration=1.32
  heads.replaceChildren();numbers.clear();deck.hidden=true
  el('.bt-top').hidden=true
  if(cry)cry.hidden=true
  fieldLines=rescueLines(allies,rescue)
 }
 // Keep the field on screen for the exchange. The reward is
 // committed once after the last line, including when combat was skipped.
 let callIndex=0,callTime=0,callDuration=0,dialogue=''
 const farm=o.stage===2&&!!o.guided&&!o.road&&!o.drill
 let speech:ReturnType<typeof victoryDialogue>|undefined
 let fieldLines:readonly Line[]=iron?[[173,'朝仓义胤','敢绑我？赤鬼众会踏平赤松！','iron_victory_0']] as const:farm?farmLines:
  o.road&&o.stage===8?[[141,'景久','烽火台还没点亮。','road8_0'],[138,'重信','源十郎在背后守着。','road8_1'],[141,'景久','先救人！','road8_2']] as const:[]
 const call=document.createElement('button')
 call.className='bt-exchange '+(rescue?'sake-exchange':iron?'iron-exchange':'farm-exchange');call.hidden=true;layer.append(call)
 function followSpeaker(bubble:HTMLElement,id:number){
  const p=field.speakerHead(id)
  bubble.hidden=!p
  if(p){
   bubble.style.left=p.left+'%'
   bubble.style.top=p.top+'%'
  }
 }
 function typeLine(){
  const span=call.querySelector('span')!
  const text=dialogue.slice(0,1+Math.floor(callTime*fieldLettersPerSecond))
  if(span.textContent!==text){span.textContent=text;span.dataset.unread=dialogue.slice(text.length);fitSpeech(span,dialogue)}
 }
 function finishBattle(){
  clearAction()
  speech?.close();speech=undefined
  if(!o.guided&&!rescue||!sim.result||callIndex===fieldLines.length){call.hidden=true;call.replaceChildren();showReport();return}
  const [id,name,raw,cue]=fieldLines[callIndex++]
  const nextCue=fieldLines[callIndex]?.[3]
  const text=cue?localizeLine(cue,raw):raw
  heads.replaceChildren();numbers.clear();deck.hidden=true
  if(iron||farm){
   el('.bt-top').hidden=true
   if(iron){holdIronVictory(roster,sim);persist()}
  }
  if(iron||farm||cue){
   const autoSeconds=farm?undefined:iron?Infinity:rescue?1.58+text.length/fieldLettersPerSecond:1.92
   speech=victoryDialogue(farm,callIndex-1,text,cue,nextCue,autoSeconds)
   call.dataset.ready='no'
  }
  call.hidden=false;callTime=0
  call.dataset.side=(rescue?id===rescue:id===138||id===173||farm&&id===139)?'right':'left'
  call.dataset.speaker=String(id)
  if(cue)call.dataset.cue=cue
  else delete call.dataset.cue
  callDuration=rescue?1.58+text.length/fieldLettersPerSecond:1.92
  dialogue=text
  call.innerHTML='<img alt=""><strong>'+name+'</strong><span>'+(rescue||speech?'':text)+'</span>'+
   '<i class="bt-speaking" aria-hidden="true"><i></i><i></i><i></i></i>'
  call.querySelector('img')!.src=id===hunter&&rescue===hunter?acting.wounded:iron&&id===173?busts[133]:busts[id]
  field.speak(id,clock,farm,cue)
  if(rescue||speech)typeLine()
  else fitSpeech(call.querySelector('span')!,text)
  followSpeaker(call.querySelector<HTMLElement>('.bt-speaking')!,id)
  playCue('page')
 }
 function requestLine(){
  if(callTime<=.16)return
  if(speech)speech.request()
  else finishBattle()
 }
 call.onclick=e=>{e.stopPropagation();requestLine()}
 function showReport(){
  if(report)return
  clearAction()
  stopFx('battle')
  numbers.clear()
  heads.replaceChildren()
  const won=!!sim.result
  if(wolf)totals()
  mark(won?'won':'lost')
  report=payIronVictory(roster,sim)??reward(roster,o,won)
  persist()
  const retreat=!!o.scriptedLoss&&o.stage===13,scripted=!!o.scriptedLoss&&!won
  const course=!won&&!scripted?lesson(roster,o):undefined
  if(cry)cry.hidden=true
  const caption=objective&&won?(o.stage===12?'擒获望月源十郎':objective):o.title
  const prompt=course?'让'+fighter(o,course.id).name+'升至 '+course.level+' 级再战':'提升家臣等级和技能'
  const back=won?(o.drill?'返回培养':'点击空白处继续'):retreat?'撤离追击':scripted?'撤离':'返回'
  setBattleReport({won,scripted,retreat,roadRewards:o.roadRewards,victoryPay:o.victoryPay,recruit:!!o.onRecruit,caption,prompt,course:course?.id,time:sim.time,allies,result:report,inventory:roster,back})
  // Arm the lock now. Start its clock on the frame after the first draw,
  // so decoding reward textures never spends the player's reading time.
  confirmAt=won?Infinity:0
  if(wolf&&won){
   wolfLine=wolfTalk(parent,()=>{wolfLine=undefined;confirmAt=Math.max(confirmAt,performance.now()+250)})
  }
  overlay=battleOverlay(won?'战斗胜利':'战斗失败',act,won?reportReady:undefined)
  if(overlay){
   el('[data-battle=exit]').hidden=true
   return
  }
  // Standalone battle previews can run without the town's pxui surface.
  setBattleReport()
  const tips=scripted?`<div class="report-story">${retreat?'佯退引敌出门，沿西巷追上押车人。':'伏兵截断去路，先退回城内。'}</div>`:
   `<div class="report-way">${course?icon(course.id):relief('hero')}<div><b>家臣修行</b><span>${prompt}</span></div>
   ${button('train','前往','edict-btn cool'+(course?' bt-prompt':''))}</div>
   ${report.xp?`<div class="report-xp">${relief('star')} 修行经验 +${report.xp}</div>`:''}`
  const controls=button('confirm',back,won?'edict-next':'edict-btn'+(scripted?'':' cool'),won)+
   (!won&&!scripted&&!course?button('retry','再战','edict-btn'):'')
  modal.innerHTML=`<div class="bt-report">
   ${reportHeader(won,scripted,retreat)}
   <div class="report-mission"><b></b><span>${sim.time.toFixed(1)} 秒</span></div>
   ${tabs(won,scripted)}
   <div class="report-content">
    <div class="bt-earn" role="tabpanel" data-result="prizes">${won?battlePrizes(report,icon,roster,o.victoryPay):tips}</div>
    <div class="report-stats" role="tabpanel" data-result="stats" hidden>${performanceList(allies,'damage',unitIcon)}</div>
    <div class="report-stats" role="tabpanel" data-result="taken" hidden>${performanceList(allies,'taken',unitIcon)}</div>
   </div>
   <div class="edict-buttons">${controls}</div>
  </div>`
  el('.report-mission b').textContent=caption
  if(wolf&&won)reportTab('stats')
  el('[data-battle=exit]').hidden=true
  modal.hidden=false
  if(won){
   const confirm=modal.querySelector<HTMLButtonElement>('[data-battle=confirm]')!
   confirm.hidden=true
  }
 }
 function reportTab(key:string){
  playCue('uiTap')
  modal.querySelectorAll<HTMLElement>('[role=tab]').forEach(t=>t.setAttribute('aria-selected',String(t.dataset.battle===key)))
  modal.querySelectorAll<HTMLElement>('[data-result]').forEach(p=>{p.hidden=p.dataset.result!==key})
 }
 let retryGuardUntil=0
 function act(value:string){
  if(wolfLine||speech)return
  const [key,id]=value.split('-')
  if(overlay){
   if(key==='confirm'&&!reportReady())return
   if(key==='confirm'||key==='train'||key==='retry')leaveReport()
  }
  if(key==='exit'){close(true);return}
  if(key==='recruit'&&phase==='lost'&&o.onRecruit){close(false);o.onRecruit();return}
  if(key==='continue'){
   stopVoice('land')
   playCue('uiConfirm')
   modal.hidden=true
   if(skipAfterSignal||sim.result!==null)skipFight()
   else hud=showAction()
   return
  }
  const next=lesson(roster,o)
  if(key==='train'||key==='choose'){
   clearDeploy()
   buffOpen=false;playCue('cardLift')
   const selectedHero=selected>=0&&roster.slots[selected]>=0?roster.slots[selected]:undefined
   const upgradeable=team.find(i=>level(i)<levelLimit&&roster.experience>=cost(level(i)))
   const targetId=id!==undefined?Number(id):next?.id??selectedHero??upgradeable??team[0]??1
   if(o.road)roadCard(targetId);else train(targetId);return
  }
  if(key==='back'||key==='retry'){
   cancelTraining();playCue(key==='back'?'uiBack':'uiConfirm');training=-1;layout()
   // Retry and Attack occupy the same part of the screen. Consume the
   // second tap of a double-tap without delaying rearrangement or exit.
   if(key==='retry')retryGuardUntil=performance.now()+280
   return
  }
  if(key==='level'||key==='star'){
   if(next){
    if(key==='level'&&takeLesson(roster,o,training)){playCue('upgrade');persist();train(training,true)}
    return
   }
   strengthen(roster,training,key==='star');playCue('upgrade');persist();train(training);return
  }
  if(phase==='formation'){
   if(key==='buff'){buffOpen=!buffOpen;playCue('uiTap');layout();return}
   buffOpen=false
   if(key==='filter'){roleFilter=(id as 'all'|'front'|'back')||'all';playCue('uiTap');layout()}
   if(key==='auto'){
    confirmDeployment(roster,o)
    if(iron)roster.slots=ironSlots(true)
    else if(o.road)prepareRoad(roster,o.stage,true)
    else auto(roster,o.stage)
    playCue('cardSet');selected=-1;layout()
   }
   if(key==='hero'){if(next){clearDeploy();playCue('cardLift');if(o.road)roadCard(next.id);else train(next.id)}else toggle(Number(id))}
   if(key==='slot')pick(Number(id))
   if(key==='start'&&performance.now()>=retryGuardUntil)start()
  }else if(phase==='fighting'){
   if(key==='speed'){
    playCue('uiTap')
    roster.speed=roster.speed===1?2:1
    if(!hud)el('[data-battle=speed]').textContent=roster.speed+' ×'
   }
   if(key==='skip'){playCue('uiTap');skipFight()}
  }else{
   if(key==='confirm'&&!modal.querySelector('[data-battle=confirm]:disabled'))close(false)
   if(key==='stats'||key==='taken'||key==='prizes')reportTab(key)
  }
 }
 function keyboard(e:KeyboardEvent){
  e.stopPropagation()
  if(trainingRoad){if(e.key==='Escape'&&!e.repeat)trainingRoad.back();e.preventDefault();return}
  if(wolfLine){
   if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();if(!e.repeat)wolfLine.next()}
   return
  }
  if((e.key==='Enter'||e.key===' ')&&e.target instanceof Element&&e.target.closest('[data-item]')){
   e.preventDefault()
   if(!e.repeat)inspectPrize(modal,e.target)
   return
  }
  if(e.key!=='Escape')return
  if(e.repeat&&(phase==='won'||phase==='lost')){e.preventDefault();return}
  if((overlay&&closeBattleTip())||clearPrize(modal)){e.preventDefault();return}
  e.preventDefault()
  if(!call.hidden){if(!e.repeat)requestLine()}
  else if(!modal.hidden&&modal.querySelector('[data-battle=continue]'))act('continue')
  else if(training>=0)act('back')
  else if(buffOpen){buffOpen=false;playCue('uiBack');layout()}
  else if(phase==='formation'){
   if(!forming||!lesson(roster,o))close(true)
  }
  else if(phase==='fighting')act('skip')
  else act('confirm')
 }
 function bars(){
  if(!call.hidden||wolfLine)return
  if(cry){
   if(sim.result!==null||rescue===hunter&&phase==='fighting'&&duration<=0)cry.hidden=true
   else followSpeaker(cry,rescue)
  }
  if(rescue&&sim.result)return
  const blue=el('.bt-side-ally .bt-meter i'),red=el('.bt-side-foe .bt-meter i')
  if(phase==='formation'){
   const peak=Math.max(1,allyPower,foePower)
   blue.style.width=percent(allyPower>0?Math.max(.08,allyPower/peak):0)
   red.style.width=percent(foePower>0?Math.max(.08,foePower/peak):0)
   return
  }
  blue.style.width=percent(vitality(allies));red.style.width=percent(vitality(foes))
  if(phase!=='fighting')return
  el('.bt-time').textContent=sim.time.toFixed(1)+' 秒'
  if(!hud)for(const u of sim.units){
   let hp=heads.children[u.id] as HTMLElement|undefined
   if(!hp){
    hp=document.createElement('div')
    hp.className=u.ally?'bt-ally':'bt-enemy';hp.innerHTML='<i></i>'
    heads.append(hp)
   }
   hp.hidden=!u.hp
   const pos=projectHead(u)
   hp.style.left=Math.max(6,Math.min(94,pos.left))+'%';hp.style.top=Math.max(14,pos.top)+'%'
   const ratio=percent(u.hp/u.max)
   hp.firstElementChild!.setAttribute('style','width:'+ratio)
   if(!u.ally)continue
   let card=deck.querySelector<HTMLElement>('[data-bt-id="'+u.id+'"]')
   if(!card&&u.hero===arakiId&&sim.time>=challengeAt){
    card=document.createElement('div')
    card.className='bt-card bt-relief'
    card.dataset.btId=String(u.id)
    card.innerHTML=unitIcon(u)+'<strong>甚内</strong><small>援军 Lv.20</small><i></i><i></i>'
    deck.querySelector('.bt-strip')!.append(card)
   }
   if(!card)continue
   card.classList.toggle('bt-dead',!u.hp)
   card.querySelector<HTMLElement>('i')!.style.width=ratio
   const gauge=card.querySelector<HTMLElement>('i:last-child')!
   gauge.hidden=u.hero===arakiId||!!o.road&&!u.abilityReady
   if(!gauge.hidden)gauge.style.width=percent(1-u.skill/u.cooldown)
   if(iron||o.road&&u.abilityReady){
    const timer=card.querySelector<HTMLElement>('.bt-countdown')!
    const ready=u.hp>0&&u.skill<=0
    timer.textContent=!u.hp?'':ready?'发动':u.skill.toFixed(1)+'秒'
    card.classList.toggle('is-ready',ready)
   }
  }
  if(sim.events.length){
   const ratio=fx.clientHeight/Math.max(1,fx.clientWidth)
   const blocked=sim.units.filter(u=>u.hp>0).map(u=>{
    const p=projectHead(u)
    if(hud)return {x:p.left,y:p.top*ratio,w:7,h:1.5}
    return {x:Math.max(6,Math.min(94,p.left)),y:Math.max(14,p.top)*ratio,w:10.5,h:2}
   })
   // Give simultaneous criticals first choice of the space over the unit.
   const frame=performance.now()
   for(const ev of [...sim.events].sort((a,b)=>Number(!!b.critical)-Number(!!a.critical))){
    const {unit,kind}=ev
    if(ev.critical)field.hit(ev.direction)
    if(kind==='ally')totals()
    // The rider crosses several lanes in one stroke. Four overlapping critical
    // labels would cover both the swing and the captive's disarm.
    if(wolf&&(kind==='ally'||ev.impact&&sim.units[ev.impact.source]?.hero===arakiId))continue
    numbers.pop(ev,field.projectUnit(unit,(unit.boss?3.48:2.65)+(kind==='skill'?.92:.36)),blocked,frame,hud)
   }
  }
  sim.events=[]
 }
 function frame(timestamp:number){
  if(closed)return
  if(!due(timestamp)){raf=requestAnimationFrame(frame);return}
  const realDt=Math.max(0,(timestamp-now)*.001),dt=Math.min(.16,realDt);now=timestamp
  if(!document.hidden&&phase==='won'&&confirmAt===Infinity)confirmAt=performance.now()+1000
  if(!document.hidden&&!overlay&&!modal.hidden&&phase==='won'&&reportReady()){
   const next=modal.querySelector<HTMLButtonElement>('[data-battle=confirm]:disabled')
   if(next)next.hidden=next.disabled=false
  }
  if(!document.hidden&&wolfLine){
   if(!report){clock+=dt;field.draw(sim,dt,clock,false,0,realDt)}
   wolfLine.draw(dt)
  }else if(!document.hidden&&!call.hidden){
   callTime+=dt;clock+=dt
   field.draw(sim,dt,clock,false,0,realDt)
   followSpeaker(call.querySelector<HTMLElement>('.bt-speaking')!,fieldLines[callIndex-1][0])
   if(rescue||speech)typeLine()
   if(speech){
    if(call.dataset.ready!=='yes'&&speech.ready(callTime))call.dataset.ready='yes'
    if(speech.advance(callTime))finishBattle()
   }else if(callTime>=callDuration)finishBattle()
  }else if(!document.hidden&&modal.hidden&&!overlay&&!trainingRoad){
   const speed=wolf&&sim.time>=rideIn?1:roster.speed
   clock+=dt*(phase==='fighting'&&!(rescue&&sim.result)?speed:1)
   if(phase==='fighting'){
    if(duration>0){
     duration-=dt
     if(duration<=0){
      banner.hidden=true
      if(sim.result!==null)finishBattle()
     }
    }else if(sim.result===null){
     const previous=sim.time
     acc+=dt*speed
     while(acc>=step&&sim.result===null){
      sim.tick();acc-=step
      if(signalDue&&(wolf?sim.time>=challengeAt:sim.time>=5||sim.result!==null)){
       signal(false);acc=0;break
      }
     }
     if(modal.hidden&&!wolfLine)sounds.frame(sim,previous,timestamp,playCue)
     if(sim.result!==null){
      duration=wolf&&sim.result?1.96:1
      for(const u of sim.units)u.walking=false
      if(rescue&&sim.result)celebrate()
     }
    }
   }
   field.draw(sim,dt,clock,phase==='formation',acc,realDt);bars()
  }
  raf=requestAnimationFrame(frame)
 }
 function clearDrag(){
  drag?.ghost?.remove()
  positions.querySelectorAll('.bt-drop-target').forEach(n=>n.classList.remove('bt-drop-target'))
  field.setDragTarget(-1)
  drag=null
 }
 function hitSlot(clientX:number,clientY:number){
  const rect=layer.getBoundingClientRect()
  if(!rect.width||!rect.height)return -1
  const px=(clientX-rect.left)/rect.width*100,py=(clientY-rect.top)/rect.height*100
  let best=-1,minD=13.5
  slots.forEach(([x,z],i)=>{
   const loc=field.project(x,z,0)
   const d=Math.hypot(px-loc.left,(py-loc.top)*(rect.height/rect.width))
   if(d<minD){minD=d;best=i}
  })
  return best
 }
 layer.addEventListener('pointerdown',e=>{
  e.stopPropagation()
  if(phase!=='formation'||!modal.hidden||!e.isPrimary||e.button!==0)return
  if(formationRules(roster,o,team).guided)return
  const btn=(e.target as Element).closest<HTMLButtonElement>('button[data-battle]')
  if(!btn||btn.disabled)return
  const [key,raw]=btn.dataset.battle!.split('-')
  if(key==='slot'){
   const idx=Number(raw),heroId=roster.slots[idx]
   if(heroId>=0)drag={kind:'slot',index:idx,heroId,x:e.clientX,y:e.clientY,active:false,over:-1,pointerId:e.pointerId}
  }else if(key==='hero'){
   const heroId=Number(raw)
   drag={kind:'hero',index:roster.slots.indexOf(heroId),heroId,x:e.clientX,y:e.clientY,active:false,over:-1,pointerId:e.pointerId}
  }
 })
 layer.addEventListener('pointermove',e=>{
  e.stopPropagation()
  if(!drag||e.pointerId!==drag.pointerId)return
  if(!drag.active){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(drag.kind==='hero'&&Math.abs(dx)>Math.abs(dy)*1.3&&Math.abs(dx)>10){drag=null;return}
   if(Math.hypot(dx,dy)<11)return
   drag.active=true;buffOpen=false
   playCue('cardLift')
   const h=fighter(o,drag.heroId),ghost=document.createElement('div')
   ghost.className='bt-drag-ghost'
   ghost.innerHTML=`<b class="${h.front?'is-front':'is-back'}">${troopTag(h.role,h.front)}</b>${icon(drag.heroId)}<span>${h.name}</span>`
   layer.append(ghost);drag.ghost=ghost
  }
  const rect=layer.getBoundingClientRect()
  if(drag.ghost){
   drag.ghost.style.left=(e.clientX-rect.left)+'px'
   drag.ghost.style.top=(e.clientY-rect.top)+'px'
  }
  const over=hitSlot(e.clientX,e.clientY)
  if(over!==drag.over){
   drag.over=over
   field.setDragTarget(over)
   positions.querySelectorAll<HTMLElement>('.bt-cell').forEach((cell,i)=>cell.classList.toggle('bt-drop-target',i===over))
  }
 })
 function endDrag(e:PointerEvent,cancelled:boolean){
  e.stopPropagation()
  if(!drag||e.pointerId!==drag.pointerId)return
  const cur=drag
  clearDrag()
  if(!cur.active||cancelled)return
  suppressClick=true
  setTimeout(()=>{suppressClick=false},80)
  resolveDrop(cur,e.clientY>=deck.getBoundingClientRect().top)
 }
 function resolveDrop(cur:Pick<DragState,'kind'|'index'|'heroId'|'over'>,remove:boolean){
  const {opening}=formationRules(roster,o,owned)
  if(cur.over>=0){
   if(cur.kind==='slot'){
    if(cur.over!==cur.index){
     const tmp=roster.slots[cur.over]
     roster.slots[cur.over]=roster.slots[cur.index]
     roster.slots[cur.index]=tmp
     playCue('cardSet');selected=-1;layout()
    }
   }else{
    const prev=roster.slots.indexOf(cur.heroId)
    const targetHero=roster.slots[cur.over]
    if(prev>=0){
     roster.slots[prev]=targetHero;roster.slots[cur.over]=cur.heroId
     playCue('cardSet');selected=-1;layout()
    }else if(targetHero===0&&opening){
     playCue('uiDeny')
    }else{
     roster.slots[cur.over]=cur.heroId
     playCue('cardSet');selected=-1;layout()
    }
   }
   if(cur.over!==cur.index&&roster.slots[cur.over]===cur.heroId)field.flashPlacement(cur.over)
  }else if(cur.kind==='slot'&&cur.heroId!==0&&!opening&&remove){
   roster.slots[cur.index]=-1
   playCue('cardLift');selected=-1;layout()
  }else playCue('uiBack')
 }
 layer.addEventListener('pointerup',e=>endDrag(e,false))
 layer.addEventListener('pointercancel',e=>endDrag(e,true))
 layer.addEventListener('wheel',e=>e.stopPropagation())
 layer.addEventListener('click',e=>{
  e.stopPropagation()
  // A touchscreen can dispatch a compatibility click to the battlefield
  // after pxui consumed the tap. Never route that through the fallback UI.
  if(forming||hud||overlay||trainingRoad)return
  if(suppressClick){suppressClick=false;return}
  if(phase==='won'&&training<0&&inspectPrize(modal,e.target))return
  const btn=(e.target as Element).closest<HTMLButtonElement>('button[data-battle]')
  if(btn&&!btn.disabled&&(modal.hidden||modal.contains(btn)))act(btn.dataset.battle!)
  else if(buffOpen&&!(e.target as Element).closest('.bt-synergy')){buffOpen=false;layout()}
  else if(!btn&&phase==='won'&&training<0&&(e.target as Element).closest('.bt-report')&&
    !(e.target as Element).closest('.prize,.score-line,.report-tabs'))act('confirm')
 })
 window.addEventListener('keydown',keyboard,true)
 const savedField=iron&&roster.ironEnding?new Skirmish(o,roster):undefined
 const ending=savedField&&restoreIronVictory(roster,savedField)
 if(savedField&&ending){
  sim=savedField
  mark('fighting')
  totals()
  el('.bt-top').hidden=deck.hidden=true
  field.setFormation(false,[-1,-1,-1,-1,-1],-1)
  field.draw(sim,0,clock,false)
  if(ending==='report')showReport()
  else finishBattle()
 }else layout(true)
 now=performance.now();raf=requestAnimationFrame(frame)
}

