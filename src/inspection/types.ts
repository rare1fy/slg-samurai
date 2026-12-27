import type * as T from 'three'

export type Stage={
 host:HTMLElement
 root:T.Group
 camera:T.PerspectiveCamera
 scene:T.Scene
 progress:(done:number,total:number)=>void
 hint:(text:string)=>void
 finish:(result:string)=>void
}

// Coordinates are fractions of the actual canvas, measured from the top left.
export type Activity={
 frame:(dt:number,time:number)=>void
 pointer:(action:'down'|'move'|'up'|'cancel',x:number,y:number)=>void
 dispose?:()=>void
}
