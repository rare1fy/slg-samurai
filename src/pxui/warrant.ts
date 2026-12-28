import {drawQuestUnlock} from './quest-unlock.ts'
import {busts} from '../cast-art'
import {fitPxuiQuote} from './mine'
import {wantedClock,wantedRemaining,pursuitStatus} from '../field-status'
import type {State} from '../game'
import {fortChief,outlaws} from '../edo-records'

export type WarrantPhase='speech'|'accept'|'poster'|'punch'|'claim'|'receipt'|'trial'|'explore'
export type WarrantPage={phase:WarrantPhase,state:State,unlock?:boolean,title?:string,line?:readonly [number,string,string],letters?:number}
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
 // Reuse the exploration modal and its input shield. The target follows the
 // actual HUD layout including the safe area and the current device scale.
 const previousDraw=ui.platform?.drawSprite
 if(ui.platform)ui.platform.drawSprite=(d:any,r:any,im:any,x:number,y:number,x1:number,y1:number,time:number,a:number,rect:any)=>{
  if(d.id!=='warrant_map'||!model?.unlock||reduceMotion)
   return previousDraw?.(d,r,im,x,y,x1,y1,time,a,rect)??false
  const {cw,ch,dpr,S}=ui._st.M
  const badge=rect('home_quest_book')
  const root=ui.layout.screens.home_quest.children[0]
  const safe=ui.platform.safeArea?.()?.bottom??0
  const tx=badge?.w?(badge.x+badge.w/2)*dpr:(root.x+28)*S
  const ty=badge?.h?(badge.y+badge.h/2)*dpr:ch-safe*dpr-(root.y+root.h/2)*S
  drawQuestUnlock(r,im,Math.max(0,time*1000-changed),cw,ch,tx,ty,a)
  return true
 }
 const unit=(v:number)=>Math.min(1,Math.max(0,v))
 // The three existing beats set the seal and reveal 归、案 down its face.
 // A restored claim or hearing opens with the complete impression.
 function stamp(age:number){
  for(const [i,at] of [0,165,335].entries()){
   const t=age-at
   show('hit'+i,t>=0)
   if(t<0)continue
   const lift=reduceMotion?0:(1-unit(t/155))**2
   node('hit'+i).set({opacity:reduceMotion?1:unit(t/55),scale:1+lift*(i===0?.44:.18),pivot:[.5,.5]})
  }
 }
 function open(m:WarrantPage|null){
  if(!m){model=undefined;return}
  const before=model,first=!before,phase=m.phase
  if(first)entered=performance.now()
  if(before?.phase!==phase)changed=performance.now()
  model=m
  if(phase==='receipt')return
  if(phase==='explore'){
   const unlock=!!m.unlock&&!reduceMotion
   node('map').set({src:m.unlock?'assets/b-icon-quest.webp':'assets/b-icon-world.webp'})
   node('sash').set({x:0,opacity:1})
   if(unlock){
    node('sash').set({frame:''})
    node('scrim').set({fill:'#00000000',opacity:1})
   }else{
    node('sash').reset('frame')
    node('scrim').reset('fill')
   }
   show('zone',!unlock)
   set('zone',m.title!)
   return
  }
  if(first||before?.phase!==phase){
   for(const id of ['accept','claim','trial'])show(id,phase===id)
   show('post',phase==='poster')
   for(const key of ['focus','focus_paper'])ui.node('b_detail_cast_'+key).visible=phase==='poster'
   show('line',phase==='speech')
   show('advance',phase==='speech')
   const sealed=phase==='punch'||phase==='claim'||phase==='trial'
   show('hits',sealed)
   if(sealed)stamp(phase==='punch'?0:Infinity)
   outlaws.forEach((o,i)=>{
    const {actor,role,name,place}=o
    const k='card'+i
    set(k+'_title',role);set(k+'_name',name);set(k+'_place',place)
    node(k+'_face').set({src:busts[actor]})
    const stamped=actor!==fortChief.actor&&pursuitStatus(m.state,o).cleared
    show(k+'_stamp',stamped)
    const dim=stamped||actor===fortChief.actor&&sealed
    node(k+'_art').set({opacity:dim?.68:1})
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
   if(model.unlock&&!reduceMotion)return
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
  if(phase==='punch')stamp(age)
 }
 return {open,animate}
}
