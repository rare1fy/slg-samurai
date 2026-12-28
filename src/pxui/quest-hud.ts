import {free,task,visible,type State} from '../game.ts'
import {current,prisonTarget,type Beat} from '../land.ts'

export type TaskBannerItem={text:string,mode:'task'|'claim'|'short'|'done'|'timer',action:string,goal:string}

export type QuestEmblem='portrait'|'scroll'
export type QuestTone='active'|'quiet'|'done'|'claim'|'short'
export type QuestBannerMode='task'|'claim'|'short'|'done'|'timer'

export interface QuestSnapshot{
 text:string
 mode:QuestBannerMode
 action:string
 emblem:QuestEmblem
 tone:QuestTone
 indoorCollapsible:boolean
 forceExpand:boolean
 forceCollapse:boolean
 taskKey:string
 progressValue:number
 posX:number
 posY:number
 step:number
 clock:number
 scene:string
 hall:string
 hint:boolean
}

export interface QuestFrameState{
 visible:boolean
 emblem:QuestEmblem
 tone:QuestTone
 text:string
 mode:QuestBannerMode
 action:string
 badgeAction:string
 expanded:boolean
 expand:number
 aura:number
 flash:number
 sweep:number
 checkScale:number
 exitBurst:number
 textAlpha:number
 textShiftX:number
 textScale:number
 burst:number
 burstOriginX:number
 badgeX:number
 badgeY:number
 bannerWidth:number
 markerX:number
 hint:boolean
 reducedMotion:boolean
}

export const QUEST_TIMING={
 expandMs:240,
 collapseMs:220,
 tapDwellMs:3000,
 indoorDwellMs:5600,
 moveGraceMs:2200,
 moveHoldMs:700,
 flashMs:420,
 checkPopMs:240,
 exitBurstMs:240,
 progressPopMs:360,
 textSwapMs:200,
 burstMs:520,
 visibilityGapMs:650,
 auraFadeMs:280,
} as const

export const QUEST_LAYOUT={
 badgeW:56,
 badgeH:50,
 badgeCx:28,
 badgeCy:25,
 actionX:52,
 actionY:7,
 actionW:206,
 actionH:36,
 bgX:26,
 bgY:1,
 bgW:236,
 bgH:48,
 textBaseX:6,
 textMaxW:174,
 markerMinX:38,
 markerMaxX:178,
} as const

const clamp=(v:number,lo=0,hi=1)=>v<lo?lo:v>hi?hi:v
const easeOutCubic=(t:number)=>1-(1-clamp(t))**3
const easeInOutCubic=(t:number)=>{const x=clamp(t);return x<.5?4*x*x*x:1-((-2*x+2)**3)/2}
const easeOutBack=(t:number)=>{
 const x=clamp(t),c1=1.70158,c3=c1+1
 return 1+c3*(x-1)**3+c1*(x-1)**2
}

// Outdoor town and Blackwall switch from Oba Genzo portrait to quest scroll
// once the exploration / six-outlaw campaign opens. Indoor office halls keep
// Oba Genzo's portrait across every chapter, matching the captured footage.
export function isExplorationUnlocked(s:State):boolean{
 if(!free(s))return false
 const l=s.land
 if(!l?.active)return true
 // The fair and the board both precede the actual grant. A clock alone is insufficient.
 return l.bounties.includes(1)||s.campaign.cleared>0||s.campaign.opened>0&&current(s)?.kind!=='bounty'
}

export function isOfficeIndoor(s:State):boolean{
 if(s.scene==='prison'||s.scene==='wing')return true
 return s.scene==='room'&&s.land?.hall!=='blackwall'
}

export function resolveQuestEmblem(s:State):QuestEmblem{
 if(isOfficeIndoor(s))return 'portrait'
 return isExplorationUnlocked(s)?'scroll':'portrait'
}

export function isReturnHintActive(s:State):boolean{
 if(s.dialogue)return false
 const b=current(s)
 if(s.scene==='room'||s.scene==='wing'){
  return !!(b&&(b.id===98||b.id===106||b.id===117))
 }
 if(s.scene!=='prison')return false
 const gates=visible(s)
 const staffed=!!b&&[52,53,74,75,89,90,110,111].includes(b.id)
 if(gates.bottom&&!staffed)return false
 return gates.town&&(task(s).scene==='city'||(!!b&&b.id===111))
}

export function resolveQuestTone(mode:QuestBannerMode,quietReturn:boolean):QuestTone{
 if(mode==='done')return 'done'
 if(mode==='claim')return 'claim'
 if(mode==='short')return 'short'
 if(mode==='timer'||quietReturn)return 'quiet'
 return 'active'
}

export function parseProgressValue(text:string,s:State,b?:Beat):number{
 const m=text.match(/\((\d+)\s*\/\s*(\d+)\)/)
 if(m)return Number(m[1])||0
 if(b?.id&&s.land?.counts?.[b.id]!=null)return s.land.counts[b.id]
 return s.progress||0
}

export function stripProgressSuffix(text:string):string{
 return text.replace(/\s*\(\d+\s*\/\s*\d+\)\s*$/,'').replace(/\s+\d+秒\s*$/,'').trim()
}

// The pxui objective face is 19 art pixels. Keep the full glyph advance before
// the check so a short title does not shrink when the task finishes.
export function measureBannerTextWidth(text:string):number{
 let w=0
 for(const ch of text){
  const cp=ch.codePointAt(0)||0
  if(cp<=32)w+=6
  else if(cp<128)w+=10.5
  else w+=19
 }
 return Math.round(w)
}

export function buildQuestSnapshot(s:State,row:TaskBannerItem):QuestSnapshot{
 const b=s.scene==='room'&&(s.land?.prisonStop||current(s)?.id===65||current(s)?.id===113)?current(s):undefined
 const raw=b?prisonTarget(s,b).title:row.text
 const text=stripProgressSuffix(raw)
 const indoorCollapsible=isOfficeIndoor(s)
 // Chapter indoor halls (#390-#413, #751-#766) retract cleanly on pad completion
 // without popping an intrusive green-check ribbon (verified in batch #14).
 const suppressIndoorDone=indoorCollapsible&&free(s)&&row.mode==='done'
 const mode:QuestBannerMode=(b||suppressIndoorDone)&&row.mode==='done'?'task':row.mode
 const action=mode==='done'?'':b||suppressIndoorDone?'令':row.action
 const emblem=resolveQuestEmblem(s)
 const quietReturn=indoorCollapsible&&isReturnHintActive(s)
 const tone=resolveQuestTone(mode,quietReturn)
 const hint=s.step===2&&!s.dialogue&&mode==='task'&&s.scene==='prison'&&!s.incident
 const forceExpand=mode==='done'||mode==='claim'||hint||s.bridgeEntry==='progress'
 const forceCollapse=indoorCollapsible&&(quietReturn||suppressIndoorDone)&&!forceExpand
 const cur=current(s)
 const pos=s.scene==='wing'?s.wingPos:s.pos
 const baseTitle=text
 const taskKey=[
  s.scene==='wing'?'wing':cur?.id?('L'+cur.id):('S'+s.step),
  cur&&!cur.id?('C'+(s.land?.cursor??0)):'',
  b&&s.land?.prisonStop?('P'+s.land.prisonStop):'',
  baseTitle,
 ].join(':')
 return {
  text,mode,action,emblem,tone,indoorCollapsible,forceExpand,forceCollapse,taskKey,
  progressValue:parseProgressValue(raw,s,cur),
  posX:pos?.[0]??0,
  posY:pos?.[1]??0,
  step:s.step,
  clock:s.clock,
  scene:s.scene,
  hall:s.scene==='room'?(s.land?.hall||''):'',
  hint,
 }
}

