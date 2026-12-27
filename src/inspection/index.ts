import {inspect,type Exercise} from './host'
import type {Stage} from './types'
import {wash} from './wash'
import {marks} from './marks'
import {range} from './range'
import {wanted,custody} from './wanted'
import {writ,report} from './docket'
import {exhibits} from './exhibits'
import {prints} from './prints'

export const exercises={
 writ:{title:'悬赏卷',create:writ},
 report:{title:'火铳验痕录',create:report},
 cuffs:{title:'收押',create:custody},
 wash:{title:'冲洗泥污',create:wash},
 aya:{title:'核对悬赏令',create:wanted},
 marks:{title:'比对劫案弹痕',create:marks},
 range:{title:'关口绫试骑射',create:range},
 scroll:{title:'查验案卷',create:(s:Stage)=>exhibits(s)},
 dust:{title:'拓取指痕',create:(s:Stage)=>exhibits(s,true)},
 wolf:{title:'官银劫案画像',create:(stage:Stage)=>wanted(stage,true)},
 prints:{title:'比对庄门指纹',create:prints}
} satisfies Record<string,Pick<Exercise,'title'|'create'>>

export type Inspection=keyof typeof exercises
export function examine(host:HTMLElement,id:Inspection,complete:()=>void,leave?:()=>void){
 inspect(host,{id,...exercises[id]},complete,leave)
}
