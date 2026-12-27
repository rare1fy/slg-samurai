import {free,names,price,type Stock,type State} from '../game'
import {stock,items} from '../../art/edo-ui/runtime/supplies'
import {lots,type Lot} from '../design'
import {stockItem,type Prize} from '../items'

export function bindSupply(ui:any,act:(id:string)=>void,preview:(p:Prize)=>void){
 const node=(id:string)=>ui.node('misc_supply_'+id)
 const text=(id:string,v:string)=>node(id).set({vars:{v}})
 let muted=false,back='',target='',second='',tips:Prize[]=[]
 const mark=()=>node('mark').visible=muted
 node('mute').on('tap',()=>{muted=!muted;mark()})
 node('go').on('tap',()=>act(target))
 node('secondary').on('tap',()=>act(second))
 for(const k of ['shade','back'])node(k).on('tap',()=>act(back))
 for(let i=0;i<stock.length;i++)node('line_'+i).on('tap',()=>{if(tips[i])preview(tips[i])})
 function panel(s:State,id:string,opening:boolean){
  const [type,param,focus,place]=id.split('-')
  if(!['折兑','短缺','资材'].includes(type))return
  const key=param as Stock,lot=param as Lot
  const unit=(k:Stock)=>Math.floor(s.stock[k])
  if(opening)muted=false
  tips=[]
  const row=(k:Stock,qty:string,amount=unit(k))=>{
   const i=tips.length
   tips.push(stockItem(k,amount))
   node('icon_'+i).set({src:'assets/'+(k==='jade'?'gem':k)+'.webp'})
   text('name_'+i,names[k]);text('qty_'+i,qty)
  }
  function source(k:Stock){
   const can=free(s)&&(k!=='iron'||s.scene==='city'&&s.campaign.cleared>=1)
   target=can?items[k][1]:'任务簿'
   text('go_label',can?'前往'+items[k][0]:'查看任务')
  }
  node('go').visible=true;node('go').disabled=false
  node('note').visible=node('route').visible=type==='资材'
  node('mute').visible=type==='折兑'
  mark()
  if(type==='资材'&&items[key]){
   back='关';text('title',names[key])
   row(key,unit(key).toLocaleString('zh-CN'))
   text('note',tips[0].description||'');text('route','获取途径 · '+items[key][0])
   source(key);second='囊-全部-'+key;text('secondary_label','背包查看')
  }else if(type==='短缺'&&lots[lot]){
   const cost=price(s,lot)
   const missing=stock.filter(k=>(cost[k]||0)>unit(k))
   const need=Math.max(1,...missing.map(k=>Math.ceil((cost[k]!-unit(k))/60)))
   back=second='l-'+lot
   text('title',lots[lot].name+' · 所需材料')
   for(const k of missing)row(k,unit(k)+' / '+cost[k]+'　缺 '+(cost[k]!-unit(k)))
   if(!missing.length){node('go').visible=false;node('note').visible=true;text('note','材料已齐备')}
   else if(missing.every(k=>k==='food'||k==='wood')&&unit('jade')>=3*need){
    target='折兑-'+need+'-l-'+lot
    node('route').visible=true
    text('route','消耗 '+3*need+' 勾玉')
    text('go_label','补足材料')
   }else source(missing[0])
   text('secondary_label','返回建筑')
  }else if(type==='折兑'){
   const n=Number(param)
   if(!Number.isSafeInteger(n)||n<1)return
   text('title','确认补给')
   back=second=focus==='l'?'短缺-'+place:'背包'
   row('jade','−'+n*3,3*n);row('food','+'+n*60,n*60);row('wood','+'+n*60,n*60)
   target='兑付-'+n+(focus==='l'?'-l-'+place:'')
   text('go_label','确认兑换')
   text('secondary_label','取消')
   node('go').disabled=unit('jade')<n*3
  }else return
  // Keep the controls directly under the visible bill, including six-resource shortages.
  const end=61+43*tips.length
  const footer=type==='资材'?275:type==='折兑'?268:Math.max(190,end+(node('route').visible?82:35))
  ui.node('misc_supply').set({h:footer+70})
  node('panel').set({h:footer+70})
  node('go').set({y:footer});node('secondary').set({y:footer})
  node('route').set({y:type==='资材'?194:end+7})
  for(let i=0;i<stock.length;i++)node('line_'+i).visible=i<tips.length
  node('go').set({act:target});node('secondary').set({act:second})
  return ['misc_supply']
 }
 return {panel,get back(){return back},get muted(){return muted}}
}