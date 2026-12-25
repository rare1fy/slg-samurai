import type {Point} from './design.ts'
import {distance} from './design.ts'

// Walkable floor after allowing for the radius of the character. Successive halls
// are separated by gates. Route the escort and the player through the same doors.
const limits=[
 [-27.65,-26.25,-7.38,7.38],[-26.25,-23.42,-1.61,1.61],
 [-23.42,-21.82,-7.38,7.38],[-21.82,-19.62,-1.11,1.11],
 [-19.62,-13.02,-.84,1.48],[-13.02,-8.76,-8.55,8.55],
 [-8.76,8.77,-1.16,1.16],[8.77,10.58,-5.36,2.04],
 [10.58,11.24,-8.58,2.04],[11.24,11.93,-3.31,2.04],[11.93,15.58,-3.31,8.64],
 [15.58,17.12,-8.64,8.64],[17.12,20.46,-8.64,4.05],
 [20.46,22.18,-5.22,4.05]
]
// The east wing overlaps the holding pen in Z. Its floor is a separate
// interval in X everywhere except on the passage north of the bars.
const office=[
 [15.44,16.83,8.64,18.21],   // cross passage
 [16.83,18.82,13.09,14.04],  // lintel, between the red posts
 [18.82,19.8,12.05,14.94],   // in front of the desk
 [19.31,19.65,14.94,16.2],   // wash door
 [19.11,20.14,16.2,17.58]    // between shelves
]
const passage:Point[]=[[2.9,16.12],[13.58,16.12],[13.58,19.46],[14.94,19.46],[16.2,19.46]]
const between=(x:number,l:number,r:number)=>Math.min(r,Math.max(l,x))
export function floor(x:number,z:number,powered=true):Point{
 z=between(z,powered?-27.65:-19.54,22.18)
 const [,,l,r]=limits.find(a=>z>=a[0]&&z<=a[1])!
 let nearest=between(x,l,r)
 if(x>r&&z>=15.44&&z<=20.14){
  for(const [lo,hi,left,right] of office){
   if(z<lo||z>hi)continue
   const candidate=between(x,left,right)
   if(Math.abs(candidate-x)<Math.abs(nearest-x))nearest=candidate
  }
 }
 return [nearest,z]
}
// Intersect a segment with the connected floor rectangles. A line with
// equal endpoint heights can still cut straight through the holding pen.
const rooms=[...limits,...office]
function crossesOffice(a:Point,b:Point){
 const dx=b[0]-a[0],dz=b[1]-a[1]
 const spans:Point[]=[]
 for(const [lo,hi,left,right] of rooms){
  if(!dx&&(a[0]<left||a[0]>right)||!dz&&(a[1]<lo||a[1]>hi))continue
  const x1=dx?(left-a[0])/dx:0,x2=dx?(right-a[0])/dx:1
  const z1=dz?(lo-a[1])/dz:0,z2=dz?(hi-a[1])/dz:1
  const start=Math.max(0,Math.min(x1,x2),Math.min(z1,z2)),end=Math.min(1,Math.max(x1,x2),Math.max(z1,z2))
  if(start<=end)spans.push([start,end])
 }
 let covered=0
 for(const [start,end] of spans.sort((p,q)=>p[0]-q[0])){
  if(start>covered+1e-8)return false
  covered=Math.max(covered,end)
 }
 return covered>=1-1e-8
}
export function direct(a:Point,b:Point){
 if(a[0]>8.64||b[0]>8.64)return crossesOffice(a,b)
 if(a[1]===b[1])return true
 const lo=Math.min(a[1],b[1]),hi=Math.max(a[1],b[1])
 const at=(z:number)=>a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])
 for(const [start,end,l,r] of limits){
  if(end<lo||start>hi)continue
  const x=at(Math.max(start,lo)),y=at(Math.min(end,hi))
  if(Math.min(x,y)<l-.00001||Math.max(x,y)>r+.00001)return false
 }
 return true
}
export function walkRoute(a:Point,b:Point):Point[]{
 if(direct(a,b))return [a,b]
 if(a[0]>8.64||b[0]>8.64){
  const section=([x,z]:Point)=>x<=8.64?0:office.findIndex(([lo,hi,l,r])=>x>=l-1e-8&&x<=r+1e-8&&z>=lo-1e-8&&z<=hi+1e-8)+1
  const from=section(a),to=section(b)
  // The seated cutscene can request a trail from behind the writing desk.
  // That space belongs to the scripted motion, not the player route.
  if(!from&&a[0]>8.64||!to&&b[0]>8.64)return []
  if(from>to)return walkRoute(b,a).reverse()
  const join:Point=a[0]>passage[0][0]&&a[1]>=11.93&&a[1]<=17.12?[a[0],passage[0][1]]:passage[0]
  const route=from===0&&distance(a,join)>1e-7?walkRoute(a,join):[a]
  for(let i=Math.max(1,from);i<to;i++){
   if(distance(route[route.length-1],passage[i])>1e-7)route.push(passage[i])
  }
  if(distance(route[route.length-1],b)>1e-7)route.push(b)
  return route
 }
 const corners:Point[]=[a,[0,a[1]],[0,b[1]],b],result:Point[]=[a]
 for(let i=1;i<corners.length;i++){
  if(i<corners.length-1&&direct(result[result.length-1],b))break
  if(i<corners.length-1&&distance(result[result.length-1],corners[i])>.01)result.push(corners[i])
 }
 return [...result,b]
}
export function slide(pos:Point,dx:number,dz:number,powered:boolean){
 // Sweep every threshold even after a long frame. A blocked axis must not
 // teleport the player sideways to the edge of the next floor strip.
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.08))
 for(let i=0;i<n;i++){
  const x=floor(pos[0]+dx/n,pos[1],powered)[0]
  const [nextX,z]=floor(x,pos[1]+dz/n,powered)
  pos[0]=x
  if(Math.abs(x-nextX)<1e-7)pos[1]=z
 }
}

