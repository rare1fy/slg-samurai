import * as T from 'three'
import {Carpenter} from './joinery'
import {bake, box as block, cyl, group, pi, put, rng} from '../kit'
import {Skirmish,createRoster,step,type Challenge,type Unit} from '../../battle/combat'
import {battleLens,battleScale,blendDuration as blend,fieldOrigin,fieldYaw,formation} from '../../battle/camera'
import type {Actor,Builder,Cast,Shot} from './stage'

// Field and two camera poses are measured independently. See evidence/battle.mjs.
// Unity's +Z becomes Three's -Z, including the reflected quaternion.
const {sin,cos}=Math, deg=pi/180
const start=1.9
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
function shot(t:number):Shot{
 const eye=new T.Vector3(),q=new T.Quaternion(),fov=battleLens(t-start,eye,q)
 const a=new T.Euler().setFromQuaternion(q,'YXZ'),sight=new T.Vector3(0,0,-1).applyQuaternion(q)
 const distance=(fieldOrigin.y-eye.y)/sight.y, at=eye.addScaledVector(sight,distance)
 return {name:t<start?'桥头布阵':t<start+blend?'挥军出阵':t<8.8?'短兵相接':'月轮三矢',
  time:t,at:[at.x,at.y,at.z],distance,fov,pitch:-a.x/deg,yaw:a.y/deg,roll:a.z/deg,
  width:2*distance*Math.tan(fov*deg/2)*9/16}
}

