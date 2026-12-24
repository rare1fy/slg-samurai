import type {Group} from 'three'
import {pi,oak,cedar,dark,cream,tile,mid,ink,rust,gold,teal,stone,group,box,cyl,puff,torus,rng} from './kit'

export function lamp(p:Group,x:number,y:number,z:number,s=1){
 const a=group(p,x,y,z);a.scale.setScalar(s)
 cyl(a,ink,0,0,0,.175,1.15)
 puff(a,0xff4824,0,0,0,.411,.54,.411)
 for(const i of [-2,-1,0,1,2])cyl(a,0xff7040,0,i*.14,0,i===0?.422:Math.abs(i)===2?.36:.402,.035)
 cyl(a,gold,0,-.65,0,.045,.19)
}
export function flag(p:Group,x:number,y:number,z:number,color=teal){
 const a=group(p,x,y,z)
 cyl(a,dark,0,0,0,.069,1.44).rotation.z=pi/2
 for(const i of [-1,1])cyl(a,gold,i*.73,0,0,.075,.12).rotation.z=pi/2
 box(a,color,0,-1,0,1.19,1.98,.082)
 torus(a,cream,0,-.85,.056,.321,.048)
 cyl(a,cream,0,-.85,.062,.187,.034).rotation.x=pi/2
 box(a,gold,0,-1.85,.05,1.14,.056,.028)
}
export function logs(p:Group,x:number,y:number,z:number){
 for(let i=0;i<3;i++){
  const u=x+(i===2?0:i===0?-.34:.34),v=y+(i===2?.91:.32)
  cyl(p,oak,u,v,z,.334,1.93,.334,10).rotation.x=pi/2
  cyl(p,0xffbf71,u,v,z+.976,.286,.051,.286,10).rotation.x=pi/2
  cyl(p,0xdb894d,u,v,z+1,.14,.038).rotation.x=pi/2
 }
}
export function desk(p:Group,x:number,z:number,books=true){
 const a=group(p,x,0,z)
 for(const i of [-1,1])box(a,cedar,.97*i,.45,0,.24,.9,1.11)
 box(a,oak,0,.975,0,2.59,.259,1.33,.07)
 box(a,0xe09857,0,1.09,0,2.64,.115,1.36)
 if(!books)return
 box(a,cream,0,1.17,0,.92,.061,.81)
 for(let i=-2;i<=2;i++)box(a,cedar,i*.131,1.21,0,.036,.014,.56-i*.054,0)
 for(let i=0;i<3;i++)box(a,i===2?teal:0xffdca0,-.877,1.23+i*.135,0,.589,.131,.78).rotation.y=.1*i
 box(a,ink,.825,1.263,0,.414,.253,.414)
 cyl(a,dark,.799,1.576,0,.034,.752).rotation.z=.32
}
function panel(p:Group,w:number){
 box(p,0xffdeab,0,2.7,0,w,5.4,.25)
 box(p,0xfff2c7,0,3.3,.161,w-1,2.77,.055)
 for(let i=-4;i<=4;i++)
  box(p,oak,i*(w-1)/8,3.3,.2,.066,2.81,.089,0)
 for(let i=-2;i<=2;i++)box(p,oak,0,3.3+i*.69,.2,w-.93,.065,.085,0)
 for(let i=0;i<9;i++)box(p,i%2?oak:0xb96f43,(i-4)*w/9,.79,.16,w/9-.018,1.54,.19,.025)
 for(const y of [.19,1.61,4.9,5.57])box(p,cedar,0,y,0,w+.35,.237,.625)
 for(const x of [-w/2,w/2])box(p,dark,x,2.91,0,.42,5.847,.715)
}
function mat(p:Group,x:number,z:number,w:number,d:number){
 box(p,0x537772,x,.111,z,w,.222,d)
 const n=Math.round(w/2.35)
 for(let i=0;i<n;i++)box(p,0xf2cd86,x+((i+.5)/n-.5)*w,.228,z,w/n-.109,.075,d-.151,.025)
}
function screen(p:Group,w:number,h=2.16){
 box(p,0xeec78c,0,h/2,0,w,h,.18)
 for(const i of [-1,1])box(p,cedar,i*(w/2-.071),h/2,0,.158,h+.4,.278)
 for(const y of [.2,h-.1])box(p,dark,0,y,0,w,.18,.27)
 for(let i=0;i<6;i++)box(p,oak,(i-2.5)*w/6,h/2,.1,.062,h,.05,0)
}
function cell(p:Group){
 mat(p,0,0,7.49,5.153)
 for(const i of [-1,1]){
  for(let k=-3;k<=3;k++)box(p,cedar,i*3.53,1.576,k*.753,.229,3.1,.182)
  for(const h of [.367,3.273])box(p,dark,i*3.53,h,0,.4,.34,5.26)
 }
 const front=group(p,0,0,2.442)
 for(let i=-6;i<=6;i++)box(front,0x654034,i*.548,1.79,0,.157,3.2,.203,.031)
 for(const y of [.4,3.28])box(front,dark,0,y,0,7.547,.347,.428)
 for(const x of [-3.55,0,3.55]){
  box(front,cedar,x,1.893,0,.312,3.767,.4)
  box(front,ink,x,.391,0,.355,.454,.467)
  box(front,ink,x,3.224,0,.354,.413,.474)
 }
 box(front,oak,0,3.572,0,7.817,.253,.616)
 for(const x of [-3.11,3.11])lamp(front,x,2.735,.381,.85)
 for(const x of [-1.53,1.53]){
  box(p,0xdb9855,x,.351,-.61,1.705,.235,2.17,.111)
  box(p,cream,x,.512,-1.379,1.38,.292,.62,.145)
  box(front,0xffdc8b,x,1.39,.219,.408,.558,.124)
  cyl(front,ink,x,1.42,.31,.127,.09).rotation.x=pi/2
 }
}
export function tub(p:Group,x:number,z:number){
 const a=group(p,x,0,z)
 cyl(a,0x995735,0,.73,0,1.569,1.388,1.353,16)
 for(let i=0;i<16;i++)box(group(a,0,0,0,i*pi/8),i%2?oak:0xcd8343,0,.735,1.489,.574,1.418,.143).rotation.x=.097
 for(const y of [.369,1.202])cyl(a,0x583831,0,y,0,1.509+y*.096,.119,1.5+y*.096)
 cyl(a,0x47c6d0,0,1.39,0,1.434,.11)
 for(let i=0;i<8;i++)puff(a,i%2?0xb8f7eb:cream,Math.sin(i*2)*1.17,1.465,Math.cos(i*2)*1.17,.113+i*.019,.087,.193)
 box(a,0xf6e4bf,.912,1.49,1.096,.73,.115,1.034).rotation.y=.649
 box(a,0xf6e4bf,1.167,1.279,1.412,.73,.554,.147).rotation.y=.649
}
export function empty(p:Group){
 for(let i=0;i<3;i++)box(p,i===1?oak:0xde914d,-.47,.29+i*.147,0,1.76,.157,.375).rotation.y=i*.25
 for(let i=0;i<5;i++)puff(p,0xbf8753,1.12+.37*Math.sin(i*2),.293,.42*Math.cos(i*2),.241,.199,.241)
 const broom=group(p,-1.53,1,-.395);broom.rotation.z=-.48
 cyl(broom,cedar,0,.48,0,.063,2)
 cyl(broom,0xe5b14f,0,-.488,0,.156,.711,.418,9)
}
export function room(p:Group){
 const rand=rng(78)
 box(p,0x573327,0,-.43,1,84,.52,80)
 for(let i=0;i<17;i++){
   box(p,i%2?0x563332:0x65392d,0,4.49,-12.28-i*1.02,79,.36,1.01)
   box(p,i%2?0x975532:0x9d5e3d,0,-.151,22+i,75,.212,.981)
 }
 box(p,dark,0,5.943,-11.248,44,.396,1.194)
 box(p,oak,0,6.261,-11.248,44,.27,1.294)
 for(let j=-13;j<=21;j++){
  const n=(j%3)*2.5
  for(let i=-2;i<=2;i++){
   const color=[0xe9a965,0xeeb474,0xefb575,0xeab070][Math.floor(rand()*4)]
   const x=i*8+n
   box(p,color,x,-.088,j,7.977,.17,.977,.023)
   if(rand()<.41)box(p,0xd99b5e,x+1.11,.003,j+.26,1.24+rand(),.005,.028,0)
  }
 }
 for(const x of [-3.22,3.22]){
  box(p,0xcb8449,x,.017,1,.28,.046,35)
  box(p,cream,x*.947,.027,1,.05,.022,35)
 }
 for(let i=-2;i<=2;i++)panel(group(p,i*6.78,0,-11.13),6.78)
 for(const s of [-1,1]){
  for(let i=0;i<5;i++)panel(group(p,s*9.818,0,-7.997+i*6.31,-s*pi/2),6.33)
  for(const z of [-5,1.31,7.62,13.93])lamp(p,s*9.1,4,z)
  lamp(p,s*6.78,4.713,-10.51,1.26)
  flag(p,s*1.792,5.12,-10.59,s===1?rust:teal)
 }
 flag(p,0,5.49,-10.431)
 cell(group(p,-4.13,0,-8.127))
 mat(p,5.307,-6.85,7.68,6.26)
 tub(p,4.48,-5.992)
 for(let i=0;i<3;i++)box(p,i===2?cream:teal,6.707,.437+i*.227,-5.315,1.11,.234,1.15,.101)
 for(const s of [-1,1]){
  const a=group(p,s*7.41,0,s===1?1.388:.147,-s*.37)
  mat(a,0,0,4.74,4.537);screen(group(a,0,0,-2.137),4.63,2.569)
  flag(a,1.436,2.639,-1.946,s===1?teal:rust)
  const b=group(p,s*5.968,0,s===1?10.734:9.44,-s*.885)
  mat(b,0,0,5.756,4.547)
  screen(group(b,0,0,-2.187),5.695,2.788)
  lamp(b,-2.383,2.306,-1.724)
  flag(b,1.577,2.51,-1.996)
 }
 const a=group(p,-5.537,.263,8.989,1.795)
 desk(a,0,0)
 mat(p,0,16.99,6.137,4.745)
 desk(group(p,0,.261,15.657,pi),0,0)
 for(const i of [-1,1]){
   box(p,cedar,i*2.513,1.38,15.75,.204,2.756,.204)
   flag(p,i*2.513,2.826,15.555,rust)
 }
}
export function coins(p:Group,x:number,y:number,z:number){
 for(let i=0;i<3;i++){
  cyl(p,0xf39c09,x,y+i*.119,z,.251,.131)
  cyl(p,0xffd225,x,y+.06+i*.119,z,.251,.052)
 }
 box(p,0xb7630e,x,y+.335,z,.097,.028,.097)
}
