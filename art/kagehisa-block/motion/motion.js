import * as T from 'three'

export const durations = {idle:3.8,walk:1.1,run:.8,cast:3.2}
export const stride = {walk:1.12,run:2.02}
const TAU=Math.PI*2, cos=Math.cos, sin=Math.sin
export const clamp=x=>Math.min(1,Math.max(0,x))
export const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const pulse=(p,a,b,c,d)=>smooth(a,b,p)*(1-smooth(c,d,p))
const legLength=.684, footBase=.084
const sides=['_L','_R']
const xAxis=new T.Vector3(1,0,0)
const pitchQ=new T.Quaternion()
const footPair=[{y:0,z:0,pitch:0},{y:0,z:0,pitch:0}]

// Stance is linear in ground space. The airborne foot leaves and returns
// with matching velocities and rolls over the toe before lifting.
function footprint(clip,p,s,edo,out){
  let z=.014*s,y=0,pitch=0
  const run=clip==='run'
  if(run||clip==='walk'){
    const u=(p+(s<0?.5:0))%1,stance=run?.34:.58
    const len=stride[clip],start=run?.24:.307
    const v=clamp((u-stance)/(1-stance))
    z=start-len*u+len*smooth(0,1,v)
    const toe=run?.91:.54
    pitch=-(run?.1:.2)*(1-smooth(0,.12,u))+toe*smooth(stance-(run?.15:.17),stance+.07,u)
      -(toe+(run?.1:.2))*smooth(.24,.94,v)
    y=(run?.193:.073)*sin(Math.PI*v)**2*(1+.37*cos(Math.PI*v))
  } else if(clip==='cast' && s>0){
    z+=.292*pulse(p,.35,.51,.817,.975)
    y=.085*(pulse(p,.35,.42,.436,.51)+pulse(p,.817,.88,.892,.975))
  }
  const edge=pitch>=0?(edo?.162:.142):(edo?-.088:-.078)
  z+=footBase*sin(pitch)+edge*(1-cos(pitch))
  y+=footBase*cos(pitch)+edge*sin(pitch)
  out.y=y;out.z=z;out.pitch=pitch
  return out
}

// Solve the thigh, knee and ankle in the plane between hip and sole.
function plant(n,s,foot,x,y,z) {
  const d=sides[Number(s<0)]
  const roll=Math.atan2(-x,y-foot.y)
  const drop=Math.hypot(y-foot.y,x)
  const reach=Math.hypot(drop,foot.z-z)
  const flex=Math.acos(clamp(reach/legLength))
  const angle=-Math.atan2(foot.z-z,drop)-flex
  n['Leg'+d].rotation.set(angle,0,roll,'ZXY')
  n['Shin'+d].rotation.set(2*flex,0,0)
  n['Foot'+d].quaternion.copy(n['Leg'+d].quaternion).multiply(n['Shin'+d].quaternion).invert()
    .multiply(pitchQ.setFromAxisAngle(xAxis,foot.pitch))
}

