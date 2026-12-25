import * as T from 'three'

// Both glyphs lie on the walkable floor. Opaque models populate the depth
// buffer first. The trail blends before transparent scenery and costume layers.
export function makeTrail(parent,dotUrl){
 const floor=new T.Group()
 floor.name='地面路线'
 parent.add(floor)
 const shape=new T.PlaneGeometry(1,1)
 const pen=document.createElement('canvas')
 pen.width=pen.height=96
 const c=pen.getContext('2d')
 c.beginPath()
 c.moveTo(6,48);c.lineTo(48,9);c.lineTo(90,48);c.lineTo(90,84)
 c.lineTo(48,49);c.lineTo(6,84);c.closePath()
 c.fillStyle='#fae5b5';c.fill()
 c.lineJoin='round';c.lineWidth=6;c.strokeStyle='#794a2b';c.stroke()
 const layer=(name,map,size,count)=>{
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthTest:true,
   depthWrite:false,alphaTest:.03,toneMapped:false})
  const mesh=new T.InstancedMesh(shape,mat,count)
  mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.renderOrder=-5
  mesh.count=0
  mesh.userData.width=size
  mesh.raycast=()=>{}
  floor.add(mesh)
  return mesh
 }
 const dots=layer('路径点',new T.TextureLoader().load(dotUrl),.275,160)
 const arrows=layer('路线箭头',new T.CanvasTexture(pen),.325,8)
 const pose=new T.Object3D()
 function put(mesh,x,z,yaw){
  if(mesh.count>=mesh.instanceMatrix.count)return
  pose.position.set(x,.114,z)
  pose.rotation.set(-Math.PI/2,yaw,0,'YXZ')
  pose.scale.setScalar(mesh.userData.width)
  pose.updateMatrix()
  mesh.setMatrixAt(mesh.count++,pose.matrix)
 }
 let last=''
 return function draw(route,priced=false){
  floor.visible=!!route&&route.length>1
  if(!floor.visible){last='';return}
  const a=route[0],b=route[route.length-1]
  const id=a[0]+','+a[1]+'>'+b[0]+','+b[1]+'/'+priced
  if(id===last)return
  last=id
  const fade=T.MathUtils.clamp((Math.hypot(a[0]-b[0],a[1]-b[1])-.58)/1.15,0,1)
  dots.count=arrows.count=0
  for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],dx=route[i][0]-x,dz=route[i][1]-z
   const length=Math.hypot(dx,dz)
   const end=length-(priced&&i===route.length-1?1.02:.36)
   for(let d=.58;d<end;d+=.5){
    put(d<.6?arrows:dots,x+d*dx/length,z+d*dz/length,Math.atan2(-dx,-dz))
   }
  }
  for(const m of [dots,arrows]){
   m.material.opacity=fade
   m.instanceMatrix.needsUpdate=true
  }
 }
}
