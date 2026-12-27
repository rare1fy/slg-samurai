import * as T from 'three'
import type {Person} from './people'

// A short hemp line threaded through the tied wrists. Keep all rings in one
// mesh. Navigable floor strips describe feet, never the route between hands.
const spans=12,sides=7
const radial=Array.from({length:sides},(_,i)=>{
 const a=i*2*Math.PI/sides
 return [Math.cos(a),Math.sin(a)]
})

export function tether(root:T.Group,name:string,hand:'R'|'L'='R'){
 const count=(spans+1)*sides
 const attr=()=>new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const vertices=attr(),normals=attr(),indices:number[]=[]
 for(let j=0;j<spans;j++)for(let i=0;i<sides;i++){
  const a=j*sides+i,b=j*sides+(i+1)%sides
  indices.push(a,b,b+sides,a,b+sides,a+sides)
 }
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',vertices).setAttribute('normal',normals).setIndex(indices)
 const line=new T.Mesh(shape,new T.MeshLambertMaterial({color:0xb68049}))
 line.name=name
 line.visible=false
 line.frustumCulled=false
 line.userData.noCut=true
 root.add(line)
 const a=new T.Vector3(),b=new T.Vector3(),other=new T.Vector3(),grip=new T.Vector3()
 let lead:Person|undefined,tail:Person|undefined
 let lastLead:Person|undefined,lastTail:Person|undefined,sag=0
 function link(front?:Person,rear?:Person){
  lead=front;tail=rear
  tail?.bound()
 }
 function draw(dt:number){
  const changed=lead!==lastLead||tail!==lastTail
  lastLead=lead;lastTail=tail
  line.visible=!!lead?.root.visible&&!!tail?.root.visible
  if(!line.visible||!lead||!tail)return

  // Pose and facing are final here. Ease the arm offset, never the two
  // attachment points, so a moving cuff and the rope cannot part company.
  tail.grip.L.getWorldPosition(b).lerp(tail.grip.R.getWorldPosition(other),.5)
  const torso=lead.nodes.Torso
  torso.worldToLocal(other.copy(b))
  const gap=Math.hypot(other.x,other.z)||1
  const tight=T.MathUtils.smoothstep(gap,.78,1.76)
  const side=other.x/gap,front=other.z/gap
  const sign=hand==='R'?-1:1
  a.set(sign*.385+side*(front<0&&side*sign<0?.036:.163),-.088+.073*tight,.039+front*(.23+.12*tight))
  root.worldToLocal(torso.localToWorld(a)).sub(lead.root.position)
  grip.lerp(a,changed?1:1-Math.exp(-dt*19))
  lead.reach(hand,a.copy(grip).add(lead.root.position),root)
  root.worldToLocal(lead.grip[hand].getWorldPosition(a))
  root.worldToLocal(b)

  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,h=Math.hypot(dx,dz)
  // A quadratic through a control point 0.5 below the midpoint reaches
  // half that depth. Shorten the drop only when the hands almost meet.
  const drop=Math.min(.25,h*.42)
  sag+=(drop-sag)*(changed?1:1-Math.exp(-dt*16))
  // Parabolic sag vanishes at both knots. An orthogonal frame along the
  // tangent keeps the line round even when viewed nearly end-on.
  const x=h>1e-6?dx/h:1,z=h>1e-6?dz/h:0,r=.037
  for(let j=0;j<=spans;j++){
   const u=j/spans,slope=dy-4*sag*(1-2*u),length=Math.hypot(h,slope)||1
   const y=a.y+u*dy-4*u*(1-u)*sag
   for(let i=0;i<sides;i++){
    const [c,s]=radial[i],k=j*sides+i
    const nx=c*z-s*x*slope/length,ny=s*h/length,nz=-c*x-s*z*slope/length
    vertices.setXYZ(k,a.x+u*dx+r*nx,y+r*ny,a.z+u*dz+r*nz)
    normals.setXYZ(k,nx,ny,nz)
   }
  }
  vertices.needsUpdate=normals.needsUpdate=true
 }
 return Object.assign(link,{draw})
}
