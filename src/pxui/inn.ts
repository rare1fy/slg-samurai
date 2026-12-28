import type {LandState} from '../land'
import {gradeTag} from './grade'
type Page='reward'|'staff'|'draw'|'hunter'|'warrant'|NonNullable<LandState['firstTavern']>
export type InnModel={page:Page,level?:number,coins?:number,tickets?:number,rank?:string,power?:number,delta?:number,
 notice?:string,clock?:string,turn?:number,closing?:number}
export type InnDisplay=(m:InnModel|null,send?:(id:string)=>void)=>void
export function bindInn(ui:any,send:(id:string)=>void){
 const node=(id:string)=>ui.node('inn_'+id)
 const detail=(id:string)=>ui.node('b_detail_cast_'+id)
 const hasBack=(id:string)=>node('reverse').data.children.some((d:{id:string})=>d.id===id)
 const hasBackTitle=hasBack('b_cast_card_title'),hasFlipCaption=hasBack('b_cast_flip_caption')
 const show=(id:string,visible:boolean)=>node(id).visible=visible
 const val=(id:string,v:string|number)=>node(id).set({vars:{v}})
 const tap=(id:string,action:string,active=true,dim=true)=>{
  const h=node(id)
  h.set({act:'inn-'+action}).off('tap').on('tap',()=>{if(active)send(action)})
  h.disabled=dim&&!active
 }
 tap('reward_mask','next')
 tap('confirm','confirm')
 tap('staff_close','close')
 tap('recruit','recruit')
 tap('guest_accept','recruit')
 tap('warrant_mask','warrant')
 tap('exit','close')
 let model:InnModel|undefined,started=0
 function open(m:InnModel){
  const page=m.page
  if(model?.page!==page)started=performance.now()
  model=m
  if(page==='reward')return 'inn_reward'
  if(page==='host')return 'inn_owner'
  if(page==='ready'||page==='staff'){
   const ready=page==='ready'
   val('level',m.level+' 级')
   val('ready',ready?'可招募':'—')
   val('dispatch',ready?'已派遣':'派遣')
   node('dispatch').set({frame:ready?'b_dark':'b_pine'})
   tap('dispatch','dispatch',!ready)
   show('assigned',ready);show('seat0',!ready)
   show('go_hint',!ready);show('close_hint',ready)
   return 'inn_staff'
  }
  if(page==='hunter'||page==='warrant')return 'inn_'+page
  const grade=m.rank||'SR'
  const tag=gradeTag(grade)
  if(tag.visible){
   detail('medal').set({src:'assets/b-medal-'+grade.toLowerCase()+'.webp'})
   detail('card').set({src:'assets/b-card-'+grade.toLowerCase()+'.webp'})
   detail('card_quality').set(tag)
  }
  if(page==='face'){
   val('full_name','坂井玄次')
   val('type','前卫 · 太刀')
   val('rarity',m.rank||'SR')
   val('pledge','“前几仗算我帮忙。往后，我跟您守赤松！”')
   return 'inn_join'
  }
  const first=page==='draw',sealed=page==='back',signed=page==='signed',tickets=m.tickets||0
  show('hosts',first||page==='return')
  show('wallet',first||page==='return')
  val('tavern',first?'“奉行大人，门外有位旧相识求见。”':'“下回再来，我替您留着靠窗的座。”')
  val('tickets','招募券　'+tickets)
  val('currency',m.coins||0)
  show('shade',sealed||signed)
  val('timer',first?'免费寻访　1 次':'下次免费　'+m.clock)
  show('timer',first||page==='return')
  show('draw_buttons',!sealed)
  node('draw_buttons').set({y:signed?426:398})
  node('one').set({x:signed?198:20,vars:{label:first?'免费寻访':'寻访一次',sub:first?'':'招募券 × 1'}})
  node('two').set({x:signed?20:198,frame:first?'b_dark':'b_red'})
  tap('two','two',!first&&tickets>=2,!first)
  tap('one',first?'free':'one',first||tickets>=1)
  show('draw_hint',first)
  show('exit_hint',signed||page==='return')
  show('turn',sealed||signed)
  show('turn_hint',sealed&&!m.turn)
  if(hasBackTitle)ui.node('b_cast_card_title').visible=sealed
  if(hasFlipCaption)ui.node('b_cast_flip_caption').visible=sealed&&!m.turn
  tap('turn','flip',sealed&&!m.turn,false)
  show('rise_banner',signed)
  val('rise','战力　'+m.power+(m.delta?'　[i=assets/mono-upgrade.webp] '+m.delta:''))
  show('notice',!!m.notice)
  val('notice',m.notice||'')
  return 'inn_table'
 }
 function animate(){
  if(!model)return
  const {page,closing,turn}=model,now=performance.now()
  const fade=closing?Math.max(0,1-(now-closing)/180):1
  if(page==='staff'||page==='ready'){
   const panel=node('dispatch_sheet')
   panel.set({opacity:fade,y:panel.data.y+54*(1-fade)**2})
  }
  if(page==='warrant'){
   const sheet=node('sheet'),t=Math.min(1,(now-started)/340)
   sheet.set({opacity:fade*Math.min(1,t*2),y:sheet.data.y-18*(1-t)**3-9*(1-fade)})
  }
  if(page==='reward'||page==='face'||page==='hunter'){
   const t=Math.min(1,(now-started)/300)
   const card=node(page==='reward'?'medal':page==='hunter'?'guest':'character')
   card.set({y:card.data.y+18*(1-t)**3,opacity:Math.min(1,t*2)})
  }
  if(page==='back'||page==='signed'){
   const t=turn?Math.min(1,Math.max(0,(now-turn)/460)):page==='signed'?1:0
   const k=Math.max(.015,Math.abs(Math.cos(t*Math.PI)))
   const card=node('turn')
   card.set({w:card.data.w*k,opacity:1})
   show('reverse',t<.5);show('front',t>=.5)
   show('card_name',k>.75)
   detail('card_quality').visible=k>.75
   if(hasBackTitle)ui.node('b_cast_card_title').visible=t<.5&&k>.75
   if(hasFlipCaption)ui.node('b_cast_flip_caption').visible=page==='back'&&!turn
   if(page==='signed'){
    const t=Math.min(1,(now-started)/490)
    const rise=node('rise_banner')
    rise.set({y:rise.data.y+39*(1-t)**2,opacity:Math.min(1,t*3)})
   }
  }
 }
 return {open,animate}
}
