import {driftColumn} from './mist'
import * as T from 'three'
import {Carpenter,ink,beam,wood,cedar,blue,pi,sides,ease} from './joinery'
import {gate,gateJoint,wallRun,cross,river,stone,forestEdge} from './landscape'
import {mount,cart} from './procession'
import {inn,ruin} from './street'
import {mapShot} from './town'
import {zones,points} from '../../campaign'
import {group} from '../kit'
import type {Builder} from './stage'

type XZ=[number,number]
type Kind='battle'|'chest'|'boss'|'loss'
type Row=[soLevel:number|null, x:number, z:number, kind:Kind, localSlot:number|null]
const fight='battle', cache='chest', chief='boss'
// Measured encounter and prop centers, reflected in Z. Slot indexes are one
// based within a campaign zone. Nulls distinguish unmapped SO and local entries.
const rows:Row[][]=[
 [[101,-16.525087,85.072014,fight,1],[102,2.121315,83.58002,fight,2],
  [103,-.6363978,94.39876,cache,3],[104,-10.896519,96.31501,fight,4],[105,-20.97279,95.68569,chief,5]],
 [[201,-12.537007,116.79282,fight,1],[202,-20.357613,113.37042,fight,2],
  [203,1.3152065,113.36336,fight,3],[204,-23.9,114.51,cache,4],[205,-23.94,126.94,chief,5],[206,-12.12,109.42,chief,6]],
 [[301,-46.76,130.63,'loss',1],[302,-57.37,127.11,fight,2],[303,-40.53,121.93,fight,3],
  [304,-44.81,109.42,chief,4],[null,-37.62,109.97,cache,5]],
 [[401,-39.77,92.15,fight,1],[403,-39.93,81.97,fight,2],[402,-48.74,86.28,cache,3],[404,-57.13,93.99,chief,4]],
 [[501,-74.65,86.31,fight,1],[503,-83,85.28,fight,2],[504,-88.14,84.52,fight,3],[502,-93.86,86.49,cache,4],
  [505,-95.15,79.16,cache,null],[506,-103.6,83.33,chief,5]],
 [[601,-95.19,101.87,fight,1],[603,-106.52,101.45,fight,2],[null,-95.45,107.33,fight,3],
  [602,-86.77,104.01,cache,4],[604,-100.37,111.08,chief,5]],
 [[701,-105.63,128.42,fight,1],[null,-89.6,125.55,fight,2],[null,-88.52,137.21,fight,3],
  [702,-97.53,136.11,cache,4],[703,-85.26,131.23,cache,null],[704,-95.34,129.36,chief,5]],
 [[801,-104.26,150.98,fight,1],[803,-93.54,163.09,fight,2],[null,-89.51,150.44,fight,3],
  [802,-94.92,155.07,cache,4],[804,-104.89,162.43,chief,5]],
 [[901,-101.33,186.05,fight,1],[903,-91.45,189.76,fight,2],[null,-85.33,189.51,fight,3],
  [902,-80.25,183.14,cache,4],[904,-89.4,179.5,chief,5]],
 [[1001,-60.49,187.77,fight,1],[1003,-53.73,190.85,fight,2],[1005,-61.56,178.96,fight,3],
  [1002,-56.05,175.41,cache,4],[1004,-54.28,184.6,cache,null],[1006,-56.6,180.61,chief,5]]
]
export const frontierNodes=rows.flatMap((area,n)=>{
 const start=points.findIndex(p=>p.area===n+1)
 return area.map(([level,x,z,kind,slot])=>({
  level,x,y:.05,z,area:n+1,kind,index:slot?start+slot-1:null
 }))
})
// Center and lock marker span from FogExplorationConfig. These are not navmesh bounds.
const limits=[
 [-12.99,86.742,40.078,29.212],[-13.678,119.753,39.785,35.798],
 [-52.997,119.151,39.316,36.933],[-49.3,85.635,32.2,29.73],[-88.25,80.5,44.5,19.6],
 [-88.6,104.95,44.6,28.1],[-88.8,130.85,44.2,22.5],[-89.15,157.55,43.5,29.7],
 [-89.15,183.55,43.5,21.1],[-50,181.7,33.6,25.4]
]
const entrances:XZ[]=[[-4.398,75.392],[-15.028,104.144],[-36.116,125.578],[-54.693,97.622],
 [-68.682,81.075],[-99.243,93.498],[-89.724,121.2],[-94.679,144.362],[-103.875,174.439],[-64.949,187.99]]
