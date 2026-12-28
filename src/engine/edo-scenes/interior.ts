import {Carpenter} from './joinery'
import {wall as parapet} from './landscape'
import {Group, MathUtils, Vector3, CanvasTexture, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, SRGBColorSpace} from 'three'
import {box, cyl, group, bake, rng, shade} from '../kit'
import {buildHorse} from '../horse'
import {floorPanels} from './floor-panels'
import type {Builder, Shot, Actor} from './stage'

type P=[number,number]
type G=Group
const pi=Math.PI, side=pi/2
const iron=0x2e3745, ink=0x272734, charcoal=0x453639, cedar=0x684a3d, chestnut=0x835e49,
 oak=0xa47856, amber=0xb88a63, brass=0xc69c57, gold=0xeac072, ivory=0xf8efda, linen=0xe3d6bf,
 blue=0x364d6b, indigo=0x2a3954, red=0xaa4134, coral=0xd75d40, teal=0x365f63, jade=0x75a390
// Ground-plane anchors only. One metre per unit, Unity +Z mirrored into Three -Z.
// Rerun art/edo-scenes/evidence/interior.mjs to verify each anchor against the export.
export const rooms={
 spawn: [2.68098,14.51941],
 gate: [2.27,23.22],
 gateTalk: [2.026,26.15697],
 guide: [13.611,16.023],
 office: [13.58,20.51],
 chair: [13.453,21.939],
 sideCellDoor: [15.54,19.46],
 sideCell: [17.29,19.43],
 holding: [7.352,19.52],
 bars: [7.60491,17.45154],
 intake: [7.545,19.5212],
 fetch: [7.57408,15.98232],
 holding1: [7.69731,20.27217],
 holding2: [8.8554,18.97937],
 holding3: [5.7389,18.40991],
 exit: [-0.66,14.84],
 scribe: [-1.53,14.693],
 release: [0.64,14.81],
 claim: [-1.02,16.59],
 record: [4.7,13.82],
 recordDrop: [4.7,14.19],
 recordSeat: [4.39,11.95],
 robe: [6.41,12.03],
 staff: [7.20834,23.47841],
 cell1: [-1.76,9.51],
 cell2: [5.16,9.51],
 cell3: [-1.77,6.095],
 cell4: [5.15,6.095],
 cell5: [-1.76,2.68],
 cell6: [5.18,2.68],
 drop1: [0.597,10.224],
 drop2: [2.826,10.2],
 drop3: [0.587,6.809],
 drop4: [2.816,6.785],
 drop5: [0.597,3.394],
 drop6: [2.846,3.37],
 inmate1: [-1.6,9.9],
 inmate2: [5.21,9.31],
 inmate3: [-1.61,6.485],
 inmate4: [5.2,5.895],
 inmate5: [-1.6,3.07],
 inmate6: [5.23,2.48],
 court: [-2.8,-5.45],
 court2: [6.14,-5.44],
 courtDrop: [-2.9,-2.74],
 courtDrop2: [6.04,-2.73],
 judge: [-3.438,-5.743],
 accused: [-1.676,-5.692],
 judge2: [5.502,-5.733],
 accused2: [7.264,-5.682],
 bench: [0.68,-3.55],
 pickup: [0.38,-2.77],
 lever: [3.114,-7.461],
 shop: [0.82,-12.44],
 shopDoor: [1.725,-7.61],
 shopFocus: [2.02,-12.86],
 shopDrop: [-0.37,-7.02],
 stable1: [6.59,24.54],
 stable2: [11.84,24.54],
 stable3: [17.09,24.54],
 hay: [8.27,26],
 dojo: [-8.75,7.75],
 sensei1: [-7.68466,9.03394],
 sensei2: [-6.95801,5.15825],
 sensei3: [-12.4637,7.15891],
 range: [-16.7,22.75],
 target1: [-11.97,17.51],
 target2: [-15.23536,17.55573],
 archer1: [-12.178,24.805],
 archer2: [-15.285,26.233],
 archer3: [-21.88,22.73],
 herb: [19.712,6.9811],
 patient: [19.54388,9.42367],
 sickbed: [25.90653,8.20125],
 clinic: [24.73919,2.40137],
} satisfies Record<string,P>
const r=rooms

// Small parts use the shared unit cube. The static geometry of each room is
// baked separately so that walls beyond the frustum can be culled in one go.
function b(p:G,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
 const m=box(p,c,x,y,z,1,1,1,0)
 m.scale.set(w,h,d)
 return m
}
function col(p:G,c:number,x:number,y:number,z:number,a:number,h:number,base=a,n=10){
 return cyl(p,c,x,y,z,a,h,base,n)
}
function plate(p:G,c:number,x:number,y:number,z:number,a:number){
 col(p,c,x,y,z,a,.024,a,16).rotation.x=side
}
function baked(parent:G,name:string,create:(g:G)=>void){
 const p=group(parent)
 p.name=name
 create(p)
 bake(p)
 return p
}
function crest(p:G,x:number,y:number,z:number,size:number,c=gold,bg=blue){
 // Three rhombi form the office emblem. The seal appears on lamps and runners.
 const g=group(p,x,y,z);g.scale.setScalar(size)
 plate(g,c,0,0,0,1);plate(g,bg,0,0,.021,.84)
 for(const [dx,dy] of [[0,.32],[-.33,-.245],[.33,-.245]]){
  b(g,c,dx,dy,.043,.425,.425,.04).rotation.z=pi/4
 }
}
function boards(p:G,x:number,z:number,w:number,d:number,top=.03,light=false){
 const g=group(p,x,top,z),rand=rng(Math.round(103*x+701*z))
 const planks=light?[0xb18b69,0xb99a76,0xb18e6b,0xc0a07f]:[0x86624b,0x8e6851,0xa07558,0x916f58]
 const floor=floorPanels(light?0x927456:0x694932)
 b(g,cedar,0,-.14,0,w,.26,d)
 const rows=Math.ceil(d/.44),step=d/rows
 for(let j=0;j<rows;j++){
  const z0=-d/2+step*(j+.5)
  let left=-w/2
  while(left<w/2-.06){
   const right=Math.min(w/2,left+(left===-w/2?1.2+rand()*3.4:3.9+rand()*2.2))
   const width=right-left,cx=(left+right)/2
   const color=planks[Math.floor(rand()*4)]
   // Preserve the original seeded board layout, including short end pieces.
   const grain=width-.012>1.1?{
    x:cx+(rand()-.5)*width*.4,z:z0+(rand()-.5)*Math.max(0,Math.min(.27,step-.126)),
    length:width*(.18+.35*rand())
   }:undefined
   floor.panel(cx,z0,width,step,color,grain)
   left=right
  }
 }
 floor.install(g)
 for(const s of [-1,1])b(g,cedar,0,.004,s*(d/2-.061),w,.009,.121)
}
function stoneFloor(p:G,x:number,z:number,w:number,d:number,top=.02){
 const n=Math.ceil(w/1.02),m=Math.ceil(d/.82)
 const floor=floorPanels(0x6a6f76)
 b(p,iron,x,top-.131,z,w,.242,d)
 for(let j=0;j<m;j++)for(let i=0;i<n;i++)
  floor.panel((i-(n-1)/2)*w/n,(j-(m-1)/2)*d/m,w/n,d/m,
   [0x8b9298,0xa5a3a1,0x9f9d99,0x93989c,0x9a9fa0][(i*3+j*7+i*j)%5])
 floor.install(p,x,top,z)
}
function rug(p:G,x:number,z:number,w:number,d:number,base:number,c:number,border=brass,seal=false){
 const g=group(p,x,base,z)
 b(g,ink,0,.006,0,w+.05,.012,d+.05);b(g,c,0,.017,0,w,.015,d)
 for(const s of [-1,1]){
  b(g,border,s*(w/2-.095),.026,0,.042,.006,d-.14)
  b(g,border,0,.026,s*(d/2-.095),w-.14,.006,.042)
  for(const t of [-1,1])b(g,border,s*(w/2-.15),.028,t*(d/2-.15),.117,.007,.117).rotation.y=pi/4
 }
 if(seal)crest(group(g,0,.036,0).rotateX(-side),0,0,0,.47,border,c)
}
function tatami(g:G,x:number,z:number,w:number,d:number,y=.063){
 const m=Math.ceil(d/1.22),n=Math.ceil(w/2.3)
 b(g,0x364c46,x,y-.064,z,w,.126,d)
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const X=x+(i-(n-1)/2)*w/n,Z=z+(j-(m-1)/2)*d/m
  b(g,(i+j)%2?0xc5b891:0xd4c59d,X,y+.006,Z,w/n-.017,.022,d/m-.059)
  for(const t of [-1,1])b(g,0xb3a476,X,y+.018,Z+t*(d/m*.5-.062),w/n-.053,.004,.022)
 }
}
function post(g:G,x:number,z:number,h:number,c=cedar,w=.214){
 b(g,c,x,h/2,z,w,h,w)
 for(const y of [.18,h-.14]){
  b(g,iron,x,y,z,w+.038,.253,w+.038)
  b(g,brass,x,y+.072,z,w+.044,.035,w+.044)
 }
 b(g,ink,x,h,z,w+.091,.087,w+.091)
 b(g,amber,x,h+.052,z,w+.044,.038,w+.044)
}
function wall(g:G,x:number,z:number,w:number,h=2.22,yaw=0,panels=true){
 const p=group(g,x,0,z,yaw),m=Math.ceil(w/2)
 b(p,cedar,0,h*.5,0,w,h,.162)
 b(p,panels?0xf1e8d3:oak,0,h*.59,0,w-.052,h*.65,.179)
 if(panels){
  for(let j=1;j<m*4;j++)b(p,j%4?chestnut:cedar,(j/(m*4)-.5)*w,h*.592,0,j%4?.036:.084,h*.66,.201)
  for(let j=0;j<3;j++)b(p,chestnut,0,h*(.416+j*.17),0,w,.038,.208)
 }
 for(const y of [.124,h*.26,h*.931])b(p,charcoal,0,y,0,w,.087,.245)
 b(p,iron,0,h,0,w+.082,.135,.283)
 b(p,0x526075,0,h+.079,0,w+.039,.053,.234)
 for(let k=0;k<=Math.ceil(w/3);k++)post(p,w*(k/Math.ceil(w/3)-.5),0,h+.134)
}
function lantern(g:G,x:number,z:number,y=1.91,c=red){
 const p=group(g,x,y,z)
 p.userData.paperLantern=true
 b(p,ink,0,.46,-.117,.062,.054,.56);b(p,brass,0,.389,0,.04,.162,.04)
 col(p,c,0,0,0,.227,.517,.227,12)
 for(const s of [-1,1]){
  col(p,iron,0,.287*s,0,.18,.079)
  col(p,gold,0,.238*s,0,.22,.023)
  col(p,c===red?coral:ivory,0,.123*s,0,.229,.021,.229,12)
 }
 crest(p,0,0,.225,.128,ivory,c)
 col(p,brass,0,-.422,0,.037,.193,.058,6)
}

