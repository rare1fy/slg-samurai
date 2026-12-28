import * as T from 'three'
import {warmFinish,warmSurface} from './warm-shaders'
import {lights,type LightMode} from './scene-light'
import {mobile} from './frame-budget'

type Surface='actor'|'foliage'|'scenery'
type Variant={material:T.MeshLambertMaterial,version:number,release:()=>void}
const cast=new Set(['hero','guard','bandit','elder','prisoner','archer','captain','长弓','截路箭'])
const tags={actor:.03,foliage:.54,scenery:1}
const lampCount=8
const passes=new WeakMap<T.WebGLRenderer,WarmPass>()

// One set of targets / programs per GL context. Keep the originals intact:
// the same town and cast are reused by portraits, the prologue and live play.
class WarmPass {
 private firstFrame=true
 private target:T.WebGLRenderTarget
 private screen=new T.Scene()
 private lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
 private quad:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
 private keyDir={value:new T.Vector3()}
 private look:{value:typeof lights[LightMode]}={value:lights.outdoor}
 private lamps={value:Array.from({length:lampCount},()=>new T.Vector3())}
 private lampDistance=new Float32Array(lampCount)
 private lampPosition=new T.Vector3()
 private lit={value:0}
 private dimensions=new T.Vector2()
 private savedLight=new T.Vector3()
 private savedTarget=new T.Vector3()
 private shadowRight=new T.Vector3()
 private shadowUp=new T.Vector3()
 private savedFog=new T.Color()
 private focus=new T.Vector3()
 private meshes:T.Mesh[]=[]
 private originals:T.Mesh['material'][]=[]
 private variants:Record<Surface,Map<T.Material,Variant>>={
  actor:new Map(),foliage:new Map(),scenery:new Map()
 }

