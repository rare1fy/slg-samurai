import type {Group} from 'three'
import {group,bake,pi,shade,box,cyl,puff} from './kit'

const coats=[0x573628,0x412b27,0x703e28,0x34272a]
const cream=0xeec797,black=0x221b21
const clamp=(x:number)=>Math.max(0,Math.min(1,x))

// Local +Z is forward. The caller owns translation and steering, while
// distance along that path drives hoof contact, weight shift and head bob.
export function cattle(parent:Group,seed=0,size=1){
 const body=group(parent),trunk=group(body),head=group(body),tail=group(body,0,1.28,-.897)
 body.userData.noCut=true
 const id=Math.abs(Math.floor(seed)),coat=coats[id%coats.length]
 box(trunk,coat,0,1.075,-.058,.968,.928,1.808,.315)
 puff(trunk,coat,0,1.133,.571,.56,.556,.619)
 puff(trunk,coat,0,1.236,-.664,.49,.372,.419)
 for(const d of [-1,1])puff(trunk,coat,d*.266,.943,-.601,.263,.415,.35)
 if(id%3===0)puff(trunk,cream,.307,1.239,-.056,.22,.285,.498)
 bake(trunk)
 box(head,coat,0,.036,.03,.745,.71,.592,.179)
 box(head,coat,0,-.182,.26,.617,.587,.586,.139).rotation.x=-.33
 box(head,0xb07b64,0,-.313,.489,.649,.338,.327,.141)
 if(id%2===0)puff(head,cream,0,.152,.304,.136,.171,.044)
 for(const d of [-1,1]){
  puff(head,black,d*.165,-.306,.646,.049,.053,.019)
  puff(head,black,d*.336,.038,.269,.059,.066,.055)
  puff(head,0xfff6d5,d*.348,.066,.302,.023,.031,.025)
  puff(head,coat,d*.489,.121,-.06,.241,.099,.109).rotation.z=d*.17
  cyl(head,cream,d*.398,.324,-.009,.087,.363,.14,8).rotation.z=-d*1.22
  cyl(head,cream,d*.567,.483,-.017,0,.275,.096,8).rotation.z=-d*.26
 }
 bake(head)
 cyl(tail,coat,0,-.398,0,.057,.791,.037,8)
 puff(tail,black,0,-.86,0,.086,.155,.102)
 bake(tail)
 shade(body,0,.05,2.31,3.11,.027,.61)
 const legs=Array.from({length:4},(_,j)=>{
  const upper=group(body,j%2?.311:-.311,0,j<2?-.601:.639)
  box(upper,coat,0,-.17,0,.254,.51,.263,.091)
  const lower=group(upper,0,-.42,0)
  box(lower,id===1?cream:coat,0,-.161,0,.173,.42,.192,.049)
  const hoof=box(lower,black,0,-.401,.018,.207,.162,.261,.053)
  return {upper,lower,hoof}
 })
 body.scale.setScalar(size)
 function pose(t:number,travel:number,running=1){
  const gait=clamp(running),stance=.298,cycle=travel*stance/(.718*size)+id*.281
  const pulse=Math.sin(cycle*4*pi-.82)*gait
  const breath=Math.sin(2.41*t+seed)
  trunk.position.y=.043*pulse+.012*breath
  trunk.rotation.x=.04*gait*Math.cos(cycle*2*pi)
  head.position.set(0,1.224+.076*pulse+.038*breath,1.017)
  head.rotation.set(.23+.13*pulse+.49*(1-gait)*(.5+.5*breath),.132*Math.sin(t*1.78+seed),.038*breath)
  tail.rotation.set(.28+.61*gait+.083*pulse,0,.29*Math.sin(4.72*t+seed))
  legs.forEach(({upper,lower,hoof},j)=>{
   const f=(cycle+[0,.52,.375,.895][j])%1
   const swing=clamp((f-stance)/(1-stance))
   const forward=.359*gait*(f<stance?1-2*f/stance:2*swing*swing*(3-2*swing)-1)
   const drop=.696+.036*pulse-.276*gait*Math.sin(pi*swing)**2
   const len=Math.hypot(drop,forward),pitch=-Math.atan2(forward,drop),sign=j<2?1:-1
   const a=pitch+sign*Math.acos(clamp((.42**2+len*len-.401**2)/(.84*len)))
   const b=pitch-sign*Math.acos(clamp((.401**2+len*len-.42**2)/(.802*len)))
   upper.position.y=.774+.036*pulse
   upper.rotation.x=a;lower.rotation.x=b-a;hoof.rotation.x=-b
  })
 }
 pose(0,0,0)
 return {body,pose}
}
