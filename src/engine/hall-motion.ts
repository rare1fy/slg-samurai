import {Vector3,type Group} from 'three'
import {bake,cyl,group,ink,oak,pi} from './kit'
import type {Person} from './people'
import {BrushFX} from './brush-fx'

export function ease(a:number,b:number,t:number){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}
const point=new Vector3()

// Two hands share the same hilt. The end of the shinai reaches the straw
// cylinder at full extension. The padded post yields only after contact.
export function practice(a:Person,dummy:Group,sign:number,ground:number,radius=.26){
 if(a.spear)a.spear.visible=false
 const sword=group(a.root)
 cyl(sword,oak,0,.39,0,.036,1.22,.054,8)
 cyl(sword,ink,0,.088,0,.085,.042,.085,9)
 cyl(sword,0xe6c88a,0,.948,0,.046,.073,.046,8)
 bake(sword)
 const x=dummy.position.x-sign*(radius+1.465*a.root.scale.x)
 const z=dummy.position.z
 const fx=new BrushFX(a.root,104)
 let started=-Infinity,stopped=-Infinity
 return (t:number,engaged:boolean)=>{
  if(engaged&&started<=stopped)started=t
  if(!engaged&&stopped<started)stopped=t
  const age=t-started
  const ready=engaged?ease(0,.24,age):1-ease(0,.38,t-stopped)
  const beat=ready?(age*(.74+.08*Math.sin(a.phase*4))%1):0
  const wind=ready*ease(.04,.32,beat)*(1-ease(.34,.49,beat))
  const cut=ready*ease(.34,.49,beat)*(1-ease(.53,.89,beat))
  const lag=ready*ease(.38,.49,beat)*(1-ease(.51,.74,beat))
  const impact=Math.max(0,beat-.49)
  const recoil=ready*Math.sin(impact*36)*Math.exp(-impact*11)*(1-ease(.78,.96,beat))
  a.pose(x,z,sign*pi/2,t,0,0,ground,engaged?'battle':'soft')
  a.plant(-.145,.155,.735-.058*cut-.022*wind,.066*cut-.018*wind,.048)
  a.nodes.Torso.rotation.set(.056-.11*wind+.108*cut,.14*cut-.09*wind,-.07*wind)
  a.head.rotation.set(-.15+.06*cut,.18*wind-.11*cut,0)
  if(!engaged)a.bow(.48*Math.sin(pi*ease(.42,1.15,t-stopped)))
  // Keep the raised blade in front of the face, then let the wrists close
  // after the shoulders. The heel and the opposing hand take the recovery.
  sword.position.set(-.04,1.02+.11*ready+.30*wind+.045*cut,.39-.08*wind+.075*cut-.014*recoil)
  sword.rotation.set(.31+.32*ready-.76*wind+.94*lag-.06*recoil,0,.53*(1-ready)+.21*wind)
  a.reach('R',point.set(0,0,0),sword)
  a.reach('L',point.set(0,-.146,0),sword)
  dummy.rotation.z=-sign*.078*recoil
  fx.begin()
  if(ready>.97&&beat>.41&&beat<.57){
   const tip=sword.localToWorld(point.set(0,1,0))
   a.root.worldToLocal(tip)
   const alpha=ease(.41,.455,beat)*(1-ease(.49,.57,beat))
   fx.ribbon(10,tip.x,tip.y,tip.z,0xffecd4,0xcaa77a,(u,p)=>{
    p.set(tip.x,tip.y+.99*u,tip.z-.55*u*u)
    return .059*Math.sin(pi*u)
   },.69*alpha)
  }
  if(impact>0&&impact<.36&&ready>.23){
   for(let i=0;i<11;i++){
    const u=impact/(.212+.046*(i%4)),angle=i*2.4
    if(u>1)continue
    const d=.59*(1-(1-u)**3)
    fx.stroke(.04+d*Math.sin(angle),1.154+.34*Math.cos(angle)*d+.33*u-.78*u*u,
      1.44-.35*d,.09*Math.sin(angle),.118*(1-2*u),-.092,.024,0xffedba,0xb98237,ready*(1-u*u))
   }
  }
  fx.end()
 }
}

const recovery=new WeakMap<Person,BrushFX>()
// The pelvis stays on the mattress throughout recovery. Sit up through
// the spine, keeping the legs under the quilt and one hand braced on it.
export function rest(a:Person,x:number,z:number,mattress:number,t:number,rise:number,treating:boolean){
 const breath=Math.sin((t+a.phase)*2.44)
 const wince=treating?Math.max(0,Math.sin(t*5+a.phase))**3:0
 a.pose(x,z+.65,0,t,0,0,mattress+.184,rise>.4?'soft':'hurt')
 a.rig.rotation.x=-pi/2
 const n=a.nodes
 n.Hips.position.set(0,.75,0)
 n.Torso.rotation.set(.19+.024*breath+.1*wince+1.15*rise,.12*wince,-.09*Math.sin(pi*rise))
 a.head.rotation.set(.12+.13*wince+.09*rise,.14*Math.sin(t*1.16+a.phase),.16*(1-rise))
 a.reach('R',point.set(-.063,.014+.018*breath,.277+.036*wince))
 a.reach('L',point.set(.469,-.103,-.84),a.root)
 // A standing person's ground shadow would float above the quilt.
 for(const child of a.root.children)if(child.type==='Mesh')child.visible=false
 let fx=recovery.get(a)
 if(!fx&&!treating&&!rise)return
 if(!fx){fx=new BrushFX(group(a.root),144);recovery.set(a,fx)}
 fx.begin()
 if(treating||rise>0&&rise<1){
  const strength=treating?.72:Math.sin(rise*pi)
  for(let j=0;j<7;j++){
   const u=((t+a.phase)*.82+j*.618)%1
   const x=.55*Math.sin(j*2.4+u),y=.21+.81*u,z=-.58+.35*Math.cos(j*2.39)
   const k=strength*Math.sin(pi*u)
   fx.wash(x,y,z,.16,.121,0x91edbf,.39*k,j+u)
   fx.stroke(x,y,z,.091*Math.cos(u*7+j),.089,.04,.035,0xf4ffc4,0x4fb98c,k)
  }
 }
 fx.end()
}
