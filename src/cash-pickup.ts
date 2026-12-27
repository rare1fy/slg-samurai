import * as T from 'three'
import type {Point} from './design.ts'
import type {State} from './game.ts'
import {cashDesk,doorCoins} from './station.ts'
import {stage} from './viewport.ts'

const spots=[cashDesk,...doorCoins]
const pi=Math.PI
const smooth=T.MathUtils.smoothstep
const clamp=T.MathUtils.clamp
// Use the very same transforms for the idle pile and the first frame of its
// release. A high stack must not snap to a single flat coin before take-off.
function pile(index:number,amount:number){
 const [x,z]=spots[index]
 const big=(index===0||index===9)&&amount>=250
 const bundles=big?5:amount>=180?3:amount>=50?2:1,size=big?1.08:.84
 const n=big?Math.min(11,4+Math.floor(amount/580)):Math.min(6,3+Math.floor(amount/90))
 const layers:{x:number,y:number,z:number,spin:number}[]=[]
 for(let j=0;j<bundles;j++){
  const a=(j-1)*pi/2+.26,dx=j ? .456*Math.cos(a):0,dz=j ? .456*Math.sin(a):0
  for(let k=0;k<n-(j?Math.min(n-2,1+j%4):0);k++){
   const lean=.018*Math.sin(j+k*4)
   layers.push({x:x+dx+lean,y:.154+size*.073*k,z:z+dz-lean,spin:k*.27+j})
  }
 }
 return {x,z,amount,big,size,layers,height:.218+n*size*.073}
}
type Pile=ReturnType<typeof pile>
type Receipt={at:number,scene:State['scene'],source:Pile,label:string,reduced:boolean,side?:number}
// Presentation only. Never derive a new pickup from a saved timestamp or a
// falling stack balance. Walking through an empty counter cannot trigger one.
const receipts=new WeakMap<State,Receipt[]>()
const life=1.15
function active(s:State){
 const list=receipts.get(s)
 if(!list)return
 if(list[0].scene!==s.scene||s.clock<list[0].at||s.clock-list[0].at>life){
  receipts.delete(s)
  return
 }
 while(s.clock-list[list.length-1].at>life)list.pop()
 return list
}

export function showCashPickup(s:State,amount:number){
 if(amount<=0||!s.land)return
 const {deskPaidAt,cellPaidAt}=s.land
 const door=cellPaidAt?.indexOf(s.clock)??-1
 const index=deskPaidAt===s.clock?0:door<0?-1:door+1
 if(!spots[index])return
 const reduced=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 const list=active(s)??[]
 list.unshift({at:s.clock,scene:s.scene,source:pile(index,amount),label:'+'+amount.toLocaleString('zh-CN'),reduced})
 if(list.length>3)list.length=3
 receipts.set(s,list)
}

// Keep the tally on the visible side of the actor, opposite the moving coins.
// Same projection and logical pixel scale as the floor markings and room UI.
export function cashLabel(s:State,view:{project(pt:Point,y:number):Point}){
 const list=active(s)
 if(!list)return ''
 const [x,y]=view.project(s.scene==='room'?s.wingPos:s.pos,2.2)
 if(x<0||x>stage.w||y<0||y>stage.h)return ''
 return list.map((item,i)=>{
  const {at,source,label,reduced}=item
  const age=s.clock-at
  const rise=reduced?0:27*smooth(age,0,.21)+42*age
  const scale=reduced?1:1+.14*Math.sin(pi*Math.min(1,age/.23))
  const alpha=1-smooth(age,.77,life)
  const w=51+label.length*22
  const side=item.side??=(x<260?1:x>stage.w-260?-1:source.x<s.pos[0]?1:-1)
  const cx=clamp(x+side*(32+w*.5),w*.6,stage.w-w*.6)
  const cy=clamp(y-rise-50*i,stage.safeTop+165,stage.h-stage.safeBottom-265)
  return '<g data-cash-pickup="'+label+'" pointer-events="none" opacity="'+alpha+'" transform="translate('+cx+' '+cy+') scale('+scale+')">'+
   '<use href="#ui-cut-icon-coin" x="'+(-w/2)+'" y="-23" width="46" height="46"/>'+
   '<text class="number" x="'+(49-w/2)+'" y="14" font-size="39" fill="#fffdf2" stroke="#30190e" stroke-width="7" stroke-linejoin="round" paint-order="stroke">'+label+'</text></g>'
 }).join('')
}