export function pose(n,clip,p){
  const u=TAU*p,edo=!!n.Daisho,run=clip==='run',moving=run||clip==='walk'
  const cast=clip==='cast', wave=sin(u),sway=cos(u),breath=sin(2*u)
  const step=cast?pulse(p,.34,.53,.79,.985):0
  const load=cast?pulse(p,.03,.19,.416,.53):0
  const wind=cast?pulse(p,.14,.337,.406,.505):0
  const snap=cast?pulse(p,.429,.55,.666,.8):0
  const tug=cast?pulse(p,.664,.768,.805,.951):0
  const prepare=cast?pulse(p,.015,.156,.809,.985):0
  let x=.014*wave,y=.756+.003*breath,z=0
  let lean=.018-.012*breath,twist=.032*wave,tilt=.012*sway
  let look=.23*sin(u-.4)*smooth(0,.18,Math.abs(wave)),nod=.022*sin(2*u-.4)
  if(moving){
    x=(run?.018:.033)*sin(u-.13)
    y=run?.74-.044*cos(2*(u-.91)):.73-.023*cos(2*(u-.42))
    lean=run?.275+.04*cos(2*u):.078+.021*cos(2*u)
    twist=(run?.195:.132)*cos(u-.28)
    tilt=(run?.07:.042)*sin(u-.31)
    look=.031*sin(u-.48)
    nod=(run?.055:.025)*sin(u*2-.48)
  }
  if(cast){
    x=-.044*load+.048*snap-.027*tug
    z=-.058*load+.159*snap+.048*step-.032*tug
    y=.756-.034*load-.061*snap-.074*tug-.029*step
    twist=-.41*load+.59*snap-.32*tug
    lean=.018-.116*wind+.25*snap-.191*tug+.078*load
    tilt=.012+.103*wind-.12*snap+.08*tug
    look=.07*prepare
    nod=-.12*wind+.07*snap+.03*tug
  }
  footprint(clip,p,1,edo,footPair[0])
  footprint(clip,p,-1,edo,footPair[1])
  for(const f of footPair) y=Math.min(y,f.y+Math.sqrt(Math.max(.01,legLength**2-x*x-(f.z-z)**2-.00065)))
  n.Hips.position.set(x,y,z)
  n.Torso.rotation.set(lean,twist,tilt,'YXZ')
  n.Head.rotation.set(nod-.82*lean,look-.89*twist,-tilt*.8,'YXZ')
  if(edo)n.Daisho.rotation.set(.04*breath+(moving?(run?.107:.051)*sin(2*u-.54):.06*snap-.073*tug),-.04*wave,.012*sway)
  for(let i=0;i<2;i++){
    const s=i?-1:1,d=sides[i]
    plant(n,s,footPair[i],x,y,z)
    let arm=.12+.029*s*sin(2*u-.7),bend=.227+.034*breath,out=.082+.018*breath
    if(moving){
      const drive=s*cos(u-.06),forward=(1-drive)*.5
      arm=(run?.296:.194)+drive*(run?.609:.452)
      bend=(run?1.025:.266)+(run?.33:.235)*forward+(run?.123:.079)*s*sin(u-.72)
      out=(run?.16:.105)+.026*cos(u*2)
    }
    if(cast){
      if(s<0){
        arm=.12-.47*prepare-2.43*wind-1.02*snap+.67*tug
        bend=.227+.79*prepare-.24*wind-.79*snap+.43*tug
        out=.082+.24*load+.017*wind-.116*snap+.095*tug
      }else{
        arm=.12-.21*load+.89*snap-.17*tug
        bend=.227+.89*prepare-.49*snap
        out=.082+.24*prepare+.19*snap
      }
    }
    if(s>0 && edo) out+=.099+.102*load
    n['Arm'+d].rotation.set(arm,0,s*out,'XYZ')
    n['Forearm'+d].rotation.set(-bend,-s*(cast?.22*prepare:.055),0)
    n['Hand'+d].rotation.set(.055+.08*s*sin(u-.33)+.23*snap,0,-s*.089)
    if(edo)n['Coat'+d].rotation.set(.015+(run?.24:moving?.137:.01)+
      Math.max(0,n['Leg'+d].rotation.x)*.85+.13*snap-.065*tug+.025*breath,0,s*.019)
  }
}

export function bake(root) {
  const parts={}
  root.traverse(o=>{if(o.isMesh)parts[o.name]=o})
  return Object.entries(durations).map(([clip,length])=>{
    const count=Math.round(length*60)
    const time=Float32Array.from({length:count+1},(_,i)=>i*length/count)
    const tracks=[],samples=[]
    for(let i=0;i<=count;i++){
      pose(parts,clip,i/count)
      samples.push(Object.fromEntries(Object.entries(parts).map(([key,node])=>
        [key,[...node.quaternion.toArray(),...node.position.toArray()]])))
    }
    for(const name of Object.keys(parts)){
      tracks.push(new T.QuaternionKeyframeTrack(name+'.quaternion',time,samples.flatMap(p=>p[name].slice(0,4))))
      if(name==='Hips') tracks.push(new T.VectorKeyframeTrack(name+'.position',time,samples.flatMap(p=>p[name].slice(4))))
    }
    return new T.AnimationClip(clip,length,tracks).optimize()
  })
}