function focusesTarget(s:State,snap:QuestSnapshot){
 return snap.indoorCollapsible||((!free(s)||s.land?.active)&&s.scene!=='world')
}

type TrackEntry={
 snapshot:QuestSnapshot
 expanded:boolean
 expand:number
 expandFrom:number
 expandAt:number
 expandedAt:number
 collapseAt:number
 aura:number
 auraFrom:number
 auraTarget:number
 auraAt:number
 flashAt:number
 textSwapAt:number
 checkPopAt:number
 exitBurstAt:number
 progressPopAt:number
 burstAt:number
 burstOnMarker:boolean
 moveStartAt:number
 lastPosX:number
 lastPosY:number
 lastSeenAt:number
 lastStep:number
 lastClock:number
 scene:string
 hall:string
 emblem:QuestEmblem
 taskKey:string
 mode:QuestBannerMode
 progressValue:number
}

export class QuestHudTracker{
 private entries=new WeakMap<State,TrackEntry>()
 private activeState:State|null=null
 private reducedMotion=false

 constructor(reducedMotion=false){
  this.reducedMotion=reducedMotion
 }

 setReducedMotion(value:boolean){
  this.reducedMotion=value
 }

 private createEntry(snap:QuestSnapshot,now:number):TrackEntry{
  let startExpanded=true
  if(snap.indoorCollapsible){
   if(snap.forceExpand||snap.mode==='short')startExpanded=true
   else if(snap.forceCollapse)startExpanded=false
   else if(snap.scene==='room'&&(snap.hall==='clinic'||snap.hall==='dojo'||snap.hall==='office'))startExpanded=false
   else startExpanded=true
  }
  const auraVal=snap.tone==='quiet'?0:1
  return {
   snapshot:snap,
   expanded:startExpanded,
   expand:startExpanded?1:0,
   expandFrom:startExpanded?1:0,
   expandAt:now-QUEST_TIMING.expandMs,
   expandedAt:now,
   collapseAt:startExpanded&&snap.indoorCollapsible&&!snap.forceExpand?now+(snap.mode==='short'?2000:QUEST_TIMING.indoorDwellMs):Infinity,
   aura:auraVal,
   auraFrom:auraVal,
   auraTarget:auraVal,
   auraAt:now-QUEST_TIMING.auraFadeMs,
   flashAt:-1e9,
   textSwapAt:-1e9,
   checkPopAt:snap.mode==='done'?now:-1e9,
   exitBurstAt:-1e9,
   progressPopAt:-1e9,
   burstAt:snap.mode==='done'?now:-1e9,
   burstOnMarker:snap.mode==='done',
   moveStartAt:0,
   lastPosX:snap.posX,
   lastPosY:snap.posY,
   lastSeenAt:now,
   lastStep:snap.step,
   lastClock:snap.clock,
   scene:snap.scene,
   hall:snap.hall,
   emblem:snap.emblem,
   taskKey:snap.taskKey,
   mode:snap.mode,
   progressValue:snap.progressValue,
  }
 }

 private setExpanded(e:TrackEntry,next:boolean,now:number,snap:QuestSnapshot,dwellMs:number=QUEST_TIMING.indoorDwellMs){
  const cur=this.currentExpand(e,now)
  if(e.expanded!==next){
   e.expanded=next
   e.expandFrom=cur
   e.expandAt=now
   if(this.reducedMotion)e.expand=next?1:0
  }
  if(next){
   e.expandedAt=now
   e.moveStartAt=0
   e.collapseAt=snap.indoorCollapsible&&!snap.forceExpand?now+dwellMs:Infinity
  }else{
   e.collapseAt=Infinity
  }
 }

 private setAuraTarget(e:TrackEntry,target:number,now:number){
  if(e.auraTarget===target)return
  e.auraFrom=this.currentAura(e,now)
  e.auraTarget=target
  e.auraAt=now
  if(this.reducedMotion)e.aura=target
 }

 private repeatingPrompt(s:State,e:TrackEntry){
  const {mode,hall}=e.snapshot
  return mode==='task'&&hall==='west'&&e.expanded&&!e.moveStartAt&&
   Math.abs(e.collapseAt-e.expandedAt-QUEST_TIMING.indoorDwellMs)<1&&
   [95,96,97].includes(current(s)?.id??0)
 }

 private currentExpand(e:TrackEntry,now:number):number{
  if(this.reducedMotion)return e.expanded?1:0
  const dur=e.expanded?QUEST_TIMING.expandMs:QUEST_TIMING.collapseMs
  const t=clamp((now-e.expandAt)/dur)
  const eased=e.expanded?easeOutCubic(t):easeInOutCubic(t)
  return clamp(e.expandFrom+((e.expanded?1:0)-e.expandFrom)*eased)
 }

 private currentAura(e:TrackEntry,now:number):number{
  if(this.reducedMotion)return e.auraTarget
  const t=clamp((now-e.auraAt)/QUEST_TIMING.auraFadeMs)
  return clamp(e.auraFrom+(e.auraTarget-e.auraFrom)*easeOutCubic(t))
 }

