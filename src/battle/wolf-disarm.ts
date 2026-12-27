import * as T from 'three'

// Preserve the staff's last hand transform before the captain drops to his
// knees. The corded head is wider than the shaft and lands slightly higher.
export function dropStaff(root:T.Group,staff:T.Object3D){
 root.attach(staff)
 const start=staff.position.clone(),rotation=staff.quaternion.clone()
 const up=new T.Vector3(0,1,0),direction=new T.Vector3(.86,.068,.51).normalize()
 const finish=new T.Quaternion().setFromUnitVectors(up,direction)
 const duration=.62,gravity=9.81
 const ground=.065+.072*staff.scale.y
 const velocity=(ground-start.y)/duration+.5*gravity*duration
 const axis=new T.Vector3()
 return (tail:number)=>{
  const t=Math.min(duration,Math.max(0,tail)),f=t/duration
  const bounce=Math.min(.21,Math.max(0,tail-duration))
  const lift=.5*gravity*bounce*(.21-bounce)
  staff.quaternion.slerpQuaternions(rotation,finish,T.MathUtils.smoothstep(f,0,1))
  axis.copy(up).applyQuaternion(staff.quaternion)
  // During the turn neither end may pass through the paving.
  const floor=.065+staff.scale.y*Math.max(.03+.61*axis.y,.15-1.21*axis.y)
  const height=Math.max(floor,start.y+t*(velocity-.5*gravity*t))+lift
  staff.position.set(start.x-.73*f-.31*bounce,height,start.z+1.48*f+.4*bounce)
 }
}
