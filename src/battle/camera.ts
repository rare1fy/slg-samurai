import * as T from 'three'

// CameraRoot and anchor are siblings. The preview places the field in the
// scene, while the game keeps it local for weapon sockets and impact trails.
// See art/edo-scenes/evidence/battle.mjs for the independently read values.
export const fieldOrigin=new T.Vector3(1.07,.1,2.91)
export const fieldYaw=-36*Math.PI/180
export const formation=[[-1.75,3.5],[1.75,3.5],[-3.5,7.5],[0,7.5],[3.5,7.5]] as const
export const battleScale=1.99683235/1.726
export const blendDuration=1.5
const deploy=new T.Vector3(-8.520783,37.97,46.95672),fight=new T.Vector3(-17,37,40)
const ready=new T.Quaternion(-.38091722,-.08866229,-.036725126,.9196153).normalize()
const clash=new T.Quaternion(-.36642054,-.19277237,-.07788509,.9069227).normalize()
const inverseAnchor=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-fieldYaw)

export function battleLens(seconds:number,eye:T.Vector3,q:T.Quaternion,local=false){
 const u=T.MathUtils.clamp(seconds/blendDuration,0,1)
 const k=u*u*u*(10+u*(-15+u*6))
 eye.lerpVectors(deploy,fight,k)
 q.slerpQuaternions(ready,clash,k)
 if(local){
  eye.sub(fieldOrigin).applyQuaternion(inverseAnchor)
  q.premultiply(inverseAnchor)
 }
 return 32.1-7.1*k
}