 sync(s:State,row:TaskBannerItem,now:number):QuestFrameState{
  const snap=buildQuestSnapshot(s,row)
  let e=this.entries.get(s)
  const rolledBack=!!e&&(snap.step<e.lastStep||snap.clock<e.lastClock-0.5)
  if(!e||rolledBack||this.activeState!==s){
   e=this.createEntry(snap,now)
   this.entries.set(s,e)
   this.activeState=s
   return this.sample(s,now)
  }

  const gap=now-e.lastSeenAt
  const resumed=gap>QUEST_TIMING.visibilityGapMs
  const sceneChanged=e.scene!==snap.scene||e.hall!==snap.hall
  const emblemChanged=e.emblem!==snap.emblem
  const taskChanged=e.taskKey!==snap.taskKey
  const leftDone=e.mode==='done'&&snap.mode!=='done'
  const enteredDone=e.mode!=='done'&&snap.mode==='done'
  const enteredClaim=e.mode!=='claim'&&snap.mode==='claim'
  const leftQuiet=e.auraTarget===0&&snap.tone!=='quiet'
  const progressUp=!taskChanged&&snap.mode==='task'&&snap.progressValue>e.progressValue

  e.snapshot=snap
  e.lastSeenAt=now
  e.lastStep=snap.step
  e.lastClock=snap.clock

  this.setAuraTarget(e,snap.tone==='quiet'?0:1,now)
  if(emblemChanged&&!sceneChanged){
   // Badge transitions from Oba Genzo portrait to quest scroll (#521 unlock).
   e.flashAt=now
   e.exitBurstAt=now
   e.burstAt=now
   e.burstOnMarker=false
  }

  if(sceneChanged){
   e.scene=snap.scene
   e.hall=snap.hall
   e.lastPosX=snap.posX
   e.lastPosY=snap.posY
   e.moveStartAt=0
   if(!snap.indoorCollapsible){
    this.setExpanded(e,true,now,snap)
   }else if(snap.forceExpand){
    this.setExpanded(e,true,now,snap)
   }else if(snap.forceCollapse||free(s)){
    // Entering indoor office/clinic/annex in chapter play starts collapsed
    // (glowing Oba Genzo portrait + sparkles, matching #016/#390/#737/#1338).
    e.expanded=false
    e.expand=0
    e.expandFrom=0
    e.expandAt=now-QUEST_TIMING.collapseMs
    e.collapseAt=Infinity
   }else{
    this.setExpanded(e,true,now,snap)
   }
  }else if(resumed){
   e.moveStartAt=0
   e.lastPosX=snap.posX
   e.lastPosY=snap.posY
   if(enteredDone){
    e.checkPopAt=now
    e.flashAt=now
    e.burstAt=now
    e.burstOnMarker=true
    this.setExpanded(e,true,now,snap)
   }else if(!snap.indoorCollapsible){
    this.setExpanded(e,true,now,snap)
    if(taskChanged||leftDone){
     e.flashAt=now
     e.textSwapAt=now
     e.burstAt=now
     e.burstOnMarker=false
     if(leftDone&&snap.emblem==='scroll')e.exitBurstAt=now
    }
   }else if(snap.forceExpand){
    this.setExpanded(e,true,now,snap)
   }else if(snap.forceCollapse){
    this.setExpanded(e,false,now,snap)
   }else if(!taskChanged&&(snap.hall==='clinic'||snap.hall==='dojo'||snap.hall==='office'||!e.expanded)){
    // Returning from modal/dialogue in indoor office with the same task stays collapsed (#390/#410).
    e.expanded=false
    e.expand=0
    e.expandFrom=0
    e.expandAt=now-QUEST_TIMING.collapseMs
    e.collapseAt=Infinity
   }else if(taskChanged){
    e.flashAt=now
    e.textSwapAt=now
    e.burstAt=now
    e.burstOnMarker=false
    this.setExpanded(e,true,now,snap)
   }
  }else{
   if(enteredDone){
    e.checkPopAt=now
    e.flashAt=now
    e.burstAt=now
    e.burstOnMarker=true
    this.setExpanded(e,true,now,snap)
   }else if(leftDone||taskChanged){
    e.flashAt=now
    e.textSwapAt=now
    e.burstAt=now
    e.burstOnMarker=false
    // Post-exploration scroll completion plays an expanding ring shockwave (#521+ S7 EXIT_BURST).
    if(leftDone&&snap.emblem==='scroll')e.exitBurstAt=now
    if(snap.forceCollapse)this.setExpanded(e,false,now,snap)
    else if(snap.indoorCollapsible&&free(s)&&row.mode==='done')this.setExpanded(e,false,now,snap)
    else this.setExpanded(e,true,now,snap)
   }else if(enteredClaim){
    e.flashAt=now
    e.burstAt=now
    e.burstOnMarker=true
    this.setExpanded(e,true,now,snap)
   }else if(progressUp){
    e.progressPopAt=now
    e.burstAt=now
    e.burstOnMarker=e.expanded
    if(e.expanded&&snap.indoorCollapsible&&!snap.forceExpand){
     e.collapseAt=Math.max(e.collapseAt,now+QUEST_TIMING.indoorDwellMs)
    }
   }else if(leftQuiet){
    e.flashAt=now
   }

   if(snap.forceExpand){
    this.setExpanded(e,true,now,snap)
   }else if(snap.forceCollapse){
    this.setExpanded(e,false,now,snap)
   }else if(!snap.indoorCollapsible){
    if(!e.expanded)this.setExpanded(e,true,now,snap)
   }else if(e.expanded){
    const dist=Math.hypot(snap.posX-e.lastPosX,snap.posY-e.lastPosY)
    if(dist>0.04){
     if(now-e.expandedAt>=QUEST_TIMING.moveGraceMs){
      if(!e.moveStartAt)e.moveStartAt=now
      else if(now-e.moveStartAt>=QUEST_TIMING.moveHoldMs)this.setExpanded(e,false,now,snap)
     }
    }else{
     e.moveStartAt=0
    }
    if(e.expanded&&now>=e.collapseAt&&!this.repeatingPrompt(s,e)){
     this.setExpanded(e,false,now,snap)
    }
   }
   e.lastPosX=snap.posX
   e.lastPosY=snap.posY
  }

  e.emblem=snap.emblem
  if(snap.indoorCollapsible&&snap.mode==='short'&&e.mode!=='short')this.setExpanded(e,true,now,snap,2000)
  if(snap.forceCollapse&&e.expanded&&row.mode==='done')this.setExpanded(e,false,now,snap)
  e.taskKey=snap.taskKey
  e.mode=snap.mode
  e.progressValue=snap.progressValue
  return this.sample(s,now)
 }

 tapBook(s:State,now:number):{kind:'expand-guide'|'open-book'|'hold',action:string}{
  const e=this.entries.get(s)
  if(!e)return {kind:'open-book',action:'任务簿'}
  const snap=e.snapshot
  if(snap.mode==='done')return {kind:'hold',action:''}
  if(focusesTarget(s,snap)){
   e.flashAt=now
   e.burstAt=now
   e.burstOnMarker=false
   // Matches #147 (~2.8-3.0s tap-expand dwell before smooth auto-retract).
   this.setExpanded(e,true,now,snap,QUEST_TIMING.tapDwellMs)
   return {kind:'expand-guide',action:snap.action}
  }
  return {kind:'open-book',action:'任务簿'}
 }

 tapAction(s:State,now:number):string|null{
  const e=this.entries.get(s)
  if(!e)return '令'
  const snap=e.snapshot
  // Guard against stale double-taps during the brief green-check completion hold.
  if(snap.mode==='done')return null
  e.flashAt=now
  if(snap.indoorCollapsible){
   this.setExpanded(e,true,now,snap,QUEST_TIMING.tapDwellMs)
  }
  return snap.action
 }

 isExpanded(s:State,now:number):boolean{
  const e=this.entries.get(s)
  return e?e.expanded||this.currentExpand(e,now)>=0.35:true
 }

