import {itemFrame,previewAttrs,resources,type Prize} from './items.ts'
import type {Cost} from './game.ts'
export {relief,resources,inspectPrize,type Prize} from './items.ts'

export function prizeGrid(prizes:Prize[],people=false){
 return `<div class="prize-grid${people?' prize-people':''}">${prizes.map((v,i)=>
  `<div class="prize" ${people?'':previewAttrs(v)} aria-label="${v.name}${v.amount==null?'':' × '+v.amount}" style="--delay:${i*55}ms;--pop:${350+i*10}ms">${itemFrame(v)}<span class="prize-name">${v.name}</span></div>`
 ).join('')}</div>`
}

export function crest(type:'win'|'loss'|'chest'|'built',title:string){
 return `<div class="honor ${type}"><i class="sunburst"></i><i class="edict-art"></i><div class="honor-title"><strong>${title}</strong></div></div>`
}

export function proceed(go='关',hint='点击空白处继续'){
 return `<button type="button" class="edict-next" data-act="${go}">${hint}</button>`
}
export function ceremony(title:string,body:string,actions:string,kind:'win'|'chest'|'built'='chest'){
 return `<div class="ceremony-view" role="group" aria-label="${title}">${crest(kind,title)}
  <div class="edict-body">${body}</div><div class="edict-buttons">${actions}</div></div>`
}
export function receipt(pay:Cost,go='关'){
 return ceremony('恭喜获得','<div class="resource-receipt">'+prizeGrid(resources(pay))+'</div>',proceed(go,'点击屏幕继续'))
}
