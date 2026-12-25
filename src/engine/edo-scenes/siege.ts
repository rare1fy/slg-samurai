import * as T from 'three'
import {Carpenter,wood,cedar,ink,beam,pi,sides} from './joinery'
import {stone} from './landscape'

// The fire crossed the west granary, broke at the stone foundations, and
// spread along the canal. Marked sites are in metres in the city frame.
export const ravaged=[
 [-58,63,9],[-58,51,12],[-40,26,10],[-39,18,9],[-45.8,-13.31,10],[-23,-14,11],
 [17,-33,10],[15,3,10],[34,50,12],[51,45,11],[49.9,57.67,11]
]
const black=0x332f2d,coal=0x403938,ash=0x625955,sand=0xae9577
export function ashField(){
 const n=512,bytes=new Uint8Array(n*n)
 function smear(x:number,z:number,w:number,d:number,strength:number){
  const i0=Math.max(0,Math.floor((x-w+96)*n/192)),i1=Math.min(n,(x+w+96)*n/192)
  const j0=Math.max(0,Math.floor((z-d+96)*n/192)),j1=Math.min(n,(z+d+96)*n/192)
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
   const u=(i+.5)*192/n-96-x,v=(j+.5)*192/n-96-z
   const energy=Math.max(0,1-(u/w)**2-(v/d)**2)
   bytes[j*n+i]=Math.max(bytes[j*n+i],Math.floor(255*energy*strength))
  }
 }
 for(const [x,z,r] of ravaged){
  smear(x,z,r*1.35,r*1.14,1)
  smear(x-6,z+3,r*1.32,r*.76,.67)
 }
 for(const [x,z,w,d] of [[-38,70,23,13],[27,-66,28,14],[-72,-28,12,29],[60,0,12,31],[-5,18,14,18],[-4,63,22,14],[-51,-45,22,19]]){
  smear(x,z,w,d,x<0&&x>-10?.36:.71)
 }
 const tex=new T.DataTexture(bytes,n,n,T.RedFormat)
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
export const wornSurface=`
 uniform sampler2D edoAsh;
 vec3 ageSurface(vec3 p){
  if(edoSite<.5||edoSite>5.5)return vec3(1.);
  // World-space mottling applies across adjoining meshes, including the
  // pavement, to avoid the regular borders of independent building lots.
  if(p.y>11.8)return vec3(1.);
  vec3 q=vec3(p.x,p.y,p.z);
  vec4 field=texture(edoDensity,q*.034);
  vec4 grain=texture(edoDensity,q*.224+.15*field.gba);
  vec4 grit=texture(edoDensity,q*vec3(.81,.59,.91));
  float luma=.38*field.r+.32*grain.g+.2*grain.a+.10*grit.b;
  float low=1.-smoothstep(.02,.46,p.y);
  float stripe=smoothstep(.38,.59,luma);
  float chip=smoothstep(.51,.67,.5*grain.r+.28*grit.a+.22*field.g);
  vec3 varied=mix(vec3(.76,.71,.66),vec3(1.056,1.04,1.),stripe);
  varied*=.93+.17*grit.r-.18*chip;
  vec3 dry=mix(vec3(1.),varied,.39+.51*low);
  if(edoSite>1.5)return dry;
  vec2 uv=(p.xz+96.+8.1*(grain.ba-.5)+3.4*(field.rg-.5))/192.;
  float heat=texture(edoAsh,clamp(uv,0.,1.)).r;
  float scorch=smoothstep(.23,.91,heat+.33*(luma-.46)+.16*(grit.g-.5));
  // Soot at the foot of plaster walls, scattered cinders in the street.
  float tide=1.-smoothstep(.46,1.36,p.y-1.14*grain.r);
  float wet=smoothstep(.575,.69,.54*field.g+.46*grain.r);
  dry*=mix(vec3(1.),vec3(.38,.42,.47),wet*low*.47);
  float flame=clamp(scorch*(.55+.45*tide)+.16*tide*chip,0.,1.);
  return dry*mix(vec3(1.),vec3(.309,.269,.237),flame);
 }`