function screen(g:G,x:number,z:number,w:number,h:number,yaw=0,key=false){
 const p=group(g,x,0,z,yaw),n=Math.ceil(w/.247)
 for(let j=0;j<=n;j++)b(p,j%2?charcoal:cedar,w*(j/n-.5),h/2,0,.083,h,.091)
 for(const y of [.165,h*.55,h-.042]){
  b(p,charcoal,0,y,0,w+.082,.11,.145)
  // Seat the trim on the rail. Overlapping sides used to be only .0005 apart.
  b(p,chestnut,0,y+.055+.014,0,w+.082,.028,.132)
 }
 for(const s of [-1,1]){
  b(p,iron,s*w*.5,h*.5,0,.097,h+.051,.162)
  for(const y of [.19,h-.131])b(p,brass,s*w*.5,y,0,.113,.067,.18)
 }
 if(key){
  b(p,iron,0,h*.55,0,.398,.279,.239)
  b(p,brass,0,h*.55,0,.23,.188,.304)
  b(p,ink,0,h*.55,0,.057,.083,.31)
 }
}
function books(g:G,x:number,y:number,z:number,n:number){
 for(let i=0;i<n;i++){
  const a=group(g,x,y+i*.089,z,.085*Math.sin(i*4))
  b(a,[teal,red,blue][i%3],0,.045,0,.484,.084,.344)
  b(a,linen,0,.047,.022,.464,.052,.321)
  b(a,ivory,-.121,.089,.008,.065,.008,.241)
 }
}
function desk(g:G,x:number,z:number,w:number,d:number,c=cedar,yaw=0,top=1.021){
 const p=group(g,x,0,z,yaw)
 for(const s of [-1,1]){
  b(p,c,s*(w/2-.13),top/2,0,.19,top,d-.124)
  b(p,iron,s*(w/2-.13),.135,0,.221,.176,d-.078)
 }
 b(p,c,0,top*.56,0,w-.324,top*.62,d-.222)
 b(p,oak,0,top*.56,0,w-.472,top*.47,d-.21)
 b(p,amber,0,top-.074,0,w,.143,d)
 b(p,cedar,0,top-.127,0,w+.035,.049,d+.026)
 return group(p,0,top,0)
}
function writing(g:G,w:number){
 b(g,ivory,0,.01,0,.63,.019,.443).rotation.y=-.096
 for(let i=0;i<5;i++)b(g,cedar,-.206+i*.064,.021,0,.013,.01,.21)
 b(g,red,.166,.021,.096,.084,.011,.085)
 books(g,-w/2+.341,0,-.013,3)
 const x=w/2-.263
 col(g,iron,x,.109,-.105,.107,.218,.099)
 for(let j=-1;j<=1;j++)col(g,chestnut,x+j*.062,.277,-.11,.02,.342,.025,6).rotation.z=-.228*j
 b(g,red,x,.073,.171,.142,.142,.115)
 b(g,brass,x,.176,.171,.076,.082,.087)
}
function archive(g:G,x:number,z:number,yaw=0,medicine=false){
 const p=group(g,x,0,z,yaw)
 b(p,charcoal,0,.782,0,1.833,1.553,.537)
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const X=(i-1.5)*.439,Y=.252+j*.356
  b(p,(j+i)%2?chestnut:oak,X,Y,.269,.407,.324,.079)
  b(p,medicine?ivory:brass,X,Y,.316,.154,.072,.022)
  if(medicine)b(p,ink,X,Y,.331,.041,.05,.012)
 }
 b(p,amber,0,1.56,0,1.934,.097,.605)
 books(p,.358,1.612,-.027,2)
}
function pail(g:G,x:number,z:number,s=1,y=0){
 const p=group(g,x,y,z);p.scale.setScalar(s)
 col(p,amber,0,.243,0,.34,.486,.298)
 for(const t of [.121,.37])col(p,iron,0,t,0,.314+t*.092,.041)
 col(p,cedar,0,.487,0,.304,.012)
 col(p,0x77b9bf,0,.495,0,.272,.014)
 b(p,oak,.233,.608,0,.054,.385,.074).rotation.z=-.37
}
function bamboo(g:G,x:number,z:number,size=1){
 const p=group(g,x,0,z);p.scale.setScalar(size)
 col(p,teal,0,.272,0,.321,.526,.211,8)
 col(p,brass,0,.505,0,.343,.061,.343,8)
 col(p,charcoal,0,.54,0,.277,.02,.277,8)
 for(let j=0;j<4;j++){
  const f=group(p,0,.495,0,j*2.4),h=1.02-j*.107
  f.rotation.order='YXZ';f.rotation.z=.18+j*.11
  col(f,0x688343,0,h*.5,0,.036,h,.043,6)
  for(let i=0;i<3;i++){
   const s=i%2?1:-1
   b(f,[0x394c3e,0x65704b,0x848054][i],s*.126,h*(.55+i*.179),0,.34,.089,.122).rotation.z=.64*s
  }
 }
}
function cushion(g:G,x:number,y:number,z:number,c=red){
 box(g,c,x,y+.085,z,.685,.17,.635,.064)
 b(g,brass,x,y+.067,z,.693,.021,.639)
}