 sample(s:State,now:number):QuestFrameState{
  const e=this.entries.get(s)
  if(!e){
   return {
    visible:false,emblem:'portrait',tone:'active',text:'',mode:'task',action:'令',badgeAction:'任务簿',
    expanded:false,expand:0,aura:0,flash:0,sweep:0,checkScale:1,exitBurst:0,textAlpha:1,textShiftX:0,textScale:1,
    burst:0,burstOriginX:QUEST_LAYOUT.badgeCx,badgeX:QUEST_LAYOUT.badgeCx,badgeY:QUEST_LAYOUT.badgeCy,
    bannerWidth:0,markerX:QUEST_LAYOUT.markerMinX,hint:false,reducedMotion:this.reducedMotion,
   }
  }
  const snap=e.snapshot
  if(snap.indoorCollapsible&&e.expanded&&!snap.forceExpand&&now>=e.collapseAt&&!this.repeatingPrompt(s,e)){
   this.setExpanded(e,false,now,snap)
  }
  let expand=this.currentExpand(e,now)
  // The new wing's stationary recruitment and interrogation prompts briefly
  // retract, then reopen. Tapping for directions or walking cancels the repeat.
  if(!this.reducedMotion&&this.repeatingPrompt(s,e)){
   const elapsed=(now-e.expandedAt)%QUEST_TIMING.indoorDwellMs
   const left=QUEST_TIMING.indoorDwellMs-elapsed
   if(left<420)expand*=left<240?easeOutCubic(1-left/240):easeInOutCubic((left-240)/180)
  }
  const aura=this.currentAura(e,now)
  e.expand=expand
  e.aura=aura

  const flashT=this.reducedMotion?1:clamp((now-e.flashAt)/QUEST_TIMING.flashMs)
  const flash=flashT<1?Math.sin(flashT*Math.PI):0
  const sweep=flashT<1?easeInOutCubic(flashT):0

  const swapT=this.reducedMotion?1:clamp((now-e.textSwapAt)/QUEST_TIMING.textSwapMs)
  const textAlpha=swapT<1?0.25+0.75*easeOutCubic(swapT):1
  const textShiftX=swapT<1?Math.round((1-easeOutCubic(swapT))*10):0

  const progT=this.reducedMotion?1:clamp((now-e.progressPopAt)/QUEST_TIMING.progressPopMs)
  const textScale=progT<1?1+0.07*Math.sin(progT*Math.PI):1

  const checkT=this.reducedMotion?1:clamp((now-e.checkPopAt)/QUEST_TIMING.checkPopMs)
  const checkScale=snap.mode==='done'?(checkT<1?Math.max(0.05,easeOutBack(checkT)):1):1

  const exitT=this.reducedMotion?1:clamp((now-e.exitBurstAt)/QUEST_TIMING.exitBurstMs)
  const exitBurst=exitT<1?exitT:0

  const burstT=this.reducedMotion?1:clamp((now-e.burstAt)/QUEST_TIMING.burstMs)
  const burst=burstT<1?burstT:0

  const tw=measureBannerTextWidth(snap.text)
  const markerX=clamp(QUEST_LAYOUT.textBaseX+tw+5,QUEST_LAYOUT.markerMinX,QUEST_LAYOUT.markerMaxX)
  // Keep the light strip fixed as the objective changes length.
  const desiredBannerW=169
  const focuses=focusesTarget(s,snap)

  return {
   visible:true,
   emblem:snap.emblem,
   tone:snap.tone,
   text:snap.text,
   mode:snap.mode,
   action:snap.action,
   badgeAction:snap.mode==='done'?'':focuses?snap.action:'任务簿',
   expanded:e.expanded,
   expand,
   aura,
   flash,
   sweep,
   checkScale,
   exitBurst,
   textAlpha,
   textShiftX,
   textScale,
   burst,
   burstOriginX:e.burstOnMarker?QUEST_LAYOUT.actionX+markerX+10:QUEST_LAYOUT.badgeCx,
   badgeX:QUEST_LAYOUT.badgeCx,
   badgeY:QUEST_LAYOUT.badgeCy,
   bannerWidth:desiredBannerW*expand,
   markerX,
   hint:snap.hint,
   reducedMotion:this.reducedMotion,
  }
 }
}

// -----------------------------------------------------------------------------
// Procedural WebGL pxui renderer (zero external assets, zero DOM/CSS overlay).
// Uses offscreen 2D canvases uploaded once to pxui's WebGL texture atlas via R.add,
// following the same optical approach as src/guide-art.ts.
// -----------------------------------------------------------------------------

type Region={w:number,h:number}
type Batch={
 region:(name:string)=>Region|undefined
 add:(name:string,source:HTMLCanvasElement)=>Region
 quad:(r:Region,u:number,v:number,u1:number,v1:number,x:number,y:number,x1:number,y1:number,color:number[],alpha:number,gray?:number,bright?:number)=>void
}

const LEFT:[number,number]=[0,.5],CENTER:[number,number]=[.5,.5]
const WHITE=[255,255,255,255]
const CYAN_SPARK=[165,244,255,255]
const GOLD_SPARK=[255,236,158,255]
const GREEN_SPARK=[146,255,184,255]
const CORAL_SPARK=[255,196,156,255]

function makeCanvas(w:number,h:number){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return [c,c.getContext('2d')!] as const
}

function paintBannerTexture(kind:'active'|'quiet'|'claim'|'short'){
 const [c,ctx]=makeCanvas(256,64)
 const top=11,bottom=53,h=bottom-top
 if(kind!=='quiet'){
  const glow=ctx.createLinearGradient(0,0,256,0)
  if(kind==='claim'){
   glow.addColorStop(0,'rgba(44,196,255,0.34)')
   glow.addColorStop(0.5,'rgba(248,204,96,0.28)')
   glow.addColorStop(0.86,'rgba(248,204,96,0.06)')
   glow.addColorStop(1,'rgba(248,204,96,0)')
  }else if(kind==='short'){
   glow.addColorStop(0,'rgba(224,78,52,0.32)')
   glow.addColorStop(0.6,'rgba(224,96,58,0.16)')
   glow.addColorStop(1,'rgba(224,96,58,0)')
  }else{
   glow.addColorStop(0,'rgba(36,192,255,0.40)')
   glow.addColorStop(0.55,'rgba(44,198,255,0.22)')
   glow.addColorStop(0.88,'rgba(44,198,255,0.04)')
   glow.addColorStop(1,'rgba(44,198,255,0)')
  }
  const vMask=ctx.createLinearGradient(0,0,0,64)
  vMask.addColorStop(0,'rgba(255,255,255,0)')
  vMask.addColorStop(0.2,'rgba(255,255,255,1)')
  vMask.addColorStop(0.8,'rgba(255,255,255,1)')
  vMask.addColorStop(1,'rgba(255,255,255,0)')
  ctx.save()
  ctx.fillStyle=glow
  ctx.fillRect(0,2,256,60)
  ctx.globalCompositeOperation='destination-in'
  ctx.fillStyle=vMask
  ctx.fillRect(0,0,256,64)
  ctx.restore()
 }

 const fill=ctx.createLinearGradient(0,0,256,0)
 if(kind==='quiet'){
  fill.addColorStop(0,'rgba(14,22,34,0.82)')
  fill.addColorStop(0.45,'rgba(18,28,42,0.72)')
  fill.addColorStop(0.76,'rgba(22,34,48,0.34)')
  fill.addColorStop(0.92,'rgba(24,38,54,0.08)')
  fill.addColorStop(1,'rgba(24,38,54,0)')
 }else if(kind==='claim'){
  fill.addColorStop(0,'rgba(18,124,208,0.92)')
  fill.addColorStop(0.42,'rgba(46,162,216,0.84)')
  fill.addColorStop(0.72,'rgba(196,166,76,0.52)')
  fill.addColorStop(0.9,'rgba(232,196,94,0.16)')
  fill.addColorStop(1,'rgba(232,196,94,0)')
 }else if(kind==='short'){
  fill.addColorStop(0,'rgba(146,34,28,0.92)')
  fill.addColorStop(0.45,'rgba(176,54,38,0.80)')
  fill.addColorStop(0.76,'rgba(194,74,46,0.38)')
  fill.addColorStop(0.92,'rgba(194,74,46,0.10)')
  fill.addColorStop(1,'rgba(194,74,46,0)')
 }else{
  fill.addColorStop(0,'rgba(14,116,208,0.92)')
  fill.addColorStop(0.36,'rgba(24,152,232,0.86)')
  fill.addColorStop(0.66,'rgba(42,178,244,0.56)')
  fill.addColorStop(0.84,'rgba(56,198,252,0.20)')
  fill.addColorStop(1,'rgba(56,198,252,0)')
 }
 ctx.fillStyle=fill
 ctx.fillRect(0,top,256,h)

 if(kind!=='quiet'){
  // Soft vertical inner sheen for high legibility on white outlined text.
  const sheen=ctx.createLinearGradient(0,top,0,bottom)
  sheen.addColorStop(0,'rgba(196,246,255,0.28)')
  sheen.addColorStop(0.24,'rgba(14,72,138,0.10)')
  sheen.addColorStop(0.76,'rgba(10,58,118,0.16)')
  sheen.addColorStop(1,'rgba(178,242,255,0.26)')
  ctx.save()
  ctx.globalCompositeOperation='source-atop'
  ctx.fillStyle=sheen
  ctx.fillRect(0,top,256,h)
  ctx.restore()
 }

 // Crisp luminous top & bottom fading border streaks (signature Sheriff HUD detail).
 const edge=ctx.createLinearGradient(0,0,244,0)
 if(kind==='quiet'){
  edge.addColorStop(0,'rgba(208,224,240,0.42)')
  edge.addColorStop(0.65,'rgba(186,204,224,0.22)')
  edge.addColorStop(1,'rgba(186,204,224,0)')
 }else if(kind==='claim'){
  edge.addColorStop(0,'rgba(194,248,255,0.96)')
  edge.addColorStop(0.58,'rgba(255,232,148,0.72)')
  edge.addColorStop(1,'rgba(255,232,148,0)')
 }else if(kind==='short'){
  edge.addColorStop(0,'rgba(255,212,174,0.92)')
  edge.addColorStop(0.65,'rgba(255,168,128,0.48)')
  edge.addColorStop(1,'rgba(255,168,128,0)')
 }else{
  edge.addColorStop(0,'rgba(204,250,255,0.98)')
  edge.addColorStop(0.55,'rgba(116,228,255,0.72)')
  edge.addColorStop(0.84,'rgba(76,208,255,0.22)')
  edge.addColorStop(1,'rgba(76,208,255,0)')
 }
 ctx.fillStyle=edge
 ctx.fillRect(0,top,244,2.4)
 ctx.fillRect(0,bottom-2.4,244,2.4)
 if(kind!=='quiet'){
  // Soft inner hot-white light streak along top/bottom edges matching #011/#029/#524.
  const hot=ctx.createLinearGradient(0,0,190,0)
  hot.addColorStop(0,'rgba(244,254,255,0.92)')
  hot.addColorStop(0.55,'rgba(176,244,255,0.52)')
  hot.addColorStop(1,'rgba(176,244,255,0)')
  ctx.fillStyle=hot
  ctx.fillRect(0,top+0.4,190,1.2)
  ctx.fillRect(0,bottom-1.6,190,1.2)
 }
 return c
}

