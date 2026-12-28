import * as T from 'three'
import {stationShot,type StationView} from './engine/station-shot'
import {frameGate} from './engine/frame-budget'
import {muster,briefingTime} from './engine/dojo-formation'
import {Person} from './engine/people'
import {group} from './engine/kit'
import {fx} from './foley'
import {dialogue} from './lines'
import {aperture} from './articulation'
import {prepareVoice,speak as playVoice,stopVoice,voiceClock,voicePending} from './voice'

// Same south gate as the preceding return from the chase. The lintel is at
// z=28.811, the magistrate stands on the paving in front of it at z=30.66.
const gateZ=30.66+1.47
function assemble(prison:T.Group){
 const root=group(prison,0,0,gateZ)
 root.name='南门点卯'
 const lord=new Person(root,'141',1.07),elder=new Person(root,'139',1,.31)
 const waiting=new Person(root,'131-cell',.94,.83),turnkey=new Person(root,'147-jailer',.97,1.3)
 const squad=muster(root)
 return {root,lord,elder,waiting,turnkey,squad}
}
const casts=new WeakMap<T.Group,ReturnType<typeof assemble>>()

// These are three beats of one uninterrupted order. Listen even if the
// player never touches the screen again after paying for the hall.
const lines=['上回贼人劫狱，\n咱们吃了大亏。','从今日起，\n两人一组操练！','头两名出列，\n跟我进道场！']
const takes=['dojo_brief_0','dojo_brief_1','dojo_brief_2'] as const

type Display=(m:{nx:number,ny:number,words:string,intro:number}|null,next:()=>void)=>void

export function playDojoBriefing(play:HTMLElement,display:Display,done:()=>void,view:StationView,background?:(time:number,dt:number)=>void){
 const curtain=document.createElement('div')
 curtain.id='dojo-briefing';curtain.tabIndex=-1
 curtain.setAttribute('aria-label','奉行所门前集合')
 Object.assign(curtain.style,{position:'absolute',inset:'0',zIndex:'54',width:'100%',height:'100%',outline:'none',touchAction:'none'})
 play.append(curtain);curtain.focus({preventScroll:true})
 const prison=view.root.prison
 const lens=stationShot(view,0,gateZ,5.13,.905,.38),{camera}=lens
 const cast=casts.get(prison)??assemble(prison)
 casts.set(prison,cast)
 const {root,lord,elder,waiting,turnkey,squad}=cast
 root.visible=true
 const point=new T.Vector3(),control=new AbortController()
 // Two shutters meet on a slight diagonal before the return to the room.
 const screen=new T.PlaneGeometry(1,1),ink=new T.MeshBasicMaterial({color:0x050506,transparent:true,depthTest:false,depthWrite:false})
 const shutters=[-1,1].map(()=>new T.Mesh(screen,ink))
 view.scene.add(camera)
 for(const panel of shutters){
  panel.renderOrder=10000;panel.rotation.z=.055
  panel.visible=false;camera.add(panel)
 }
 let width=0,height=0,t=0,line=-1,at=0,last=0,raf=0,closed=false
 const {title,form,hold,still,wipe}=briefingTime
 const close=()=>{
  if(closed)return
  closed=true;control.abort();cancelAnimationFrame(raf)
  stopVoice('land')
  display(null,advance)
  root.visible=false
  lens.restore();screen.dispose();ink.dispose();curtain.remove()
 }
 prepareVoice('land',takes[0])
 function speak(start:number){
  at=start;line++
  if(line<lines.length){
   fx(line?'page':'alert')
   playVoice('land',takes[line])
   if(line+1<takes.length)prepareVoice('land',takes[line+1])
  }else stopVoice('land')
 }
 function advance(){
  // A held touch from the previous room cannot dismiss the assembly.
  if(!closed&&line>=0&&line<lines.length&&t-at>.22)speak(t)
 }
 const due=frameGate()
 function frame(now:number){
  if(!due(now)){raf=requestAnimationFrame(frame);return}
  if(!curtain.isConnected){close();return}
  if(document.hidden){last=0;raf=requestAnimationFrame(frame);return}
  const dt=last?Math.max(0,Math.min(.08,(now-last)/1000)):0
  t+=dt
  background?.(t,dt)
  last=now
  if(line<0&&t>=title+form)speak(title+form)
  if(line>=0&&line<lines.length&&t-at>=hold[line]&&!voicePending('land',takes[line]))speak(t)
  const age=t-at,ordered=line>=0&&line<lines.length
  if(line===lines.length&&age>=still+wipe){close();done();return}
  const w=curtain.clientWidth,h=curtain.clientHeight
  if(w&&h&&(width!==w||height!==h)){
   width=w;height=h
   lens.aim(w,h)
  }
  const ending=line===lines.length
  const cut=ending&&age>still
  const phase=t<title?'title':line<0?'form':ordered?'order':cut?'wipe':'hold'
  if(curtain.dataset.phase!==phase)curtain.dataset.phase=phase
  for(const [i,panel] of shutters.entries()){
   panel.visible=cut
   if(!cut)continue
   const h=1.1*Math.tan(camera.fov*Math.PI/360)
   panel.scale.set(h*(camera.aspect*2+.22),h,1)
   panel.position.set(0,(i?1:-1)*(h*(1.5-T.MathUtils.smoothstep(age,still,still+wipe*.91))-.006),-1)
  }
  lord.pose(0,-1.47,0,t,0,0,-.015)
  if(ordered)lord.reply(age,aperture(takes[line],voiceClock(takes[line],'land')))
  elder.pose(-1.16,-1.76,.39,t,0,0,-.015)
  waiting.pose(2.84,-6.29,1.35,t,0,0,-.015)
  turnkey.pose(3.79,-5.71,-1.47,t,0,0,-.015)
  squad.pose(Math.max(0,t-title),t)
  lord.head.getWorldPosition(point);point.y+=.44;point.project(camera)
  lens.draw()
  display({nx:point.x,ny:point.y,words:ordered?dialogue(takes[line],lines[line]):'',intro:1-T.MathUtils.smoothstep(t,title-.08,title+.13)},advance)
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