// South front, prisoner hand-off and registration. The office is further east.
function reception(g:G){
 boards(g,3.425,16.204,14.05,10.2,.048,true)
 const lacquer=0x873d30
 rug(g,1.942,16.282,2.159,9.977,.049,lacquer,0xd0b084)
 // Banding delineates the turn across the hall.
 for(const z of [11.9,18.82,20.51]){
  crest(group(g,1.942,.084,z).rotateX(-side),0,0,0,.318,0xdbba80,lacquer)
 }
 wall(g,-3.59,16.31,10.31,2.27,side)
 wall(g,-1.805,11.162,3.57,1.92)
 wall(g,6.907,11.162,6.918,2.03)
 for(const x of [-.009,3.555]){
  post(g,x,11.214,2.474,red,.28)
  lantern(g,x,11.492)
 }
 // Release desk. The large sideboard and low ledgers are legible from above.
 writing(desk(g,-.71,14.73,1.97,1.01,cedar,side),1.97)
 rug(g,-1.155,14.762,2.685,2.827,.049,0x7f473f,linen)
 archive(g,-2.425,11.68)
 archive(g,-3.13,13.535,side)
 scrolls(g,-2.745,1.607,11.688)
 arrestRack(g,-.678,11.758,0,.747)
 bamboo(g,-2.911,15.88)
 // Registry, changing screens and folded garments.
 writing(desk(g,4.642,13.383,2.002,.748),2.002)
 wall(g,5.53,12.06,1.785,1.872,side)
 wall(g,7.335,12.06,1.785,1.872,side)
 b(g,cedar,4.481,2.086,11.359,1.725,.173,.241)
 wall(g,6.419,11.555,1.792,1.744,0,false)
 screen(g,7.021,12.963,.655,1.733)
 tatami(g,6.41,12.102,1.705,1.636,.063)
 const shelf=desk(g,8.421,12.112,1.727,.986,chestnut,0,.672)
 for(let j=0;j<2;j++)for(let i=0;i<3+j;i++){
  b(shelf,[blue,teal,ivory,red][i],j*.754-.38,.081+i*.161,0,.651,.157,.59)
  b(shelf,amber,j*.754-.38,.081+i*.161,0,.084,.159,.596)
 }
 archive(g,9.863,12.345,-side)
 supply(g,5.476,15.043,-.083)
 b(g,charcoal,8.824,.011,11.35,3,.29,.23)
 // Waiting benches, seals and queue marker.
 for(const x of [-1.964,3.973]){
  const p=desk(g,x,19.225,2.791,.81,cedar,side,.431)
  for(let j=0;j<3;j++)cushion(p,(j-1)*.887,0,0,j%2?teal:blue)
 }
 rug(g,...r.claim,1.3,1.57,.049,blue,0xd4b782,true)
 notice(g,-.267,17.674)
 arrestRack(g,3.973,16.432,.117,.785)
 wall(g,-1.762,21.289,3.71,.865,0,false)
 wall(g,4.395,21.289,1.07,.865,0,false)
 for(const x of [.18,4.025]){
  post(g,x,21.28,2.25,red,.29);lantern(g,x,21.55,1.713)
 }
}
function holding(g:G){
 const [x,z]=r.bars
 boards(g,7.641,19.442,5.49,3.916,.073)
 const left=4.972,right=10.354,back=21.33
 for(const [a,jamb] of [[left,7.013],[right,8.19]]){
  screen(g,a,(z+back)/2,back-z,2.11,side)
  for(const Z of [z,back])post(g,a,Z,2.34)
  screen(g,(a+jamb)/2,z,Math.abs(a-jamb),2.11)
  post(g,jamb,z,2.271)
 }
 screen(g,x,z,1.192,2.007,0,true)
 b(g,ink,7.657,2.248,z,5.68,.117,.275)
 screen(g,(left+right)/2,back,right-left,1.452,0,true)
 heavyLock(g,7.632,1.186,21.376)
 heavyLock(g,x,1.249,z+.056)
 for(const X of [4.962,10.343])lantern(g,X,17.754,1.824)
 // A low waiting platform at the closed end of the holding pen.
 tatami(g,6.057,20.45,1.811,1.406,.108)
 for(let j=0;j<2;j++)cushion(g,5.616+j*.849,.132,20.572,j?blue:teal)
 stocks(g,9.402,20.679,-.262)
 rug(g,...r.fetch,2.92,1.3,.049,indigo,brass,true)
}
export function officeEntrance(g:G){
 wall(g,11.546,17.465,2.214);wall(g,16.7,17.465,4.486)
 for(const x of [12.615,14.56]){
  post(g,x,17.438,2.438,red);lantern(g,x,17.697,2.1)
 }
 b(g,cedar,13.576,2.292,17.467,2.117,.173,.251)
}
export function office(g:G,connected=false){
 boards(g,14.683,16.097,8.475,2.743,.047)
 boards(g,12.977,20.113,5.068,5.329,.042,true)
 boards(g,...r.sideCell,3.1,3.71,.05)
 if(connected){
  // The playable hall supplies the west wall. Close the outer ends of the
  // passage where the standalone scene normally meets the rest of the set.
  wall(g,14.8635,14.725,7.995,2.11)
  wall(g,18.861,16.095,2.74,2.17,side)
 }else{
  officeEntrance(g)
  wall(g,10.455,20.105,5.339,1.87,side)
  wall(g,10.33,13.091,3.904,2.11,side)
 }
 wall(g,15.54,22.08,1.376,1.616,side)
 wall(g,18.861,19.43,3.988,2.17,side);wall(g,12.982,22.768,5.059,.885,0,false)
 rug(g,...r.guide,2.13,2.337,.048,teal,gold,true)
 rug(g,...r.office,3.441,4.254,.046,blue,amber)
 // Gilded side panels flank the official's seat, leaving the approach open.
 for(const s of [-1,1]){
  const panel=group(g,13.58+s*1.305,.09,connected?22.31:21.835,-s*.51)
  for(let i=-1;i<=1;i++){
   const leaf=group(panel,i*.349,0,0,i===0?.32:-.32)
   b(leaf,ink,0,.706,0,.383,1.412,.066)
   b(leaf,amber,0,.718,.036,.339,1.326,.013)
   b(leaf,0x6d4931,0,.209,.051,.328,.24,.019)
   for(let j=-2;j<=2;j++){
    const y=.422+.147*Math.sin(3*i+j*.62)
    b(leaf,0x746640,j*.063,.306+y*.5,.055,.066,y,.017)
   }
   if(!i)crest(leaf,0,1.035,.059,.141,amber,indigo)
  }
 }
 scrolls(g,11.237,1.607,18.009)
 // Table size and location come from a non-walkable box in the scene.
 writing(desk(g,13.39,20.7,1.96,.79,red,pi,.844),1.96)
 cushion(g,r.chair[0],.076,r.chair[1],red)
 archive(g,11.611,17.929)
 archive(g,10.958,20.195,side)
 bamboo(g,15.1,17.92,.9)
 // The small remand cell opens onto the office. Keep its western doorway
 // clear for both hand-offs and the near grille low enough to see the feet.
 const [x,z]=r.sideCellDoor
 for(const end of [17.53,21.39]){
  const jamb=z+Math.sign(end-z)*.61
  screen(g,x,(end+jamb)/2,Math.abs(end-jamb),2.06,side)
  post(g,x,jamb,2.12,cedar,.15)
 }
 b(g,cedar,x,2.115,z,.18,.155,1.467)
 screen(g,17.2,21.39,3.23,1.19)
 screen(g,17.2,17.86,3.22,2.07)
 heavyLock(g,16.18,1.22,17.97,.68)
 desk(g,17.73,18.37,1.44,.46,chestnut,0,.441)
 pail(g,16.18,18.44,.73,.05)
}
// The walls meet at shared column lines. Keep the measured bed and actor
// anchors independent of the masonry, even when a cell is off centre.
const cellEnds=[11.162,7.906,4.491,1.076],outerX=[-3.5,6.87]
function jail(g:G){
 const sideX=[-.05,3.6]
 boards(g,1.788,6.205,3.658,10.264,.027,true)
 rug(g,1.762,6.189,1.683,10.338,.028,0x533b34,0xbb905e)
 for(const z of [2.68,6.095,9.51]){
  for(const s of [-1,1])for(let j=-1;j<=1;j++)
   b(g,0xb69065,1.762+s*.597,.063,z+j*.179,.094,.006,.094).rotation.y=pi/4
 }
 for(const z of cellEnds.slice(1)){
  for(const x of sideX)post(g,x,z,1.962)
 }
 for(let i=0;i<6;i++){
  const dir=i%2?1:-1
  const [x,z]=r[(`cell${i+1}`) as keyof typeof r],Z=z+.1,X=sideX[i%2]
  const row=Math.floor(i/2),near=cellEnds[row],far=cellEnds[row+1],edge=outerX[i%2],jamb=z+.046
  const halfWidth=i%2?1.72:1.78
  boards(g,x,Z,halfWidth*2,3.396,.043)
  wall(g,edge,(far+near)/2,near-far,2.08,side)
  // Short crossbars on the near wall keep standing figures legible.
  screen(g,(X+edge)/2,far,Math.abs(X-edge),i<4?1.26:1.703)
  screen(g,X,(jamb+far)/2,jamb-far,1.814,side)
  screen(g,X,(jamb+near)/2,near-jamb,1.655,dir*side,true)
  post(g,X,jamb,1.96)
  heavyLock(g,X,1.218,z+.267,.668)
  lantern(g,X-dir*.044,Z-1.392,1.522)
  // Cot against the outer rail, with folded cover and a rolled pillow.
  tatami(g,x+dir*.939,Z,1.093,2.354,.233)
  b(g,ivory,x+dir*.939,.347,Z-.818,.869,.192,.424)
  b(g,i%3?0x406a7b:0x485884,x+dir*.939,.337,Z+.461,1.092,.176,1.27)
  b(g,linen,x+dir*.939,.427,Z+.013,1.088,.038,.097)
  stocks(g,x-dir*.496,Z-1.091,dir*.18)
  // Brass tally pins run from 1 to 6, grouped by row.
  b(g,indigo,X,1.86,Z-.612,.293,.073,.784)
  for(let k=0;k<=i;k++)
   b(g,gold,X+(k%2-.5)*.126,1.903,Z-.821+Math.floor(k/2)*.204,.081,.024,.129)
 }
}
function tribunal(g:G){
 boards(g,1.676,-1.116,13.926,4.433,.029,true)
 boards(g,1.681,-5.541,4.015,4.438,.033)
 // Low returns close the two exposed board edges. The central aisle
 // and both court entrances remain clear for the escort.
 const east=r.court2[0]+2.479,end=cellEnds[3]
 for(const [x,z,last] of [[r.court[0]-2.479,r.court[1]+2.202,.687],[east,r.court2[1]+2.202,end]])
  wall(g,x,(z+last)/2,last-z,.812,side,false)
 wall(g,(east+outerX[1])/2,end,east-outerX[1],.812,0,false)
 wall(g,outerX[0],(.687+end)/2,end-.687,2.08,side)
 rug(g,1.765,-3.32,1.365,8.651,.049,teal,gold)
 for(const z of [-5.94,-1.472])crest(group(g,1.765,.082,z).rotateX(-side),0,0,0,.324,0xc5a16f,teal)
 for(let j=0;j<2;j++){
  const [x,z]=j?r.court2:r.court
  tatami(g,x,z,5,4.4,.064)
  wall(g,x,z-2.16,5.003,2.279)
  for(const s of [-1,1]){
   wall(g,x+s*2.479,z,4.404,1.487,side)
   wall(g,x+s*1.554,z+2.012,1.791,.812,0,false)
   lantern(g,x+s*2.038,z-1.751,1.742)
  }
  b(g,cedar,x,2.284,z-2.091,2.444,.185,.25)
  rug(g,x+.141,z+.05,3.753,2.637,.082,j?teal:blue,gold)
  const gx=(j?r.judge2:r.judge)[0],px=(j?r.accused2:r.accused)[0]
  writing(desk(g,(gx+px)*.5,z-.276,2.065,.726,cedar,side,.776),2.065)
  if(j===1){
   cushion(g,gx,.114,z-.24,red);cushion(g,px,.114,z-.24,teal)
  }
  archive(g,x-1.213,z-1.665)
  arrestRack(g,x+1.547,z-1.658,0,.76)
  scrolls(g,x-1.709,1.618,z-1.666)
  stocks(g,x+1.669,z+1.013,-.158)
  const drop=j?r.courtDrop2:r.courtDrop
  rug(g,...drop,1.302,1.571,.039,j?blue:red,brass,true)
 }
 const q=desk(g,.36,-5.081,3.853,.653,cedar,side,.446)
 for(let i=0;i<6;i++){
  const u=(i-2.5)*.6
  b(q,i%2?blue:teal,u,.052,0,.548,.105,.571)
 }
 for(const x of [.666,2.671]){
  post(g,x,-7.581,2.341,red)
  b(g,cedar,x,.462,-7.79,.168,.924,.299)
 }
 for(const x of [.655,2.663])lantern(g,x,-7.255,1.828)
 const f=group(g,r.lever[0],.045,r.lever[1])
 b(f,iron,0,.477,0,.449,.999,.291)
 b(f,brass,0,.737,.16,.306,.34,.05)
 b(f,cedar,0,.926,.32,.084,.52,.093).rotation.x=.541
 b(f,red,0,1.146,.44,.344,.107,.123)
}
export const workbenches:P[]=[[-3.58,-10.86],[-1.62,-10.85],[.89,-10.81],[2.77,-10.87],[5.21,-10.79],[7,-10.76],
 [-3.66,-14.04],[-1.75,-14.034],[.76,-14.18],[2.68,-14.18],[5.04,-14.14],[6.96,-14.1]]
