import {createUI} from '../vendor/pxui/pxui.js'
import font from '../../ui/font.js'
import layout from '../../ui/layout.json'
import {surface} from './browser'
import {bindProfile} from './profile'
import {bindQuest} from './quest'
import {bindWorld} from './world'
import {bindTraining} from './training'
import {bindSupply} from './supply'
import {bindMisc} from './misc'
import {bindHome} from './home'
import {bindMine,type MineDisplay} from './mine'
import {bindHero} from './hero'
import {bindBuilding} from './building'
import {bindLedger} from './ledger'
import {bindField} from './field'
import {bindCeremony} from './ceremony'
import {bindStudy} from './study'
import {itemName,type Prize} from '../items'
import type {State} from '../game'
import type {View} from '../view'
import type {BuildingMenu} from '../building-menu'

type Act=(id:string)=>void
const images=import.meta.glob<string>('../../ui/assets/*',{eager:true,query:'?inline',import:'default'})
const assets=Object.fromEntries(Object.entries(images).map(([p,url])=>[p.slice('../../ui/'.length),url]))
import {connectBattle} from './battle'

type Hooks={state:()=>State,demo:()=>boolean,page:()=>string,act:Act,ready:()=>boolean,send:(text:string)=>void}
export function createSamuraiUI(host:HTMLElement,canvas:HTMLCanvasElement,h:Hooks){
 const {platform,gl,resize,hook,raise,input}=surface(host,canvas)
 const editor=!!(window as any).__PXUI_IN_EDITOR
 const dev=!!(window as any).__PXUI_DEV
 const ui:any=createUI({platform,gl,font,assets:dev?undefined:assets})
 ui.load(layout,{base:dev?'/ui/':''})
 if(dev){
  const sync=()=>fetch('/ui/layout.json',{cache:'no-store'}).then(r=>r.json()).then(doc=>ui.setLayout(doc))
  void sync()
  if(!editor){
   const events=new EventSource('/__pxui/events')
   events.onmessage=e=>{
    const update=JSON.parse(e.data)
    if(update.type==='layout')void sync()
    if(update.type==='asset')ui.bumpAsset(update.file)
   }
   window.addEventListener('keydown',e=>{
    if(e.key==='F2'){e.preventDefault();const url=new URL(location.href);url.searchParams.set('edit','1');location.href=url.href}
   })
  }
 }
 let active='',selection:BuildingMenu|undefined,modal:string[]=[],model='',last=0
 let visible='',review='',battle='',battleAct:Act|undefined
 let chapter='',chapterKey='',chapterAct:Act|undefined
 const fire:Act=id=>{if(battle)battleAct?.(id);else if(chapter)chapterAct?.(id);else h.act(id)}
 const mine=bindMine(ui,fire)
 let prize=false,notice=''
 function notify(message:string){
  notice=message
  if(message)ui.node('notice_content').set({vars:{message:message.replace(/\[/g,'［').replace(/([^\n]{26})(?=[^\n])/gu,'$1\n')}})
 }
 let picked='',prizeSlot=''
 const tip=ui.world('prize_card')
 tip.follow(()=>{
  if(!prizeSlot||review)return null
  const tile=ui.rect(prizeSlot)
  if(!tile)return null
  const {clamp:gap,h:height}=tip.data
  const below=tile.y<height+gap*2+platform.safeArea().top
  return {x:tile.x+tile.w/2,y:below?tile.y+tile.h+gap+height:tile.y-gap}
 })
 function preview(p:Prize){
  prizeSlot=picked
  const own=p.stock?h.state().stock[p.stock]:p.owned
  const set=(id:string,v:string)=>ui.node('prize_'+id).set({vars:{v}})
  set('title',itemName(p)+(p.amount?' × '+p.amount.toLocaleString('zh-CN'):''))
  set('content',p.description||'')
  set('count',own==null?'':'已拥有  '+Math.floor(own).toLocaleString('zh-CN'))
  prize=true
  ui.show('shared_prize')
 }
 function clear(){prize=false;prizeSlot='';ui.hide('shared_prize')}
 ui.node('prize_clear').on('tap',clear)
 const home=bindHome(ui,fire),hero=bindHero(ui,fire),ledger=bindLedger(ui,fire,preview)
 const buildings=bindBuilding(ui,fire),study=bindStudy(ui,fire)
 const field=bindField(ui,fire,preview),ceremony=bindCeremony(ui,fire,preview)
 const misc=bindMisc(ui,fire,preview,input,h.send),quest=bindQuest(ui,fire,preview)
 const world=bindWorld(ui,fire,preview),supply=bindSupply(ui,fire,preview)
 const training=bindTraining(ui,fire,preview),profile=bindProfile(ui,fire,preview)
 function route(id:string,html='',opening=false){
  const s=h.state(),demo=h.demo()
  return buildings.panel(s,id,demo,opening)??study(s,id,demo)??hero(s,id,demo)??ledger(s,id,demo)
   ??field(s,id,demo)??ceremony(s,id,demo,html)??misc.panel(s,id,html,opening)
   ??quest(s,id,demo)??training(s,id,demo)??profile(s,id,demo)??world(s,id,demo)??supply.panel(s,id,opening)
 }
 let openedAt=0,closingAt=0
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 function dismiss(animate=false){
  input.close()
  if(prize)clear()
  closingAt=animate&&selection&&!reduceMotion?performance.now():0
  if(!closingAt)selection=undefined
  active='';model='';modal=[];last=0;visible=''
 }
 function open(id:string,html=''){
  hero.dismissTip()
  const names=route(id,html,true)
  if(!names)return false
  dismiss()
  active=id;model=html;modal=names;last=performance.now()
  return true
 }
 function select(menu:BuildingMenu){dismiss();selection=menu;openedAt=performance.now();active='clover'}
 function present(names:string[]){
  if(review)return
  if(prize)names.push('shared_prize')
  if(notice&&!battle&&!chapter)names.push('shared_notice')
  const key=names.join('|')
  if(key!==visible||!key){ui.only(...names);visible=key}
 }
 function render(){
  resize()
  gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  ui.render()
 }
 let cached:string[]=[],homeAt=0
 function draw(view:View,obscured:boolean){
  if(battle)return
  if(review){render();return}
  const s=h.state(),page=h.page(),now=performance.now()
  if(active&&active!==page)dismiss()
  if(closingAt&&now-closingAt>=200){closingAt=0;selection=undefined}
  if(selection){
   const n=selection.actions.length,key='building_arc_'+n
   present(buildings.wheel(selection,view,s))
   const arc=ui.node(key).data
   for(let i=0;i<n;i++){
    const b=ui.node(key+'_item_'+i)
    const t=reduceMotion?1:Math.min(1,Math.max(0,(now-openedAt-i*50)/300))
    const enter=t<.65?1.045*(1-Math.pow(1-t/.65,3)):1+.045*(1+Math.cos(Math.PI*(t-.65)/.35))/2
    const k=closingAt?1-((now-closingAt)/200)**2:enter
    const d=b.data
    b.set({scale:Math.max(.001,k),opacity:closingAt?k:Math.min(1,4*k),pivot:[(arc.w*arc.pivot[0]-d.x)/d.w,(arc.h*arc.pivot[1]-d.y)/d.h]})
   }
  }
  else{
   if(active&&now-last>500){
    modal=route(active,model)??modal
    last=now
   }
   const resources=page==='建造'||page==='营造-生产'
   const underlay=!active||resources||['队列抽屉','营造回执','回报'].includes(page)||modal.some(n=>n.startsWith('world_')||n.startsWith('training_')||n.startsWith('profile_')&&n!=='profile_mail'||['study_queue','study_guide','building_upgrade','building_service'].includes(n))
   if(!obscured&&underlay){
    if(!visible||now-homeAt>100||!cached.length){cached=home(s,h.demo(),resources);homeAt=now}
   }else cached=[]
   const base=modal.includes('ledger_queues')?cached.filter(n=>n!=='home_city'&&n!=='home_field'):cached
   present([...base,...modal])
  }
  render()
 }
 // The 3D chapter has its own clock. Render in its frame after projection,
 // never start a second loop or allow the hidden city to receive a tap.
 const mineDisplay:MineDisplay=(m,send)=>{
  if(!m){
   if(chapter){chapter=chapterKey='';chapterAct=undefined;dismiss();raise(false);ui.only();render()}
   return
  }
  const key=m.page+'|'+(m.line??'')+'|'+(m.title??'')+'|'+h.state().trial?.phase
  const now=performance.now()
  if(key!==chapterKey){
   dismiss();chapterKey=key;chapter=m.page;chapterAct=send
   canvas.style.zIndex='130'
   const names=mine.open(m)??route(chapter,'',true)
   if(!names)throw Error('缺少铁山演出界面 '+chapter)
   modal=m.skip?[...names,'mine_skip']:names
   if(names.includes('mine_field')||names.includes('mine_desk')){
    const s=h.state()
    home(m.indoor?{...s,scene:'prison'}:s,h.demo(),true)
    modal=['home_profile',...modal]
   }
   last=now
  }else if(chapter==='铁山派驻'&&now-last>250){
   route(chapter);last=now
  }
  mine.update(m)
  present([...modal]);render()
 }
 // Battles suspend the city tick. Reuse this surface and the same item/award controls.
 let frame=0
 connectBattle((id,cb)=>{
  cancelAnimationFrame(frame);dismiss()
  battle=id;battleAct=cb;raise(!!id)
  if(!id){ui.only();render();return}
  const names=route(id)
  if(!names)throw Error('缺少战报界面 '+id)
  present(names)
  function paint(){if(battle){render();frame=requestAnimationFrame(paint)}}
  paint()
 })
 hook(()=>!review&&!closingAt&&(!!chapter||!!battle||h.ready()&&(!h.page()||active===h.page())),(x,y)=>{
   const target=ui.hitTest(x,y)
   if(active&&target?.startsWith('home_'))return null
   picked=target||''
   return target
  },
  ()=>!!active||!!battle||!!chapter&&chapter!=='desk',()=>fire('队列抽屉'))
 function next(){
  const screen=modal.find(x=>x.startsWith('ceremony_'))
  if(!screen)return false
  const handle=ui.node(screen+'_next')
  if(!handle.visible||!handle.ov.act)return false
  if(h.ready())fire(handle.ov.act)
  return true
 }
 function back(){
  if(prize){clear();return true}
  if(!active)return false
  if(hero.dismissTip())return true
  if(modal.includes('misc_supply')){fire(supply.back);return true}
  if(active.startsWith('tech-info-')){
   const target=ui.node('study_info_close').ov.act
   if(target){fire(target);return true}
  }
  if(active.startsWith('tech-tree-')){fire('tech-list');return true}
  return false
 }
 const city=['home_profile','home_common','home_city','home_field','home_bag','home_quest']
 const groups:Record<string,string>={mine:'铁山',home:'城内与城外',building:'营造',hero:'家臣',ledger:'日常与背包',study:'学问所',shared:'道具',misc:'领地',quest:'任务',training:'训练',profile:'奉行所',world:'世界',field:'城外行动',ceremony:'结算'}
 const layers:Record<string,string[]>={hero_dialog:['hero_pub'],hero_tip:['hero_rank'],study_info:['study_tree'],ledger_queues:city,study_queue:city,building_upgrade:city,shared_prize:['ledger_bag']}
 const titles:Record<string,string>={}
 const names:Record<string,string>={
  mine:'board 章节任务 return 回城 skip 演出控制 field 矿区行动 desk 柜台登记 dialog 剧情对话 cut 场景过渡',
  home:'profile 领主与资源 common 常驻功能 city 主城 world 世界 field 城外行动 prison 牢屋 bag 背包入口 hall 分馆 return 回城 quest 当前任务',
  building:'wheel 建筑功能盘 upgrade 建筑升级 catalog 建造目录 service 建筑操作 roster 职人名册',
  ledger:'queues 队列抽屉 daily 日常任务 events 每日必做 box 活跃度宝箱 bag 背包 total 资源总览',
  study:'guide 解锁提示 list 研究分类 tree 科技树 info 研究详情 queue 科研队列',
  hero:'list 家臣名册 attr 属性 rank 星级 skill 技能 awake 觉醒 tip 技能说明 pub 赤松酒屋 dialog 招募详情',
  ceremony:'reward 恭喜获得 built 建造完成 hire 招工 win 战斗胜利 loss 战斗失败',
  misc:'afk 挂机收益 rating 奉行所星级 supply 补给 dose 使用药草 chat 领地聊天',
  profile:'avatar 个人档案 role 身份 power 战力 pact 同盟 tech 同盟科技 confirm 存档确认 exercises 亲手查验 mail 邮件',
  field:'trade 马车贸易 history 贸易记录 secret 秘密行动 treasure 秘藏 brief 行动详情 radar 烽火楼 locked 解锁提示',
  quest:'book 主线任务 order 奉行令 wanted 悬赏 post 当前任务 merit 嘉奖令',
  world:'search 搜索 teams 编队 dispatch 派遣 order 行军 campaign 攻城 duty 轮值 archive 押送档案',
  training:'gate 解锁提示 drills 士兵训练 clinic 伤兵救治',
  shared:'notice 提示 prize 道具说明'
 }
 for(const [area,pairs] of Object.entries(names)){
  const a=pairs.split(' ')
  for(let i=0;i<a.length;i+=2)titles[area+'_'+a[i]]=a[i+1]
 }
 for(const name of ui.screens()){
  ui.registerState(name,{label:titles[name]||name,group:groups[name.split('_')[0]]||'奉行所',setup(){
   review=name
   ui.only(...(layers[name]||[]),name)
  }})
 }
 ui.registerState('city',{label:'领地主城',group:'城内与城外',setup(){review='city';ui.only(...city)}})
 ui.registerState('play',{label:'返回游戏',group:'奉行所',setup(){review='';visible='';cached=[]}})
 const requested=platform.query('state')||(editor?'city':'')
 if(requested)void ui.setState(requested)
 if(platform.query('pxinspect')==='1'){
  Object.assign(window,{samuraiInspect:{get page(){return h.page()},get active(){return battle||chapter||active},get screens(){return ui.screens().filter((n:string)=>ui.isShown(n))}}})
 }
 return {open,select,dismiss,back,draw,next,notify,mineDisplay,get skipSupply(){return supply.muted},get reviewing(){return !!review},get closing(){return !!closingAt},get dose(){return misc.dose},get active(){return active}}
}