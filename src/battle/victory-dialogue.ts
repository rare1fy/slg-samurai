import {scenes} from '../story.ts'
import {prepareVoice,speak,stopVoice,voicePending} from '../voice.ts'

// The town skips scene 33 because these three lines belong on the field.
// The automatic reading windows follow capture 225647, not the voice length.
const farmSeconds=[8.1,8.8,9]
export const fieldLettersPerSecond=13
export const farmLines=[
 [141,'景久',scenes[33].lines[0][1]],
 [138,'重信',scenes[33].lines[1][1]],
 [139,'源藏',scenes[33].lines[2][1]]
] as const

export function victoryDialogue(farm:boolean,index:number,text:string){
 const cue=farm?'33_'+index:undefined
 const delay=farm?farmSeconds[index]:Infinity
 const typed=Math.max(.32,(text.length-1)/fieldLettersPerSecond)
 let requested=false
 if(cue){
  speak('story',cue)
  if(index+1<farmLines.length)prepareVoice('story','33_'+(index+1))
 }
 // The defeated heir waits for a tap (#094). His jail recording belongs
 // to #101. A tap during a voiced farm line waits for its actual ending.
 function ready(time:number){return time>=typed&&(!cue||!voicePending('story',cue))}
 return {
  ready,
  request(){requested=true},
  advance(time:number){return (requested||time>=delay)&&ready(time)},
  close(){if(cue)stopVoice('story')}
 }
}