// Keep wing and land halls clear of perimeter rails, bay divider posts, and standing NPCs.
export function slideHall(pos:Point,dx:number,dz:number,obstacles:readonly [number,number,number][]=[],wing=false){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.08))
 for(let i=0;i<n;i++){
  pos[0]=between(pos[0]+dx/n,-8.55,8.55)
  pos[1]=between(pos[1]+dz/n,-.45,5.2)
  if(wing){
   for(const px of [-3,3]){
    const ux=pos[0]-px,uz=pos[1]+.281,d=Math.hypot(ux,uz),r=.62
    if(d<r){
     if(d<1e-6)pos[1]=.34
     else{pos[0]=px+ux*r/d;pos[1]=-.281+uz*r/d}
    }
   }
  }
  for(const [ox,oz,r] of obstacles){
   const ux=pos[0]-ox,uz=pos[1]-oz,d=Math.hypot(ux,uz)
   if(d<r){
    if(d<1e-6)pos[1]=oz+r
    else{pos[0]=ox+ux*r/d;pos[1]=oz+uz*r/d}
   }
  }
  pos[0]=between(pos[0],-8.55,8.55)
  pos[1]=between(pos[1],-.45,5.2)
 }
}

// Rejoin the officer on the right, clear of the grille even when the
// interaction started on the north edge of the pad.
export function courtHandoff(pt:Point):Point{
 return floor(pt[0]+1.32,Math.max(-12.93,pt[1]-.51))
}