function workshop(g:G){
 boards(g,...r.shop,13.9,9.05,.09)
 wall(g,.82,-16.932,13.9,2.322)
 for(const x of [-6.11,7.75])wall(g,x,-12.47,9.065,1.762,side)
 wall(g,-2.692,-7.928,6.876,.924,0,false)
 wall(g,5.262,-7.928,5.029,.924,0,false)
 boards(g,1.725,-7.758,1.889,.513,.075)
 b(g,cedar,r.shopDoor[0],2.213,r.shopDoor[1],2.274,.173,.233)
 for(let j=0;j<workbenches.length;j++){
  const [x,z]=workbenches[j]
  const t=desk(g,x,z,1.512,1.05,chestnut,0,.972)
  if(j%2){
   b(t,amber,0,.052,0,1.19,.132,.388).rotation.y=.202
   b(t,charcoal,-.275,.187,0,.082,.065,.551)
   b(t,iron,-.279,.224,-.161,.314,.124,.129)
  }else{
   for(let i=-1;i<=1;i++){
    col(t,amber,i*.365,.15,0,.168,.836,.168,8).rotation.x=side
    col(t,linen,i*.365,.15,.428,.123,.021,.123,8).rotation.x=side
   }
  }
 }
 for(let j=0;j<3;j++){
  const x=(j-1)*4.336+1.676
  archive(g,x,-16.381)
  notice(g,x+1.872,-16.477)
  lantern(g,x-1.339,-16.468)
 }
 for(let j=0;j<4;j++){
  const f=group(g,-5.311,.126,-9.341-j*1.861)
  for(let i=0;i<5;i++)b(f,i%2?oak:amber,0,.086+i*.171,0,1.067,.164,1.605)
  for(const i of [-1,1])b(f,iron,0,.431,i*.48,1.089,.864,.067)
 }
}