function paintSweepTexture(){
 const [c,ctx]=makeCanvas(128,64)
 const g=ctx.createLinearGradient(0,0,128,0)
 g.addColorStop(0,'rgba(255,255,255,0)')
 g.addColorStop(0.28,'rgba(170,244,255,0.45)')
 g.addColorStop(0.5,'rgba(255,255,255,0.95)')
 g.addColorStop(0.72,'rgba(170,244,255,0.45)')
 g.addColorStop(1,'rgba(255,255,255,0)')
 ctx.save()
 ctx.transform(1,0,-0.28,1,18,0)
 ctx.fillStyle=g
 ctx.fillRect(0,11,128,42)
 ctx.restore()
 return c
}

function paintHaloTexture(kind:'active'|'claim'|'short'|'done'|'flash'){
 const [c,ctx]=makeCanvas(128,128)
 const g=ctx.createRadialGradient(64,64,18,64,64,64)
 if(kind==='flash'){
  g.addColorStop(0,'rgba(255,255,255,0.95)')
  g.addColorStop(0.45,'rgba(170,246,255,0.75)')
  g.addColorStop(0.75,'rgba(72,208,255,0.28)')
  g.addColorStop(1,'rgba(72,208,255,0)')
 }else if(kind==='done'){
  g.addColorStop(0,'rgba(122,255,196,0.92)')
  g.addColorStop(0.48,'rgba(64,232,210,0.62)')
  g.addColorStop(0.78,'rgba(36,184,244,0.24)')
  g.addColorStop(1,'rgba(36,184,244,0)')
 }else if(kind==='claim'){
  g.addColorStop(0,'rgba(255,232,140,0.90)')
  g.addColorStop(0.48,'rgba(86,216,255,0.58)')
  g.addColorStop(0.8,'rgba(44,174,240,0.20)')
  g.addColorStop(1,'rgba(44,174,240,0)')
 }else if(kind==='short'){
  g.addColorStop(0,'rgba(255,156,112,0.88)')
  g.addColorStop(0.5,'rgba(220,76,48,0.54)')
  g.addColorStop(0.8,'rgba(220,76,48,0.18)')
  g.addColorStop(1,'rgba(220,76,48,0)')
 }else{
  g.addColorStop(0,'rgba(128,240,255,0.95)')
  g.addColorStop(0.44,'rgba(46,194,255,0.82)')
  g.addColorStop(0.68,'rgba(22,146,240,0.42)')
  g.addColorStop(0.88,'rgba(18,128,232,0.12)')
  g.addColorStop(1,'rgba(18,128,232,0)')
 }
 ctx.fillStyle=g
 ctx.fillRect(0,0,128,128)
 return c
}

function paintDiscTexture(){
 const [c,ctx]=makeCanvas(128,128)
 const g=ctx.createRadialGradient(58,46,8,64,64,54)
 g.addColorStop(0,'#27557f')
 g.addColorStop(0.58,'#15304d')
 g.addColorStop(0.92,'#0c1e34')
 g.addColorStop(1,'#081424')
 ctx.beginPath()
 ctx.arc(64,64,54,0,Math.PI*2)
 ctx.fillStyle=g
 ctx.fill()
 return c
}

function paintRingTexture(kind:'active'|'quiet'|'claim'|'short'){
 const [c,ctx]=makeCanvas(128,128)
 // Outer dark shadow edge so ring pops against both bright snow/sand and dark wood.
 ctx.beginPath()
 ctx.arc(64,64,56.5,0,Math.PI*2)
 ctx.lineWidth=4
 ctx.strokeStyle='rgba(8,18,30,0.65)'
 ctx.stroke()

 // Main ring stroke
 ctx.beginPath()
 ctx.arc(64,64,53.5,0,Math.PI*2)
 ctx.lineWidth=kind==='quiet'?4.2:5.2
 const rg=ctx.createLinearGradient(18,16,110,112)
 if(kind==='quiet'){
  rg.addColorStop(0,'#eef4fa')
  rg.addColorStop(0.5,'#b8c8d8')
  rg.addColorStop(1,'#7d90a4')
 }else if(kind==='claim'){
  rg.addColorStop(0,'#fff8d6')
  rg.addColorStop(0.45,'#ffd466')
  rg.addColorStop(1,'#46c4ff')
 }else if(kind==='short'){
  rg.addColorStop(0,'#ffe4cc')
  rg.addColorStop(0.5,'#ff8c5a')
  rg.addColorStop(1,'#c83b28')
 }else{
  rg.addColorStop(0,'#e8fcff')
  rg.addColorStop(0.32,'#78ecff')
  rg.addColorStop(0.7,'#26b4ff')
  rg.addColorStop(1,'#7ceeff')
 }
 ctx.strokeStyle=rg
 ctx.stroke()

 // Inner thin crisp rim bevel
 ctx.beginPath()
 ctx.arc(64,64,50,0,Math.PI*2)
 ctx.lineWidth=1.8
 ctx.strokeStyle='rgba(8,22,38,0.58)'
 ctx.stroke()

 // Upper-left specular gleam arc
 ctx.beginPath()
 ctx.arc(64,64,53.5,-Math.PI*0.86,-Math.PI*0.36)
 ctx.lineWidth=2.6
 ctx.lineCap='round'
 ctx.strokeStyle=kind==='quiet'?'rgba(255,255,255,0.65)':'rgba(255,255,255,0.92)'
 ctx.stroke()
 return c
}

