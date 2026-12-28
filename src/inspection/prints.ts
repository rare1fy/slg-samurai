import * as T from 'three'
import {bake,box,cyl,group,pi,put,rng,shade,torus} from '../engine/kit'
import {fx} from '../foley'
import type {Stage,Activity} from './types'

type Brush=CanvasRenderingContext2D
const indigo=0x213e51,brass=0xe6b660,lacquer=0x502622
const tableZ=-1.38,slipZ=1.39,enlarge=1.76/.86

// The scene print and its copy share the same ridges, including the little
// gaps in them. Only the pigment and pressure change between impressions.
export function fingerprint(c:Brush,kind:number,red:boolean){
 const random=rng(kind+691)
 c.translate(256,300)
 c.scale(243,284)
 c.rotate(-.09)
 c.beginPath()
 c.ellipse(0,0,.96,.97,0,0,pi*2)
 c.clip()
 c.strokeStyle=red?'#bd3222':'#202a31'
 c.lineWidth=red?.041:.049
 c.lineCap='round'
 // A whorl, a tented arch and a loop. Slightly irregular spacing and a
 // couple of ridge endings keep the silhouettes legible on small screens.
 for(let i=0;i<(kind===1?30:14);i++){
  c.beginPath()
  const r=.09*i+.04
  if(kind===0){
   for(let j=0;j<=128;j++){
    const a=j*pi/64,s=r+.008*Math.cos(3*a+i*.34)+.007*Math.sin(a*5)
    const x=Math.cos(a)*s*.91+.085*Math.sin(a)*r
    const y=Math.sin(a)*s*1.12+.074*Math.cos(2*a)*Math.min(1,r*2)-.035
    if(j===0||i%4===2&&j===25)c.moveTo(x,y)
    else if(i%4!==2||j<21||j>=25)c.lineTo(x,y)
   }
  }else if(kind===1){
   const h=r-.88
   for(let j=-64;j<=64;j++){
    const x=j/60,y=h-.52*Math.exp(-5*x*x)+.025*Math.sin(i*.53+x*7)
    if(j===-64||i%4===0&&j===-14)c.moveTo(x,y)
    else if(i%4!==0||j<-19||j>=-14)c.lineTo(x,y)
   }
  }else{
   for(let j=-110;j<=110;j++){
    const a=T.MathUtils.clamp(j/40,-1,1)*pi/2
    const u=r*Math.cos(a)*1.16-Math.max(0,Math.abs(j)-40)*.025
    const v=r*Math.sin(a)+.05*Math.sin(u*5+r)
    c.lineTo(.14+.68*u+.73*v,-.12-.73*u+.68*v)
   }
  }
  c.stroke()
 }
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<2700;i++)c.fillRect(random()*2-1,random()*2-1,.01,.01)
}

function paper(c:Brush,tag:string){
 const exhibit=tag==='庄门指印'
 const w=c.canvas.width,h=c.canvas.height
 const wash=c.createLinearGradient(0,0,w,h)
 wash.addColorStop(0,'#f5e3bb');wash.addColorStop(.47,'#fff5db');wash.addColorStop(1,'#e6c794')
 c.fillStyle=wash;c.fillRect(0,0,w,h)
 const random=rng(111)
 c.fillStyle='#9a542725'
 for(let n=0;n<1800;n++)c.fillRect(random()*w,random()*h,1+random()*9,1)
 c.strokeStyle=exhibit?'#a88350':'#c09861'
 c.lineWidth=3
 for(const r of [14,21])c.strokeRect(r,r,w-r*2,h-r*2)
 c.textAlign='center';c.textBaseline='middle'
 c.font='bold 52px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
 if(exhibit){
  c.fillStyle='#253e48'
  for(let i=0;i<4;i++)c.fillText(tag[i],w-88,105+i*59)
  c.fillStyle='#ae3d29';c.fillRect(w-116,328,56,58)
  c.fillStyle='#fff0c9';c.font='bold 44px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
  c.fillText('证',w-88,359)
  c.strokeStyle='#af6b42'
  for(const i of [-1,1])for(const j of [-1,1]){
   const x=w/2+i*209,y=h/2+j*237
   c.beginPath();c.moveTo(x-45*i,y);c.lineTo(x,y);c.lineTo(x,y-45*j);c.stroke()
  }
 }else{
  c.fillStyle='#213e51';c.fillRect(w/2-48,h-86,96,86)
  c.fillStyle='#fff0c9';c.fillText(tag,w/2,h-45)
 }
}

