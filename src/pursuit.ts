// A cast locks its target at release. Distance is measured along the road,
// so the same timing works at any screen size and frame rate.
export const chaseLength=30
const interval=1.38
export class Pursuit {
 archery:boolean
 constructor(archery=false){
  this.archery=archery
  // The on-road lesson opens on a reachable runner. Use the normal throw
  // range and cooldown, including on this first cast. The fair is untutored.
  if(!archery)this.runners[0].lead=6.68
  // Targets stay beside the road. Stagger the racks clear of gates and bridges.
  else this.runners.forEach((r,i)=>{
   r.lead=[13.05,25,38,50,62,80,92,105,118,131,144,156,168,188][i]
   r.lane=i%2?1.52:-1.52
  })
 }
 get waiting(){return !this.archery&&this.released<0}
 readonly runners=Array.from({length:14},(_,i)=>({
  lane:[-1.04,1.17,-.52,.82,-1.37,.31][i%6],lead:8.9+7.72*i+(i%3)*.45,
  fall:Infinity
 }))
 time=0
 count=0
 released=-10
 target=-1
 outcome=''
 range(i:number){
  const r=this.runners[i]
  if(this.archery)return r.lead-6.6*this.time
  return r.lead-2.94*this.time-Math.max(0,this.time-r.fall)*3.66
 }
 x(i:number){const r=this.runners[i];return this.archery?r.lane:r.lane+.23*Math.sin(Math.min(r.fall,this.time)*1.82+i*2)}
 nearest(){
  const near=this.archery?3:1.5,far=this.archery?8.2:7.1
  return this.runners.findIndex((r,i)=>r.fall===Infinity&&this.range(i)>near&&this.range(i)<far)
 }
 get cooldown(){return Math.max(0,1-(this.time-this.released)/interval)}
 cast(){
  if(this.time>=chaseLength||this.cooldown>0)return false
  this.target=this.nearest();this.released=this.time;this.outcome=''
  return true
 }
 step(dt:number){
  if(this.waiting)return
  this.time=Math.min(chaseLength,this.time+dt)
  if(this.released<0||this.outcome||this.time-this.released<.32)return
  if(this.target!==-1){
   this.runners[this.target].fall=this.released+.32;this.count++
   this.outcome=this.archery?'命中':'擒获'
  }else this.outcome='落空'
  return this.outcome
 }
}
