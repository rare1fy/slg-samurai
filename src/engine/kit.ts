import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const pi=Math.PI
export const oak=0xae6236,cedar=0x7c422c,dark=0x512f2b,cream=0xffebcd,
 tile=0x48456a,mid=0x63618a,ink=0x28283e,rust=0xd23e25,gold=0xffbc29,teal=0x148481,stone=0xd3ae8e
export function put<TObj extends T.Object3D>(parent:T.Object3D,obj:TObj,x=0,y=0,z=0,ry=0){
 parent.add(obj);obj.position.set(x,y,z);obj.rotation.y=ry;return obj
}
export function group(p:T.Object3D,x=0,y=0,z=0,ry=0){
 return put(p,new T.Group(),x,y,z,ry)
}
const shapes=new Map<string,T.BufferGeometry>(),paints=new Map<number,T.MeshLambertMaterial>()
function geo(key:string,make:()=>T.BufferGeometry){
 if(!shapes.has(key))shapes.set(key,make())
 return shapes.get(key)!
}
function solid(p:T.Object3D,shape:T.BufferGeometry,c:number,x:number,y:number,z:number){
 if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c}))
 const m=put(p,new T.Mesh(shape,paints.get(c)!),x,y,z)
 m.castShadow=m.receiveShadow=true
 return m
}
export function box(p:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,r=.045){
 const shape=geo([w,h,d,r].join(':'),()=>r>0?new RoundedBoxGeometry(w,h,d,1,Math.min(w*.45,h*.45,d*.45,r)):new T.BoxGeometry(w,h,d))
 return solid(p,shape,c,x,y,z)
}
export function cyl(p:T.Object3D,c:number,x:number,y:number,z:number,r:number,h:number,b=r,n=16){
 return solid(p,geo('c'+[r,h,b,n].join(),()=>new T.CylinderGeometry(r,b,h,n)),c,x,y,z)
}
export function puff(p:T.Object3D,c:number,x:number,y:number,z:number,w:number,h=w,d=w){
 const o=solid(p,geo('p',()=>new T.DodecahedronGeometry(1,1)),c,x,y,z)
 o.scale.set(w,h,d);return o
}
export function torus(p:T.Object3D,c:number,x:number,y:number,z:number,r:number,t:number,end=pi*2){
 return solid(p,geo('t'+[r,t,end].join(),()=>new T.TorusGeometry(r,t,8,24,end)),c,x,y,z)
}
const batchMaterial=new T.MeshLambertMaterial({vertexColors:true})
// Bake static local pieces into a single indexed draw. Reuse character meshes across rigs.
export function bake(root:T.Group){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(),vert=new T.Vector3(),mat=new T.Matrix4(),normal=new T.Matrix3()
 const pos:number[]=[],norm:number[]=[],color:number[]=[],idx:number[]=[]
 // Keep paper light centres in the batch's local space when merging a room.
 const lanterns:T.Vector3[]=[]
 root.traverse(o=>{
  if(o.userData.paperLantern)lanterns.push(new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv))
  if(!(o instanceof T.Mesh))return
  mat.multiplyMatrices(inv,o.matrixWorld);normal.getNormalMatrix(mat)
  if(o.userData.lanterns)for(const p of o.userData.lanterns)lanterns.push(new T.Vector3().copy(p).applyMatrix4(mat))
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color
  const base=pos.length/3,tint=o.material.color
  for(let i=0;i<p.count;i++){
   vert.fromBufferAttribute(p,i).applyMatrix4(mat)
   pos.push(vert.x,vert.y,vert.z)
   vert.fromBufferAttribute(n,i).applyMatrix3(normal).normalize()
   norm.push(vert.x,vert.y,vert.z)
   if(c)color.push(c.getX(i),c.getY(i),c.getZ(i))
   else color.push(tint.r,tint.g,tint.b)
  }
  for(let i=0;i<(g.index?.count??p.count);i++)idx.push(base+(g.index?g.index.getX(i):i))
 })
 root.clear()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(idx)
 const mesh=put(root,new T.Mesh(g,batchMaterial))
 if(lanterns.length)mesh.userData.lanterns=lanterns
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
const blobs=new Map<number,T.MeshBasicMaterial>()
const plane=new T.PlaneGeometry(1,1)
export function shade(p:T.Object3D,x:number,z:number,w:number,d:number,y=.021,opacity=.41){
 if(!blobs.has(opacity)){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96
  const c=canvas.getContext('2d')!,gr=c.createRadialGradient(48,48,0,48,48,48)
  gr.addColorStop(0,'#0d1420ee');gr.addColorStop(.52,'#0d142088');gr.addColorStop(1,'#0d142000')
  c.fillStyle=gr;c.fillRect(0,0,96,96)
  blobs.set(opacity,new T.MeshBasicMaterial({
   map:new T.CanvasTexture(canvas),transparent:true,opacity,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3
  }))
 }
 const a=put(p,new T.Mesh(plane,blobs.get(opacity)),x,y,z)
 a.rotation.x=-pi/2;a.scale.set(w,d,1);a.renderOrder=1;return a
}
export function rng(seed:number){
 return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
}
