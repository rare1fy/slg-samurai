import * as T from 'three'
import {pi,bake,group,put,box,cyl,puff,shade,gold,teal,cream,ink} from './engine/kit'
import {city,plot,wheel,terrain,token} from './engine/outdoors'
import {Person} from './engine/people'
import type {Role} from './engine/people'
import {posts,cells,keys,lots,sites,home,along,route,distance} from './design'
import type {Point,Scene,Lot} from './design'
import {task,free,targetPost} from './game'
import type {State} from './game'

export type Fight={lot:Lot,life:number,hits:number,time:number,cool:number}
const W=824,H=1464
import {jailSet} from './engine/jail'
import {portraits} from './engine/portraits'
import {scenes} from './story'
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
 const set=jailSet(root)
 const [lord]=actor(root,'lord',1.05),[elder]=actor(root,'elder',.932)
 const guards=actor(root,'guard',.872,5),clerks=actor(root,'clerk',.877,3)
 const [yachi]=actor(root,'carpenter',.934),[genji]=actor(root,'bandit',.95)
 const inmates=actor(root,'inmate',.92,9),[marked]=actor(root,'genji',.947)
 const [visitor]=actor(root,'farmer',.929)
 const pulse=group(root)
 ring(pulse,1.01,0xfff2bd,.083);ring(pulse,1.12,0xffae21,.046)
 const disk=put(pulse,new T.Mesh(new T.CircleGeometry(.988,36),new T.MeshBasicMaterial({transparent:true,color:0xfaaa31,opacity:.47,depthWrite:false})))
 disk.rotation.x=-pi/2
 const mark=ring(root,.867,0xffda68,.061)
 const rope=box(root,0x8d5832,0,1,0,.059,.069,1)
 const chips=batch(root,g=>{for(let j=-1;j<=1;j++)box(g,0xeab573,.45*j,0,.177*Math.cos(j*3),.157,.157,.199)})
 let last:Point=[0,0],yaw=-.32,prior=-1,followed=false,trail:Point[]=[],arrival=0,age=0
 return (s:State,t:number,dt:number,working:boolean)=>{
  set(s,dt,working)
  const i=s.step,pt=s.pos
  if(prior!==i){arrival=0;if(i===0||i<prior){age=0;yaw=-.32;followed=false}}
  age+=dt;arrival+=dt
  const moving=distance(last,pt)>.001&&prior>=0
  const target=targetPost(s)
  if(moving)yaw=heading(last,pt)
  else if(working&&target)yaw=heading(pt,posts[target].at)
  else yaw+=Math.atan2(Math.sin(-.34-yaw),Math.cos(-.34-yaw))*Math.min(1,dt*2.7)
  pulse.visible=!!target&&!s.dialogue
  if(target){
   const [x,z]=posts[target].gate;pulse.position.set(x,.119,z)
   pulse.scale.setScalar(.954+Math.sin(t*4)*.069)
  }
  mark.position.set(...[pt[0],.129,pt[1]] as [number,number,number])
  lord.pose(pt[0],pt[1],yaw,t,+moving,+working,.067)
  for(const a of [...inmates,...guards,...clerks,yachi,genji,marked,visitor])a.root.visible=false
  function show(a:Person,x:number,z:number,face=.16,work=0,walk=0,y=.09){
   a.root.visible=true;a.pose(x,z,face,t,walk,work,y)
  }
  function walk(a:Person,r:Point[],u:number){
   a.root.visible=true;travel(a,r,u,t,.06)
  }
  // The senior jailer approaches from the gate and takes his seat after the hand-over.
  if(i===0&&age<1.21)walk(elder,[[-1.36,24.47],[-1.693,20.719]],age/1.21)
  else if(i===0)show(elder,-1.694,20.722,1.148)
  else if(i===1&&arrival<1.61)walk(elder,[[-1.69,20.72],[-6.09,16.45],[-6.207,13.143]],arrival/1.61)
  else show(elder,-6.207,13.143,1.377,working&&target==='exit'?1:.15)
  if(i===2)show(guards[0],2.61,22.44,-.71)
  if(i===3&&arrival<1.71)walk(guards[0],[[2.54,22.38],[.8,23.56],[.77,28.44]],arrival/1.71)
  if(i===5){
   const u=Math.min(1,arrival/1.49)
   if(u<1){
    walk(guards[0],[[1.24,24.81],[1.12,18.55]],u)
    walk(genji,[[-.19,25.79],[-.89,19.06]],u)
   }else{show(guards[0],1.132,18.553,-.59);show(genji,-.892,19.053,.57)}
  }
  if(i>=6)show(guards[0],2.48,22.47,-.82)
  if(i===16||i===32)show(i===16?guards[2]:visitor,-1.66,18.72,.732)
  if(i>=7){
   const way:Point[]=[[1.42,24.6],[1.42,19.39],[4.153,19.39],[.344,19.39],[.344,24.6]]
   const u=s.idle/(i>=32?8:16)
   walk(guards[1],way,u);walk(inmates[7],way,(u+.875)%1)
  }
  if(i>=28)show(guards[3],-1.143,-7.957,.319)
  if(i>=29)show(guards[4],2.455,11.237,-.6)
  if(i>=30||i===29&&s.progress)show(clerks[0],-6.529,-18.327,.22,.476)
  if(i>=30)show(clerks[1],6.529,-18.327,-.22,.411)
  if(i>=31)show(clerks[2],2.678,-22.947,-.557)
  if(i>=2&&i<=4&&!s.escorting)show(yachi,6.697,20.653,-.53)
  if(i===6&&s.dialogue==='6')show(genji,-1.2,18.853,.74)
  else if(i>=6&&i<=8&&!s.escorting)show(genji,6.697,20.653,-.53)
  const aInCell=i>=5&&i<=10&&!(i===10&&s.escorting),bInCell=i>=9&&i<=13&&!(i===13&&s.escorting)
  if(aInCell)show(inmates[0],-3.38,5.39,.849)
  if(bInCell)show(marked,3.38,5.397,-.85)
  if(i===11||i===12&&!s.escorting)show(inmates[0],-6.469,-15.872,2.83)
  if(i===14&&!s.escorting)show(marked,-6.469,-15.872,2.83)
  if(i>=13&&i<17||i>=19)show(inmates[0],-3.655,-25.643,.17,1)
  if(i>=15&&i<17||i>=24)show(marked,3.63,-25.648,-.213,1)
  if(i===17){
   if(!s.progress&&!s.escorting)show(inmates[0],-1.72,-15.748,1.417)
   if(!s.progress||!s.leg)show(marked,-1.72,-17.756,1.361)
   if(s.progress)show(yachi,-5.465,16.194,.61)
   if(s.leg===2)show(genji,-6.741,16.423,.464)
  }
  if(i>=18&&i<21)show(yachi,-5.533,16.362,.28)
  if(i>=22){
   for(let j=0;j<s.cells;j++){
    const [x,z]=posts[cells[j]].at
    show(inmates[j+1],Math.sign(x)*3.331,z+.38,x>0?-.89:.819)
   }
   show(inmates[8],6.789,20.391,-.667)
  }
  const escort=i<2||s.escorting||free(s)&&s.duty>0
  rope.visible=escort
  if(escort){
   if(!followed||distance(pt,last)>4)trail=[[pt[0]+(i<2?1.192:0),pt[1]+1.627],[...pt]]
   if(moving)trail.push([...pt])
   let remain=1.785,back=trail[0]
   for(let j=trail.length-1;j>0;j--){
    const a=trail[j],b=trail[j-1],d=distance(a,b)
    if(d>=remain){
     back=[a[0]+(b[0]-a[0])*remain/d,a[1]+(b[1]-a[1])*remain/d]
     trail=trail.slice(j-1);break
    }
    remain-=d
   }
   const escortActor=i<2||i===4&&s.leg===1?yachi:i===8&&s.leg===1?genji:i===8||i===13||i===14||i===17&&s.progress?marked:inmates[0]
   show(escortActor,...back,moving?heading(back,pt):-.465,0,+moving)
   rope.position.set((pt[0]+back[0])*.5,.95,(pt[1]+back[1])*.5)
   rope.rotation.y=heading(back,pt);rope.scale.z=distance(pt,back)
  }
  chips.visible=working
  chips.position.set(pt[0],.36+(t*3%1)*1.14,pt[1]-.66);chips.rotation.y=t*7
  followed=escort;prior=i;last=[...pt]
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
 focus:Point=[0,19]
 faces=portraits()
 sun!:T.DirectionalLight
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
  const sun=this.sun=put(this.scene,new T.DirectionalLight(0xffeed9,2.24),-12,18,-4)
  sun.castShadow=true;const res=this.software?1024:1536
  sun.shadow.mapSize.set(res,res);sun.shadow.radius=3.15
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:23,bottom:-23,near:.2,far:56})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.029
  this.scene.add(new T.HemisphereLight(0xfffced,0xffd6bb,1.41))
  put(this.scene,new T.DirectionalLight(0xe0e1ff,1.21),-3,4,10)
  this.scene.add(...Object.values(this.root))
  this.scene.add(sun.target)
  this.jail=indoor(this.root.prison)
  this.resize()
 }
 resize(){
  const w=Math.min(Math.max(this.canvas.clientWidth*devicePixelRatio,this.software?486:686),this.software?720:1152)
  this.renderer.setSize(w,w*H/W,false)
 }
 project(pt:Point,y=0):Point{
  return [W/2+(pt[0]-this.focus[0])*W/this.width,H/2+((pt[1]-this.focus[1])*Math.sin(this.pitch)-y*Math.cos(this.pitch))*W/this.width]
 }
 unproject(x:number,y:number):Point{
  return [this.focus[0]+(x-W/2)*this.width/W,this.focus[1]+(y-H/2)*this.width/W/Math.sin(this.pitch)]
 }
 draw(s:State,dt:number,work:boolean,f:Fight|null){
  const kind=s.scene,t=s.clock,prison=kind==='prison',k=kind!==this.kind?1:1-Math.exp(-dt*6)
  this.kind=kind
  for(const id of keys(this.root))this.root[id].visible=kind===id
  const beat=scenes[s.dialogue],line=beat?.lines[s.line]
  const aim=line?.[2]??beat?.look
  const wTarget=prison?(aim?13.338:15.28):kind==='city'?19.46:20.43
  this.width+=(wTarget-this.width)*k
  this.pitch=prison?.864:.771
  const goal:Point=prison?(aim?[aim[0]*.74,aim[1]+2.057]:[s.pos[0]*.712,s.pos[1]-1.916]):
     kind==='city'?[0,.51]:[0,-.631]
  if(aim&&kind==='city'){goal[0]=aim[0]*.423;goal[1]=aim[1]*.58+1.5}
  this.focus[0]+=(goal[0]-this.focus[0])*k;this.focus[1]+=(goal[1]-this.focus[1])*k
  const cam=this.camera,w=this.width/2,h=w*H/W
  Object.assign(cam,{left:-w,right:w,top:h,bottom:-h})
  cam.position.set(this.focus[0],55*Math.sin(this.pitch),55*Math.cos(this.pitch)+this.focus[1])
  cam.lookAt(this.focus[0],0,this.focus[1]);cam.updateProjectionMatrix()
  if(prison)this.jail(s,t,dt,work)
  if(kind==='city')(this.town??=town(this.root.city))(s,t,f)
  if(kind==='world')(this.map??=map(this.root.world))(s,t)
  this.sun.position.z=this.focus[1]-4
  this.sun.target.position.z=this.focus[1]
  this.renderer.render(this.scene,cam)
  if(line)this.faces(this.renderer,line[0],t,s.step>=9&&s.step<18&&s.dialogue!=='first')
 }
}
