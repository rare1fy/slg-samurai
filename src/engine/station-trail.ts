import {CircleGeometry,Group,InstancedMesh,Matrix4,MeshBasicMaterial} from 'three'
import type {State} from '../game'
import {distance,type Point} from '../design'
import {current,prisonTarget} from '../land'
import {wingTask} from '../wings'
import {cashDesk,needsCash,wardAdmission} from '../station'
import {stationFrame,toStation} from '../station-floor'
import {stationPath} from '../station-guide'
import {dojoChangeAge,dojoChangeTime} from '../dojo'

function destination(s:State,working:boolean):Point|undefined{
 if(s.scene==='wing'&&!s.dialogue&&!working){
  const q=wingTask(s.wings)
  if(q&&!q.site)return toStation(q.at,'practice')
 }
 const b=current(s)
 if(!s.land||s.dialogue||!b?.hall||b.hall==='blackwall'||s.land.briefing||wardAdmission(s))return
 if(s.scene==='prison')return needsCash(s,b)?cashDesk:undefined
 if(s.scene!=='room'||s.land.hall!==b.hall||b.transfer==='report')return
 if(needsCash(s,b))return cashDesk
 if(working||b.id===113&&dojoChangeAge(s)<dojoChangeTime)return
 const target=prisonTarget(s,b).at
 return target&&toStation(target,stationFrame(s))
}

// A single depth-tested draw call. Dots behind the magistrate, gate or
// furniture disappear naturally, including on long paths toward the camera.
export function stationTrail(root:Group){
 const maxDots=280
 const dot=new CircleGeometry(.058,12).rotateX(-Math.PI/2)
 const dots=new InstancedMesh(dot,new MeshBasicMaterial({color:0xfff9e9,toneMapped:false}),maxDots)
 const pose=new Matrix4()
 dots.name='奉行所地面引路'
 dots.frustumCulled=false
 root.add(dots)
 return (s:State,working:boolean)=>{
  const dest=destination(s,working)
  dots.visible=false
  if(!dest)return
  const route=stationPath(s,s.pos,dest)
  let count=0,offset=.51
  const spacing=.31
  for(let i=1;i<route.length&&count<maxDots;i++){
   const a=route[i-1],b=route[i],len=distance(a,b)
   const stop=i===route.length-1?len-.5:len
   for(;offset<stop&&count<maxDots;offset+=spacing){
    const x=a[0]+(b[0]-a[0])*offset/len,z=a[1]+(b[1]-a[1])*offset/len
    const h=x< -9&&x> -13&&z>12&&z<15.4?.22:.112
    dots.setMatrixAt(count++,pose.makeTranslation(x,h,z))
   }
   offset-=len
  }
  if(!count)return
  dots.count=count
  dots.instanceMatrix.needsUpdate=true
  dots.visible=true
 }
}
