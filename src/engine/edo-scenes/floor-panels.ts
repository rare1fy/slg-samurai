import {BufferGeometry,Color,Float32BufferAttribute,Mesh,MeshLambertMaterial,type Group} from 'three'

const material=new MeshLambertMaterial({vertexColors:true})
type Grain={x:number,z:number,length:number}

// A geometric gap exposes a dark vertical face for a single sample as the
// camera moves. Keep the floor continuous and feather the joint on its top
// surface. All colours are linear and survive the room's static mesh bake.
export function floorPanels(joint:number){
 const pos:number[]=[],rgb:number[]=[],normals:number[]=[],indices:number[]=[]
 const edge=new Color(joint),paint=new Color()
 function point(x:number,z:number,c:Color){
  pos.push(x,0,z);rgb.push(c.r,c.g,c.b);normals.push(0,1,0)
 }
 function rectangle(x:number,z:number,w:number,d:number,c:Color){
  const start=pos.length/3
  point(x-w,z-d,c);point(x-w,z+d,c)
  point(x+w,z+d,c);point(x+w,z-d,c)
  return start
 }
 // Both loops run counterclockwise as seen from above.
 function border(outer:number,inner:number){
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   indices.push(outer+i,outer+j,inner+j,outer+i,inner+j,inner+i)
  }
 }
 function panel(x:number,z:number,width:number,depth:number,color:number,grain?:Grain){
  const w=width/2,d=depth/2,bevel=Math.min(.032,w*.46,d*.46)
  const rim=rectangle(x,z,w,d,edge)
  const face=rectangle(x,z,w-bevel,d-bevel,paint.setHex(color))
  border(rim,face)
  if(!grain){
   indices.push(face,face+1,face+2,face,face+2,face+3)
   return
  }
  // An inset strip fades into the plank instead of floating above it.
  const half=grain.length/2,mid=grain.z
  const a=rectangle(grain.x,mid,half,.024,paint)
  border(face,a)
  paint.multiplyScalar(.78)
  point(grain.x-half+.045,mid,paint)
  point(grain.x+half-.045,mid,paint)
  indices.push(a,a+1,a+4, a+1,a+2,a+5, a+1,a+5,a+4,
   a+2,a+3,a+5, a+3,a,a+4, a+3,a+4,a+5)
 }
 function install(parent:Group,x=0,y=0,z=0){
  if(!pos.length)return
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3))
  geometry.setAttribute('color',new Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  const mesh=new Mesh(geometry,material)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.position.set(x,y,z)
  parent.add(mesh)
 }
 return {panel,install}
}
