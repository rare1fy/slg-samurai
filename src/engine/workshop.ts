import * as T from 'three'
import {bake,box,group,ink,pi} from './kit'
import {interiorKit as f} from './edo-scenes/interior'
import {BrushFX} from './brush-fx'
import type {Person} from './people'
import type {Point} from '../design'

const cut=-.307,top=.901,gripHeight=top+.121
const smooth=(a:number,b:number,t:number)=>T.MathUtils.smoothstep(t,a,b)

function bench(frame:T.Group){
 const g=group(frame)
 // A low trestle leaves room for both knees. The beam rests against
 // two wooden stops. The saw teeth travel inside a real slot.
 const surface=group(g,0,.715,0)
 box(surface,f.amber,0,-.047,.017,2.47,.094,.836,.012)
 box(surface,f.cedar,0,-.173,.286,2.29,.17,.131,.014)
 box(surface,0xb87440,cut,.059,-.155,.062,.118,.412,0)
 for(let j=0;j<24;j++){
  const u=j*2.4,d=.08+.008*j
  box(surface,j%3?0xdeaa61:0xf5cc81,cut+d*Math.cos(u),.005,.115+d*.25+d*.46*Math.sin(u),
    .021,.01,.047*(1+.66*Math.sin(j)),.002).rotation.y=u
 }
 for(const s of [-1,1]){
  box(surface,f.oak,s*1.026,-.198,.017,.224,.221,.788,.013)
  for(const dir of [-1,1]){
   box(surface,f.cedar,s*1.026,-.422,.265*dir,.177,.531,.154,.022)
   box(surface,f.iron,s*1.026,-.623,.265*dir,.204,.119,.175,.014)
  }
  box(surface,f.iron,s*1.08,.012,.017,.058,.028,.836,.005)
  box(surface,f.cedar,s*.745,.051,.102,.129,.105,.123,.012)
  const left=s<0?-1.026:cut+.028,right=s<0?cut-.028:1.026
  const x=(left+right)/2,w=right-left
  box(surface,0xde9d59,x,.093,-.155,w,.186,.412,.012)
  for(let j=0;j<3;j++){
   box(surface,0xc07e47,x+.053*s*j,.187,-.247+j*.091,w*(.69-.09*j),.003,.011,.001)
   box(surface,0xf5bf7b,x,.04+.042*j,.052,w*.88,.009,.004,0)
  }
 }
 bake(g)
}

function handSaw(frame:T.Group){
 const g=group(frame)
 g.name='木工手锯'
 box(g,0x502f23,0,0,.02,.082,.099,.348,.027)
 for(let j=-2;j<=2;j++)box(g,j===2?f.brass:ink,0,0,j*.066,.089,.106,.032,.011)
 box(g,0x536475,0,.019,.573,.04,.205,.824,.006)
 box(g,0xc4d6dd,0,-.006,.582,.044,.161,.802,.005)
 box(g,0xe7f3f5,0,.086,.583,.046,.021,.786,.004)
 for(let j=0;j<16;j++)box(g,0x758898,0,-.091,.205+j*.049,.038,.051,.051,0).rotation.x=.68
 bake(g)
 return g
}

export function workbench(root:T.Group,side:number){
 // Cant the trestles slightly so the blade and both hands read from the
 // steep gameplay camera. Keep their corners inside the blocked floor strip.
 const yaw=.282*side
 const frame=group(root,3.6*side,0,-24.639,yaw)
 frame.name=side<0?'西工位':'东工位'
 bench(frame)
 const saw=handSaw(frame),goal=new T.Vector3()
 const fx=new BrushFX(frame,120)
 const at:Point=[frame.position.x-.81*Math.sin(yaw),frame.position.z-.81*Math.cos(yaw)]
 function sawWood(a:Person|undefined,time:number,arrived:number,talk=false){
  const grip=a?smooth(.04,.36,arrived):0
  const drive=a?smooth(.38,.84,arrived):0
  // Four strokes, then a breath to check the line. The cutting stroke
  // pulls towards the body, with the shoulder leading the wrist.
  const cycles=time*(side<0?1.16:1.03)+(side<0?.19:2.37)
  const u=cycles%4.68,phase=u<4?u%1:0
  const pause=smooth(4,4.27,u)-smooth(4.37,4.68,u)
  const push=(smooth(.03,.53,phase)-smooth(.55,.96,phase))*drive
  const lean=(smooth(0,.47,phase)-smooth(.48,.9,phase))*drive
  const pull=(smooth(.54,.69,phase)-smooth(.81,.97,phase))*drive
  saw.position.set(cut,gripHeight-.018*pull,-.545+.304*push)
  fx.begin()
  if(drive>.1){
   // Curls fly off on the pull stroke. Dust hangs over the slot longer.
   const latest=Math.min(3,Math.floor(u-.56)),strokeAge=u-latest-.56
   if(latest>=0&&strokeAge<.77){
    for(let j=0;j<14;j++){
     const v=(strokeAge-.012*j)/(.28+.051*(j%5))
     if(v<=0||v>=1)continue
     const angle=j*2.39+latest*1.41,dir=Math.cos(angle)
     const x=cut+(.27*dir-.169)*v,y=top+.04+(.52+j*.052)*v*(1-v),z=-.16+.18*v*Math.sin(angle)
     if(j%4===0)fx.wash(x,y,z,.07+.16*v,.053+.09*v,0xffdb9c,drive*.41*(1-v),angle)
     const spin=angle+v*6,w=j%3?.012:.021
     fx.stroke(x,y,z,w*3*Math.sin(spin),w*4*Math.cos(spin),.023*dir,w,0xffe2a3,0xac602f,drive*(1-v*v))
    }
   }
  }
  fx.end()
  if(!a)return
  const n=a.nodes
  a.plant(.145*grip,-.135*grip,.749-.044*grip-.039*lean+.012*pull,grip*(-.035+.086*lean),.064*grip)
  n.Torso.rotation.set(.074+.118*grip+.181*lean-.07*pause,.164*lean-.133*grip+.04*pull,.047*grip-.091*lean)
  n.Head.rotation.x=(talk?-.25:.21)-.13*lean+.055*pull-.09*pause
  n.Head.rotation.y=(talk?-.57*side:-.24)-n.Torso.rotation.y*.75
  n.Head.rotation.z=.095*pause
  // During pickup the saw stays put until the hand has closed. On the
  // stroke read its position back from the actual hand, even on stout rigs.
  const take=(hand:'L'|'R',point:T.Vector3)=>{
   if(grip<1){
    const start=frame.worldToLocal(a.grip[hand].getWorldPosition(new T.Vector3()))
    point.lerp(start,1-grip)
    point.y+=.12*Math.sin(grip*pi)
   }
   a.reach(hand,point,frame)
  }
  take('L',goal.set(.296,top+.075,-.282))
  take('R',goal.copy(saw.position))
  if(grip===1)frame.worldToLocal(a.grip.R.getWorldPosition(saw.position))
 }
 return {at,yaw,sawWood}
}
