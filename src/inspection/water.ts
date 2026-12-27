import * as T from 'three'
import {put,rng} from '../engine/kit'
import {BrushFX} from '../engine/brush-fx'

// A camera-facing sheet along the trajectory. The rim and the streaks
// advect together from the mouth of the bamboo towards the splash.
function jet(root:T.Group){
 const uniforms={
  tip:{value:new T.Vector3()},impact:{value:new T.Vector3()},bend:{value:new T.Vector3()},
  clock:{value:0},lift:{value:0},head:{value:0},tail:{value:0}
 }
 const paint=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   uniform vec3 tip,impact,bend;
   uniform float clock,lift,head,tail;
   varying vec2 vJet;
   void main(){
    float u=mix(tail,head,uv.y),x=2.*uv.x-1.;
    vJet=vec2(x,u);
    vec3 arc=vec3(0.,lift,0.)+bend;
    vec3 p=mix(tip,impact,u)+arc*u*(1.-u);
    vec3 tangent=impact-tip+arc*(1.-2.*u);
    vec3 lateral=normalize(cross(tangent,cameraPosition-p));
    float flow=u*31.-clock*59.;
    float r=.020+.019*u*u+.0021*sin(flow)+.0016*cos(1.61*flow);
    p+=lateral*(x*r+.005*u*sin(flow*.51));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 vJet;
   uniform float clock;
   void main(){
    float x=vJet.x,u=vJet.y,q=31.*u-clock*59.;
    float shift=sin(q+x*2.)*.13+sin(1.7*q-x*4.)*.08;
    float d=abs(x+shift);
    float rim=smoothstep(.53,.84,d);
    float shaft=1.-smoothstep(.05,.17,abs(x+.32+shift));
    float shine=.5+.5*sin(.57*q+x*3.+sin(1.4*q));
    float streak=smoothstep(.73,.99,cos(15.*x+1.7*shift+q*.19));
    float glint=shaft*smoothstep(.15,.94,shine)+rim*(.17+.6*shine)+streak*.32*shine;
    vec3 c=mix(vec3(.034,.21,.35),vec3(.58,.91,1.),.4+.32*sin(6.*x+shift+q*.25));
    c=mix(c,vec3(.97,1.,1.),min(1.,glint*1.67));
    float a=(.22+.57*glint+.16*rim+.15*shine)*(1.-smoothstep(.78,1.,d));
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
   }`
 })
 paint.forceSinglePass=true
 const mesh=put(root,new T.Mesh(new T.PlaneGeometry(1,1,1,52),paint))
 mesh.frustumCulled=false
 mesh.renderOrder=3
 const trailing=new T.Vector3()
 let active=false
 return {
  draw(start:T.Vector3,end:T.Vector3,lift:number,on:boolean,dt:number,t:number){
   const {head,tail}=uniforms
   if(on&&!active){
    head.value=tail.value=0
    trailing.copy(end)
   }
   active=on
   if(on){
    // In-flight water trails a quick sweep. Pin both ends to the nozzle
    // and the actual hit, even when the target jumps from cloth to wall.
    trailing.lerp(end,1-Math.exp(-15*dt))
    uniforms.bend.value.subVectors(trailing,end).multiplyScalar(2.3).clampLength(0,.48)
    uniforms.tip.value.copy(start)
    uniforms.impact.value.copy(end)
    uniforms.lift.value=lift
   }
   const travel=dt*10/Math.max(.5,uniforms.tip.value.distanceTo(uniforms.impact.value))
   head.value=Math.min(1,head.value+travel)
   if(!on)tail.value=Math.min(1,tail.value+travel)
   uniforms.clock.value=t
   mesh.visible=head.value>tail.value
   return head.value===1&&mesh.visible
  },
  dispose(){mesh.geometry.dispose();paint.dispose()}
 }
}

// Wetness and suspended earth collect independently on the planks. The
// footprint of each shower remains where it landed, even after aiming away.
function runoff(root:T.Group){
 const n=128,px=n/2.5,data=new Uint8Array(n*n*4)
 const pool=new T.DataTexture(data,n,n)
 pool.magFilter=pool.minFilter=T.LinearFilter
 const paint=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{pool:{value:pool},clock:{value:0}},
  vertexShader:`
   varying vec2 v;
   void main(){
    v=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 v;
   uniform float clock;
   uniform sampler2D pool;
   void main(){
    vec2 p=(v-.5)*2.5;
    vec2 water=texture2D(pool,v).rg;
    float edge=.05*sin(p.y*48.+cos(p.x*32.))+.062*sin(p.x*37.+p.y*23.)+.09*cos(p.x*19.-p.y*21.);
    float depth=water.r-.29+edge;
    if(depth<0.)discard;
    float wave=sin(32.*p.y+sin(p.x*15.+clock*2.)+clock*3.);
    float reflection=smoothstep(.73,.94,cos(p.x*29.+wave*.46));
    float rim=1.-smoothstep(.0,.078,depth);
    vec3 color=mix(vec3(.026,.051,.069),vec3(.147,.058,.016),water.g);
    color+=vec3(.10,.15,.19)*reflection*(.46+.37*wave);
    color+=vec3(.40,.54,.60)*rim*smoothstep(.11,1.,wave);
    gl_FragColor=vec4(color,(.55+.22*water.g)*smoothstep(0.,.047,depth));
    #include <colorspace_fragment>
   }`
 })
 const mesh=put(root,new T.Mesh(new T.PlaneGeometry(2.5,2.5),paint),0,.012,0)
 mesh.rotation.x=-Math.PI/2
 mesh.visible=false
 function spill(x:number,z:number,r:number,volume:number,soil:boolean){
  x=x*px+n/2;z=n/2-z*px;r*=px
  for(let j=Math.max(0,Math.floor(z-r));j<=Math.min(n-1,z+r);j++){
   for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(n-1,x+r);i++){
    const depth=1-((i-x)**2+1.36*(j-z)**2)/(r*r)
    if(depth<=0)continue
    const k=4*(i+j*n)
    data[k]=Math.min(255,data[k]+Math.round(volume*depth))
    if(soil)data[k+1]=Math.min(219,data[k+1]+Math.round(volume*depth*depth))
   }
  }
  mesh.visible=true
  pool.needsUpdate=true
 }
 return {spill,clock:paint.uniforms.clock,dispose(){mesh.geometry.dispose();paint.dispose();pool.dispose()}}
}

// One batch of beads for the broken edges, rebounding spray and heavier
// brown runoff. Free droplets keep falling after release.
export function water(root:T.Group){
 const stream=jet(root),rand=rng(124),capacity=144
 const bead=new T.SphereGeometry(1,7,5),normals=bead.attributes.normal
 const colors=[]
 for(let i=0;i<normals.count;i++){
  const x=normals.getX(i),y=normals.getY(i)
  const light=y-.45*x
  const c=new T.Color(light>.64?0xffffff:light>-.14?0xb7e9f4:light>-.76?0x69b6ca:0xddfbff)
  colors.push(c.r,c.g,c.b)
 }
 bead.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const glass=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.82})
 const beads=put(root,new T.InstancedMesh(bead,glass,capacity))
 beads.frustumCulled=false;beads.renderOrder=4
 beads.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const clear=new T.Color(0xffffff),soil=new T.Color(0x9b5527)
 const stamp=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
 const drops=Array.from({length:capacity},()=>({
  p:new T.Vector3(),v:new T.Vector3(),size:0,life:0,brown:false
 }))
 const rings=Array.from({length:12},()=>({x:0,z:0,age:1}))
 const floor=new BrushFX(root,460),pool=runoff(root)
 let next=0,emit=0,ripple=0
 const ring=(x:number,z:number)=>{
  const r=rings[ripple++%rings.length]
  r.x=x;r.z=z;r.age=0
 }
 return {
  frame(start:T.Vector3,end:T.Vector3,lift:number,on:boolean,hit:boolean,dirty:boolean,dt:number,t:number){
   const impact=stream.draw(start,end,lift,on,dt,t)
   pool.clock.value=t
   if(impact){
    emit+=dt*212
    if(hit)pool.spill(end.x*.63,.15,.46,dt*331,dirty)
    else if(end.y<.05)pool.spill(end.x,end.z,.34,dt*600,false)
    while(emit>=1){
     const d=drops[next++%capacity],a=rand()*Math.PI*2,f=rand()
     const r=.35+rand()*1.44
     d.brown=dirty&&f<.33
     d.size=.003+.011*rand()**2
     d.life=.17+rand()*.22
     d.p.copy(end)
     d.v.set(r*Math.cos(a),.48+r*Math.sin(a),.21+rand()*.96)
     if(end.y<.05)d.v.set(r*Math.cos(a),.3+rand(),r*Math.sin(a))
     if(f<.17&&end.y>.12){
      // Rivulets slide down the fabric before dropping from the cuff.
      d.v.set((rand()-.5)*.22,-.24-rand()*.93,.12+rand()*.19)
      d.p.z+=.028
      d.life=.61
     }else if(f>.74&&on){
      const u=.15+.82*rand()
      d.p.lerpVectors(start,end,u)
      d.p.y+=lift*u*(1-u)
      d.v.subVectors(end,start).multiplyScalar(3.7)
      d.v.x+=.49*Math.cos(a);d.v.y+=lift*(1-2*u)*3.7+.43*Math.sin(a)
      d.life=(1-u)/3.7
      d.size*=.59
     }
     // Spread birth times within the frame, including on slow phones.
     d.p.addScaledVector(d.v,rand()*dt)
     emit--
    }
   }
   let count=0
   for(const d of drops){
    if(d.life<=0)continue
    if(d.p.y<=.005){
     if(d.size>.007){
      ring(d.p.x,d.p.z)
      pool.spill(d.p.x,d.p.z,.045+rand()*.083,148,d.brown)
     }
     d.life=0;continue
    }
    const size=d.size*Math.min(1,d.life*17)
    stamp.position.copy(d.p)
    stamp.scale.set(size,size*(1+Math.min(2.7,d.v.length()*.58)),size)
    stamp.quaternion.setFromUnitVectors(up,axis.copy(d.v).normalize())
    stamp.updateMatrix()
    beads.setMatrixAt(count,stamp.matrix)
    beads.setColorAt(count++,d.brown?soil:clear)
    d.life-=dt
    d.p.addScaledVector(d.v,dt)
    d.v.y-=8.7*dt
   }
   beads.count=count
   if(count){beads.instanceMatrix.needsUpdate=true;beads.instanceColor!.needsUpdate=true}
   floor.begin()
   for(const r of rings){
    r.age+=dt
    if(r.age>.42)continue
    floor.arc(r.x,.018,r.z,.025+r.age*.33,.011,.1,5.7,0xe3f7ff,.76*(1-r.age/.42))
   }
   floor.end()
   return impact&&on
  },
  dispose(){stream.dispose();bead.dispose();glass.dispose();floor.dispose();pool.dispose()}
 }
}