function paintShockwaveTexture(){
 const [c,ctx]=makeCanvas(128,128)
 const g=ctx.createRadialGradient(64,64,34,64,64,62)
 g.addColorStop(0,'rgba(255,255,255,0)')
 g.addColorStop(0.55,'rgba(148,236,255,0.22)')
 g.addColorStop(0.76,'rgba(224,252,255,0.95)')
 g.addColorStop(0.88,'rgba(92,216,255,0.52)')
 g.addColorStop(1,'rgba(72,196,255,0)')
 ctx.fillStyle=g
 ctx.fillRect(0,0,128,128)
 return c
}

function paintObjectiveCheck(){
 const [c,ctx]=makeCanvas(64,64)
 const green=ctx.createLinearGradient(0,8,0,54)
 green.addColorStop(0,'#c7ff76')
 green.addColorStop(.4,'#85ee46')
 green.addColorStop(1,'#38c935')
 ctx.lineCap='round'
 ctx.lineJoin='round'
 ctx.beginPath()
 ctx.moveTo(11,32)
 ctx.lineTo(26,47)
 ctx.lineTo(54,15)
 ctx.strokeStyle='#194423'
 ctx.lineWidth=19
 ctx.stroke()
 ctx.strokeStyle=green
 ctx.lineWidth=13
 ctx.stroke()
 return c
}

function paintStarTexture(){
 const [c,ctx]=makeCanvas(48,48)
 const glow=ctx.createRadialGradient(24,24,1,24,24,22)
 glow.addColorStop(0,'rgba(255,255,255,0.95)')
 glow.addColorStop(0.32,'rgba(162,244,255,0.58)')
 glow.addColorStop(0.7,'rgba(56,196,255,0.16)')
 glow.addColorStop(1,'rgba(56,196,255,0)')
 ctx.fillStyle=glow
 ctx.fillRect(0,0,48,48)

 // Crisp 4-point concave diamond sparkle
 ctx.fillStyle='#ffffff'
 ctx.beginPath()
 ctx.moveTo(24,3)
 ctx.quadraticCurveTo(24,24,45,24)
 ctx.quadraticCurveTo(24,24,24,45)
 ctx.quadraticCurveTo(24,24,3,24)
 ctx.quadraticCurveTo(24,24,24,3)
 ctx.closePath()
 ctx.fill()
 return c
}

function paintCircularPortrait(im:HTMLImageElement){
 const [c,ctx]=makeCanvas(128,128)
 ctx.save()
 // Clip lower hemisphere strictly to the circular medallion; allow upper head/hair
 // to breathe nicely near the upper rim without leaking outside the badge box.
 ctx.beginPath()
 ctx.arc(64,64,52.5,0,Math.PI*2)
 ctx.clip()
 // Frame Oba Genzo's face & shoulders centered cleanly inside the badge.
 const scale=Math.max(114/im.naturalWidth,114/im.naturalHeight)*1.24
 const dw=im.naturalWidth*scale,dh=im.naturalHeight*scale
 const dx=64-dw*0.5,dy=64-dh*0.34
 ctx.drawImage(im,dx,dy,dw,dh)
 ctx.restore()
 return c
}

const BADGE_SPARKLES=[
 {angle:-2.35,radius:0.96,driftX:-4,driftY:-11,speed:0.78,phase:0.0,size:9.5},
 {angle:-0.85,radius:0.98,driftX:5,driftY:-10,speed:0.91,phase:0.22,size:8.5},
 {angle:2.45,radius:0.94,driftX:-5,driftY:-9,speed:0.72,phase:0.46,size:8.0},
 {angle:0.62,radius:1.02,driftX:6,driftY:-8,speed:0.86,phase:0.68,size:7.5},
 {angle:-1.58,radius:1.05,driftX:1,driftY:-12,speed:0.64,phase:0.84,size:10.0},
 {angle:1.68,radius:0.92,driftX:-2,driftY:-7,speed:0.98,phase:0.35,size:6.8},
] as const

const BANNER_SPARKLES=[
 {u:0.24,v:-0.52,driftX:9,driftY:-8,speed:0.74,phase:0.12,size:7.5},
 {u:0.46,v:0.54,driftX:10,driftY:-6,speed:0.88,phase:0.41,size:6.8},
 {u:0.68,v:-0.48,driftX:8,driftY:-9,speed:0.68,phase:0.67,size:8.2},
 {u:0.84,v:0.44,driftX:7,driftY:-7,speed:0.94,phase:0.85,size:6.2},
] as const

const BURST_DIRECTIONS=[
 [-0.92,-0.38],[-0.45,-0.89],[0.38,-0.92],[0.92,-0.38],
 [0.88,0.46],[0.26,0.96],[-0.54,0.84],[-0.95,0.28],
] as const

