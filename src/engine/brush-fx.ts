import * as T from 'three'

const palette=new Map<number,T.Color>()
const ribbonPos=new T.Vector3()
const paint=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
paint.forceSinglePass=true

// A small dynamic triangle batch per active scene. RGBA vertices give each
// stroke a dense centre and soft, broken ends without a texture or a light.
export class BrushFX {
 private position:T.BufferAttribute
 private rgba:T.BufferAttribute
 private mesh:T.Mesh
 private count=0
 constructor(parent:T.Object3D,triangles=640){
  const geo=new T.BufferGeometry()
  this.position=new T.BufferAttribute(new Float32Array(triangles*9),3).setUsage(T.DynamicDrawUsage)
  this.rgba=new T.BufferAttribute(new Float32Array(triangles*12),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',this.position);geo.setAttribute('color',this.rgba)
  this.mesh=new T.Mesh(geo,paint)
  this.mesh.visible=false;this.mesh.frustumCulled=false
  this.mesh.userData.noCut=true
  parent.add(this.mesh)
 }
 begin(){this.count=0}
 dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose()}
 end(){
  const n=Math.min(this.count,this.position.count)
  this.mesh.visible=n>0
  if(!n)return
  this.mesh.geometry.setDrawRange(0,n)
  this.position.clearUpdateRanges();this.position.addUpdateRange(0,n*3);this.position.needsUpdate=true
  this.rgba.clearUpdateRanges();this.rgba.addUpdateRange(0,n*4);this.rgba.needsUpdate=true
 }
 private vertex(x:number,y:number,z:number,tint:number,alpha:number){
  let c=palette.get(tint)
  if(!c){c=new T.Color(tint);palette.set(tint,c)}
  this.position.setXYZ(this.count,x,y,z)
  this.rgba.setXYZW(this.count++,c.r,c.g,c.b,Math.max(0,Math.min(1,alpha)))
 }
 // Connect successive sections of a curved stroke. Width is perpendicular
 // to the path in the projected X / (Y-Z) plane.
 ribbon(sections:number,x:number,y:number,z:number,c:number,edge:number,
        path:(u:number,p:T.Vector3)=>number,opacity:number){
  const p=ribbonPos.set(x,y,z)
  let ax=x,ay=y,az=z,bx=x,by=y,bz=z
  for(let i=1;i<=sections;i++){
   const u=i/sections,w=path(u,p)
   const v=.75*(p.y-y)-.66*(p.z-z),k=w/(Math.hypot(p.x-x,v)||1)
   const dx=-v*k,dy=.71*(p.x-x)*k
   const lx=p.x+dx,ly=p.y+dy,lz=p.z-dy,rx=p.x-dx,ry=p.y-dy,rz=p.z+dy
   this.vertex(ax,ay,az,c,opacity);this.vertex(lx,ly,lz,c,opacity);this.vertex(bx,by,bz,edge,opacity*.34)
   this.vertex(bx,by,bz,edge,opacity*.34);this.vertex(lx,ly,lz,c,opacity);this.vertex(rx,ry,rz,edge,opacity*.34)
   ax=lx;ay=ly;az=lz;bx=rx;by=ry;bz=rz;x=p.x;y=p.y;z=p.z
  }
 }
 // Tapered stroke parallel to (dx,dy,dz), with a narrow second facet.
 stroke(x:number,y:number,z:number,dx:number,dy:number,dz:number,r:number,c:number,edge:number,a=1){
  if(a<.012||r<=0)return
  const u=dx,v=.75*dy-.66*dz,k=r/(Math.hypot(u,v)||1)
  const ex=-v*k,ey=.71*u*k,ez=-.71*u*k
  this.vertex(x,y,z,c,a);this.vertex(x+ex,y+ey,z+ez,edge,a*.77)
  this.vertex(x+dx,y+dy,z+dz,c,a*.19)
  this.vertex(x+dx,y+dy,z+dz,c,a*.19);this.vertex(x-ex,y-ey,z-ez,c,a)
  this.vertex(x+ex*.08,y+ey*.08,z+ez*.08,edge,a)
  this.vertex(x-ex,y-ey,z-ez,c,a);this.vertex(x+ex,y+ey,z+ez,edge,a)
  this.vertex(x-.32*dx,y-.32*dy,z-.32*dz,edge,a*.46)
 }
 // Irregular wash. tilt=0 puts a stain on the floor, 1 stands it up.
 wash(x:number,y:number,z:number,w:number,h:number,c:number,a:number,seed:number,tilt=.72,edge=0){
  if(a<.012||w<=0||h<=0)return
  const depth=Math.sqrt(1-tilt*tilt)
  let px=0,py=0,pz=0
  for(let i=0;i<=12;i++){
   const t=i*Math.PI/6,rad=1+.13*Math.sin(5*t+seed)+.087*Math.cos(3*t-seed)
   const nx=x+w*rad*Math.cos(t),dy=h*rad*Math.sin(t),ny=y+dy*tilt,nz=z-dy*depth
   if(i){
    this.vertex(x,y,z,c,a);this.vertex(px,py,pz,c,edge*a);this.vertex(nx,ny,nz,c,edge*a)
   }
   px=nx;py=ny;pz=nz
  }
 }
 arc(x:number,y:number,z:number,r:number,width:number,start:number,len:number,c:number,a:number){
  if(a<.012||width<=0)return
  const steps=Math.ceil(5*Math.abs(len))
  let px=x+r*Math.cos(start),pz=z+r*Math.sin(start),qx=px,qz=pz,v=0
  for(let i=1;i<=steps;i++){
   const u=i/steps,t=start+u*len,weight=Math.sin(u*Math.PI)**.52
   const dx=Math.cos(t),dz=Math.sin(t),inner=r-width*weight
   const nx=x+r*dx,nz=z+r*dz,ix=x+inner*dx,iz=z+inner*dz
   this.vertex(px,y,pz,c,v);this.vertex(nx,y,nz,c,a*weight);this.vertex(qx,y,qz,c,0)
   this.vertex(nx,y,nz,c,a*weight);this.vertex(ix,y,iz,c,0);this.vertex(qx,y,qz,c,0)
   px=nx;pz=nz;qx=ix;qz=iz;v=a*weight
  }
 }
 // Ground dust scuffs and flying grit share an origin but settle at
 // different rates. Sampling by age makes cuts and replays deterministic.
 dust(x:number,y:number,z:number,age:number,size:number,seed=1){
  if(age<0||age>=.67)return
  const u=age/.67
  for(let j=0;j<7;j++){
   const dir=seed+j*2.4,d=size*(.12+.74*(1-(1-u)**4))*(.77+.21*Math.cos(j))
   const dx=Math.cos(dir),dz=Math.sin(dir),r=size*(.13+.34*u)
   this.wash(x+dx*d,y+.38*r,z+dz*d,r,r*.68,j%2?0xd39b5e:0xf9dcac,.63*(1-u)**1.7,j+u)
   const f=u*(1.4+.1*j)
   if(f<1)this.stroke(x+dx*d*1.2,y+size*f*(1-f)*1.53,z+dz*d*1.2,
     dx*.12*size,(1-2*f)*size*.07,dz*.12*size,.032*size,0x643d29,0xd09052,1-f)
  }
 }
 // Sheriff-Wars style room/building activation & upgrade celebration burst:
 // expanding double golden rings, ascending light pillar sparkles & base dust settle.
 upgradeBurst(x:number,y:number,z:number,age:number,radius=2.6,accent=0xffd86b){
  if(age<0||age>=1.18)return
  const u=age/1.18
  const expand=1-(1-u)**3.2
  const fade=1-u*u
  // Ground golden glow wash
  this.wash(x,y+.05,z,radius*(.55+.55*expand),radius*(.55+.55*expand),accent,.48*(1-u)**1.4,x+z,0,.22)
  // Double expanding golden shockwave rings
  const r1=radius*(.28+1.04*expand)
  for(let j=0;j<4;j++)this.arc(x,y+.11,z,r1,.24*(1-u),j*Math.PI/2+u*.9,1.35,0xfff3be,.95*fade)
  if(age>.12){
   const u2=(age-.12)/1.06,e2=1-(1-u2)**2.8
   const r2=radius*(.2+.92*e2)
   for(let j=0;j<4;j++)this.arc(x,y+.14,z,r2,.16*(1-u2),j*Math.PI/2-u2*1.1,1.2,accent,.82*(1-u2*u2))
  }
  // Rising vertical light shafts around perimeter
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4+u*.65,ringR=radius*(.52+.24*expand)
   const lift=(.3+u*2.8)*(.82+.28*Math.sin(j*2.1))
   const h=(.65+.55*(1-u))*Math.min(1,age*6)
   const alpha=.78*(1-u)**1.3
   this.stroke(x+Math.cos(a)*ringR,y+lift*.45,z+Math.sin(a)*ringR,0,h,0,.095*(1-.45*u),0xfffbe0,accent,alpha)
  }
  // Sparkling golden confetti fountain
  for(let j=0;j<16;j++){
   const v=Math.max(0,u*(1+.18*(j%3))-.04*(j%2))
   if(v>=1)continue
   const a=j*2.39996+u*.4,d=radius*(.24+(.68+(j%4)*.14)*(1-(1-v)**2.6))
   const py=y+.22+v*(1-v)*(3.6+radius*.45+(j%5)*.32)+v*.55
   const hot=j%3===0?0xffffff:j%3===1?0xffe896:0x8be8d8
   const edge=j%3===2?0x26a69a:0xe38b24
   this.stroke(x+Math.cos(a)*d,py,z+Math.sin(a)*d,
    Math.cos(a)*.14,(1.2-2*v)*.24,Math.sin(a)*.14,.065*(1-.5*v),hot,edge,1-v**2.4)
  }
  // Crisp settling dust puff on early impact
  if(age<.66)this.dust(x,y+.04,z,age,radius*.52,x*3+z)
 }
}
// Juicy elastic pop-in scale curve matching Sheriff Wars RoomVisualPresenter live spawn.
export function popScale(age:number){
 if(age<0||age>=.52)return 1
 const u=age/.52
 if(u<.42){
  const k=u/.42
  return .76+.32*(1-(1-k)**3) // 0.76 -> 1.08
 }
 const k=(u-.42)/.58
 return 1.08-.08*k-Math.sin(k*Math.PI)*.022 // gentle settle 1.08 -> 0.985 -> 1.0
}
