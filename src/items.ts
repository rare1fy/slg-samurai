import {names,type Cost,type Stock} from './game.ts'

// Display metadata only. The transaction or roster supplies every quantity.
export type Prize={
 name:string,art:string,stock?:Stock,amount?:number,tone?:'green'|'silver'|'purple'|'gold'|'blue',
 rank?:string,mark?:string,description?:string,owned?:number
}
const descriptions:Record<Stock,string>={
 food:'练兵与扩建所需的军粮。',wood:'修建屋敷和修复街区所需的木料。',
 iron:'冶炼兵器的原料，可从收复的铁山取得。',coin:'城内营造、雇人和修习武艺都要用钱。',
 herb:'消耗 5 份药草，恢复最多 40 点体力。',jade:'每次用 3 枚勾玉，可换稻米、木材各 60。'
}

export function relief(key:string){
 if(['herb','star','book','wild'].includes(key))
  return `<i class="prize-art item-sprite item-${key}" aria-hidden="true"></i>`
 return `<svg class="prize-art" aria-hidden="true" viewBox="-50 -50 100 100"><use href="#shogun-${key==='jade'?'gem':key}" x="-49" y="-49" width="98" height="98"/></svg>`
}
export function stockItem(k:Stock,amount:number):Prize{
 return {name:names[k],stock:k,amount,art:relief(k),description:descriptions[k],
  tone:k==='jade'?'purple':k==='iron'?'green':'silver'}
}
export function resources(pay:Cost):Prize[]{
 return (Object.keys(pay) as Stock[]).filter(k=>Number(pay[k])>0).map(k=>stockItem(k,pay[k]!))
}

export type Drop={kind:'piece'|'wild'|'awake'|'books',amount:number,id?:number,quality?:string}
export function growthItem(drop:Drop,hero?:{name:string,art:string}):Prize{
 const {kind,amount,quality:rank}=drop
 if(kind==='books')return {name:'技能书',amount,art:relief('book'),tone:'green',description:'用于提升已解锁的武艺。'}
 const tone=rank==='UR'?'gold':rank==='SSR'?'purple':'blue'
 if(kind==='wild')return {name:'通用碎片',amount,art:relief('wild'),rank,tone,description:'升星时按 1 比 1 补足同品质英雄缺少的专属碎片。'}
 if(!hero)throw Error('Missing hero on fragment')
 const awake=kind==='awake'
 return {name:hero.name+(awake?'觉醒碎片':'专属碎片'),amount,art:hero.art,rank,tone,mark:awake?'觉醒':'专属',
  description:awake?'英雄达到十星后，集齐 50 枚可觉醒。':'凑齐 10 枚可招募未加入的英雄，加入后用于升星。'}
}

export const itemName=(v:Prize)=>v.rank&&v.name==='通用碎片'?v.rank+' '+v.name:v.name
export function previewAttrs(v:Prize){
 return `role="button" tabindex="0" data-item="${itemName(v)}" data-count="${v.amount}" data-info="${v.description||''}"${v.owned==null?'':' data-owned="'+v.owned+'"'}${v.stock?' data-stock="'+v.stock+'"':''}`
}
export function itemNumber(n:number){
 if(n<100_000)return n.toLocaleString('en-US')
 const tier=Math.min(3,Math.floor(Math.log10(n)/3))
 const v=n/1000**tier
 const decimals=v>=100?0:1
 return (Math.floor(v*10**decimals)/10**decimals).toFixed(decimals)+['','K','M','B'][tier]
}
export function itemFrame(v:Prize,attrs=''){
 const qty=v.amount?itemNumber(v.amount):''
 return `<span class="prize-frame ${v.tone||'blue'}" ${attrs}>${v.art}${v.rank?'<b>'+v.rank+'</b>':''}${v.mark?'<em>'+v.mark+'</em>':''}${qty?'<strong style="--len:'+qty.length+'">'+qty+'</strong>':''}</span>`
}

// Tooltips sit outside scrollable lists, where they cannot change row height.
export function clearPrize(root:HTMLElement){
 const old=root.querySelector('[aria-describedby="item-info"]')
 old?.removeAttribute('aria-describedby')
 root.querySelector('.item-pop')?.remove()
 return old
}
export function inspectPrize(root:HTMLElement,target:EventTarget|null,stock?:Record<Stock,number>){
 const previous=clearPrize(root)
 const el=target instanceof Element?target:null
 const tile=el?.closest<HTMLElement>('[data-item],[data-skill-tip]')
 if(!tile)return !!previous
 if(previous===tile)return true
 const box=tile.getBoundingClientRect(),area=root.getBoundingClientRect()
 const tip=document.createElement('div')
 tip.id='item-info'
 tip.className='item-pop'
 tip.setAttribute('role','status')
 const skill=tile.querySelector('template')
 if(skill){
  tip.classList.add('skill-pop')
  tip.append(skill.content.cloneNode(true))
 }else{
  const title=document.createElement('div')
  title.className='prize-tip'
  title.textContent=tile.dataset.item+' × '+Number(tile.dataset.count).toLocaleString('zh-CN')
  tip.append(title)
  if(tile.dataset.info)tip.append(tile.dataset.info)
  const count=tile.dataset.stock?stock?.[tile.dataset.stock as Stock]:Number(tile.dataset.owned)
  if(count!=null&&Number.isFinite(count)){
   const held=document.createElement('div')
   held.textContent='持有量　'+Math.floor(count).toLocaleString('zh-CN')
   tip.append(held)
  }
 }
 root.append(tip)
 const inset=area.width*.02
 const center=box.left+box.width/2-area.left
 const left=Math.max(inset,Math.min(area.width-inset-tip.offsetWidth,center-tip.offsetWidth/2))
 const below=box.top-area.top<tip.offsetHeight+inset*2
 tip.style.left=left+'px'
 tip.style.setProperty('--pointer',center-left+'px')
 tip.style.top=(below?box.bottom+inset:box.top-inset-tip.offsetHeight)-area.top+'px'
 tip.classList.toggle('below',below)
 tile.setAttribute('aria-describedby',tip.id)
 return true
}