const cinnabar=0x8a3c2c,indigo=0x263a4a,brass=0xb49460,
 reed=0x98815a,snow=0xc9bea6,stoneGrey=0x878680,inkGreen=0x425e51
// Each district has a different silhouette and working yard.
function stall(b:Carpenter,color:number){
 for(const s of sides)b.rod(beam,s*2.51,1.6,.2,.13,3.2)
 b.box(wood,0,.61,.26,5.37,1.2,1.79)
 for(let i=-3;i<=3;i++){
  b.box(i%2?snow:color,i*.797,3.13,0,.789,.178,3,0,0,.25)
  b.box(i%2?snow:color,i*.797,2.56,1.45,.768,.52,.08)
  for(const d of sides)b.ball(i%3?0x7d6148:0x756d50,i*.697,1.37,.26+d*.334,.376,.275,.345,true)
 }
}
function bell(b:Carpenter){
 stone(b,6.13,6.13,0,2)
 for(const s of sides){
  for(const d of sides)b.box(beam,s*2,4,d*2,.371,7,.37)
  for(let k=0;k<3;k++)b.bar(wood,[-2,k*1.5+1.4,2*s],[2,k*1.5+2.85,2*s],.21,true)
  for(let i=0;i<8;i++)b.box(cedar,s*2.586,1.4+i*.573,-1.1,.184,.146,1.087)
  b.banner(s*3.72,2.34,0,indigo,1.21)
 }
 b.box(wood,0,5.72,0,5.83,.34,5.83)
 b.rod(inkGreen,0,7.32,0,1.077,2.12,true)
 b.rod(brass,0,6.37,0,1.236,.254)
 b.rod(beam,0,8.47,0,.185,1.2)
 b.fence([-2.75,5.9,2.72],[2.75,5.9,2.72],6,.95)
 b.roof(7,7,8.64,2.91,3)
}
function forge(b:Carpenter){
 b.box(0x94897c,0,.035,0,10,.113,8.24)
 for(const s of sides){
  for(const d of sides)b.box(beam,2.97*s,1.86,d*2,.311,3.71,.311)
  b.box(0x555059,0,4.091,s*1.572,8.124,.367,3.446,0,0,s*.381)
  b.box(wood,0,3.715,2*s,7.573,.285,.257)
 }
 for(let i=0;i<9;i++)b.box(i%2?0x735548:0x8e6c57,2.28,.39+.786*i,-.94,2.51-i*.104,.757,2.06-i*.076)
 b.box(ink,2.28,7.025,-.94,2.035,.434,1.689)
 b.box(ink,1.183,1.193,1.412,3.29,2.416,1.861)
 b.box(0xb2451d,1.183,1.174,2.361,2.679,1.476,.144)
 for(let i=0;i<6;i++)b.ball(0xffbe5f,i*.37+.179,.865,2.422,.314,.603,.136)
 b.tub(-2.07,.06,.674,1.067)
 b.box(ink,-2.07,2.313,.674,2.3,.364,1.21)
 for(let i=0;i<4;i++)b.bar(0x85929a,[-3+i*.39,.33,2.4],[-3+i*.39,2.1,1.11],.131)
}
function barracks(b:Carpenter){
 for(const k of [-1,0,1])b.at(4.8*k,0,0,0,()=>{
  b.box(beam,0,1,0,1.56,2,4.86)
  for(const s of sides){
   b.box(k?snow:indigo,s,1.481,0,.161,3.716,5.11,0,s*.59)
   b.box(k?indigo:brass,s*.996,1.48,2.409,.177,3.7,.211,0,s*.59)
  }
  b.box(wood,0,3.069,0,.163,.172,5.52)
  for(let j=0;j<5;j++){
   const x=1.05+j*.211
   b.rod(wood,x,1.645,3.01,.048,3.181)
   b.rod(ink,x,3.318,3.01,.115,.463,true)
  }
 })
 b.banner(-6.9,2.948,0,cinnabar,1.216)
}
function training(b:Carpenter){
 b.box(0xbd9f73,0,.006,0,11.51,.124,9.2)
 b.fence([-6,0,-4.76],[6,0,-4.76],9,2.17)
 for(const j of [-1,0,1]){
  const x=j*3.517
  for(const s of sides)b.bar(beam,[x+s*.98,0,-2.39],[x,2.672,-2.04],.198,true)
  for(let k=0;k<5;k++)b.bar([reed,snow,cinnabar,snow,ink][k],[x,2.45,-2.12+k*.081],[x,2.45,-2.026+k*.081],1.394-k*.279)
  b.bar(beam,[x,2.45,-1.628],[x+.524,2.33,.358],.046)
 }
 for(const s of sides)b.banner(5.448*s,3.82,0,indigo,1.052)
}
function garden(b:Carpenter){
 for(let k=-2;k<3;k++){
  const x=k*2.16
  b.box(0x926641,x,.125,0,1.98,.251,8.1)
  for(let j=-4;j<5;j++){
   b.scrub(x,j*.819,1.07,1.16+.09*b.rnd(),.02,0xb5e5ba)
   for(const s of sides){
    const u=x+s*.348,v=j*.815+.27*s,h=.996+b.rnd()*.52
    b.bar(0x77653d,[u,.18,v],[u+.165,h,v],.029,true)
    for(let m=0;m<4;m++)b.box(k%2?0xb4a5a4:0xd1c092,u+.149+m*.037,h-.187+m*.072,v,.115,.138,.113,m*.841,.26)
   }
  }
 }
 b.at(-1.77,0,6.214,0,()=>stall(b,inkGreen))
 b.fence([-5.31,0,-4.5],[5.31,0,-4.5],7)
}
function hay(b:Carpenter){
 for(const [x,z,h] of [[-2,-2,3.35],[2.66,-1,2.49],[.35,2.74,2.18]]){
  b.rod(reed,x,h*.5,z,2.48,h,true)
  for(let k=0;k<4;k++)b.rod(k===0?wood:0xc1a365,x,h+k*.346,z,2.04-.368*k,.424,true)
  b.rod(beam,x,h+1.45,z,.143,.76)
 }
 b.fence([-5,0,-5.16],[5,0,-5.16],7,1.534)
 b.fence([5,0,-5.16],[5,0,7.36],7,1.534)
}
function ringHall(b:Carpenter){
 b.rod(0x8a6f4d,0,.45,0,5,1)
 b.rod(0xd9b878,0,1,0,4.89,.201)
 for(let i=0;i<24;i++)b.at(0,0,0,i*pi/12,()=>b.box(snow,0,1.114,3.65,.936,.175,.273))
 for(const s of sides){
  b.box(snow,s*.66,1.12,0,.111,.065,1.91)
  for(const d of sides){
   b.box(cinnabar,s*3.741,3,d*3.741,.404,6.48,.403)
   b.lantern(s*3.66,5.41,d*3.14,.42)
  }
 }
 b.roof(9.87,9.87,6.67,3.35,1)
}
function school(b:Carpenter){
 b.house(7.34,5.22,3.48,3,indigo)
 b.at(1,.01,-4.36,0,()=>{
  stone(b,4.64,4.7,0,6)
  b.rod(wood,0,5.01,0,1.953,3.15)
  b.rod(brass,0,6.75,0,2.54,.233)
  b.rod(ink,0,6.88,0,2.379,.165)
  b.rod(brass,0,7.71,0,.282,1.58)
  b.bar(blue,[-1.58,7.57,.057],[1.904,9.531,.057],.426)
  b.bar(brass,[1.46,9.303,.057],[2.09,9.61,.057],.593)
  b.bar(ink,[2.09,9.61,.057],[2.151,9.644,.057],.52)
 })
}

