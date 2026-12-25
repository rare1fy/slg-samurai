// All distances here are in cart space. The horse faces +Z, the hinged
// gate opens towards -Z, and the outer end of the ramp is on the street.
export const deck=.931,lip=1.785,run=1.62,road=.051,wait=3.93
export const rampTilt=Math.atan2(deck-road,run)
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
function smooth(a:number,b:number,t:number){
 const u=clamp((t-a)/(b-a))
 return u*u*(3-2*u)
}
export function surface(z:number){
 return deck-(deck-road)*clamp((-z-lip)/run)
}
export function transfer(u:number,enter:boolean){
 // First clear the door sweep, then extend the board. Keep the wrists and
 // shoulder line inside the centre of the aperture until both feet clear it.
 const t=clamp(u),open=smooth(0,.17,t)-smooth(.84,1,t)
 const ramp=smooth(.09,.24,t)-smooth(.76,.91,t)
 const k=clamp((t-.19)/.62)
 const along=k<.1?k*k/.18:k>.9?1-(1-k)**2/.18:(k-.05)/.9
 const f=enter?along:1-along
 const z=-wait+f*(wait-.09),y=surface(z)
 const crouch=smooth(-2.94,-2.23,z),sit=smooth(-1.14,-.09,z)
 const yaw=enter?0:Math.PI*smooth(.01,.19,t)
 return {z,y,yaw,crouch,sit,open,ramp,stride:Math.min(1,k*10,(1-k)*10),travel:along*(wait-.09)}
}
export type Transfer=ReturnType<typeof transfer>
export function worldStep(x:number,z:number,yaw:number,side:number,forward:number):[number,number]{
 return [x+Math.cos(yaw)*side+Math.sin(yaw)*forward,z-Math.sin(yaw)*side+Math.cos(yaw)*forward]
}