// Square opening and a raised lip. Vertex colours keep the small coins legible
// as they turn edge-on, without a separate highlight mesh per spinning coin.
function mint(){
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
 const steps=20
 const profile=[
  [.055,-.026,0x77350c],[.061,-.032,0xb65a12],[.072,-.032,0xffed8a],
  [.177,-.032,0xf3991d],[.185,-.041,0xf4a123],[.205,-.041,0xffeb95],
  [.215,-.027,0xd67b19],[.215,.027,0x964409],[.205,.041,0xffef94],
  [.185,.041,0xffc13c],[.177,.032,0xe17b10],[.072,.032,0xffde58],
  [.055,.032,0x81370a]
 ]
 for(let j=0;j<profile.length;j++){
  const [r,h,tint]=profile[j],color=new T.Color(tint)
  for(let i=0;i<steps;i++){
   const a=i*pi*2/steps+pi/4,x=Math.cos(a),y=Math.sin(a)
   const d=r<.1?r/Math.max(Math.abs(x),Math.abs(y)):r
   vertices.push(x*d,y*d,h)
   colors.push(color.r,color.g,color.b)
   const cur=j*steps,next=(j+1)%profile.length*steps,k=(i+1)%steps
   indices.push(cur+i,cur+k,next+i,cur+k,next+k,next+i)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}

export function copperCash(root:T.Group){
 const coins=new T.InstancedMesh(mint(),new T.MeshStandardMaterial({
  vertexColors:true,roughness:.45,metalness:.24,emissive:0x391500
 }),384)
 const star=new T.Shape()
 for(let k=0;k<8;k++){
  const angle=k*pi/4,r=k%2?.25:1
  if(k)star.lineTo(r*Math.cos(angle),r*Math.sin(angle));else star.moveTo(1,0)
 }
 const shines=new T.InstancedMesh(new T.ShapeGeometry(star),new T.MeshBasicMaterial({color:0xfff5b5,side:T.DoubleSide}),spots.length+32)
 coins.name='放行与牢门 · 方孔铜钱';shines.name='铜钱反光'
 for(const batch of [coins,shines]){
  batch.count=0;batch.frustumCulled=false;batch.userData.noCut=true
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(batch)
 }
 const pose=new T.Object3D()
 function place(batch:T.InstancedMesh,x:number,y:number,z:number,pitch:number,spin:number,size:number){
  if(batch.count===batch.instanceMatrix.count)return
  pose.position.set(x,y,z);pose.scale.setScalar(size)
  pose.rotation.set(pitch,0,spin);pose.updateMatrix()
  batch.setMatrixAt(batch.count++,pose.matrix)
 }
 // Separate launch delays, arcs and spin avoid a single rigid ring of coins.
 // The collector's position is sampled every frame through the last impact.
 function collect({source,at,reduced}:Receipt,s:State){
  const age=s.clock-at
  if(age>.96||reduced)return
  const {x,z,amount,layers}=source
  const count=amount<50?5:amount<120?8:amount<250?12:amount<800?18:amount<1800?24:32
  const [px,pz]=s.pos
  for(let j=0;j<Math.max(count,layers.length);j++){
   const origin=layers[j%layers.length]
   if(j>=count){
    if(age<.18)place(coins,origin.x,origin.y,origin.z,-pi/2,origin.spin,source.size*(1-smooth(age,0,.18)))
    continue
   }
   const phase=j*2.39996,delay=(j%6)*.031
   const f=Math.max(0,(age-delay)/(.58+.037*(j%5)))
   if(f>=1)continue
   const launch=1-(1-Math.min(1,f/.34))**3,pull=smooth(f,.27,1)
   const r=(.59+.15*(j%5))*launch*(1-pull)
   const a=phase+(.38+.1*(j%3))*f
   const u=x+(origin.x-x)*(1-launch)+(px-x)*pull+r*Math.cos(a)
   const v=z+(origin.z-z)*(1-launch)+(pz+.19-z)*pull+r*Math.sin(a)*.72
   const h=origin.y*(1-launch)+.25*launch+.82*pull+(.99+(j%7)*.16)*Math.sin(pi*(f**.81))
   const size=(source.size*(1-launch)+1.11*launch)*(1-.94*smooth(f,.81,1))
   place(coins,u,h,v,-pi/2+f*(5.6+j%4*1.46),origin.spin+f*4,size)
   if(j%5===0){
    const glint=Math.sin(pi*clamp((f-.23-.04*(j%4))/.34,0,1))
    if(glint>.01)place(shines,u+.12,h+.19,v+.05,-.93,a,.23*glint)
   }
  }
  for(let j=0;j<4;j++){
   const f=(age-.48-.045*j)/.32
   if(f<=0||f>=1)continue
   const a=j*pi/2+.44,r=.22+.54*f
   place(shines,px+r*Math.cos(a),1.23+.52*Math.sin(a)+.34*f,pz+.41,-.95,f*pi/3,.26*Math.sin(pi*f))
  }
 }
 const stacks:Pile[]=[]
 return (s:State,t:number)=>{
  const l=s.land
  coins.count=shines.count=0
  spots.forEach(([x,z],index)=>{
   const amount=index===0?l?.deskCoin??0:l?.cellCoins?.[index-1]??0
   if(amount>0){
    if(stacks[index]?.amount!==amount)stacks[index]=pile(index,amount)
    const {big,layers,size,height}=stacks[index]
    for(const coin of layers)place(coins,coin.x,coin.y,coin.z,-pi/2,coin.spin,size)
    const pulse=Math.max(0,Math.sin(t*3.19+index*2.45))
    place(shines,x+.096,height,z-.035,-.93,t*1.47,.067+pulse**3*(big?.29:.13))
   }
  })
  const list=active(s)
  if(list)for(const receipt of list)collect(receipt,s)
  coins.instanceMatrix.needsUpdate=shines.instanceMatrix.needsUpdate=true
 }
}
