import * as T from 'three'
import {bake,group} from '../engine/kit'
import {writingDesk,handModel,fingerprint} from './prints'
import {fx} from '../foley'
import type {Activity,Stage} from './types'

// Both pieces of evidence stay on the same desk and use the camera ray to
// locate the thumb. A stroke must actually cross each marked ridge.
export function exhibits({root,scene,camera,hint,progress,finish,host}:Stage,second=false):Activity{
 scene.background=new T.Color(0x5b352c)
 const desk=group(root),hand=group(root)
 writingDesk(desk);handModel(hand)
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
 const resources=[geo,mat,sheet,bake(desk).geometry,bake(hand).geometry]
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
 const target=new T.Vector3(.69,.56,2.05)
 let aspect=-1,start=-1,drag=0,run=-1,seen=0,lastX=-1,lastY=-1,done=false,zoom=0,press=false
 const clues=[[505,404],[683,484],[649,616],[506,554]]
 const marks=new Set<number>()
 const ray=new T.Raycaster()
 function words(txt:string,x:number,y:number,size=42,color='#332721'){
  ink.fillStyle=color;ink.font='900 '+size+'px KaiTi,STKaiti,serif';ink.textAlign='center';ink.fillText(txt,x,y)
 }
 function dot(x:number,y:number,r:number,color:string){
  ink.fillStyle=color;ink.beginPath();ink.arc(x,y,r,0,Math.PI*2);ink.fill()
 }
 function rect(x:number,y:number,w:number,h:number,c:string){ink.fillStyle=c;ink.fillRect(x,y,w,h)}
 function draw(){
  ink.drawImage(grain,0,0)
  if(second){
   words('庄门指痕比对',405,120,60)
   words('门栓拓印',213,238);words('水野源太',595,238)
   for(const x of [50,428]){
    rect(x,290,332,440,'#ae895e')
    rect(x+4,294,324,432,'#fff4d3')
    ink.drawImage(print,x+8,316,316,378)
   }
   ink.strokeStyle='#48874d';ink.lineWidth=52;ink.lineCap='round'
   for(const [i,[x,y]] of clues.entries()){
    const ok=marks.has(i)
    if(ok){
     ink.globalAlpha=.45
     ink.beginPath();ink.moveTo(x-39,y-19);ink.lineTo(x+39,y+19);ink.stroke()
     ink.globalAlpha=1
    }
    for(const j of [x-378,x]){
     dot(j,y,ok?24:21,ok?'#1d7448':'#b13d29')
     dot(j,y,10,'#fff4d9')
    }
   }
   const pct=marks.size*25
   words(done?'指痕吻合':pct+'%',405,886,78,done?'#217042':'#942720')
   rect(115,921,580,22,'#c6ac84');rect(115,921,5.8*pct,22,'#43845b')
   words('在右页的四处指痕上擦印',405,1015,34)
  }else{
   words('劫银案 · 目击绘卷',405,131,58)
   const t=Math.max(0,run)
   ink.save();ink.beginPath();ink.rect(50,205,710,535);ink.clip()
   rect(50,205,710,535,'#c6b591');rect(50,205,710,267,'#adb7ae')
   dot(540,321,79,'#cb6342')
   for(let k=0;k<5;k++){
    const x=k*193-105
    rect(x,403,180,197,'#886047')
    rect(x+16,418,146,145,'#d3bf91')
    for(let n=0;n<6;n++)rect(x+20+n*26,452,16,91,'#442e26')
    ink.fillStyle='#28393e'
    ink.beginPath();ink.moveTo(x-23,423);ink.lineTo(x+91,324);ink.lineTo(x+205,423);ink.fill()
    rect(x-19,419,220,14,'#191f23')
   }
   rect(203,431,146,174,'#362521')
   words('御金蔵',275,408,40,'#f8d792')
   for(let j=0;j<13&&run>=0;j++){
    const a=(t+j*.16)%2
    dot(248+54*Math.sin(1.6*j)+a*51,496-a*112,25+15*a,'#47424055')
    dot(230+j*8,548-27*Math.cos(j*4+t*13),22,'#e77f26c9')
   }
   for(let n=0;n<3&&t>n*.33;n++){
    const f=t-n*.33,x=220+f*177,y=571+38*n+f*26,k=Math.sin(f*14+n)
    dot(x,y+31,23,'#273031');dot(x+5,y,18,'#221e1b')
    dot(x-23,y+21,22,'#a06b39');words('金',x-23,y+29,21,'#ffdf8b')
    ink.lineWidth=13;ink.strokeStyle='#222426';ink.lineCap='round'
    for(const a of [-1,1]){ink.beginPath();ink.moveTo(x,y+41);ink.lineTo(x+k*19*a,y+61);ink.lineTo(x+a*k*32-6,y+83-9*k*a);ink.stroke()}
   }
   ink.restore()
   rect(212,825,386,126,'#973b2c')
   words(run>=0?'劫匪从后门出逃':'查看案发经过',405,907,43,'#fff1d4')
   if(drag<1){
    const y=214-620*drag
    rect(35,y,740,657,'#ceb78c');rect(48,y+10,714,633,'#f6e7c3')
    for(let i=0;i<3;i++)words('密案卷'[i],405,y+182+i*118,89)
    rect(32,y+610,746,36,'#4c261b');rect(52,y+615,706,18,'#b87b43')
    words('↑',405,y+563,91,'#9e3325')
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
   marks.add(i);fx('cardSet');progress(marks.size,4)
  }
  if(marks.size===4){done=true;fx('seal');finish('四处纹路吻合')}
  draw()
 }
 function pointer(action:'down'|'move'|'up'|'cancel',x:number,y:number){
  if(done||run>=0)return
  if(action==='cancel'){start=-1;lastX=-1;press=false;return}
  ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),camera)
  const uv=ray.intersectObject(page)[0]?.uv
  const px=(uv?.x??-1)*810,py=(1-(uv?.y??-1))*1080
  if(action==='down'){
   start=py+drag*620;lastX=px;lastY=py;press=!!uv
   return
  }
  if(!press)return
  if(uv){
   target.set((uv.x-.5)*3.4+.38,.59,(.5-uv.y)*4.53+.52)
   if(second)check(px,py)
   else if(drag<1){
    drag=T.MathUtils.clamp((start-py)/620,0,1)
    if(drag>.54){drag=1;progress(1,2);fx('page');hint('点朱签，查看银库外的动静')}
    draw()
   }else if(action==='up'&&py>772&&px>140&&px<670){run=0;fx('uiConfirm');hint('银库起火，三人携银逃走')}
   lastX=px;lastY=py
  }
  if(action==='up'){press=false;lastX=-1}
 }
 host.dataset.mode=second?'compare':'unroll'
 hint(second?'在右边的指印上划过四处红点':'按住卷轴，向上推开')
 draw()
 return {pointer,frame(dt,time){
  if(run>=0&&!done){
   run+=dt
   if(run-seen>.043){draw();seen=run}
   if(run>3.78){done=true;finish('证词已核实')}
  }
  if(aspect!==camera.aspect||run>=0){
   aspect=camera.aspect;zoom=run<0?0:T.MathUtils.smoothstep(run,0,1)-T.MathUtils.smoothstep(run,3.1,3.78)
   camera.position.set(0,8-2.04*zoom,2.43-.92*zoom)
   camera.lookAt(0,.34,-.48*zoom)
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(2.15/(Math.min(.61,aspect)*8)))
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  if(!press){target.set(1.24,.58+Math.sin(time*2)*.04,2.15)}
  hand.position.lerp(target,1-Math.exp(-dt*19));hand.rotation.y=.2
 },dispose(){for(const r of resources)r.dispose()}}
}