// Four exterior annexes stay attached to the same world and camera.
function target(g:G,x:number,z:number){
 for(const s of [-1,1]){
  b(g,cedar,x+.422*s,.863,z,.115,1.803,.167)
  b(g,chestnut,x+.422*s,.643,z-.255,.09,1.547,.156).rotation.x=.55
 }
 for(let j=0;j<6;j++)plate(g,[chestnut,ivory,blue,ivory,red,gold][j],x,1.334,z+.093+.035*j,[.878,.812,.633,.493,.323,.104][j])
}
function range(g:G){
 const [x,z]=r.range,w=17,d=13.1
 b(g,0xa58b69,x,-.14,z,w,.311,d)
 const rand=rng(95)
 for(let i=0;i<230;i++){
  b(g,i%3?0xb69978:0x8c6853,x+(rand()-.5)*w,.021,z+(rand()-.5)*d,.081+rand()*.382,.011,.066).rotation.y=(rand()-.5)*1.081
 }
 wall(g,x,16.208,w,2.327,0,false)
 for(const a of [-25.171,-8.204])screen(g,a,z,d,1.27,side)
 for(const [X,Z] of [r.target1,r.target2,[-21.86,17.52]]){
  target(g,X,Z)
  for(const s of [-1,1])b(g,linen,X+s*1.171,.025,21.081,.043,.017,6.143)
  for(let i=0;i<4;i++)b(g,ivory,X,.029,18.885+i*1.462,.526,.021,.062)
  for(const s of [-1,1]){
   const u=X+1.176*s
   post(g,u,16.798,2.589,red);lantern(g,u,17.088)
  }
 }
 boards(g,x,26.594,16.829,5.265,.097,true)
 for(const [X,Z] of [r.archer1,r.archer2,r.archer3]){
  const q=group(g,X+1.079,.117,Math.max(24.427,Z))
  col(q,teal,0,.349,0,.238,.71)
  for(let j=-2;j<=2;j++){
   const a=group(q,j*.04,0,0);a.rotation.z=j*.1
   b(a,amber,0,.707,0,.034,1.31,.042)
   b(a,red,0,1.235,0,.087,.155,.047)
  }
  rug(g,X,Math.max(24.895,Z),1.375,1.463,.101,blue,linen,true)
 }
}
function dojo(g:G){
 const [x,z]=r.dojo
 boards(g,x,z,10.5,14.1,.027)
 wall(g,x,.687,10.5)
 wall(g,-13.98,z,14.1,2.412,side)
 wall(g,-8.719,14.738,10.457,.968,0,false)
 tatami(g,-8.725,7.04,8.553,10.856,.067)
 for(const u of [-12.128,-8.86,-5.584]){
  swordRack(g,u,1.326)
  bamboo(g,u-1.278,1.544)
 }
 for(const [x,z] of [r.sensei1,r.sensei2,r.sensei3]){
  const q=group(g,x+.706,.089,z-.724)
  col(q,iron,0,.111,0,.521,.207,.593,8)
  col(q,amber,0,1.036,0,.143,1.846,.203,9)
  col(q,chestnut,0,1.219,0,.414,1.103,.416,9)
  for(let i=0;i<9;i++)col(q,i%2?0xc5ad7c:0xbb9d6b,0,.732+i*.119,0,.453,.111,.459,9)
  b(q,red,0,1.162,.456,.236,.24,.034).rotation.z=pi/4
  col(q,red,0,1.796,0,.291,.116)
 }
 for(const x of [-12.494,-8.743,-5.291]){
  const q=group(g,x,0,13.619)
  for(const s of [-1,1])b(q,cedar,s*.922,.573,0,.105,1.146,.283)
  for(let j=0;j<3;j++){
   b(q,chestnut,0,.391+j*.314,0,2.16,.099,.181)
   b(q,iron,-.227,.488+j*.314,0,1.884,.089,.1)
   b(q,red,.866,.488+j*.314,0,.414,.089,.1)
   b(q,gold,.682,.488+j*.314,0,.061,.18,.225)
  }
 }
}
function clinic(g:G){
 boards(g,23.708,7.881,11.927,13.712,.035,true)
 wall(g,23.721,1.033,11.921)
 wall(g,29.632,7.888,13.785,2.336,side)
 wall(g,17.743,6.379,10.816,1.864,side)
 wall(g,24.937,14.712,9.387,.857,0,false)
 for(let j=0;j<4;j++)archive(g,19.134+2.043*j,1.603,0,true)
 for(const [x,z] of [r.clinic,r.sickbed,[26.408,12.094],[21.006,3.639]]){
  const t=desk(g,x,z,2.584,1.122,chestnut,0,.567)
  b(t,ivory,0,.117,0,2.591,.232,1.161)
  b(t,teal,.423,.292,0,1.659,.237,1.178)
  b(t,jade,-.176,.421,0,.162,.031,1.175)
  box(t,linen,-.925,.367,0,.478,.269,.836,.08)
  const stool=desk(g,x+1.751,z,.61,.637,cedar,0,.37)
  books(stool,0,0,0,2)
 }
 for(const x of [19.869,23.829,27.731]){
  const z=5.861
  for(const s of [-1,1])post(g,x+s*1.588,z,2.289)
  wall(g,x,z,3.15,1.708)
 }
 for(const z of [7.13,9.06,10.99,12.92])archive(g,29.232,z,-side,true)
 const table=desk(g,19.76,8.447,2.586,1.022)
 writing(table,2.586)
 for(let i=0;i<4;i++){
  const p=group(g,18.434+i*.71,.046,6.993)
  col(p,i%2?teal:chestnut,0,.395,0,.249,.727,.194)
  col(p,linen,0,.422,0,.237,.177,.237)
  col(p,ink,0,.793,0,.271,.084)
 }
 cushion(g,r.patient[0],.047,r.patient[1],teal)
 bamboo(g,18.612,10.869,1.194)
 bamboo(g,21.519,14.131,1.368)
}
function stable(g:G){
 boards(g,11.881,27.341,15.592,8.338,.012)
 const left=r.stable1[0]-2.171,right=19.669,back=23.264
 wall(g,(left+right)/2,back,right-left,2.183,0,false)
 for(const [x] of [r.stable1,r.stable2,r.stable3]){
  for(const s of [-1,1]){
   screen(g,x+s*2.171,(27.093+back)/2,27.093-back,.962,side)
   post(g,x+s*2.171,27.093,1.661)
   lantern(g,x+s*2.171,27.347,1.243)
  }
  b(g,chestnut,x,2.165,23.445,3.086,.159,.119)
  const trough=desk(g,x,27.286,2.233,.712,chestnut,0,.639)
  for(let k=0;k<16;k++)b(trough,k%2?0xd0ad74:0xbf9357,(k%4-1.5)*.446,.04+Math.floor(k/4)*.074,0,.376,.08,.509).rotation.y=.196*Math.sin(k)
  b(g,chestnut,x-1.52,.364,26.422,.685,.728,.724)
 }
}
// Mount the three stall horses outside the room mesh bake so each buildHorse rig
// keeps its articulated joints, actor outline tag and soft contact shadow intact.
function stableHorses(parent:G){
 const herd=group(parent)
 herd.name='马厩骏马'
 herd.userData.noCut=true
 const specs=[
  {at:r.stable1,dx:.14,dz:.52,yaw:-.15,scale:1.12,coat:0xa0532e,mane:0x351e1e,cloth:red,seed:0,look:.22,nod:-.02,
   stance:[.06,-.03,-.05,.04]},
  {at:r.stable2,dx:.38,dz:.46,yaw:-.10,scale:1.15,coat:0x3a343e,mane:0x18151d,cloth:teal,seed:1,look:-.16,nod:.14,
   stance:[-.04,.05,.06,-.04]},
  {at:r.stable3,dx:.12,dz:.56,yaw:.16,scale:1.09,coat:0xd4be9c,mane:0x624a3c,cloth:blue,seed:2,look:-.08,nod:.30,
   stance:[.05,.01,-.03,-.06]}
 ] as const
 const upper=.456,lower=.397
 const mounts=specs.map((spec,i)=>{
  const body=group(herd,spec.at[0]+spec.dx,.012,spec.at[1]+spec.dz,spec.yaw)
  body.name=`马厩马${i+1}`
  body.scale.setScalar(spec.scale)
  body.userData.noCut=true
  const trunk=group(body)
  const rig=buildHorse(body,trunk,{coat:spec.coat,mane:spec.mane,cloth:spec.cloth,seed:spec.seed})
  if(typeof document!=='undefined')shade(body,0,0,1.42,2.52,.009,.36)
  // Plant all four hooves flat on the stall floor (y=0 in horse space) with natural stance offsets.
  for(const {s,d,hip,shin,foot} of rig.legs){
   const dz=spec.stance[(d>0?0:2)+(s<0?0:1)]
   const drop=Math.min(.851,Math.sqrt((upper+lower-.001)**2-dz*dz))
   hip.position.y=drop+.064
   const knee=d*Math.acos(MathUtils.clamp((drop*drop+dz*dz-upper*upper-lower*lower)/(2*upper*lower),-1,1))
   hip.rotation.x=-Math.atan2(dz,drop)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee))
   shin.rotation.x=knee
   foot.rotation.x=-hip.rotation.x-shin.rotation.x
  }
  return {trunk,rig,spec}
 })
 function pose(t:number){
  for(const {trunk,rig,spec} of mounts){
   trunk.position.y=.009*Math.sin(t*2.63+spec.seed)
   trunk.rotation.x=0
   rig.breathe(t,0,0,spec.look,spec.nod)
  }
 }
 pose(0)
 return pose
}
// An emergency store by the registration desk and two resupply points on
// the guard walk. Blackened iron straps, sealed orders and bundled arrows.
function supply(g:G,x:number,z:number,yaw=0){
 const q=group(g,x,.05,z,yaw)
 b(q,cedar,0,.372,0,1.27,.734,.714)
 b(q,chestnut,0,.753,0,1.318,.124,.779)
 for(const s of [-1,1]){
  b(q,iron,s*.473,.442,0,.098,.782,.792)
  b(q,iron,0,.392+s*.245,0,1.292,.068,.755)
 }
 b(q,brass,0,.592,.387,.185,.172,.035)
 const paper=group(q,0,.827,0,-.195)
 b(paper,linen,0,0,0,.243,.017,.592)
 b(paper,red,0,.013,.123,.146,.014,.131)
 for(let j=0;j<3;j++)b(paper,ink,j*.053-.053,.016,-.099,.024,.012,.242)
 col(q,iron,-.893,.411,0,.238,.808,.188,8)
 for(let j=0;j<7;j++){
  const a=group(q,-.893,.065,0,j*2.4)
  a.rotation.order='YXZ';a.rotation.z=.044+j*.037
  b(a,amber,0,.865,0,.034,1.42,.032)
  b(a,j%3?linen:0x753c35,0,1.43,0,.093,.214,.05)
 }
}
// Low cover follows the squared-off silhouettes of the shared tree kit.
// Layer the dark root mat, a clipped middle tier and a broken light edge.
function brush(c:Carpenter,x:number,y:number,z:number,s:number){
 const dry=c.rnd()<.27,angle=c.rnd()*Math.PI
 const tone=dry?0xffcb8d:0xc0d7bd
 for(let j=0;j<4;j++){
  const a=angle+j*2.4,r=j===0?0:s*.39
  const h=(j===0?.67:.27)+c.rnd()*.3
  c.scrub(x+Math.sin(a)*r,z+Math.cos(a)*r,s*(j===0?1.08:.62),s*h,y,tone)
 }
}
// Each fan has a common root and a few pale bent tips. Keep the open parts
// of the paths clear, with concentrated drifts only along their margins.
function sedge(c:Carpenter,x:number,y:number,z:number,s:number,dry=false){
 const low=dry?0x68583d:0x434e38,tip=dry?0xb9a176:0x86915d
 c.at(x,y,z,c.rnd()*1.89,()=>{
  c.scrub(0,0,.53,.294,0,dry?0xffce91:0xd7d6ae)
  for(let j=-2;j<=2;j++){
   const h=.23+c.rnd()*.28,u=.078*j,v=.083*(j%2),dx=.058+j*.051
   c.bar(low,[u,0,v],[u+dx,h*.81,v+.049],.016,true)
   c.bar(tip,[u+dx,h*.81,v+.049],[u+dx*1.68,h,v+.066],j%2?.027:.012,true)
  }
 },s)
}
function drift(c:Carpenter,x:number,y:number,z:number){
 const colors=[0x91613b,0x9d7743,0x725234,0x774134,0xafa078]
 for(let j=0;j<7;j++){
  const a=c.rnd()*.47,b=c.rnd()*.271
  c.box(c.pick(colors),x+a-b,y+.011+j*.0014,z+b*.974-a*.377,.062+c.rnd()*.069,.015,.048,c.rnd()*2.34)
 }
}
function southPath(c:Carpenter){
 for(const side of [-1,1]){
  for(let j=0;j<14;j++){
   const z=25.816+j*.677,x=2.271+side*1.981
   if(side>0&&z<31.73)continue // The stable sill abuts this side of the paving.
   const w=.156+c.rnd()*.212
   // Broken stone kerb, dirt shoulders, then weeds above the compacted soil.
   c.box(j%3?0x726655:0x675d50,x+side*(w*.5+.185),-.177,z,.793,.063,.74)
   c.box(j%4?0x746e61:0x686353,x+side*w*.47,-.126,z,w,.134,.501+c.rnd()*.16)
   if(j%3!==2)sedge(c,x+side*(.369+c.rnd()*.269),-.155,z,.61+c.rnd()*.397,j%4!==0)
   if(j%5===2)drift(c,x-side*.386-.126,-.057,z)
  }
  for(const z of [25.634,28.625,31.874,33.165]){
   if(side<0||z>31.73)brush(c,2.271+side*3.336,-.193,z,.948)
  }
 }
 for(const z of [24.896,25.872,28.17,31.882]){
  // A small scatter against the gate and ruts worn into the approach.
  drift(c,.53,z<25.32?.021:-.057,z)
  drift(c,3.355,z<25.32?.021:-.057,z+.103)
 }
}
function reeds(c:Carpenter,x:number,z:number){
 for(let j=0;j<7;j++){
  const v=x+c.rnd()*.589,h=.39+c.rnd()*.793,w=z+c.rnd()*.563
  c.bar(0x887653,[v,-.234,w],[v+.271,h*.74,w+.054],.019,true)
  c.bar(j%2?0xaba084:0xc0b396,[v+.271,h*.74,w+.054],[v+.45,h,w+.127],.045,true)
 }
}
function yard(root:G){
 const l=new Carpenter(51)
 baked(root,'南门与庭院',g=>{
  b(g,0x56574b,0,-.643,5,130,.7,156)
  b(g,0x8c7962,2,-.314,24,59,.242,23.7)
  b(g,0x605d4e,11.071,-.212,6.879,12.941,.262,16.97)
  stoneFloor(g,...r.gate,5.3,4.23,.021)
  stoneFloor(g,2.271,30.221,3.962,9.807,-.057)
  stoneFloor(g,12.429,13.224,10.178,2.836,.021)
  stoneFloor(g,-5.94,17.56,4.476,4.879,-.024)
  stoneFloor(g,-6.184,22.57,3.102,1.902,.019)
  for(const x of [.233,4.314]){
   post(g,x,25.203,3.05,red,.378)
   lantern(g,x,25.557,2.123)
   post(g,x,23.24,1.326)
  }
  b(g,cedar,2.271,2.777,25.202,5.687,.264,.589)
  b(g,cedar,2.271,2.923,26.138,2.319,.171,.232)
  arrestRack(g,4.55,21.662,-side,.674)
  for(const x of [8.004,16.951]){
   post(g,x,14.409,1.889)
   lantern(g,x,14.65,1.447)
  }
  // Garrison crossing. Two dark cuts of water flank an unpainted plank
  // walk. The entrance has a checked barrier, archery stores and a spear rack.
  b(g,0x334744,12.443,-.057,6.158,8.941,.101,9.843)
  for(let j=0;j<17;j++){
   const x=12.443+(j-8)*.543
   b(g,j%3?0x655145:0x766353,x,.152,6.207,.531,.194,2.554)
   for(const s of [-1,1]){
    const z=6.207+s*1.135
    if(j%4===0)post(g,x,z,1.059,0x483c34,.153)
    b(g,iron,x,.258,z,.099,.022,.098)
    b(g,0x514236,x,.785,z,.546,.093,.107)
   }
  }
  const rand=rng(173)
  for(let j=0;j<63;j++){
   const x=8.366+rand()*8.262,z=1.633+rand()*8.871
   if(Math.abs(z-6.207)<1.46)continue
   b(g,j%3?0x51635b:0x5f6b65,x,.021,z,.103+rand()*.541,.013,.035)
  }
  supply(g,9.649,12.677,.038);supply(g,16.107,12.741,-.12)
  arrestRack(g,14.223,12.683,0,.976)
  for(const x of [10.022,14.687]){
   const rail=group(g,x,.034,10.918)
   for(let j=-2;j<=2;j++)for(const s of [-1,1]){
    b(rail,0x504138,j*.714,.555,0,.116,1.531,.122).rotation.x=s*.695
    b(rail,iron,j*.714,1.151,s*.498,.119,.16,.124).rotation.x=s*.695
   }
   b(rail,chestnut,0,.599,0,3.681,.121,.124)
  }
 })
 l.at(2.27,0,25.2,0,()=>l.roof(6.061,1.879,3.134,.732,0,true))
 for(const s of [-1,1]){
  l.banner(2.27+s*2.753,26.094,s===1?0:pi,red,.766)
  l.fence([8.411,-.072,6.186+s*5.594],[16.609,-.072,6.186+s*5.594],6,.832)
 }
 // Keep tall silhouettes clear of the roof and the projection of the gate.
 // The courtyard pines are rooted in low stone revetments, clear of the water.
 for(const [x,z,h,kind] of [[7.927,2.283,.738,3],[16.991,2.533,.827,0],[7.892,9.456,.736,0],[16.989,9.239,.775,3]]){
  l.box(0x555345,x,-.02,z,1.067,.181,.933)
  l.box(0x4b4c3b,x,.079,z,.798,.09,.717)
  l.tree(x,z,h,kind,.106)
 }
 for(const [x,z,h,kind] of [[-5.193,21.121,.847,3],[-2.456,22.693,.73,0],[-1.722,27.519,.927,3],[-.633,31.253,.741,0],[7.078,32.9,1.119,4],
 [-18.379,15.293,.869,3],[-11.164,15.422,.786,0],[-22.541,15.523,1.004,4],[-9.463,-5.432,1.09,0],
 [13.314,-4.011,.868,3],[21.376,17.828,1.003,3]]){
  l.tree(x,z,h,kind,z>12.15?-.193:-.293)
 }
 for(const sign of [-1,1]){
  for(let j=0;j<15;j++){
   const x=12.443+sign*4.429,z=1.491+j*.644
   if(Math.abs(z-6.207)<1.273)continue
   l.box(j%3?0x515245:0x656151,x,-.032,z,.473+l.rnd()*.231,.185,.646)
   if(j%2)sedge(l,x+sign*.204,.036,z,.654+l.rnd()*.176,j%5!==0)
  }
  for(let j=0;j<8;j++){
   const x=8.652+j*1.071,z=6.158+sign*5.118
   l.box(0x454638,x,-.018,z,1.083,.158,.432)
   if(j%3===0)brush(l,x,.048,z,.569)
   else sedge(l,x,.049,z,.698,true)
  }
 }
 southPath(l)
 // West guard path and the foot of the fence. Loose leaves follow the
 // paving joints. Keep the strip between the two gates free for the patrol.
 for(let j=0;j<8;j++){
  const x=-7.453+j*.868
  sedge(l,x,-.193,24.44,.634+.175*(j%3),true)
  if(j%3===0)brush(l,x+.178,-.193,24.756,.739)
 }
 for(const [x,z] of [[-7.806,16.62],[-6.943,19.512],[-7.367,22.641]])drift(l,x,z>21?.019:-.024,z)
 for(const [x,z] of [[8.49,14.032],[11.93,12.297],[15.38,13.977]])drift(l,x,.021,z)
 for(let j=0;j<26;j++){
  const s=j%2?1:-1
  const x=12.443+s*4.387,z=1.394+(j%13)*.798
  if(Math.abs(z-6.207)>1.35)reeds(l,x-.33,z)
 }
 for(const s of [-1,1]){
  reeds(l,2.27+s*2.656,s<0?28.919:32.117)
  reeds(l,2.27+s*2.879,s<0?31.282:33.045)
  l.banner(12.443+s*3.143,11.242,.146,0x80372b,.817)
 }
 l.fence([-7.633,0,24.153],[-.533,0,24.153],5,.896)
 l.flush(root,'守备栈道与南门瓦庇')
 grounds(root)
}


