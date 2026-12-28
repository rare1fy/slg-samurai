import {mouthLevels} from '../art/edo-cast/voice-levels.js'
import {legacySiegeTake} from './siege-lines.ts'

// The timeline can continue during buffering or after playback. Only the
// audio clock can locate a breath, an internal pause or the end of a take.
type Clock={time:number,playing:boolean}
const levels:Record<string,string>=mouthLevels
export function aperture(cue:string,clock:Clock|null|undefined){
 const curve=levels[cue]??(legacySiegeTake[cue]?levels[legacySiegeTake[cue]]:undefined)
 if(!curve||!clock)return undefined
 if(!clock.playing||!Number.isFinite(clock.time)||clock.time<0)return 0
 const frame=clock.time*30
 const i=Math.floor(frame)
 if(i>=curve.length)return 0
 const a=parseInt(curve[i],16),b=parseInt(curve[i+1]||'0',16)
 return (a+(b-a)*(frame-i))/15
}
