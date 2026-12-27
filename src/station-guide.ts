import {distance,type Point} from './design.ts'
import type {State} from './game.ts'
import {toStation,walkStation} from './station-floor.ts'

// Aisle centres and doorways, in the continuous station coordinate frame.
// These are candidates only. Even the fixed links have to pass collision
// checks, since doors, desks and practice stands change during the story.
const points:Point[]=[],links:[number,number][]=[]
function aisle(...path:Point[]){
 let prev=-1
 for(const p of path){
  let i=points.findIndex(q=>p[0]===q[0]&&p[1]===q[1])
  if(i<0)i=points.push(p)-1
  if(prev>=0)links.push([prev,i])
  prev=i
 }
}
aisle([0,26],[0,21.6],[0,16.12],[0,10.55],[0,0],[0,-10.86],[0,-18.36],[0,-22.54],[0,-26.88])
aisle([0,16.12],[8,16.12],[13.58,16.12],[13.58,19.46],[16.91,19.46])
aisle([0,21.6],[-7.95,19.65],[-7.95,10.55],[0,10.55])
aisle([-7.95,19.65],[-13.093,19.65],[-13.093,10.55],[-7.95,10.55])
aisle([-13.093,19.65],[-13.093,25.96],[0,26])
aisle([0,-10.86],[8,-10.86],[17.75,-10.86],[26.91,-10.86],[31.1,-10.86],[34.7,-10.86],[42,-10.86])
aisle([17.75,-10.86],[17.75,-18.1],[17.75,-26.11])
aisle([31.1,-10.86],[31.1,-14.9],[28.1,-14.9])
aisle([31.1,-14.9],[34.7,-14.9],[40,-14.9])
aisle([34.7,-14.9],[34.7,-10.86])
const dojo=(x:number,z:number)=>toStation([x,z],'dojo')
aisle([-13.093,10.55],dojo(0,1.13),dojo(0,-.9),dojo(0,-3.28),dojo(3.19,-3.28),dojo(3.19,-.9),dojo(0,-.9))
aisle(dojo(0,1.13),dojo(-4.7,1.13),dojo(-4.7,-3),dojo(0,-3.28))
aisle(dojo(-4.7,1.13),dojo(-8,1.13),dojo(-8,-3),dojo(-4.7,-3))
aisle(dojo(-4.7,-3),dojo(-4.7,-6))
aisle(dojo(3.19,-3.28),dojo(3.19,-6))

function reaches(s:State,a:Point,b:Point){
 const p:Point=[...a]
 // Abort on the first blocked stretch instead of sliding the remaining
 // length of a cross-station ray along the wall. Stop an epsilon short of
 // a perimeter to avoid rounding over the line on the final substep.
 const n=Math.max(1,Math.ceil(distance(a,b)/1.28))
 const dx=(b[0]-a[0])*.999999999/n,dz=(b[1]-a[1])*.999999999/n
 for(let i=1;i<=n;i++){
  walkStation(s,p,dx,dz)
  if(Math.abs(p[0]-a[0]-dx*i)>1e-6||Math.abs(p[1]-a[1]-dz*i)>1e-6)return false
 }
 return true
}
const clear=(s:State,a:Point,b:Point)=>reaches(s,a,b)&&reaches(s,b,a)
const reach=11
const valid=(s:State,p:Point)=>clear(s,p,[p[0]+.0001,p[1]])||clear(s,p,[p[0]-.0001,p[1]])

function graph(s:State){
 const adj:number[][]=points.map(()=>[])
 for(const [a,b] of links)if(clear(s,points[a],points[b])){
  adj[a].push(b);adj[b].push(a)
 }
 return adj
}