// Repairs are on the faces of an intact wall. No cutout in the masonry.
export function repairs(b:Carpenter,x:number,z:number,yaw:number){
 b.at(x,0,z,yaw,()=>{
  for(const face of sides){
   for(let j=-3;j<=3;j++){
    const u=1.68*j
    b.box(j%2?coal:wood,u,1.29,.36*face,.18,2.52,.19)
    if(j<3)b.bar(j%2?black:cedar,[u,.36,.48*face],[u+1.68,2.24,.48*face],.105,true)
   }
   for(const y of [.52,2.16])b.box(beam,0,y,.54*face,10.73,.13,.105)
   for(let i=0;i<14;i++)b.box(b.pick([ash,ink,coal,sand]),(b.rnd()-.5)*11,.11,face*(.61+b.rnd()*.57),
    .17+b.rnd()*.35,.13+b.rnd()*.19,.26+.27*b.rnd(),b.rnd()*pi,.14)
  }
 })
}
// One surviving side of a command tower can double as a fighting platform.
export function parapet(b:Carpenter,wreck:boolean){
 stone(b,6.41,6.44,0,3)
 b.box(coal,0,1.98,0,5.87,.25,5.86)
 for(let i=-5;i<=5;i++)b.box(i%3?wood:beam,.51*i,2.14,0,.492,.13,5.75)
 for(const x of [-2.56,0,2.56])for(const z of [-2.56,2.56]){
  const h=wreck?1.16+(x<0?3.1:.29)*b.rnd():2.98
  b.box(wreck?black:beam,x,2.15+h/2,z,.26,h,.26,0,wreck?.15*b.rnd():0)
 }
 for(let k=0;k<4;k++)b.at(0,2.21,0,k*pi/2,()=>{
  b.box(wreck?coal:wood,0,.82,2.68,5.47,1.64,.169)
  for(let j=-3;j<=3;j++){
   if(wreck&&j>0&&k%2===0)continue
   const h=wreck?.46+b.rnd()*1.44:1.68
   b.box(wreck?coal:wood,j*.769,h/2,2.68,.746,h,.18,0,wreck?.22*b.rnd():0)
   if(!wreck)b.box(0xbfad90,j*.769,h-.18,2.68,.767,.23,.20)
  }
  b.box(black,0,.37,2.746,5.53,.14,.17)
 })
 if(wreck){
  for(let j=0;j<11;j++)b.box(b.pick([black,coal,ash]),b.rnd()*3-1.5,2.63+b.rnd()*.24,b.rnd()*3-1.41,.27,.18,1.1+2.91*b.rnd(),j*2.27,.39,.12)
  b.bar(black,[-2.41,4.69,-2.53],[1.25,2.25,2.39],.25,true)
 }else{
  for(let i=0;i<3;i++)b.box(beam,(i-1)*2.54,5.1,0,.24,.22,5.63)
  // Weathered split canopy, half of the firing deck stays open.
  for(let j=-2;j<=2;j++)b.box(j===2?0xa99171:0x6a6253,j*.677-1.24,5.26,0,.677,.122,5.81,0,0,-.094)
  b.banner(1.28,1.5,0,0x783226,1.43)
 }
}
export function scaffold(b:Carpenter,x:number,y:number,z:number,w:number,height:number,angle:number,rag=true){
 b.at(x,y,z,angle,()=>{
  const n=Math.ceil(w/2.36),m=Math.ceil(height/2.56)
  for(const k of sides){
   for(let i=0;i<=n;i++){
    const u=w*(i/n-.5)
    b.bar(cedar,[u,0,k*.76],[u,height+.59,k*.76],.089)
    for(let j=1;j<=m;j++){
     const v=j*height/m
     b.rod(beam,u,v,k*.76,.142,.258)
     if(i<n&&k===1)b.bar(wood,[u,v,k*.76],[u+w/n,v-height/m,k*.76],.08)
    }
   }
   for(let j=0;j<=m;j++)b.bar(cedar,[-w*.54,j*height/m,k*.76],[w*.54,j*height/m,k*.76],.088)
  }
  for(let j=1;j<=m;j++)for(let k=-1;k<=1;k++)b.box(k===1?wood:cedar,0,height*j/m,k*.458,w+.65,.087,.435)
  if(rag){
   for(let j=0;j<22;j++){
    if(j===9||j===19)continue
    const a=2*pi*j/22,r=w*.148
    b.box(0x713530,Math.cos(a)*r,height*.739+Math.sin(a)*r,1.174,.27,r*.321,.039,0,a)
   }
   for(const d of sides)b.box(0x713530,d*w*.035,height*.738,1.17,w*.071,w*.071,.041,0,pi*.25)
  }
  if(rag)for(let i=-4;i<4;i++){
   const h=height*(.47+.18*Math.cos(i*.74)+.117*b.rnd())
   const u=w*(i+.5)/10
   b.box(i===-3?0x938267:i===1?0xb8a98c:0xafa184,u,height-h/2,1,w*.10,h,.115,0,.017,.053)
   b.box(0x776550,u,height-.31,1.052,w*.1,.124,.124)
   if(i%3===0)b.box(0x847260,u,height-h*.41,1.129,w*.088,.57,.045)
  }
 })
}
export function fallout(root:T.Group){
 const b=new Carpenter(20132)
 for(const [x,z,r] of ravaged){
  b.at(x,.041,z,0,()=>{
   // Scattered tile shards, split beams and the last glowing strips of roof.
   for(let j=0;j<66;j++){
    const a=pi*2*b.rnd(),d=(.24+b.rnd()*.59)*r,u=d*Math.cos(a),v=d*Math.sin(a)*.81
    if(Math.abs(x+u+4)<3.1||Math.abs(z+v-35)<4.8)continue
    b.box(b.pick([black,coal,ash,0x474d51,0x756452,0x817968]),u,.119+b.rnd()*.107,v,.142+.33*b.rnd(),.09+.121*b.rnd(),.176+b.rnd()*.48,a,b.rnd()*.76)
    if(j%9===0)b.box(j%2?black:beam,u,.191,v,.147,.179,1.31+2.76*b.rnd(),a+.38,.113,.087)
   }

   if(r>=10)b.tree(4.52,-3.32,1.64+b.rnd()*.73,3)
  })
  b.flush(root,'火场遗迹')
 }
 // A line of fallen carts and a hastily thrown barricade outside the keep.
 for(const [x,z,a] of [[-8.9,19,.56],[.22,45,2.23],[-17,53,-.39],[21,-19,-1.1],[-33,-18,.34]]){
  b.at(x,.023,z,a,()=>{
   for(let j=-3;j<=3;j++)b.box(j%3?wood:beam,j*.33,1.32,0,.308,.176,3.13,0,0,-.67)
   for(const d of sides)b.bar(black,[d*.87,.19,3.28],[d*.87,2.65,-1.49],.108,true)
   for(let i=0;i<12;i++){
    const u=i*pi/6
    b.box(black,-1.24,.89+.771*Math.cos(u),.77*Math.sin(u),.15,.139,.403,0,0,u)
    if(i%2===0)b.bar(cedar,[-1.25,.89,0],[-1.25,.89+.77*Math.cos(u),.77*Math.sin(u)],.062,true)
   }
   for(let j=0;j<9;j++)b.box(j%2?black:cedar,b.rnd()*3.3-1,.18,b.rnd()*3.62-.65,.44,.336,.552,j*1.12,.21)
  })
 }
 b.flush(root,'翻倒的辎车')
}
