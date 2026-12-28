import type {Point} from './design.ts'
import type {State} from './game.ts'
import {floor,slidePlayer,slideHall} from './path.ts'
import {posts,story} from './design.ts'
import {wingTask} from './wings.ts'
import {current} from './landRoute.ts'
import {dojoOpen,walkDojo} from './dojo.ts'
import {walkWard} from './station.ts'
import {tableX,recordSeat} from './report-office.ts'

// Room saves, actors, payment pads and effects keep their original coordinates.
// Only the walkable floor and its camera use the station's world coordinates.
export const mainGate:Point=[...posts.gate.gate]
const practice:Point=[18.95,-14.86]
export const practiceOpen=(s:State)=>!s.land&&s.step>=story.length
export const insidePractice=(p:Point)=>p[0]>9.39&&p[1]<-8.76
const dojo:Point=[-13.093,6.01],office:Point=[-13.093,15.40],clinic:Point=[34.7,-15.09],report:Point=[31.6,-14.78]
// The first report is filed beside the injured pair, before the clinic
// is built. Later reports are received at the office desks.
export function stationFrame(s:State){
 const l=s.land
 if(l?.hall==='office'&&(current(s)?.id===64||current(s)?.id===102||l.commendationUse==='heir'))return 'report'
 return l?.hall
}
export function stationOrigin(hall?:string):Point{
 return hall==='practice'?[...practice]:hall==='dojo'?[...dojo]:hall==='office'?[...office]:hall==='clinic'?[...clinic]:hall==='report'?[...report]:[0,0]
}
export function toStation(p:Point,hall?:string):Point{
 const [x,z]=stationOrigin(hall)
 return [p[0]+x,p[1]+z]
}
export function fromStation(p:Point,hall?:string):Point{
 const [x,z]=stationOrigin(hall)
 return [p[0]-x,p[1]-z]
}

// A short cross-passage is on the old side of the expansion shutter.
export function atFirstShutter(s:State){
 return s.scene==='room'&&s.land?.hall==='east'&&!s.land.done.includes(44)
}
function lobby(x:number,z:number,desks:boolean){
 if(z<8.28||x< -21.72)return false
 // Both south doors lead out to the same apron.
 if(z>23.72)return z<=30.68&&x<=8.64&&(z>24.64||Math.abs(x)<1.85||Math.abs(x-office[0])<1.46)
 if(z>22.18)return x<=3.92
 if(x> -3.31)return false
 // Keep the release table and the employment counter clear. Their pads
 // are on the east face and can also be approached from the west aisle.
 if(z>=11.93&&z<15.58&&x> -6.72)return false
 if(z>=15.58&&z<18.07&&x> -6.46&&x< -4.91)return false
 const u=x-office[0],v=z-office[1]
 if(desks&&Math.abs(u-tableX)<1.27&&Math.abs(v)<3.36){
  // The magistrate has to leave the stool along the clerk's side.
  return u>=recordSeat[0]-.06
 }
 return true
}

/** Sweep the held stick across seams without changing the current task,
 * entering a scene or discarding any of the previous pad's payment. */
export function walkStation(s:State,p:Point,dx:number,dz:number):void{
 if(!s.land){
  if(!practiceOpen(s)||Math.min(p[1],p[1]+dz)>-7||Math.max(p[0],p[0]+dx)<8){slidePlayer(p,dx,dz,s.step>=12);return}
  // Free-play saves use one workshop. Its west opening meets the same
  // cross-passage used by the story's east block.
  const q=wingTask(s.wings)
  const obstacles:[number,number,number][]=q&&(q.kind==='hire'||s.wings.rooms[q.wing].staff)?[[1.47,3.17,.85]]:[]
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.04))
  for(let i=0;i<n;i++){
   const x=p[0]+dx/n,z=p[1]+dz/n
   if(x>8.55&&x<10.75){
    // Leave shoulder clearance at the two existing posts. Allow an old
    // save against the wall to step back into the room.
    if(Math.abs(p[1]+10.86)<=.86){
     p[0]=x
     if(Math.abs(z+10.86)<=.86)p[1]=z
    }else if(p[0]>=10.4&&dx>0)p[0]=x
    else if(p[0]<=8.55)slidePlayer(p,0,dz/n,true)
   }else if(x<=8.55)slidePlayer(p,dx/n,dz/n,true)
   else{
    const a=fromStation(p,'practice')
    slideHall(a,dx/n,dz/n,obstacles,true)
    ;[p[0],p[1]]=toStation(a,'practice')
   }
  }
  return
 }
 const done=s.land.done,open=dojoOpen(s,0),desks=done.includes(59)
 const active=s.scene==='room'?s.land.hall:undefined
 // The old west wall remains until the site is being built. Merely having
 // the previous room's name in a town or corridor save cannot open a wall.
 const west=desks||active==='office'||active==='dojo'
 const annex=done.includes(44)||done.includes(93)
 const ward=done.includes(102),beat=current(s),id=beat?.id,emergency=id===103||id===356
 // The report and the construction pad sit in front of the shutters.
 // Walking to either must be possible before paying for the ward itself.
 const passage=ward||active==='clinic'||id===102||id===64&&beat?.hall==='office'
 const can=(x:number,z:number)=>{
  if(x< -9.213&&z<8.28){
   if(!west||!open)return false
   if(z>dojo[1]+1.42)return Math.abs(x-dojo[0])<=1.15
   // Let the room's existing collision rules, locked bays and rack
   // decide the step. Never let its legacy spawn repair relocate the player.
   const at=fromStation(p,'dojo')
   walkDojo(at,x-p[0],z-p[1],s)
   return Math.abs(at[0]+dojo[0]-x)<1e-6&&Math.abs(at[1]+dojo[1]-z)<1e-6
  }
  if(z< -4&&x>8.55){
   if(x<=9.18)return z>=-13.01&&z<=-8.76
   if(!annex)return atFirstShutter(s)&&x<21.27&&z>=-11.77&&z<=-9.05
   if(x<15.05)return z>=-11.77&&z<=-9.05
   if(x<21.27)return z>=-28.83&&z<=-9.05
   if(!passage)return false
   if(z>=clinic[1]+3.53&&z<=-9.95)return x<=43.5
   if(x<clinic[0]-8.55)return false
   const at=fromStation(p,'clinic')
   walkWard(at,x-p[0],z-p[1],ward,emergency)
   return Math.abs(at[0]+clinic[0]-x)<1e-6&&Math.abs(at[1]+clinic[1]-z)<1e-6
  }
  if(west&&(z>22.18||x< -3.31&&z>=8.28))return lobby(x,z,desks)
  const [u,v]=floor(x,z,s.step>=12)
  return Math.abs(x-u)<1e-7&&Math.abs(z-v)<1e-7
 }
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.04))
 for(let i=0;i<n;i++){
  if(dx&&can(p[0]+dx/n,p[1]))p[0]+=dx/n
  if(dz&&can(p[0],p[1]+dz/n))p[1]+=dz/n
 }
}
