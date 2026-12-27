import {along,distance,type Point} from '../design.ts'
import type {State} from '../game.ts'

// Keep the north side of the passage clear for the guide. The magistrate
// and the prisoner turn through the south door and return in single file.
const door:Point=[15.48,15.54],hall:Point=[-.94,20.27]
const outward:Point[]=[[-1.45,21.02],[-1.45,17.53],[1.08,15.54],door]
const cell:Point=[-.86,3.43],lobby:Point=[-2.08,17.64]
const toCell:Point[]=[hall,[-1.38,17.77],[-1.38,10.29],[-.86,8.91],cell]
const toLobby:Point[]=[cell,[-.86,8.91],[-1.89,11.1],lobby]
const toDesk:Point[]=[cell,[-.86,8.91],[-2.72,10.75],[-6.78,10.81],[-6.85,13.43],[-5.81,12.94]]
const toGate:Point[]=[lobby,hall]
const length=(path:Point[])=>path.slice(1).reduce((n,p,i)=>n+distance(p,path[i]),0)
const outLength=length(outward),cellLength=length(toCell),deskLength=length(toDesk)
const lobbyLength=length(toLobby),gateLength=length(toGate)
// The registrar leaves the desk through the same opening he used on
// arrival. Stay on the east side of the aisle, clear of the player's run.
const pipeSpot:Point=[.62,5.13]
const toPipe:Point[]=[...toDesk.slice(2).reverse(),[.57,10.16],pipeSpot]
const fromPipe=[...toPipe].reverse(),pipeLength=length(toPipe)
function step(path:Point[],total:number,m:number){
 const at=along(path,m/total),face=along(path,Math.min(1,(m+.17)/total))
 return {at,face,walking:true,travel:m}
}
const stand=(at:Point,face:Point)=>({at,face,walking:false,travel:0})

export function officeGuide(){
 let travel=0,behind=door[0]
 return (s:State,dt:number,loaded:boolean)=>{
  if(s.step===15&&(s.dialogue!=='15'||s.line>0)){
   const walked=s.dialogue==='15'?Math.max(0,s.beatTime-.96)*3.61:pipeLength
   if(walked<=0)return
   return walked<pipeLength?step(toPipe,pipeLength,walked):stand(pipeSpot,s.pos)
  }
  if(s.dialogue==='16'){
   const walked=Math.max(0,s.beatTime-.35)*3.61
   if(walked<pipeLength)return step(fromPipe,pipeLength,walked)
  }
  if(s.step>8)return
  if(s.step===0){
   if(s.dialogue==='0'){travel=0;behind=door[0];return}
   if(loaded)travel=s.office||!s.approach?outLength:s.approach.time*3.28
   travel=Math.min(outLength,travel+dt*3.28)
   if(travel<outLength)return step(outward,outLength,travel)
   return stand(door,s.pos)
  }
  if(s.step===1||s.incident){
   // Hang back until the lead and the end of the tether have cleared the
   // threshold. If the player turns back, make room along the same path.
   const target=Math.max(4.42,Math.min(door[0],s.pos[0]+3.12))
   if(loaded||s.dialogue==='1'){behind=target;travel=door[0]-target}
   const delta=Math.max(-3.6*dt,Math.min(3.6*dt,target-behind))
   behind+=delta
   travel+=Math.abs(delta)
   const walking=Math.abs(delta)>.001
   const at:Point=[behind,door[1]],face:Point=walking?[behind+Math.sign(delta),door[1]]:s.pos
   return {at,face,walking,travel}
  }
  // Both recruitment scenes end with the elder pointing out a cell.
  // Keep him on the west side of the aisle and beyond the sweep of the door.
  if(s.step===2||s.dialogue==='3'||s.dialogue==='7'){travel=0;return stand(hall,s.pos)}
  if(s.step===3||s.step===7){
   if(loaded)travel=Math.max(0,hall[1]-s.pos[1]+2)
   travel=Math.min(cellLength,travel+dt*3.6)
   return travel<cellLength?step(toCell,cellLength,travel):stand(cell,s.pos)
  }
  if(s.dialogue==='4'||s.dialogue==='8'){travel=0;return stand(cell,s.pos)}
  if(s.step===4||s.step===8){
   // Let the magistrate pass first, then follow to the lobby. Keep the
   // change-of-clothes and intake counters free for the prisoner escort.
   const end=s.step===4?lobbyLength:deskLength,path=s.step===4?toLobby:toDesk
   const limit=s.leg?end:Math.min(end,Math.max(0,s.pos[1]-cell[1]-2.14))
   const previous=travel
   travel=loaded?limit:Math.max(travel,Math.min(limit,travel+dt*3.6))
   if(travel<end){
    const pose=step(path,end,travel)
    return previous===travel?stand(pose.at,s.pos):pose
   }
   if(s.step===8)return
  }
  if(s.step===6&&!s.dialogue){
   if(loaded)travel=Math.max(0,s.pos[1]-lobby[1])
   travel=Math.min(gateLength,travel+dt*3.35)
   return travel<gateLength?step(toGate,gateLength,travel):stand(hall,s.pos)
  }
  if(s.step===5||s.dialogue==='6')travel=0
  return stand(lobby,s.pos)
 }
}