const yards:[number,number,number,(b:Carpenter)=>void][]=[
 [8.78,77.408,-pi/2,b=>{
  inn(b,9.74,5.97,indigo)
  b.banner(4,4.44,0,cinnabar,1.19)
  b.at(-7.466,.022,3.51,0,()=>stall(b,indigo))
 }],
 [-4.88,125.92,-pi/2,bell],[-58.79,114.36,-pi/2,forge],
 [-54.221,78.396,0,b=>{
  b.house(8.66,6.452,3.767,1,cinnabar)
  for(const s of sides){
   b.box(cinnabar,s*2.357,2.61,6,.478,5.34,.478)
   b.box(ink,s*2.357,.562,6,.51,1.123,.51)
   b.banner(s*4.91,4.83,0,indigo,1.182)
  }
  b.box(ink,0,5.59,6,8.754,.414,.799)
  for(const y of [4.08,5.197])b.box(cinnabar,0,y,6,7.835,.367,.369)
  b.box(ink,0,4.64,6.3,1.047,1.213,.224);b.crest(0,4.62,6.445,.401,brass)
 }],
 [-83.531,74.169,0,barracks],[-77.623,109.041,-pi/2,training],
 [-78.732,126.54,-pi/2,garden],[-78.41,160.852,-pi/2,hay],
 [-76.82,189.75,-pi/2,ringHall],[-43.92,180.716,-pi/2,school]
]
// The ravaged edge of the road. Keep timber and bundles away from staging marks.
function stockade(b:Carpenter){
 b.box(beam,0,.78,0,5.17,.324,.282)
 for(let j=-3;j<=3;j++){
  const h=[2.2,2.65,1.82,.86,1.32,2.39,2.12][j+3],x=j*.701
  b.bar(j%2?wood:beam,[x,0,.21],[x+.31,h,-.17],.235)
  b.bar(j%2?0x64503c:0x766348,[x+.31,h,-.17],[x+.43,h+.477,-.23],.14)
  b.rod(0x897454,x+.096,.793,.101,.258,.173)
 }
 b.bar(wood,[.19,.11,2.89],[1.63,.84,.19],.185)
 b.bar(ink,[-1.3,.12,1.08],[-1.14,1.65,-.08],.112)
}
function ration(b:Carpenter){
 for(const [x,y,z] of [[-1,.46,0],[.62,.46,.14],[-.42,1.13,0],[1.54,.44,1.06]]){
  b.ball(y>1?0x99856a:0x847359,x,y,z,1.04,.556,.619,true)
  for(const k of sides)b.box(beam,x+.49*k,y,z,.086,.981,.999)
  b.ball(0xa18a69,x+.94,y,z,.195,.18,.164)
 }
}
function border(b:Carpenter){
 for(const [x,z,a] of [[-23.9,79.71,.21],[-28.31,124.25,1.4],[-61,133.66,.1],[-36.21,87.15,1.46],
  [-99.23,76.18,-.15],[-108.37,106.73,1.23],[-105,122.31,-.11],[-81.22,146.36,.32],[-73.84,179.33,.17],[-44.73,190.87,-.15]])
  b.at(x,.044,z,a,()=>stockade(b))
 for(const [x,z,a] of [[-16.13,75.79,.27],[-10.44,128.46,.51],[-57.11,119.22,.56],[-40.09,96,.14],[-78,76.86,.48],
  [-88.34,110.47,.38],[-102.66,138.25,.18],[-79.11,165.43,-.29],[-98.37,175.58,.33],[-49.19,182.66,.14]])
  b.at(x,.01,z,a,()=>ration(b))
 // Grass heads bent toward the same side as the drifting mist.
 for(const [x,z] of [[-23.1,99.53],[.45,100.4],[-31.18,108.3],[-57.4,106.67],[-48.3,99.51],[-104.18,89.48],
  [-76.39,96.55],[-99.59,141.03],[-84.16,166.56],[-95.81,192.47],[-40,173.46]]){
  for(let i=0;i<27;i++){
   const u=x+Math.sin(i*7)*2.7,v=z+Math.cos(i*1.561)*.93,h=.59+(i%7)*.149
   b.bar(0x80744f,[u,0,v],[u+.52,h,v],.039)
   b.bar(i%3?0xc5b696:0xa99e83,[u+.52,h,v],[u+.96,h+.214,v],.082)
  }
 }
}
function furnishing(root:T.Group,b:Carpenter){
 border(b)
 // The first river is crossed on a wide drover's bridge. The side bridge
 // serves the second entrance column, so the three paths don't overlap.
 b.at(1,.188,103.493,0,()=>river(b,136,4.52))
 // The channel springs from a barred stone outlet at its western end.
 const culvert=new Carpenter(617)
 culvert.at(-67.19,0,103.493,pi/2,()=>{
  culvert.box(ink,0,.67,0,4.51,1.34,.5)
  for(const s of sides){
   culvert.at(s*2.036,0,0,0,()=>stone(culvert,1.37,2.04,.013,3,.83))
   for(let i=0;i<6;i++)culvert.scrub(s*(2.5+culvert.rnd()),culvert.rnd()*3-1.5,.94,.43+culvert.rnd()*.62)
  }
  for(let j=-4;j<=4;j++)culvert.rod(beam,j*.344,.655,.311,.057,1.31)
  culvert.box(0x6c685e,0,1.46,0,5.22,.326,1.53)
  culvert.box(0x514e46,0,1.72,0,5.53,.194,1.68)
  for(let i=0;i<11;i++)culvert.scrub(culvert.rnd()*4.8-2.4,-1.49,.84,.45+culvert.rnd()*.61)
 })
 culvert.flush(root,'上游石涵')
 for(const [x,w] of [[-52.71,5.11],[-12.649,9.27],[-3.42,5.19]])b.at(x,.139,103.493,0,()=>cross(b,w,5.21,.316))
 // Three loose rooflines beyond the military gate.
 for(const [x,z,w,d,h,n] of [[-16.42,62.793,8.51,5.12,3.42,1],[-27.312,64.22,7.75,6,4.52,3],
 [5.81,61.66,10,5.4,4.31,0],[-44.21,64.63,9.61,5.48,3.86,3],[-82.3,62.116,8.84,6.641,3.65,1]]){
  b.at(x,0,z,0,()=>{
   if(x>0||x<-40)ruin(b,w)
   else if(n===1)inn(b,w,h,0x886a4c)
   else b.house(w,d,h,n,indigo)
  })
 }
 for(let k=0;k<4;k++){
  for(const d of sides)b.tree(-4.04+d*4.73,66.87-3.784*k,.965+k*.12,k===1?2:0)
 }
 for(const [x,z,yaw] of [[-25.62,87.041,.27],[-12.92,130.385,1.582],[-45.688,94.677,-.561],[-74.143,76.31,.319],
 [-85.4,111.451,.52],[-104.61,136.23,1.29],[-101.47,169.55,-1.039],[-40.6,190.38,.682]]){
  const wagon=cart(root,false)
  wagon.body.position.set(x,.044,z);wagon.body.rotation.y=yaw;wagon.body.scale.setScalar(1.284)
  b.tub(x+2.171,0,z,.702)
  b.tub(x+1.89,0,z+1.28,.556)
 }
 for(const [x,z,yaw] of [[-81.31,155.49,1.24],[-83.57,158.59,2.71],[-83.83,155.44,2.84]]){
  const horse=mount(root,()=>new T.Group())
  horse.body.scale.setScalar(1.55);horse.body.position.set(x,.047,z);horse.body.rotation.y=yaw
 }
 for(const [x,z] of [[-11.8,73.53],[-8.21,74.2],[-30.08,87.218],[3.7,89.934],[-25.147,109.84],
  [-59,120.39],[-55.794,135.12],[-62.94,82.2],[-37.48,76.91],[-100.53,74.145],[-68.38,90.7],
  [-88.96,95.147],[-105.91,115.424],[-94,123.2],[-79.61,139.23],[-85.24,162.86],[-71.25,149.44],
  [-107.66,187.39],[-76.86,178.27],[-63.11,170.61],[-39.017,188.3]]){
  b.rod(beam,x,2.01,z,.105,4.041)
  b.bar(wood,[x-.21,3.929,z],[x+1.39,3.929,z],.092,true)
  b.box(indigo,x+.664,2.983,z,1.22,1.765,.084)
  b.box(0xb9ac8e,x+.664,3.62,z,1.22,.109,.096)
  for(const d of sides)b.box(0xb9ac8e,x+.664,2.96,z,.139,.936,.097,0,d*.61)
  for(let k=0;k<5;k++)b.box(indigo,x+.179+k*.243,2.07,z,.241,k%2 ? .28 : .55,.075)
  b.rod(stoneGrey,x,.347,z,.397,.716,true)
 }
 for(const [x,z] of [[-18.1,76.511],[-23,73.151],[-29.286,92.678],[1.36,89.99],
  [-4.306,109.925],[-22.31,135.31],[-62.28,108],[-37.354,116.636],[-48.56,74.09],
  [-59.239,88.953],[-96.707,74.56],[-104.29,92.78],[-82.08,99.157],[-100.33,120.16],
  [-84,140.755],[-85.393,147.535],[-98.73,151.16],[-97,177.24],[-78.453,173.364],[-46.35,173.746]]){
  b.tree(x,z,1.217,b.pick([0,4,0,2,0]))
  for(let i=0;i<7;i++)b.scrub(x+3*b.rnd()-1.5,z+b.rnd()*2-.95,.777+.51*b.rnd(),.652+.366*b.rnd(),.03,i%2?0xf6e2b6:0xb2c9ac)
 }
}
function grounds(root:T.Group){
 const b=new Carpenter(2625)
 // Trim foreground crowns along the map camera's diagonal so they don't
 // obscure an encounter marker in the active or adjacent region.
 function treeScale(x:number,z:number,r:number){
  for(const p of frontierNodes){
   const u=p.x-x,v=z-p.z
   if(u+v>0&&u+v<12*r&&Math.abs(u-v)<3.8*r)return r*.633
  }
  return r
 }
 // One continuous surface across the ten districts. Soil colour depends on
 // world coordinates, never on the location or order of a challenge.
 const terrain=new T.PlaneGeometry(250,267,150,156),pos=terrain.getAttribute('position')
 const turf=new T.Color(0x62664d),loam=new T.Color(0xb19b7b),soil=new T.Color()
 const colors:number[]=[]
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j)-54,z=131-pos.getY(j)
  const fold=Math.sin(x*.17+z*.118)+.52*Math.cos(z*.37-x*.104)
  const grain=Math.sin(x*.391+z*.31+fold)*Math.cos(z*.132-x*.47)
  const v=.58+.17*fold+.105*grain+(b.rnd()-.5)*.115
  soil.lerpColors(turf,loam,T.MathUtils.clamp(v,0,1))
  colors.push(soil.r,soil.g,soil.b)
  // A low earthen bank beneath the gate keeps the rider at the measured
  // elevation without a plinth or a staircase directed at an opponent.
  const bank=1-ease(2.45,6.56,Math.hypot((x+4.04)*.59,z-74.47))
  pos.setZ(j,.508*bank)
 }
 terrain.computeVertexNormals()
 terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const grass=new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true}))
 grass.position.set(-54,-.008,131);grass.rotation.x=-pi/2;grass.receiveShadow=true;root.add(grass)
 limits.forEach(([x,z,w,d],i)=>{
  const lip=d*.5
  const nodes=frontierNodes.filter(n=>n.area===i+1)
  for(const s of sides){
   for(let j=0;j<12;j++){
    const u=x+(b.rnd()-.5)*(w-2),v=z+s*(lip-.74-b.rnd()*.948)
    if(nodes.some(n=>Math.hypot(n.x-u,n.z-v)<5.8)||Math.abs(u-x)<4.27||Math.hypot(u-entrances[i][0],v-entrances[i][1])<5)continue
    if(i===0&&Math.abs(u+12.649)<5.2||i===2&&Math.abs(u+52.71)<3.1)continue
    if(i<2&&Math.abs(u+5)<5)continue
    b.scrub(u,v,1.18,.86+b.rnd()*.32)
    if(j%2===0)b.tree(u,v,treeScale(u,v,.76+b.rnd()*.391),b.pick([0,0,0,4,2]))
   }
  }
  const [u,v,yaw,make]=yards[i]
  b.at(u,.025,v,yaw,()=>make(b))
  b.flush(root,zones[i].name+' · 沿街')
 })
 b.at(-4.04,0,70.62,pi,()=>gate(b))
 for(const d of sides)wallRun(b,-4.04+gateJoint*d,70.62,-4.04+59.1*d,70.62)
 furnishing(root,b)

 // A gap through the pines preserves the approach to the gate.
 forestEdge(root,-115,60,148,0,719,111)
 forestEdge(root,11.7,59,82,-pi/2,764,44)
 forestEdge(root,-114,194,132,pi/2,398)
 forestEdge(root,-35,202,78,pi,871)
 // Low lithic shelves and brush, always below the ground fog at their edges.
 for(let n=0;n<5;n++){
  for(let i=0;i<88;i++){
   const x=-146+192*b.rnd(),z=36+n*38+b.rnd()*38
   if(limits.some(([u,v,w,d])=>Math.abs(x-u)<w/2+.32&&Math.abs(z-v)<d/2+.42))continue
   if(Math.abs(x+4)<5&&z<91||Math.abs(z-104)<4&&x>-66||z>56&&z<70&&x>-94)continue
   const r=.614+b.rnd()*1.386
   if(i%3)b.tree(x,z,treeScale(x,z,r),b.pick([0,0,0,4,4,2]))
   else{
    b.ball(b.pick([0x77736a,0x646358,0x737574]),x,-.257,z,1.393*r,.837*r,1.41*r,true)
    for(const s of sides){
     b.ball(0x79766a,x+1.32*r*s,-.119,z+.227,r*.633,.438*r,.717*r,true)
     b.scrub(x+.483*s,.89*r*s+z,r*1.23,r*.731,0,0xe1d9bd)
    }
   }
  }
  b.flush(root,'松林与石岸')
 }
}
function treasure(b:Carpenter,reserve=false){
 const c=reserve?stoneGrey:brass
 b.box(beam,0,.73,0,2.931,1.368,1.868)
 b.box(wood,0,1.613,0,3.044,.581,1.959)
 for(const y of [.196,1.222])b.box(c,0,y,0,3.113,.213,2.016)
 for(const s of sides)b.box(c,s*.965,1,0,.274,1.929,2.052)
 b.box(ink,0,1.211,1.018,.788,.691,.163)
 b.box(c,0,1.25,1.111,.521,.464,.137)
 b.box(ink,0,1.26,1.204,.151,.193,.053)
 for(let i=0;i<3;i++)b.rod(c,.772-i*.493,1.96+i*.089,0,.327,.145)
}

