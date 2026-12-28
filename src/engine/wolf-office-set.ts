import * as T from 'three'
import {stationShot,type StationView} from './station-shot'
import {bake,box,cyl,group,pi,puff,torus} from './kit'
import {interiorKit as kit,rooms} from './edo-scenes/interior'
import {Person} from './people'
import {portraitSpeech,type Speech} from './panels-film'
import {fx} from '../foley'

const ease=T.MathUtils.smoothstep
const v=new T.Vector3()

export function wolfOfficeSet(anchor:HTMLElement,view:StationView){
 const lens=stationShot(view,14.09,23.16,4.71,1.125,.63)
 const stage=group(view.root.prison)
 stage.name='奉行间交赏'
 // The side-cell door is shut only for the prisoner's hearing.
 const bolt=group(stage)
 kit.screen(bolt,...rooms.sideCellDoor,1.24,2.06,pi/2,true)
 const shutter=bake(bolt).geometry
 const lord=new Person(stage,'141',1.08),elder=new Person(stage,'139',1.01,.63)
 const araki=new Person(stage,'137',1.07,.8),wolf=new Person(stage,'166',1.04,1.9)
 const patrol=new Person(stage,'147',.95,1.34),inmate=new Person(stage,'159-cell',.97,.31)
 const pouch=group(stage)
 puff(pouch,0x8d331f,0,0,0,.193,.157,.182)
 cyl(pouch,0xc44826,0,.159,0,.124,.097,.044,9)
 torus(pouch,0xf2b94e,0,.107,0,.089,.02).rotation.x=pi/2
 for(let i=0;i<3;i++)cyl(pouch,0xf3c056,.044*i-.04,.212,.02,.057,.025,.057,7)
 const purseGeometry=bake(pouch).geometry
 const talk=portraitSpeech(anchor)
 const speakers:Record<number,Person>={141:lord,137:araki,139:elder}
 let lastDeal=0
 function draw(time:number,visit:number,exit:number,deal:number,line?:Speech){
  const w=anchor.clientWidth,h=anchor.clientHeight
  if(!w||!h)return
  lens.aim(w,h,.56*ease(visit,0,1))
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
  araki.ground(time)
  araki.nodes.Torso.rotation.x+=.42*lean
  if(lean>0)araki.reach('R',v.set(14.04,1.09,19.78+.63*lean),stage)
  pouch.visible=deal<1.17
  pouch.position.set(13.76+.31*pay+.16*take,1+.24*Math.sin(pi*take),20.87-.45*pay-.71*take)
  // A restored offer starts after the hand-off (deal=4).
  if(lastDeal<=.69&&deal>.69&&deal<1.17)fx('coins')
  lastDeal=deal
  wolf.pose(16.85,19.64,-1.28,time,0,0,.081,'hurt')
  wolf.bound();wolf.head.rotation.y+=.23*Math.sin(1.86*time)
  // The passage stops at the east wall. Turn there instead of crossing
  // the wall before wrapping back into the shot.
  const cycle=(time+1.42)%16,back=cycle>=8,u=cycle%8
  const along=9.84*ease(u,0,8)
  const pivot=ease(u,7.34,8)+ease(u,0,.66)-1
  const yaw=pi*(back?1.5:.5)+pivot*pi/2
  patrol.pose(back?17.94-along:8.10+along,16.10,yaw,time,.86*Math.sin(pi*u/8),0,.057,'idle',(back?9.84:0)+along)
  patrol.ground(time)
  inmate.pose(8.61,19.93,.51,time,0,0,.054)
  inmate.bound()
  if(line)line[2]=speakers[line[1]].head
  talk(lens.camera,time,line?[line]:[])
  lens.draw()
 }
 function dispose(){
  stage.removeFromParent();shutter.dispose();purseGeometry.dispose()
  lens.restore()
 }
 return {draw,dispose}
}