// The retaining walls, guard walk and stream lie outside the measured
// play area. Group them by side to keep the indoor shadow pass inexpensive.
export function grounds(root:G,eastOnly=false){
 const c=new Carpenter(306)
 function garden(x:number,z:number,w:number,d:number,count:number){
  const seed=rng(Math.floor((x+41)*2654+(z+52)*5134))
  for(let i=0;i<count;i++){
   const X=x+(seed()-.5)*w,Z=z+(seed()-.5)*d
   const dirt=X>-27.5&&X<31.5&&Z>12.15&&Z<35.85
   const y=dirt?-.193:-.293
   // Skip trees that would lean across the walls or the southern road.
   if(i%4===0&&Math.abs(Z-33.948)>1.17&&Math.abs(Z+18.071)>1.02&&
      !(Z>33&&Math.abs(X-2.27)<3.625)){
    c.tree(X,Z,.731+seed()*.487,i%12===0?0:i%12===4?3:4,y)
   }
   if(i%4===2)reeds(c,X,Z)
   if(i%3===0)brush(c,X,y,Z,.661+seed()*.721)
   else sedge(c,X,y,Z,.65+seed()*.597,i%2===1)
  }
 }
 if(eastOnly){
  // The playable room looks over just the east courtyard of the same set.
  // Keep the foliage entirely beyond the walls and out of the escort path.
  c.box(0x555745,17,-.378,17.5,16,.16,37)
  garden(16.8,28.28,9.7,5.75,28)
  garden(16.6,8.25,8.35,10.4,34)
  garden(21.8,18,2.74,9,10)
  c.flush(root,'东庭')
  return
 }
 // Debris collects on the inner face of the parapet. Alternate crumbled
 // masonry, blocks of low cover and pale grass instead of a continuous hedge.
 function verge(x:number,z:number,stepX:number,stepZ:number,n:number){
  const seed=rng(843+Math.round(x*13+z*113))
  for(let j=0;j<n;j++){
   const X=x+stepX*j,Z=z+stepZ*j
   const y=X>-27.5&&X<31.5&&Z>12.15&&Z<35.85?-.193:-.293
   const dx=(seed()-.5)*.4,dz=(seed()-.5)*.4
   c.box(0x454638,X,y+.007,Z,Math.abs(stepX)+.44,.054,Math.abs(stepZ)+.48)
   if(j%5===1)brush(c,X+dx,y,Z+dz,.938)
   else if(j%5===4)c.box(0x6b685c,X+dx,y+.115,Z+dz,.428,.229,.321,seed()*.63)
   else sedge(c,X+dx,y+.027,Z+dz,.752+seed()*.42,j%3!==0)
  }
 }
 verge(-26.792,-17.381,1.162,0,51)
 verge(-27.122,-15.968,0,1.101,45)
 verge(31.787,-16.208,0,1.117,45)
 verge(-26.71,33.101,1.101,0,24)
 verge(5.942,33.101,1.101,0,24)
 parapet(c,2.331,-18.071,60.748,0,1.943)
 parapet(c,-27.967,7.988,52.202,side,1.789)
 parapet(c,32.62,7.988,52.202,side,1.789)
 parapet(c,-14.191,33.948,27.566,0,1.258)
 parapet(c,18.625,33.948,27.992,0,1.258)
 garden(-10.782,-9.729,5.816,14.12,26)
 garden(-20.113,-8.312,12.244,17.11,27)
 garden(-20.378,7.739,9.221,12.52,21)
 c.flush(root,'西庭')
 garden(12.533,-8.661,6.556,14.725,21)
 garden(23.261,-8.79,10.361,15.536,26)
 c.flush(root,'东庭')
 garden(-25.834,23.711,.586,10.426,8)
 c.flush(root,'弓场外庭')
 garden(30.873,8.833,.967,15.998,8)
 garden(24.857,25.455,7.533,13.524,16)
 c.flush(root,'庭垣与内庭植被')
 // Shallow spillway beyond the workshop. Low stone lips mask its ends.
 c.box(0x334744,2,-.302,-23.082,94,.13,6.971)
 c.box(0x68665b,2,-.174,-19.466,94,.232,.427)
 c.box(0x68665b,2,-.174,-26.551,94,.232,.427)
 for(let i=0;i<233;i++){
  const x=c.rnd()*64-30
  c.box(i%3?0x475754:0x717973,x,-.22,-26+c.rnd()*6,.349+c.rnd()*1.499,.026,.118)
  c.box(i%2?0x68665b:0x77786d,x,-.171,i%2?-19.453:-26.565,.467+c.rnd()*.397,.311,.524,c.rnd()*.576)
 }
 garden(1,-31.419,60,8.22,54)
 c.flush(root,'北溪')
 garden(-14,37.406,26,6.341,25)
 garden(20.64,38.821,28,7.41,24)
 c.box(0x8a785e,2.27,-.246,54.669,5.375,.164,39.942)
 c.flush(root,'南门外道')
}
// Lock the sensor width. The effective vertical FoV changes with viewport aspect.
export function interiorShot(name:string,x:number,z:number,y=.091,distance=22):Shot{
 const width=distance*45/114.17237
 return {name,at:[x,1+y,z],width,pitch:55,yaw:0,distance,lockWidth:true,
  fov:MathUtils.radToDeg(2*Math.atan(width/(2*distance*9/16)))}
}
const followEnd:P=[1.781,-6.984],dx=followEnd[0]-r.spawn[0],dz=followEnd[1]-r.spawn[1]
const length=Math.hypot(dx,dz),runUp=3.6/25,brake=3.6/35
const travelTime=length/3.6+(runUp+brake)/2
// Integral of a trapezoidal speed profile. When damped, use the analytic
// critically damped response so scrubbing needs no state from preceding frames.
function progress(t:number,damped=false){
 function ramp(t:number){
  if(t<=0)return 0
  if(!damped)return .5*t*t
  const tau=.15/2
  return .5*(t*t-4*tau*t+6*tau*tau-(6*tau*tau+2*tau*t)*Math.exp(-t/tau))
 }
 return MathUtils.clamp((25*(ramp(t)-ramp(t-runUp))-35*(ramp(t-travelTime+brake)-ramp(t-travelTime)))/length,0,1)
}
const start=.65,pan=start+travelTime+.48,hold=1.55,end=pan+.5+hold+.6
function dolly(t:number){
 const u=progress(t-start,true)
 const a=MathUtils.smoothstep(t,pan,pan+.5)-MathUtils.smoothstep(t,end-.6,end)
 return interiorShot('巡监 · 工坊启门',
  MathUtils.lerp(r.spawn[0]+dx*u,r.shopFocus[0],a),
  MathUtils.lerp(r.spawn[1]+dz*u,r.shopFocus[1],a),MathUtils.lerp(.091,.97,a),22-2*a)
}
function cast(root:G,actor:Actor){
 const at=(role:Parameters<Actor>[1],pt:P,yaw:number,y=.061)=>{
  const figure=actor(root,role,pt[0],y,pt[1],yaw)
  // Only this display group is scaled. Scene world units and source GLB stay unchanged.
  figure.scale.setScalar(2.01077/1.726)
  return figure
 }
 at('elder',r.scribe,1.316)
 at('guard',r.recordSeat,-.319,.064)
 at('guard',[.681,19.009],.877)
 at('prisoner',r.holding1,-1.969,.079)
 at('prisoner',r.holding2,-.531,.079)
 at('prisoner',r.inmate1,.959,.049)
 at('prisoner',r.inmate4,-.998,.049)
 at('prisoner',r.inmate5,.982,.049)
 at('guard',r.judge,1.443,.114)
 at('prisoner',r.accused,-1.476,.114)
 at('worker',[.631,-12.968],-.019,.092)
 at('worker',[2.857,-9.672],2.959,.092)
 at('worker',r.herb,1.213,.045)
 at('archer',r.archer1,-3.094,.135)
 at('captain',r.sensei2,2.353,.094)
 at('worker',[10.613,26.125],2.631,.052)
 return at('hero',r.spawn,-1.159,.09098)
}
export const interior:Builder=(root,actor)=>{
 baked(root,'前厅 · 放免与画押',reception)
 baked(root,'羁押室',holding)
 baked(root,'奉行间与暂存牢房',office)
 baked(root,'一至六号监舍',jail)
 baked(root,'双审间与候放席',tribunal)
 baked(root,'改造工坊',workshop)
 baked(root,'道场',dojo)
 baked(root,'弓场',range)
 baked(root,'医馆',clinic)
 const stableBay=baked(root,'马厩',stable)
 const poseHorses=stableHorses(stableBay)
 yard(root)
 nameplates(root)
 const hero=cast(root,actor)
 // Two short lattice leaves slide into the timber reveals of the workshop.
 const gates=[-1,1].map(s=>{
  const h=baked(root,'工坊格扉',g=>screen(g,0,0,.936,1.596,0,true))
  h.position.set(r.shopDoor[0]+s*.476,.085,r.shopDoor[1])
  return h
 })
 const open=(u:number)=>gates.forEach((g,j)=>g.position.x=r.shopDoor[0]+(j?1:-1)*(.476+u*.938))
 const shots:Shot[]=[
  interiorShot('前厅 · 画押放免',...r.spawn,.09098),
  interiorShot('南门 · 番所',...r.gateTalk,-.042),
  interiorShot('羁押 · 提人',r.fetch[0],r.fetch[1]-.512,.084),
  interiorShot('奉行间 · 暂存牢房',13.624,19.335,.081),
  interiorShot('监舍 · 六牢',1.776,6.423,.064),
  interiorShot('一审 · 候放',...r.courtDrop,.074),
  interiorShot('二审 · 门闩',...r.courtDrop2,.074),
  interiorShot('工坊 · 近景',...r.shopFocus,.97,20),
  interiorShot('道场',-8.551,7.374,.089),
  interiorShot('弓场',-14.069,22.872,.035),
  interiorShot('马厩',9.15,28.286,.019),
  interiorShot('医馆',22.989,7.84,.04),
  {name:'奉行所 · 总览',at:[2,0,7.4],width:36,pitch:55,yaw:0}
 ]
 function select(i:number){
  open(i===7||i===12?1:0)
  poseHorses(0)
  const [x,y,z]=shots[i].at
  if(i===7)hero.position.set(1.648,.102,-11.99)
  else if(i===12)hero.position.set(r.spawn[0],.09098,r.spawn[1])
  else hero.position.set(x,y-1,z)
  hero.rotation.y=[-1.159,.213,.149,-.241,-.769,-.179,.187,.712,.459,-2.971,.551,-.985,-1.159][i]
  hero.userData.motion='idle'
 }
 return {shots,select,duration:end+.63,shadow:17,sky:0x849c9a,
  frame(t){
   open(MathUtils.smoothstep(t,pan+.105,pan+.695))
   poseHorses(t)
   const u=progress(t-start)
   hero.position.set(r.spawn[0]+dx*u,.09098,r.spawn[1]+dz*u)
   hero.rotation.y=MathUtils.lerp(-1.159,Math.atan2(dx,dz),MathUtils.smoothstep(t,start-.113,start))
   hero.userData.motion=t>=start&&t<start+travelTime?'walk':'idle'
   return dolly(t)
  }}
}