const navy=0x202e3b, blue=0x35434d, tile=0x505a5e, wood=0x4f3c33
const red=0x74382c,scarlet=0x995139, gold=0xb28c57, cream=0xe0d5b9, cream2=0xb4a383
const indigo=0x2a4055, white=0xfff7e0, slate=0x625f59, ink=0x242328
const sides=[-1,1]
type G=T.Group
function box(p:G,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
 return block(p,c,x,y,z,w,h,d,0)
}
function disc(p:G,c:number,x:number,y:number,z:number,r:number,h=.01,n=20){
 return cyl(p,c,x,y,z,r,h,r,n)
}
function ring(p:G,c:number,r:number,w:number,y:number,arc=2*pi){
 const mesh=put(p,new T.Mesh(new T.RingGeometry(r-w,r,Math.max(12,Math.ceil(12*arc)),1,0,arc),new T.MeshLambertMaterial({color:c})),0,y,0)
 mesh.rotation.x=-pi/2
 return mesh
}
function spar(p:G,color:number,from:number[],to:number[],thick:number,depth=thick){
 const a=new T.Vector3(...from),b=new T.Vector3(...to),v=b.clone().sub(a)
 a.addScaledVector(v,.5)
 const m=box(p,color,a.x,a.y,a.z,thick,v.length()+.02,depth)
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 return m
}
// A split feather inside two rings. Cast as a relief on paving, flags and crests.
function crest(p:G,r:number,c:number,fill?:number){
 const m=group(p);m.scale.setScalar(r)
 if(fill)disc(m,fill,0,0,0,1.075,.065,36)
 ring(m,c,1,.067,.041);ring(m,c,.864,.027,.041)
 for(const s of sides){
  for(let i=0;i<3;i++){
   const blade=group(m,s*(.32-i*.045),.047,-.26+i*.245)
   box(blade,c,0,0,0,.44-i*.047,.014,.15).rotation.y=-s*.57
  }
 }
 box(m,c,0,.046,0,.09,.018,1.33)
}
function banner(p:G,x:number,y:number,z:number,team:number,yaw:number){
 const b=group(p,x,y,z,yaw)
 disc(b,wood,0,2,0,.056,4.15,8)
 cyl(b,gold,0,4.15,0,.042,.285,.143,8)
 box(b,gold,.613,3.9,0,1.53,.07,.082)
 box(b,team,.662,2.89,0,1.108,1.93,.065)
 for(let j=0;j<7;j++){
  const length=[.52,.22,.43,.64,.31,.54,.39][j]
  box(b,team,.187+j*.158,1.93-length/2,0,.16,length,.063)
 }
 for(const x of [.155,1.17])box(b,cream,x,2.89,.004,.032,1.93,.074)
 for(const yy of [1.985,3.68])box(b,gold,.667,yy,0,1.09,.048,.08)
 for(const side of sides){
  const face=group(b,.667,2.925,side*.055)
  face.rotation.x=side*pi/2
  crest(face,.412,cream)
  for(const s of sides)box(b,cream,.666+s*.208,2.043,side*.038,.089,.54,.04).rotation.z=s*.29
 }
}
function lamp(p:G,x:number,y:number,z:number){
 const l=group(p,x,y,z)
 disc(l,wood,0,.65,0,.052,.63,8)
 cyl(l,scarlet,0,0,0,.305,.85,.305,10)
 for(const s of sides){
  cyl(l,ink,0,s*.451,0,.23,.13,.23,10)
  disc(l,gold,0,s*.327,0,.312,.045,10)
 }
 disc(l,0xd29451,0,0,0,.318,.52,10)
 box(l,cream,0,.012,.309,.215,.305,.045).rotation.z=.785
 disc(l,red,0,-.63,0,.055,.234,8)
}
// Sloped roof sections meet at uplifted eaves. Ribs are spaced to survive a
// phone-sized render without turning into a single bright band.
function roof(p:G,w:number,y:number,d:number){
 const b=group(p,0,y,0)
 box(b,wood,0,0,0,w-.49,.4,d-.63)
 box(b,cream2,0,.193,0,w-.34,.135,d-.44)
 for(const s of sides){
  for(let j=0;j<2;j++){
   const seg=group(b,0,j?.426:.89,s*d*(j?.375:.125))
   seg.rotation.x=s*(j?.263:.557)
   const width=w-(1-j)*.88
   box(seg,j?blue:tile,0,0,0,width,.221,d*(j?.29:.315))
   const n=Math.round(width/.4)
   for(let i=0;i<=n;i++){
    const x=width*(i/n-.5)
    box(seg,i%3?tile:0x646c6e,x,.113,0,.09,.09,d*(j?.292:.315))
   }
   if(j){
    box(seg,navy,0,-.046,s*d*.144,width+.15,.258,.149)
    for(const edge of sides){
     const tip=group(seg,edge*(w*.5+.29),.152,0)
     tip.rotation.z=.402*edge
     box(tip,blue,0,0,0,.774,.237,d*.32)
     box(tip,gold,0,-.035,s*d*.161,.781,.163,.109)
    }
   }
  }
 }
 box(b,navy,0,1.235,0,w-.538,.365,.35)
 box(b,tile,0,1.449,0,w-.446,.103,.416)
 for(const s of sides){
  const end=group(b,s*(w*.5-.26),1.48,0)
  box(end,gold,0,0,0,.341,.546,.432).rotation.z=-s*.52
  box(end,navy,s*.24,.236,0,.134,.295,.338)
 }
}
const gateZ=-13.78,gatePost=3.33
function gate(p:G){
 const g=group(p,0,0,gateZ)
 for(let i=0;i<8;i++)box(g,i%2?0xaba49b:0xbab0a2,0,.062+i*.107,2.69-i*.35,10,.194,.38)
 box(g,slate,0,.27,-2.62,10,1.1,5.55)
 for(const s of sides){
  for(const z of [-.92,.92]){
   const x=s*gatePost
   box(g,slate,x,.87,z,1.01,.48,1.01)
   box(g,red,x,2.45,z,.64,3.28,.64)
   for(const y of [1.26,3.56])box(g,gold,x,y,z,.679,.186,.679)
   box(g,scarlet,x,3.952,z,1.32,.347,1.11)
  }
  box(g,red,s*2.33,2.15,-.84,1.41,2.92,.209)
  for(const y of [1.04,2.09,3.31])box(g,ink,s*2.33,y,-.71,1.45,.145,.078)
  lamp(g,s*2.41,2.99,1.12)
 }
 box(g,red,0,4.196,0,9.13,.471,2.98)
 box(g,gold,0,4.35,0,9.18,.103,3.036)
 const front=group(g,0,3.959,1.573);front.rotation.x=pi/2
 crest(front,.697,gold,navy)
 roof(g,9.13,4.384,3.95)
}
export function drum(p:G,x:number,z:number,angle:number){
 const b=group(p,x,0,z,angle)
 for(const s of sides){
  box(b,navy,.642*s,.31,0,.211,.235,1.664)
  for(const v of sides)spar(b,red,[s*.648,.355,v*.673],[s*.648,1.381,-v*.467],.137)
 }
 const face=group(b,0,1.424,0)
 face.rotation.x=1.032
 disc(face,red,0,0,0,.859,1.05,16)
 for(const s of sides){
  disc(face,wood,0,.511*s,0,.862,.164,16)
  disc(face,gold,0,.397*s,0,.865,.067,16)
  disc(face,cream,0,.603*s,0,.791,.056,16)
  for(let j=0;j<16;j++){
   const yaw=j*pi/8
   disc(face,wood,.705*cos(yaw),.641*s,.705*sin(yaw),.029,.035,6)
  }
 }
 const badge=group(face,0,.641,0)
 crest(badge,.4,navy)
}
function approach(p:G){
 for(const s of sides){
  drum(p,s*2.48,13.797,-.25*s)
  for(let j=0;j<5;j++){
   const b=group(p,s*(2.158+j*.395),.083,15.387)
   box(b,wood,0,.48,0,.298,.974,.169).rotation.x=-.15
   box(b,scarlet,0,.68,-.167,.326,.117,.066)
   cyl(b,wood,0,.997,0,.054,1.926,.054,7)
   cyl(b,slate,0,2.162,0,.016,.544,.133,5)
  }
  // Solid backing runs into the rear gateposts, behind seven timber bays.
  const span=17.844-gatePost,wall=group(p,s*gatePost,0,gateZ-1.04)
  box(wall,cream2,s*span/2,1.11,0,span,2.273,.408)
  box(wall,slate,s*span/2,.33,0,span,.716,.612)
  box(wall,blue,s*span/2,2.316,0,span,.254,.89)
  for(let j=1;j<=7;j++)box(wall,wood,s*j*span/7,1.487,0,.175,1.65,.562)
 }
}
// Broken stakes, iron-bound booms and discarded timbers in the moat.
function defenses(a:G){
 for(const s of sides){
  for(let i=0;i<29;i++){
   const u=s*(5.98+Math.sin(7*i)*1.51),v=11.02+Math.cos(3.06*i)*.49,h=.29+(i%7)*.098
   spar(a,0x927e56,[u,.03,v],[u+.36,h,v],.038)
   spar(a,0xb8a681,[u+.36,h,v],[u+.65,h+.109,v],.063)
  }
  for(let i=0;i<3;i++){
   const x=s*(7.11+.96*i),z=-s*(5.17+i*.76)
   const boom=group(a,x,-1.6,z,-.47)
   box(boom,wood,0,0,0,.41,.34,3.65)
   for(const k of sides)box(boom,ink,0,.01,k*1.3,.466,.4,.22)
   const h=i===1?1.92:.89
   cyl(boom,wood,0,h/2,0,.16,h,.23,7)
   cyl(boom,0x977558,0,h+.22,0,.02,.48,.16,7)
   disc(boom,ink,0,h-.16,0,.18,.113,7)
  }
  for(const d of sides){
   const rack=group(a,6.56*s,.089,11.4*d,-s*d*.18)
   box(rack,wood,0,.72,0,4.66,.241,.23)
   for(let i=-2;i<=2;i++){
    const x=i*.93
    for(const k of sides){
     const pole=group(rack,x,.7,.106*k)
     pole.rotation.x=.65*k
     disc(pole,wood,0,.128,0,.132,2.12,7)
     cyl(pole,0xad8c62,0,1.423,0,.012,.487,.133,7)
     disc(pole,0x987c55,0,.306,0,.159,.128,7)
    }
   }
  }
 }
}
function wreckage(p:G){
 // Deck repairs run across the old seams. Keep the center clear of clutter.
 for(const [x,z,ang] of [[-3.56,-5.39,.28],[3.84,1.33,-.23],[-4.27,8.77,.07],[4.48,-8.86,-.09]]){
  const m=group(p,x,.021,z,ang)
  for(let j=-1;j<=1;j++){
   box(m,j===0?0x755a44:0x92755a,j*.43,0,.12*j,.414,.053,2.18)
   for(const k of sides)disc(m,ink,j*.43,.031,k*.846+.12*j,.054,.017,6)
  }
 }
 for(const [x,z,a] of [[-2.82,2.54,1.11],[3.34,-4.86,.83],[-3.78,-1.95,-.62],[2.27,8.95,.65],[-1.39,-8.77,-.72]]){
  const g=group(p,x,.011,z,a)
  for(let i=0;i<3;i++){
   box(g,0x634f40,.195*i,0,i*.21,.046,.016,1.26-.23*i).rotation.y=.067*i
   box(g,0xc5ae86,.195*i-.041,0,i*.21,.028,.011,1.22-.23*i).rotation.y=.067*i
  }
 }
 for(const s of sides){
  for(const z of [-6.11,3.53,6.129]){
   const g=group(p,s*4.87,.011,z,s*.71)
   spar(g,wood,[0,0,0],[.22,.98,.85],.047)
   spar(g,cream,[.155,.69,.6],[.22,.98,.85],.123,.052)
   spar(g,wood,[-.61,.043,.11],[-.13,.043,-.46],.047)
   spar(g,ink,[-.61,.043,.11],[-.49,.043,-.043],.127,.067)
  }
 }
 const fallen=group(p,5.46,.25,-3.68,.06)
 spar(fallen,wood,[0,0,0],[0,1.47,0],.14)
 spar(fallen,wood,[0,1.47,0],[.07,.12,3.38],.126)
 for(let k=0;k<7;k++){
  const length=[.76,.94,1.09,.67,.99,.77,.38][k]
  box(fallen,indigo,-length*.5,1.16-k*.125,.77+k*.313,length,.057,.337).rotation.x=.38
 }
}

