import {Carpenter,beam,wood,cedar,red,blue,gold,ink,paper,pi,sides} from '../engine/edo-scenes/joinery'

// Local +Z is the working face of each structure. The deployment view looks
// diagonally up the road, so reserve the west bank for readable silhouettes.
const rope=0xc09b61,straw=0xd2a95f,iron=0x45434a,ash=0x655753,clay=0x945c3e
const rocks=[0x786f65,0x888074,0x686463,0x9b8972]
type Site=Carpenter

function stones(b:Site,x:number,z:number,count:number,size:number,spacing=size*.91){
 for(let i=0;i<count;i++){
  const d=size*(.41+.59*b.rnd())
  b.ball(b.pick(rocks),x+b.rnd()*.62-.3,d*.27,z+(i-count*.5)*spacing,d*.85,d*.69,d,true)
 }
}
function timber(b:Site,x:number,z:number,yaw:number,rows=3){
 b.at(x,0,z,yaw,()=>{
  for(const s of sides)b.box(beam,0,.1,s*1.11,1.96,.2,.26)
  for(let j=0;j<rows;j++)for(let i=0;i<rows-j;i++){
   const u=(i-(rows-j-1)/2)*.51,y=.46+.445*j,d=1.55+.24*b.rnd()
   b.bar(i%2?wood:beam,[u,y,-d],[u,y,d],.251)
   b.bar(0xd3aa72,[u,y,d],[u,y,d+.031],.205)
  }
  for(const s of sides)for(const k of sides)b.rod(wood,.26*rows*s,.39,k*1.22,.074,.78)
 })
}
function strawBales(b:Site,x:number,z:number,yaw=0){
 b.at(x,0,z,yaw,()=>{
  for(const [u,y] of [[-.44,.42],[.44,.42],[0,1.13]]){
   b.bar(straw,[u,y,-.63],[u,y,.63],.421)
   for(const v of [-.42,.42])b.bar(0x826441,[u,y,v-.046],[u,y,v+.046],.434)
   b.bar(0xb48743,[u,y,.63],[u,y,.68],.24)
   b.bar(0xe3bf70,[u,y,.683],[u,y,.702],.155)
  }
 })
}
// Spoked wooden wheel in the XY plane. Cart wheels use a quarter turn.
function wheel(b:Site,x:number,y:number,z:number,r:number,yaw=0){
 b.at(x,y,z,yaw,()=>{
  const point=(a:number):[number,number,number]=>[Math.sin(a),Math.cos(a),0]
  for(let i=0;i<16;i++){
   b.bar(beam,point(i*pi/8),point((i+1)*pi/8),.114,true)
   if(i%2===0)b.bar(cedar,[0,0,0],point(i*pi/8),.074,true)
  }
  b.bar(wood,[0,0,-.18],[0,0,.18],.217)
  b.bar(ink,[0,0,.179],[0,0,.23],.119)
 },r)
}
function prisonWagon(b:Site,x:number,z:number,yaw:number){
 b.at(x,0,z,yaw,()=>{
  b.box(beam,0,.63,0,1.94,.135,.16)
  for(const s of sides){
   wheel(b,s*.91,.64,0,.609,s*pi/2)
   b.box(wood,s*.47,.73,.936,.131,.162,4.32)
  }
  for(let i=-3;i<=3;i++)b.box(i%2?cedar:wood,0,.84,i*.317,1.61,.112,.301)
  const h=1.92
  for(const s of sides){
   b.box(beam,s*.74,.88+h,0,.15,.159,2.27)
   b.box(beam,0,.88+h,s*1.05,1.52,.16,.16)
   for(let k=-3;k<=3;k++)b.box(wood,s*.74,.88+h*.5,k*.35,.094,h,.102)
   for(let k=-2;k<=2;k++)b.box(wood,k*.263,.88+h*.5,s*1.053,.085,h,.093)
  }
  for(let j=-3;j<=3;j++)b.box(ash,0,2.93,j*.38,1.99,.136,.364)
  for(const s of sides)b.box(ink,s*.63,3.04,0,.114,.111,2.57)
  b.box(iron,0,1.71,1.11,1.54,.147,.085)
  b.box(gold,.22,1.58,1.175,.19,.214,.105)
 },.96)
}
function rack(b:Site,x:number,z:number,yaw:number,n=5){
 b.at(x,0,z,yaw,()=>{
  for(const s of sides){
   b.box(beam,s*1.15,.91,0,.154,1.8,.154)
   b.box(wood,s*1.15,.105,0,.19,.21,1)
  }
  for(const y of [.28,1.45])b.box(wood,0,y,0,2.54,.17,.146)
  for(let j=0;j<n;j++){
   const u=(j-(n-1)/2)*.391,h=2.47+.29*(j%2)
   b.bar(beam,[u,.04,.51],[u,h,-.06],.05)
   b.rod(red,u,h-.1,-.043,.076,.235)
   b.ball(0xabb0aa,u,h+.27,-.123,.084,.335,.063)
  }
 })
}
function basket(b:Site,x:number,z:number,r=.56){
 b.rod(0x86643f,x,.45,z,r,.89)
 for(let n=0;n<4;n++)b.rod(rope,x,.12+n*.24,z,r+.02,.053)
 for(let n=0;n<9;n++)b.rod(wood,x+r*Math.cos(n*.698),.49,z+r*Math.sin(n*.698),.032,1)
 for(let j=0;j<5;j++)b.ball(b.pick(rocks),x+.54*r*Math.cos(j*1.256),.9,z+.54*r*Math.sin(j*1.256),.29,.21,.26)
}
function raisedBank(b:Site,x:number,z:number,width:number,height:number,depth:number){
 b.ball(0x775849,x,0,z,width,height,depth,true)
 b.ball(0x70743d,x,height*.43,z,width*.97,height*.63,depth*.97,true)
}
function fallenRails(b:Site,x:number,z:number,yaw:number){
 b.at(x,0,z,yaw,()=>{
  for(const s of sides){
   b.bar(beam,[s*1.74,.05,0],[s*1.64,s===1?.36:1.27,.32],.167,true)
   b.bar(wood,[-1.76,.88+.31*s,.14],[.31,.19,.39+s*.22],.123,true)
   b.box(cedar,1.04,.119,s*.37,1.68,.153,.12,-.43*s)
  }
 })
}
function channel(b:Site,x:number,depth:number,dry=false){
 // Carry the riverbed and its trickle all the way to the terrain edges.
 // The wider deployment lens can see upstream beyond the stand of trees.
 b.box(dry?0x897760:0x41696b,x,.023,0,depth,.046,68)
 if(dry)b.box(0x597572,x-.42,.058,0,depth*.36,.037,68)
 for(let i=0;i<24;i++){
  const u=x+(b.rnd()-.5)*(dry?.96:depth*.79)-(dry?.42:0)
  b.box(i%2?0x819a88:0x6a8c86,u,.091,-17+b.rnd()*28,.065,.017,.24+b.rnd()*.81,.08)
 }
 for(const s of sides)stones(b,x+depth*.5*s,-6,43,.692,.818)
}
function winch(b:Site,x:number,z:number,yaw:number){
 b.at(x,0,z,yaw,()=>{
  for(const s of sides){
   for(const t of sides)b.bar(wood,[s*1.3,0,t*.98],[s*1.26,3.62,0],.184,true)
   b.box(cedar,s*1.31,1.19,0,.15,.187,1.72)
  }
  b.bar(beam,[-1.67,3.49,0],[1.67,3.49,0],.17)
  for(let n=0;n<5;n++)b.bar(rope,[n*.1-.251,3.49,0],[n*.1-.161,3.49,0],.239)
  b.rod(rope,0,2.64,.21,.039,1.83)
  b.box(beam,0,1.51,.21,1.43,.47,.84)
  for(const s of sides)b.bar(rope,[s*.61,1.51,.23],[0,2.03,.21],.043)
  b.box(cedar,0,1.678,.21,1.46,.074,.88)
  wheel(b,1.72,3.49,0,.548,pi/2)
 })
}

