import {battlePortrait} from '../engine/portraits'
import {BattleNumbers} from './numbers.ts'
import './battle.css'
import './heroes.css'
import {ids as characterIds,roster as cast} from '../../art/edo-cast/roster.js'
import {busts,fulls} from '../cast-art.ts'
const kagehisa=fulls[141],chiyo=fulls[132],genzo=fulls[139],veteran=busts[138],bountyHunter=busts[137],genji=fulls[142],yashichi=fulls[149]
import {Skirmish,step,slots,heroes,available,createRoster,usableLineup,auto,deploy,power,vitality,stats,cost,strengthen,reward} from './combat'
import type {Challenge,Roster,Unit} from './combat'
import {Field} from './field'
import {fx as playCue,stopFx} from '../foley'
import {BattleSounds} from './sounds'
import {lesson,quickDeploy,confirmDeployment,formationRules,takeLesson} from './lessons'
import {battleSlot as slot,validRoster} from '../saves'

const illustrations:Partial<Record<string,string>>={lord:kagehisa,guard:chiyo,elder:genzo,ronin:veteran,genji,carpenter:yashichi}
const offices:Record<string,string>={lord:'赤松奉行',guard:'捕吏',elder:'老牢番',ronin:'归乡武士',genji:'赤鬼众',carpenter:'木匠'}
function read(o:Challenge){
 const r=createRoster()
 try{
  const data=JSON.parse(localStorage.getItem(slot(o.demo))||'null') as Roster|null
  if(validRoster(data))Object.assign(r,data)
 }catch{/* The encounter can run with an in-memory roster. */}
 r.slots=usableLineup(r,o.stage)
 if(o.stage===0)auto(r,o.stage)
 else if(o.stage===4&&quickDeploy(r,o))r.slots.fill(-1)
 else if(o.stage===1&&!r.wins.includes(1))r.slots=[-1,-1,-1,0,-1]
 else if(r.slots.every(id=>id<0))auto(r,o.stage)
 else if(o.stage<=3&&!r.slots.includes(0))deploy(r,0)
 if(!quickDeploy(r,o)&&o.stage>1&&!(o.guided&&o.stage===2)&&!r.wins.includes(o.stage))for(const id of available(o.stage))deploy(r,id)
 return r
}

type Phase='formation'|'fighting'|'won'|'lost'
const button=(key:string,label:string,style='',blocked=false)=>`<button type="button" data-battle="${key}" class="${style}" ${blocked?'disabled':''}>${label}</button>`
const total=(units:Unit[])=>units.reduce((n,u)=>n+power(u.max,u.attack),0)
const percent=(value:number)=>Math.max(0,Math.min(100,value*100))+'%'

