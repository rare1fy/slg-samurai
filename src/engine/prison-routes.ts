import {along,cells,distance,posts,type Point} from '../design.ts'

const length=(path:Point[])=>path.slice(1).reduce((sum,p,i)=>sum+distance(path[i],p),0)
const clamp=(u:number)=>Math.min(1,Math.max(0,u))

// Round inside a turn, leaving the gate crossings and final marks exact.
function track(points:Point[]){
 const path=[points[0]]
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1]
  const r=Math.min(.32,distance(a,b)*.35,distance(b,c)*.35)
  const p=along([b,a],r/distance(a,b)),q=along([b,c],r/distance(b,c))
  path.push(p,[(p[0]+2*b[0]+q[0])/4,(p[1]+2*b[1]+q[1])/4],q)
 }
 path.push(points[points.length-1])
 const leg=path.findIndex((p,i)=>i>0&&Math.abs(p[1]-path[i-1][1])>4&&Math.max(p[1],path[i-1][1])> -7)
 const laneStart=leg>0?length(path.slice(0,leg)):Infinity
 return {path,len:length(path),laneStart}
}
type Track=ReturnType<typeof track>

// Both actors share one distance clock. A positive offset lets the guard
// clear a cell first. A negative one holds him beside the hearing-room
// door until the prisoner has stood and walked around the desk.
function pair(lead:Point[],tail:Point[],offset:number){
 const guard=track(lead),inmate=track(tail)
 const start=Math.min(0,-offset),end=Math.max(guard.len-offset,inmate.len)
 return {guard,inmate,offset,start,end}
}

function hearing(x:number){
 const chair:Point=[x+1.035,-17.02],clearDesk:Point=[chair[0],-15.37]
 const gate:Point=[x,-13.96],post:Point=[x-Math.sign(x)*1.46,-12.98]
 const entries=cells.map(key=>{
  const [sx,z]=posts[key].at
  const door:Point=[Math.sign(sx)*1.13,z-.87],join:Point=[-.46,z-.87]
  const corner:Point=[-.46,-11.38]
  return pair([door,join,corner,[post[0],corner[1]],post],
   [[-.46,z],corner,[x,corner[1]],gate,clearDesk,chair],
   distance(door,join)-.87+1.48)
 })
 const exit=(busy:boolean)=>{
  const z=busy?-18.61:-22.53
  const approach:Point[]=[chair,clearDesk,gate,[x,-12.35]]
  const join:Point=[post[0],-12.35],corner:Point=[.48,-12.35]
  return pair([post,join,corner,[.48,z]],
   [...approach,corner,[.48,z+.98]],
   distance(post,join)-length(approach)-1.46+1.56)
 }
 return {entries,workshop:exit(false),waiting:exit(true),post,chair}
}
export const hearings=[hearing(-6.52),hearing(6.52)]

export const releaseBench:Point=[.11,-17.7],releaseWindow:Point=[-3.38,13.48],releaseWatch:Point=[-2.07,12.28]
const turn:Point[]=[[.91,-17.7],[.91,9.16]]
export const toRelease=pair([releaseBench,...turn,[-.85,10.17],[-.76,12.5],releaseWatch],
 [[-1.35,-17.7],...turn,[-1.76,10.48],[-1.99,11.83],releaseWindow],0)
export const fromRelease=toRelease.guard.path.slice().reverse()

// Sidestep across the aisle, never along it. Both members take the same
// lane at the same point, without a discontinuity as they pass the player.
function point(track:Track,d:number,player:Point,side:number):Point{
 const [x,z]=along(track.path,clamp(d/track.len))
 if(z< -9.65||z>8.72||d<=track.laneStart)return [x,z]
 const reach=clamp((2.55-Math.abs(z-player[1]))/1.65)
 const fade=clamp(Math.min(z+9.65,8.72-z,d-track.laneStart)/1.55)
 const clearance=Math.min(1.16-side*x,Math.max(0,1.02-side*(x-player[0])))
 return [x+side*clearance*Math.min(reach,fade),z]
}

function sample(track:Track,d:number,player:Point,side:number){
 const traveled=Math.min(track.len,Math.max(0,d))
 const position=point(track,traveled,player,side)
 const a=point(track,traveled-.21,player,side),b=point(track,traveled+.21,player,side)
 return {position,traveled,yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),walking:d>0&&d<track.len}
}
export function escortPositions(route:ReturnType<typeof pair>,progress:number,player:Point,passing={side:0}){
 const d=route.start+clamp(progress)*(route.end-route.start)
 // At the release desk let the inmate pass on the left before stepping
 // back to the watch mark. This keeps the player's stamp pad accessible.
 const hold=route.guard.len-1.34,stepBack=route.guard.len-(route.end-d)
 const waiting=route===toRelease&&d>=hold&&stepBack<=hold
 const lead=route===toRelease&&d>=hold?Math.max(hold,stepBack):d+route.offset
 // Commit to one side until both have passed. The player can cross the
 // centre line while the pair is alongside without forcing a lane swap.
 const side=passing.side||-Math.sign(player[0])||(route===toRelease?1:-1)
 const guard=sample(route.guard,lead,player,side)
 const inmate=sample(route.inmate,d,player,side)
 const near=(z:number)=>z>=-10&&z<=9&&Math.abs(z-player[1])<2.85
 passing.side=near(guard.position[1])||near(inmate.position[1])?side:0
 if(waiting)guard.walking=false
 return {guard,inmate}
}