export function bindQuestHud(ui:any,act:(id:string)=>void){
 const reduced=typeof window!=='undefined'&&typeof window.matchMedia==='function'
  ?window.matchMedia('(prefers-reduced-motion: reduce)')
  :undefined
 const tracker=new QuestHudTracker(!!reduced?.matches)
 reduced?.addEventListener?.('change',(e:MediaQueryListEvent)=>tracker.setReducedMotion(e.matches))

 const node=(id:string)=>ui.node('home_'+id)
 const show=(id:string,vis:boolean)=>node(id).set({visible:vis})
 const value=(id:string,v:string|number)=>{
  const h=node(id)
  if(h.vars?.v!==v)h.set({vars:{v}})
 }

 let lastState:State|null=null
 let frame:QuestFrameState={
  visible:true,emblem:'scroll',tone:'active',text:'',mode:'task',action:'令',badgeAction:'任务簿',
  expanded:true,expand:1,aura:1,flash:0,sweep:0,checkScale:1,exitBurst:0,textAlpha:1,textShiftX:0,textScale:1,
  burst:0,burstOriginX:QUEST_LAYOUT.badgeCx,badgeX:QUEST_LAYOUT.badgeCx,badgeY:QUEST_LAYOUT.badgeCy,
  bannerWidth:198,markerX:140,hint:false,reducedMotion:!!reduced?.matches,
 }
 let portraitImage:HTMLImageElement|null=null
 let portraitLoading=false

 function ensurePortrait(){
  if(portraitImage||portraitLoading||typeof document==='undefined')return
  const src='assets/agent-139.webp'
  const url=ui._st?.assetMap?.[src]||((ui.base||'')+src)
  if(!url||!ui.platform?.loadImage)return
  portraitLoading=true
  ui.platform.loadImage(url).then((im:HTMLImageElement)=>{
   portraitImage=im
   if(ui._st)ui._st.dirty=true
  }).catch(()=>{portraitLoading=false})
 }

 function applyNodes(f:QuestFrameState){
  frame=f
  const done=f.mode==='done',short=f.mode==='short'
  const openVis=f.expand>0.02
  const actionW=Math.max(1,Math.round(QUEST_LAYOUT.actionW*f.expand))
  const slideOffset=Math.round((1-f.expand)*26)
  const textX=QUEST_LAYOUT.textBaseX-slideOffset+f.textShiftX
  const textW=Math.min(QUEST_LAYOUT.textMaxW,done?Math.max(72,f.markerX-QUEST_LAYOUT.textBaseX-4):QUEST_LAYOUT.textMaxW)

  // Always keep vars.v fresh on quest_text so inspectors/tests read the true task
  // label even when the indoor banner is collapsed.
  value('quest_text',f.text)
  value('quest_done',f.text)
  value('quest_short',f.text)

  node('quest_action').set({
   visible:openVis,
   x:QUEST_LAYOUT.actionX,
   y:QUEST_LAYOUT.actionY,
   w:actionW,
   h:QUEST_LAYOUT.actionH,
   clip:true,
   act:f.action,
  })
  show('quest_text',openVis&&!done&&!short)
  show('quest_done',openVis&&done)
  show('quest_short',openVis&&short)

  for(const k of ['quest_text','quest_short','quest_done'] as const){
   node(k).set({
    x:textX,
    y:0,
    w:textW,
    h:QUEST_LAYOUT.actionH,
    opacity:f.textAlpha*clamp(f.expand*1.6),
    scale:f.textScale,
    pivot:LEFT,
   })
  }

  // Green checkmark sits right next to the completed label (#029 / #593).
  node('quest_check').set({
   visible:openVis&&done,
   x:Math.round(f.markerX-slideOffset),
   y:8,
   w:20,
   h:20,
   scale:f.checkScale,
   pivot:CENTER,
   opacity:clamp(f.expand*1.8),
  })
  show('quest_reward',false)
  show('quest_more',false)

  node('quest_book').set({act:f.badgeAction})
  node('quest_speaker_disc').set({visible:true})
  node('quest_pic').set({
   src:f.emblem==='portrait'?'assets/agent-139.webp':'assets/b-icon-quest.webp',
   x:2,y:-1,w:52,h:52,
  })
  node('quest_bg').set({
   visible:openVis,
   x:QUEST_LAYOUT.bgX,
   y:QUEST_LAYOUT.bgY,
   w:QUEST_LAYOUT.bgW,
   h:QUEST_LAYOUT.bgH,
  })
  show('quest_fx',true)
  show('quest_hint',f.hint&&openVis)
 }

 // Wrap ui.render so animated transforms (slide, checkmark pop, sweep, auto-collapse)
 // update right before pxui runs layoutAll() on every active frame with zero extra rAF loops.
 if(typeof ui.render==='function'&&!ui.__questHudRenderHook){
  const origRender=ui.render.bind(ui)
  ui.__questHudRenderHook=true
  ui.render=(beforeSubmit?:(missing:boolean)=>boolean)=>{
   if(lastState&&ui.isShown?.('home_quest')){
    const now=ui.platform?.now?.()??performance.now()
    applyNodes(tracker.sample(lastState,now))
   }
   return origRender(beforeSubmit)
  }
 }

 // Hook pxui's WebGL sprite renderer for custom translucent gradients, glowing rings,
 // circular Oba Genzo portrait clipping, light sweeps, and star sparkles.
 const prevDrawSprite=ui.platform?.drawSprite
 if(ui.platform&&!ui.platform.__questHudDrawHook){
  ui.platform.__questHudDrawHook=true
  const tex=(R:Batch,key:string,paint:()=>HTMLCanvasElement)=>R.region(key)||R.add(key,paint())

  ui.platform.drawSprite=(
   d:{id:string,src:string},R:Batch,sprite:Region,
   x0:number,y0:number,x1:number,y1:number,time:number,alpha:number,rect:any
  )=>{
   if(d.id==='home_quest_check'){
    const check=tex(R,'quest-objective-check',paintObjectiveCheck)
    R.quad(check,0,0,check.w,check.h,x0,y0,x1,y1,WHITE,alpha)
    return true
   }
   if(d.id==='home_quest_bg'){
    const f=frame
    if(f.expand<=0.01)return true
    const fullW=x1-x0,h=y1-y0
    const drawnW=fullW*(f.bannerWidth/QUEST_LAYOUT.bgW)
    if(drawnW<=1)return true
    const bx1=x0+drawnW
    const activeKind=f.tone==='claim'?'claim':f.tone==='short'?'short':'active'
    const quietTex=tex(R,'quest-bar-quiet',()=>paintBannerTexture('quiet'))
    const activeTex=tex(R,'quest-bar-'+activeKind,()=>paintBannerTexture(activeKind))
    const barAlpha=alpha*clamp(f.expand*1.45)

    // Cross-fade between quiet dark translucent bar (#012/#1079) and glowing cyan bar (#029/#593).
    if(f.aura<0.99){
     R.quad(quietTex,0,0,quietTex.w,quietTex.h,x0,y0,bx1,y1,WHITE,barAlpha*(1-f.aura))
    }
    if(f.aura>0.01){
     const pulse=f.reducedMotion?1:0.92+0.08*Math.sin(time*2.6)
     R.quad(activeTex,0,0,activeTex.w,activeTex.h,x0,y0,bx1,y1,WHITE,barAlpha*f.aura*pulse,0,1+0.18*f.flash)
    }

    // Horizontal cyan-white light sweep on task switch / completion / expand.
    if(f.flash>0.02&&!f.reducedMotion){
     const sweepTex=tex(R,'quest-bar-sweep',paintSweepTexture)
     const sw=Math.max(44,drawnW*0.48)
     const sx=x0-sw*0.6+(drawnW+sw*0.45)*f.sweep
     const cx0=Math.max(x0,sx),cx1=Math.min(bx1,sx+sw)
     if(cx1>cx0){
      const u0=((cx0-sx)/sw)*sweepTex.w,u1=((cx1-sx)/sw)*sweepTex.w
      R.quad(sweepTex,u0,0,u1,sweepTex.h,cx0,y0,cx1,y1,WHITE,alpha*f.flash*0.65)
     }
    }
    return true
   }

   if(d.id==='home_quest_speaker_disc'){
    const f=frame
    const cx=(x0+x1)*0.5,cy=(y0+y1)*0.5,rad=(x1-x0)*0.5
    // Outer radial cyan/gold/coral neon bloom when glowing (#390 / #029 / #593).
    if(f.aura>0.01){
     const haloKind=f.tone==='done'?'done':f.tone==='claim'?'claim':f.tone==='short'?'short':'active'
     const halo=tex(R,'quest-halo-'+haloKind,()=>paintHaloTexture(haloKind))
     const breathe=f.reducedMotion?1:0.98+0.055*Math.sin(time*2.7)
     const hr=rad*(1.12+0.12*f.flash)*breathe
     const ha=alpha*f.aura*(0.84+0.16*(f.reducedMotion?0.5:0.5+0.5*Math.sin(time*2.7)))
     R.quad(halo,0,0,halo.w,halo.h,cx-hr,cy-hr,cx+hr,cy+hr,WHITE,ha)
    }
    // Expanding flash ring burst on quest update / completion.
    if(f.flash>0.02&&!f.reducedMotion){
     const flashHalo=tex(R,'quest-halo-flash',()=>paintHaloTexture('flash'))
     const fr=rad*(0.92+0.42*f.sweep)
     R.quad(flashHalo,0,0,flashHalo.w,flashHalo.h,cx-fr,cy-fr,cx+fr,cy+fr,WHITE,alpha*f.flash*0.8)
    }
    // Dark circular medallion backdrop inside the ring.
    const disc=tex(R,'quest-disc-bg',paintDiscTexture)
    const dr=rad*0.84
    R.quad(disc,0,0,disc.w,disc.h,cx-dr,cy-dr,cx+dr,cy+dr,WHITE,alpha)
    return true
   }

   if(d.id==='home_quest_pic'){
    const f=frame
    const cx=(x0+x1)*0.5,cy=(y0+y1)*0.5,w=x1-x0,h=y1-y0,rad=Math.min(w,h)*0.5
    ensurePortrait()

    if(f.emblem==='portrait'){
     const avatar=portraitImage?tex(R,'quest-avatar-139',()=>paintCircularPortrait(portraitImage!)):null
     if(avatar){
      const ar=rad*1.13
      R.quad(avatar,0,0,avatar.w,avatar.h,cx-ar,cy-ar,cx+ar,cy+ar,WHITE,alpha,0,1+0.14*f.flash)
     }else{
      // Immediate fallback before circular portrait finishes first upload.
      const pad=rad*0.18
      R.quad(sprite,0,0,sprite.w,sprite.h,x0+pad,y0+pad,x1-pad,y1-pad,WHITE,alpha)
     }
    }else{
     // Scroll / clipboard emblem (late-game outdoor & Blackwall #2, matching #524/#593/#1335).
     const bob=f.reducedMotion||f.aura<=0.05?0:Math.sin(time*2.2)*rad*0.03
     const s=rad*0.97
     R.quad(sprite,0,0,sprite.w,sprite.h,cx-s,cy-s+bob,cx+s,cy+s+bob,WHITE,alpha,0,1+0.16*f.flash)
    }

    // Crisp foreground circular rim ring (glowing cyan when active, silver when quiet).
    const ringR=rad*1.14
    const quietRing=tex(R,'quest-ring-quiet',()=>paintRingTexture('quiet'))
    const ringKind=f.tone==='claim'?'claim':f.tone==='short'?'short':'active'
    const activeRing=tex(R,'quest-ring-'+ringKind,()=>paintRingTexture(ringKind))
    if(f.aura<0.99){
     R.quad(quietRing,0,0,quietRing.w,quietRing.h,cx-ringR,cy-ringR,cx+ringR,cy+ringR,WHITE,alpha*(1-f.aura))
    }
    if(f.aura>0.01){
     R.quad(activeRing,0,0,activeRing.w,activeRing.h,cx-ringR,cy-ringR,cx+ringR,cy+ringR,WHITE,alpha*f.aura,0,1+0.24*f.flash)
    }
    return true
   }

   if(d.id==='home_quest_fx'){
    const f=frame
    if(f.aura<=0.02&&f.burst<=0.01&&f.exitBurst<=0.01)return true
    const star=tex(R,'quest-star',paintStarTexture)
    const unit=(x1-x0)/268
    const badgeCx=x0+(QUEST_LAYOUT.badgeCx+6)*unit
    const badgeCy=y0+(QUEST_LAYOUT.badgeCy+11)*unit
    const badgeR=26*unit
    const sparkColor=f.tone==='done'?GREEN_SPARK:f.tone==='claim'?GOLD_SPARK:f.tone==='short'?CORAL_SPARK:CYAN_SPARK

    // Expanding radial shockwave ring on post-exploration scroll completion / emblem unlock (#521+ S7).
    if(f.exitBurst>0.01&&!f.reducedMotion){
     const wave=tex(R,'quest-shockwave',paintShockwaveTexture)
     const r=(24+24*easeOutCubic(f.exitBurst))*unit
     const a=(1-f.exitBurst)*0.92*alpha
     R.quad(wave,0,0,wave.w,wave.h,badgeCx-r,badgeCy-r,badgeCx+r,badgeCy+r,WHITE,a)
    }

    const drawStar=(px:number,py:number,sz:number,a:number,col:number[])=>{
     if(a<=0.02||sz<=0.5)return
     const hs=sz*0.5
     R.quad(star,0,0,star.w,star.h,px-hs,py-hs,px+hs,py+hs,col,a*alpha)
    }

    // 1. Floating star particles around the circular badge (always active when glowing,
    //    even in collapsed avatar-only state, matching #390!).
    if(f.aura>0.02){
     for(let i=0;i<BADGE_SPARKLES.length;i++){
      const p=BADGE_SPARKLES[i]
      const cycle=f.reducedMotion?0.45:(time*p.speed+p.phase)%1
      const fade=f.reducedMotion?0.65:Math.sin(cycle*Math.PI)
      const px=badgeCx+Math.cos(p.angle)*badgeR*p.radius+p.driftX*unit*cycle
      const py=badgeCy+Math.sin(p.angle)*badgeR*p.radius+p.driftY*unit*cycle
      const sz=p.size*unit*(0.65+0.45*fade)
      drawStar(px,py,sz,fade*0.92*f.aura,i%2===0?WHITE:sparkColor)
     }
    }

    // 2. Drifting star sparkles along the top/bottom luminous edges of the expanded banner (#029/#593/#594).
    if(f.aura>0.02&&f.expand>0.25){
     const bx=x0+(QUEST_LAYOUT.bgX+6)*unit
     const bw=f.bannerWidth*unit
     const halfH=15.5*unit
     const bandAlpha=f.aura*clamp((f.expand-0.25)/0.5)
     for(let i=0;i<BANNER_SPARKLES.length;i++){
      const p=BANNER_SPARKLES[i]
      const cycle=f.reducedMotion?0.5:(time*p.speed+p.phase)%1
      const fade=f.reducedMotion?0.55:Math.sin(cycle*Math.PI)
      const px=bx+bw*p.u+p.driftX*unit*cycle
      const py=badgeCy+halfH*p.v+p.driftY*unit*cycle
      const sz=p.size*unit*(0.6+0.45*fade)
      drawStar(px,py,sz,fade*0.86*bandAlpha,i%2===0?sparkColor:WHITE)
     }
    }

    // 3. Radial sparkle burst on completion checkmark, progress increment, or task switch.
    if(f.burst>0.01&&!f.reducedMotion){
     const t=f.burst
     const env=Math.sin(t*Math.PI)
     const ox=x0+(f.burstOriginX+6)*unit
     const oy=badgeCy
     for(let i=0;i<BURST_DIRECTIONS.length;i++){
      const [dx,dy]=BURST_DIRECTIONS[i]
      const dist=(10+26*easeOutCubic(t))*unit*(0.8+0.25*(i%3))
      const sz=(9.5-3.5*t)*unit
      drawStar(ox+dx*dist,oy+dy*dist,sz,env*0.95,i%2===0?WHITE:sparkColor)
     }
    }
    return true
   }

   return prevDrawSprite?prevDrawSprite(d,R,sprite,x0,y0,x1,y1,time,alpha,rect):false
  }
 }

 return {
  tracker,
  update(s:State,row:TaskBannerItem,now=ui.platform?.now?.()??performance.now()){
   lastState=s
   applyNodes(tracker.sync(s,row,now))
  },
  tapBook(s:State,now=ui.platform?.now?.()??performance.now()){
   const res=tracker.tapBook(s,now)
   applyNodes(tracker.sample(s,now))
   if(res.action)act(res.action)
  },
  tapAction(s:State,now=ui.platform?.now?.()??performance.now()){
   const action=tracker.tapAction(s,now)
   applyNodes(tracker.sample(s,now))
   if(action)act(action)
  },
 }
}
