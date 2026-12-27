import * as T from 'three'
import {rng} from './kit'

// Separate the heel and the broad forefoot, with gaps in the straw weave.
// PlaneGeometry is laid flat with the bottom of the canvas pointing along +Z.
function sole(c:CanvasRenderingContext2D,index:number){
 const rand=rng(149+index*311)
 c.save()
 c.translate(index*128+64,0)
 c.scale(index%2?1:-1,1)
 c.translate(-64,0)
 c.fillStyle=['#3d2118','#4b291b','#5d331b','#42271b'][index]
 c.beginPath()
 c.moveTo(44,52)
 c.bezierCurveTo(36,17,49,13,63,13)
 c.bezierCurveTo(84,13,90,28,82,51)
 c.quadraticCurveTo(61,45,44,52)
 c.moveTo(43,61)
 c.bezierCurveTo(33,87,35,113,56,115)
 c.bezierCurveTo(92,119,98,95,84,59)
 c.quadraticCurveTo(66,54,43,61)
 c.fill()
 for(let i=0;i<39+index*3;i++){
  const a=rand()*2*Math.PI,d=i<31?1:1.18+.55*rand()
  const r=1.3+rand()*5.6
  c.fillStyle=i%4?'#462619':'#93522c'
  c.beginPath()
  c.ellipse(64+27*d*Math.cos(a),64+47*Math.sin(a),r,.75*r,a,0,2*Math.PI)
  c.fill()
 }
 c.globalCompositeOperation='destination-out'
 c.fillStyle='#000b'
 for(let i=0;i<10;i++)c.fillRect(34+rand()*33,18+i*10,8+25*rand(),1+rand()*4)
 c.restore()
}
function soles(){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=128
 for(let i=0;i<4;i++)sole(canvas.getContext('2d')!,i)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}

// A fixed-size pool, one draw call. Work in stage-local metres so the same
// spacing survives the change of scale from the road to the live city.
export function mudTracks(root:T.Group,site:'road'|'gate'|'hall'|'cell'){
 const map=soles(),capacity=96,rand=rng(513)
 const paint=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 const plane=new T.PlaneGeometry(.46,.45).rotateX(-Math.PI/2)
 const soleIndex=Float32Array.from({length:capacity},(_,i)=>i%2+(rand()<.5?0:2))
 plane.setAttribute('soleIndex',new T.InstancedBufferAttribute(soleIndex,1))
 paint.onBeforeCompile=s=>{
  s.vertexShader='attribute float soleIndex;\n'+s.vertexShader.replace('#include <uv_vertex>',
   '#include <uv_vertex>\n vMapUv.x=(vMapUv.x+soleIndex)*.25;')
 }
 const marks=new T.InstancedMesh(plane,paint,capacity),step=new T.Object3D()
 marks.name='弥七的泥脚印'
 marks.count=0
 marks.frustumCulled=false
 marks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(marks)
 let previousX=NaN,previousZ=NaN,next=.17,count=0
 function stamp(x:number,z:number,yaw:number){
  const side=count%2?-1:1,width=side*(.14+.036*rand())
  x+=width*Math.cos(yaw)
  z-=width*Math.sin(yaw)
  let y=site==='cell'?.007:.086,length=1
  if(site==='hall'){
   // Stone approach, wood floor and the slightly raised rugs and emblems.
   y=z>24.55?-.008:x>12.3&&x<15.52?.114:Math.abs(x)<1.55?.092:.063
  }else if(site==='gate'&&z< -1.02){
   // The actor climbs a continuous slope, but each sole rests on a tread.
   const tread=T.MathUtils.clamp(Math.ceil((z+2.88)/.311),0,6)
   y=1.036-tread*.139
   z=-3.03+tread*.311
   length=.71
  }
  step.position.set(x,y,z)
  step.rotation.y=yaw+side*(.025+.155*rand())
  step.scale.set(.93+.16*rand(),1,length*(.93+.15*rand()))
  step.updateMatrix()
  marks.setMatrixAt(count++%capacity,step.matrix)
  marks.count=Math.min(count,capacity)
  marks.instanceMatrix.needsUpdate=true
 }
 function walk(x:number,z:number,stride=.77){
  const dx=x-previousX,dz=z-previousZ,d=Math.hypot(dx,dz)
  // Distance, not the scene clock, advances the two feet. Never connect
  // opposite sides of a camera cut, a warp or a restored save.
  if(d>0&&d<1.5){
   while(next<=d){
    stamp(previousX+dx*next/d,previousZ+dz*next/d,Math.atan2(dx,dz))
    next+=stride
   }
   next-=d
  }else if(d>=1.5)next=.17
  previousX=x;previousZ=z
 }
 return {walk,
  fade(dt:number){
   paint.opacity=Math.max(0,paint.opacity-dt/12)
   return paint.opacity===0
  },
  dispose(){
   marks.removeFromParent()
   marks.dispose();plane.dispose();paint.dispose();map.dispose()
  }
 }
}
