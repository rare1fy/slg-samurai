import * as T from 'three'
import type {Point} from '../design'
import type {BrushFX} from './brush-fx'

// Paint on the ground so the boots, horses and bridge railings occlude the
// light. A second, fading wave travels out from the persistent thin rim.
const quad=new T.PlaneGeometry(2,2)
const vertexShader=`
 varying vec2 st;
 void main(){
  st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
function effect(root:T.Group,fragment:string){
 const uniforms={time:{value:0},flash:{value:0}}
 const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
  varying vec2 st;
  uniform float time;
  uniform float flash;
 `+fragment,transparent:true,depthWrite:false,toneMapped:false})
 const plane=new T.Mesh(quad,m)
 plane.userData.noCut=true
 root.add(plane)
 return {plane,uniforms}
}

export function groundPulse(root:T.Group,rider=false){
 const {plane,uniforms}=effect(root,`
  void main(){
   float r=length(st*2.-1.);
   float u=fract(time*.83);
   float core=1.-smoothstep(.21,.69,r);
   float ring=1.-smoothstep(.009,.046,abs(r-.615));
   float wave=(1.-smoothstep(.005,.058,abs(r-.35-.57*u)))*sin(u*3.14159);
   float glow=1.-smoothstep(.008,.176,abs(r-.615));
   vec3 base=${rider?'vec3(.066,.52,1.)':'vec3(.93,.077,.018)'};
   vec3 edge=${rider?'vec3(.68,.998,1.)':'vec3(1.,.67,.19)'};
   vec3 col=mix(base,edge,min(1.,ring+.77*wave+.22*glow));
   float a=(.34+.09*sin(time*5.))*core+.22*glow+.76*ring+.7*wave;
   col=mix(col,vec3(.83,1.,1.),flash);
   gl_FragColor=vec4(col,min(1.,a+flash*(core+.52*glow)));
  }`)
 plane.rotation.x=-Math.PI/2
 plane.renderOrder=1
 return (t:number,x:number,z:number,size:number,flash=0,y=.059)=>{
  plane.visible=size>0
  if(!plane.visible)return
  plane.position.set(x,y,z)
  plane.scale.setScalar(size)
  uniforms.time.value=t
  uniforms.flash.value=flash
 }
}

// Only the active parcel gets a gilded edge. On contact the green wash
// travels from the pole to the perimeter before settling into the terrain.
export function districtWash(root:T.Group,w:number,d:number){
 const {plane,uniforms}=effect(root,`
  void main(){
   vec2 a=abs(st-.5)*2.;
   float rim=max(a.x,a.y);
   float phase=1.-smoothstep(flash-.15,flash+.04,length(a));
   float glow=pow(rim,14.);
   float line=smoothstep(.982,.996,rim);
   float shine=.07*cos(time*4.);
   vec3 ochre=mix(vec3(.99,.54,.08),vec3(1.,.94,.41),glow);
   vec3 green=mix(vec3(.38,.58,.145),vec3(.99,1.,.62),smoothstep(.68,1.,phase)*(1.-phase));
   float opacity=mix(.23+shine+glow*.29+line*.39,.46,phase);
   float wave=4.*phase*(1.-phase);
   gl_FragColor=vec4(mix(mix(ochre,green,phase),vec3(1.,1.,.69),wave),opacity+.38*wave);
  }`)
 plane.rotation.x=-Math.PI/2
 plane.scale.set(w*.5,d*.5,1)
 plane.position.y=.017
 plane.renderOrder=-1
 return (t:number,age:number)=>{
  plane.visible=age>=-1
  uniforms.time.value=t
  uniforms.flash.value=Math.min(1.7,Math.max(-.1,age*1.45))
 }
}

// A narrow shaft rises out of the latch, with a broader sheet of scattered
// light and small four-point glints moving independently in world space.
export function cacheLight(root:T.Group){
 const {plane,uniforms}=effect(root,`
  void main(){
   float x=st.x-.5,h=st.y;
   float ray=exp(-abs(x)*(30.+13.*h));
   float haze=exp(-abs(x)*8.);
   float thread=pow(max(0.,cos(x*68.+sin(time*1.5))),8.)*.2;
   float fade=(1.-smoothstep(.08,1.,h))*(.88+.12*sin(time*4.));
   float a=fade*(haze*(.72+thread)+ray*.84);
   gl_FragColor=vec4(mix(vec3(.79,1.,.12),vec3(1.,1.,.84),ray*.96),min(1.,a));
  }`)
 plane.rotation.y=-Math.PI/4
 plane.scale.set(1.33,2.67,1)
 plane.position.set(0,2.89,0)
 return (fx:BrushFX,t:number,x:number,z:number)=>{
  uniforms.time.value=t
  fx.wash(x,.071,z,1.42,1.3,0xf5ed24,.89,t*.8,0)
  for(let i=0;i<12;i++){
   const age=(t*.37+i*.618)%1,a=i*2.39+t*.84
   const u=x+.71*Math.cos(a),v=z+.71*Math.sin(a),y=.31+age*4.47
   const k=Math.sin(Math.PI*age)**.68*(.66+.34*Math.sin(t*5+i))
   fx.wash(u,y,v,.21,.25,0xffff55,.77*k,i)
   for(const d of [-1,1]){
    fx.stroke(u,y,v,0,d*.275*k,0,.051*k,0xffffff,0xffec4f,k)
    fx.stroke(u,y,v,d*.136*k,0,d*.136*k,.039*k,0xffffff,0xffec4f,k)
   }
  }
 }
}

export function dottedPath(fx:BrushFX,from:Point,to:Point,height:(z:number)=>number){
 const dx=to[0]-from[0],dz=to[1]-from[1],length=Math.hypot(dx,dz)
 // Count backwards from the destination. Dots disappear under the hooves
 // instead of sliding with the horse or changing spacing as it approaches.
 for(let d=.6;d<length-.67;d+=.31){
  const x=to[0]-dx*d/length,z=to[1]-dz*d/length,y=height(z)
  fx.wash(x,y,z,.135,.135,0x7b4a23,.65,d,0)
  fx.wash(x,y+.012,z,.064,.064,0xfffdea,1,d,0,.92)
 }
}
