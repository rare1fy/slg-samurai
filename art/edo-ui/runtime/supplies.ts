// X21 资源、道具与奖励 4.1, 4.3, 9.0, 11.0, 12.0, 15.0.
// Render from the live wallet. Only the host's action dispatcher mutates it.
import {firstGift,supplyPack} from '../../../src/quest-payout.ts'
import {heroes} from '../../../src/battle/combat.ts'
import {battlePortrait} from '../../../src/engine/portraits.ts'
import {readRetainers} from '../../../src/retainers.ts'
import {growthItem,itemFrame,itemNumber,itemName,stockItem,relief,type Prize} from '../../../src/items.ts'
import {rarity} from './progression.mjs'
import {receipt} from '../../../src/ceremony.ts'
import {names,free,price,forces,task,capacity} from '../../../src/game.ts'
import {lots,sites} from '../../../src/design.ts'
import {pict} from '../../../src/hud.js'
import type {State} from '../../../src/game.ts'
import type {Lot} from '../../../src/design.ts'

type Item=keyof typeof names
export const stock:Item[]=['food','wood','iron','coin','herb','jade']
export const items:Record<Item,[string,string]>={
 food:['稻田','l-farm'],wood:['制材所','l-mill'],iron:['铁山','b-0'],coin:['奉行所','轮值'],
 herb:['丰收祭','祭典'],jade:['周边据点','搜索']
}
const glyph=(k:Item)=>relief(k).replace('prize-art','supply-art')
const cmd=(a:string,t:string,cls='',disabled=false,extra='')=>'<button class="'+cls+'" data-act="'+a+'" '+extra+(disabled?' disabled':'')+'>'+t+'</button>'
const head=(title:string,back='关')=>'<h1 id="heading">'+pict('bag')+title+cmd(back,'×','close',false,'aria-label="关闭"')+'</h1>'
const row=(k:Item,n:number|string)=>'<div class="row"><span>'+glyph(k)+names[k]+'</span><b>'+n+'</b></div>'
const qty=(k:Item,n:number)=>'<span>'+glyph(k)+itemNumber(n)+'</span>'
const desc=(k:Item)=>'<p>'+stockItem(k,0).description+'</p>'
function drawer(s:State){
 const title=(label:string)=>'<h2>'+label+'</h2>'
 const line=(a:string,icon:string,label:string,status:string,claim=false,ratio=0)=>
  cmd(a,pict(icon)+'<span>'+label+'<em>'+status+'</em>'+
   (ratio>0?'<i style="--done:'+Math.round(Math.min(1,ratio)*100)+'%"></i>':'')+
   '</span><strong>'+(claim?'收取':'›')+'</strong>','camp-line'+(claim?' camp-paid':''))
 const harvest=(k:'farm'|'mill')=>{
   const amount=Math.floor(s.stockpile[k]),max=capacity(s,k)
   const ready=amount>0&&s.order?.lot!==k
   return line(ready?'collect-'+k:'l-'+k,k==='farm'?'food':'wood',lots[k].name,
    max?amount+' / '+max:'待建造',ready,amount/Math.max(1,max))
 }
 return '<h1 id="heading">日常待办'+cmd('关','‹','close',false,'aria-label="收起待办"')+'</h1>'+
  '<div class="camp-scroll">'+title('奉行所')+
  line('任务簿','quest','主线任务',task(s).title)+
  line('轮值','clinic','牢房值班','在岗 '+s.guards+' 人　·　牢房 '+s.cells+' 间')+
  title('主城营造')+
  (s.order?line('l-'+s.order.lot,'build',lots[s.order.lot].name,s.order.left?'还需 '+Math.ceil(s.order.left)+' 秒':'待确认',false,1-s.order.left/s.order.time):
   line('建造','build','建造队列','空闲'))+
  line('职人名册','ronin','职人名册','空闲工匠 '+s.artisans+' 人')+
  title('领地产出')+harvest('farm')+harvest('mill')+
  title('军务')+line('编队','horse','部队',s.march?'行军中 · '+Math.ceil(s.march.left)+' 秒':'待命')+
  line('英雄','hero','家臣修行','全军战力 '+forces(s))+'</div>'
}

