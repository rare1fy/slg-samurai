import {firstChapterPay,defensePay} from '../quest-payout'
import {busts} from '../cast-art'
import {trialLines,type TrialLine} from '../trial-lines'
import {dialogue} from '../lines'

export type MineHud={
 page:string,line?:TrialLine,next?:boolean,indoor?:boolean,skip?:boolean,
 anchor?:{nx:number,ny:number},progress?:number,
 title?:string
}
export type MineDisplay=(model:MineHud|null,send?:(action:string)=>void)=>void

// The chapter owns the camera, while the same pxui surface owns all hit tests.
export function bindMine(ui:any,act:(id:string)=>void){
 const node=(key:string)=>ui.node('mine_'+key)
 const show=(key:string,visible:boolean)=>node(key).set({visible})
 const value=(key:string,v:string|number)=>node(key).set({vars:{v}})
 const picture=(key:string,src:string)=>node(key).set({src})
 for(const [id,key] of Object.entries({badge:'tasks',accept:'accept',marker:'marker',tap:'next',home:'city',skip:'skip'}))node(id).on('tap',()=>act(key))
 let frame:MineHud|undefined
 for(const id of ['marker','desk_tag'])ui.world('mine_'+id).follow(()=>frame?.anchor??null)
 const field:Record<string,[string,string]>={
  return:['',''],battle:['sword','保卫铁山'],wreck:['build','修复铁山'],
  build:['','修复铁山'],farm:['mono-ronin','派遣矿师'],produce:['','收取铁砂'],loot:['iron','收取铁砂']
 }
 function open(m:MineHud){
  const id=m.page
  if(id==='town')return ['mine_return']
  if(id==='cart')return []
  if(id==='tasks'||id==='chapter'){
   const won=id==='tasks'
   value('title',won?'得力干将':'围剿赤鬼众')
   picture('cast_0',busts[won?170:155]);picture('cast_1',busts[won?138:162]);picture('cast_2',busts[won?141:173])
   Object.entries(won?firstChapterPay:defensePay).forEach(([k,amount],i)=>{
    picture('item_'+i,'assets/'+(k==='jade'?'gem':k)+'.webp')
    value('amount_'+i,amount.toLocaleString('zh-CN'))
   })
   const rows=won?['重信入队','守住稻田','审问刀疤','招募关口绫']:['升级天守阁','扩建奉行所','听取急报','保卫奉行所']
   rows.forEach((r,i)=>{
    value('goal_'+i,r);value('mark_'+i,won?'✓':'！')
    node('mark_'+i).set({color:won?'#aaff82':'#ff7655'})
   })
   value('accept',won?'领取奖励':'知道了')
   return ['mine_board']
  }
  if(id==='cut'){value('caption',m.title||'');return ['mine_cut']}
  if(m.line){
   const l=trialLines[m.line],left=l.actor===141
   show('left',left);show('right',!left)
   picture(left?'left':'right',busts[l.actor])
   value('by',l.who)
   node('by').set({align:left?'left':'right'})
   value('quote',dialogue(m.line,l.zh))
   return ['mine_dialog']
  }
  if(id==='desk')return ['mine_desk']
  if(field[id]){
   const [image,objective]=field[id]
   show('badge',id==='return');show('objective',!!objective)
   show('timer',id==='build');show('marker',!!image)
   if(objective)value('objective_text',objective)
   if(image){
    picture('symbol','assets/'+image+'.webp')
    show('number',id==='loot');show('finger',id!=='wreck')
    node('symbol').set({tint:image.startsWith('mono-')?'#933520':'#ffffff'})
   }
   return ['mine_field']
  }
 }
 function update(m:MineHud){
  frame=m
  if(m.line)show('arrow',!!m.next)
  if(m.page==='build'){
   const v=m.progress??0
   value('seconds','00:00:0'+Math.ceil(5*(1-v)))
   node('fill').set({value:Math.round(100*v)})
  }else if(m.page==='desk'){
   const progress=m.progress??0
   show('desk_hint',progress===0)
   node('desk_progress').set({value:Math.round(100*progress)})
   node('desk_symbol').set({tint:progress>0?'#96ff55':'#ffffff'})
  }
 }
 return {open,update}
}