function landscape(p:G){
 const a=group(p),rand=rng(1702)
 const leaf=new T.IcosahedronGeometry(1,0)
 const colors=new Map<number,T.MeshLambertMaterial>()
 function mass(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  if(!colors.has(c))colors.set(c,new T.MeshLambertMaterial({color:c}))
  const m=put(a,new T.Mesh(leaf,colors.get(c)),x,y,z,rand()*6)
  m.scale.set(w,h,d)
 }
 const woods=new Carpenter(793)
 function copse(x:number,z:number,r:number,kind:number){
  // Existing bank positions and silhouettes are independent from leaf detail.
  woods.tree(x,z,r*.55,kind===1?2:kind===2?4:0)
  for(let i=0;i<39;i++)rand()
 }
 box(a,0x38484a,0,-1.94,0,105,.41,102)
 for(let i=0;i<106;i++){
  const s=i%2?1:-1,x=s*(5.2+rand()*9),z=rand()*28-14
  box(a,[0x475759,0x314043,0x4c5857,0x6a7370][i%4],x,-1.721+i*.00002,z,.25+rand()*1.78,.012,.032+rand()*.087).rotation.y=.213
 }
 for(const s of sides){
  // Two stone embankments facing the river.
  box(a,slate,0,-.89,s*22.2,65,1.66,22.6)
  box(a,0x817556,0,-.07,s*22.36,65,.166,22.6)
  for(let i=-12;i<=12;i++){
   box(a,i%2?0x8c8990:0x79777b,i*1.715,-.743,10.894*s,1.67,1.53,.74)
   box(a,0xc4bbad,i*1.715,.047,10.91*s,1.688,.156,.85)
  }
  for(let i=-9;i<=9;i++){
   const x=s*(12.94+rand()*1.41),z=i*1.96
   mass(0x6b7776,x,-.887,z,2.18,1.341,2.115)
   mass(0x595d4c,x,.17,z,1.726,1.23,1.786)
   if(i%2===0)copse(x,z,1.37+rand()*.6,i%4===0?2:0)
  }
  for(const e of sides){
   for(let i=0;i<9;i++){
    const x=e*(5.29+rand()*4),z=s*(11.78+rand()*6)
    woods.scrub(x,z,1.33,1.4,.05,i%3?0xccccbf:0xe4e4ca)
    rand();rand()
   }
   copse(e*(s>0?7.62:6.44),s*(s>0?13.2:12.45),s>0?1.74:e===s?2.29:1.84,s<0?1:0)
   copse(e*8.54,s*15.1,2,2)
   copse(e*5.58,s*18.68,2.28,0)
   copse(e*3.77,s*22.42,2.32,2)
  }
 }
 // The approach runs under the edge of the picture, behind the home lines.
 for(let i=0;i<17;i++){
  const z=11.39+i*1.09
  for(const s of sides)box(a,(i+s)%3?0xbdb3a0:0xc7bba6,s*1.979,.037,z,3.94,.066,1.074)
  for(const s of sides){
   for(let j=0;j<7;j++){
    const x=s*(3.77-rand()**3*2.631)
    box(a,j%3?0x6a5342:0x90774e,x,.083,z+rand()-.5,.091,.013,.147).rotation.y=rand()*pi
   }
   box(a,slate,s*4.13,.185,z,.45,.437,1.058)
   if(i%4===0){
    const lampstand=group(a,s*4.13,.371,z)
    disc(lampstand,slate,0,.62,0,.206,1.32,6)
    box(lampstand,navy,0,1.33,0,.792,.173,.792)
    box(lampstand,0xbb8445,0,1.73,0,.618,.687,.618)
    cyl(lampstand,slate,0,2.22,0,.16,.45,.95,4).rotation.y=pi*.25
    disc(lampstand,gold,0,2.531,0,.108,.23,8)
   }
  }
 }
 // Flanking storehouses and their low slate caps.
 for(const s of sides){
  const g=group(a,s*10.47,0,s*20.3,-s*pi/2)
  box(g,slate,0,.51,0,8.45,1.05,4.5)
  box(g,cream,0,2.066,0,8,2.44,4)
  for(let j=-3;j<=3;j++){
   box(g,wood,j*1.268,2,2,.17,2.2,.24)
   if(j<3)box(g,navy,(j+.5)*1.268,2.23,2,.786,.811,.151)
  }
  roof(g,8.78,3.083,5.1)
 }
 gate(a)
 approach(a)
 defenses(a)
 bake(a)
 woods.flush(p,'河岸林')
}

