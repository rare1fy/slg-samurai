import {arakiId,challengeAt,rideIn,wolfRoad} from '../battle/wolf-relief'
import {cost,type Skirmish,type Unit,roadMerit,skillClock,type Challenge,type Roster} from '../battle/combat'
import {canLearnRoad,roadLevelCap,roadLabels,roadLevel,roadSkillBooks,roadSkillSteps} from '../battle/road'
import {busts} from '../cast-art'
import {rarity} from '../../art/edo-ui/runtime/progression.mjs'
import {battleOverlay} from './battle'

import type {BattleNumbers} from '../battle/numbers'
type Fight={sim:Skirmish,r:Roster,numbers:BattleNumbers,project:(u:Unit)=>{left:number,top:number},bannerVisible:()=>boolean}
let fight:Fight|undefined,sequence=0
export function battleAction(data?:Fight,act?:(k:string)=>void){
 sequence++;fight=data
 if(!battleOverlay(data?'road_action':'',act)){fight=undefined;return false}
 return true
}

export type RoadTip={title:string,name:string,message:string}
export function roadBonusText(special:number){
 const bonus=Math.round((special-1)*10000)/100
 return '招式伤害'+(bonus>=0?'+':'')+bonus+'%'
}
type RoadPanel={
 page:'house'|'card'|'team'|'profile',r:Roster,o:Challenge,id:number,team:number[],tab:number,filter:number,
 tip?:RoadTip,turned:number,goal?:number,
 house?:{inn:boolean,shadow:boolean,jade:number,tickets:number,wait:number,books:number}
}
let current:RoadPanel|undefined,completedPrompt=false
export function showRoad(state?:RoadPanel,act?:(k:string)=>void){
 completedPrompt=!!state&&state.page==='profile'&&!state.house&&!state.goal&&state.o.stage===4&&current?.goal===5
 current=state
 return battleOverlay(state?'road_'+state.page:'',act)
}
const asset=(name:string)=>'assets/'+name+'.webp'
export const portrait=(id:number,full=false)=>id<100?asset('hero-'+(full?'bust-':'face-')+id):id===170?asset('ceremony-aya'):busts[id]
// The street roster has independent marks, tickets and portrait grades (B road team).
const roadGrades:Record<number,string>={3:'SSR',4:'SR',153:'SSR',170:'SR',137:'UR'}
export const grade=(id:number)=>roadGrades[id]||rarity[id]||'SR'
const fullName=(id:number,short:string)=>id===3?'黑濑重信':id===4?'坂井玄次':short
export const roadCrop=(id:number)=>asset((id>=100?'b-road-bust-':'b-bust-cut-')+id)
export const petal=(step:number)=>asset('b-petal-6-'+Math.max(0,Math.min(6,step)))
export function frame(id:number,o:Challenge){
 const quality=o.road||id>=100?grade(id):rarity[id]
 return quality==='UR'?'item_gold':quality==='SSR'?'item_purple':'item_blue'
}
const number=(n:number)=>n.toLocaleString('zh-CN')
const clock=(n:number)=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(t=>String(t).padStart(2,'0')).join(':')

