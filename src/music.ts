import {musicOutput} from './foley.ts'

// Match the nine full loops at about -33 LUFS (+3 dB over the prior -36 LUFS
// mix). The two close-up chase cues sit lower; 03 also plays during travel
// outside the opening. Keep S01-S03 short stings at their original levels.
const levels:Record<string,number>={
 '01':.137,'02':.147,'03':.161,'04':.11,'05':.127,'06':.133,'07':.127,'08':.131,'09':.123,
 S01:.092,S02:.084,S03:.082
}
const chaseLevels:Record<string,number>={'02':.061,'03':.071}
type Track={
 id:string,el:HTMLAudioElement,once:boolean,gain:number,
 ready:boolean,attempt:number,started:boolean,output?:ReturnType<typeof musicOutput>
}
const smooth=(v:number)=>v*v*(3-2*v)

// At most two decoders live at once. The old loop stays audible while the
// next one loads, including when its first play needs a user gesture.
export function musicDeck(clip:(id:string)=>string,release:(el:HTMLAudioElement)=>void){
 let current:Track|undefined,previous:Track|undefined
 let goal='',phrase='',offset=0,blend=0,duck=1,spoken=false,paused=false,blocked=false
 let mix=levels
 let last=0,failed=''
 // The browser renders the full curve even if the next animation frame
 // is delayed. Use the same normalized position for reversals and fallback.
 let ramp:{track:Track,start:number,from:number,rate:number,back?:number}|undefined
 function schedule(t:Track,from:number,end:number,seconds:number,at?:number){
  const o=t.output
  if(!o)return
  const now=at??o.clock.currentTime
  o.gain.cancelScheduledValues(now)
  o.gain.setValueAtTime(smooth(from),now)
  if(from===end)return
  for(let i=1;i<=24;i++){
   const u=i/24
   o.gain.linearRampToValueAtTime(smooth(from+(end-from)*u),now+seconds*u)
  }
 }
 function advance(t:Track,dt:number,rate:number){
  if(!t.output){blend=Math.max(0,Math.min(1,blend+dt*rate));return}
  const now=t.output.clock.currentTime
  if(ramp?.track!==t||ramp.rate!==rate){
   const end=rate<0?0:1,seconds=Math.abs((end-blend)/rate)
   ramp={track:t,start:now,from:blend,rate}
   schedule(t,blend,end,seconds)
   if(previous)schedule(previous,1-blend,1-end,seconds)
   // Arm both sides of the reward outro while the audio thread is free.
   // The reward screen can rebuild the map during the last half-second.
   const left=t.el.duration-t.el.currentTime
   if(t.once&&phrase===t.id&&previous?.output&&previous.id===goal&&
      Number.isFinite(left)&&left>seconds+.65){
    ramp.back=now+left-.60
    schedule(t,1,0,.54,ramp.back)
    schedule(previous,0,1,.54,ramp.back)
   }
  }
  blend=ramp.back!==undefined&&now>=ramp.back
   ?Math.max(0,1-(now-ramp.back)/.54)
   :Math.max(0,Math.min(1,ramp.from+(now-ramp.start)*rate))
 }
 function level(t:Track,amount:number){
  const v=t.gain*duck
  if(t.output){
   if(t.output.trim.value!==Math.fround(v))t.output.trim.value=v
  }else if(t.el.volume!==v*amount)t.el.volume=v*amount
 }
 function dispose(t?:Track){
  if(!t)return
  ++t.attempt
  const a=t.el
  a.onended=a.onerror=a.onplaying=a.onloadedmetadata=null
  if(ramp?.track===t)ramp=undefined
  if(t.output)t.output.trim.value=0
  else level(t,0)
  a.pause()
  t.output?.dispose()
  release(a)
 }
 function finish(t:Track){
  if(t!==current)return
  if(t.once)phrase=''
  else if(t.id===goal)failed=t.id
  if(ramp?.track===t&&ramp.back!==undefined&&t.output)
   blend=Math.max(0,Math.min(1,1-(t.output.clock.currentTime-ramp.back)/.54))
  dispose(t)
  current=previous;previous=undefined
  blend=current?1-blend:0
  blocked=false
  reconcile()
 }
 function play(t:Track){
  if(t.started||paused||t!==current)return
  const attempt=++t.attempt
  t.started=true
  t.el.onplaying=()=>{
   if(t===current&&attempt===t.attempt)t.ready=true
  }
  t.el.play().catch(error=>{
   if(t!==current||attempt!==t.attempt)return
   if(error.name==='NotAllowedError'){
    t.started=false
    blocked=true
   }else finish(t)
  })
 }
 function begin(id:string){
  const url=clip(id)
  if(!url){if(phrase)phrase='';else failed=id;return}
  const el=new Audio()
  const t:Track={id,el,once:!!phrase,gain:mix[id]??levels[id]??.05,ready:false,started:false,attempt:0}
  el.dataset.track=id
  el.loop=!t.once
  el.volume=0
  try{t.output=musicOutput(el)}catch{}
  if(t.output){
   level(t,0)
   el.volume=1
  }else if(el.volume!==0){
   if(phrase)phrase='';else failed=id
   if(url.startsWith('blob:'))URL.revokeObjectURL(url)
   return
  }
  if(!t.once&&offset){
   const at=offset
   offset=0
   el.onloadedmetadata=()=>{
    if(t===current&&at<el.duration)el.currentTime=at
    el.onloadedmetadata=null
   }
  }
  el.onerror=()=>finish(t)
  if(t.once)el.onended=()=>finish(t)
  ramp=undefined
  previous=current
  current=t
  blend=0
  blocked=false
  el.src=url
  play(t)
 }
 function reconcile(){
  if(paused||typeof Audio==='undefined')return
  const next=phrase||goal
  if(current?.id===next||next&&failed===next)return
  if(previous?.id===next){
   offset=0
   // Reversing a transition should not seek either source back to zero.
   if(current?.ready&&blend>0){
    const old=previous
    ramp=undefined
    previous=current;current=old;blend=1-blend
   }else{
    dispose(current);current=previous;previous=undefined;blend=1
   }
   blocked=false
   return
  }
  if(current&&(!current.ready||blend===0)){
   dispose(current);current=previous;previous=undefined;blend=current?1:0
   blocked=false
  }
  // A third destination supersedes all queued requests. Finish the short
  // remaining overlap before allocating another player.
  // Finish a partial fade-in before turning that source into the outgoing
  // track. Otherwise the first scene change jumps straight to full level.
  if(previous||!next||current&&blend<1)return
  begin(next)
 }
 function score(id:string,chase=false){
  const profile=chase?chaseLevels:levels
  if(goal===id&&profile===mix)return
  mix=profile
  // An in-flight crossfade can reverse without recreating either player.
  for(const t of [current,previous])if(t&&t.id===id)t.gain=mix[id]??levels[id]??.05
  goal=id
  failed=''
  offset=0
  if(phrase)phrase=''
  reconcile()
 }
 function playPhrase(id:string){
  if(phrase===id)return
  if(current&&!current.once&&current.id===goal)offset=current.el.currentTime
  phrase=id
  reconcile()
 }
 function cancelPhrase(){
  if(!phrase)return
  phrase='';offset=0
  // The route supplies its own target synchronously on this frame.
 }
 function frame(now:number){
  const dt=Math.min(.08,Math.max(0,(now-last)*.001))
  last=now
  const target=spoken?.46:1
  duck+=(target-duck)*(1-Math.exp(-dt/(spoken?.065:.42)))
  if(paused)return
  const t=current
  if(!t)return
  const next=phrase||goal
  if(!next&&!previous){
   advance(t,dt,-1/.55)
   level(t,smooth(blend))
   if(!blend){dispose(t);current=undefined}
   return
  }
  if(t.ready){
   const switching=next!==t.id
   const seconds=switching?.22:t.once?.36:previous?.once?.58:previous?1.25:.78
   advance(t,dt,1/seconds)
  }
  const amount=smooth(blend)
  level(t,amount)
  if(previous){
   // The two gain weights always sum to one, including while ducked.
   level(previous,1-amount)
   // During a short reward keep the same underlying loop at zero gain.
   // Reopening and seeking a cold stream can consume the whole outro.
   if(blend===1&&!(t.once&&phrase===t.id&&previous.id===goal)){
    dispose(previous);previous=undefined
   }
  }
  if(t.once&&phrase===t.id&&t.ready&&ramp?.back===undefined&&t.el.duration>0&&t.el.duration-t.el.currentTime<.53){
   // Start the underlying loop before the reward sting runs out of signal.
   phrase=''
  }
  if(current?.id!==(phrase||goal)&&(!previous||previous.id===(phrase||goal)))reconcile()
 }
 function suspend(mute=false){
  paused=true
  blocked=false
  if(current&&!current.once&&current.id===goal)offset=current.el.currentTime
  if(mute)offset=0
  phrase=''
  dispose(previous);dispose(current)
  previous=current=undefined
 }
 function restore(){
  if(!paused)return
  paused=false
  failed=''
  reconcile()
 }
 return {score,playPhrase,cancelPhrase,frame,suspend,restore,
  duck(on:boolean){spoken=on},
  unlock(){if(blocked&&current){blocked=false;play(current)}}
 }
}