function bridge(root:G){
 const g=group(root),rand=rng(641)
 box(g,wood,0,-.85,0,11.78,1.49,22.18)
 box(g,0x968069,0,-.108,0,11.84,.181,22.07)
 for(let i=-10;i<=10;i++){
  const z=i*1.047
  for(let j=0;j<6;j++){
   const x=(j-2.5)*1.765
   box(g,[0xb59c7d,0xac957a,0xbca58a,0xb49e80][(i*7+j*13+80)%4],x,-.044,z,1.756,.087,1.038)
  }
  for(const s of sides){
   box(g,i%2?0xb2a293:0xb6a693,s*5.647,.012,z,.672,.188,1.032)
   box(g,cream2,s*5.11,.006,z,.068,.007,1.04)
   if(i%2===0){
    box(g,0xc19358,s*4.934,.005,z,.13,.009,.13).rotation.y=pi/4
   }
  }
 }
 for(const s of sides){
  for(const y of [.433,.881]){
   box(g,red,s*5.741,y,0,.175,.17,22.04)
   box(g,scarlet,s*5.741,y+.113,0,.234,.064,22.05)
  }
  for(let i=-4;i<=4;i++){
   const z=i*2.657
   box(g,red,s*5.741,.698,z,.342,1.248,.342)
   box(g,gold,s*5.741,1.134,z,.368,.102,.368)
   box(g,navy,s*5.741,1.352,z,.4,.218,.4)
   cyl(g,gold,s*5.741,1.566,z,.045,.223,.183,8)
   for(const dir of sides)box(g,red,s*5.741,.506,z+dir*.871,.138,.851,.147)
  }
  for(const side of sides){
   banner(g,s*5.81,0,side*9.66,side<0?red:indigo,s<0?.23:.16)
   if(s<0)banner(g,s*5.81,0,side*4.282,side<0?red:indigo,.43)
  }
  const edge=group(g,0,.005,s*9.5)
  box(edge,cream2,0,.003,0,10.6,.005,.068)
  for(let n=-8;n<=8;n++)box(edge,0xbd955a,n*.56,.004,s*.211,.143,.006,.143).rotation.y=pi/4
 }
 const emblem=group(g,0,.004,0)
 crest(emblem,2.37,0x8d7250)
 for(let n=0;n<24;n++){
  const ray=group(g,0,.011,0,n*pi/12)
  box(ray,0x887152,0,0,2.548,.073,.011,n%3?.113:.262)
 }
 for(let i=0;i<138;i++){
  const x=(i%2?1:-1)*(5.273-rand()**2*2.16),z=rand()*21.74-10.87
  const size=rand()*.137+.04
  box(g,[0x785c42,0x675645,0xb19a74,0xd3b785,0x95755b,0x534339][i%6],x,.018+i*.00001,z,size,.013,size*.648).rotation.y=rand()*pi
 }
 wreckage(g)
 bake(g)
}

