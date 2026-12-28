import {createSceneTransition} from '../scene-transition'
import {gradeTag} from './grade'
import {createUI} from '../vendor/pxui/pxui.js'
import font from '../../ui/font.js'
import layout from '../../ui/layout.json'
import {surface} from './browser'
import {prizeAsset} from '../battle/road-pay'
import {timedNotice} from '../field-status'
import {bindEncounter} from '../encounter'
import {bindWarrant,type WarrantDisplay} from './warrant'
import {bindInn,type InnDisplay} from './inn'
import {bindFair,type FairDisplay} from './fair'
import {bindChase,type ChaseDisplay} from './chase'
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
import {harvestLayer} from './harvest'
import {bindStudy} from './study'
import {itemName,type Prize} from '../items'
import type {State} from '../game'
import type {View} from '../view'
import type {BuildingMenu} from '../building-menu'

type Act=(id:string)=>void
const images=import.meta.glob<string>('../../ui/assets/*',{eager:true,query:'?inline',import:'default'})
const assets=Object.fromEntries(Object.entries(images).map(([p,url])=>[p.slice('../../ui/'.length),url]))
import {connectBattle} from './battle'
import {bindRoad} from './road'
import {bindDeploy} from './deploy'

type Hooks={state:()=>State,demo:()=>boolean,page:()=>string,act:Act,ready:()=>boolean,send:(text:string)=>void}
export function createSamuraiUI(host:HTMLElement,canvas:HTMLCanvasElement,h:Hooks){
 const {platform,gl,resize,hook,raise,input}=surface(host,canvas)
 const editor=!!(window as any).__PXUI_IN_EDITOR
 const dev=!!(window as any).__PXUI_DEV
 const ui:any=createUI({platform,gl,font,assets:dev?undefined:assets})
 const web=import.meta.env?.MODE==='mobile'&&!dev&&!editor
 const harvest=harvestLayer(canvas,ui,assets)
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
 let visible:string|null=null,review='',battle='',battleAct:Act|undefined
 let chapter='',chapterKey='',chapterAct:Act|undefined
 const fire:Act=id=>{if(battle)battleAct?.(id);else if(chapter)chapterAct?.(id);else if(active==='围剿进度'&&id==='accept')h.act('关');else h.act(id)}
 const mine=bindMine(ui,fire,h.state),road=bindRoad(ui,fire),deploy=bindDeploy(ui,fire)
 // Issue the first HUD requests while the stage is being prepared.
 // Avoid preloading the entire inventory, cast and late-game screens.
 if(web)ui.prepareImages(['hand','b-portrait','b-lord','b-energy','b-bolt','b-stock',
  'b-icon-food','b-icon-wood','b-icon-iron','b-power','b-icon-sword','b-jade','b-icon-gem',
  'b-ivory','seal-ivory','b-dot','b-icon-quest','agent-139'].map(name=>'assets/'+name+'.webp'))
 let prize=false,notice='',noticeUntil=0
 function notify(message:string){
  const now=performance.now()
  // Repeated taps on a blocked action must not keep its warning pinned.
  if(message===notice&&now<noticeUntil)return
  notice=message
  noticeUntil=message?now+1600:0
  if(message){
   // Notices in pre-migration saves may carry an old completion marker.
   const label=message.replace(/\s*\u2713\s*$/u,' 已完成').replace(/\[/g,'［')
   ui.node('notice_content').set({vars:{message:label.replace(/([^\n]{22})(?=[^\n])/gu,'$1\n')}})
  }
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
  ui.node('prize_art').set({src:prizeAsset(p)})
  ui.node('prize_grade').set(gradeTag(p.rank))
  set('title',itemName(p)+(p.amount?' × '+p.amount.toLocaleString('zh-CN'):''))
  set('content',p.description||'')
  set('count',own==null?'':'已拥有  '+Math.floor(own).toLocaleString('zh-CN'))
  prize=true
  ui.show('shared_prize')
 }
 function clear(){prize=false;prizeSlot='';ui.hide('shared_prize')}
 ui.node('prize_clear').on('tap',clear)
 const encounter=bindEncounter(ui,fire,preview)
 const home=bindHome(ui,fire),hero=bindHero(ui,fire),ledger=bindLedger(ui,fire,preview)
 const buildings=bindBuilding(ui,fire),study=bindStudy(ui,fire)
 const field=bindField(ui,fire,preview),ceremony=bindCeremony(ui,fire,preview,harvest.remember)
 const misc=bindMisc(ui,fire,preview,input,h.send),quest=bindQuest(ui,fire,preview)
 const world=bindWorld(ui,fire,preview),supply=bindSupply(ui,fire,preview)
 const training=bindTraining(ui,fire,preview),profile=bindProfile(ui,fire,preview)
 function route(id:string,html='',opening=false){
  const s=h.state(),demo=h.demo()
  if(id==='得力干将'||id==='任务簿'&&s.bridgeEntry==='progress')return mine.open({page:'first'})
  if(id==='围剿进度')return mine.open({page:'chapter'})
  return buildings.panel(s,id,demo,opening)??study(s,id,demo)??hero(s,id,demo)??ledger(s,id,demo)
   ??field(s,id,demo)??ceremony(s,id,demo,html)??misc.panel(s,id,html,opening)
   ??quest(s,id,demo)??training(s,id,demo)??profile(s,id,demo)??world(s,id,demo)??supply.panel(s,id,opening)
 }
 let openedAt=0,closingAt=0
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 function dismiss(animate=false){
  input.close()
  encounter.close()
  if(prize)clear()
  closingAt=animate&&selection&&!reduceMotion?performance.now():0
  if(!closingAt)selection=undefined
  active='';model='';modal=[];last=0;visible=null
 }
 function open(id:string,html=''){
  hero.dismissTip()
  const names=route(id,html,true)
  if(!names)return false
  dismiss()
  active=id;model=html;modal=names;last=performance.now()
  return true
 }
 function target(i:number,view:View){
  dismiss()
  if(!review)deploy.prime(render)
  encounter.open(h.state(),i,h.demo(),view)
  active='pt-'+i;modal=['road_target'];last=performance.now()
 }
 function select(menu:BuildingMenu){dismiss();selection=menu;openedAt=performance.now();active='clover'}
 function present(names:string[]){
  if(review)return
  if(prize)names.push('shared_prize')
  if(notice){
   const s=h.state()
   if(performance.now()>=noticeUntil||battle||chapter||s.dialogue||s.incident)notify('')
   else names.push('shared_notice')
  }
  const key=names.join('|')
  if(key!==visible){
   ui.only(...names);visible=key;waitingUntil=0;timedOut=false
   if(web&&names.includes('home_defense'))mine.prepareBoard(timedNotice(h.state())!=='defense')
  }
 }
 let softBackdrop=false,waitingUntil=0,timedOut=false
 function submit(missing:boolean){
  const chapterBackdrop=ui.isShown('mine_board')
  // Release the chapter overlay immediately, even while the next panel
  // is waiting for sprites. Only enable it once the board is drawable.
  if(softBackdrop&&!chapterBackdrop){
   softBackdrop=false
   canvas.style.backdropFilter=''
  }
  // Keep the previous composited frame until the new panel has its art.
  // A slow or broken URL must not block the controls indefinitely.
  if(!missing)timedOut=false
  if(web&&missing&&!timedOut){
   const now=performance.now()
   if(!waitingUntil)waitingUntil=now+900
   if(now<waitingUntil)return false
   timedOut=true
  }
  waitingUntil=0
  // The chapter card sits above a softened live scene. Do not filter the
  // character layers, counters, text, or the touch surface itself.
  if(!softBackdrop&&chapterBackdrop){
   softBackdrop=true
   canvas.style.backdropFilter='blur(4px) sepia(.26)'
  }
  gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  return true
 }
 function render(){
  resize()
  if(dev||editor||review||ui.needsRender||(waitingUntil&&performance.now()>=waitingUntil))ui.render(submit)
  harvest.render(!review&&!active&&!battle&&!chapter&&!selection&&ui.isShown('home_profile'))
 }
 let cached:string[]=[],homeAt=0,homeScene='',homeCoins=-1
 function draw(view:View,obscured:boolean){
  // An automatic reward can take over during the city frame. Its first
  // render must survive the remainder of that frame and subsequent taps.
  if(battle||chapter)return
  if(review){render();return}
  if(harvest.holding&&h.state().dialogue&&!active){
   present(home(h.state(),h.demo(),true,true))
   render()
   return
  }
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
   if(active&&!active.startsWith('pt-')&&now-last>500){
    modal=route(active,model)??modal
    last=now
   }
   const resources=page==='建造'||page==='营造-生产'
   const underlay=!active||page.startsWith('pt-')||resources||['队列抽屉','营造回执','回报'].includes(page)||modal.some(n=>n.startsWith('world_')||n.startsWith('training_')||n.startsWith('profile_')&&n!=='profile_mail'||['study_queue','study_guide','building_upgrade','building_service'].includes(n))
   if(!obscured&&underlay){
    if(!visible||now-homeAt>100||!cached.length||s.scene!==homeScene||s.stock.coin!==homeCoins){
     cached=home(s,h.demo(),resources);homeAt=now
     homeScene=s.scene;homeCoins=s.stock.coin
    }
   }else cached=[]
   const base=modal.includes('ledger_queues')?cached.filter(n=>n!=='home_city'&&n!=='home_field'):cached
   if(modal.includes('hero_rank'))hero.animate(now)
   present([...base,...modal])
  }
  render()
 }
 // The 3D chapter has its own clock. Render in its frame after projection,
 // never start a second loop or allow the hidden city to receive a tap.
 const mineCurtain=createSceneTransition(host,'mine-wipe')
 const mineDisplay:MineDisplay=(m,send)=>{
  if(!m||m.page!=='cut')mineCurtain.hide()
  if(!m){
   if(chapter){chapter=chapterKey='';chapterAct=undefined;dismiss();raise(false);ui.only();render()}
   return
  }
  const key=m.page+'|'+(m.line??'')+'|'+h.state().trial?.phase
  const now=performance.now()
  if(key!==chapterKey){
   dismiss();chapterKey=key;chapter=m.page;chapterAct=send
   if(m.page==='cut')mineCurtain.show()
   canvas.style.zIndex='130'
   const names=mine.open(m)??route(chapter,'',true)
   if(!names)throw Error('缺少铁山演出界面 '+chapter)
   modal=m.skip?[...names,'mine_skip']:names
   if(names.includes('mine_field')||names.includes('mine_desk')||m.page==='town'||m.page==='rebuildPlan'){
    const s=h.state()
    home(m.indoor||m.page==='town'?{...s,scene:'prison'}:s,h.demo(),true)
    modal=['home_profile',...modal]
   }
   last=now
  }else if(chapter==='铁山派驻'&&now-last>250){
   route(chapter);last=now
  }
  if(h.state().trial?.defenseUntil){
   if(m.page==='chapter')mine.clock()
   if(['rebuildPlan','town','wreck','build','desk','farm','loot','produce','miner','dispatch'].includes(m.page)&&timedNotice(h.state())==='defense'){
    mine.clock()
    if(!modal.includes('home_defense'))modal.push('home_defense')
   }else if(modal.includes('home_defense'))modal=modal.filter(n=>n!=='home_defense')
  }
  mine.update(m)
  present([...modal]);render()
 }
 // The host suspends the city clock for a festival, recruitment or card turn.
 // All of these share one modal input owner and one render loop.
 const fair=bindFair(ui,fire,reduceMotion),inn=bindInn(ui,fire),warrant=bindWarrant(ui,fire,reduceMotion)
 const musterWords=ui.node('muster_words'),musterIntro=ui.node('muster_intro')
 let head:{nx:number,ny:number}|null=null
 ui.world('muster_bubble').follow(()=>head)
 ui.node('muster_field').on('tap',()=>fire('advance'))
 function briefingDisplay(m:{nx:number,ny:number,words:string,intro:number}|null,next:Act){
  if(!m){
   head=null
   if(chapter==='training_briefing')displayPanel('','')
   return
  }
  if(chapter!=='training_briefing'){
   dismiss();canvas.style.zIndex='130';chapter='training_briefing'
  }
  chapterAct=next;head=m
  musterIntro.set({visible:m.intro>0,opacity:m.intro})
  ui.node('muster_bubble').visible=!!m.words
  if(musterWords.vars?.v!==m.words)musterWords.set({vars:{v:m.words}})
  present([chapter]);render()
 }
 const chase=bindChase(ui,fire,reduceMotion)
 // The chase stage already draws every frame. It owns both the clock and the modal
 // input surface until the last coasting frame, including any festival pauses.
 const chaseDisplay:ChaseDisplay=(m,send)=>{
  if(!m){
   if(chapter==='fair_chase')displayPanel('','')
   return
  }
  if(chapter!=='fair_chase'){
   dismiss();canvas.style.zIndex='130';chapter='fair_chase'
  }
  chapterAct=send
  chase(m)
  present([chapter]);render()
 }
 let panelFrame=0
 function displayPanel(id:string,screen:string,send?:Act){
  if(!id){
   cancelAnimationFrame(panelFrame);panelFrame=0
   chapter=chapterKey='';chapterAct=undefined;dismiss();raise(false);ui.only();render()
   return
  }
  if(!panelFrame){dismiss();canvas.style.zIndex='130'}
  chapter=id;chapterAct=send
  present([screen])
  if(!panelFrame){
   const paint=()=>{
    if(chapter.startsWith('inn_'))inn.animate()
    if(chapter.startsWith('warrant_'))warrant.animate()
    render();panelFrame=requestAnimationFrame(paint)
   }
   paint()
  }
 }
 const fairDisplay:FairDisplay=(m,send)=>{
  if(m){
   fair(m,!chapter.startsWith('fair_'))
   if(m.page!=='ride'||chapter!=='fair_ride')displayPanel('fair_'+m.page,'fair_'+m.page,send)
  }else if(chapter.startsWith('fair_'))displayPanel('','')
 }
 const warrantDisplay:WarrantDisplay=(m,send)=>{
  warrant.open(m)
  if(m){
   const screen=m.phase==='receipt'?route('讨捕领赏')![0]:m.phase==='explore'?'warrant_explore':'warrant_board'
   displayPanel('warrant_'+m.phase,screen,send)
  }else if(chapter.startsWith('warrant_'))displayPanel('','')
 }
 const innDisplay:InnDisplay=(m,send)=>{
  if(m)displayPanel('inn_'+m.page,inn.open(m),send)
  else if(chapter.startsWith('inn_'))displayPanel('','')
 }
 // Battles suspend the city tick. Reuse this surface and the same item/award controls.
 let frame=0,continueReady=true
 connectBattle((id,cb,ready)=>{
  continueReady=!ready
  cancelAnimationFrame(frame);dismiss()
  battle=id;battleAct=cb;raise(!!id)
  if(!id){ui.only();render();return}
  const names=id==='road_action'?[id]:id==='road_deploy'?deploy.open():id.startsWith('road_')?road.open():route(id)
  if(!names)throw Error('缺少战报界面 '+id)
  present(names)
  // Show the instruction on exactly the first frame on which the action is legal.
  // A finger held on the backdrop during the opening lock must lift and tap again.
  const next=ready?ui.node('ceremony_win_next'):undefined
  function paint(){
   if(!battle)return
   if(next&&ready){
    continueReady=!prize&&ready()
    next.visible=continueReady
   }
   if(id==='road_action')road.hud()
   if(id==='road_deploy')deploy.animate()
   if(id==='road_card'||id==='road_profile')road.animate()
   render();frame=requestAnimationFrame(paint)
  }
  paint()
 },()=>{if(!prize)return false;clear();return true})
 hook(()=>!review&&!closingAt&&!mineCurtain.active()&&(!!chapter||!!battle||h.ready()&&(!h.page()||active===h.page())),(x,y)=>{
   if(waitingUntil)return null
   const target=ui.hitTest(x,y)
   // A second finger tap can arrive before the new tooltip has rendered.
   // Do not send it through the previous frame's reward grid.
   if((battle||chapter||active.startsWith('pt-'))&&prize&&target!=='prize_clear')return null
   if(!continueReady&&(target==='ceremony_win_backdrop'||target==='ceremony_win_next'))return null
   if(active&&target?.startsWith('home_'))return null
   picked=target||''
   return target
  },
  // Unclaimed touches steer directly on the riding canvas. The pause shade consumes its own hits.
  ()=>!!waitingUntil||!!active||!!battle||!!chapter&&chapter!=='desk'&&chapter!=='fair_ride',()=>fire('队列抽屉'))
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
 const groups:Record<string,string>={warrant:'缉捕演出',mine:'铁山',home:'城内与城外',building:'营造',hero:'家臣',ledger:'日常与背包',study:'学问所',shared:'道具',misc:'领地',quest:'任务',training:'训练',profile:'奉行所',world:'世界',field:'城外行动',inn:'赤松酒屋',fair:'赤松骑马祭',ceremony:'结算',road:'出阵家臣'}
 const layers:Record<string,string[]>={road_tip:['road_profile'],hero_dialog:['hero_pub'],hero_tip:['hero_rank'],study_info:['study_tree'],ledger_queues:city,study_queue:city,building_upgrade:city,shared_prize:['ledger_bag']}
 const titles:Record<string,string>={}
 const names:Record<string,string>={
  warrant:'board 赤鬼众人相书 explore 城外探索',
  mine:'board 章节任务 return 回城 skip 演出控制 field 矿区行动 desk 柜台登记 dialog 剧情对话 cut 场景过渡',
  home:'defense 围剿进度 pursuit 城外缉捕 profile 领主与资源 common 常驻功能 city 主城 world 世界 field 城外行动 prison 牢屋 bag 背包入口 hall 分馆 return 回城 quest 当前任务',
  building:'wheel 建筑功能盘 upgrade 建筑升级 catalog 建造目录 service 建筑操作 roster 职人名册',
  ledger:'queues 队列抽屉 daily 日常任务 events 每日必做 box 活跃度宝箱 bag 背包 total 资源总览',
  study:'guide 解锁提示 list 研究分类 tree 科技树 info 研究详情 queue 科研队列',
  hero:'list 家臣名册 attr 属性 rank 星级 skill 技能 awake 觉醒 tip 技能说明 pub 赤松酒屋 dialog 招募详情',
  inn:'reward 掌柜归来 owner 新职人 staff 酒屋派遣 table 酒屋寻访 join 家臣入队 hunter 猎户入队 warrant 源十郎人相书',
  fair:'main 活动一览 preview 比试详情 info 赛规与记录 cash 积分换券 shop 祭典商店 gift 祭典赏品 result 比试结算 chase 撒网与流镝马 ride 御马术与回旗竞速',
  road:'target 战前情报 house 赤松酒屋 card 招募翻牌 team 出阵家臣 profile 家臣修行 tip 升星与招式 action 城外战斗 deploy 城外布阵',
  ceremony:'reward 恭喜获得 built 建造完成 hire 招工 win 战斗胜利 loss 战斗失败',
  misc:'afk 挂机收益 rating 奉行所星级 supply 补给 dose 使用药草 chat 领地聊天',
  profile:'avatar 个人档案 role 身份 power 战力 pact 同盟 tech 同盟科技 confirm 存档确认 exercises 亲手查验 mail 邮件',
  field:'trade 马车贸易 history 贸易记录 secret 秘密行动 treasure 秘藏 brief 行动详情 radar 烽火楼 locked 解锁提示',
  quest:'book 主线任务 order 奉行令 wanted 缉捕 post 当前任务 merit 老中奉书',
  world:'search 搜索 teams 编队 dispatch 派遣 order 行军 campaign 攻城 duty 轮值 archive 押送档案',
  training:'briefing 门前点卯 gate 解锁提示 drills 士兵训练 clinic 伤兵救治',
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
 ui.registerState('play',{label:'返回游戏',group:'奉行所',setup(){review='';visible=null;cached=[]}})
 const requested=platform.query('state')||(editor?'city':'')
 if(requested)void ui.setState(requested)
 if(platform.query('pxinspect')==='1'){
  Object.assign(window,{samuraiInspect:{get page(){return h.page()},get active(){return battle||chapter||active},get screens(){return ui.screens().filter((n:string)=>ui.isShown(n))}}})
 }
 return {harvest,collect:harvest.collect,open,target,select,dismiss,back,draw,next,notify,refreshGlyphs:ui.refreshGlyphs,mineDisplay,fairDisplay,chaseDisplay,briefingDisplay,innDisplay,warrantDisplay,get skipSupply(){return supply.muted},get reviewing(){return !!review},get closing(){return !!closingAt},get dose(){return misc.dose},get active(){return active}}
}