function cutMeadow(b:Site){
 // A slice of green turf left above the freshly dug red bank.
 for(let j=0;j<4;j++){
  const x=-10.5-j*1.03,z=-7+j*1.9
  b.box(0x86583b,x,.27,z,3.3,.59,5.3)
  b.box(0x798345,x,.629,z,3.28,.18,5.26)
  for(let t=0;t<7;t++)b.rice(x+b.rnd()*2.6-1.3,z+b.rnd()*4-2,.82,.76,.71)
 }
 for(let i=0;i<6;i++){
  const z=-7.42+i*1.61,x=-8.02+.37*b.rnd()
  b.ball(i%2?clay:0x76523a,x,.08,z,1.05,.37+.53*b.rnd(),1.38)
 }
 for(const s of sides)b.box(0x795539,-6.25+s*.88,.023,-.9,.117,.048,8.5,-.035)
 // The iron bow cart is a moving combatant. Its worksite holds only spoil and tools.
 basket(b,-6.17,-5.47,.49)
 basket(b,-5.82,-6.52,.41)
 stones(b,-6.26,-4.19,5,.41)
 b.bar(cedar,[-5.83,.21,-4.12],[-6.39,1.81,-4.41],.064)
 b.bar(iron,[-6.45,1.79,-4.94],[-6.34,1.79,-3.95],.087)
 b.bar(wood,[-6.54,.21,-3.89],[-6.37,1.67,-4.64],.067)
 b.box(iron,-6.53,.25,-3.89,.42,.48,.08,-.27,.25,-.28)
 fallenRails(b,-6.58,1.35,1.51)
 strawBales(b,6.24,3.83,-.44)
 b.tub(5.71,.03,5.31,.371)
 b.banner(-5.96,-8.35,.69,0x9b4529,.84)
 b.tree(-3.2,-13.95,1.18,2)
 b.tree(-11.61,-10.2,1.4)
 b.tree(8.9,-4.8,.9)
 for(let i=0;i<7;i++)b.rice(5.75+(i%2),6.38+i*.65,.86,.67,.01)
}
function mountain(b:Site){
 for(let k=0;k<7;k++){
  const x=-8.7-.44*Math.sin(k),z=-11+k*1.78,h=1.87+1.43*Math.cos(k*.69)
  b.ball(b.pick(rocks),x,.4,z,2.19,h,1.76,true)
  if(k<4)b.tree(x-.28,z,.85+.28*b.rnd(),4,h*.77)
 }
 for(let i=0;i<6;i++)b.box(0x8d8880,-6.03,.1+i*.18,-1.2-i*.575,1.88,.23,.68,.025)
 for(const s of sides){
  const z=-5.74+s*1.02,x=-5.76
  b.rod(0x716d64,x,.85,z,.27,1.7)
  b.box(0x958f80,x,1.7,z,.85,.17,.85)
  b.box(0xe1b975,x,2.02,z,.57,.59,.57)
  for(let i=0;i<3;i++)b.box(0x595657,x,2.35+i*.125,z,1.07-i*.26,.153,1.07-i*.26)
  b.ball(0x706861,x,2.843,z,.172,.245)
 }
 b.tree(-9.07,2.4,1.02,1)
 b.tree(-3.7,-14.24,1.21)
 for(let j=0;j<4;j++)raisedBank(b,7.54,-8.2+2.11*j,1.795,1.23,1.795)
 stones(b,6.33,3.73,12,.72)
 b.tree(7.64,-5.98,.98,4,.92)
 stones(b,-6.16,4.16,8,.67)
}
function forge(b:Site){
 b.at(-8.64,0,-5.68,1.23,()=>{
  b.box(ash,0,.16,0,6.29,.32,3.96)
  b.box(beam,0,1.56,-1.77,5.98,2.8,.18)
  for(const s of sides)for(const t of sides)b.box(wood,2.82*s,1.62,1.72*t,.27,3.3,.27)
  b.box(cedar,0,2.92,1.72,6.32,.247,.31)
  b.roof(7.08,4.49,3.26,1.03,3)
  for(const [u,h] of [[-1.48,5.91],[.885,4.91]]){
   b.box(ash,u,h*.5,-.16,1.14,h,1.05)
   for(const y of [h-.62,h-.09])b.box(iron,u,y,-.16,1.32,.157,1.227)
   b.box(0x29282a,u,h+.011,-.16,.88,.053,.78)
   b.box(0x443b39,u,.95,.63,1.65,1.39,.86)
   b.box(0x261e20,u,.98,1.072,1.11,.757,.05)
   for(let j=0;j<6;j++)b.ball(j%2?0xc45a2f:0x7c3f2b,u-.4+.16*j,.64,1.09,.13,.092,.14)
  }
  b.lantern(2.34,2.18,1.96,.31)
  b.box(0x713a31,1.81,2.59,1.98,1.41,.69,.076)
  b.box(paper,1.82,2.66,2.052,.65,.188,.06,0,.49)
  b.box(paper,1.891,2.49,2.054,.087,.414,.07,0,.49)
 })
 b.at(-6.26,0,-.93,.79,()=>{
  b.rod(wood,0,.32,0,.53,.64)
  b.box(iron,0,.79,0,.78,.32,.52)
  b.box(0x686772,0,1,0,1.31,.154,.541)
  b.bar(cedar,[.17,1.11,0],[.69,.77,.44],.053)
  b.box(ink,.13,1.18,0,.245,.222,.44)
 })
 b.tub(-5.83,0,.4,.63)
 timber(b,6.07,2.17,.091)
 basket(b,5.81,4.72,.51)
 b.at(-1.91,0,-13.41,.08,()=>b.house(5.9,3.83,2.78,2,red))
 b.tree(-7.38,-12.97,1.02,1)
 b.tree(7.66,-4.36,1,3)
 stones(b,-6.48,3.3,8,.77)
}
function smithRoad(b:Site,i:number){
 if(i===0)cutMeadow(b)
 else if(i===1)mountain(b)
 else if(i===2){
  // The hoist and iron straps foreshadow the works beyond the checkpoint.
  winch(b,-7.16,-5.42,.37)
  timber(b,-6.39,-1.49,-.09)
  rack(b,-5.94,-8.28,1.44,4)
  b.banner(-6.18,-3.63,.52,red,.74)
  b.banner(5.53,-3.48,-.49,red,.71)
  b.tree(-9.51,-5.96,1.32,4)
  b.tree(-4.62,-12.6,1.29,3)
  b.at(.55,0,-14,0,()=>b.house(5.2,3.91,3.1,3,blue))
  fallenRails(b,5.97,3.27,-1.39)
  basket(b,5.78,.52)
  b.tub(-5.94,0,3.02,.454)
  b.tub(-6.03,0,1.87,.53)
  b.tub(-6.91,0,2.3,.42)
 }else forge(b)
}
function riverWorks(b:Site,i:number){
 if(i===1){
  channel(b,-11.05,4.34)
  fallenRails(b,-6.04,-1.87,1.37)
  fallenRails(b,-6.2,2.13,1.85)
  b.tree(-8.37,-6.93,.86,2)
  for(let j=0;j<3;j++)raisedBank(b,-6.41+j*2.89,-13.07,2.149,.86,2.149)
  b.tree(-3.49,-13.4,1.11,0,.77)
  strawBales(b,-6.61,5.56,.13)
  b.fence([5.45,0,-6],[6.09,0,-1],3,.98)
  b.tub(5.97,0,.44,.48)
  timber(b,6.41,3.91,.235,2)
 }else if(i===2){
  channel(b,-10.2,3.85)
  for(let j=0;j<3;j++){
   const x=-6.53-j*2
   for(const s of sides)b.rod(beam,x,1.01,-5.12+s*1.32,.18,2.02)
   for(let k=0;k<4;k++)b.box(k%2?cedar:wood,x-.25+k*.5,1.73,-5.12,.481,.16,3.1)
   if(j)for(const s of sides)b.bar(wood,[x,.2,-5.12+s*1.45],[x+2,1.62,-5.12+s*1.45],.144,true)
  }
  b.at(-8.1,1.81,-5.1,.01,()=>winch(b,0,0,0))
  b.tree(-4.01,-12.6,1,1)
  timber(b,-6.57,-.89,.17)
  basket(b,-5.76,1.61)
  basket(b,-6.74,2.39)
  strawBales(b,6.03,4.41)
  fallenRails(b,6.31,-1.2,1.315)
 }else{
  b.at(-3.88,0,-13.37,.05,()=>b.house(8.6,4.26,3.56,1,blue,true))
  prisonWagon(b,-6.82,-4.82,.203)
  b.banner(-6.02,-7.33,.56,red,.96)
  b.tree(-9.75,-6.48,1.12,1)
  b.tree(8.86,-4.71,.94,0)
  b.tub(-6.03,0,.176,.58)
  strawBales(b,-6.92,2.4,.43)
  timber(b,6.14,2.07,-.11)
  basket(b,5.85,5.54)
 }
}

