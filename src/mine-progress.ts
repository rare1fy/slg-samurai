import type {CaseState} from './judgment.ts'
import {firstChapterStop} from './first-chapter.ts'

const checkpoints={
 scout:['tasks','gifts','meeting','attack','lineup','battle'],
 fight:['battle','formation'],
 repair:['cart','jail','chapter','rebuildPlan','town','wreck','build'],
 recruit:['miner','desk','hire','card'],assign:['dispatch','farm','slots'],
 collect:['assigned','produce','loot']
} as const
export type MineStop=(typeof checkpoints)[keyof typeof checkpoints][number]
export type MineBeat=Exclude<MineStop,'formation'>|'return'|'receipt'|'end'
export const mineBuildSeconds=5.23

function valid(t:CaseState,stop:string):stop is MineStop{
 const list:readonly string[]|undefined=checkpoints[t.phase as keyof typeof checkpoints]
 return !t.done&&!!list?.includes(stop)&&
  (t.phase!=='scout'||t.chapterPaid||stop==='tasks'||stop==='gifts')
}
export function savedMineStop(t:CaseState){
 return t.mineStop&&valid(t,t.mineStop)?t.mineStop:undefined
}
export function resumeMine(t:CaseState):MineBeat|'formation'{
 const saved=savedMineStop(t)
 if(t.phase==='scout'&&(!saved||saved==='tasks'||saved==='gifts'))return firstChapterStop(t)
 if(saved)return saved
 // Older saves may carry a checkpoint from before a phase change.
 switch(t.phase){
  case 'fight':return 'battle'
  case 'repair':return 'cart'
  case 'recruit':return 'desk'
  case 'assign':return 'farm'
  case 'collect':return 'loot'
  default:return 'end'
 }
}
export function mineElapsed(t:CaseState){
 return savedMineStop(t)==='build'&&Number.isFinite(t.mineElapsed)?
  Math.max(0,Math.min(mineBuildSeconds,t.mineElapsed!)):0
}
export function mineLine(t:CaseState,count:number){
 const stop=savedMineStop(t),i=t.mineLine??0
 return (stop==='meeting'||stop==='jail')&&Number.isSafeInteger(i)&&i>0&&i<count?i:0
}
// A confirmed tap belongs to the destination even if the fade is interrupted.
// The worker receipt itself is automatic and leads to a separate card tap.
export function rememberMine(t:CaseState,beat:MineBeat|'formation',line=0,elapsed=0){
 const stop=beat==='receipt'?'card':beat
 if(!valid(t,stop))return false
 const index=(stop==='meeting'||stop==='jail')&&line>0?line:undefined
 const age=stop==='build'?elapsed:undefined
 if(t.mineStop===stop&&t.mineLine===index&&t.mineElapsed===age)return false
 t.mineStop=stop
 if(index===undefined)delete t.mineLine
 else t.mineLine=index
 if(age===undefined)delete t.mineElapsed
 else t.mineElapsed=age
 return true
}
