import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const bundle=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  import * as T from 'three'
  import {Skirmish,auto,createRoster,step} from './src/battle/combat.ts'
  import {soldier} from './src/battle/soldier.ts'
  import {BattleEffects} from './src/battle/effects.ts'
  Object.assign(window,{T,Skirmish,auto,createRoster,step,soldier,BattleEffects})
 `},
 bundle:true,write:false
})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const results=await page.evaluate(()=>{
  const out={maxGripError:0,maxLateralError:0,minReach:Infinity,maxGroundError:0,draw:0,thrust:0,cut:0,falls:0,bursts:0,peakVertices:0}
  const p=new T.Vector3(),q=new T.Vector3()
  for(const stage of [1,5,13]){
   const roster=createRoster()
   auto(roster,stage)
   const sim=new Skirmish({stage,boss:stage>1,guided:true,force:210,title:'动作检查'},roster)
   const root=new T.Group(),rigs=[],fx=new BattleEffects(root)
   const geo=root.getObjectByName('Battle strokes').geometry
   while(sim.result===null){
    sim.tick()
    for(const subframe of [0,step/2]){
     const time=sim.time+subframe
     fx.begin(time,sim.events)
     for(const u of sim.units){
      const rig=rigs[u.id]??=soldier(root,u,fx)
      const {actor,muzzle,missileKind}=rig
      rig.draw(time,time,false,sim.result,0)
      if(!actor.root.visible)continue
      if(!Number.isFinite(actor.nodes.Head.getWorldPosition(p).length()))throw Error('Non-finite pose '+u.role)
      if(!u.hp){
       if(time-u.death>.51&&p.y<.59)out.falls++
       continue
      }
      if(actor.spear||missileKind==='arrow'&&u.windup>0&&sim.result===null){
       const grip=actor.grip.R.getWorldPosition(p)
       const prop=actor.spear?actor.spear.localToWorld(q.set(0,-.389,0)):muzzle.getWorldPosition(q)
       out.maxGripError=Math.max(out.maxGripError,prop.distanceTo(grip))
       if(!actor.spear)out.draw=Math.max(out.draw,-muzzle.position.z)
      }
      if(!u.front||!u.strike)continue
      const age=time-u.strike.at
      if(age===0){
       const weapon=actor.spear??actor.grip.R.children[0]
       weapon.localToWorld(p.set(0,actor.spear?1.428:1.147,0))
       actor.root.worldToLocal(p).multiplyScalar(actor.root.scale.x)
       out.maxLateralError=Math.max(out.maxLateralError,Math.abs(p.x))
       out.minReach=Math.min(out.minReach,p.z)
       if(actor.spear)out.thrust++
       else out.cut++
      }
      if(age<=.18&&!u.walking){
       for(const side of ['L','R']){
        actor.nodes['Foot_'+side].localToWorld(p.set(0,-.084,0))
        out.maxGroundError=Math.max(out.maxGroundError,Math.abs(p.y-actor.root.position.y))
       }
      }
     }
     for(const a of sim.arrows){
      if(a.start>time||time>=a.end)continue
      const origin=rigs[a.from.id].muzzle.getWorldPosition(p)
      fx.flight(a,origin,(time-a.start)/(a.end-a.start),.63,1.16-origin.y)
     }
     fx.end(time)
     const attr=geo.attributes.position,live=attr.updateRanges[0].count
     if(!geo.drawRange.count||geo.drawRange.count>=geo.index.count||live>=attr.array.length-60)throw Error('Stroke capacity')
     for(let i=0;i<live;i++)if(!Number.isFinite(attr.array[i]))throw Error('Invalid stroke')
     out.peakVertices=Math.max(out.peakVertices,live/3)
    }
    sim.events=[]
    if(sim.arrows.filter(a=>a.special&&a.from.hero===3).length===3)out.bursts++
   }
   // The finishing blow keeps playing after the simulation has stopped.
   for(const u of sim.units){
    const rig=rigs[u.id]
    rig.draw(sim.time+1,sim.time+1,false,sim.result,1)
    if(rig.actor.root.visible!==!!u.hp)throw Error('Final pose '+u.role)
   }
   fx.dispose()
  }
  return out
 })
 assert(results.maxGripError<.001,JSON.stringify(results))
 assert(results.maxLateralError<.15&&results.minReach>1.8,JSON.stringify(results))
 assert(results.maxGroundError<.001,JSON.stringify(results))
 assert(results.draw>.5&&results.thrust&&results.cut&&results.falls&&results.bursts,JSON.stringify(results))
 console.log('Battle grips, bow draw, contact, footing, burst shots and end poses verified.',results)
}finally{await browser.close()}
