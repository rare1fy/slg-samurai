// A library of immutable tree meshes and an original cutout atlas.
// Opaque geometry stops at the twigs. Each fork carries independently tilted
// sprays with air between them. Distant silhouettes use the same cutout mipmaps.
// Cell coordinates are local to a tree. Neither the landscape nor its RNG is baked into it.
import * as T from 'three'
import {rng} from '../kit'
import type {Vec} from './stage'
const pi=Math.PI,tau=pi*2
const palette=[
 [0x1a312f,0x315147,0x58705c,0x82906a], // wind-pruned kuromatsu
 [0x562226,0x962a19,0xc74621,0xe67838], // maple
 [0x604624,0x986822,0xc1953e,0xe3be65], // ginkgo
 [0x302b27,0x433b32,0x715539,0xa68554], // stripped limbs
 [0x162c2c,0x29403a,0x405b49,0x6b8062], // cryptomeria
 [0x25382d,0x485639,0x6e793b,0x9da265]  // shade plants
]
const bark=0x493931,dark=0x322c29,sun=0x725743
// Eight rectangular swatches, padded on all sides. The upper left solid patch is
// reserved for wood. All cards are alpha-tested in the shadow pass.
function atlas(){
 const N=128,W=N*4,H=N*2,buf=new Uint8Array(W*H*4)
 const tile=(id:number)=>{
  const r=rng(284+37*id)
  function px(x:number,y:number,v:number){
   if(x<1||x>N-2||y<1||y>N-2)return
   const o=4*((x|0)+(id%4)*N+W*((y|0)+(id>>2)*N))
   for(let k=0;k<3;k++)buf[o+k]=v
   buf[o+3]=255
  }
  function petal(x:number,y:number,l:number,w:number,a:number,v:number){
   const u=Math.cos(a),s=Math.sin(a)
   for(let j=0;j<l;j+=.72){
    const rad=Math.max(.46,Math.round(w*(1-Math.abs(j*2/l-1))**.57))
    for(let i=-rad;i<=rad;i+=.72)px(x+u*j-i*s,y+s*j+i*u,v)
   }
  }
  if(id===0){
   for(let i=1;i<N-1;i++)for(let j=1;j<N-1;j++)px(i,j,255)
  }else if(id<5){
   // A twig and five alternating offshoots. Keep the gaps between the
   // offshoots transparent down to the fork, including on broadleaf trees.
   const needles=id<=2,arc=id===1?.136:id===2?-.101:0
   for(let k=-2;k<=2;k++){
    const a=pi*.5+.375*k+arc+.127*(r()-.5)
    const len=99-10.61*k*k+12*r(),x=64-5*k,y=2+r()*6
    const u=Math.cos(a),v=Math.sin(a)
    petal(x,y,len,1.47,a,147)
    const count=needles?17:9
    for(let j=0;j<count;j++){
     const t=.19+.77*j/count,m=x+t*len*u,n=y+t*len*v
     const b=a+(j%2?1:-1)*(.34+.81*r()),bright=147+57*t+48*r()
     if(needles){
      const reach=8+9*r()
      for(let i=-1;i<=1;i++)petal(m,n,reach*(1-.2*Math.abs(i)),.8+.59*r(),b+.274*i,bright)
     }else{
      const l=7+7.9*r()
      if(id===3){
       for(const i of [-2,-1,0,1,2])petal(m,n,l*(1-.199*Math.abs(i)),1.64,b+i*.431,bright-6*Math.abs(i))
      }else{
       petal(m,n,l,3.41,b,bright)
       for(const i of [-1,1])petal(m,n,l*.92,2.44,b+i*.346,bright-9)
      }
     }
    }
   }
  }else{
   for(let k=0;k<24;k++){
    const x=12+98*r(),a=pi/2+(r()-.5)*1.06,base=3+14*r(),h=(.42+r()*.58)*104
    petal(x,base,h,1.6+1.91*r(),a,135+118*r())
    if(id===5&&k%4===0)petal(x+h*.83*Math.cos(a),base+h*.83*Math.sin(a),h*.19,2.7,a,251)
    if(id===6)for(let j=0;j<8;j++)petal(x+j*h*.098*Math.cos(a),base+j*h*.098*Math.sin(a),h*.24,3.33,a+(j%2?1:-1)*.81,158+r()*87)
   }
  }
 }
 // Neutral RGB under the transparent texels prevents dark borders as
 // the mip chain averages many tiny leaves down to a single pixel.
 for(let i=0;i<buf.length;i+=4)buf[i]=buf[i+1]=buf[i+2]=183
 for(let i=0;i<8;i++)tile(i)
 const map=new T.DataTexture(buf,W,H,T.RGBAFormat)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}