function mill(b:Site){
 channel(b,-8.87,3.18,true)
 // Dry wheel with paddles over a narrow trickle, and the raised trough.
 b.at(-8.33,0,-4.73,1.04,()=>{
  for(const s of sides){
   wheel(b,0,2.12,s*.37,1.94,s<0?pi:0)
   for(const t of sides)b.bar(wood,[t*1.2,0,s*.92],[0,2.14,s*.92],.224,true)
  }
  b.bar(beam,[0,2.1,-1.28],[0,2.1,1.28],.21)
  for(let i=0;i<16;i++){
   const a=i*pi/8
   b.box(i%2?cedar:wood,1.97*Math.sin(a),2.12+1.97*Math.cos(a),0,.28,.192,.93,0,-a)
  }
 })
 for(const s of sides)b.box(wood,-8.33+s*.49,4.49,-10.26,.124,.56,7.74)
 b.box(cedar,-8.33,4.24,-10.26,1,.16,7.74)
 for(let k=0;k<3;k++){
  const z=-7.63-k*2.84
  for(const s of sides)b.box(beam,-8.33+s*.43,2.07,z,.212,4.14,.21)
  b.box(wood,-8.33,4.08,z,1.44,.16,.26)
 }
 b.tree(-5,-13.82,1.07,1)
 b.tree(-7.91,3.69,1.05,3)
 b.tub(-5.87,0,-.4,.62)
 basket(b,-6.37,.815)
 timber(b,6.3,2.65,.089)
}
function stockade(b:Site,x:number,z:number,yaw:number,n:number,h:number){
 b.at(x,0,z,yaw,()=>{
  for(let k=0;k<n;k++){
   const u=(k-(n-1)*.5)*.354,v=h+.3*b.rnd()
   b.rod(k%2?beam:wood,u,v*.5,0,.174,v)
   b.rod(cedar,u,v+.157,0,.176,.32,true)
  }
  for(const y of [.34,h-.34])b.box(wood,0,y,.183,n*.37,.134,.136)
 })
}
function silverRiver(b:Site,i:number){
 if(i===1){
  channel(b,-9.96,4.73,true)
  b.tree(-7.58,-7.56,1.08,3)
  b.tree(-2.9,-13.9,1.05,2)
  // An empty village skiff rests on a dry shingle bed.
  b.at(-7.86,0,-1.91,-.16,()=>{
   for(let k=-5;k<=5;k++){
    const w=1.82-.056*k*k
    b.box(wood,0,.15,.43*k,w,.242,.446)
    for(const s of sides)b.box(cedar,s*w*.48,.435,.43*k,.132,.412,.546,-s*k*.13)
    if(k%3===0)b.box(beam,0,.49,.43*k,w,.163,.23)
   }
   b.bar(cedar,[-.5,.626,-1.98],[.63,.622,1.84],.062)
  })
  b.tub(-5.97,0,2.33,.56)
  b.tub(-6.96,0,2.86,.45)
  b.banner(-6.22,-4.87,.34,0x437277,.74)
  stones(b,6.57,1.61,14,.83)
  for(let n=0;n<7;n++)b.rice(6.86,1.43+n*.81,.66,.63,.02,true)
 }else if(i===2)mill(b)
 else if(i===3){
  channel(b,-9.91,4.36)
  // Crib dam held with paired piles and stone-filled baskets.
  for(let j=0;j<5;j++){
   const x=-6.32-j*1.19
   for(const s of sides)b.rod(beam,x,1.31,-5.14+s*1.19,.182,2.62)
   basket(b,x,-5.14,.586)
   basket(b,x,-3.13,.55)
  }
  for(let j=0;j<4;j++)for(const s of sides)b.bar(j%2?wood:cedar,[-11.75,j*.447+.262,-5.14+s*.91],[-5.56,j*.447+.262,-5.14+s*.91],.221)
  b.banner(-6.58,-1.77,.57,0x8a3931,.88)
  b.tree(-3.45,-13.91,1.13,4)
  b.tree(-5.57,-12.31,1.11,4)
  basket(b,5.8,4.27)
  basket(b,6.46,3.31)
  timber(b,-6.48,1.72,-.12,2)
 }else{
  b.at(-9.5,0,-5.64,1.42,()=>b.house(8.96,4.02,2.95,3,0x82332d))
  b.at(-1.76,0,-13.48,-.06,()=>b.house(6.84,3.86,2.72,3,blue,false,false))
  b.banner(-5.94,-3.42,.31,red,.82)
  rack(b,-6.02,-.66,1.43)
  stockade(b,6.07,-3.57,-1.53,12,1.85)
  basket(b,5.93,2.81)
  basket(b,6.32,4.13)
  // The requisitioned barracks still have a work table with a dam plan.
  b.at(-6.42,0,2.41,1.46,()=>{
   for(const s of sides)for(const t of sides)b.box(beam,s*1.06,.41,t*.49,.188,.82,.174)
   b.box(wood,0,.872,0,2.7,.155,1.27)
   b.box(paper,0,.967,0,1.344,.026,1,.08)
   for(const s of sides)b.rod(iron,.533*s,1.05,.34,.1,.168)
   b.box(blue,-.998,1,0,.4,.138,.68,-.19)
  })
 }
}
function target(b:Site,x:number,z:number,yaw:number,hit=false){
 b.at(x,0,z,yaw,()=>{
  for(const s of sides)b.bar(beam,[s*.69,0,0],[s*.32,2.29,0],.147,true)
  b.bar(wood,[0,0,-.801],[0,2.14,0],.142,true)
  for(const [i,c] of [rope,paper,ink,paper,red].entries()){
   const front=.13+i*.044
   b.bar(c,[0,1.58,front],[0,1.58,front+.046],[.82,.743,.562,.371,.2][i])
  }
  if(hit)for(const s of sides){
   b.bar(beam,[s*.216,1.636,.36],[s*.32,1.771,1.092],.026)
   b.box(paper,s*.32,1.768,1.01,.05,.105,.177)
  }
 })
}
function watchtower(b:Site){
 b.at(-7.908,0,-6.5,.28,()=>{
  for(const s of sides)for(const k of sides){
   b.box(beam,1.49*s,2.78,1.31*k,.248,5.56,.248)
   b.bar(wood,[1.49*s,.24,1.31*k],[-1.49*s,2.96,1.31*k],.136,true)
  }
  b.box(wood,0,3.16,0,3.77,.24,3.48)
  for(const s of sides){
   b.box(red,0,3.86,1.366*s,3.31,.94,.109)
   b.box(wood,1.53*s,3.86,0,.123,.94,2.66)
   b.box(cedar,0,4.34,1.37*s,3.58,.149,.194)
  }
  b.crest(0,3.88,1.474,.38)
  b.roof(4.55,4.08,5.62,1.28,1)
  for(const s of sides)b.bar(wood,[s*.38,.02,3.11],[s*.38,3.25,1.658],.085,true)
  for(let i=0;i<9;i++)b.box(cedar,0,.31+i*.34,2.98-i*.152,.857,.081,.153)
 })
}
function training(b:Site,i:number){
 if(i===1){
  channel(b,-11.03,3.73,true)
  stockade(b,-7.69,-6.4,1.3,19,2.17)
  stockade(b,-7.62,1.53,1.44,12,1.26)
  stockade(b,-.46,-12.09,0,21,1.57)
  b.tree(-5.38,-14.44,1.12,0)
  b.tree(-9.73,1.34,1.22,1)
  b.banner(-6.4,-1.82,.25,red,.83)
  strawBales(b,-6.07,.05,-.024)
  fallenRails(b,6.1,1.66,-1.49)
  stones(b,6.07,5.77,6,.681)
 }else if(i===2){
  watchtower(b)
  stockade(b,-7.29,.38,1.44,13,1.67)
  b.tree(-3.67,-14.15,1.14,2)
  b.tree(-8.32,4.72,1,4)
  rack(b,6.19,-2.43,-1.52)
  strawBales(b,5.89,1.23,.01)
  b.tub(6.08,0,2.97,.45)
  timber(b,-6.47,4.71,.21,2)
 }else if(i===3){
  for(let j=0;j<3;j++)target(b,-6.81-j*.39,-1.13-j*2.58,.76,j!==1)
  stockade(b,-9.21,-4.17,1.39,23,1.82)
  b.tree(-7.37,-13.66,1.05,1)
  b.tree(-3.82,-13.81,1.09)
  rack(b,-6.15,2.35,1.32,3)
  for(let i=0;i<3;i++)strawBales(b,6.24,-.48+i*2.25,.237)
 }else{
  b.at(-3.04,0,-13.59,0,()=>b.house(9.11,4.29,3.48,0,red,true))
  b.at(-6.85,0,-4.92,.52,()=>{
   // Lacquered signal drum on an oak trestle.
   for(const side of sides){
    for(const f of sides)b.bar(beam,[f*.96,.04,side*.48],[-f*.66,1.69,side*.48],.17,true)
    b.bar(ink,[0,1.97,side*.43],[0,1.97,side*.69],1.014)
    b.bar(paper,[0,1.97,side*.69],[0,1.97,side*.73],.893)
   }
   b.bar(red,[0,1.97,-.51],[0,1.97,.51],1.082)
   for(let j=0;j<12;j++)b.ball(gold,.958*Math.cos(j*pi/6),1.97+.958*Math.sin(j*pi/6),.697,.049)
   b.crest(0,1.97,.756,.61,0x823629)
  })
  b.banner(-6.33,-8.02,.34,blue,1.085)
  b.banner(-6.78,-2.58,.34,blue,.99)
  b.banner(5.54,-4.92,-.49,red,.92)
  rack(b,-6.33,.89,1.45)
  b.tree(-10.1,-3.76,1.22,0)
  for(let j=0;j<3;j++){
   const z=.11+j*2.01
   b.rod(wood,5.84,.786,z,.137,1.572)
   b.rod(straw,5.84,1.16,z,.276,.905)
   for(const y of [.83,1.44])b.rod(beam,5.84,y,z,.283,.059)
  }
 }
}

// Ordinal is the number printed after the district prefix, excluding chests.
export function passSites(b:Carpenter,area:number,ordinal:number,boss:boolean){
 if(area===3)smithRoad(b,boss?3:ordinal)
 if(area===4)riverWorks(b,boss?3:ordinal)
 if(area===5)silverRiver(b,boss?4:ordinal)
 if(area===6)training(b,boss?4:ordinal)
}
