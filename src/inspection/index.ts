import {inspect,type Exercise} from './host'
import type {Stage} from './types'
import {wash} from './wash'
import {marks} from './marks'
import {range} from './range'
import {wanted,custody} from './wanted'
import {writ,report} from './docket'
import {exhibits,type ExhibitSave} from './exhibits'
import {prints} from './prints'
import {exerciseTitles} from './profile'

export type Inspection=keyof typeof exerciseTitles
const create:Record<Inspection,Exercise['create']>={
 writ,
 report,
 cuffs:custody,
 wash,
 aya:wanted,
 marks,
 range,
 scroll:(s:Stage)=>exhibits(s),
 dust:(s:Stage)=>exhibits(s,true),
 wolf:(stage:Stage)=>wanted(stage,true),
 prints
}
export const exercises=Object.fromEntries((Object.keys(exerciseTitles) as Inspection[]).map(id=>
 [id,{title:exerciseTitles[id],create:create[id]}]
)) as Record<Inspection,Pick<Exercise,'title'|'create'>>

export function examine(host:HTMLElement,id:Inspection,complete:()=>void,leave?:()=>void,display?:Stage['display']){
 inspect(host,{id,...exercises[id]},complete,leave,display)
}

export function inspectWolfFile(host:HTMLElement,id:'scroll'|'dust',saved:ExhibitSave,complete:()=>void){
 inspect(host,{id,title:exercises[id].title,create:stage=>exhibits(stage,id==='dust',saved)},complete)
}
