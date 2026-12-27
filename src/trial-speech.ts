import type {MineDisplay} from './pxui/mine'
import {trialLines,type TrialLine} from './trial-lines'
import {speak,stopVoice,voicePending} from './voice'

// One pxui tap belongs to exactly one line. Let a tap during the spoken
// take wait for its natural ending. Nothing here advances the scene clock.
export function trialSpeech(host:HTMLElement,display:MineDisplay,id:TrialLine){
 let elapsed=0,requested=false,disposed=false,ready=false
 const advance=()=>{if(elapsed>.24)requested=true}
 host.dataset.line=id
 host.dataset.ready='no'
 speak('trial',id)
 return {
  id,actor:trialLines[id].actor,advance,
  get elapsed(){return elapsed},
  get speaking(){return !ready},
  draw(dt:number){
   elapsed+=dt
   ready=elapsed>.38&&!voicePending('trial',id)
   host.dataset.ready=ready?'yes':'no'
   const letters=ready||requested?undefined:1+Math.floor(elapsed*23)
   display({page:'hearing',line:id,next:ready,letters},action=>{if(action==='next')advance()})
   return requested&&ready
  },
  dispose(){
   if(disposed)return
   disposed=true
   stopVoice('trial')
   display(null)
   delete host.dataset.line;delete host.dataset.ready
  }
 }
}
