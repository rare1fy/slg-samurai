import type {State} from './game.ts'
import type {Beat} from './land.ts'

// land.ts populates this route using the map coordinates. Campaign actions
// read the same route without importing the module that builds it.
export const beats:Beat[]=[]
// An unfinished plot in the guided route shows the hammer on the ground.
// Upgrades always open the building's action wheel first.
export function guidedSite(b?:Beat){
 return !!b&&b.kind==='build'&&(b.id>=49&&b.id<=51||b.id===79||b.id>=84&&b.id<=88||b.id===107)
}
export function festivalEntry(b?:Beat){return b?.kind==='letter'&&b.actor===144&&b.index===undefined}
// These visits stop at the office gate. The third workshop opening (89)
// cuts straight to the hiring desk and intentionally has no town prompt.
export function directedOffice(b?:Beat){
 return b?.id===52||b?.id===58||b?.id===74||b?.id===93||b?.id===110||b?.scene==='rescue'
}
// The rider holds the first reclaimed plot until the exploration task is tapped.
export function towerDeparture(b?:Beat){return b?.kind==='explore'&&b.index===2}
export function current(s:State){return s.land?.active?beats[s.land.cursor]:undefined}
