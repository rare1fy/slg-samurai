import * as T from 'three'
import {drawWarm,releaseWarm} from './engine/warm-render'
import {mobile,sizeScene,frameGate,adjustScene} from './engine/frame-budget'
import {muster,briefingTime} from './engine/dojo-formation'
import {Person} from './engine/people'
import {bake,box,cyl,group,pi,puff} from './engine/kit'
import {interiorKit as f} from './engine/edo-scenes/interior'
import {daylight} from './engine/edo-scenes/daylight'
import {fx} from './foley'

function forecourt(scene:T.Scene){
 const g=group(scene)
 box(g,0xbb935d,0,-.28,3,22,.39,34,0)
 f.boards(g,0,-9.05,20,10.41,.01)
 for(const sign of [-1,1]){
  f.wall(g,6.26*sign,-3.82,7.47,2.18)
  f.post(g,2.51*sign,-3.82,3.01)
  f.lantern(g,2.94*sign,-3.43,1.91)
  const panel=group(g,2.49*sign,0,-3.84,sign*1.32)
  f.wall(panel,-1.17*sign,0,2.29,2.37,0,false)
  f.crest(panel,-1.17*sign,1.36,.128,.43,f.brass,f.red)
  for(let i=0;i<3;i++){
   puff(g,i%2?0x7a904d:0x477452,sign*(3.82+.79*i),.23,-2.93+.14*i,.84,.64,.68)
   f.bamboo(g,sign*(4.44+i*.85),-3.33,1.09-i*.167)
  }
  for(const x of [5.36,7.41])f.post(g,sign*x,4.92,1.03)
  box(g,f.red,sign*6.37,.84,4.92,2,.125,.114)
  // Raked marks in the packed earth lead the eye towards the gate.
  for(let j=0;j<11;j++){
   const z=4.94+j*.826
   box(g,j%3?0xb48a55:0xc29b6a,sign*(2.67+.092*z),-.082,z,.18,.006,.753,0).rotation.y=sign*.072
  }
 }
 f.stoneFloor(g,0,-2.35,6.03,2.93,.011)
 f.stoneFloor(g,0,-.59,6.46,.59,-.034)
 f.screen(g,4.12,-6.69,3.11,1.78)
 f.tatami(g,4.15,-5.29,3.12,2.82)
 f.desk(g,-4.03,-6.5,2.23,1.066)
 f.swordRack(g,-2.53,-7.5,0)
 f.archive(g,-4.83,-9.4)
 box(g,f.cedar,0,2.93,-3.82,5.65,.51,.51)
 box(g,f.indigo,0,3.22,-3.82,6.25,.261,1.06)
 for(let j=-7;j<=7;j++)cyl(g,0x66687a,j*.411,3.38,-3.82,.124,1.21).rotation.x=pi/2
 f.crest(g,0,2.86,-3.49,.52,f.brass,f.ink)
 return bake(g).geometry
}

// These are three beats of one uninterrupted order. Listen even if the
// player never touches the screen again after paying for the hall.
const lines=['上回贼人劫狱，\n咱们吃了大亏。','从今日起，\n两人一组操练！','头两名出列，\n跟我进道场！']

type Display=(m:{nx:number,ny:number,words:string,intro:number}|null,next:()=>void)=>void

