import * as T from 'three'
import {Person} from './people'
import type {Role} from './people'
import {put} from './kit'
import type {Speaker} from '../story'

export function portraits(){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1.531,1.531,1.531,-1.531,.1,25)
 const group=new T.Group()
 scene.add(group,new T.HemisphereLight(0xffefd0,0xffd5c0,1.82))
 put(scene,new T.DirectionalLight(0xfff4e0,1.954),-4,6,5)
 put(scene,new T.DirectionalLight(0xc0d3ff,.761),4,2,3)
 cam.position.set(0,2.512,8);cam.lookAt(0,1.489,0)
 const roles:Record<Speaker,Role>={lord:'lord',elder:'elder',carpenter:'carpenter',guard:'guard',gang:'bandit',farmer:'farmer'}
 const cache=new Map<Role,Person>()
 const medallion=new T.Group();scene.add(medallion)
 medallion.position.set(0,1.326,-1.486)
 for(const [r,c,z] of [[1.358,0x462d29,0],[1.32,0xf4c577,.04],[1.268,0x28314b,.08],[1.18,0xb3422d,.12]]){
  put(medallion,new T.Mesh(new T.CircleGeometry(r,52),new T.MeshBasicMaterial({color:c})),0,0,z)
 }
 return (r:T.WebGLRenderer,speaker:Speaker,t:number,prisonClothes:boolean)=>{
  const role=prisonClothes&&speaker==='gang'?'genji':prisonClothes&&speaker==='carpenter'?'inmate':roles[speaker]
  if(!cache.has(role))cache.set(role,new Person(group,role,role==='lord'?1.067:1.133))
  for(const [id,p] of cache)p.root.visible=role===id
  const actor=cache.get(role)!,left=speaker==='lord'
  actor.pose(0,0,left?.415:-.4,t,0,0,.043)
  actor.rig.children[2].rotation.x=-.58+.125*Math.sin(t*6.1)
  actor.rig.children[0].rotation.x=.087+.014*Math.sin(t*7)
  const size=r.getSize(new T.Vector2()),dim=size.x*.441
  r.autoClear=false
  r.setViewport(left?-.012*size.x:size.x*1.012-dim,size.y*.174,dim,dim)
  r.clearDepth();r.render(scene,cam)
  r.setViewport(0,0,size.x,size.y);r.autoClear=true
 }
}