// Integrate the low mist up from the visible surface. The ground and lower
// trunks share a continuous field, with no transparent quad crossing the trees.
// Only the scenery is present here. Markers and the cast are added afterwards.
function veil(root:T.Group){
 const uniforms={
  area:{value:new T.Vector4()},axis:{value:new T.Vector2()},clock:{value:0},sweep:{value:0}
 }
 const header=driftColumn+`
  uniform vec4 frontierArea;
  uniform vec2 frontierAxis;
  uniform float frontierTime,frontierSweep;
  float frontierMist(vec3 p){
   // Soft distance outside the rotated district. Keep the playable center clear.
   vec2 axis=frontierAxis;
   vec2 q=abs(mat2(axis.x,-axis.y,axis.y,axis.x)*(p.xz-frontierArea.xy))-.5*frontierArea.zw;
   float rim=1.65*sin(.4*p.x+.13*p.z)+1.18*sin(.32*p.z-.17*p.x);
   float edge=smoothstep(-.12,15.,length(max(q,vec2(0.)))+rim);
   float radial=distance(p.xz,vec2(-4.398,75.392))-frontierSweep;
   float closed=smoothstep(-2.5,2.5,radial);
   float depth=mix(.695*edge,1.16,closed);
   if(depth<=0. || p.y>=6.7)return 0.;

   return driftColumn(p,depth,frontierTime);
  }`
 const blend=`
  {
   // Lambert's view vector already includes instance and model transforms.
   vec3 hit=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   vec3 tint=linearToOutputTexel(vec4(.405,.522,.555,1.)).rgb;
   #ifdef USE_FOG
    tint=mix(fogColor,tint,.57);
   #endif
   gl_FragColor.rgb=mix(gl_FragColor.rgb,tint,frontierMist(hit));
  }`
 // Carpenter materials are shared with other scenes. Clone once per source,
 // and leave the regular fog pass to blend distant surfaces into the sky.
 const copies=new Map<T.MeshLambertMaterial,T.MeshLambertMaterial>()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshLambertMaterial))return
  const source=o.material
  let m=copies.get(source)
  if(!m){
   m=source.clone()
   m.customProgramCacheKey=()=> 'frontier-mist-v1'
   m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
     frontierArea:uniforms.area,frontierAxis:uniforms.axis,
     frontierTime:uniforms.clock,frontierSweep:uniforms.sweep
    })
    shader.fragmentShader=header+'\n'+shader.fragmentShader.replace(
     '#include <fog_fragment>',blend+'\n#include <fog_fragment>')
   }
   copies.set(source,m)
  }
  o.material=m
 })
 return (district:number,t:number,open:number)=>{
  uniforms.area.value.fromArray(limits[district])
  const yaw=([1,1,1.133][district]||0)*pi/180
  uniforms.axis.value.set(Math.cos(yaw),Math.sin(yaw))
  uniforms.clock.value=t
  uniforms.sweep.value=district?600:13.6+open*51.9
 }
}
const spawns:Record<number,XZ>={101:[-8.845906,113.596702],102:[-4.879045,112.92496],104:[-6.767013,118.405028]}
const focus:XZ[]=[[-10.67,87.61],[-12.38,118.2],[-49.536,120.28],[-48.664,86.288],[-88.251,82.97],
 [-91.88,105.23],[-92.41,130.163],[-93.328,157.48],[-91.46,183.93],[-54.94,183.4]]
