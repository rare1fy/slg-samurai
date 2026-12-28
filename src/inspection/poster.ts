import * as T from 'three'
import {busts} from '../cast-art'
import {fortChief} from '../edo-records'
import {markLikeness} from './likeness'
import {Carpenter,ease,gold} from '../engine/edo-scenes/joinery'
import {group} from '../engine/kit'

// The warrant is a physical prop like the matching sheet held over the desk.
export function courtScroll(root:T.Group,camera:T.PerspectiveCamera,host:HTMLElement){
 const stage=group(root),card=group(stage),handles=group(card)
 const a=new Carpenter(290)
 for(const s of [-1,1]){
  const rod=group(handles,0,s*.607,0)
  rod.rotation.z=Math.PI/2
  a.rod(0x7c4233,0,0,0,.049,1.13)
  for(const i of [-1,1])a.rod(gold,0,i*.55,0,.052,.065)
  a.flush(rod,'人相书卷轴')
 }
 const dark=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:0x060910,transparent:true,depthWrite:false}))
 dark.position.z=-.72;dark.renderOrder=1;stage.add(dark)
 const canvas=document.createElement('canvas')
 canvas.width=640;canvas.height=800
 const pen=canvas.getContext('2d')!,map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const page=new T.Mesh(new T.PlaneGeometry(1,1.25),new T.MeshBasicMaterial({map}))
 card.add(page)
 const light=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time:{value:0}},
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float time;
   void main(){
    float a=atan(p.y,p.x)+time*.105;
    float rays=.52+.32*sin(a*18.)+.16*sin(a*33.);
    float v=(1.-smoothstep(.25,1.,length(p)))*(.55+.65*rays);
    gl_FragColor=vec4(1.,.70,.18,v);
   }`
 }))
 light.position.z=-.086;light.renderOrder=2;card.add(light)
 let pick=-1
 const face=new Image()
 const paint=()=>{
  const cover=pick<0,final=pick===1
  const wash=pen.createLinearGradient(0,0,640,800)
  wash.addColorStop(0,'#d5ae73');wash.addColorStop(.36,'#fff0ce');wash.addColorStop(1,'#e7bf88')
  pen.fillStyle=wash;pen.fillRect(0,0,640,800)
  pen.strokeStyle=final?'#ffd15b':'#713d25';pen.lineWidth=final?16:6;pen.strokeRect(9,9,622,782)
  pen.lineWidth=3;pen.strokeStyle='#63391e';pen.strokeRect(23,23,594,754)
  pen.textAlign='center';pen.fillStyle='#5c2e19'
  pen.font='bold 80px "West Gate Kai",KaiTi,STKaiti,SimSun,serif';pen.fillText(cover?'人相书':'人　相　书',320,116)
  pen.fillRect(58,141,524,4)
  if(face.complete&&face.naturalWidth){
   pen.save()
   pen.filter=cover?'brightness(.16) sepia(1)':'grayscale(1) sepia(.85)'
   pen.drawImage(face,103,160,434,444)
   if(final)markLikeness(pen,103,160,434,444)
   pen.restore()
   host.dataset.portrait=String(pick===0?fortChief.actor:171)
  }
  pen.fillRect(58,605,524,4)
  pen.font='bold 61px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
  pen.fillText(cover?'御 用':final?'黑田佐助':fortChief.name,320,682,302)
  if(!cover){
   pen.font='bold 38px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
   pen.fillText('赤松奉行所',320,747)
  }
  pen.save();pen.translate(537,688);pen.rotate(-.15)
  pen.strokeStyle=pen.fillStyle='#a73220';pen.lineWidth=7;pen.strokeRect(-43,-44,86,88)
  pen.font='bold 61px "West Gate Kai",KaiTi,STKaiti,SimSun,serif';pen.fillText('缉',0,22);pen.restore()
  map.needsUpdate=true
 }
 const show=(idx:number)=>{
  pick=idx;delete host.dataset.portrait
  face.src=busts[pick===0?fortChief.actor:171]
  paint()
 }
 face.onload=paint;show(-1)
 return {
  show,
  draw(time:number,age:number,taking:number){
   stage.visible=taking<.32
   if(!stage.visible)return
   const d=.87,h=2*d*Math.tan(camera.fov*Math.PI/360),w=h*camera.aspect
   stage.position.copy(camera.position);stage.quaternion.copy(camera.quaternion);stage.translateZ(-d)
   const cover=pick<0,final=pick===1,exit=ease(0,.32,taking)
   const reveal=cover?1:ease(0,.26,age)
   handles.visible=cover;light.visible=cover||final
   light.material.uniforms.time.value=time
   light.scale.setScalar(cover?1.45:1.08)
   dark.material.opacity=(.74+.04*Math.sin(time))*(1-exit)
   card.position.set(-w*.82*(1-reveal),cover?h*(.163+.006*Math.sin(4*time)):h*.04,0)
   card.scale.setScalar(w*(cover?.45:final?.89:.74)*(.82+.18*reveal)*(1-.99*exit))
   card.rotation.z=cover?.252+.021*Math.sin(3*time):.13*(1-reveal)
  },
  dispose(){
   face.onload=null;map.dispose()
   for(const m of [light,dark,page]){m.geometry.dispose();m.material.dispose()}
  }
 }
}
