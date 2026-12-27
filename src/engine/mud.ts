import * as T from 'three'
import {rng} from './kit'
import type {Person} from './people'

// A single relief map in the actor's unposed coordinates. Broad smears,
// dragged tails and drops share the same broken edge and catch the same light.
function clay(){
 const rand=rng(149),scale=320,w=384,h=608
 const height=new Float32Array(w*h),texels=new Uint8Array(w*h*4)
 function dab(x:number,y:number,rx:number,ry:number,amount:number){
  x=x*scale+w/2;y*=scale;rx*=scale;ry*=scale
  for(let j=Math.max(0,Math.floor(y-ry));j<=Math.min(h-1,y+ry);j++){
   const dy=(j-y)/ry
   for(let i=Math.max(0,Math.floor(x-rx));i<=Math.min(w-1,x+rx);i++){
    const dx=(i-x)/rx,d=1-dx*dx-dy*dy,k=j*w+i
    if(d>0)height[k]=Math.max(height[k],amount*Math.sqrt(d))
   }
  }
 }
 // Saturated cuffs and sandals. The fall is heavier on one shoulder/cheek.
 dab(0,.01,.36,.21,.95)
 for(const [x,y,r] of [
  [-.078,1.39,.046],[.093,1.50,.036],[-.043,1.606,.071],
  [-.317,1.215,.105],[-.14,1.12,.126],[.176,1.20,.066],[.296,1.032,.107],
  [-.311,.82,.096],[.282,.70,.088],[.047,.866,.104],[-.164,.694,.067],
  [.11,.58,.122],[-.091,.445,.084],[-.148,.285,.108],[.157,.219,.101]
 ]){
  dab(x,y,r*1.22,r,.88)
  for(let i=0;i<54;i++){
   const a=rand()*Math.PI*2,d=i<10?.45+rand()*.66:.88+rand()*1.35
   const u=x+r*d*Math.cos(a),v=y+r*d*Math.sin(a)
   const s=r*(i<10?.27+rand()*.39:.049+.142*rand()**2)
   dab(u,v,s,s*(.78+.6*rand()),.67+.4*rand())
   if(i<3){
    const l=(.6+rand()*.82)*r
    dab(u,v-.55*l,s*.21,l,.89)
    dab(u,v-1.48*l,s*.25,s*.38,.91)
   }
  }
 }
 const grid=Float32Array.from({length:256*256},()=>rand()-.5)
 function noise(x:number,y:number){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,k=(j&255)*256,l=((j+1)&255)*256
  const a=i&255,b=(i+1)&255
  return (grid[k+a]*(1-u)+grid[k+b]*u)*(1-v)+(grid[l+a]*(1-u)+grid[l+b]*u)*v
 }
 for(let k=0;k<height.length;k++){
  const x=k%w,y=Math.floor(k/w)
  height[k]+=.42*noise(x/17,y/19)+.3*noise(x/6,y/7)+.13*noise(x/2,y/2)
 }
 for(let k=0;k<height.length;k++){
  const z=height[k],edge=z-(height[k+2*w-1]??z)
  texels[4*k]=T.MathUtils.clamp(z*224,0,255)
  texels[4*k+1]=T.MathUtils.clamp(125+edge*494,0,255)
  texels[4*k+2]=Math.floor(128+noise(k%w/12,Math.floor(k/w)/12)*252)
  texels[4*k+3]=255
 }
 const texture=new T.DataTexture(texels,w,h)
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=texture.needsUpdate=true
 return texture
}

let relief:T.DataTexture|undefined
// Bind before posing. Meshes and materials on the cached clean actor are
// shared by other scenes, so only this instance gets the extra shader.
export function muddyClothes(man:Person,rinse?:T.DataTexture){
 const parts:{mesh:T.Mesh,original:T.Material,dirty:T.Material,pose:T.Matrix4}[]=[]
 const lastRinse={value:0}
 man.nodes.Hips.traverse(mesh=>{
  if(!(mesh instanceof T.Mesh)||mesh.material.name!=='Dyed cloth')return
  const offset=new T.Vector3(),pose=new T.Matrix4()
  for(let p:T.Object3D|null=mesh;p&&p!==man.nodes.Hips.parent;p=p.parent)offset.add(p.position)
  const original:T.Material=mesh.material,dirty=original.clone()
  dirty.customProgramCacheKey=()=>rinse?'mud-rinse':'mud'
  dirty.onBeforeCompile=s=>{
   s.uniforms.mudOffset={value:offset}
   s.uniforms.clay={value:relief??=clay()}
   if(rinse){
    s.uniforms.washPose={value:pose}
    s.uniforms.rinseMap={value:rinse}
    s.uniforms.lastRinse=lastRinse
   }
   const vary='varying vec2 vDirt; varying vec2 vRinse;\n'
   s.vertexShader=vary+'uniform vec3 mudOffset; uniform mat4 washPose;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 p=position+mudOffset;
    vDirt=vec2(.5,0.)+(p.xy+vec2(.19,-.09)*p.z)/vec2(1.2,1.9);
    ${rinse?'vRinse=vec2(.5,0.)+(washPose*vec4(position,1.)).xy/vec2(1.2,1.9);':''}`)
   s.fragmentShader=vary+'uniform sampler2D clay,rinseMap; uniform float lastRinse;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 crust=texture2D(clay,vDirt).rgb;
    float wet=${rinse?'max(lastRinse,texture2D(rinseMap,vRinse).r)':'0.'};
    float depth=crust.r-wet;
    float body=smoothstep(.40,.46,depth);
    vec3 earth=mix(vec3(.030,.012,.007),vec3(.142,.058,.018),smoothstep(.30,.76,crust.b));
    earth*=.52+.84*crust.g;
    earth+=vec3(.30,.188,.092)*smoothstep(.78,.98,crust.g);
    float film=smoothstep(.18,.36,depth)*.53;
    diffuseColor.rgb*=1.-.25*smoothstep(.10,.65,wet);
    diffuseColor.rgb=mix(diffuseColor.rgb,earth,max(film,body*.93));`)
  }
  mesh.material=dirty
  parts.push({mesh,original,dirty,pose})
 })
 let visible=true
 return {
  setDirty(on:boolean){
   if(visible===on)return
   visible=on
   for(const p of parts)p.mesh.material=on?p.dirty:p.original
  },
  // Freeze the wash coordinates on the joints in the initial bound stance.
  bindPose(){for(const p of parts)p.pose.copy(p.mesh.matrixWorld)},
  finish(t:number){lastRinse.value=t},
  dispose(){for(const p of parts){p.mesh.material=p.original;p.dirty.dispose()}}
 }
}