export function bindRoad(ui:any,fire:(action:string)=>void){
 const bound=new Set<string>()
 function controls(page:string){
  const node=(k:string)=>ui.node('road_'+page+'_'+k)
  const value=(k:string,value:string|number)=>node(k).set({vars:{value}})
  const visible=(k:string,visible:boolean)=>node(k).set({visible})
  function tap(k:string,act=k,enabled=true){
   const h=node(k)
   if(!bound.has(h.id)){
    bound.add(h.id)
    if(h.id==='road_profile_go')h.on('down',()=>{if(h.ov.act==='level')fire('level')})
    h.on('tap',()=>{if(h.ov.act&&h.ov.act!=='level')fire(h.ov.act)})
   }
   h.set({act});h.disabled=!enabled
  }
  function stars(key:string,n:number){
   for(let i=0;i<5;i++){
    const s=n-6*i
    node(key+i).set({src:petal(s)})
   }
  }
  function tabs(key:string,k:string,n:number,enabled=true){
   for(let i=0;i<3;i++){
    node(key+i).set({fill:n===i?'#a33420':'#35271e'})
    tap(key+i,k+i,enabled||n===i)
   }
  }
  return {node,value,visible,tap,stars,tabs}
 }
 let previous:{id:number,n:number}|undefined
 let spark:{at:number,key:number}|undefined
 function paintPetals(){
  if(!spark)return
  const {at,key}=spark
  const p=Math.min(1,(performance.now()-at)/470),wave=Math.sin(p*Math.PI)
  const slot=Math.floor(key/6),step=key%6,size=21+wave*19
  const r=step===5?0:9,theta=step*.4*Math.PI
  ui.node('road_profile_star'+slot).set({scale:1+wave*.27})
  ui.node('road_profile_glint').set({visible:p<1,x:slot*30+15+r*Math.sin(theta)-size/2,y:15-r*Math.cos(theta)-size/2,w:size,h:size,opacity:wave})
  if(p===1)spark=undefined
 }
 function open(){
  const state=current!
  const {r,o,page,team,tab,filter,id,goal,house,tip}=state
  const {node,value,visible,tap,stars,tabs}=controls(page)
  if(spark){
   ui.node('road_profile_star'+Math.floor(spark.key/6)).set({scale:1})
   ui.node('road_profile_glint').visible=false
   spark=undefined
  }
  if(page!=='profile'||tab!==1)previous=undefined
  const info=(i:number)=>roadLabels(r,o,i)
  const shard=(i:number)=>r.road?.shards?.[i]??0
  const step=(i:number)=>roadMerit(r,i)
  const need=(i:number)=>2+Math.floor(step(i)/6)
  const rank=(i:number)=>!!house&&step(i)<30&&shard(i)>=need(i)
  const train=(i:number)=>info(i).lv<roadLevelCap(o)&&(!!goal||r.experience>=cost(info(i).lv))
  const skill=(i:number)=>!!house&&canLearnRoad(r,i,house.books)
  tap('back','back',!goal)
  if(house&&(page==='card'||page==='house')){
   const {tickets,wait}=house
   node('draw').set({vars:{label:wait?'寻访一次':'免费寻访',sub:wait?'招募券 × 1':'免费'}})
   tap('draw','draw',!wait||tickets>0)
   tap('team')
   if(page==='house'){
    value('tickets',tickets);value('owned',number(house.jade))
    value('countdown',wait?'下次免费  '+clock(wait):'可免费寻访')
    visible('dot',!wait)
   }else{
    const {seen,id:who,amount}=r.road!.invitation!
    value('tickets','招募券 × '+tickets)
    value('remaining',wait?'下次免费　'+clock(wait):'可免费寻访')
    visible('flip_note',!seen)
    visible('flip',!seen);visible('face',seen);visible('actions',seen)
    tap('flip')
    tap('flip_note','flip',!seen)
    if(seen){
     visible('grade',who>=0)
     if(who>=0)node('grade').src=asset('b-quality-'+grade(who).toLowerCase())
     node('art').src=who<0?asset(who===-1?'star':'book'):roadCrop(who)
     value('qty','× '+amount)
     value('drop',who<0?(who===-1?'修行经验':'技能书'):fullName(who,info(who).h.name)+'碎片')
    }
   }
  }else if(house&&page==='team'){
   tabs('filter','f',filter)
   const members=team.filter(i=>!filter||filter===(info(i).h.front?1:2))
   if(house.shadow&&!filter)members.push(137)
   for(let index=0;index<5;index++){
    const i=members[index],key='unit'+index
    visible(key,i!=null)
    if(i==null)continue
    const reserve=i===137
    const tier=grade(i).toLowerCase()
    node(key+'_edge').src=asset('b-card-'+tier+(reserve?'-off':''))
    node(key+'_grade').src=asset('b-quality-'+tier)
    node(key+'_face').set({src:roadCrop(i),tint:reserve?'#838383':'#ffffff'})
    node(key+'_face').disabled=reserve
    node(key+'_level').set({color:reserve?'#ffcc85':tier==='ssr'?'#e5b2ff':'#a6dfff'})
    value(key+'_name',reserve?'荒木甚内':fullName(i,info(i).h.name))
    value(key+'_level',reserve?'未入队':'Lv.'+info(i).lv)
    visible(key+'_stars',!reserve)
    stars(key+'_stars',step(i))
    visible(key+'_dot',!reserve&&(rank(i)||train(i)||skill(i)))
    tap(key,reserve?'':'pick'+i)
   }
   tap('inn','inn',house.inn)
  }else if(page==='profile'){
   const {lv,h,hp,atk,power:powerNow,special,slot}=info(id),n=step(id)
   const icon=asset(h.front?'hero-sword':'hero-bow')
   node('portrait').src=portrait(id,true)
   value('name',fullName(id,h.name));node('grade').src=asset('b-medal-'+grade(id).toLowerCase())
   node('class').src=icon;value('power',number(powerNow))
   tap('prev','prev',!goal);tap('next','next',!goal)
   tabs('tab','t',tab,!goal)
   visible('tabdot1',rank(id));visible('tabdot2',skill(id))
   visible('stats_bg',tab!==2)
   visible('attributes',!tab);visible('ranks',tab===1);visible('skill',tab===2)
   const now=[atk,hp,powerNow]
   let label='',sub='',guide=''
   if(!tab){
    value('level','Lv.'+lv)
    now.forEach((v,i)=>value('stat'+i,number(v)))
    label=goal&&o.stage!==4?'按住升级':'升级'
    sub='经验 '+number(r.experience)+' / '+cost(lv)
    guide=goal?'修行至 '+goal+' 级':lv>=roadLevelCap(o)?'需提升天守阁':train(id)?'长按连续升级':'修行经验不足'
   }else if(tab===1){
    stars('star',n)
    for(let k=0;k<6;k++)node('pip'+k).src=asset('b-road-step-'+(n===30||k<n%6?1:0))
    if(previous?.id===id&&previous.n+1===n&&!tip&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)spark={at:performance.now(),key:n-1}
    previous={id,n}
    value('progress',n>=30?'已满星':'本星进度  '+n%6+' / 6')
    // Preview the very same stats the next paid step would produce without spending a shard.
    const road=r.road!
    const after=roadLabels({...r,road:{...road,marks:{...road.marks,[id]:Math.min(30,n+1)}}},o,id)
    now.forEach((v,i)=>value('now'+i,number(v)))
    ;[after.atk,after.hp,after.power].forEach((v,i)=>value('after'+i,number(v)))
    label=n>=30?'已满星':'升星'
    sub=n>=30?'':'碎片 '+shard(id)+' / '+need(id)
    guide=house?'满星强化招式':'前往家臣升星'
   }else{
    const technique=r.road?.technique?.[id]??0
    node('skill_art').src=icon
    value('technique',h.skill+'　Lv.'+(1+technique))
    value('effect',h.description)
    let detail=roadBonusText(special)
    if(slot>=0){
     const {skill,cooldown}=skillClock(slot,!house&&o.stage===13,h.front)
     const seconds=(n:number)=>Math.round(n*100)/100+'秒'
     detail+='　'+(house?'常规':'')+'就绪'+seconds(skill)+'　冷却'+seconds(cooldown)
    }
    value('bonus',h.abilityReady?detail:'十级解锁')
    label=technique>=roadSkillSteps?'已精通':'修习'
    sub=technique>=roadSkillSteps?'':'技能书 '+number(house?.books??(r as Roster&{books?:number}).books??0)+' / '+roadSkillBooks
    guide=!h.abilityReady?'十级习得招式':n<6?'一星可修习':!house?'前往家臣修习':''
   }
   const enabled=!tab?train(id):tab===1?rank(id):skill(id)
   value('guide',completedPrompt?'':guide);visible('dot',enabled)
   visible('hand',o.stage===4&&!!goal&&!tip)
   visible('done_hand',completedPrompt)
   node('go').set({vars:{label,sub},frame:'b_red'})
   tap('go',['level','rank','skill'][tab],enabled)
  }
  const screens=['road_'+page]
  if(tip){
   const t=controls('tip')
   t.node('crest').src=tab===1?asset('hero-star'):node('class').src
   t.node('title').text=tip.title;t.value('name',tab===1?fullName(id,tip.name):tip.name);t.value('message',tip.message);t.tap('ok')
   screens.push('road_tip')
  }
  return screens
 }
 // The arriving rider is a scene actor until his interruption ends. He has
 // no player skill or cooldown, and is never inserted in the saved roster.
 let lastFrame=''
 // Five per side plus a late reinforcement in a regular boss encounter.
 const healthCount=11
 function trackHealth(){
  for(let i=0;i<healthCount;i++)ui.world('road_action_head'+i).follow(()=>{
   const u=fight?.sim.units[i]
   if(!fight||!u)return
   const {left,top}=fight.project(u)
   return {nx:left/50-1,ny:1-top/50,hide:left<0||left>100||top<0||top>100}
  })
 }
 // Battle events arrive from a different frame callback. Sample the label
 // lifetime independently of the simulation, including the last hit's hold.
 const inkColors={normal:'#fff7e6',highlight:'#ffe399',crit:'#ffbd42',heavy:'#ffda73',heal:'#a1f78b'}
 let floats:{world:any,ink:any,nx:number,ny:number}[]|undefined
 function labels(numbers:BattleNumbers){
  if(!floats)floats=Array.from({length:20},(_,i)=>{
   const slot={world:ui.world('road_action_float'+i),ink:ui.node('road_action_ink'+i),nx:0,ny:0}
   slot.world.follow(()=>slot)
   return slot
  })
  const now=performance.now(),active=numbers.labels
  while(active.length>floats.length)active.shift()
  for(let k=active.length-1;k>=0;k--)if(now>=active[k].until)active.splice(k,1)
  for(let i=0;i<floats.length;i++){
   const slot=floats[i],a=active[i]
   if(!a){if(slot.world.visible)slot.world.visible=false;continue}
   const t=(now-a.when)/(a.until-a.when),move=1-(1-t)**2
   const scale=t<.09?.7+(a.peak-.7)*t/.09:1+(a.peak-1)*Math.max(0,1-(t-.09)/.18)
   slot.nx=(a.x0+move*a.d)/50-1
   slot.ny=1-(a.y0-move*a.lift)/(50*a.ratio)
   slot.world.set({visible:true,opacity:Math.min(1,(1-t)/.32),scale:scale*a.fontH/3.03})
   slot.ink.set({vars:{value:a.text},color:a.received?'#ffc1b2':inkColors[a.tier]})
  }
 }
 function hud(){
  if(!fight)return
  labels(fight.numbers)
  const {sim,r}=fight
  const {node,value,visible,tap}=controls('action')
  const banner=fight.bannerVisible()
  const key=[sequence,sim.time,r.speed,banner].join('-')
  if(lastFrame===key)return
  if(!lastFrame)trackHealth()
  lastFrame=key
  for(let i=0;i<healthCount;i++){
   const u=sim.units[i]
   visible('head'+i,!banner&&!!u?.hp)
   if(!u?.hp)continue
   node('health'+i).set({max:u.max,value:u.hp,fill:u.ally?'#8ce05a':'#ef6459',
    fillHi:u.ally?'#a3e477':'#ff8877',fillLo:u.ally?'#73bd45':'#ca4944'})
  }
  const locked=sim.result!==null||wolfRoad(sim.options)&&sim.time>=rideIn
  value('elapsed',clock(Math.floor(sim.time)).slice(3))
  value('speed',(locked?1:r.speed)+' ×')
  tap('speed','speed',!locked);tap('skip','skip',!locked)
  // Reserve NPCs spawn after the enemies. Only Araki brings a skill card.
  const firstEnemy=sim.units.findIndex(u=>!u.ally)
  const party=sim.units.filter(u=>u.ally&&(u.id<firstEnemy||u.hero===arakiId&&sim.time>=challengeAt))
  for(let i=0;i<5;i++){
   const u=party[i],key='slot'+i
   visible(key,!!u)
   if(!u)continue
   const guest=u.hero===arakiId
   const lv=guest?20:roadLevel(r,u.hero)
   node(key+'_frame').frame=guest?'item_gold':frame(u.hero,sim.options)
   node(key+'_face').src=portrait(u.hero)
   node(key+'_hp').set({max:u.max,value:u.hp})
   node(key).disabled=!u.hp
   value(key+'_level','Lv.'+lv)
   const timed=!guest&&u.abilityReady!==false&&!!u.hp
   visible(key+'_timer',timed)
   if(timed){
    // A cooldown can expire before the next attack, or just before defeat.
    // Only an actual release of the special move earns the cast cue.
    const casting=u.strike?.special&&sim.time-u.strike.at<.29
    const left=Math.ceil((u.skill-1e-6)*10)/10
    value(key+'_timer',casting?'发动':left<=0?'就绪':left.toFixed(1)+'秒')
   }
  }
 }
 function animate(){
  if(current?.page==='profile')return paintPetals()
  if(current?.page!=='card'||!current.turned)return
  const p=Math.min(1,(performance.now()-current.turned)/260)
  ui.node('road_card_face').set({scale:.2+.8*(1-(1-p)**3),opacity:Math.min(1,p*3)})
  ui.node('road_card_actions').set({visible:p===1})
  if(p===1)current.turned=0
 }
 return {open,animate,hud}
}
