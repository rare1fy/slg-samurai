import type {View} from '../view'
import {drawWarm} from './warm-render'
import {adjustScene} from './frame-budget'

export type StationView=Pick<View,'scene'|'root'|'renderer'|'sun'|'perspective'>
// A cut can borrow a second lens on the station. Never relocate the save,
// construct a duplicate room, or dispose the live renderer on return.
export function stationShot(view:StationView,x:number,z:number,halfWidth:number,pitch:number,aimHeight:number){
 const {sun,renderer,scene}=view
 const camera=view.perspective.clone()
 const light=sun.position.clone(),target=sun.target.position.clone()
 const distance=23.8
 sun.target.position.set(x,0,z)
 sun.position.copy(light).sub(target).add(sun.target.position)
 sun.shadow.needsUpdate=true
 function aim(w:number,h:number,shift=0){
  camera.aspect=w/h
  camera.fov=2*Math.atan(halfWidth/(camera.aspect*distance))*180/Math.PI
  camera.position.set(x,aimHeight+distance*Math.sin(pitch),z+distance*Math.cos(pitch)+shift)
  camera.lookAt(x,aimHeight,z+shift)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
 }
 function draw(){
  adjustScene(renderer,performance.now(),false,camera)
  drawWarm(renderer,scene,camera,'station',distance)
 }
 function restore(){
  camera.removeFromParent()
  sun.position.copy(light);sun.target.position.copy(target);sun.shadow.needsUpdate=true
 }
 return {camera,aim,draw,restore}
}