export const foliage=new T.MeshLambertMaterial({map:atlas(),vertexColors:true,side:T.DoubleSide,alphaTest:.343})
foliage.shadowSide=T.DoubleSide
const models=new Map<number,T.BufferGeometry>()
function plus(p:Vec,v:Vec):Vec{return [p[0]+v[0],p[1]+v[1],p[2]+v[2]]}
function around(p:Vec,a:number,r:number,h:number):Vec{return [p[0]+r*Math.cos(a),p[1]+h,p[2]+r*Math.sin(a)]}
function tint(c:number,v:number){return new T.Color(c).multiplyScalar(v).getHex()}
export function grove(kind:number,variant:number){
 const key=kind*10+variant
 if(models.has(key))return models.get(key)!
 const r=rng(45324+key*12431),pick=(n:number)=>Math.floor(r()*n)
 const p:number[]=[],rgb:number[]=[],uv:number[]=[],indices:number[]=[]
 const temp=new T.Color()
 // x and y follow the local width and length of the sprig.
 function quad(a:Vec,b:Vec,c:Vec,d:Vec,base:number,tip=base,tile=0){
  const i=p.length/3
  p.push(...a,...b,...c,...d)
  for(const color of [base,base,tip,tip]){temp.setHex(color);rgb.push(temp.r,temp.g,temp.b)}
  const x=(tile%4+.5)*.25,y=((tile>>2)+.5)*.5,w=tile?.124:0,h=tile?.246:0
  uv.push(x-w,y-h,x+w,y-h,x+w,y+h,x-w,y+h)
  indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 function stick(a:Vec,b:Vec,u:number,v:number,col=bark,cap=false){
  const x=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const f=new T.Vector3(Math.abs(x.y)>.8?1:0,Math.abs(x.y)>.8?0:1,0).cross(x).normalize(),g=x.clone().cross(f)
  const end=(p:Vec,w:number)=>[-1,1,1,-1].map((s,i)=>plus(p,f.clone().multiplyScalar(w*s).addScaledVector(g,w*(i>=2?1:-1)).toArray() as Vec))
  const lo=end(a,u),hi=end(b,v)
  for(let i=0;i<4;i++)quad(lo[i],lo[(i+1)%4],hi[(i+1)%4],hi[i],tint(col,i%2?.68:.81),col)
  if(cap)quad(hi[0],hi[1],hi[2],hi[3],sun)
 }
 function spray(pos:Vec,angle:number,len:number,span:number,rise:number,base:number,tip:number,tile:number){
  const a=around(pos,angle-pi/2,span*.5,0),b=around(pos,angle+pi/2,span*.5,0)
  const bend=.134*r()*span
  quad(a,b,around(b,angle,len,rise+bend),around(a,angle,len,rise-bend),base,tip,tile)
 }
 // A tier is an open fork, never a volume. Individual twigs on a pine
 // flatten toward the light. Hanging maple shoots terminate at different
 // heights and always leave a window to the branch beneath.
 function fork(o:Vec,a:number,R:number,tone:number){
  const broad=kind===1||kind===2,cols=palette[kind]
  const count=broad?4:3
  for(let j=0;j<count;j++){
   const v=j-(count-1)*.5
   const angle=a+v*(broad?1.23:1.34)+r()*.37
   const d=R*(.42+.37*r()),rise=R*(broad?.26+r()*.21:.07+r()*.23)
   const hub=around(o,angle,d,rise)
   stick(o,hub,.032*R,.013*R,dark)
   const tile=broad?kind+2:1+pick(2)
   const side=tint(cols[1],tone),lit=tint(cols[2],tone*(.93+.21*r()))
   const tip=tint(cols[3],tone*(.94+.16*r()))
   spray(o,angle,d+.29*R,R*.84,rise,cols[0],lit,tile)
   // The three ends are deliberately unequal. Never fill the gaps between
   // neighbouring forks by connecting the ends with horizontal surfaces.
   for(let k=-1;k<=1;k++){
    const theta=angle+k*(.86+.27*r()),len=R*(.42+.44*r())
    const fall=(broad?.44:.28)*R
    spray(hub,theta,len,R*(.59+.32*r()),-fall*(.26+.95*r()),side,lit,tile)
    if(k===0||r()<.39)spray(hub,theta-.39,len*.88,R*.68,fall*(.36+r()*.83),lit,tip,tile)
   }
   if(j%2===0){
    const tail=around(hub,angle,d*.68,.014)
    spray(tail,angle-.36,d*.5,R*.48,-R*(broad?.57:.29),side,lit,tile)
   }
  }
  spray(o,a+.572,R*.49,R*.77,R*(broad?.64:.46),cols[1],tint(cols[3],tone),broad?kind+2:1)
 }
 function scrub(x:number,z:number,w:number,h:number,n:number){
  for(let j=0;j<n;j++){
   const a=tau*j/n+r()*.42
   const pos=around([x,.018,z],a,r()*w*.48,0)
   spray(pos,a,w*(.21+r()*.39),w*(.86+r()*.54),h*(r()*.47+.58),0x323724,[0x89955c,0x9c9653,0x65784a,0x88774e][pick(4)],5+pick(3))
  }
 }
 const base:Vec=[0,0,0]
 if(kind===6){
  // Rice tillers are cut back after harvest. Use a short, ochre blade for
  // stubble and a second layer of leaning panicles for standing grain.
  for(let j=0;j<9;j++){
   const angle=j*2.39,foot=around(base,angle,.31*Math.sqrt(r()),0)
   spray(foot,angle,.14+r()*.21,.56+.27*r(),.76+.42*r(),0x554322,variant?0xc0a370:0xb5a356,5)
   if(variant||j%2)continue
   const neck=around(foot,angle,.155,.97+.22*r()),tip=around(neck,angle,.32,-.141)
   stick(foot,neck,.023,.014,0x88743e)
   stick(neck,tip,.057,.013,0xdab366,true)
  }
 }else if(kind===5){
  scrub(0,0,.74,.92,7)
  for(let i=0;i<3;i++){
   const q=around([0,.27+r()*.16,0],i*2.21,.35,0)
   for(let j=0;j<8;j++)spray(q,j*pi/4,.55,.54,.25-r()*.41,0x374227,0x8b9456,4)
  }
 }else{
  const broad=kind===1||kind===2,cedar=kind===4,wild=kind===3
  const bend=cedar?.1:broad?.38:.69
  const nodes:Vec[]=[base,[.084,1.43,.071],[-bend*.49,2.41,.231],[bend*.175,3.41,.062],[-bend*.62,4.39,-.04]]
  const trunk=(y:number):Vec=>{
   const j=y<1.43?0:y<2.41?1:y<3.41?2:3
   const first=nodes[j],next=nodes[j+1],u=(y-first[1])/(next[1]-first[1])
   return [first[0]+(next[0]-first[0])*u,y,first[2]+(next[2]-first[2])*u]
  }
  for(let i=0;i<4;i++)stick(nodes[i],nodes[i+1],.16-.03*i,.126-.03*i,bark,i===3)
  for(let i=0;i<4;i++){
   const a=i*pi/2+r()*.53
   stick([0,.401,0],around(base,a,.54+r()*.26,.042),.121,.054,dark)
   if(i!==1)scrub(.53*Math.cos(a),.53*Math.sin(a),.54,.35+.16*r(),4)
  }
  if(cedar){
   // A Japanese cedar has slender drooping branchlets and an uneven leader.
   // Each tier starts at a different azimuth to prevent a stack of cones.
   for(let j=0;j<9;j++){
    const y=1.07+.403*j,o=trunk(y),R=1.26-.113*j
    const shade=.59+.081*j,c=palette[4]
    for(let k=0;k<4;k++){
     const a=j*2.41+1.58*k+.32*r(),length=R*(.79+.4*r())
     const end=around(o,a,.7*length,.06+.11*r())
     stick(o,end,.034,.009,dark)
     spray(o,a,length*1.36,length*.89,-length*.29,c[0],tint(c[2],shade),2)
     for(const s of [-1,1]){
      spray(end,a+s*.92,length*.61,length*.63,-length*(.31+.39*r()),c[1],tint(c[2],shade),1)
      spray(end,a+s*.54,length*.46,length*.59,.27*length,c[1],tint(c[3],shade*.91),2)
     }
    }
   }
   for(let k=0;k<6;k++)spray(nodes[4],k*1.04,.17,.51,.52+.27*r(),palette[4][1],palette[4][3],2)
  }else if(wild){
   // Bare, broken winter trees get forked, tapering limbs. No leaf balls.
   for(let i=0;i<6;i++){
    const a=i*2.365+r()*.6,o=trunk(1.11+.49*i),u=around(o,a,.67+r()*.54,.34+r()*.33)
    stick(o,u,.086,.051,dark)
    for(const s of [-1,1]){
     const v=around(u,a+s*.68,.54+r()*.23,.27+r()*.61)
     stick(u,v,.053,.029,bark)
     stick(v,around(v,a+s*1.51,.28+r()*.22,.31+r()*.39),.029,.008,dark,true)
     if(i%2===0)stick(v,around(v,a-s*.85,.43,.17),.021,.009,bark,true)
    }
   }
  }else{
   const count=broad?6:5
   for(let j=0;j<count;j++){
    const a=r()*.68+2.39*j+.54*variant
    const start=trunk((broad?1.18:1.01)+(broad?.374:.55)*j)
    const rad=(broad?1.29:1.49)-j*.134+r()*.29
    const elbow=around(start,a+.43,.58*rad,.328+r()*.36)
    const end=around(elbow,a-.47,rad*.597,broad?.49+r()*.38:.11+r()*.22)
    stick(start,elbow,.087,.063,bark)
    stick(elbow,end,.063,.032,dark)
    const width=(broad?.951:1.064)-j*.061+r()*.18
    fork(end,a,width,.71+j*.074+r()*.16)
    const side=j%2?1:-1
    const off=around(elbow,a+1.38*side,rad*.64,.179+r()*.44)
    stick(elbow,off,.045,.017,dark)
    if(j%3===1||broad)fork(off,a+1.19*side,width*.63,.856+j*.051)
    else stick(off,around(off,a+.89*side,.33,.06),.018,.005,dark)
   }
   fork(nodes[4],2.42*variant,broad?.97:.94,1.21)
   if(broad)fork(trunk(3.71),pi+2.42*variant,.79,1.08)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals()
 geo.userData.grove=true
 geo.computeBoundingSphere()
 models.set(key,geo)
 return geo
}