function search(s:State,selected:string){
 const keys=Object.keys(sites) as Array<keyof typeof sites>
 const target=keys.find(k=>k===selected)||keys.find(k=>!s.owned.includes(k))||keys[0]
 const index=keys.indexOf(target)
 const choices=keys.map(k=>cmd('找寻-'+k,pict(({rice:'food',bamboo:'wood',port:'herb',fort:'city'})[k])+'<span>'+sites[k].name+'</span>',
   'scout-point',false,'aria-pressed="'+(k===target)+'"')).join('')
 return '<h1 id="heading">'+pict('search')+'世界搜索'+cmd('关','×','close',false,'aria-label="关闭"')+'</h1>'+
  '<div class="scout-choices">'+choices+'</div><label class="scout-level">等级'+
   '<input aria-label="据点等级" type="range" min="0" max="3" step="1" value="'+index+'" data-targets="'+keys.join(' ')+'">'+
   '<output>Lv.'+sites[target].level+'</output></label>'+
  '<small>我军战力 '+forces(s)+'　·　'+(s.owned.includes(target)?'已占领':'守军战力 '+sites[target].guard)+'</small>'+
  cmd('s-'+target,'搜索','scout-go')
}

type Entry={key:string,item:Prize,op:string}
function tokens(demo:boolean,all:boolean):Entry[]{
 const r=readRetainers(demo)
 if(!r)return []
 const list:Entry[]=[]
 const add=(key:string,item:Prize,hero:number,tab:number)=>{
  if(all||item.amount)list.push({key,item,op:cmd('培养-'+hero+'-'+tab,'使用')})
 }
 const fragment=(id:number,awake=false)=>{
  const face={name:heroes[id].name,art:'<img src="'+battlePortrait(heroes[id].role)+'" alt="" draggable="false">'}
  const item=growthItem({kind:awake?'awake':'piece',amount:awake?r.awakePieces[id]:r.pieces[id],quality:rarity[id]},face)
  add((awake?'a':'h')+id,item,id,awake?3:1)
 }
 heroes.forEach((_,id)=>fragment(id))
 for(const q of ['UR','SSR','SR'])add(q,growthItem({kind:'wild',amount:r.wild[q],quality:q}),rarity.indexOf(q),1)
 add('book',growthItem({kind:'books',amount:r.books}),0,2)
 heroes.forEach((_,id)=>{if(rarity[id]==='UR')fragment(id,true)})
 return list
}

