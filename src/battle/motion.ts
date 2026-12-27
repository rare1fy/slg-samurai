import {MathUtils} from 'three'
import {formation} from './camera.ts'
import {ayaId,skillReady,slots,step,type Unit,type Impact} from './combat.ts'

const mid=.4,front=slots[0][1]+mid,wing=slots[4][0]
const frontWidth=formation[1][0]/slots[1][0],backWidth=formation[4][0]/wing
type Point={x:number,z:number}

// Preserve the deployed slots and the centre line. The outer lanes need
// more depth on screen, but the last step into weapon range must stay 1:1.
export function displayPoint<T extends Point>(p:T,x:number,z:number){
 const depth=z+mid,d=Math.abs(depth)
 const back=mid+MathUtils.lerp(slots[3][1],slots[4][1],Math.min(1,Math.abs(x)/wing))
 const rank=MathUtils.clamp((d-front)/(back-front),0,1)
 const approach=MathUtils.clamp((d-1)/(front-1),0,1)
 const lead=formation[0][1]-front
 p.x=x*MathUtils.lerp(1,MathUtils.lerp(frontWidth,backWidth,rank),approach)
 p.z=depth+Math.sign(depth)*(approach*lead+rank*(formation[4][1]-back-lead))
 return p
}

const facing=(a:Point,b:Point)=>Math.atan2(b.x-a.x,b.z-a.z)
export class BattleMotion {
 // The renderer owns these objects, indexed by the same stable IDs as the
 // simulation. Reuse them so that weapon arcs keep their per-actor history.
 readonly bodies:Unit[]=[]
 private feet:Point[]=[]
 private offsets:Point[]=[]
 private lastTime=0
 reset(){
  this.bodies.length=this.feet.length=this.offsets.length=0
  this.lastTime=0
 }
 sample(units:Unit[],time:number,subframe:number){
  const dt=Math.max(0,time-this.lastTime)
  this.lastTime=time
  const f=MathUtils.clamp(subframe/step,0,1)
  for(const u of units){
   const p=this.feet[u.id]??={x:0,z:0}
   displayPoint(p,MathUtils.lerp(u.prevX??u.x,u.x,f),MathUtils.lerp(u.prevZ??u.z,u.z,f))
  }
  for(const u of units){
   const p=this.feet[u.id],foe=units[u.target]
   const offset=this.offsets[u.id]??={x:0,z:0}
   let x=0,z=0
   if(u.front&&foe){
    const q=this.feet[foe.id],dx=q.x-p.x,dz=q.z-p.z
    const reach=Math.hypot(dx,dz),gap=Math.hypot(u.x-foe.x,u.z-foe.z)
    // Close the visual gap progressively on approach. Two duellists
    // approaching each other share the correction, a bowman stays put.
    const share=foe.front&&foe.target===u.id?.5:1
    const close=1-MathUtils.smoothstep(gap,1.95,3.9)
    const k=share*close*Math.max(0,reach-Math.max(1.95,gap))/Math.max(.01,reach)
    x=dx*k;z=dz*k
   }
   // Never yank a fighter across a lane on a kill or target change.
   const delta=Math.hypot(x-offset.x,z-offset.z)
   if(u.hp&&delta>0){
    const k=Math.min(1,dt*3.5/delta)
    offset.x+=(x-offset.x)*k;offset.z+=(z-offset.z)*k
   }
   const body=this.bodies[u.id]??={...u}
   const {strike,hit}=body
   Object.assign(body,u)
   body.x=p.x+offset.x;body.z=p.z+offset.z
   if(strike&&strike.at===u.strike?.at)body.strike=strike
   if(hit&&hit.at===u.hit?.at)body.hit=hit
  }
  for(const u of units){
   const b=this.bodies[u.id]
   let target=this.bodies[u.target]
   // Ronin's triple shot selects the weakest opponent on release. Aim
   // during the draw without altering the simulation's actual choice.
   const casting=u.windup>0&&skillReady(u,Math.ceil(u.windup/step)*step)
   if(u.hero===ayaId&&casting){
    target=this.bodies.find(f=>f.boss&&f.hp)??target
   }else if(u.hero===3&&!u.front&&casting){
    let weakest:Unit|undefined
    for(const f of this.bodies)if(f.ally!==u.ally&&f.hp&&(!weakest||f.hp<weakest.hp))weakest=f
    target=weakest??target
   }
   if(target)b.angle=facing(b,target)
   if(u.strike&&b.strike===u.strike){
    const foe=this.bodies[u.strike.target]
    b.strike={...u.strike,angle:foe?facing(b,foe):b.angle}
   }
   if(u.hit&&b.hit===u.hit)b.hit=this.impact(u,u.hit)
  }
  return this.bodies
 }
 impact(u:Unit,hit:Impact){
  const victim=this.bodies[u.id],attacker=this.bodies[hit.source]
  return {...hit,x:victim.x,z:victim.z,angle:attacker?facing(victim,attacker):hit.angle}
 }
}