// Distance along the leader's walk, not a point behind the facing vector.
// Sample the live last leg between knots so the target never ticks in steps.
const spacing=1.5,knot=.15,history=20,warp=3
export class EscortTrail{
 private points:Point[]=[]
 private head:Point=[0,0]
 private length=0
 private waiting?:Point
 private previous:Point=[0,0]
 private turn=0
 reset(from:Point,lead:Point,hold=false){
  // A save can resume anywhere, long after the prisoner left the cell.
  // Pick a nearby visible spot on this side of the wall. Never start a
  // fresh tether by following the entire walk from the old pickup point.
  let a=floor(...from)
  const gap=distance(a,lead)
  if(gap<1.16||gap>1.72||!direct(lead,a)){
   const angle=Math.atan2(from[1]-lead[1],from[0]-lead[0])
   let best=Infinity
   for(let i=0;i<32;i++){
    const theta=angle+i*Math.PI/16
    const q=floor(lead[0]+1.49*Math.cos(theta),lead[1]+1.49*Math.sin(theta))
    const cost=8*Math.max(0,1.23-distance(q,lead))+1-Math.cos(theta-angle)+(direct(lead,q)?0:4)
    if(cost<best){a=q;best=cost}
   }
  }
  this.turn=0
  this.previous=a
  this.head=[...lead]
  this.points=[a,this.head]
  this.length=distance(a,lead)
  this.waiting=hold?this.head:undefined
 }
 follow(lead:Point):Point{
  if(!this.points.length)this.reset([lead[0],lead[1]+1.7],lead)
  const end=this.head,d=distance(end,lead)
  if(d>warp){
   this.reset(end,lead)
  }else if(d>1e-6){
   // Substeps keep an abrupt reversal at low frame rates from flinging
   // the follower from one side of the player to the other.
   const count=Math.ceil(d/.075)
   for(let i=1;i<=count;i++){
    const u=i/count
    this.advance([end[0]+(lead[0]-end[0])*u,end[1]+(lead[1]-end[1])*u])
   }
  }
  return this.previous
 }
 private behind(lead:Point):Point{
  const p=this.points,last=p[p.length-1],delta=distance(last,lead)
  const prev=this.head,leg=distance(last,prev),step=distance(prev,lead)
  const bend=(prev[0]-last[0])*(lead[0]-prev[0])+(prev[1]-last[1])*(lead[1]-prev[1])
  // Keep the elbow of a turn instead of shaving it off on every sample.
  if(leg>.001&&(bend<.94*leg*step||!direct(last,lead))){
   p.push(prev)
   this.length+=leg
  }
  if(delta>=knot-1e-6||p[p.length-1]!==last){
   this.length+=distance(p[p.length-1],lead)
   p.push(lead)
   while(this.length>history&&p.length>2){
    this.length-=distance(p[0],p[1])
    p.shift()
   }
  }
  let left=spacing,a=lead
  for(let j=p.length-1;j>=0;j--){
   const b=p[j],length=distance(a,b)
   if(length>=left)return [a[0]+(b[0]-a[0])*left/length,a[1]+(b[1]-a[1])*left/length]
   left-=length
   a=b
  }
  return p[0]
 }
 private advance(lead:Point){
  const end=this.head,step=distance(end,lead)
  let back=this.behind(lead)
  this.head=lead
  const gap=distance(lead,this.previous)
  if(this.waiting&&distance(this.waiting,lead)<.3&&gap>=1.19&&gap<=1.7)return
  this.waiting=undefined
  const d=distance(lead,back),limit=step*1.9
  const ox=this.previous[0]-lead[0],oz=this.previous[1]-lead[1]
  const tx=(end[0]-lead[0])/step,tz=(end[1]-lead[1])/step
  const reverse=ox*tx+oz*tz<-.4
  // A right angle leaves spacing / sqrt(2) in a straight line. That
  // is still enough room. Only break formation on sharper turns.
  const crowded=gap<1.19&&distance(this.previous,back)>step*1.31
  if(reverse||d<1.035||!direct(this.previous,back)||gap<1.015||gap>1.76||crowded){
   const previous=this.previous
   const goal:Point=reverse||d<1.035?[lead[0]+1.48*tx,lead[1]+1.48*tz]:[...back]
   if(reverse){
    // If the officer reverses into a corner, test which shoulder offers
    // room to pass before committing to the turn.
    let best=-Infinity
    const r=Math.hypot(ox,oz)
    const ahead:Point=[...lead]
    slide(ahead,-.63*tx,-.63*tz,true)
    for(const side of [-1,1]){
     const x=side*tz,z=-side*tx
     const probe:Point=[...ahead]
     slide(probe,x*1.3,z*1.3,true)
     const alignment=(ox*x+oz*z)/r
     const clearance=3*((probe[0]-lead[0])*x+(probe[1]-lead[1])*z)+
      (.57+Math.abs(alignment))*alignment+.17*side*this.turn
     if(clearance>best){
      best=clearance
      goal[0]=lead[0]+x*1.43;goal[1]=lead[1]+z*1.43
     }
    }
   }
   const angle=Math.atan2(goal[1]-previous[1],goal[0]-previous[0])
   const aim=Math.atan2(goal[1]-lead[1],goal[0]-lead[0])
   let best=Infinity
   for(let i=0;i<32;i++){
    const a=angle+i*Math.PI/16
    const q:Point=[...previous]
    slide(q,limit*Math.cos(a),limit*Math.sin(a),true)
    const gap=distance(q,lead)
    const turn=Math.atan2(q[1]-lead[1],q[0]-lead[0])-aim
    // Keep the same shoulder on a U-turn. Prefer sliding along a wall to
    // walking backwards into a dead end as the player turns around.
    const cross=ox*(q[1]-previous[1])-oz*(q[0]-previous[0])
    const sidestep=reverse?(q[0]-lead[0])*(goal[0]-lead[0])+(q[1]-lead[1])*(goal[1]-lead[1]):0
    const score=distance(q,goal)-2*sidestep+.94*Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))+
     Math.max(0,1.18-gap)*(reverse?3.7:14)+Math.max(0,gap-1.7)*8+Math.max(0,-cross*this.turn)*.52
    if(score<best){back=q;best=score}
   }
   const cross=ox*(back[1]-previous[1])-oz*(back[0]-previous[0])
   if(Math.abs(cross)>.15*step)this.turn=Math.sign(cross)
  }else{
   this.turn=0
   // Normal pursuit has its own speed budget. Only side-stepping around
   // the officer in a tight turn can use the larger collision allowance.
   const move=distance(this.previous,back),pace=step*1.3
   if(move>pace){
    const a=this.previous
    back=[a[0]+(back[0]-a[0])*pace/move,a[1]+(back[1]-a[1])*pace/move]
   }
  }
  this.previous=back
 }
}
