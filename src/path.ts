import type {Point} from './design.ts'
import {distance} from './design.ts'

// Walkable floor after allowing for the radius of the character. Successive halls
// are separated by gates. Route the escort and the player through the same doors.
const limits=[
 [-28, -21.82,-7.38,7.38],[-21.82,-19.62,-1.11,1.11],
 [-19.62,-13.02,-1.18,1.48],[-13.02,-8.76,-8.55,8.55],
 [-8.76,8.77,-1.39,1.39],[8.77,11.93,-8.58,2.04],
 [11.93,14.94,-3.39,8.64],[14.94,17.37,-8.64,8.64],
 [17.37,22.18,-8.64,4.05]
]
const between=(x:number,l:number,r:number)=>Math.min(r,Math.max(l,x))
export function floor(x:number,z:number,powered=true):Point{
 z=between(z,powered?-28:-19.54,22.18)
 const [,,l,r]=limits.find(a=>z>=a[0]&&z<=a[1])!
 return [between(x,l,r),z]
}
function direct(a:Point,b:Point){
 for(let i=1;i<30;i++){
  const x=a[0]+(b[0]-a[0])*i/30,z=a[1]+(b[1]-a[1])*i/30
  if(Math.abs(floor(x,z)[0]-x)>.001)return false
 }
 return true
}
export function walkRoute(a:Point,b:Point):Point[]{
 if(direct(a,b))return [a,b]
 const corners:Point[]=[a,[0,a[1]],[0,b[1]],b],result:Point[]=[a]
 for(let i=1;i<corners.length;i++){
  if(i<corners.length-1&&direct(result[result.length-1],b))break
  if(i<corners.length-1&&distance(result[result.length-1],corners[i])>.01)result.push(corners[i])
 }
 return [...result,b]
}
export function slide(pos:Point,dx:number,dz:number,powered:boolean){
 const x=floor(pos[0]+dx,pos[1],powered)[0],z=pos[1]+dz
 const point=floor(x,z,powered)
 pos[0]=x
 if(Math.abs(x-point[0])<.01)pos[1]=point[1]
}
