// World space in metres, elapsed seconds since the gong. Positive Z points
// into town. Index order is the cast order in town-defense.ts.
const pi=Math.PI
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const smooth=(a:number,b:number,t:number)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
export const pulse=(time:number,a:number,b:number,c:number,d:number)=>smooth(a,b,time)*(1-smooth(c,d,time))
// Accelerate and brake over just the first and last fifth of the run.
function run(a:number,b:number,t:number){
 const v=clamp((t-a)/(b-a))
 return v<.2?3.125*v*v:v>.8?1-3.125*(1-v)**2:(v-.1)*1.25
}
type Route={x:number,z:number,yaw:number,drop:number,visible:boolean}
const mark=(x:number,z:number,yaw:number,drop=0,visible=true):Route=>({x,z,yaw,drop,visible})
type Exchange=[at:number,metres:number,heavy?:boolean]
// Signed displacement is the result of an individual exchange, never an
// offset applied to the entire army. A parry with zero displacement holds.
export type Duel={ally:number,enemy:number,x:number,start:number,home:number,end:number,beats:Exchange[]}
export const duels:Duel[]=[
 {ally:0,enemy:4,x:0,start:1.92,home:1.03,end:27.58,beats:[
  [1.92,.52],[3.03,-.36],[4.49,.8,true],[6.14,-.32],[7.04,.31],[8.55,0],[9.53,.42],
  [11.45,-.65],[12.42,.35],[13.8,-.4],[15.54,0],[16.42,-.87,true],[18.16,.32],
  [19.48,-.48],[20.32,-.75],[21.88,0],[22.98,-.48],[24.15,.34],[25.28,-.98,true],[26.81,-.8,true]]},
 {ally:2,enemy:5,x:-1.57,start:1.28,home:.51,end:26.3,beats:[
  [1.28,.43],[2.4,0],[3.57,.73,true],[5.03,-.57],[6.49,.49],[7.51,.41],[9.1,0],
  [10.05,-.39],[11.23,.45],[12.84,-.76,true],[14.61,-.52],[16.12,.37],[17.52,-.96],
  [18.92,0],[20.51,-.54],[21.36,-.51],[23.43,.27],[24.59,-.6],[25.68,-.83,true]]},
 {ally:3,enemy:6,x:1.51,start:1.56,home:.12,end:28.48,beats:[
  [1.56,.63],[2.72,.97,true],[4.21,0],[5.49,.55],[6.74,-.49],[7.79,.45],[9.31,.35],
  [11.04,.23],[12.23,-.28],[13.29,0],[14.95,-.75,true],[16.81,-.51],[17.93,.32],
  [19.24,-.72],[21.08,-.38],[22.31,0],[23.64,-.58],[24.74,.32],[26.16,-.94,true],[27.69,-.75]]},
 {ally:18,enemy:7,x:-3.06,start:11.86,home:1.25,end:19.13,beats:[
  [11.86,-.69,true],[13.13,.27],[14.26,-.64],[15.65,.3],[16.81,-.77],[18.21,-.88,true]]},
 {ally:17,enemy:8,x:3.09,start:12.54,home:1.51,end:23.78,beats:[
  [12.54,-.96,true],[14.06,0],[15.22,-.51],[16.34,.26],[17.72,-.74],[19.29,-.57],
  [20.64,.3],[22.05,-.71],[23.09,-.82,true]]}
]
export type Blow={at:number,from:number,to:number,heavy:boolean,block:boolean,side:number}
export const blows:Blow[]=duels.flatMap(({ally,enemy,beats})=>beats.map(([at,m,heavy],i)=>{
 const attack=m<0||(m===0&&i%2===1)
 return {at,from:attack?ally:enemy,to:attack?enemy:ally,heavy:!!heavy,block:!m||Math.abs(m)<.4,side:i%2?1:-1}
})).sort((a,b)=>a.at-b.at)
// After the last bodyguard clears the gate the commander makes one
// final attack. Chiyo catches his flank, opening the counter-cut.
blows.push(
 {at:30.52,from:1,to:0,heavy:true,block:true,side:1},
 {at:31.54,from:2,to:1,heavy:false,block:true,side:-1},
 {at:32.52,from:0,to:1,heavy:true,block:false,side:-1}
)
export const arrows=[
 {at:3.85,from:9,to:2},{at:5.85,from:10,to:3},{at:8.07,from:9,to:0},
 {at:10.25,from:10,to:17},{at:12.74,from:22,to:11},{at:14.18,from:23,to:12},
 {at:17.15,from:22,to:9},{at:20.27,from:23,to:10},{at:23.37,from:22,to:13},
 {at:25.12,from:23,to:14}
]
const entry=[-3.57,-3.26,-3.42,-4.05,-4.1]
function pair(d:Duel,lane:number,friend:boolean,t:number){
 const sign=friend?1:-1
 const reach=lane===1||lane===4?.99:.88
 let z=d.home+sign*reach,x=d.x
 for(let i=0;i<d.beats.length;i++){
  const [at,amount,heavy]=d.beats[i],age=t-at
  if(age<-.45)break
  const lunging=amount*sign<0
  const weight=heavy?1.35:1
  if(lunging){
   z-=sign*.21*weight*pulse(age,-.21,-.01,.11,.52)
   z+=amount*run(.13,.69,age)
  }else{
   z+=amount*run(.035,heavy?.42:.34,age)
   z+=sign*.095*weight*pulse(age,.02,.14,.18,.4)
  }
  // Take a small diagonal step around an opponent, then change guard.
  const lateral=.17*(i%2?-1:1)*(lane%2?-1:1)
  x+=lateral*run(-.18,.28,age)
 }
 if(friend&&lane>=3)return mark(x,z,pi)
 if(friend&&lane===0){
  const v=run(.39,1.67,t)
  return mark(mix(-2.82,x,v),mix(2.76,z,v)+.21*Math.sin(pi*v),mix(-1.3,-pi*1.57,smooth(.205,.623,t))+
   pi*.57*smooth(1.14,1.66,t))
 }
 if(!friend){
  const v=run(lane<3?.16+.12*lane:.75+.22*(lane-3),lane<3?d.start-.11:2.82+.29*(lane-3),t)
  z=mix(entry[lane],z,v)
  x+=Math.sign(x)*.17*(1-v)
 }
 return mark(x,z,friend?pi:0)
}
// A gate admits three abreast. Different departure times and exit lanes
// keep the reserve from passing through the retreating front rank.
function escape(p:Route,t:number,start:number,lane:number){
 const a=t-start,dx=lane-p.x,dz=-7.05-p.z
 const duration=Math.hypot(dx,dz)/4.75
 const v=run(.27,.27+duration,a),w=run(.27+duration,.27+duration+1.36,a)
 const face=Math.atan2(dx,dz)
 p.yaw=mix(p.yaw,face,smooth(-.14,.36,a))
 p.yaw=mix(p.yaw,Math.sign(face)*pi,smooth(duration-.13,duration+.35,a))
 p.x+=dx*v;p.z+=dz*v-6.48*w
 p.visible=w<1
 return p
}
const sideEntry=[
 // X on arrival, Z on arrival, start, running time, X after joining, distance behind the line
 [-2.07,4.7,4.28,1.56,-2.44,4.23],[3.09,3.83,4.63,1.53,3.09,0],
 [-3.06,3.73,4.89,1.58,-3.06,0],[1.72,4.66,4.42,1.64,.45,3.45],
 [-.72,5.51,5.12,2.08,-.62,3.46],[3.14,5.64,5.36,1.57,3.08,4.03],
 [-3.28,6.35,5.86,1.44,-5.35,5.36],[.81,6.45,5.44,2.05,.78,5.45],
 [-1.28,7.18,6.17,2.07,-1.81,5.57],[2.95,7.19,6.05,1.63,2.84,5.84],
 [-2.92,8.02,6.54,1.71,-2.82,6.87],[.24,8.39,6.22,2.18,.16,7.33]
]
const reserve=[
 // x, z, entry delay, post, dispersal time, gate lane
 [-2.45,-5.44,1.39,-2.03,19.04,-.81],[2.51,-5.34,1.87,-1.74,21.43,1.52],
 [-3.57,-6.24,2.1,-1.57,12.74,-.94],[3.54,-6.2,2.56,-1.74,14.18,1.51],
 [-1.09,-5.11,1.82,-.95,23.74,-.83],[1.16,-5.27,2.19,-1.26,24.93,1.52],
 [.4,-7.29,4.02,-3.47,18.1,.36]
]
const pairFor=new Map<number,{duel:Duel,lane:number}>()
duels.forEach((duel,lane)=>{for(const id of [duel.ally,duel.enemy])pairFor.set(id,{duel,lane})})
export function locate(id:number,t:number):Route{
 const match=pairFor.get(id)
 if(id===1){
  const advance=run(1.86,3.15,t),retreat=run(21.03,22.14,t)
  const x=.18-.31*advance+.56*retreat-1.13*pulse(t,27.1,27.99,29.14,30.18)
    -.69*pulse(t,29.52,30.47,31.61,32.26)
  const z=-5.15+2.06*advance-1.95*retreat+1.07*run(29.91,30.51,t)
    -.32*run(30.61,30.94,t)-.39*run(31.61,31.96,t)-1.22*run(32.56,33.12,t)
  return escape(mark(x,z,.24-.47*smooth(6,8,t)),t,34.69,.33)
 }
 if(id>=9&&id<=15){
  const [x,z,start,post,disperse,slot]=reserve[id-9]
  const v=run(start,start+1.45,t)
  let dest=post
  if(id===9||id===10)dest-=run(14.81,15.67,t)*1.2
  if(id===13||id===14)dest-=run(15.16,16.03,t)*1.85+run(20.68,21.55,t)*1.32
  if(id===15)dest=-6.36
  const p=mark(x,mix(z,dest,v),-x*.069)
  if(id===11||id===12){
   p.drop=smooth(disperse+.025,disperse+.46,t)
   p.z-=p.drop*.66;p.x+=Math.sign(x)*p.drop*1.0
   return p
  }
  return escape(p,t,disperse,slot)
 }
 if(id>=16){
  const [x,z,start,duration,gatherX,depth]=sideEntry[id-16],side=Math.sign(x)
  const arriving=run(start,start+duration,t)
  const begin=10.78+(id%4)*.18+(id>=22?.81:0)
  const join=run(begin,match?match.duel.start-.1:begin+1.28,t)
  let tx=gatherX,tz=depth+2.49-1.6*run(14.45+id%3*.26,15.54+id%3*.26,t)
   -1.43*run(18.03+id%2*.43,18.98+id%2*.43,t)-1.38*run(22.72,24.11,t)-1.68*run(26.53,27.78,t)
  if(match){
   const p=pair(match.duel,match.lane,true,t)
   tx=p.x;tz=p.z
   if(t>match.duel.end){
    const push=run(match.duel.end+.77,match.duel.end+1.65,t)
    tx-=side*.31*push;tz-=.75*push
   }
  }
  const from=side*(7.8+id%3*.59)
  const dir=pi+side*(1.47*(1-smooth(start+duration-.44,start+duration+.04,t)))
  const chase=run(29.28+.17*(id%6),30.86+.18*(id%6),t)
  return mark(mix(mix(from,x,arriving),tx,join)-(match?.17:.12)*side*chase,
    mix(mix(z+.38,z,arriving),tz,join)-chase*(match?.38:1.01),dir,0,t>start-.01)
 }
 const {duel,lane}=match!
 const friend=duel.ally===id
 const p=pair(duel,lane,friend,t)
 if(friend){
  const chase=run(duel.end+.46,duel.end+1.66,t)
  p.z-=1.32*chase
  if(lane===0){
   p.z+=.23*run(30.56,30.83,t)-.72*run(31.68,32.09,t)-.36*run(32.25,32.52,t)-.65*run(32.83,33.42,t)
   p.x+=.21*run(31.6,32.02,t)
  }else if(lane===1){
   p.x+=.31*run(31,31.45,t)
   p.z-=.61*run(30.79,31.51,t)
  }else p.z-=1.59*run(31.1,32.23,t)
  return p
 }
 if(id===7||id===8){
  p.drop=smooth(duel.end-.78,duel.end-.32,t)
  p.x+=Math.sign(p.x)*.73*p.drop
  p.z-=.23*p.drop
  return p
 }
 return escape(p,t,duel.end,lane===0?.37:lane===1?-.87:1.52)
}
