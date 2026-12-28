import * as T from 'three'
import {bake,group} from '../engine/kit'
import {fingertipHand} from './hands'
import {writingDesk,fingerprint} from './prints'
import {silverStreet} from './silver-street'
import {fx} from '../foley'
import {fortChief} from '../edo-records'
import type {Activity,Stage} from './types'

// Both pieces of evidence stay on the same desk and use the camera ray to
// locate the index fingertip. A stroke must actually cross each marked ridge.
export type ExhibitSave={mask:number,note:(mask:number)=>void}
export function exhibits({root,scene,camera,hint,progress,finish,host}:Stage,second=false,saved?:ExhibitSave):Activity{
 scene.background=new T.Color(0x5b352c)
 const desk=group(root),hand=group(root)
 writingDesk(desk)
 const finger=fingertipHand(hand,.455,'point')
 hand.rotation.set(-Math.PI/2-.254,.26,0,'YXZ')
 const paper=document.createElement('canvas')
 paper.width=810;paper.height=1080
 const ink=paper.getContext('2d')!
 const sheet=new T.CanvasTexture(paper)
 sheet.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map:sheet})
 const geo=new T.PlaneGeometry(3.4,4.53)
 const page=new T.Mesh(geo,mat)
 page.position.set(0,.34,-.14);page.rotation.x=-Math.PI/2
 root.add(page)
 const resources=[geo,mat,sheet,bake(desk).geometry,finger.geometry]
 const grain=document.createElement('canvas')
 grain.width=810;grain.height=1080
 const g=grain.getContext('2d')!
 const wash=g.createLinearGradient(0,0,810,1080)
 wash.addColorStop(0,'#cdb48b');wash.addColorStop(.4,'#fff5d9');wash.addColorStop(1,'#ead2a5')
 g.fillStyle=wash;g.fillRect(0,0,810,1080)
 g.fillStyle='#82573122'
 for(let i=1;i<3800;i++)g.fillRect(i*373%810,Math.round(Math.sin(i)*470+541),1+i%9,1)
 g.strokeStyle='#a98254';g.lineWidth=3
 for(const d of [16,23])g.strokeRect(d,d,810-2*d,1080-2*d)
 const print=document.createElement('canvas')
 print.width=512;print.height=600
 fingerprint(print.getContext('2d')!,1,false)
 const target=new T.Vector3(.86,.51,1.75)
 hand.position.copy(target)
 let aspect=-1,start=-1,drag=0,run=-1,lastX=-1,lastY=-1,done=false,zoom=0,press=false,canPlay=false
 const clues=[[505,404],[683,484],[649,588],[524,629]]
 const marks=new Set<number>()
 let mask=saved?.mask??0
 if(second){
  clues.forEach((_,i)=>{if(mask&(1<<i))marks.add(i)})
  progress(marks.size,4)
 }else if(mask){
  drag=1
  progress(1,2)
 }
 const ray=new T.Raycaster()
 function words(txt:string,x:number,y:number,size=42,color='#332721'){
  ink.fillStyle=color;ink.font='900 '+size+'px "West Gate Kai",KaiTi,STKaiti,SimSun,serif';ink.textAlign='center';ink.fillText(txt,x,y)
 }
 function dot(x:number,y:number,r:number,color:string){
  ink.fillStyle=color;ink.beginPath();ink.arc(x,y,r,0,Math.PI*2);ink.fill()
 }
 function rect(x:number,y:number,w:number,h:number,c:string){ink.fillStyle=c;ink.fillRect(x,y,w,h)}
 function draw(){
  ink.drawImage(grain,0,0)
  if(second){
   words('庄门指痕比对',405,120,60)
   words('门栓拓印',213,238);words(fortChief.name,595,238)
   for(const x of [50,428]){
    rect(x,290,332,440,'#ae895e')
    rect(x+4,294,324,432,'#fff4d3')
    ink.drawImage(print,x+8,316,316,378)
   }
   // Tint the traced part of the impression and number its corresponding
   // ridge on both prints. The paper still shows through the pigment.
   for(const [j,at] of [0,2].entries()){
    if(!marks.has(at)||!marks.has(at+1))continue
    ink.save()
    ink.beginPath()
    ink.ellipse(594,505,153,181,0,0,Math.PI*2);ink.clip()
    ink.beginPath();ink.moveTo(430,534);ink.lineTo(760,550)
    const edge=j?706:308
    ink.lineTo(760,edge);ink.lineTo(430,edge);ink.fillStyle='#4aaf55a0';ink.fill()
    ink.restore()
   }
   ink.strokeStyle='#48874d';ink.lineWidth=52;ink.lineCap='round'
   for(const [i,[x,y]] of clues.entries()){
    const ok=marks.has(i)
    if(ok){
     ink.save();ink.beginPath();ink.ellipse(594,505,153,181,0,0,Math.PI*2);ink.clip()
     ink.globalAlpha=.45
     ink.beginPath();ink.moveTo(x-39,y-19);ink.lineTo(x+39,y+19);ink.stroke()
     ink.restore()
    }
    for(const j of [x-378,x]){
     dot(j,y,ok?33:21,ok?'#235578':'#b13d29')
     if(ok)words('0'+(i+1),j,y+12,36,'#ffffff')
     else dot(j,y,10,'#fff4d9')
    }
   }
   const pct=marks.size*25
   words(done?'指痕吻合':pct+'%',405,886,78,done?'#217042':'#942720')
   rect(115,921,580,22,'#c6ac84');rect(115,921,5.8*pct,22,'#43845b')
   if(!done)words('在右页的四处指痕上擦印',405,1015,34)
  }else{
   words('劫银案 · 目击绘卷',405,131,58)
   rect(43,198,724,549,'#614837')
   rect(212,825,386,126,'#973b2c')
   words(run>=0?'劫匪从后门出逃':'查看案发经过',405,907,43,'#fff1d4')
   if(drag<1){
    const y=214-620*drag
    rect(35,y,740,657,'#ceb78c');rect(48,y+10,714,633,'#f6e7c3')
    for(let i=0;i<3;i++)words('密案卷'[i],405,y+182+i*118,89)
    rect(32,y+610,746,36,'#4c261b');rect(52,y+615,706,18,'#b87b43')
    // Keep the case-file gesture legible even when the brush font lacks arrows.
    ink.save()
    ink.translate(405,y+489)
    ink.beginPath()
    ink.moveTo(0,0);ink.lineTo(40,33);ink.lineTo(13,33)
    ink.lineTo(13,74);ink.lineTo(-13,74);ink.lineTo(-13,33);ink.lineTo(-40,33)
    ink.closePath();ink.fillStyle='#9e3325';ink.fill()
    ink.restore()
    rect(132,873,548,111,'#f6e7c3');words('向上展开绘卷',405,943,41)
   }
  }
  sheet.needsUpdate=true
 }
 function check(x:number,y:number){
  for(const [i,[a,b]] of clues.entries()){
   if(marks.has(i)||lastX<0)continue
   const dx=x-lastX,dy=y-lastY
   if(Math.hypot(dx,dy)<1)continue
   const u=T.MathUtils.clamp(((a-lastX)*dx+(b-lastY)*dy)/(dx*dx+dy*dy),0,1)
   if(Math.hypot(lastX+dx*u-a,lastY+dy*u-b)>62)continue
   marks.add(i);mask|=1<<i;saved?.note(mask);fx('cardSet');progress(marks.size,4)
  }
  if(marks.size===4){press=false;done=true;fx('seal');finish('四处纹路吻合')}
  draw()
 }
 function pointer(action:'down'|'move'|'up'|'cancel',x:number,y:number){
  if(done||run>=0)return
  if(action==='cancel'){start=-1;lastX=-1;press=false;return}
  ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),camera)
  const uv=ray.intersectObject(page)[0]?.uv
  const px=(uv?.x??-1)*810,py=(1-(uv?.y??-1))*1080
  const onSeal=py>=825&&py<=951&&px>=212&&px<=598
  if(uv)target.set((uv.x-.5)*3.4,page.position.y,(.5-uv.y)*4.53+page.position.z)
  if(action==='down'){
   canPlay=drag===1&&onSeal
   start=py+drag*620;lastX=px;lastY=py;press=!!uv
   return
  }
  if(!press)return
  if(uv){
   if(second)check(px,py)
   else if(drag<1){
    drag=T.MathUtils.clamp((start-py)/620,0,1)
    if(drag>.54){drag=1;progress(1,2);saved?.note(1);fx('page');hint('点朱签，查看银库外的动静')}
    draw()
   }else if(action==='up'&&canPlay&&onSeal){run=0;draw();fx('uiConfirm');hint('银库起火，三人携银逃走')}
   lastX=px;lastY=py
  }
  if(action==='up'){press=false;lastX=-1}
 }
 host.dataset.mode=second?'compare':'unroll'
 hint(second?'在右边的指印上划过四处红点':drag?'点朱签，查看银库外的动静':'按住卷轴，向上推开')
 if(marks.size===4){done=true;finish('四处纹路吻合')}
 draw()
 let street:ReturnType<typeof silverStreet>|undefined
 return {pointer,renderInset(renderer){
  if(second||drag<1)return
  street??=silverStreet(root)
  street.draw(renderer,Math.max(0,run))
 },frame(dt,time){
  if(run>=0&&!done){
   run+=dt
   if(run>3.78){done=true;finish('证词已核实')}
  }
  if(aspect!==camera.aspect||run>=0){
   aspect=camera.aspect;zoom=run<0?0:T.MathUtils.smoothstep(run,0,1)-T.MathUtils.smoothstep(run,3.1,3.78)
   camera.position.set(0,8-2.04*zoom,2.43-.92*zoom)
   camera.lookAt(0,.34,-.48*zoom)
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(2.15/(Math.min(.61,aspect)*8)))
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  if(!press){target.set(.86,.51+Math.sin(time*2)*.027,1.75)}
  const follow=1-Math.exp(-dt*(press?38:18))
  hand.position.lerp(target,follow)
  const curl=finger.morphTargetInfluences!
  curl[0]=T.MathUtils.lerp(curl[0],Number(press),follow)
 },dispose(){street?.dispose();for(const r of resources)r.dispose()}}
}
