import * as T from 'three'
import {pi,bake,group,put,box,cyl,puff,shade,gold,teal,cream,ink} from './engine/kit'
import {room,empty,coins,desk,logs} from './engine/architecture'
import {city,plot,wheel,terrain,token} from './engine/outdoors'
import {Person} from './engine/people'
import type {Role} from './engine/people'
import {posts,keys,lots,sites,home,along,route,distance} from './design'
import type {Point,Scene,Lot} from './design'
import {task,free,targetPost} from './game'
import type {State} from './game'

export type Fight={lot:Lot,life:number,hits:number,time:number,cool:number}
const W=824,H=1464
export function rotate([x,z]:Point,yaw:number):Point{
 return [x*Math.cos(yaw)+z*Math.sin(yaw),z*Math.cos(yaw)-x*Math.sin(yaw)]
}
const angles={castle:.49,farm:.503,house:-.552,prison:.658,mill:.556}
function batch(p:T.Group,fn:(g:T.Group)=>void,x=0,y=0,z=0,yaw=0){
 const a=group(p,x,y,z,yaw);fn(a);bake(a);return a
}
function actor(p:T.Group,r:Role,size:number,n=1){
 return Array.from({length:n},(_,i)=>new Person(p,r,size,i*1.37))
}
function ring(p:T.Group,r:number,c:number,w=.043){
 const a=put(p,new T.Mesh(new T.RingGeometry(r-w,r,56),new T.MeshBasicMaterial({color:c,side:T.DoubleSide})))
 a.rotation.x=-pi/2;return a
}
function heading(a:Point,b:Point){return Math.atan2(b[0]-a[0],b[1]-a[1])}
function travel(a:Person,path:Point[],f:number,t:number,y=0){
 const pos=along(path,f),next=along(path,Math.min(1,f+.02))
 a.pose(pos[0],pos[1],heading(pos,next),t,1,0,y)
}
function indoor(root:T.Group){
 batch(root,room)
 const extras=[
  batch(root,empty,-7.12,.05,.13),batch(root,g=>desk(g,0,0),-6.85,.27,.368,.79),
  batch(root,empty,7.05,.05,1.8),batch(root,g=>{desk(g,0,.614,false);logs(g,1.28,0,-.51)
    box(g,0xf9bd76,0,1.28,.61,1.862,.22,.424)},6.839,.27,1.611,-.64),
  batch(root,empty,5.594,.06,10.388),batch(root,g=>{desk(g,0,0,false);coins(g,-.728,1.23,0);coins(g,-.026,1.23,0)},5.432,.263,10.006,-1.7)
 ]
 for(const k of keys(posts)){
  const [x,z]=posts[k].at;shade(root,x,z,7,5,.286,.36)
 }
 const [lord]=actor(root,'lord',1.178),guards=actor(root,'guard',.855,4),staff=actor(root,'clerk',.834,3)
 const inmates=actor(root,'inmate',.932,8)
 const pulse=group(root)
 ring(pulse,1.298,0xfffdda,.098);ring(pulse,1.456,0xffbe1c,.04)
 const disk=put(pulse,new T.Mesh(new T.CircleGeometry(1.269,48),new T.MeshBasicMaterial({transparent:true,color:0xffcd28,opacity:.36,depthWrite:false})))
 disk.rotation.x=-pi/2
 const mark=ring(root,.99,0xffed8a,.065)
 const chips=batch(root,g=>{
  for(let i=-1;i<=1;i++)box(g,0xe8a560,.468*i,0,.147*Math.cos(i*3),.187,.212,.22)
 })
 const drops=Array.from({length:12},(_,j)=>puff(root,j%3?0x79e8fb:cream,0,0,0,.16,.16,.16))
 const bunks=Array.from({length:6},(_,j)=>batch(root,g=>{
  cyl(g,teal,0,0,0,.153,.076).rotation.x=pi/2
  cyl(g,gold,0,0,.044,.098,.092).rotation.x=pi/2
 },-5.43+j*.51,3.593,-5.338))
 const saw=batch(root,g=>{
  box(g,0xcbd1e3,0,0,0,.079,.32,1.334)
  box(g,ink,0,.111,-.788,.159,.192,.453)
  for(let i=-3;i<=3;i++)box(g,0x8993a5,0,-.159,.148*i,.078,.14,.107,0)
 },6.543,1.82,2.056,-.64)
 let last:Point=[0,0],yaw=-.623,follower:Point=[1,3.11],prior=-1,following=false
 return (s:State,t:number,dt:number,working:boolean)=>{
  const i=s.step,pt=s.pos
  for(let j=0;j<6;j++)extras[j].visible=(i>=[10,12,17][Math.floor(j/2)])===(j%2===1)
  const isMoving=distance(last,pt)>.001&&prior>=0
  if(isMoving)yaw=heading(last,pt)
  else if(!working)yaw+=Math.atan2(Math.sin(-.68-yaw),Math.cos(-.68-yaw))*Math.min(1,dt*3)
  const target=targetPost(s)
  pulse.visible=!!target
  if(target){
   const [x,z]=posts[target].gate;pulse.position.set(x,.079,z)
   pulse.scale.setScalar(1+Math.sin(t*4)*.057)
   if(working)yaw=heading(pt,posts[target].at)
  }
  mark.position.set(pt[0],.084,pt[1])
  lord.pose(pt[0],pt[1],yaw,t,+isMoving,+working)
  last=[...pt]
  staff[0].pose(-6.323,9.134,1.888,t,0,.4,.253)
  staff[1].root.visible=i>=17
  staff[1].pose(6.361,10.016,-1.541,t,0,.4,.263)
  staff[2].root.visible=i>=10
  staff[2].pose(-7.328,-.41,.631,t,0,.36,.263)
  guards[0].pose(1.677,15.286,-2.71,t,0,0,.265)
  guards[1].root.visible=i>=3;guards[1].pose(-3.871,-4.53,.43,t)
  guards[2].root.visible=i>=7;guards[3].root.visible=i>=28
  guards[3].pose(3.59,5.042,-.769,t)
  const loop:Point[]=[[-2.782,4.966],[-.1,-2.882],[2.196,-2.094],[-.494,5.849],[-2.782,4.966]]
  const u=s.idle/(s.step>=32?8:16)
  travel(guards[2],loop,u,t)
  for(const a of inmates)a.root.visible=false
  function prisoner(j:number,x:number,z:number,a:number,h=0,w=0,m=0){
   inmates[j].root.visible=true;inmates[j].pose(x,z,a,t,m,w,h)
  }
  const escort=i<2||s.escorting||i===11||i===12||i===14||free(s)&&s.duty!==0
  if(escort){
   if(!following||prior>i)follower=[pt[0]+(pt[0]<0?-1.48:1.48),pt[1]+.86]
   if(prior===-1||prior>i)follower=[pt[0]+1.894,pt[1]+.85]
   const d=distance(follower,pt)
   if(d>1.89){
    const a=Math.min(d-1.88,dt*9.6)/d
    follower[0]+=(pt[0]-follower[0])*a;follower[1]+=(pt[1]-follower[1])*a
   }
   prisoner(0,...follower,d>1.91?heading(follower,pt):-.97,0,0,+(d>1.91))
  }
  following=escort
  if(i>=5&&i<11&&!s.escorting||i>=18)prisoner(1,-5.494,-6.53,.137,.266)
  if(i>=9&&i<14&&!(i===13&&s.escorting)||i>=23)prisoner(2,-2.561,-6.511,-.18,.266)
  if(i>=13&&i<17||i===17&&!s.progress&&!s.escorting||i>=18)prisoner(3,7.44,.975,-.65,.269,1)
  if(i>=15&&i<17||i===17&&(!s.progress||!s.escorting)||i>=30)prisoner(4,8.523,2.038,-.38,.259,.8)
  if(i>=7){
   inmates[5].root.visible=true;travel(inmates[5],loop,(u+.926)%1,t)
  }
  if(i>=2&&i<=4&&!s.escorting||i>=6&&i<=8&&!s.escorting||i>=9)prisoner(6,-3.687,8.626,-1.628,.264)
  if(i>=17)prisoner(7,3.678,9.834,1.706,.248)
  bunks.forEach((a,j)=>a.visible=j<s.cells)
  saw.visible=i>=13
  saw.position.z=2.056+Math.sin(t*9)*.238
  saw.position.x=6.543-Math.sin(t*9)*.18
  drops.forEach((a,j)=>{
   const f=(t*1.6+j/12)%1
   a.visible=working&&target==='wash'
   const end=escort?follower:pt
   a.position.set(4.42*(1-f)+end[0]*f+.59*Math.sin(j*5)*f,1.58*(1-f)+9.3*f*(1-f)+.4*f,
    -5.99*(1-f)+end[1]*f+.48*Math.cos(j)*f)
  })
  chips.visible=working&&target!=='wash'
  chips.position.set(pt[0],.36+(t*3%1)*1.14,pt[1]-.66);chips.rotation.y=t*7
  prior=i
 }
}
function town(root:T.Group){
 batch(root,city)
 const plots=keys(lots).map(k=>{
  const [x,z]=lots[k].at
  shade(root,x,z,k==='castle'?11:8.25,7.462,.08)
  const versions=new Map<number,T.Group>()
  return (s:State)=>{
   const lv=s.levels[k],version=k==='castle'?lv>=4?4:lv>=2?2:1:Math.min(1,lv)
   if(!versions.has(version))versions.set(version,batch(root,g=>plot(g,k,version),x,.05,z,angles[k]))
   versions.forEach((g,v)=>{g.visible=v===version})
  }
 })
 const frame=group(root,lots.mill.at[0],.056,lots.mill.at[1],angles.mill)
 const w=batch(frame,wheel,-.744,1.68,1.984)
 const [farmer]=actor(root,'farmer',.615),[lord]=actor(root,'lord',.746)
 const men=actor(root,'inmate',.58,3),guard=actor(root,'guard',.633,2),enemies=actor(root,'bandit',.71,3)
 const [worker]=actor(root,'farmer',.793)
 return (s:State,t:number,f:Fight|null)=>{
  plots.forEach(fn=>fn(s));frame.visible=s.levels.mill>0
  if(s.assigned.mill)w.rotation.z=-t*1.33
  farmer.root.visible=s.assigned.farm;farmer.pose(4.396,2.32,-.46,t,0,1,.75)
  const loop:Point[]=[[-2.866,2.23],[0,4.305],[4.082,6.386],[-.739,10.257],[.027,4.305],[-2.866,2.23]]
  const u=t/21%1
  if(f){
   const [x,z]=lots[f.lot].at
   lord.pose(x+.845,z+3.02-f.cool*3,-2.785,t,0,f.cool>0?1:0,.098)
  }else travel(lord,loop,u,t,.088)
  men.forEach((a,j)=>{
   a.root.visible=!f
   travel(a,loop,(u+1-(j+1)*.053)%1,t,.086)
  })
  guard[0].pose(-2.71,-1.137,.42,t)
  guard[1].pose(2.574,-2.091,-.431,t)
  worker.root.visible=!!s.order
  if(s.order){const [x,z]=lots[s.order.lot].at;worker.pose(x+.491,z+2.507,pi,t,0,1,.149)}
  const q=task(s)
  enemies.forEach((a,j)=>{
   a.root.visible=q.action==='defend'&&(!f||f.hits<(3-j)*2)
   if(a.root.visible){
    const [x,z]=lots[q.where as Lot].at
    a.pose(x+1.274*(j-1),z+1.079+(f?Math.sin(t*3)*.474:0),.3,t,+!!f,+!!f,.215)
   }
  })
 }
}
function map(root:T.Group){
 batch(root,terrain)
 batch(root,g=>token(g,'home',true),home[0],0,home[1]);shade(root,...home,10,9,.146)
 const places=keys(sites).map(k=>{
  const [x,z]=sites[k].at;shade(root,x,z,6.85,6.4,.146)
  const list=[false,true].map(won=>batch(root,g=>token(g,k,won),x,0,z))
  return (s:State)=>{list[1].visible=s.owned.includes(k);list[0].visible=!list[1].visible}
 })
 const party=actor(root,'guard',.626,3)
 const line=Array.from({length:19},()=>batch(root,g=>{
  for(const i of [-1,1])box(g,0x009e98,.1*i,0,0,.179,.068,.435).rotation.y=-i*.86
 }))
 return (s:State,t:number)=>{
  places.forEach(fn=>fn(s))
  const m=s.march
  for(const a of party)a.root.visible=!!m
  for(const a of line)a.visible=!!m
  if(!m)return
  const r=route(m.site),f=1-m.left/m.time
  line.forEach((a,i)=>{
   const u=.107+.802*(i+(t*3%1))/19,pt=along(r,u)
   a.position.set(pt[0],.151,pt[1]);a.rotation.y=heading(pt,along(r,u+.024))
  })
  party.forEach((a,j)=>travel(a,r,.173+.739*f-.058*j,t,.267))
 }
}
export class View{
 canvas:HTMLCanvasElement
 renderer:T.WebGLRenderer
 scene=new T.Scene()
 camera=new T.OrthographicCamera(-8,8,14,-14,.1,140)
 focus:Point=[0,0]
 software=false
 width=16;pitch=.717
 kind:Scene='prison'
 root={prison:new T.Group(),city:new T.Group(),world:new T.Group()}
 jail:ReturnType<typeof indoor>
 town?:ReturnType<typeof town>
 map?:ReturnType<typeof map>
 constructor(canvas:HTMLCanvasElement){
  this.canvas=canvas
  const r=this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const gl=r.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  this.software=!!info&&/SwiftShader|llvmpipe|Microsoft Basic/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  r.setClearColor(0xedd193)
  r.shadowMap.enabled=true;r.shadowMap.type=this.software?T.PCFSoftShadowMap:T.PCFShadowMap
  const sun=put(this.scene,new T.DirectionalLight(0xffeed9,2.24),-12,18,-4)
  sun.castShadow=true;const res=this.software?1024:1536
  sun.shadow.mapSize.set(res,res);sun.shadow.radius=3.15
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:23,bottom:-23,near:.2,far:56})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.029
  this.scene.add(new T.HemisphereLight(0xfffced,0xffd6bb,1.41))
  put(this.scene,new T.DirectionalLight(0xe0e1ff,1.21),-3,4,10)
  this.scene.add(...Object.values(this.root))
  this.root.prison.rotation.y=.276
  this.jail=indoor(this.root.prison)
  this.resize()
 }
 resize(){
  const w=Math.min(Math.max(this.canvas.clientWidth*devicePixelRatio,this.software?486:686),this.software?720:1152)
  this.renderer.setSize(w,w*H/W,false)
 }
 project(pt:Point,y=0):Point{
  if(this.kind==='prison')pt=rotate(pt,.276)
  return [W/2+(pt[0]-this.focus[0])*W/this.width,H/2+((pt[1]-this.focus[1])*Math.sin(this.pitch)-y*Math.cos(this.pitch))*W/this.width]
 }
 unproject(x:number,y:number):Point{
  return rotate([this.focus[0]+(x-W/2)*this.width/W,this.focus[1]+(y-H/2)*this.width/W/Math.sin(this.pitch)],this.kind==='prison'?-.276:0)
 }
 draw(s:State,dt:number,work:boolean,f:Fight|null){
  const kind=s.scene,t=s.clock,prison=kind==='prison',k=kind!==this.kind?1:1-Math.exp(-dt*6)
  this.kind=kind
  for(const id of keys(this.root))this.root[id].visible=kind===id
  this.width=prison?14.46:kind==='city'?19.46:20.43
  this.pitch=prison?.644:.771
  const goal:Point=prison?rotate([s.pos[0]*.752,s.pos[1]*.675],.276):kind==='city'?[0,.51]:[0,-.631]
  this.focus[0]+=(goal[0]-this.focus[0])*k;this.focus[1]+=(goal[1]-this.focus[1])*k
  const cam=this.camera,w=this.width/2,h=w*H/W
  Object.assign(cam,{left:-w,right:w,top:h,bottom:-h})
  cam.position.set(this.focus[0],55*Math.sin(this.pitch),55*Math.cos(this.pitch)+this.focus[1])
  cam.lookAt(this.focus[0],0,this.focus[1]);cam.updateProjectionMatrix()
  if(prison)this.jail(s,t,dt,work)
  if(kind==='city')(this.town??=town(this.root.city))(s,t,f)
  if(kind==='world')(this.map??=map(this.root.world))(s,t)
  this.renderer.render(this.scene,cam)
 }
}