function begin(challenge?:Challenge){
 const roster=createRoster()
 roster.slots=[1,4,3,0,2]
 const game=new Skirmish(challenge??{stage:4,force:180,boss:false,title:'朱桥合战'},roster)
 for(const unit of game.units){
  const [x,z]=formation[unit.slot]
  unit.x=x;unit.z=unit.ally?z:-z
 }
 return game
}
// The same 40 Hz rules as the playable build drive movement, arrows and
// cooldowns. Only the initial staging and the demo line-up differ.
function fighter(p:G,actor:Actor,unit:Unit){
 const side=unit.ally?1:-1
 const role:Cast=unit.ally?(['guard','captain','archer','hero','elder'] as const)[unit.slot]:'bandit'
 const place=group(p),stand=group(place),ringBase=group(stand)
 const tint=side>0?0x315574:0x97362b
 disc(ringBase,side>0?0x829da4:0xc98865,0,.017,0,.785,.021,28)
 ring(ringBase,cream,.849,.072,.046)
 ring(ringBase,tint,.963,.123,.044)
 for(let n=0;n<4;n++){
  const r=group(ringBase,0,.051,0,n*pi*.5)
  box(r,gold,0,0,.915,.187,.016,.187).rotation.y=pi*.25
 }
 bake(ringBase)
 const pivot=group(place),a=actor(pivot,role,0,0,0)
 pivot.scale.setScalar(battleScale)
 const weapon=group(pivot,.424,.756,.249)
 if(unit.front){
  box(weapon,wood,0,0,-.05,.069,.063,.478)
  box(weapon,gold,0,0,.11,.214,.252,.065)
  box(weapon,white,0,0,.642,.076,.085,1.078)
  box(weapon,0x718591,0,.021,.596,.08,.049,.947)
 }else{
  for(const s of sides){
   spar(weapon,wood,[0,0,.26],[0,s*.36,.148],.066)
   spar(weapon,gold,[0,.352*s,.151],[0,s*.602,-.105],.066)
  }
  box(weapon,cream,0,0,-.099,.023,1.183,.018)
 }
 bake(weapon)
 const arc=put(pivot,new T.Mesh(new T.RingGeometry(.98,1.162,32,1,-.996,1.992),new T.MeshBasicMaterial({
  color:unit.ally?0xbafaff:0xffbd70,side:T.DoubleSide,transparent:true,depthWrite:false
 })),0,.877,0)
 const glow=group(place)
 for(let i=0;i<7;i++){
  const ray=group(glow,0,0,0,i*pi*2/7)
  box(ray,i%2?0xffbd32:white,0,0,.592,.091,.079,.527).rotation.x=-i*.09
 }
 bake(glow)
 return (u:Unit|undefined,time:number)=>{
  // The reinforcement only exists after its spawn tick in a boss encounter.
  if(!u){place.visible=false;a.userData.hide=true;return}
  a.userData.hide=false
  const fall=u.hp?0:clamp((time-u.death)/.313)
  place.visible=fall<1
  place.position.set(u.x,0,u.z);place.rotation.y=u.angle
  pivot.position.set(0,.048+u.flash*.61,-u.flash*.88)
  const swing=sin(pi*u.swing/.29)
  pivot.position.z+=.183*swing
  pivot.rotation.set(.217*swing-u.flash*1.13-fall*1.48,.494*swing,0)
  a.userData.motion=u.walking?'run':'idle'
  weapon.rotation.x=u.front?.324-swing*1.187-u.windup*4.38:-swing*.286
  weapon.rotation.y=u.front?-.23-swing*1.36:0
  weapon.position.z=.249+swing*.27
  arc.visible=u.front&&u.swing>0
  arc.rotation.set(-1.4,0,-pi/2+1.54*(.5-u.swing/.29))
  arc.scale.setScalar(.83+.512*swing);arc.material.opacity=.9*swing
  glow.visible=u.flash>0
  glow.position.set(0,1,.235)
  glow.scale.setScalar(.6+6*(.14-u.flash))
  glow.rotation.set(-.87,time*2.48,0)
  stand.scale.setScalar(1-.258*clamp((time-.12)*2))
  stand.visible=!!u.hp
 }
}
function projectiles(p:G){
 const arrows=Array.from({length:18},()=>{
  const carrier=group(p)
  box(carrier,wood,0,0,0,.053,.059,.787)
  cyl(carrier,navy,0,0,.472,.023,.243,.093,5).rotation.x=pi*.5
  const tail=put(carrier,new T.Mesh(new T.BoxGeometry(.068,.071,1.437),new T.MeshBasicMaterial({transparent:true,opacity:.88})),0,0,-.857)
  return {carrier,tail}
 })
 return (game:Skirmish)=>{
  arrows.forEach(({carrier,tail},index)=>{
   const arrow=game.arrows[index]
   carrier.visible=!!arrow&&game.time>=arrow.start
   if(!carrier.visible)return
   const u=clamp((game.time-arrow.start)/(arrow.end-arrow.start)),dx=arrow.to.x-arrow.x,dz=arrow.to.z-arrow.z
   carrier.position.set(arrow.x+dx*u,1+3.256*u*(1-u),arrow.z+dz*u)
   carrier.rotation.set(-Math.atan2(3.256*(1-2*u),Math.hypot(dx,dz)),Math.atan2(dx,dz),0,'YXZ')
   carrier.scale.setScalar(arrow.special?1.27:.912)
   tail.material.color.setHex(arrow.special?0xffee78:arrow.from.ally?0x6ffaff:0xff6537)
  })
 }
}