 constructor(r:T.WebGLRenderer){
  const gl=r.getContext() as WebGL2RenderingContext,info=gl.getExtension('WEBGL_debug_renderer_info')
  const software=!!info&&/SwiftShader|llvmpipe|Microsoft Basic/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const compact=software||mobile
  const hdr=r.extensions.has('EXT_color_buffer_float')
  // MAX_SAMPLES alone can overstate support for multisampled half-float targets.
  const counts=(format:number):Int32Array=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)
  const depthCounts=counts(gl.DEPTH_COMPONENT24)
  const samples=compact?0:counts(hdr?gl.RGBA16F:gl.RGBA8).find(n=>n<=4&&depthCounts.includes(n))??0
  this.target=new T.WebGLRenderTarget(1,1,{
   type:hdr?T.HalfFloatType:T.UnsignedByteType,samples,
   minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,
   depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const finish=new T.ShaderMaterial({
   uniforms:{
    frame:{value:this.target.texture},depthTex:{value:this.target.depthTexture},dims:{value:this.dimensions},
    n:{value:0},f:{value:0},focusZ:{value:0},ortho:{value:0},span:{value:0},look:this.look,
    radius:{value:0},sharp:{value:0},aperture:{value:0}
   },
   defines:{TAPS:compact?4:9,EDGES:compact?4:8,COMPACT:compact?1:0},
   depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:warmFinish
  })
  this.quad=new T.Mesh(new T.PlaneGeometry(2,2),finish)
  this.quad.frustumCulled=false
  this.screen.add(this.quad)
 }

 private variant(source:T.Material,kind:Surface){
  if(source.transparent||!source.visible)return source
  const lambert=source instanceof T.MeshLambertMaterial
  if(!lambert&&!(kind==='actor'&&source instanceof T.MeshBasicMaterial&&source.vertexColors&&!source.map))return source
  const cache=this.variants[kind],found=cache.get(source)
  if(found?.version===source.version)return found.material
  found?.release()
  const m=lambert?source.clone():new T.MeshLambertMaterial({side:source.side,vertexColors:true})
  m.color=source.color
  if(lambert)m.emissive=source.emissive
  // Keep the coverage tag on the material. Actors, foliage and buildings
  // with the same vertex layout can share a single linked shader program.
  m.customProgramCacheKey=()=>source.customProgramCacheKey()+'-warm'
  m.onBeforeCompile=(shader,r)=>{
   // Preserve cloud shadows, flags and animated mud / rinse uniforms.
   source.onBeforeCompile(shader,r)
   shader.uniforms.keyDir=this.keyDir
   shader.uniforms.look=this.look
   shader.uniforms.lanterns=this.lamps
   shader.uniforms.litCount=this.lit
   shader.uniforms.coverageTag={value:tags[kind]}
   shader.fragmentShader='#define LAMP_COUNT '+lampCount+'\n'+warmSurface+shader.fragmentShader
    .replace('#include <opaque_fragment>',`
     outgoingLight=lacquer(diffuseColor.rgb,outgoingLight,reflectedLight.directDiffuse,normal,vViewPosition);
     #include <opaque_fragment>`)
    .replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.a=coverageTag;')
  }
  const original:T.Material=source
  const release=()=>{
   original.removeEventListener('dispose',release)
   m.dispose()
   cache.delete(source)
  }
  original.addEventListener('dispose',release)
  cache.set(source,{material:m,version:source.version,release})
  return m
 }

 // Keep the nearest active lanterns, including those on sliding partitions.
 // These use local falloff in the surface shader, no extra shadow maps.
 private collect(node:T.Mesh,centres:T.Vector3[]){
  node.updateWorldMatrix(true,false)
  const lamps=this.lamps.value,dist=this.lampDistance
  for(const centre of centres){
   const p=this.lampPosition.copy(centre).applyMatrix4(node.matrixWorld)
   const d=p.distanceToSquared(this.focus)
   let i=this.lit.value
   while(i>0&&d<dist[i-1]){
    if(i<lampCount){dist[i]=dist[i-1];lamps[i].copy(lamps[i-1])}
    i--
   }
   if(i<lampCount){
    dist[i]=d;lamps[i].copy(p)
    if(this.lit.value<lampCount)this.lit.value++
   }
  }
 }

 // Keep the station's narrow bars on the same shadow texels as the camera
 // tracks the player. The two axes cover different world-space distances.
 private alignShadow(sun:T.DirectionalLight,dir:T.Vector3){
  const {camera,mapSize}=sun.shadow,target=sun.target.position
  const right=this.shadowRight.crossVectors(camera.up,dir).normalize()
  const up=this.shadowUp.crossVectors(dir,right)
  const dx=(camera.right-camera.left)/(camera.zoom*mapSize.x)
  const dy=(camera.top-camera.bottom)/(camera.zoom*mapSize.y)
  const x=right.dot(target),y=up.dot(target)
  target.addScaledVector(right,Math.round(x/dx)*dx-x)
        .addScaledVector(up,Math.round(y/dy)*dy-y)
 }

 private dress(node:T.Object3D,parentActor=false){
  if(!node.visible)return
  const actor=parentActor||node.userData.castActor||node.userData.noCut||cast.has(node.name)
  if(node instanceof T.Mesh){
   if(this.look.value.interior&&node.userData.lanterns)this.collect(node,node.userData.lanterns)
   const kind=actor?'actor':node.geometry.userData.grove||node.name==='秋芒'?'foliage':'scenery'
   const original=node.material
   const styled=Array.isArray(original)?original.map(m=>this.variant(m,kind)):this.variant(original,kind)
   if(styled!==original){
    this.meshes.push(node)
    this.originals.push(original)
    node.material=styled
   }
  }
  for(const child of node.children)this.dress(child,actor)
 }

 draw(r:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,mode:LightMode,distance?:number,updatedRoot?:T.Object3D){
  const cam=camera as T.PerspectiveCamera|T.OrthographicCamera
  const sun=scene.children.find((o):o is T.DirectionalLight=>o instanceof T.DirectionalLight&&o.castShadow)
  const {background,fog,matrixWorldAutoUpdate}=scene,autoReset=r.info.autoReset
  const look=this.look.value=lights[mode]
  const city=mode==='city',inside=look.interior,battle=mode==='battle'
  const u=this.quad.material.uniforms,dir=this.keyDir.value
  cam.updateMatrixWorld()
  if(distance===undefined){
   if(battle||!sun)this.focus.set(0,1.1,0)
   else this.focus.copy(sun.target.position)
   if(city)this.focus.y=1.15
  }
  const z=Math.max(cam.near,distance??-this.focus.applyMatrix4(cam.matrixWorldInverse).z)
  const ortho=cam instanceof T.OrthographicCamera
  const span=2*(ortho?1:z)/cam.projectionMatrix.elements[0]
  u.n.value=cam.near;u.f.value=cam.far;u.ortho.value=+ortho
  u.focusZ.value=z;u.span.value=span
  // On a tilted map, even neighbouring selectable roofs differ greatly
  // in camera depth. Keep the play area sharp and soften the outer banks.
  u.sharp.value=ortho ? .72 : (city||inside||battle) ? .5 : .34
  u.radius.value=1.52*(1-.16*(city?1:battle?T.MathUtils.smoothstep(span,5,11):0))
  u.aperture.value=mode==='inspection'?0:ortho&&!inside?6.5:city?9.8:inside?4.25:8.5
  this.lit.value=0
  if(inside)this.focus.set(0,0,-z).applyMatrix4(cam.matrixWorld)
  r.getDrawingBufferSize(this.dimensions)
  if(!this.dimensions.x||!this.dimensions.y)return
  this.target.setSize(this.dimensions.x,this.dimensions.y)
  dir.set(0,1,0)
  if(sun){
   this.savedLight.copy(sun.position)
   this.savedTarget.copy(sun.target.position)
   if(look.direction){
    if(look.station&&r.shadowMap.enabled)this.alignShadow(sun,look.direction)
    sun.position.copy(sun.target.position).addScaledVector(look.direction,this.savedLight.distanceTo(this.savedTarget))
   }
   dir.subVectors(sun.position,sun.target.position).normalize()
  }
  if(look.fog&&fog){
   this.savedFog.copy(fog.color)
   fog.color.setHex(look.fog)
   if(background instanceof T.Color)scene.background=fog.color
  }
  try{
   this.dress(scene)
   // Three also updates invisible descendants by default. After moving
   // between town, jail and a raid those dormant sets can dwarf the live one.
   if(mobile&&matrixWorldAutoUpdate){
    scene.updateWorldMatrix(false,false)
    for(const child of scene.children)if(child.visible&&child!==updatedRoot)child.updateMatrixWorld(true)
    scene.matrixWorldAutoUpdate=false
   }
   r.setRenderTarget(this.target)
   if(this.firstFrame){
    // Queue visible material programs together before the first draw needs
    // their uniforms. Don't compile hidden sets, or reparent live meshes.
    // compile() normally walks every descendant, even hidden ones. The
    // scene already provides the lights. Visit the flat dress list once.
    const visible=new T.Group()
    visible.traverse=visit=>{for(const mesh of this.meshes)visit(mesh)}
    r.compile(visible,cam,scene)
    this.firstFrame=false
   }
   r.render(scene,cam)
   r.setRenderTarget(null)
   // Keep scene draw and triangle counts available to the game profiler.
   r.info.autoReset=false
   r.render(this.screen,this.lens)
  }finally{
   scene.matrixWorldAutoUpdate=matrixWorldAutoUpdate
   if(r.getRenderTarget()===this.target)r.setRenderTarget(null)
   r.info.autoReset=autoReset
   for(let i=0;i<this.meshes.length;i++)this.meshes[i].material=this.originals[i]
   this.meshes.length=this.originals.length=0
   if(sun){
    sun.position.copy(this.savedLight)
    sun.target.position.copy(this.savedTarget)
   }
   if(look.fog&&fog){fog.color.copy(this.savedFog);scene.background=background}
  }
 }

 dispose(){
  for(const cache of Object.values(this.variants))for(const v of cache.values())v.release()
  this.target.dispose()
  this.quad.geometry.dispose()
  this.quad.material.dispose()
 }
}

export function drawWarm(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,mode:LightMode,focusDistance?:number,updatedRoot?:T.Object3D){
 if(!renderer.capabilities?.isWebGL2||renderer.getRenderTarget()){
  renderer.render(scene,camera)
  return
 }
 let pass=passes.get(renderer)
 if(!pass){pass=new WarmPass(renderer);passes.set(renderer,pass)}
 pass.draw(renderer,scene,camera,mode,focusDistance,updatedRoot)
}

export function releaseWarm(renderer:T.WebGLRenderer){
 passes.get(renderer)?.dispose()
 passes.delete(renderer)
}
