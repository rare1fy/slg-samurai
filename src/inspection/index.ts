import {inspect,type Exercise} from './host'
import type {Stage} from './types'
import {wash} from './wash'
import {marks} from './marks'
import {range} from './range'
import {wanted} from './wanted'
import {prints} from './prints'
import {bandage} from './bandage'

export const exercises={
 wash:{title:'冲洗泥污',create:wash},
 aya:{title:'核对悬赏令',create:wanted},
 marks:{title:'比对劫案弹痕',create:marks},
 range:{title:'关口绫试骑射',create:range},
 left:{title:'包扎左床伤员',create:bandage},
 right:{title:'包扎右床伤员',create:(stage:Stage)=>bandage(stage,true)},
 wolf:{title:'官银劫案画像',create:(stage:Stage)=>wanted(stage,true)},
 prints:{title:'比对庄门指纹',create:prints}
} satisfies Record<string,Pick<Exercise,'title'|'create'>>

export type Inspection=keyof typeof exercises
export function examine(host:HTMLElement,id:Inspection,complete:()=>void,leave?:()=>void){
 inspect(host,{id,...exercises[id]},complete,leave)
}
