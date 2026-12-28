import {cells,posts,distance,type Point} from './design.ts'
import type {State} from './game.ts'
import {walkRoute} from './path.ts'
import type {Beat} from './land.ts'

export const cashDesk:Point=[-3.18,11.35]
export const doorCoins=cells.map(key=>{
 const [x,z]=posts[key].at
 return [Math.sign(x)*1.07,z+1] as Point
})
doorCoins.push([-6.52,-11.76],[6.52,-11.76],[.97,-15.25])
for(const x of [15.49,19.91])for(let j=0;j<4;j++)doorCoins.push([x,-13.3-4*j])
export const cabinet:Point=[-3.6,0]
export const patient:Point=[-3.6,2.42]
export const medicine={at:cabinet,title:'去药柜取绷带',seconds:.73}
export const inWard=(s:State)=>s.scene==='room'&&s.land?.hall==='clinic'
export const paymentRoom=(s:State)=>s.scene==='prison'||s.scene==='room'&&!!s.land&&s.land.hall!=='blackwall'
export const wardAdmission=(s:State)=>s.land?.done.includes(66)&&s.land.clinicAt!==undefined&&s.clock-s.land.clinicAt<2.15

// At work the shift payment goes to the release desk instead of the wallet.
// Other counters earn their own fees as cases pass through the building.
// A full pile waits for a visit. AFK income is handled separately by tick().
export function bankShift(s:State,n:number,amount:number){
 const l=s.land
 if(!l?.done.includes(43))return false
 const onsite=paymentRoom(s),hold=onsite||l.active
 l.cellCoins??=doorCoins.map(()=>0)
 const fill=(j:number,delta:number,cap:number)=>l.cellCoins![j]=Math.min(cap,(l.cellCoins![j]||0)+delta)
 for(let i=0;i<n;i++){
  const ticket=s.released+i
  l.deskCoin=Math.min(4500,(l.deskCoin||0)+(hold?amount:0)+30)
  fill(ticket%6,10,90)
  fill(6+ticket%2,100,1200)
  fill(8,50,4500)
  if(l.done.includes(47))fill(9+ticket%3,10,90)
  if(l.done.includes(48))fill(12,40,350)
  if(l.done.includes(96))fill(13+ticket%3,10,90)
  if(l.done.includes(97))fill(16,40,350)
 }
 return hold
}
export function takeCash(s:State,p:Point){
 const l=s.land
 if(!l||!paymentRoom(s))return 0
 let amount=0
 if(l.deskCoin&&distance(p,cashDesk)<1.12){
  amount=l.deskCoin;l.deskCoin=0;l.deskPaidAt=s.clock
 }
 doorCoins.forEach((at,j)=>{
  if(l.cellCoins?.[j]&&distance(p,at)<.9){
   amount+=l.cellCoins[j];l.cellCoins[j]=0
   ;(l.cellPaidAt??=[])[j]=s.clock
  }
 })
 s.stock.coin+=amount
 return amount
}
export function needsCash(s:State,b:Beat){
 return !!(b.cost?.coin&&s.land&&s.land.done.includes(43)&&
  paymentRoom(s)&&s.stock.coin<1&&s.deposit.paid.coin<b.cost.coin)
}
export function walkAnnex(p:Point,dx:number,dz:number,east:boolean,west:boolean){
 const can=(x:number,z:number)=>{
  const a=Math.abs(x)
  if(a<=9.18)return (z>=-13.01&&z<=-8.76)||a<=1.16&&z>=-8.77&&z<=8.77||
   (z>=8.77&&z<=11.93&&x>=-3.31&&x<=2.04)||
   (z>=-19.61&&z< -13&&x>=-.84&&x<=1.48)
  if(x<0||!east&&!west)return false
  if(x>0&&a>=15.05)return x<21.27&&z>=-28.83&&z<=-9.95
  return z>=-11.77&&z<=-9.95
 }
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06))
 for(let i=0;i<n;i++){
  if(can(p[0]+dx/n,p[1]))p[0]+=dx/n
  if(can(p[0],p[1]+dz/n))p[1]+=dz/n
 }
}
export function stationRoute(start:Point,end:Point):Point[]{
 const segment=(p:Point):Point[]=>{
  const [x,z]=p
  if(x>=15.05)return [p,[x,-10.86],[8,-10.86]]
  if(x<=-10.95)return [p,[x,-10.86],[-8,-10.86]]
  if(Math.abs(x)>8.54)return [p,[8*Math.sign(x),-10.86]]
  return [p]
 }
 const a=segment(start),b=segment(end)
 if(start[0]>=15.05&&end[0]>=15.05||start[0]<=-10.95&&end[0]<=-10.95)return [start,end]
 const mid=walkRoute(a[a.length-1],b[b.length-1])
 return [...a.slice(0,-1),...(mid.length?mid:[a[a.length-1],b[b.length-1]]),...b.slice(0,-1).reverse()]
}

export function walkWard(p:Point,dx:number,dz:number,opened:boolean,emergency:boolean){
 const can=(x:number,z:number)=>{
  if(Math.abs(x)>8.55||z<-.45||z>5.2)return false
  if(!opened)return z>=3.53
  if(z>2.75&&z<3.53&&(x< -5.5||x>.9))return false
  if(!emergency&&z<2.75&&x>.9)return false
  return Math.hypot(x+4.62,z-2.15)>.77
 }
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06))
 for(let i=0;i<n;i++){
  if(can(p[0]+dx/n,p[1]))p[0]+=dx/n
  if(can(p[0],p[1]+dz/n))p[1]+=dz/n
 }
}
export function physician(s:State){
 const l=s.land
 if(!l?.done.includes(66)||l.clinicAt===undefined||l.done.includes(105)||!l.wounded)return
 const elapsed=s.clock-l.clinicAt
 l.wounded=Math.min(l.wounded,elapsed<5.4?2:elapsed<11.4?1:0)
}
