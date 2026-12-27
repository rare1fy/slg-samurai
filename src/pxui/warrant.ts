import {busts} from '../cast-art'
import {fitPxuiQuote} from './mine'
import {wantedClock,wantedRemaining} from '../field-status'
import type {State} from '../game'
import {outlaws} from '../bounty-intro'

export type WarrantPhase='speech'|'accept'|'poster'|'punch'|'claim'|'receipt'|'trial'|'explore'
export type WarrantPage={phase:WarrantPhase,state:State,title?:string,line?:readonly [number,string,string],letters?:number}
export type WarrantDisplay=(m:WarrantPage|null,send?:(id:string)=>void)=>void

export function bindWarrant(ui:any,send:(id:string)=>void,reduceMotion:boolean){
 const node=(id:string)=>ui.node('warrant_'+id)
 const show=(id:string,v:boolean)=>node(id).visible=v
 const set=(id:string,v:string)=>{
  const n=node(id)
  if(n.vars?.v!==v)n.set({vars:{v}})
 }
 for(const [key,id] of Object.entries({advance:'next',post:'poster',claim:'claim',trial:'trial',accept:'accept'}))
  node(key).on('tap',()=>send(id))
 let model:WarrantPage|undefined,entered=0,changed=0,speakerAt=0
 const unit=(v:number)=>Math.min(1,Math.max(0,v))
 function open(m:WarrantPage|null){
  if(!m){model=undefined;return}
  const before=model,first=!before,phase=m.phase
  if(first)entered=performance.now()
  if(before?.phase!==phase)changed=performance.now()
  model=m
  if(phase==='receipt')return
  if(phase==='explore'){set('zone',m.title!);return}
  if(first||before?.phase!==phase){
   for(const id of ['accept','claim','trial'])show(id,phase===id)
   show('post',phase==='poster')
   for(const key of ['focus','focus_paper'])ui.node('b_detail_cast_'+key).visible=phase==='poster'
   show('line',phase==='speech')
   show('advance',phase==='speech')
   show('hits',phase==='punch'||phase==='claim'||phase==='trial')
   outlaws.forEach(([actor,title,name],i)=>{
    const k='card'+i
    set(k+'_title',title);set(k+'_name',name)
    node(k+'_face').set({src:busts[actor]})
    const stamped=actor===176||actor===166&&phase==='trial'
    show(k+'_stamp',stamped)
    if(stamped)set(k+'_stamp',actor===176?'击溃':'伏法')
    node(k+'_art').set({opacity:stamped?.68:1})
   })
  }
  if(m.line){
   const [id,name,line]=m.line
   if(m.line!==before?.line){
    speakerAt=performance.now()
    // Render the speaker behind the dialogue paper, bottom-aligned with the
    // same bleed and side margin as the rest of the game's dialogue layers.
    node('speaker').set({src:busts[id],z:-1,w:292,h:310,y:-289,fit:'contain',valign:'bottom'})
    node('by').set({x:id===141?257:12,z:2})
    set('by',name)
    const fontSize=fitPxuiQuote(ui,line,362,86,1.42)
    node('quote').set({x:25,y:24,w:362,h:86,scale:1,fontSize,lineHeight:1.42,full:line})
   }
   set('quote',line.slice(0,m.letters))
   show('next',m.letters===line.length)
  }
 }
 function animate(){
  if(!model)return
  const now=performance.now(),phase=model.phase,age=now-changed
  if(phase==='receipt')return
  if(phase==='explore'){
   const t=unit(age/1500),alpha=reduceMotion?1:Math.min(unit(t/.12),unit((1-t)/.16))
   node('scrim').set({opacity:alpha})
   const shift=reduceMotion?0:t<.19?-432*(1-t/.19)**3:t>.82?432*((t-.82)/.18)**3:0
   node('sash').set({x:Math.round(shift),opacity:alpha})
   return
  }
  show('time',wantedRemaining(model.state)>0)
  ui.node('b_detail_cast_clock').visible=node('time').visible
  set('time',wantedClock(model.state))
  if(now-entered<1000||node('card5')._get('opacity')!==1){
   for(let i=0;i<6;i++){
    const f=reduceMotion?1:unit((now-entered-55*i)/290)
    node('card'+i).set({y:9+204*Math.floor(i/3)-Math.round(9*(1-f)**2),opacity:f})
   }
  }
  if(model.line){
   const side=model.line[0]===141,alpha=reduceMotion?1:unit((now-speakerAt)/220)
   node('speaker').set({x:(side?114:6)+Math.round((side?1:-1)*34*(1-alpha)**2),opacity:alpha})
  }
  if(phase==='punch'||phase==='claim'||phase==='trial'){
   for(const [i,at] of [0,165,335].entries()){
    const t=phase==='punch'?age-at:999
    show('hit'+i,t>=0)
    if(t>=0)node('hit'+i).set({opacity:reduceMotion?1:unit(t/50),scale:reduceMotion?1:1+(1-unit(t/290))**2,pivot:[.5,.5]})
   }
  }
 }
 return {open,animate}
}
