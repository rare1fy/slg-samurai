import type {Point} from './design.ts'

// The clerk sits on the east side. Visitors enter from the south and
// approach the low stool on the west. These are world units, as in land.ts.
export const tableX=2.12
export const rows=[1.58,-1.58]
export const clerkX=tableX+1.13,guestX=tableX-1.08
export const recordSeat:Point=[clerkX,rows[0]]
export const officeEntry:Point=[.43,7.58]
export const hirePad=(i:number):Point=>[-1.84,rows[i]]
export const officeStart:Point=[0,-.18]
export const interviewSeconds=5
export const guestTravel=[1.92,2.75]
export function officeGround(z:number){
 const smooth=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)}
 return .052-.208*smooth((z-6.2)/.97)+.14*smooth((-z-1.27)/.31)
}
const left=tableX-1.06,right=tableX+1.06,edge=3.36
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const clear=(x:number,z:number,opened:boolean)=>{
 if(z>6.15&&Math.abs(x)>1.78)return false
 if(z< -1.08&&x>4.88&&x<7.79&&z> -3.51)return false
 return !opened||x<=left||x>=right||Math.abs(z)>=edge
}

// Use a shared footprint for movement and the guide dots. The gap between
// the two writing surfaces is too narrow for a person.
export function walkOffice(pos:Point,dx:number,dz:number,opened:boolean){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.075))
 for(let i=0;i<n;i++){
  const x=clamp(pos[0]+dx/n,-8.45,8.45),z=clamp(pos[1]+dz/n,-4.42,7.97)
  if(clear(x,pos[1],opened))pos[0]=x
  if(clear(pos[0],z,opened))pos[1]=z
 }
}

export function officeRoute(p:Point,at:Point):Point[]{
 const [x,z]=p
 if(x<=left&&at[0]<=left||x>=right&&at[0]>=right)return [p,at]
 // Walk around the nearer end of the desks. Cut away the first corner
 // once the player has moved into the open strip.
 const north=z< -edge||Math.abs(z)<edge&&z+at[1]<0,side=at[0]>=tableX?1:-1
 const turn=north?-edge-.37:edge+.37
 const near=tableX-1.43*side,far=tableX+1.43*side
 const path=[p]
 if(Math.abs(z)<edge)path.push([near,turn])
 if(side*(x-far)<0)path.push([far,turn])
 path.push(at)
 return path
}