function driftingAsh(p:G){
 const ash=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshLambertMaterial(),32)
 p.add(ash)
 const pose=new T.Object3D()
 const color=new T.Color()
 for(let i=0;i<ash.count;i++)ash.setColorAt(i,color.setHex([0x514c45,0xa49277,0xd2c09c,0x584d43][i%4]))
 return (time:number)=>{
  for(let i=0;i<ash.count;i++){
   const fall=(time*.176+i*.381966)%1
   const z=(i*8.18)%23-11.5
   const x=(i%2?1:-1)*(2.8+i%5)+sin(time*2+i)*.52+fall*3.82-1.91
   pose.position.set(x,4.21*(1-fall)+.125,z+.58*cos(time*1.084+i))
   pose.rotation.set(time*3,i,time+i)
   pose.scale.set(.047,.017,.088).multiplyScalar(Math.sqrt(sin(fall*pi)))
   pose.updateMatrix()
   ash.setMatrixAt(i,pose.matrix)
  }
  ash.instanceMatrix.needsUpdate=true
 }
}

export const battle:Builder=(root,actor)=>{
 const p=group(root,fieldOrigin.x,fieldOrigin.y,fieldOrigin.z,fieldYaw)
 p.name='赤松城下 · 朱桥合战'
 landscape(p);bridge(p)
 let challenge:Challenge|undefined,game=begin()
 const rigs=game.units.map(u=>fighter(p,actor,u)),arrows=projectiles(p)
 const ash=driftingAsh(p)
 const shots=[0,2.53,4.48,8.98].map(shot)
 const frame=(t:number)=>{
  const elapsed=Math.max(0,t-start)
  const tick=Math.floor(elapsed/step+1e-6)
  if(tick*step+1e-6<game.time)game=begin(challenge)
  while(game.time+step*.5<tick*step&&game.result===null)game.tick()
  game.events.length=0
  while(rigs.length<game.units.length)rigs.push(fighter(p,actor,game.units[rigs.length]))
  rigs.forEach((pose,i)=>pose(game.units[i],game.result===null?game.time:elapsed))
  arrows(game)
  ash(t)
  return shot(t)
 }
 frame(0)
 // A trial is sandboxed in its own preview stage. Rewinding recreates the
 // selected encounter, including its reinforcements, from the same roster.
 const stage={
  shots,frame,shadow:24,duration:9.8,
  trial(options:Challenge){
   challenge=options
   const sample=begin(options)
   sample.skip()
   stage.duration=start+sample.time+.55
   game=begin(options)
   frame(0)
  },
  get result(){return game.result}
 }
 return stage
}
