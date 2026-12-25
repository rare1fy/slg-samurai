import type {State} from './game.ts'
import type {Beat} from './land.ts'

// land.ts populates this route using the map coordinates. Campaign actions
// read the same route without importing the module that builds it.
export const beats:Beat[]=[]
export function current(s:State){return s.land?.active?beats[s.land.cursor]:undefined}
