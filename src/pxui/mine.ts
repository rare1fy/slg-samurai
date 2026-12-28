import {firstChapterPay,defensePay} from '../quest-payout'
import {layoutText,parseRich} from '../vendor/pxui/text.js'
import {resources} from '../items'
import {acting,expression} from '../expressions'
import {busts,constableBust} from '../cast-art'
import {trialLines,type TrialLine} from '../trial-lines'
import {dialogue} from '../lines'
import {defenseClock} from '../field-status'
import {firstChapterClock,firstChapterGoals} from '../first-chapter'
import type {State} from '../game'

export type MineHud={
 page:string,line?:TrialLine,next?:boolean,letters?:number,indoor?:boolean,skip?:boolean,
 anchor?:{nx:number,ny:number},progress?:number,
}
export type MineDisplay=(model:MineHud|null,send?:(action:string)=>void)=>void

const defenseCast=[155,162,173]
const firstCast=[170,138,141]
const entranceCast=[133,176,156]

// Size the full spoken sentence against pxui's real wrapper before revealing
// its first character, preserving the fixed paper and arrow clearance.
export function fitPxuiQuote(ui:any,text:string,width=362,height=86,lineHeight=1.42){
 let fontSize=18.5
 const font=ui?.font,u=ui?.u||1
 if(font){
  while(fontSize>10&&layoutText(parseRich(text,fontSize,'#332011'),font,width*u,lineHeight).h>height*u+.5)fontSize=+(fontSize-.5).toFixed(1)
  return fontSize
 }
 const count=Math.max(1,...text.split('\n').map(v=>Array.from(v).length))
 while(fontSize>10&&Math.ceil(count/Math.floor(width/fontSize))*fontSize*lineHeight>height)fontSize=+(fontSize-.5).toFixed(1)
 return fontSize
}

