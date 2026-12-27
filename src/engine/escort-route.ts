import {Group,BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide} from 'three'
import {Carpenter,blue,ink,beam,red,pi,sides} from './edo-scenes/joinery'
import {avenue,gate,horizon,keep,wallRun,cross,meadow,river} from './edo-scenes/landscape'
import {watch} from './edo-scenes/street'
import type {Key} from './edo-scenes/procession'

// A continuous road rather than two unrelated street sets. The two gates,
// the side of the stream and the village serve as landmarks on both runs.
export const outbound:Key[]=[[0,0,.11],[2.1,0,-9.6],[4.62,0,-22],[7.61,0,-37.6],[10,0,-49]]
export const homebound:Key[]=[[0,0,-49],[2.41,0,-33.4],[4.5,0,-18.5],[7.5,0,.11]]
export function bridgeHeight(z:number){
 const t=(z+24.5)/6.7
 return Math.abs(t)>1?0:.106+.62*(1-t*t)
}
// World-space route. The van and its shadow can pass over the marks,
 // and the raised deck occludes the far bank as the camera drops.
export function escortTrail(root:Group,sign:number){
 const points:number[]=[]
 for(let z=-48;z<0;z+=.79){
  for(const [x,d] of [[-.144,-.13],[0,.124],[0,-.056],[.144,-.13],[0,-.056],[0,.124],
   [-.144,-.13],[-.144,.052],[0,.124],[.144,-.13],[0,.124],[.144,.052]]){
   const depth=z+d*sign
   points.push(x,.081+bridgeHeight(depth),depth)
  }
 }
 const geometry=new BufferGeometry()
 geometry.setAttribute('position',new Float32BufferAttribute(points,3))
 const paint=new MeshBasicMaterial({color:0xaff272,side:DoubleSide,transparent:true,depthWrite:false})
 const trail=new Mesh(geometry,paint)
 root.add(trail)
 return (amount:number)=>{
  trail.visible=amount>0
  paint.opacity=amount*.85
 }
}
export function escortRoute(root:Group){
 const b=new Carpenter(171)
 horizon(b,0,-26,69)
 meadow(root,0,3,120,45,123)
 meadow(root,0,-51,120,42,421)
 b.at(0,0,-24.5,0,()=>{river(b,112,11.8,4.43);cross(b,7.66,13.4,.62)})
 avenue(b,[0,16],[0,-18],6.1);avenue(b,[0,-31],[0,-56],6.1)
 b.at(0,0,25.8,pi,()=>keep(b,3,blue,red),.69)
 b.at(0,0,-72,0,()=>keep(b,3,ink,beam),.83)
 for(const s of sides){
  b.at(s*8.87,0,-54,0,()=>watch(b),1.18)
  b.at(s*7.82,0,-6.41,0,()=>watch(b),.86)
  b.banner(s*3.6,-50.6,-s*.39,ink,1.59)
  b.banner(s<0?-4.38:3.57,-3.8,-s*.29,blue,1.18)
  wallRun(b,s*2.64,-54,s*28,-54,3.86)
  wallRun(b,s*2.64,-6.61,s*22,-6.61,2.62)
  for(let j=0;j<6;j++){
   b.at(s*(6.91+(j%2)*5.35),0,6.36-Math.floor(j/2)*5.15,-s*pi/2,()=>b.house(4.91,3.43,3.1,j%2,blue,true))
   b.at(s*(8.47+(j%2)*6.5),0,-10.69-Math.floor(j/2)*3.22,-s*pi/2,()=>b.house(4.25,3.09,2.75,j%2,red),.76)
  }
  for(let i=0;i<78;i++){
   const z=-12-b.rnd()*45,x=s*(5.19+b.rnd()*29)
   if(Math.abs(z+24.5)<7.02||Math.abs(z+54)<4.33||Math.abs(x)<16&&z>-18)continue
   // The camera descends on the left after the bridge. Move that small
   // stand together so its crowns clear the rear escort on both journeys.
   const shoulder=x<0&&x>-8&&z>-41&&z<-35
   b.tree(shoulder?x-3:x,z,.8+b.rnd()*2,b.pick([0,0,3,4]))
  }
  for(let j=0;j<6;j++){
   const x=s*(7.64+j*2.92),z=-31.03-j*2.95
   b.ball(0x59685c,x,.25,z,2.3,1.67+.61*j,2.52)
   b.ball(0x52504c,x,-.119,z,2.85,1.81+.44*j,2.92)
  }
  b.fence([s*3.54,0,-31.39],[s*3.54,0,-44.23],6)
 }
 b.flush(root,'赤松町 · 银川')
 b.at(0,0,-6.64,0,()=>gate(b,true))
 b.flush(root,'route-gate')
 b.at(0,0,-54,0,()=>gate(b,true),1.29)
 b.flush(root,'赤松町 · 银川 · 黑壁狱')
}
