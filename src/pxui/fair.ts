// The riding grounds own the round clock. Menus and riding controls share the city's pxui surface.
type FairPage=
 | {page:'main',points:number,tickets:number,left:number[]}
 | {page:'preview',title:string,index:number,goal:string,left:number}
 | {page:'info',title:string,lines:string[],back:string,action:string,label:string}
 | {page:'cash',back:string,points:number,paid:number,tickets:number}
 | {page:'shop',back:string,tickets:number,prices:number[],pick:number,name:string,description:string,amount:number,max:number,error:string}
 | {page:'gift',pick:number,name:string,effect:string,details:boolean}
 | {page:'result',score:number,text:string,again:boolean}
 | {page:'ride',race:boolean,seconds:number,count:string,prompt:string,balance:number,
    first:boolean,danger:boolean,paused:boolean,falling:boolean}
export type FairDisplay=(model:FairPage|null,send?:(id:string)=>void)=>void
type Point={x:number,y:number}

export function bindFair(ui:any,send:(id:string)=>void,reduced:boolean){
 const node=(id:string)=>ui.node('fair_'+id)
 const detail=(id:string)=>ui.node('b_detail_cast_'+id)
 const tones=['gold','purple','blue','purple','green','green','green']
 const value=(id:string,v:string|number)=>{
  const h=node(id)
  if(h.vars?.v!==v)h.set({vars:{v}})
 }
 const tap=(id:string,act:string,allowed=true)=>{
  const h=node(id)
  h.set({act:'fair-'+act}).off('tap').on('tap',()=>{if(allowed)send(act)})
  h.disabled=!allowed
 }
 let offset=0,held:{y:number,start:number}|undefined,scrolled=false
 const feed=node('feed')
 function scroll(n:number){
  const limit=feed.data.h-node('viewport').data.h
  offset=Math.max(0,Math.min(limit,Math.round(n)))
  feed.set({y:feed.data.y-offset})
 }
 const drag=(id:string,act?:string)=>{
  const h=node(id)
  h.on('down',(p:Point)=>{scrolled=false;held={y:p.y,start:offset}})
   .on('move',(p:Point)=>{
    if(!held)return
    if(Math.abs(p.y-held.y)>5)scrolled=true
    if(scrolled)scroll(held.start+held.y-p.y)
   }).on('up',()=>{held=undefined})
  if(act)h.set({act:'fair-'+act}).on('tap',()=>{if(!scrolled)send(act)})
 }
 drag('viewport')
 for(let i=0;i<3;i++){
  drag('row'+i,'pick'+i)
  drag('rule'+i,'rule'+i)
 }
 tap('main_back','quit')
 tap('exchange','exchange')
 tap('shop_link','shop')
 tap('preview_back','main')
 tap('cash_shop','shop')
 tap('balance','exchange')
 tap('ok','main')
 for(const id of ['pause','continue','retire','reins'])tap('ride_'+id,id)
 for(let i=0;i<7;i++)tap('item'+i,'item'+i)
 let max=1,contest=0
 const slide=(p:Point)=>{
  const r=ui.rect('fair_range')
  if(!r||max<=1)return
  const k=Math.min(1,Math.max(0,(p.x-r.x)/r.w))
  send('qty'+(1+Math.round((max-1)*k)))
 }
 node('range').on('down',slide).on('move',slide)
 return (m:FairPage,entering:boolean)=>{
  switch(m.page){
   case 'main':
    if(entering)scroll(0)
    value('total',m.points)
    value('shop_link_amount','持有祭券　'+m.tickets)
    m.left.forEach((n,i)=>{
     value('count'+i,'今日剩余　'+n+' / 3')
     node('art'+i).set({opacity:n?1:.55})
    })
    break
   case 'preview':
    contest=m.index
    value('preview_title',m.title)
    value('preview_name',m.title)
    value('preview_count','今日剩余　'+m.left+' / 3')
    node('preview_art').set({src:node('art'+m.index).data.src})
    value('goal',m.goal)
    tap('preview_rules','rule'+m.index)
    tap('record_link','log'+m.index)
    tap('play','play'+m.index,m.left>0)
    break
   case 'info':
    value('info_title',m.title)
    tap('info_back',m.back)
    m.lines.forEach((v,i)=>value('line'+i,v))
    value('info_action',m.label)
    tap('info_action',m.action)
    break
   case 'cash':{
    const n=Math.floor(m.points/10)
    tap('cash_back',m.back)
    const digits=String(m.points).padStart(5,'0')
    value('digits',digits)
    node('digits').visible=digits.length>5
    for(let i=0;i<5;i++){
     const digit=detail('digit'+i)
     digit.visible=digits.length===5
     digit.set({vars:{v:digits[i]}})
    }
    value('claim',n?'领 '+n+' 张':'领券')
    tap('claim','claim',n>0)
    value('received',m.paid?'已领取 '+m.paid+' 张祭券':'')
    value('cash_shop_amount','持有祭券　'+m.tickets)
    break
   }
   case 'shop':
    tap('shop_back',m.back)
    value('balance','祭券　'+m.tickets+'　＋')
    m.prices.forEach((price,i)=>{
     value('price'+i,price+' 祭券')
     node('item'+i).set({fill:m.pick===i?'#ae3821':'#d9bd91'})
    })
    node('detail').visible=m.pick>=0
    node('shop_panel').set({h:m.pick>=0?579:425})
    if(m.pick<0)break
    max=m.max
    detail('detail_frame').set({src:'assets/b-item-'+tones[m.pick]+'.webp'})
    detail('detail_icon').set({src:node('item_art'+m.pick).data.src})
    detail('detail_qty').set({vars:{v:m.amount}})
    detail('thumb').set({x:Math.round((m.amount-1)/Math.max(1,max-1)*node('range').data.w)-12})
    value('product',m.name)
    value('description',m.description)
    value('error',m.error||(!m.max?'祭券不足':''))
    value('quantity','× '+m.amount)
    node('slider').set({value:max?m.amount:0,max:Math.max(1,max)})
    tap('less','less',m.amount>1)
    tap('more','more',m.amount<max)
    value('buy',m.amount*m.prices[m.pick]+' 祭券　兑换')
    tap('buy','buy',max>0)
    break
   case 'gift':
    node('inspect').set({frame:'item_'+tones[m.pick]})
    detail('gift_qty').set({vars:{v:m.name.match(/×\s*(\d+)$/)?.[1]||''}})
    tap('gift_shade',m.details?'dismiss':'backShop')
    tap('gift_panel',m.details?'dismiss':'backShop')
    tap('inspect',m.details?'dismiss':'inspect')
    node('reward_icon').set({src:node('item_art'+m.pick).data.src})
    value('reward_name',m.name)
    value('reward_effect',m.effect)
    value('receipt',m.details?'已发放到账':'轻触空白处返回')
    break
   case 'result':
    ui.node('b_cast_result_land').set({src:node('art'+contest).data.src})
    value('score_total',m.score)
    value('result_message',m.text)
    tap('again','again',m.again)
    break
   case 'ride':{
    value('ride_timer',m.seconds===60?'01:00':'00:'+String(m.seconds).padStart(2,'0'))
    node('ride_timer').color=m.seconds<=5?'#ff795e':'#fff5db'
    value('ride_count',m.count)
    value('ride_pause_label','暂停')
    node('ride_pause').disabled=m.falling
    node('ride_prompt').visible=!!m.prompt
    if(m.prompt)value('ride_hint',m.prompt)
    node('ride_break').visible=m.paused
    node('ride_meter').visible=node('ride_controls').visible=!m.race
    if(m.race)break
    const needle=node('ride_needle'),hand=node('ride_hand'),reins=node('ride_reins')
    const t=performance.now()
    needle.set({x:Math.round(m.balance*node('ride_track').data.w-needle.data.w/2)})
    node('ride_warning').visible=m.danger
    if(m.danger)node('ride_warning').set({opacity:reduced||m.paused?1:.72+.28*Math.sin(t*.0196)})
    reins.disabled=m.falling
    reins.set({scale:reins._pressed&&!reduced?.94:1})
    hand.visible=m.first&&!m.paused
    if(hand.visible){
     const pulse=reduced?0:(1+Math.cos(t*.008))*.5
     hand.set({x:hand.data.x+Math.round(6*pulse),y:hand.data.y+Math.round(7*pulse)})
    }
    break
   }
  }
 }
}
