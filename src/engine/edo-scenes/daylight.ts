import * as T from 'three'
import {shadowLimit} from '../frame-budget'

// Shared by the opening, free play and the district stories. Dusk gets its
// own key colour without changing the sky / bounce balance of the cast.
export function daylight(scene:T.Scene,resolution:number){
 resolution=Math.min(resolution,shadowLimit)
 const sun=new T.DirectionalLight(0xffe9ce,2.48),rim=new T.DirectionalLight(0xc1d6e1,.52)
 const sky=new T.HemisphereLight(0xd7e2ea,0x9dabb4,1.56)
 sun.shadow.mapSize.set(resolution,resolution);sun.castShadow=true
 rim.position.set(1,.45,-1)
 scene.add(sun,sun.target,rim,sky)
 return {sun,rim,sky}
}
