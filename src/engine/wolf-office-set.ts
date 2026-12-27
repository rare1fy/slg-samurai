import * as T from 'three'
import {drawWarm,releaseWarm} from './warm-render'
import {mobile,sizeScene} from './frame-budget'
import {bake,box,cyl,group,pi,puff,torus} from './kit'
import {interiorKit as kit,office,rooms} from './edo-scenes/interior'
import {daylight} from './edo-scenes/daylight'
import {Person} from './people'
import {portraitSpeech,type Speech} from './panels-film'
import {fx} from '../foley'

const ease=T.MathUtils.smoothstep
const v=new T.Vector3()

function remand(root:T.Group){
 // This is the station's actual office, with the short side-cell passage
 // bolted shut and the corridor continuing past the interlocutors.
 office(root)
 kit.screen(root,...rooms.sideCellDoor,1.24,2.06,pi/2,true)
 kit.boards(root,14,14.66,17,7.42,-.02)
 kit.stoneFloor(root,14,23.45,17,7,-.23)
 kit.boards(root,8.55,19.53,3.82,4.07,.046)
 kit.screen(root,8.44,17.48,3.85,1.78,0,true)
 kit.screen(root,8.51,21.38,3.84,1.31)
 kit.tatami(root,9.19,20.5,1.97,1.19)
 kit.wall(root,14.58,10.06,17)
 for(const x of [11.72,15.87]){
  kit.screen(root,x,14.32,4.11,1.64,0,true)
  kit.wall(root,x+2.06,12.19,4.26,1.72,pi/2)
  kit.lantern(root,x-1.84,14.42)
  kit.tatami(root,x-.66,11.48,2.13,1.84)
 }
 for(const s of [-1,1]){
  kit.bamboo(root,14.19+4.22*s,22.13,1.07)
  kit.bamboo(root,14.4+4.58*s,23.23,.7)
 }
 kit.boards(root,14.32,23.32,9.65,1.2,-.01)
 box(root,0x405743,14,-.5,19,24,.21,38,0)
 kit.wall(root,14,29,19,1.55)
 for(let i=0;i<9;i++){
  const x=9.34+i*1.21
  puff(root,i%2?0x67783f:0x778852,x,.02,24.33+.28*Math.sin(i*4.2),.78,.55,.6)
 }
}

export function wolfOfficeSet(canvas:HTMLCanvasElement){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,9,-9,.1,55)
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.setClearColor(0x534733)
 const {sun}=daylight(scene,1024)
 sun.position.set(10,11,23.75);sun.target.position.set(14.55,0,19.1)
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:9,bottom:-9,near:.2,far:31})
 sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;sun.shadow.camera.updateProjectionMatrix()
 const stage=group(scene),room=group(stage)
 remand(room)
 const geometry=bake(room).geometry
 const lord=new Person(stage,'141',1.08),elder=new Person(stage,'139',1.01,.63)
 const araki=new Person(stage,'137',1.07,.8),wolf=new Person(stage,'166',1.04,1.9)
 const patrol=new Person(stage,'147',.95,1.34),inmate=new Person(stage,'159-cell',.97,.31)
 const pouch=group(stage)
 puff(pouch,0x8d331f,0,0,0,.193,.157,.182)
 cyl(pouch,0xc44826,0,.159,0,.124,.097,.044,9)
 torus(pouch,0xf2b94e,0,.107,0,.089,.02).rotation.x=pi/2
 for(let i=0;i<3;i++)cyl(pouch,0xf3c056,.044*i-.04,.212,.02,.057,.025,.057,7)
 const purseGeometry=bake(pouch).geometry
 const talk=portraitSpeech(canvas)
 const speakers:Record<number,Person>={141:lord,137:araki,139:elder}
 let width=0,height=0,received=false
 function draw(time:number,visit:number,exit:number,deal:number,line?:Speech){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(w!==width||h!==height){
   width=w;height=h
   const rw=Math.min(780,Math.max(392,w*devicePixelRatio))
   sizeScene(renderer,Math.round(rw),Math.round(rw*h/w))
   camera.left=-4.6;camera.right=4.6
   camera.top=4.6*h/w;camera.bottom=-camera.top
   camera.updateProjectionMatrix()
  }
  const start=ease(visit,0,1)
  camera.position.set(14.09,14.6,25.97+.56*start)
  camera.lookAt(14.09,.63,19.39+.56*start)
  camera.updateMatrixWorld()
  const id=line?.[1],age=line?time-line[0]:0
  const pay=ease(deal,0,.61),take=ease(deal,.49,1.19)
  const lean=pay-ease(deal,.67,1.43)
  lord.pose(rooms.chair[0],rooms.chair[1]-.14,pi,time,0,0,.177)
  lord.sit()
  lord.head.rotation.y+=id===139?.39:-.22
  lord.nodes.Torso.rotation.x+=.18*lean
  if(id===141)lord.reply(age)
  lord.reach('L',v.set(13.19,.94,21.21),stage)
  lord.reach('R',v.set(13.76+.15*lean,1.01,21.19-.45*lean),stage)
  elder.pose(12.14,19.42,.41+.48*(id===137?1:0),time,0,0,.074)
  if(id===139)elder.reply(age)
  else elder.head.rotation.x+=.087*Math.sin(time*4.4)
  const approach=ease(visit,.04,1),turn=ease(exit,0,.33),depart=ease(exit,.23,1.32)
  const walk=approach<1||depart>0&&depart<1
  const x=13.57+.78*approach-.81*depart,z=16.98+2.62*approach-3.66*depart
  araki.root.visible=exit<1.32
  araki.pose(x,z,.18-.59*approach-2.73*turn,time,walk?.78:0,0,.087,'idle',2.75*approach+3.76*depart)
  if(id===137)araki.reply(age)
  araki.nodes.Torso.rotation.x+=.42*lean
  if(lean>0)araki.reach('R',v.set(14.04,1.09,19.78+.63*lean),stage)
  pouch.visible=deal<1.17
  pouch.position.set(13.76+.31*pay+.16*take,1+.24*Math.sin(pi*take),20.87-.45*pay-.71*take)
  if(!received&&deal>.69){fx('coins');received=true}
  wolf.pose(16.85,19.64,-1.28,time,0,0,.081,'hurt')
  wolf.bound();wolf.head.rotation.y+=.23*Math.sin(1.86*time)
  const cycle=(time+1.42)%10,patrolZ=16.32+.18*Math.sin(time*.74)
  patrol.pose(7.65+1.34*cycle,patrolZ,pi/2,time,.66,0,.057,'idle',cycle*1.34)
  inmate.pose(12.41,12.83,.51,time,0,0,.054)
  inmate.bound()
  if(line)line[2]=speakers[line[1]].head
  talk(camera,time,line?[line]:[])
  drawWarm(renderer,scene,camera,'indoor')
 }
 function dispose(){
  sun.shadow.dispose();geometry.dispose();purseGeometry.dispose()
  releaseWarm(renderer);renderer.dispose();renderer.forceContextLoss()
 }
 return {draw,dispose}
}