export function writingDesk(desk:T.Group){
 box(desk,lacquer,0,-.21,0,12,.3,12)
 for(let i=-8;i<=8;i++)box(desk,i%2?0x8d5438:0x955637,0,-.035,i*.8,12,.07,.794,.012)
 box(desk,0x18323c,0,.02,.22,3.89,.04,6.28,.02)
 box(desk,0x2f535a,0,.046,.22,3.8,.02,6.21)
 for(const side of [-1,1]){
  for(const offset of [1.8,1.84])box(desk,0xb59257,side*offset,.059,.22,.013,.004,6.16,0)
  const rod=group(desk,0,.15,tableZ+side*1.38)
  rod.rotation.z=pi/2
  cyl(rod,lacquer,0,0,0,.095,3.53)
  cyl(rod,0xe4c18f,0,0,0,.11,3.14)
  for(const end of [-1,1]){
   cyl(rod,brass,0,end*1.62,0,.106,.067)
   cyl(rod,brass,0,end*1.78,0,.076,.045)
  }
 }
 // An open vermilion ink pad and a carved seal, just above the scroll.
 const pad=group(desk,1.41,0,-3.52)
 cyl(pad,lacquer,0,.13,0,.57,.23,.48,32)
 cyl(pad,brass,0,.24,0,.57,.034,.57,32)
 cyl(pad,0x8b271e,0,.264,0,.507,.028,.51,32)
 cyl(pad,0xc3321c,0,.276,0,.442,.06,.48,32)
 const seal=group(desk,.23,0,-3.48,.32)
 box(seal,0x862420,0,.12,0,.53,.24,.53)
 box(seal,brass,0,.245,0,.55,.055,.55)
 cyl(seal,lacquer,0,.39,0,.128,.27,.214)
 torus(seal,brass,0,.597,0,.145,.066)
 const brush=group(desk,-1.5,.105,-3.78)
 brush.rotation.x=pi/2
 brush.rotation.z=-.95
 cyl(brush,0xd78936,0,0,0,.064,1.78)
 for(const n of [-.89,.83])cyl(brush,0x272127,0,n,0,.078,.24)
 cyl(brush,brass,0,.71,0,.079,.052)
 cyl(brush,0x221a1a,0,1.16,0,.012,.45,.125)
}

// The thumb pinches the lower corner of a slip while the other fingers
// support it from underneath. The sleeve points back towards the viewer.
export function handModel(hand:T.Group){
 const skin=0xf1ad7a
 box(hand,skin,.18,-.055,.29,.42,.22,.51,.095)
 for(let i=0;i<3;i++)box(hand,skin,.038+i*.134,-.086,.046,.13,.15,.32,.054)
 box(hand,0xffbf8a,0,.085,.12,.17,.157,.38,.074).rotation.y=.24
 box(hand,0xffd6ac,-.024,.164,.018,.11,.009,.114,.004).rotation.y=.24
 box(hand,0xf5edcf,.21,-.046,.582,.49,.31,.176)
 const sleeve=group(hand,.21,-.06,.62)
 sleeve.rotation.x=-.072
 box(sleeve,indigo,0,0,3.75,.64,.408,7.5,.075)
 for(const z of [.09,.18])box(sleeve,brass,0,0,z,.65,.42,.035,.017)
}