export function openBattle(parent:HTMLElement,o:Challenge,finish:(won:boolean)=>void){
 if(parent.querySelector('#battle'))return
 if(o.guided&&o.stage===13)o={...o,boss:true,scriptedLoss:true}
 const objective=o.guided&&o.stage===12?'擒拿水野源太':o.guided&&o.stage===16?'夺回刀锻冶':''
 const layer=document.createElement('div')
 layer.id='battle';layer.tabIndex=-1
 layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true')
 layer.setAttribute('aria-label',o.title)
 layer.innerHTML=`<canvas aria-label="战场"></canvas>
  <div class="bt-top">
   <div class="bt-head">${button('exit','撤回','bt-small')}<div><small>${o.boss?'首领战':'第 '+o.stage+' 战'}</small><strong></strong></div><span class="bt-time"></span></div>
   <div class="bt-total"><div><span></span><i></i></div><em>战</em><div><span></span><i></i></div></div>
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
 const field=new Field(layer.querySelector('canvas')!,o.boss)
 const sounds=new BattleSounds()
 const roster=read(o),owned=available(o.stage)
 let sim:Skirmish,allies:Unit[],foes:Unit[],phase:Phase='formation',selected=-1,training=-1
 let now=performance.now(),duration=0,acc=0,clock=0,raf=0,closed=false
 let report:ReturnType<typeof reward>|null=null
 let signalDue=!!o.guided&&o.stage===12,skipAfterSignal=false
 let stat:'damage'|'taken'|'healed'='damage'
 const persist=()=>{try{localStorage.setItem(slot(o.demo),JSON.stringify(roster))}catch{}}
 const unitIcon=(u:Unit)=>u.role==='130'?`<img src="${battlePortrait('spokesman')}" alt="" draggable="false">`:icon(u.hero)
 const icon=(id:number)=>`<img src="${field.portraits[id]}" alt="" draggable="false">`
 function close(cancel:boolean){
  if(closed)return
  closed=true;cancelAnimationFrame(raf);persist()
  stopFx('battle')
  playCue(cancel?'uiBack':'uiConfirm')
  window.removeEventListener('keydown',keyboard,true)
  numbers.clear();field.destroy();layer.remove()
  if(cancel&&o.onCancel)o.onCancel()
  else finish(!cancel&&phase==='won')
 }
 function mark(next:Phase){layer.dataset.phase=phase=next}
 function totals(){
  allies=sim.units.filter(u=>u.ally);foes=sim.units.filter(u=>!u.ally)
  el('.bt-total div:first-child span').textContent='我方  '+total(allies)
  el('.bt-total div:last-child span').textContent='敌方  '+total(foes)
 }
 function layout(){
  mark('formation');field.reset();modal.hidden=true;banner.hidden=true
  sim=new Skirmish(o,roster)
  heads.replaceChildren();numbers.clear();report=null
  totals()
  const {opening,missing,deployFirst,next,guided,ready}=formationRules(roster,o,owned)
  const guide=deployFirst?'点「一键上阵」，前排持枪挡敌，后排压阵':
   next?'点「养成」，将'+heroes[next.id].name+'升到 '+next.level+' 级':
   selected!==-1?(opening?'点另一阵位交换':'点另一阵位交换，点原位撤下'):
   missing?'点击武将上阵，或一键布阵':opening?'点蓝色阵位换位':'点蓝色阵位换位，点武将撤下'
  const cards=owned.map(id=>{
   const h=heroes[id],index=roster.slots.indexOf(id)
   const label=id===0?'督阵':index>=0?(index+1)+'位':'待命'
   return button('hero-'+id,`<em>${label}</em>${icon(id)}<strong>${h.name}</strong><small>Lv.${roster.levels[id]} · ${h.front?'前':'后'}</small>`,'bt-card '+(index>=0?'bt-active':'')+(next?.id===id?' bt-prompt':''),guided&&next?.id!==id)
  }).join('')
  deck.innerHTML=`<div class="bt-tip">${guide}</div><div class="bt-strip">${cards}</div>
    <div class="bt-actions">${button('train','养成','bt-plain'+(next?' bt-prompt':''),deployFirst)}
     ${button('auto','一键上阵','bt-gold '+(deployFirst||missing&&!next?'bt-prompt':''),!!next)}
     ${button('start','出 阵',ready&&!missing?'bt-prompt':'',!ready)}</div>`
  positions.innerHTML=guided?'':slots.map(([x,z],i)=>{
   const loc=field.project(x,z,0)
   return `<button class="bt-cell ${i===selected?'bt-selected':''}" data-battle="slot-${i}" style="left:${loc.left}%;top:${loc.top}%" aria-label="${i+1}号位"><i>${roster.slots[i]<0?'+':''}</i><span>${i+1}</span></button>`
  }).join('')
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
 function train(id:number,completed=false){
  training=id
  const h=heroes[id],lv=roster.levels[id],stars=roster.stars[id],points=cost(lv)
  const {hp,attack}=stats(roster,id,o.force)
  const canTrain=owned.includes(id),next=lesson(roster,o)
  const chosen=next?.id===id
  const guide=next?(chosen?(next.subsidy?'奉行所补足 '+next.subsidy+' 经验':'需 '+next.tuition+' 经验'):'点选'+heroes[next.id].name+'，继续修行'):
   completed?h.name+'已升到 '+lv+' 级，回阵迎敌':''
  const levelText=next?'升至 '+next.level+' 级':lv>=25?'等级已满':'升级 · '+points+'经验'
  const fullName=cast.get(String(characterIds[h.role as keyof typeof characterIds]))?.fullName
  const members=owned.includes(0)?owned:[0,...owned]
  const strip=members.map(i=>button('choose-'+i,icon(i)+'<strong>'+heroes[i].name+'</strong>','bt-card '+(i===id?'bt-active':'')+(next?.id===i&&!chosen?' bt-prompt':''),!!next&&next.id!==i)).join('')
  modal.innerHTML=`<div class="bt-window bt-gallery">
   <div class="bt-ribbon">家臣修行</div>
   <div class="bt-earn">${guide||'经验 '+roster.experience+'　·　朱印 '+roster.seals}</div>
   <div class="bt-strip">${strip}</div>
   <div class="bt-scroll">
    <img class="bt-standing" alt="${h.name}全身立绘" draggable="false">
    <div class="bt-dossier">
      <small>${offices[h.role]}　·　${canTrain?(h.front?'前阵':'后阵'):'本战留守'}</small>
      <h3>${fullName||h.name} <sup>Lv.${lv}</sup><span>${'★'.repeat(stars)}</span></h3>
      <div class="bt-numbers"><div>体力 <b>${hp}</b></div><div>攻击 <b>${attack}</b></div><div>战力 <b>${power(hp,attack)}</b></div></div>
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
  if(!formationRules(roster,o,owned).ready)return
  mark('fighting');selected=-1
  playCue('battleStart')
  duration=1.05;acc=0
  positions.replaceChildren()
  el('[data-battle=exit]').hidden=true
  banner.hidden=false;banner.textContent=objective||(o.boss?'迎战大将':'开 战')
  now=performance.now()
  const cards=allies.map(u=>`<div class="bt-card" data-bt-id="${u.id}">${unitIcon(u)}
   <strong>${heroes[u.hero].skill}</strong><i></i><i></i></div>`).join('')
  deck.innerHTML=`<div class="bt-strip">${cards}</div>
   <div class="bt-actions">${button('speed',roster.speed+' ×','bt-plain')}<div class="bt-auto">自动战斗</div>${button('skip','跳过','bt-plain')}</div>`
 }
 // The signal belongs to battle time, including fast-forward. Pause the
 // simulation on that frame until the player dismisses the illustration.
 function signal(skip:boolean){
  stopFx('battle')
  signalDue=false;skipAfterSignal=skip
  banner.hidden=true
  modal.innerHTML=`<div class="bt-signal">
   <img alt="荒木甚内封住山口" draggable="false">
   <div><small>烽火台　荒木甚内</small><strong>退路归我。</strong>
    <p>别误会，我只关心<br>这头狼值多少赏金。</p>
    ${button('continue','合围黑狼','bt-gold')}</div></div>`
  modal.querySelector('img')!.src=bountyHunter
  modal.hidden=false
 }
 function skipFight(){
  if(signalDue){
   while(sim.time<5&&sim.result===null)sim.tick()
   field.draw(sim,0,clock,false);bars()
   signal(true)
   return
  }
  sim.skip();totals();banner.hidden=true;showReport()
 }
 function showReport(){
  if(!report){
   stopFx('battle')
   numbers.clear()
   heads.replaceChildren()
   mark(sim.result?'won':'lost')
   report=reward(roster,o,!!sim.result);stat='damage';persist()
  }
  const won=phase==='won'
  const retreat=o.guided&&o.stage===13
  const course=lesson(roster,o)
  const title=won?(objective?(o.stage===12?'擒获水野源太':'夺回刀锻冶'):'凯 旋'):retreat?'撤 出 伏 圈':o.scriptedLoss?'中 伏':'败 退'
  const copy=won?(report.first?'首胜':'复胜')+' · 经验 +'+report.xp+(report.seals?'　朱印 +1':''):
    retreat?'佯退引敌出门，沿西巷追上押车人。':
    course?'阵线被冲破了。让'+heroes[course.id].name+'升至 '+course.level+' 级再战。':
    o.scriptedLoss?'伏兵截断去路，先退回城内。':'修行经验 +24　调整阵容再战'
  const label={damage:'伤害',taken:'承伤',healed:'治疗'}[stat]
  const max=Math.max(1,...allies.map(u=>u[stat]))
  const rows=[...allies].sort((a,b)=>b[stat]-a[stat]).map(u=>`<div class="bt-row">${unitIcon(u)}<strong>${u.name}</strong>
    <div><i style="width:${percent(u[stat]/max)}"></i></div><span>${u[stat]}</span></div>`).join('')
  modal.innerHTML=`<div class="bt-window">
   <div class="bt-ribbon">${title}</div>
   <div class="bt-earn">${copy}</div>
   <div class="bt-sub"><strong></strong><span>${sim.time.toFixed(1)} 秒</span>${button('stats',label+' ⇄','bt-plain')}</div>
   <div class="bt-rows">${rows}</div>
   <div class="bt-actions">
    ${course?button('train','修行 · '+heroes[course.id].name,'bt-gold bt-prompt'):!won&&!o.scriptedLoss?button('train','去修行','bt-gold')+button('retry','再战','bt-plain'):''}
    ${button('confirm',won?'凯旋回城':retreat?'撤离追击':o.scriptedLoss?'撤离':'返回')}
   </div>
  </div>`
  el('.bt-sub strong').textContent=o.title
  el('[data-battle=exit]').hidden=true
  modal.hidden=false
 }
 function act(value:string){
  const [key,id]=value.split('-')
  if(key==='exit'){close(true);return}
  if(key==='continue'){
   playCue('uiConfirm')
   modal.hidden=true
   if(skipAfterSignal||sim.result!==null)skipFight()
   return
  }
  const next=lesson(roster,o)
  if(key==='train'||key==='choose'){playCue('cardLift');train(key==='train'?next?.id??1:Number(id));return}
  if(key==='back'||key==='retry'){playCue(key==='back'?'uiBack':'uiConfirm');training=-1;layout();return}
  if(key==='level'||key==='star'){
   if(next){
    if(key==='level'&&takeLesson(roster,o,training)){playCue('upgrade');persist();train(training,true)}
    return
   }
   strengthen(roster,training,key==='star');playCue('upgrade');persist();train(training);return
  }
  if(phase==='formation'){
   if(key==='auto'){
    confirmDeployment(roster,o)
    auto(roster,o.stage);playCue('cardSet');selected=-1;layout()
   }
   if(key==='hero'){if(next){playCue('cardLift');train(next.id)}else toggle(Number(id))}
   if(key==='slot')pick(Number(id))
   if(key==='start')start()
  }else if(phase==='fighting'){
   if(key==='speed'){
    playCue('uiTap')
    roster.speed=roster.speed===1?2:1
    el('[data-battle=speed]').textContent=roster.speed+' ×'
   }
   if(key==='skip'){playCue('uiTap');skipFight()}
  }else{
   if(key==='confirm')close(false)
   if(key==='stats'){playCue('uiTap');stat=stat==='damage'?'taken':stat==='taken'?'healed':'damage';showReport()}
  }
 }
 function keyboard(e:KeyboardEvent){
  e.stopPropagation()
  if(e.key!=='Escape')return
  e.preventDefault()
  if(!modal.hidden&&modal.querySelector('[data-battle=continue]'))act('continue')
  else if(training>=0)act('back')
  else if(phase==='formation')close(true)
  else if(phase==='fighting')act('skip')
  else act('confirm')
 }
 function bars(){
  const blue=el('.bt-total div:first-child i'),red=el('.bt-total div:last-child i')
  blue.style.width=percent(vitality(allies));red.style.width=percent(vitality(foes))
  if(phase!=='fighting')return
  el('.bt-time').textContent=sim.time.toFixed(1)+' 秒'
  for(const u of sim.units){
   let hp=heads.children[u.id] as HTMLElement|undefined
   if(!hp){
    hp=document.createElement('div')
    hp.className=u.ally?'bt-ally':'bt-enemy';hp.innerHTML='<i></i>'
    heads.append(hp)
   }
   hp.hidden=!u.hp
   const pos=field.projectUnit(u,u.boss?3.48:2.65)
   hp.style.left=Math.max(6,Math.min(94,pos.left))+'%';hp.style.top=Math.max(14,pos.top)+'%'
   const ratio=percent(u.hp/u.max)
   hp.firstElementChild!.setAttribute('style','width:'+ratio)
   if(!u.ally)continue
   const card=deck.querySelector<HTMLElement>('[data-bt-id="'+u.id+'"]')
   if(!card)continue
   card.classList.toggle('bt-dead',!u.hp)
   card.querySelector<HTMLElement>('i')!.style.width=ratio
   card.querySelector<HTMLElement>('i:last-child')!.style.width=percent(1-u.skill/u.cooldown)
  }
  if(sim.events.length){
   const ratio=fx.clientHeight/Math.max(1,fx.clientWidth)
   const blocked=sim.units.filter(u=>u.hp>0).map(u=>{
    const p=field.projectUnit(u,u.boss?3.48:2.65)
    return {x:Math.max(6,Math.min(94,p.left)),y:Math.max(14,p.top)*ratio,w:10.5,h:2}
   })
   // Give simultaneous criticals first choice of the space over the unit.
   const frame=performance.now()
   for(const ev of [...sim.events].sort((a,b)=>Number(!!b.critical)-Number(!!a.critical))){
    const {unit,kind}=ev
    numbers.pop(ev,field.projectUnit(unit,(unit.boss?3.48:2.65)+(kind==='skill'?.92:.36)),blocked,frame)
    if(ev.critical)field.hit(ev.direction)
    if(kind==='ally')totals()
   }
  }
  sim.events=[]
 }
 function frame(timestamp:number){
  if(closed)return
  const realDt=Math.max(0,(timestamp-now)*.001),dt=Math.min(.16,realDt);now=timestamp
  if(!document.hidden&&modal.hidden){
   clock+=dt*(phase==='fighting'?roster.speed:1)
   if(phase==='fighting'){
    if(duration>0){
     duration-=dt
     if(duration<=0){
      banner.hidden=true
      if(sim.result!==null)showReport()
     }
    }else if(sim.result===null){
     const previous=sim.time
     acc+=dt*roster.speed
     while(acc>=step&&sim.result===null){
      sim.tick();acc-=step
      if(signalDue&&(sim.time>=5||sim.result!==null)){
       signal(false);acc=0;break
      }
     }
     if(modal.hidden)sounds.frame(sim,previous,timestamp,playCue)
     if(sim.result!==null){
      duration=1.45;banner.hidden=false
      banner.textContent=sim.result?'大 捷':o.scriptedLoss?'中伏 · 撤退':'撤 退'
      for(const u of sim.units)u.walking=false
     }
    }
   }
   field.draw(sim,dt,clock,phase==='formation',acc,realDt);bars()
  }
  raf=requestAnimationFrame(frame)
 }
 for(const name of ['pointerdown','pointermove','pointerup','pointercancel','wheel'])layer.addEventListener(name,e=>e.stopPropagation())
 layer.addEventListener('click',e=>{
  e.stopPropagation()
  const btn=(e.target as Element).closest<HTMLButtonElement>('button[data-battle]')
  if(btn&&!btn.disabled&&(modal.hidden||modal.contains(btn)))act(btn.dataset.battle!)
 })
 window.addEventListener('keydown',keyboard,true)
 layout();raf=requestAnimationFrame(frame)
}