// The chapter owns the camera, while the same pxui surface owns all hit tests.
export function bindMine(ui:any,act:(id:string)=>void,state:()=>State){
 const node=(key:string)=>ui.node('mine_'+key)
 // The three transparent portrait layers are cut to the slanted edge of the HUD tile.
 entranceCast.forEach((role,i)=>ui.node('home_defense_hero'+i).set({src:'assets/b-cast-'+role+'.webp'}))
 const show=(key:string,visible:boolean)=>node(key).set({visible})
 const value=(key:string,v:string|number)=>node(key).set({vars:{v}})
 const picture=(key:string,src:string)=>node(key).set({src})
 let accept='accept'
 node('accept').on('tap',()=>act(accept))
 for(const [id,key] of Object.entries({badge:'tasks',marker:'marker',tap:'next',home:'city',skip:'skip',enlist:'pledge'}))node(id).on('tap',()=>act(key))
 let frame:MineHud|undefined
 let quote='',visibleText=''
 for(const id of ['marker','desk_tag'])ui.world('mine_'+id).follow(()=>frame?.anchor??null)
 const field:Record<string,[string,string]>={
  return:['',''],battle:['sword','保卫铁山'],wreck:['build','修复铁山'],
  build:['','修复铁山'],farm:['ronin','派遣矿师'],produce:['','收取铁砂'],loot:['iron','收取铁砂']
 }
 function open(m:MineHud){
  const id=m.page
  if(id==='pledge')return ['mine_pledge']
  if(id==='town')return ['mine_return']
  if(id==='cart')return []
  if(id==='first'||id==='tasks'||id==='chapter'||id==='defended'){
   const s=state(),land=s.land,first=id==='first'||id==='tasks'
   const finished=first?firstChapterGoals(s):[57,44,60].map(q=>land?.done.includes(q)).concat([land?.defended])
   const intro=id==='first'&&s.bridgeEntry==='progress'
   const won=id==='defended'||id==='tasks'&&finished.every(Boolean)&&!s.trial?.chapterPaid
   const crest=first&&won
   // Reserve a line for the timer until the completed chapter takes over.
   picture('sky','assets/b-mine-'+(first?'grove':'sky')+'.webp')
   node('veil').set({src:'assets/b-mine-'+(crest?'title-shade':'shade')+'.webp',y:crest?23:0,h:crest?62:85})
   for(const part of ['crest_l','crest_r'])show(part,crest)
   for(const part of ['rule_0','rule_1'])show(part,first)
   show('clouds',!first);show('clock',!won)
   node('title').set({y:crest?35:18})
   node('expiry').set({visible:!crest,x:won?0:10,color:won?'#bcff92':'#fffdf4'})
   if(first&&!won)value('expiry',firstChapterClock(s.trial))
   else if(!won)clock()
   else value('expiry','已完成')
   value('title',first?'得力干将':'围剿赤鬼众')
   value('gifts_title',crest?'本章已完成':'奖励')
   const cast=first?firstCast:won?[155,133,176]:defenseCast
   cast.forEach((role,i)=>picture('cast_'+i,busts[role]))
   show('board_hand',intro||won)
   const rewards=resources(first?firstChapterPay:defensePay)
   for(let i=0;i<4;i++){
    const item=rewards[i]
    show('gift_'+i,!!item)
    if(!item)continue
    const {stock:k,amount,tone}=item
    node('gift_'+i).set({frame:first?'item_'+(k==='coin'?'gold':tone==='silver'?'green':tone):''})
    show('tile_'+i,!first)
    picture('item_'+i,'assets/'+(first?'':'b-icon-')+(k==='jade'?'gem':k)+'.webp')
    value('amount_'+i,amount!.toLocaleString('zh-CN'))
   }
   const rows=first?['重信入队','守住稻田','审问佐助','招募关口绫']:['升级天守阁','扩建奉行所','听取急报','保卫奉行所']
   rows.forEach((r,i)=>{
    const complete=id==='defended'||finished[i]
    value('goal_'+i,r)
    // Keep the inspector's status value. The seal covers the disc's outer rim.
    node('mark_'+i).set({
     type:complete?'image':'text',src:'assets/b-gear-check.webp',fit:'contain',
     pad:complete?-1:0,vars:{v:complete?'\u2713':'！'}
    })
    node('disc_'+i).set({tint:complete?'#327259':'#a4311e'})
   })
   accept=intro?'令':id==='first'?'关':'accept'
   value('accept',won?'领取奖励':intro?'前往':'知道了')
   node('accept_bg').set({src:'assets/b-mine-'+(crest?'gold':won||intro?'pine':'red')+'.webp',w:first?170:150,x:first?82:92})
   node('accept').set({act:accept,color:crest?'#673014':'#fff5da'})
   return ['mine_board']
  }
  if(id==='cut')return [] // The cloud overlay is rendered above the scene.
  if(m.line){
   const l=trialLines[m.line],left=l.actor===141
   show('left',left);show('right',!left)
   const mood=l.actor===170?expression('aya',m.line):undefined
   node(left?'left':'right').set({src:m.line==='trial_retry'?constableBust:mood&&acting[mood]||busts[l.actor],x:6,y:121,w:292,h:310,fit:'contain',valign:'bottom'})
   value('by',l.who)
   node('trim').set({x:left?13:247})
   quote=dialogue(m.line,l.zh)
   if(m.line==='trial_rebuild'){
    // The second sentence in the Japanese take ends at 「かかって来い！」.
    const split=quote.indexOf(quote===l.zh?'眼下先把铁山':'まずは鉄山')
    if(split>0)quote=id==='rebuildPlan'?quote.slice(split):quote.slice(0,split)
   }
   const fontSize=fitPxuiQuote(ui,quote,362,86,1.42)
   node('quote').set({fontSize,y:29,h:86,lineHeight:1.42,full:quote})
   visibleText=quote.slice(0,m.letters)
   value('quote',visibleText)
   return ['mine_dialog']
  }
  if(id==='desk')return ['mine_desk']
  if(field[id]){
   const [image,objective]=field[id]
   show('badge',id==='return');show('objective',!!objective)
   show('timer',id==='build');show('marker',!!image)
   if(objective){
    value('objective_text',objective)
    // Plates 073-076 use the same art on the objective and its marker.
    const icon=image||(id==='produce'?'iron':'build')
    picture('objective_person','assets/'+icon+'.webp')
   }
   if(image){
    picture('symbol','assets/'+image+'.webp')
    show('number',id==='loot');show('finger',id!=='wreck')
   }
   return ['mine_field']
  }
 }
 function update(m:MineHud){
  frame=m
  if(m.line){
   show('arrow',!!m.next)
   const text=quote.slice(0,m.letters)
   if(text!==visibleText){visibleText=text;value('quote',text)}
  }
  if(m.page==='build'){
   const v=m.progress??0
   value('seconds','00:00:0'+Math.ceil(5*(1-v)))
   node('fill').set({value:Math.round(100*v)})
  }else if(m.page==='desk'){
   const progress=m.progress??0
   show('desk_hint',progress===0)
   node('desk_progress').set({value:Math.round(100*progress)})
   node('desk_symbol').set({tint:progress>0?'#28694d':'#70331e'})
  }
 }
 function clock(){
  const time=defenseClock(state())
  if(node('expiry').vars?.v!==time)value('expiry',time)
  const marker=ui.node('home_defense_time')
  if(marker.vars?.v!==time)marker.set({vars:{v:time}})
 }
 function prepareBoard(first:boolean){
  const tiles=first?['grove']:['sky','clouds','tile-purple','tile-green']
  ui.prepareImages([
   ...(first?firstCast:defenseCast).map(id=>busts[id]),
   ...[...tiles,'shade','clock','red'].map(name=>'assets/b-mine-'+name+'.webp'),
   'assets/b-paper.webp'
  ])
 }
 return {open,update,clock,prepareBoard}
}
