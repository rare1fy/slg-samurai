import * as T from 'three'
import {busts} from '../cast-art.ts'
import {fortChief} from '../edo-records'
import {markLikeness} from './likeness'
import {Person} from '../engine/people'
import {group,bake,box,pi,put,torus} from '../engine/kit'
import {Carpenter,beam,wood,gold,blue,ink,paper,sides} from '../engine/edo-scenes/joinery'
import {fx} from '../foley'
import {question} from './compare'
import type {Stage,Activity} from './types'

function hearing(root:T.Group,movingSeal=false){
 const b=new Carpenter(170)
 b.box(wood,0,-.05,0,8,.1,8)
 b.box(beam,0,2.22,-.91,6,.2,.22)
 for(const s of sides){
  b.box(blue,s*.316,1.991,-.81,.617,.289,.038)
  b.box(gold,s*.316,1.875,-.786,.617,.014,.021)
  b.crest(s*.316,2,-.786,.103)
  b.box(beam,s*.665,1.2,-.84,.108,2.4,.143)
  b.box(paper,s*.986,1.15,-.9,.55,2.3,.07)
  for(let k=0;k<5;k++)b.box(wood,s*(.76+k*.11),1.19,-.85,.015,2.38,.022)
  for(let k=0;k<12;k++)b.box(wood,s*.978,k*.19,-.85,.54,.016,.026)
  b.tree(s*1.44,-3.46,.61,s<0?1:0,-.91)
 }
 for(const y of [1.03,.84])b.box(wood,0,y,-1.46,5,.061,.082)
 for(let i=-8;i<=8;i++)b.box(beam,i*.21,.5,-1.46,.049,1,.05)
 b.box(0x5c3832,0,.812,.847,3,.12,.915)
 b.box(0x824a37,0,.878,.847,3,.016,.915)
 b.box(gold,0,.887,.444,2,.004,.014)
 b.at(movingSeal?.375:0,0,0,0,()=>{
  b.box(ink,.278,.902,.715,.19,.042,.23)
  b.box(0x231920,.278,.924,.731,.15,.004,.162)
  b.bar(wood,[.226,.935,.865],[.323,.935,.548],.009)
  b.bar(0xd9b690,[.226,.935,.865],[.217,.935,.893],.011)
 })
 if(!movingSeal){
  b.rod(0x7d211b,.208,.904,.532,.052,.056)
  b.rod(gold,.208,.931,.532,.054,.01)
  b.rod(0xb43922,.208,.96,.532,.032,.052,true)
 }
 b.flush(root,'案房')
}

function register(root:T.Group,wolf:boolean){
 const hand=group(root),grip=group(hand,-.436,-.278,.011)
 box(grip,0x344562,-.27,-.56,0,.56,.72,.32,.04).rotation.z=-.47
 box(grip,0xdfae58,-.15,-.324,0,.571,.04,.331,.012).rotation.z=-.47
 box(grip,0xf8dfb4,-.108,-.25,0,.463,.096,.276,.019).rotation.z=-.47
 box(grip,0xd7976b,-.064,-.078,-.068,.362,.379,.187,.06).rotation.z=-.42
 for(let i=0;i<3;i++)box(grip,0xd7976b,-.042,.119-i*.085,-.064,.188,.082,.16,.038)
 box(grip,0xe8ab7e,-.012,-.049,.053,.176,.317,.136,.065).rotation.z=-.61
 box(grip,0xf3c19a,.035,.016,.122,.095,.127,.012,.031).rotation.z=-.61
 const fingers=bake(grip)

 const canvas=document.createElement('canvas')
 canvas.width=640;canvas.height=800
 const c=canvas.getContext('2d')!,texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 const page=put(hand,new T.Mesh(new T.PlaneGeometry(1,1.25),new T.MeshBasicMaterial({map:texture})))
 const photo=new Image()
 let checked=0,stamped=false
 function draw(){
  const bg=c.createLinearGradient(0,0,570,800)
  bg.addColorStop(0,'#fff4d7');bg.addColorStop(1,'#e1bd83')
  c.fillStyle=bg;c.fillRect(0,0,640,800)
  c.strokeStyle='#713e27';c.lineWidth=6;c.strokeRect(22,22,596,756)
  c.lineWidth=2;c.strokeRect(32,32,576,736)
  c.textAlign='center';c.font='bold 69px "West Gate Kai",KaiTi,STKaiti,SimSun,serif';c.fillStyle='#552c1e'
  c.fillText(wolf?'官银劫案':'人相书',320,110)
  c.fillRect(63,133,514,4)
  if(photo.naturalWidth){
   if(!wolf)c.filter="grayscale(1) sepia(.85)"
   c.drawImage(photo,87,154,462,506)
   if(!wolf)markLikeness(c,87,154,462,506)
   c.filter="none"
   const circles=wolf?[[347,188,67],[206,566,69]]:[]
   circles.forEach(([x,y,r],i)=>{
    c.strokeStyle=checked&(1<<i)?'#007264':'#bf301d'
    c.lineWidth=12;c.beginPath();c.arc(x,y,r,0,2*pi);c.stroke()
    c.strokeStyle='#fff2b9';c.lineWidth=4;c.stroke()
   })
  }
  c.fillStyle='#613620';c.fillRect(63,662,514,4)
  c.font='bold 53px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
  c.fillText(wolf?fortChief.name:'黑田佐助',320,741,330)
  c.fillStyle='#a63721';c.fillRect(513,679,73,76)
  c.fillStyle='#ffedc6';c.font='bold 54px "West Gate Kai",KaiTi,STKaiti,SimSun,serif';c.fillText('录',550,736)
  if(stamped){
   c.save();c.translate(319,503);c.rotate(-.28)
   c.strokeStyle=c.fillStyle='#a62e1e';c.lineWidth=13
   c.strokeRect(-237,-97,474,194)
   c.font='bold 150px "West Gate Kai",KaiTi,STKaiti,SimSun,serif';c.fillText('收 押',0,53)
   c.restore()
  }
  texture.needsUpdate=true
 }
 photo.onload=draw
 photo.src=busts[wolf?fortChief.actor:171]
 draw()
 return {hand,stamp(){stamped=true;draw()},match(bits:number){checked=bits;draw()},dispose(){
  photo.onload=null
  texture.dispose();page.geometry.dispose();page.material.dispose()
  fingers.geometry.dispose()
 }}
}

