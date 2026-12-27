import {QuadraticBezierCurve,Vector2,type Group} from 'three'
import {Person} from './people'
import {ease} from './hall-motion'

// Front file (left to right), then rear file. The first two continue onto
// the cutting stand without changing identity when the room view takes over.
export const rollCall=[11,12,13,14,15,16,17,18,19,20] as const
export const drillPair=[rollCall[0],rollCall[1]]
export const briefingTime={title:2.1,form:3.4,hold:[4.72,4.49,4.38],still:1.6,wipe:.38}

// The cut opens mid-run. The last file leaves to the right of the magistrate.
// x,z, control x,z, arrival time. Paths are sampled by distance, not curve t.
const routes=[
 [.09,.36,-1.43,.66,1.43],[.72,-.31,.34,.62,1.72],
 [1.08,-1.12,1.08,.81,1.94],[1.14,-2.03,.98,-.03,2.24],
 [1.12,-2.99,.95,.61,2.77],
 [-1.21,2.64,-2.62,3.1,.84],[-.6,1.88,-1.29,2.89,1.01],
 [.34,1.44,-.13,2.67,1.13],[1.17,1.1,1.49,2.11,1.28],
 [1.76,.33,2.62,1.16,1.51]
]
const vec=(x:number,z:number)=>new Vector2(x,z)
function runner(root:Group,id:number,i:number,x:number,z:number,route:number[]){
 const [a,b,c,d,arrival]=route
 const curve=new QuadraticBezierCurve(vec(a,b),vec(c,d),vec(x,z))
 const p=new Person(root,`watch-${id}`,.984,(.271*i)%1)
 if(p.spear)p.spear.visible=false
 const length=curve.getLength(),pos=vec(0,0),dir=vec(0,0)
 // Final step shortens as the outer foot takes weight and pivots.
 const finish=Math.PI+.38*Math.atan2(x,z+1.47),brake=.24
 function pose(t:number,clock:number,passing=false){
  const remaining=Math.max(0,arrival-t)
  const distance=remaining>=brake?remaining-brake/2:remaining**2/(2*brake)
  const u=Math.max(0,1-distance/(arrival-brake/2))
  curve.getPointAt(u,pos);curve.getTangentAt(u,dir)
  const yaw=Math.atan2(dir.x,dir.y)
  const turn=passing?0:ease(arrival-.09,arrival+.285,t)
  const delta=Math.atan2(Math.sin(finish-yaw),Math.cos(finish-yaw))
  // The threshold and first paving stone are above the earthen yard.
  const y=.012-.044*ease(-.97,-.8,pos.y)-.051*ease(-.36,-.19,pos.y)
  p.pose(pos.x,pos.y,yaw+turn*delta,clock,remaining>.03?1:0,0,y,'idle',u*length)
  if(!remaining&&!passing){
   p.head.rotation.y=p.head.rotation.y*.18+.46*Math.atan2(x,z+1.47)
   p.head.rotation.x-=.064
  }
 }
 return {p,pose}
}

export function muster(root:Group){
 const file=rollCall.map((id,i)=>runner(root,id,i,(i%5-2)*1.39,i<5?2.38:4.24,routes[i]))
 // A passing guard crosses the threshold last and clears the right side.
 const crossing=runner(root,21,10,7,3.32,[1.16,-4.26,.78,.32,3.32])
 function pose(t:number,clock:number){
  for(const a of file)a.pose(t,clock)
  crossing.p.root.visible=t<4.36
  if(t<1.04)crossing.p.pose(1.16,-4.26+(t-1.04)*3.03,0,clock,1,0,.011,'idle',(t-1.04)*3.03)
  else if(crossing.p.root.visible)crossing.pose(t-1.04,clock,true)
 }
 return {men:file.map(a=>a.p),passer:crossing.p,pose}
}
