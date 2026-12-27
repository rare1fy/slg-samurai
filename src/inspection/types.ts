import type * as T from 'three'
import type {MineDisplay} from '../pxui/mine'

export type Stage={
 host:HTMLElement
 display?:MineDisplay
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
 renderInset?:(renderer:T.WebGLRenderer)=>void
 pointer:(action:'down'|'move'|'up'|'cancel',x:number,y:number)=>void
 dispose?:()=>void
}