// Fixtures of the magistracy. Forked poles and side hooks share a timber
// rack, while the paired sword stand is reserved for the confiscation desk.
function arrestRack(p:G,x:number,z:number,yaw=0,scale=1){
 const g=group(p,x,.057,z,yaw); g.scale.setScalar(scale)
 b(g,cedar,0,.104,0,1.585,.213,.512)
 b(g,charcoal,0,.237,0,1.677,.088,.514)
 for(const s of [-1,1])b(g,cedar,s*.701,.741,-.153,.117,1.155,.14)
 for(const j of [-1,0,1]){
  const u=.462*j
  col(g,amber,u,1.161,0,.041,1.982,.057,8)
  col(g,iron,u,1.998,0,.068,.383,.068,8)
  col(g,red,u,1.772,0,.049,.191,.056,8)
  if(j===0){
   b(g,iron,u,2.16,0,.359,.078,.079)
   for(const s of [-1,1])b(g,iron,u+s*.186,2.266,0,.062,.263,.073).rotation.z=-s*.253
  }else if(j<0){
   for(let k=0;k<3;k++)b(g,iron,u,2.101+k*.129,0,.321,.047,.071).rotation.z=-.229
  }else{
   b(g,iron,u-.085,2.215,0,.231,.078,.064)
   b(g,iron,u-.19,2.118,0,.044,.239,.066)
  }
 }
 b(g,chestnut,0,1.226,.104,1.583,.153,.136)
 for(const s of [-1,1])b(g,brass,s*.681,1.226,.18,.076,.076,.023)
}
function swordRack(p:G,x:number,z:number,yaw=0){
 const g=group(p,x,.041,z,yaw)
 b(g,ink,0,.077,0,1.94,.155,.521)
 for(const s of [-1,1]){
  b(g,cedar,s*.557,.559,0,.094,1.067,.19)
  b(g,brass,s*.557,1.111,0,.104,.061,.201)
 }
 for(let j=0;j<3;j++){
  const y=.368+j*.307
  b(g,indigo,-.253,y,.138,1.352,.114,.126)
  b(g,red,.672,y,.138,.494,.107,.092)
  b(g,gold,.425,y,.138,.064,.256,.204)
  for(let k=0;k<3;k++)b(g,iron,.547+k*.127,y,.138,.04,.118,.096).rotation.z=.391
 }
}
function notice(p:G,x:number,z:number,yaw=0){
 const q=group(p,x,0,z,yaw)
 for(const s of [-1,1])post(q,s*.96,0,1.879)
 b(q,cedar,0,1.213,0,1.933,1.179,.145)
 b(q,amber,0,1.217,.084,1.754,1.005,.05)
 for(let j=-1;j<=1;j++){
  const page=group(q,j*.529,1.206,.117)
  page.rotation.z=.087*j
  b(page,ivory,0,0,0,.444,.797,.039)
  for(let i=0;i<4;i++)b(page,ink,-.143+i*.091,.063,.022,.025,.511-i%2*.1,.011)
  b(page,red,-.09,-.282,.025,.12,.111,.017)
 }
 b(q,iron,0,1.89,0,2.284,.121,.383)
}
function scrolls(g:G,x:number,y:number,z:number,yaw=0){
 const p=group(g,x,y,z,yaw)
 b(p,cedar,0,.122,0,.823,.216,.634)
 for(const s of [-1,1])b(p,iron,s*.285,.131,0,.09,.238,.665)
 for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
  const u=i*.211,v=.312+j*.202
  col(p,linen,u,v,0,.101,.64,.101,9).rotation.x=side
  col(p,red,u,v,0,.11,.082,.11,9).rotation.x=side
  col(p,chestnut,u,v,.318,.044,.067,.044,8).rotation.x=side
 }
}
function heavyLock(g:G,x:number,y:number,z:number,size=1){
 const p=group(g,x,y,z);p.scale.setScalar(size)
 p.rotation.x=-.639
 b(p,iron,0,.156,.087,.297,.089,.141)
 for(const s of [-1,1])b(p,iron,s*.117,.087,.085,.067,.176,.14)
 b(p,brass,0,-.124,.102,.456,.315,.221)
 b(p,gold,0,-.057,.222,.356,.061,.018)
 b(p,ink,0,-.149,.223,.076,.142,.022)
}
function stocks(g:G,x:number,z:number,yaw=0){
 const p=group(g,x,.089,z,yaw)
 for(const s of [-1,1]){
  b(p,charcoal,s*.492,.366,0,.123,.714,.177)
  b(p,cedar,0,.423+s*.133,0,1.191,.236,.161)
  b(p,iron,s*.492,.682,0,.171,.106,.193)
  plate(p,iron,.248*s,.425,.077,.14)
  plate(p,ink,.248*s,.425,.099,.081)
 }
 b(p,brass,0,.432,.105,.116,.166,.058)
}
// Real plates in the scene, not a HUD layer. Backings are part of the room
// mesh for visibility checks. The text atlas uses the local UI typeface.
function nameplates(root:G){
 const signs:[string,number,number,number,number,number][]=[
  ['奉行所',2.27,3.048,26.284,2.537,.733],
  ['缉捕',-.267,1.991,17.86,1.47,.503],
  ['放免',-.708,2.152,11.521,1.461,.641],
  ['画押',4.441,2.184,11.53,1.638,.646],
  ['改衣',6.46,2.025,11.529,1.651,.608],
  ['羁押室',r.bars[0],2.282,17.677,2.291,.689],
  ['奉行间',13.58,2.41,17.575,2.104,.626],
  ['暂存牢房',17.25,2.276,17.59,2.77,.631],
  ['一审间',r.court[0],2.421,-7.372,2.029,.631],
  ['二审间',r.court2[0],2.421,-7.362,2.029,.631],
  ['工坊',r.shopDoor[0],2.38,-7.427,1.82,.589],
  ['道场',-8.923,2.337,1.01,2.122,.667],
  ['弓场',-13.625,2.721,17.21,1.862,.633],
  ['医馆',23.829,2.339,5.987,2.11,.687],
  ['马厩',11.84,2.362,23.511,1.984,.637]
 ]
 const canvas=typeof document==='undefined'?null:document.createElement('canvas')
 const texts:number[]=[],uv:number[]=[]
 if(canvas){canvas.width=512;canvas.height=signs.length*144}
 const ctx=canvas?.getContext('2d')
 baked(root,'职司匾额',g=>signs.forEach(([label,x,y,z,w,h],i)=>{
  const f=group(g,x,y,z);f.rotation.x=-.946
  b(f,charcoal,0,0,0,w,h,.128)
  b(f,brass,0,0,.067,w-.062,h-.061,.024)
  b(f,label==='缉捕'?0x75372e:indigo,0,0,.088,w-.117,h-.117,.036)
  for(const s of [-1,1])plate(f,brass,s*(w/2-.127),0,.114,.033)
  if(!ctx)return
  const line=i*144
  const pitch=label.length===4?121:label.length===3?153:204
  ctx.font='bold '+Math.min(126,pitch)+'px "West Gate Kai",KaiTi,STKaiti,SimSun,serif'
  ctx.fillStyle='#ffe4a0'
  ctx.textAlign='center';ctx.textBaseline='middle'
  Array.from(label).forEach((ch,k)=>ctx.fillText(ch,256+(k-(label.length-1)/2)*pitch,line+78))
  f.updateMatrix()
  for(const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
   const point=new Vector3((u-.5)*(w-.262),(v-.5)*(h-.154),.115).applyMatrix4(f.matrix)
   texts.push(...point.toArray());uv.push(u,1-(i+1-v)/signs.length)
  }
 }))
 if(!canvas||!ctx)return
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(texts,3))
 geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace
 const mesh=new Mesh(geo,new MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 mesh.name='匾额题字'
 root.add(mesh)
}

// Live service rooms use these same metre-scale, local-space fixtures.
export const interiorKit={iron,ink,charcoal,cedar,chestnut,oak,amber,brass,gold,ivory,linen,blue,indigo,red,coral,teal,jade,b,boards,stoneFloor,rug,tatami,post,wall,lantern,screen,books,desk,writing,archive,pail,bamboo,cushion,crest,arrestRack,swordRack,notice,scrolls,heavyLock,stocks,supply,target,brush,sedge,drift}