export function prints({root,scene,camera,hint,progress,finish}:Stage):Activity{
 scene.background=new T.Color(0x5b352c)
 camera.position.set(0,8,3.35)
 camera.lookAt(0,0,0)
 camera.updateMatrixWorld()
 const owned:{dispose:()=>void}[]=[]
 const sheet=new T.PlaneGeometry()
 owned.push(sheet)
 // Keep the ink separate from the paper so that the sheet can turn
 // translucent as it is held over the evidence.
 function layer(parent:T.Group,w:number,h:number,pw:number,ph:number,paint:(c:Brush)=>void,y:number,z:number){
  const canvas=document.createElement('canvas')
  canvas.width=pw;canvas.height=ph
  paint(canvas.getContext('2d')!)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false})
  const mesh=put(parent,new T.Mesh(sheet,material),0,y,z)
  mesh.scale.set(w,h,1);mesh.rotation.x=-pi/2
  mesh.receiveShadow=true
  owned.push(map,material)
  return mesh
 }
 function solid(build:(g:T.Group)=>void){
  const part=group(root)
  build(part);owned.push(bake(part).geometry)
  return part
 }
 solid(writingDesk)
 const hand=solid(handModel)
 const answer=Math.floor(Math.random()*3)
 const target=group(root,0,.118,tableZ)
 layer(target,3.14,2.8,736,656,c=>paper(c,'庄门指印'),0,0)
 const sample=layer(target,1.76,2.06,512,600,c=>fingerprint(c,answer,false),.002,0)
 sample.renderOrder=1
 const seal=layer(target,.59,.59,192,192,c=>{
  c.strokeStyle=c.fillStyle='#b43823'
  c.lineWidth=12;c.strokeRect(12,12,168,168)
  c.font='bold 139px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText('合',96,103)
 },.026,.64)
 seal.position.x=-1.17;seal.rotation.z=-.166;seal.renderOrder=6;seal.visible=false
 const slips=Array.from('甲乙丙',(name,i)=>{
  const home=new T.Vector3((i-1)*1.16,.098,slipZ)
  const card=group(root)
  card.position.copy(home)
  const back=layer(card,1.06,1.47,384,532,c=>paper(c,name),0,0)
  const print=layer(card,.86,1.007,512,600,c=>fingerprint(c,i,true),.002,-.09)
  const shadow=shade(root,home.x+.04,home.z-.025,1.7,2.04,.06,.72)
  return {card,home,back,print,shadow,rejected:false}
 })
 const ray=new T.Raycaster(),desk=new T.Plane(new T.Vector3(0,1,0),-.105)
 const cursor=new T.Vector3()
 const explain='把纹路相同的朱印拖到墨印上'
 const rest=new T.Vector3(1.24,.207,2.4)
 const targetPosition=new T.Vector3(0,.124,tableZ+.09*enlarge)
 hand.position.copy(rest)
 let held=-1,aligned=false,won=false,warning=0,aspect=0
 hint(explain);progress(0,1)
 function pointer(action:'down'|'move'|'up'|'cancel',x:number,y:number){
  if(won)return
  ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera)
  if(!ray.ray.intersectPlane(desk,cursor))return
  if(action==='down'){
   held=slips.findIndex(({home})=>Math.abs(cursor.x-home.x)<.59&&Math.abs(cursor.z-home.z)<.89)
   if(held<0)return
   warning=0;fx('cardLift')
  }
  if(held<0)return
  const slip=slips[held]
  const near=Math.abs(cursor.x)<1.03&&Math.abs(cursor.z-tableZ)<1.11
  if(aligned!==near||action==='down'){
   aligned=near
   if(near)fx('cardSet')
   hint(near?'松手比对指印':'把朱印移到墨印上')
  }
  if(action==='up'&&near){
   if(held===answer){
    won=true;seal.visible=true;seal.scale.setScalar(1.07)
    finish('纹路吻合，是庄门上留下的血指印')
    return
   }
   slip.rejected=true;warning=1.65
   fx('uiDeny');hint('纹路不同，换一张再试')
  }else if(action==='up'||action==='cancel'){
   fx('page');hint(explain)
  }else return
  held=-1;aligned=false
 }
 function frame(dt:number,time:number){
  if(aspect!==camera.aspect){
   aspect=camera.aspect
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(2.1/(Math.min(.6,aspect)*camera.position.length())))
   camera.updateProjectionMatrix()
  }
  if(warning>0&&(warning-=dt)<=0)hint(explain)
  const k=1-Math.exp(-dt*22)
  slips.forEach(({card,back,print,shadow,home,rejected},i)=>{
   const moving=i===held,locked=moving&&aligned
   const factor=locked?enlarge:moving?1.2:1
   if(moving&&!locked)card.position.set(T.MathUtils.clamp(cursor.x,-1.55,1.55),.38,T.MathUtils.clamp(cursor.z-.175,-2.1,2.15))
   else if(locked)card.position.lerp(targetPosition,k)
   else card.position.lerp(home,k)
   card.scale.setScalar(T.MathUtils.lerp(card.scale.x,factor,k))
   back.material.opacity=T.MathUtils.lerp(back.material.opacity,locked?.14:rejected&&!moving?.76:1,k)
   print.material.opacity=rejected&&!moving?.37:1
   back.renderOrder=moving?4:2;print.renderOrder=moving?5:3
   shadow.visible=!moving
   if(moving){
    hand.position.set(card.position.x+.405*card.scale.x,locked?.321:.395,card.position.z+.55*card.scale.x)
    hand.rotation.y=T.MathUtils.clamp(.35-.27*card.position.x,.05,.78)
   }
  })
  if(won)seal.scale.setScalar(T.MathUtils.lerp(seal.scale.x,.52,k))
  if(held<0){
   rest.y=.21+.02*Math.sin(time*2.4)
   hand.position.lerp(rest,k)
   hand.rotation.y=T.MathUtils.lerp(hand.rotation.y,.32,k)
  }
 }
 return {frame,pointer,dispose(){for(const resource of owned)resource.dispose()}}
}