function desk(stage:Stage,commit:boolean){
 hearing(stage.root,commit)
 return question(stage,register(stage.root,false),commit)
}

export function custody(stage:Stage):Activity{return desk(stage,true)}

export function wanted(stage:Stage,wolf=false):Activity{
 if(!wolf)return desk(stage,false)
 const {root,camera,scene,hint,progress,finish}=stage
 scene.background=new T.Color(0xffe8bd)
 hearing(root)
 camera.fov=50;camera.position.set(0,1.47,2.09);camera.lookAt(0,1.129,0)
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const actor=new Person(root,'166-held')
 const book=register(root,true)
 const n=actor.nodes
 // Keep each target on its joint instead of fixing a tap region to the screen.
 const head=group(n.Head,0,.302,.089)
 const shoulders=sides.map(s=>group(s>0?n.Arm_L:n.Arm_R,s*.106,-.072,.031,s*pi/2))
 box(n.Head,0x38314c,0,.279,-.015,.311,.086,.366,.034).rotation.z=.054
 box(n.Head,0x595575,0,.261,-.015,.316,.027,.37,.027).rotation.z=.04
 for(const a of shoulders){
  box(a,0x633320,0,0,0,.161,.012,.01,.001)
  for(let i=-2;i<=2;i++)box(a,0xffefbe,i*.029,0,.007,.012,.043,.01,.001).rotation.z=.26
 }
 function mark(){
  const g=group(root)
  torus(g,0x12756a,0,0,0,.051,.006).castShadow=false
  torus(g,0xffda70,0,0,.002,.057,.002).castShadow=false
  g.visible=false
  return g
 }
 const targets=[head,...shoulders].map((anchor,i)=>({anchor,p:new T.Vector3(),ring:mark(),bit:i?2:1,found:false}))
 const traits=['头巾','肩上的缝线']
 let bits=0,misses=0,elapsed=0
 let start:[number,number]|undefined
 const lead=()=>hint(bits?'再点'+fortChief.role+'的'+traits[bits===1?1:0]:'对照画像，点出本人身上的两处特征')
 lead();progress(0,2)
 return {
  pointer(action,x,y){
   if(bits===3)return
   if(action==='down'){start=[x,y];return}
   if(action==='move')return
   const tap=start&&action==='up'&&Math.hypot(x-start[0],y-start[1])<.075
   start=undefined
   if(!tap)return
   const match=targets.find(({p})=>y<.538&&Math.hypot((x-p.x)*camera.aspect,y-p.y)<.079)
   if(!match||bits&match.bit){
    misses++
    hint('看画像上的红圈，点'+fortChief.role+'的'+traits[bits===1?1:0])
    fx('uiDeny');return
   }
   bits|=match.bit
   misses=0;book.match(bits);fx('page')
   progress(bits===3?2:1,2)
   match.found=true
   if(bits===3)finish('画像相符，正是'+fortChief.name)
   else lead()
  },
  frame(dt,time){
   actor.pose(.012,0,0,time)
   actor.bound()
   n.Head.rotation.set(-.045,.034*Math.sin(time*1.8),.015*Math.cos(time))
   if(bits===3){
    elapsed+=dt;actor.bow(.47*Math.sin(pi*Math.min(1,elapsed)))
   }
   actor.root.updateMatrixWorld()
   for(const {anchor,p,ring,bit,found} of targets){
    p.setFromMatrixPosition(anchor.matrixWorld)
    ring.position.lerpVectors(camera.position,p,.73)
    ring.quaternion.copy(camera.quaternion)
    ring.visible=found||misses>1&&bit===(bits===1?2:1)
    ring.scale.setScalar(found?1:1+.16*Math.sin(time*7))
    p.project(camera)
    p.set((1+p.x)/2,(1-p.y)/2,0)
   }
   const {hand}=book
   const h=.76*Math.tan(camera.fov*pi/360)
   hand.position.set(-.33*h*camera.aspect,-h*(.412+.012*Math.sin(2*time)+.65*Math.min(1,elapsed*2)),-.76)
   hand.position.applyMatrix4(camera.matrixWorld)
   hand.scale.setScalar(h*.548)
   hand.quaternion.copy(camera.quaternion)
   hand.rotateZ(.102+.016*Math.cos(1.76*time))
   hand.rotateY(-.095)
  },
  dispose:book.dispose
 }
}
