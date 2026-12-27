// A cast locks its target at release. Distance is measured along the road,
// so the same timing works at any screen size and frame rate.
export const chaseLength=30
const interval=1.38
export class Pursuit {
 livestock:boolean
 constructor(livestock=false){this.livestock=livestock}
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
  return r.lead-2.94*this.time-Math.max(0,this.time-r.fall)*3.66
 }
 x(i:number){const r=this.runners[i];return r.lane+.23*Math.sin(Math.min(r.fall,this.time)*1.82+i*2)}
 nearest(){
  return this.runners.findIndex((r,i)=>r.fall===Infinity&&this.range(i)>1.5&&this.range(i)<7.1)
 }
 get cooldown(){return Math.max(0,1-(this.time-this.released)/interval)}
 cast(){
  if(this.time>=chaseLength||this.cooldown>0)return false
  this.target=this.nearest();this.released=this.time;this.outcome=''
  return true
 }
 step(dt:number){
  this.time=Math.min(chaseLength,this.time+dt)
  if(this.released<0||this.outcome||this.time-this.released<.32)return
  if(this.target!==-1){
   this.runners[this.target].fall=this.released+.32;this.count++
   this.outcome='擒获'
  }else this.outcome='落空'
  return this.outcome
 }
}