export function contents(s:State,id:string,demo:boolean){
 if(id==='待办')return drawer(s)
 if(id==='搜索'||id==='攻城'||id.startsWith('找寻-'))return search(s,id.split('-')[1])
 const [type,param,focus,place]=id.split('-'),can=free(s)
 const key=param as Item,stocked=s.stock
 const pane=(v:string)=>'囊-'+v
 const tab=type==='囊'?param:'全部',selection=focus
 const visibleStock=stock.filter(k=>tab==='全部'||(tab==='资源'?stock.indexOf(k)<4:tab==='特殊'&&stock.indexOf(k)>=4))
 const unit=(k:Item)=>Math.floor(stocked[k])
 const source=(k:Item)=>can&&(k!=='iron'||s.scene==='city'&&s.campaign.cleared>=1)
    ?cmd(items[k][1],'前往'+items[k][0],'sub') :cmd('任务簿','查看任务','sub')
 const replenish=()=>cmd('兑换','以勾玉换取补给','',unit('jade')<3)
 if(type==='资材'&&items[key])return head(names[key])+'<div class="pack-summary">'+glyph(key)+'<strong>'+unit(key)+'</strong></div>'+desc(key)+
   '<small>获取途径　·　'+items[key][0]+'</small><div class="actions">'+source(key)+cmd('囊-全部-'+key,'在背包中查看')+'</div>'
 if(type==='短缺'&&lots[param as Lot]){
   const cost=price(s,param as Lot),back='l-'+param
   const missing=stock.filter(k=>Number(cost[k]||0)>unit(k))
   const need=Math.max(1,...missing.map(k=>Math.ceil((Number(cost[k])-unit(k))/60)))
   const available=missing.length>0&&missing.every(k=>['wood','food'].includes(k))&&unit('jade')>=3*need
   return head(lots[param as Lot].name+' · 所需材料',back)+
    (missing.length?'<article>'+missing.map(k=>row(k,unit(k)+' / '+cost[k]+'　缺 '+(cost[k]!-unit(k)))).join('')+'</article>'+
      (available?cmd('折兑-'+need+'-l-'+param,'补足材料 · '+need*3+' 勾玉'):source(missing[0])): '<p>材料已齐备</p>')+
    cmd(back,'返回建筑','alt')
 }
 if(type==='折兑'){
   const n=Number(param)
   return head('确认补给',focus==='l'?'短缺-'+place:'背包')+
    '<article>'+row('jade','−'+n*3)+row('food','+'+n*60)+row('wood','+'+n*60)+'</article>'+
    '<label class="pack-mute"><input type="checkbox" id="pack-mute"> 本次游戏不再提示</label>'+
    '<div class="actions">'+cmd(focus==='l'?'短缺-'+place:'背包','取消','alt')+cmd('兑付-'+n+(focus==='l'?'-l-'+place:''),'确认 · '+n*3+' 勾玉','',unit('jade')<n*3)+'</div>'
 }
 if(type==='入库单'){
   const n=Number(param),go=focus==='l'?'l-'+place:'背包'
   return param==='gift'?receipt(firstGift):receipt(supplyPack(n),go)
 }
 if(type==='总览')return head('资源总览',pane(param))+'<article>'+stock.map(k=>row(k,unit(k))).join('')+'</article><small>体力　'+Math.floor(s.energy)+' / 120　　每三秒恢复一点</small>'+cmd(pane(param),'返回背包','alt')
 if(type!=='背包'&&type!=='囊')return ''
 const list:Entry[]=visibleStock.map(k=>{
   let op=source(k)
   if(can&&k==='herb')op=cmd('用药',s.energy>=120?'体力已满':unit(k)<5?'药草不足':'使用 · 5 份药草','',s.energy>=120||unit(k)<5)
   else if(can&&k==='jade')op=unit(k)>=3?replenish():source(k)
   return {key:k,item:stockItem(k,unit(k)),op}
 })
 if(tab==='全部'||tab==='英雄')list.push(...tokens(demo,tab==='英雄'))
 const grid=[]
 for(let i=0;i<list.length;i+=4){
  const group=list.slice(i,i+4)
  for(const {key:k,item} of group){
   const active=k===selection
   grid.push(cmd(pane(tab)+(active?'':'-'+k),itemFrame(item),'pack-cell '+k+(s.civic?.unseen?.includes(k)?' pack-fresh':''),false,
    'aria-label="'+itemName(item)+'" aria-expanded="'+active+'" data-count="'+item.amount+'"'))
  }
  const column=group.findIndex(t=>t.key===selection)
  if(column<0)continue
  const {item,op}=group[column]
  grid.push(`<div class="pack-info" style="--column:${column}"><strong>${itemName(item)}　× ${item.amount!.toLocaleString('zh-CN')}</strong><p>${item.description}</p>${op}</div>`)
 }
 return '<h1 id="heading">'+cmd('关','‹','pack-back',false,'aria-label="返回"')+'背包<div class="pack-wallet">'+stock.slice(0,3).map(k=>qty(k,unit(k))).join('')+'</div>'+cmd('总览-'+tab,'统计','pack-stat',false,'aria-label="资源总览"')+'</h1>'+
  '<div class="pack-tabs">'+['全部','资源','英雄','特殊'].map(x=>cmd(pane(x),x,'pack-tab'+(x==='特殊'&&s.civic?.unseen?.length?' pack-fresh':''),false,'aria-pressed="'+(x===tab)+'"')).join('')+'</div>'+
  '<div class="pack-grid">'+grid.join('')+'</div>'+
  '<div class="pack-foot">'+pict('potion')+'体力　'+Math.floor(s.energy)+' / 120'+(can&&selection!=='jade'?replenish():'')+'</div>'
}