export function playDojoBriefing(play:HTMLElement,display:Display,done:()=>void){
 const canvas=document.createElement('canvas')
 canvas.id='dojo-briefing';canvas.tabIndex=-1
 canvas.setAttribute('aria-label','奉行所门前集合')
 Object.assign(canvas.style,{position:'absolute',inset:'0',zIndex:'54',width:'100%',height:'100%',outline:'none',touchAction:'none'})
 play.append(canvas);canvas.focus({preventScroll:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,9,-9,.1,55)
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const {sun}=daylight(scene,1024)
 sun.position.set(-7,12,5)
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:10,bottom:-10,near:.2,far:31})
 sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;sun.shadow.camera.updateProjectionMatrix()
 const geo=forecourt(scene),root=group(scene)
 const lord=new Person(root,'141',1.07),elder=new Person(root,'139',1,.31)
 const waiting=new Person(root,'131-cell',.94,.83),turnkey=new Person(root,'152',.97,1.3)
 const squad=muster(root)
 const point=new T.Vector3(),control=new AbortController()
 // Two shutters meet on a slight diagonal before the return to the room.
 const screen=new T.PlaneGeometry(1,1),ink=new T.MeshBasicMaterial({color:0x050506,transparent:true,depthTest:false,depthWrite:false})
 const shutters=[-1,1].map(()=>new T.Mesh(screen,ink))
 scene.add(camera)
 for(const panel of shutters){
  panel.renderOrder=10000;panel.rotation.z=.055
  panel.visible=false;camera.add(panel)
 }
 let width=0,height=0,t=0,line=-1,at=0,last=0,raf=0,closed=false
 const {title,form,hold,still,wipe}=briefingTime
 const close=()=>{
  if(closed)return
  closed=true;control.abort();cancelAnimationFrame(raf)
  display(null,advance)
  screen.dispose();ink.dispose();sun.shadow.dispose();geo.dispose()
  releaseWarm(renderer);renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }
 function speak(start:number){
  at=start;line++
  if(line<lines.length)fx(line?'page':'alert')
 }
 function advance(){
  // A held touch from the previous room cannot dismiss the assembly.
  if(!closed&&line>=0&&line<lines.length&&t-at>.22)speak(t)
 }
 const due=frameGate()
 function frame(now:number){
  if(!due(now)){raf=requestAnimationFrame(frame);return}
  adjustScene(renderer,now)
  if(!canvas.isConnected){close();return}
  if(last)t+=Math.max(0,Math.min(.08,(now-last)/1000))
  last=now
  if(line<0&&t>=title+form)speak(title+form)
  if(line>=0&&line<lines.length&&t-at>=hold[line])speak(at+hold[line])
  const age=t-at,ordered=line>=0&&line<lines.length
  if(line===lines.length&&age>=still+wipe){close();done();return}
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w&&h&&(width!==w||height!==h)){
   width=w;height=h
   const renderWidth=Math.min(824,Math.round(w*devicePixelRatio))
   sizeScene(renderer,renderWidth,Math.round(renderWidth*h/w))
   camera.left=-5.48;camera.right=5.48
   camera.top=5.48*h/w;camera.bottom=-camera.top
   camera.position.set(0,14.35,11.36);camera.lookAt(0,.2,0)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  const ending=line===lines.length
  const cut=ending&&age>still
  const phase=t<title?'title':line<0?'form':ordered?'order':cut?'wipe':'hold'
  if(canvas.dataset.phase!==phase)canvas.dataset.phase=phase
  for(const [i,panel] of shutters.entries()){
   panel.visible=cut
   if(!cut)continue
   const h=camera.top+1
   panel.scale.set(14+h*.16,h,1)
   panel.position.set(0,(i?1:-1)*(h*(1.5-T.MathUtils.smoothstep(age,still,still+wipe*.91))-.025),-.16)
  }
  lord.pose(0,-1.47,0,t,0,0,.013)
  if(ordered)lord.reply(age)
  elder.pose(-1.16,-1.76,.39,t,0,0,.013)
  waiting.pose(3.45,-5.39,1.35,t)
  turnkey.pose(4.87,-5.12,-1.47,t)
  squad.pose(Math.max(0,t-title),t)
  lord.head.getWorldPosition(point);point.y+=.44;point.project(camera)
  drawWarm(renderer,scene,camera,'courtyard')
  display({nx:point.x,ny:point.y,words:ordered?lines[line]:'',intro:1-T.MathUtils.smoothstep(t,title-.08,title+.13)},advance)
  raf=requestAnimationFrame(frame)
 }
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  e.stopPropagation()
  if(!['Enter',' ','Escape'].includes(e.key))return
  e.preventDefault()
  if(!e.repeat)advance()
 },{capture:true,signal:control.signal})
 raf=requestAnimationFrame(frame)
 return close
}
