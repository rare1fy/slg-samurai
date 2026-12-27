import * as T from 'three'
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

const lines=['上回贼人劫狱，\n咱们吃了大亏。','从今日起，\n两人一组操练！','头两名出列，\n跟我进道场！']

export function playDojoBriefing(play:HTMLElement,done:()=>void){
 const layer=document.createElement('div')
 layer.id='dojo-briefing';layer.tabIndex=-1
 layer.setAttribute('role','dialog');layer.setAttribute('aria-label','奉行所门前集合')
 layer.innerHTML=`<style>
 #dojo-briefing{position:absolute;inset:0;z-index:54;isolation:isolate;overflow:hidden;cursor:pointer;background:#100f14;outline:none;touch-action:manipulation;font:700 4.2cqw/1.34 var(--reading)}
 #dojo-briefing canvas{position:absolute;inset:0;width:100%;height:100%}
 #dojo-briefing .callout{position:absolute;width:38%;padding:1.9% 2.8%;box-sizing:border-box;border:.49cqw solid #251e1b;background:#fff5dc;border-radius:2.3cqw;color:#251e1b;white-space:pre-line;transform:translate(-19%,-100%);box-shadow:.4cqw .6cqw #241a1640}
 #dojo-briefing .callout::before,#dojo-briefing .callout::after{content:"";position:absolute;top:100%;left:11%;height:5.6cqw;width:6.8cqw;clip-path:polygon(36% 0,100% 0,0 100%);background:#251e1b}
 #dojo-briefing .callout::after{background:#fff5dc;top:calc(100% - .12cqw);left:13%;height:4.4cqw;width:4.9cqw}
 #dojo-briefing .intro{position:absolute;inset:0;display:grid;place-items:center;background:#080807;color:#fff7de;letter-spacing:.12em;font-size:5cqw;transition:opacity .26s}
 </style><canvas aria-label="两排捕吏在门前听令"></canvas><div class="callout" aria-live="polite"></div><div class="intro">奉行所　点卯</div>`
 play.append(layer);layer.focus({preventScroll:true})
 const canvas=layer.querySelector('canvas')!,bubble=layer.querySelector<HTMLElement>('.callout')!
 const intro=layer.querySelector<HTMLElement>('.intro')!
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,9,-9,.1,55)
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const {sun}=daylight(scene,1024)
 sun.position.set(-7,12,5)
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:10,bottom:-10,near:.2,far:31})
 sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;sun.shadow.camera.updateProjectionMatrix()
 const geo=forecourt(scene),root=group(scene)
 const lord=new Person(root,'141',1.07),elder=new Person(root,'139',1,.31)
 const waiting=new Person(root,'145',.94,.83),turnkey=new Person(root,'152',.97,1.3)
 const men=Array.from({length:10},(_,i)=>{
  const guard=new Person(root,'147',.984,.225*i)
  if(guard.spear)guard.spear.visible=false
  return guard
 })
 const point=new T.Vector3(),control=new AbortController()
 let width=0,height=0,age=0,t=0,start=-1,last=0,raf=0,closed=false
 const close=()=>{
  if(closed)return
  closed=true;control.abort();cancelAnimationFrame(raf)
  sun.shadow.dispose();geo.dispose();renderer.dispose();renderer.forceContextLoss()
  layer.remove()
 }
 function next(){
  if(closed)return
  if(++start===lines.length){close();done();return}
  age=0;bubble.textContent=lines[start];intro.style.opacity='0'
  fx(start===0?'alert':'page')
 }
 function frame(now:number){
  if(!layer.isConnected){close();return}
  const dt=last?Math.min(.08,(now-last)/1000):0
  last=now;t+=dt;age+=dt
  if(start<0&&age>.69)next()
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w&&h&&(width!==w||height!==h)){
   width=w;height=h
   const renderWidth=Math.min(824,Math.round(w*devicePixelRatio))
   renderer.setSize(renderWidth,Math.round(renderWidth*h/w),false)
   camera.left=-5.48;camera.right=5.48
   camera.top=5.48*h/w;camera.bottom=-camera.top
   camera.position.set(0,16.5,10.94);camera.lookAt(0,.2,1.06)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  lord.pose(0,-1.47,0,t)
  lord.reply(age)
  elder.pose(-1.14,-2.37,.39,t)
  waiting.pose(3.45,-5.39,1.35,t)
  turnkey.pose(4.87,-5.12,-1.47,t)
  turnkey.reply(t)
  for(const [i,a] of men.entries()){
   const row=Number(i>=5),j=i%5
   const delay=age-.34-.087*((i*7)%5)
   const salute=T.MathUtils.smoothstep(delay,0,.31)*(1-T.MathUtils.smoothstep(delay,.91,1.18))
   const lead=start===2&&i<2?T.MathUtils.smoothstep(age,.3,.83):0
   a.pose((j-2)*1.39,2.38+row*1.86-lead*.88,pi-(j-2)*.095,t,lead>0&&lead<1?.78:0)
   if(!lead&&salute>0){
    a.bow(.48*salute)
    a.reach('R',point.set(-.31+.21*salute,-.46+.65*salute,.21+.09*salute))
   }
  }
  lord.head.getWorldPosition(point);point.y+=.31;point.project(camera)
  bubble.style.left=(50+50*point.x)+'%'
  bubble.style.top='calc('+(50-50*point.y)+'% - 5cqw)'
  renderer.render(scene,camera)
  raf=requestAnimationFrame(frame)
 }
 for(const event of ['pointerdown','pointerup','pointercancel','pointermove']){
  window.addEventListener(event,e=>{
   if(e.target instanceof Node&&layer.contains(e.target))e.stopPropagation()
  },{capture:true,signal:control.signal})
 }
 layer.addEventListener('click',e=>{e.stopPropagation();next()})
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  e.stopPropagation()
  if(!['Enter',' ','Escape'].includes(e.key))return
  e.preventDefault()
  if(!e.repeat)next()
 },{capture:true,signal:control.signal})
 raf=requestAnimationFrame(frame)
 return close
}