// Route backwards from the target. Moving the stick only changes the
// player's first visible link, never the search tree for the other aisles.
function search(s:State,end:Point,adj:number[][]){
 const n=points.length
 const cost=new Float64Array(n).fill(Infinity),next=new Int32Array(n).fill(-1),seen=new Uint8Array(n)
 for(let i=0;i<n;i++){
  const d=distance(points[i],end)
  if(d<=reach&&clear(s,points[i],end))cost[i]=d
 }
 for(let k=0;k<n;k++){
  let u=-1,best=Infinity
  for(let i=0;i<n;i++)if(!seen[i]&&cost[i]<best){u=i;best=cost[i]}
  if(u<0)break
  seen[u]=1
  for(const v of adj[u]){
   const d=best+distance(points[u],points[v])
   if(d<cost[v]){cost[v]=d;next[v]=u}
  }
 }
 return {cost,next}
}
type Guide={
 key:string,end:Point,start:Point,route:Point[],
 graph?:ReturnType<typeof graph>,tree?:ReturnType<typeof search>
}
const cache=new WeakMap<State,Guide>()
const copy=(route:Point[]):Point[]=>route.map(([x,z])=>[x,z])

/** Returns a world-space polyline including both endpoints, or no dots
 * if the target is on the far side of a closed door. */
export function stationPath(s:State,start:Point,end:Point):Point[]{
 if(![...start,...end].every(x=>Math.abs(x)<100))return []
 const l=s.land
 const key=[s.step>=12,s.scene,l?.hall,l?.active,l?.cursor,l?.trained[1],l?.trained[2],
  ...[44,59,93,102,112].map(id=>l?.done.includes(id))].join('|')
 let guide=cache.get(s)
 if(!guide||guide.key!==key||distance(guide.end,end)>1e-8){
  guide={key,end:[...end],start:[Infinity,Infinity],route:[],graph:guide?.key===key?guide.graph:undefined}
  cache.set(s,guide)
 }
 if(distance(start,guide.start)<1e-8)return copy(guide.route)
 const {route}=guide
 // Do not lead someone back toward a stale corner once the last turn
 // opens onto the target, even if they cut inside the marked path.
 if(route.length>2&&distance(start,end)<reach&&clear(s,start,end)){
  guide.start=[...start]
  guide.route=[[...start],[...end]]
  return copy(guide.route)
 }
 // The remaining part of an already checked segment is still clear.
 // This also retires a turn immediately when crossing its exact waypoint.
 for(let i=route.length-1;i>0;i--){
  const a=route[i-1],b=route[i],dx=b[0]-a[0],dz=b[1]-a[1]
  const x=start[0]-a[0],z=start[1]-a[1],along=x*dx+z*dz
  if(along>=0&&along<=dx*dx+dz*dz&&Math.abs(x*dz-z*dx)<1e-7&&dx*dx+dz*dz>1e-4)
   return [[...start],...copy(route.slice(i))]
 }
 if(distance(start,guide.start)<1.2&&route.length>=2){
  const skip=route.length>2&&distance(start,route[1])<1.5&&clear(s,start,route[2])
  if(skip||clear(s,start,route[1]))return [[...start],...copy(route.slice(skip?2:1))]
 }
 guide.start=[...start]
 guide.route=[]
 if(!valid(s,start)||!valid(s,end))return []
 if(clear(s,start,end))guide.route=[[...start],[...end]]
 else{
  guide.graph??=graph(s)
  guide.tree??=search(s,end,guide.graph)
  const {cost,next}=guide.tree
  const choices:{i:number,d:number}[]=[]
  for(let i=0;i<points.length;i++){
   if(!Number.isFinite(cost[i]))continue
   const d=distance(start,points[i])
   if(d<=reach)choices.push({i,d:d+cost[i]})
  }
  const first=choices.sort((a,b)=>a.d-b.d).find(({i})=>clear(s,start,points[i]))
  if(!first)return []
  const path:Point[]=[[...start]]
  for(let i=first.i;i>=0;i=next[i]){
   if(distance(path[path.length-1],points[i])>1e-7&&distance(points[i],end)>1e-7)path.push(points[i])
  }
  path.push([...end])
  for(const p of path){
   const out=guide.route
   while(out.length>=2&&clear(s,out[out.length-2],p))out.pop()
   out.push(p)
  }
 }
 return copy(guide.route)
}
