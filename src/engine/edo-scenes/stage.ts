import type {Group} from 'three'
export type Vec = [number,number,number]
export type Cast = 'hero'|'guard'|'bandit'|'worker'|'elder'|'prisoner'|'archer'|'captain'
export type Actor = (parent:Group, role:Cast, x:number, y:number, z:number, yaw?:number)=>Group
// Degrees. The orbit goes from +Z towards +X. Orthographic widths are horizontal.
// A perspective shot specifies both its vertical FOV and its slant distance.
export interface Shot {
 name:string
 at:Vec
 pitch:number
 yaw:number
 roll?:number
 lockWidth?:boolean
 width:number
 fov?:number
 distance?:number
 time?:number
}
export interface Stage {
 shots:Shot[]
 duration?:number
 select?:(index:number)=>void
 frame?:(t:number)=>Shot|void
 sky?:number
 fog?:[number,number]
 light?:Vec
 shadow?:number
}
export type Builder = (root:Group, actor:Actor)=>Stage