export const frontier:Builder=(root,actor)=>{
 grounds(root)
 const mist=veil(root)
 const stations=frontierNodes.map(node=>{
  const base=group(root,node.x,node.y,node.z)
  base.name=node.level?'外城 '+node.level:'补点 '+node.index
  base.userData={...node,anchor:[node.x,node.y,node.z],frontierIndex:node.index,selectable:false}
  if(node.kind===cache){
   const b=new Carpenter()
   b.at(0,-.054,0,-pi/4,()=>treasure(b,node.index===null))
   b.flush(base,node.index===null?'备用箱':'宝箱')
  }
  return {node,base}
 })
 const party=mount(root,actor,'hero')
 party.body.scale.setScalar(2)
 root.userData.frontier={rider:party.body,stations,limits,entrances,yards}
 const soldiers=Array.from({length:3},()=>actor(root,'bandit',0,0,0))
 const leaders=Array.from({length:2},()=>actor(root,'captain',0,0,0))
 for(const unit of [...soldiers,...leaders])unit.scale.setScalar(2)
 // Reuse the cast as each observer camera enters a district.
 function place(i:number,t:number,preview:boolean){
  const open=preview?1:ease(0,2,t)
  mist(i,preview?0:t,open)
  let common=0,captain=0
  for(const o of [...soldiers,...leaders]){
   o.userData.hide=true
   o.userData.frontierIndex=null
   o.userData.selectable=false
  }
  for(const {node,base} of stations){
   const show=node.area===i+1
   base.visible=show
   base.userData.selectable=show&&node.index!==null
   if(!show||node.kind===cache)continue
   const major=node.kind===chief||node.kind==='loss'
   const unit=major?leaders[captain++]:soldiers[common++]
   const p=node.level&&spawns[node.level]
   const from=preview||!p?[node.x,node.z]:p
   const length=Math.hypot(from[0]-node.x,from[1]-node.z)
   const u=length===0?1:T.MathUtils.clamp((t-1.451)*10/length,0,1)
   unit.position.set(from[0]+(node.x-from[0])*u,0,from[1]+(node.z-from[1])*u)
   const bridge=(unit.position.z-103.493)/2.606
   if(Math.abs(bridge)<1)unit.position.y=.291+.316*(1-bridge*bridge)
   const facing=Math.atan2(entrances[i][0]-node.x,entrances[i][1]-node.z)
   unit.rotation.y=u<1?Math.atan2(node.x-from[0],node.z-from[1]):facing
   unit.userData.motion=u<1?'run':'idle';unit.userData.rate=u<1?1.73:1
   unit.userData.hide=u===0
   unit.userData.frontierIndex=node.index
   unit.userData.selectable=base.userData.selectable&&!unit.userData.hide
  }
  // No destination is chosen until the player selects an encounter.
  const [x,z]=entrances[i],[cx,cz]=focus[i]
  party.body.position.set(x,i===0 ? .53 : i===1 ? .56 : .03,z)
  party.body.rotation.y=i===0 ? 0 : Math.atan2(cx-x,cz-z)
 }
 const shots=[{...mapShot('宿场开雾',-8.66,82.1),time:0},...focus.map(([x,z],i)=>mapShot(zones[i].name,x,z))]
 const frame=(t:number)=>{
  place(0,t,false)
  const k=ease(.03,1.76,t)
  return mapShot(t<2?'宿场开雾':t<4.47?'浪人入场':'宿场街',-8.66-k*2.52,82.1+k*5.882)
 }
 frame(0)
 return {shots,duration:7.45,frame,select(i){if(i===0)frame(0);else place(i-1,0,true)},
  light:[-.72,1,.39],sky:0xa8b4b6,fog:[16,123]}
}

// Reused at the campaign map scale.
export {yards as frontierYards, treasure, ration, stockade}
