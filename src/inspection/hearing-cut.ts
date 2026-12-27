import * as T from 'three'
import {ease} from '../engine/edo-scenes/joinery'

// A pair of diagonal shutters covers the court and cell as each shot ends.
// Work in clip space so the camera can keep moving behind the shutters.
export function hearingCut(root:T.Group){
 const open={value:1.2}
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,uniforms:{opening:open},
  vertexShader:`
   varying float y;
   void main(){
    y=position.y-.118*position.x;
    gl_Position=vec4(position.xy,0.,1.);
   }`,
  fragmentShader:`
   varying float y;
   uniform float opening;
   void main(){
    float shade=smoothstep(opening-.002,opening+.002,abs(y));
    gl_FragColor=vec4(.025,.018,.022,shade*mix(.61,1.,1.-smoothstep(0.,.55,opening)));
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
 mesh.frustumCulled=false;mesh.renderOrder=999;mesh.visible=false
 root.add(mesh)
 return {
  close(t:number){
   mesh.visible=t>0
   open.value=1.15-.55*ease(0,.46,t)-.64*ease(.46,1,t)
  },
  dispose(){mesh.geometry.dispose();material.dispose()}
 }
}
