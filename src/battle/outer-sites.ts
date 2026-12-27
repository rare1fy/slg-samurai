import {Carpenter,beam,blue,cedar,gold,ink,paper,pi,red,sides,wood} from '../engine/edo-scenes/joinery'

// The battle lens pushes toward the west verge. Keep the working face of
// each building there, with low silhouettes across the nearer east verge.
const herb=0x3c7260,slate=0x68706c,stone=0x908a7d,straw=0xc39b53,rope=0xcbb281,
 water=0x467775,foam=0x91b2a2,plum=0x702d31,charcoal=0x332e32,brass=0xd1a04b

function eaves(b:Carpenter,w:number,d:number,h:number,tiles:number){
 for(const s of sides)for(const j of sides){
  const x=s*(w*.5-.39),z=j*(d*.5-.38)
  b.box(beam,x,h*.5,z,.18,h,.18)
  b.box(slate,x,.16,z,.32,.32,.32)
  b.box(wood,x,h-.38,z,.34,.18,.32)
 }
 b.box(wood,0,h-.23,d*.5-.38,w-.28,.15,.24)
 b.roof(w,d,h,Math.min(1.31,d*.34),tiles)
}
function rail(b:Carpenter,x:number,z:number,length:number,count:number,h=1,broken=false){
 const a=length/count
 for(let i=0;i<=count;i++){
  const p=z+i*a
  b.bar(beam,[x,0,p],[x,h+.16,p],.086)
  b.rod(cedar,x,h+.17,p,.088,.035)
  for(const y of [.4,.84]){
   b.rod(rope,x,y*h,p,.104,.094)
   if(i===count)continue
   if(broken&&i===1){
    b.bar(wood,[x,y*h,p],[x-.19,.08,p+a*.73],.113,true)
    b.bar(cedar,[x+.16,.07,p+.54],[x+.31,.07,p+a+.36],.098,true)
   }else b.bar(wood,[x,y*h,p],[x,y*h,p+a],.126,true)
  }
 }
}
function trough(b:Carpenter,x:number,z:number,full:boolean){
 b.box(wood,x,.29,z,.86,.4,2.64)
 for(const s of sides){
  b.box(cedar,x+.411*s,.51,z,.105,.22,2.7)
  b.box(cedar,x,.51,z+1.29*s,.86,.22,.12)
  b.box(beam,x,.16,z+s*.96,1.06,.28,.21)
 }
 b.box(full?water:beam,x,.498,z,.72,.022,2.45)
 if(full)b.box(foam,x-.17,.513,z-.43,.043,.009,.69)
}
function plans(b:Carpenter,x:number,z:number,yaw:number,seal=false){
 b.at(x,0,z,yaw,()=>{
  for(const i of sides)for(const j of sides)b.box(beam,.9*i,.34,.46*j,.14,.68,.14)
  b.box(wood,0,.67,0,2.28,.16,1.27)
  b.box(paper,-.24,.769,-.04,1.26,.026,.97)
  for(const i of sides)b.bar(rope,[-.24+i*.68,.809,-.59],[-.24+i*.68,.809,.51],.091)
  if(seal){
   for(let i=0;i<4;i++)b.box(ink,-.13+i*.128,.79,-.098,.029,.01,.48)
   b.box(red,-.606,.8,.23,.25,.016,.22,-.12)
  }else{
   b.box(blue,-.35,.79,0,.113,.011,.93,-.36)
   b.box(blue,-.124,.799,.127,.61,.011,.056,-.22)
   for(const i of sides)b.box(wood,-.37,.816,i*.29,.598,.04,.044,-.04)
  }
  b.box(ink,.805,.794,-.14,.428,.085,.497)
  b.rod(seal?red:ink,.804,.9,.248,.126,.272)
  b.bar(cedar,[.637,.843,-.401],[.912,.904,.233],.031)
 })
}
function bedding(b:Carpenter,x:number,z:number,n:number){
 b.box(0x714e38,x,.068,z,1.24,.12,n*.72)
 for(const s of sides)b.box(cedar,x+s*.629,.135,z,.073,.25,n*.72)
 for(let i=0;i<n;i++){
  const v=z+(i-(n-1)*.5)*.72
  b.scrub(x,v,.873,.83,.132,0xb3dc9e)
  for(const s of sides){
   const h=.49+.23*b.rnd(),u=x+.25*s
   b.bar(herb,[u,.12,v],[u+.046,h,v],.024)
   b.ball(i%3?0xd5b1bd:0xffdf9d,u+.046,h,v,.136,.159,.112,true)
  }
 }
}
function apothecary(b:Carpenter,n:number){
 const rack=()=>{
  for(const s of sides)b.bar(wood,[s*1.76,0,0],[s*1.76,2.39,0],.08)
  for(const h of [1.14,2.167]){
   b.bar(cedar,[-2,h,0],[2,h,0],.085)
   for(let i=-3;i<=3;i++){
    const x=i*.467
    b.rod(rope,x,h-.13,0,.045,.396)
    for(let j=-1;j<=1;j++)b.ball(j?0x6c8242:straw,x+j*.095,h-.523,.024,.132,.297,.166)
    b.rod(rope,x,h-.31,0,.125,.089)
   }
  }
 }
 b.tree(-9.09,-8.1,1.34,4)
 b.tree(-9.42,2.85,.94,n%2?1:0)
 b.tree(7.85,-3.73,.96,4)
 if(n===1){
  // A dispensary converted to a holding room. Timber bars in front of
  // its dark interior remain readable through the short green curtain.
  b.at(-7.38,0,-3.96,1.29,()=>{
   eaves(b,5.21,2.91,2.75,1)
   b.box(charcoal,0,1.26,-.82,4.34,2.51,.39)
   for(let i=-6;i<=6;i++)b.box(wood,.337*i,1.21,.981,.128,2.42,.138)
   for(const y of [.32,1.72])b.box(beam,0,y,1.07,4.47,.16,.13)
   b.box(ink,0,1.24,1.17,.46,.48,.12)
   b.rod(brass,0,1.27,1.27,.093,.21)
   for(let i=-2;i<=2;i++)b.box(herb,.847*i,2.26,1.209,.819,.509,.046)
   b.crest(0,2.26,1.26,.215)
  })
  rail(b,-5.71,-1.41,6.5,4,1.32)
  b.at(-6.85,0,1.11,1.19,rack,.78)
  bedding(b,5.97,2.36,7)
  b.fence([-5.75,0,-10.1],[5.7,0,-10.1],8,1.46,beam)
 }else if(n===2){
  b.at(-7.43,0,-4.49,1.25,rack,1.1)
  bedding(b,-5.9,-3.01,9)
  bedding(b,-7.73,1.16,9)
  bedding(b,-5.9,3.72,7)
  b.at(-2.13,0,-13.51,.06,()=>b.house(6.62,4.06,3.14,1,herb))
  for(let i=0;i<4;i++)b.tub(5.62+i%2*.72,0,i*.872,.334)
  b.at(6.48,0,6.05,-1.4,rack,.59)
 }else if(n===3){
  // A covered stone well and its windlass.
  b.at(-7.16,0,-3.09,.83,()=>{
   eaves(b,3.13,2.87,2.76,0)
   for(let j=0;j<2;j++)for(let i=0;i<10;i++)b.at(0,0,0,pi*(i+j*.5)/5,()=>{
    b.box(i%3?stone:slate,0,.198+j*.376,.904,.571,.355,.348)
   })
   b.rod(0x274e50,0,.54,0,.749,.039)
   b.bar(wood,[-1.31,2,0],[1.52,2,0],.113)
   b.bar(rope,[-.38,2,0],[.22,2,0],.216)
   b.bar(rope,[0,2,.19],[0,1.18,.19],.028)
   b.tub(0,.799,.19,.21)
   b.bar(beam,[1.49,2,0],[1.49,1.61,.21],.066)
   b.bar(cedar,[1.49,1.61,.21],[1.86,1.61,.21],.07)
  })
  b.tub(-5.47,0,-1.42,.389)
  trough(b,-5.74,1.28,true)
  b.at(-5.72,0,-12.75,.15,()=>b.house(4.68,3.18,2.89,1,herb))
  b.tree(-1.61,-12.64,1.06,0)
  bedding(b,5.95,5.27,5)
  rail(b,5.41,-6.6,8.3,4,.97)
 }else{
  b.at(-8.55,0,-4.87,1.36,()=>b.house(5.37,3.64,3.27,1,herb))
  plans(b,-6.13,-.49,1.34,true)
  b.at(-7.17,0,2.4,1.3,rack,.84)
  b.banner(-5.83,-1.91,.32,herb,.71)
  b.at(-.65,0,-12.22,0,()=>eaves(b,6.54,3.1,3.45,1))
  for(const s of sides)b.lantern(-.65+s*2.44,2.42,-10.79,.31)
  bedding(b,5.92,-.51,6)
  plans(b,5.96,6.54,-1.43,true)
 }
}
function haystack(b:Carpenter,x:number,z:number,k:number){
 b.at(x,0,z,0,()=>{
  b.rod(0xa88345,0,.795,0,1.221,1.59,true)
  for(let j=0;j<4;j++)b.rod(j%2?straw:0xd3ae62,0,1.48+.295*j,0,1.05-.209*j,.364,true)
  b.rod(beam,0,2.494,0,.082,.546)
  for(let j=0;j<6;j++)b.at(0,0,0,j*pi/3,()=>b.bar(rope,[0,2.53,.27],[0,1.31,1.054],.029))
 },k)
}
function saddles(b:Carpenter,x:number,z:number,yaw:number){
 b.at(x,0,z,yaw,()=>{
  for(const i of sides)for(const j of sides)b.bar(wood,[i*1.176,0,.459*j],[i*1.176,1.12,0],.074)
  b.bar(beam,[-1.4,1.058,0],[1.4,1.058,0],.117)
  for(const s of sides){
   b.ball(s<0?plum:blue,s*.597,1.043,0,.593,.257,.48,true)
   for(const j of sides){
    b.box(s<0?red:blue,s*.597,.804,j*.37,1.038,.573,.083)
    b.box(gold,s*.597,.59,j*.37,.995,.06,.094)
    b.box(beam,s*.597+j*.365,1.244,0,.153,.467,.745,0,-j*.271)
   }
   b.crest(s*.597,.831,.418,.176,rope)
  }
 })
}
function stud(b:Carpenter,n:number){
 b.tree(-9.15,-7.53,1.13,0)
 b.tree(8.19,-4.16,.91,4)
 if(n===1){
  for(let i=0;i<12;i++){
   const r=.74+b.rnd()*.73
   b.ball(i%3?slate:stone,-9.36+b.rnd(),.26,-8+i*1.35,r,r*(i<3?1.59:.92),r,true)
  }
  b.tree(-8.78,.66,.84,3)
  b.at(-6.3,0,-3.23,1.37,()=>{
   for(const s of sides){
    b.rod(beam,1.9*s,1.62,0,.176,3.24)
    b.rod(rope,1.9*s,2.85,0,.2,.24)
   }
   b.box(wood,0,2.61,0,4.73,.301,.314)
   for(const y of [.34,.97,1.62])b.box(cedar,0,y,0,3.61,.221,.115)
   for(const i of sides){
    b.bar(wood,[0,.34,.121],[i*1.69,1.62,.121],.174,true)
    b.rod(rope,i*1.29,1.54,.11,.042,2.36)
   }
   b.box(blue,0,2.431,.216,.95,.84,.084)
   b.crest(0,2.43,.274,.337)
  })
  rail(b,-5.92,-1.28,8.63,5,1.13)
  rail(b,5.65,-4.59,10.71,5,1)
  haystack(b,6.32,7.75,.83)
  b.fence([-7.6,0,-10.81],[4.2,0,-10.81],6,1.23)
 }else if(n===2){
  b.at(-7.65,0,-4.43,1.34,()=>{
   eaves(b,6.27,3.44,2.78,1)
   b.box(wood,0,.98,-1.29,5.61,1.96,.15)
   for(let j=-1;j<=1;j++){
    b.box(straw,j*1.76,.043,0,1.69,.086,2.56)
    b.box(blue,j*1.76,2.326,1.31,1.67,.442,.086)
    b.crest(j*1.76,2.333,1.371,.169)
    if(j)for(let i=0;i<3;i++)b.box(wood,j*.88,.26+.346*i,0,.134,.19,2.63)
   }
   b.lantern(2.6,1.86,1.48,.24)
  })
  saddles(b,-6.25,.425,1.28)
  trough(b,-5.85,3.93,false)
  haystack(b,-5.27,-10.78,1.14)
  haystack(b,-2.84,-11.12,.77)
  saddles(b,6.04,4.24,-1.31)
 }else if(n===3){
  for(const [x,z,k] of [[-7.01,-4.88,1.34],[-6.37,-2.1,.93],[-8.54,-2.11,1.15],[-8.24,.72,.76],[6.79,2.03,.91]])haystack(b,x,z,k)
  rail(b,-5.33,-6.53,9.77,5,.81)
  trough(b,5.93,5.1,false)
  b.at(-2.15,0,-11.42,0,()=>saddles(b,0,0,0))
  b.tree(-6.33,-12.27,.942,2)
  b.tree(-7.07,4.35,.655,0)
 }else{
  // A narrow practice lane between the stable and the archery butts.
  b.at(-7.37,0,-3.48,1.27,()=>{
   for(const i of [-1,0,1]){
    const x=1.986*i
    for(const s of sides)b.bar(wood,[x+.63*s,.03,-.17],[x,1.94,0],.084)
    for(let j=0;j<4;j++)b.bar([beam,paper,ink,paper][j],[x,1.46,j*.045],[x,1.46,j*.045+.057],.763-.204*j)
    b.bar(red,[x,1.46,.193],[x,1.46,.241],.107)
   }
  })
  rail(b,-5.55,-.18,8.7,4,1.05)
  b.at(-1.57,0,-12.7,0,()=>eaves(b,7.38,3.47,3.09,1))
  for(const s of sides)b.banner(-1.57+2.68*s,-10.38,.27,blue,.87)
  saddles(b,6.11,1.63,-1.24)
  haystack(b,6.38,5.8,.73)
 }
}

// The open river runs to the edge of the terrain. At the survey station
// the millrace emerges from a culvert under the raised access walk.
function channel(b:Carpenter,x:number,w:number,head:number,count:number,culvert=false){
 const start=culvert?head:-34,end=30,z=(start+end)/2
 b.box(0x385756,x,.015,z,w,.054,end-start)
 b.box(water,x,.046,z,w-.27,.021,end-start)
 for(let i=0;i<count;i++){
  const d=head+i+.39
  b.box(i%3?0x5d8b83:foam,x+(b.rnd()-.5)*(w-.55),.067,d,.046,.011,.34+b.rnd()*.78,.082)
  for(const s of sides){
   const r=.34+.262*b.rnd()
   b.ball(i%2?slate:stone,x+s*(w/2-.12),.093,d,r*.706,r*.54,r*1.14,true)
  }
 }
 // Leave the site's seeded stream intact as the outer banks continue
 // past the deployment lens. Course stones thin out into the distance.
 for(let d=start+.55;d<end;d+=1.1){
  if(d>=head&&d<head+count)continue
  for(const s of sides){
   const t=Math.sin(2.41*d+s)
   b.box(t>0?slate:stone,x+s*(w*.5-.068+.102*t),.082,d,.498+.141*t,.332+.112*t,1.05,.31*t,.12*t)
  }
  b.box(0x618e85,x+.31*w*Math.sin(d),.067,d,.062,.011,.72,.094)
 }
 if(culvert)b.at(x,0,head,0,()=>{
  b.box(0x253839,0,.461,.043,w,.968,.179)
  for(const s of sides){
   for(let i=0;i<3;i++)b.box(i===1?slate:stone,s*w*.471,.174+.322*i,.131,.642,.308,1.784-.25*i)
   b.box(beam,s*w*.386,.582,.524,.166,1.186,.161)
   b.box(wood,0,1.046,s*.476,w+.876,.19,.169)
  }
  for(let i=-4;i<=4;i++)b.box(i%2?wood:cedar,i*.424,1.192,.051,.416,.127,1.461)
  for(let i=-2;i<=2;i++)b.box(foam,.344*i,.069,.332+.13*Math.sin(2*i),.11,.019,.521,.08*i)
 })
}
function wheel(b:Carpenter,x:number,z:number){
 b.at(x,0,z,0,()=>{
  b.bar(beam,[-1.77,1.681,0],[1.673,1.681,0],.148)
  for(const s of sides){
   for(const j of sides)b.bar(wood,[s*1.19,.05,j*.957],[s*1.19,1.88,0],.182,true)
   b.bar(cedar,[s*.92,1.681,0],[s*1.43,1.681,0],.234)
  }
  for(let i=0;i<12;i++){
   const a=i*pi/6,dy=Math.cos(a),dz=Math.sin(a)
   b.box(i%2?cedar:wood,0,1.681+1.535*dy,1.535*dz,1.35,.275,.095,0,0,a)
   for(const s of sides){
    const h=s*.501
    b.bar(beam,[h,1.681,0],[h,1.681+dy*1.42,dz*1.42],.082,true)
    b.box(wood,h,1.681+1.317*dy,1.317*dz,.168,.165,.737,0,0,a)
   }
  }
 })
}
function ferry(b:Carpenter,x:number,z:number){
 b.at(x,0,z,.075,()=>{
  for(let i=-5;i<=5;i++){
   const a=(i/5)**2,w=.968-.593*a
   b.box(wood,0,.184+a*.241,.431*i,w*2,.226,.438)
   for(const s of sides)b.box(cedar,s*w,.412+.257*a,.431*i,.12,.454,.485,-s*i*.093)
  }
  for(const i of [-1,0,1])b.box(beam,0,.519,i*.93,1.739,.127,.244)
  b.bar(wood,[-.613,.63,-2.41],[.368,.801,2.41],.061)
  b.bar(rope,[-.271,.839,-1.44],[.262,.839,-1.44],.39)
  b.tub(-.34,.301,.418,.26)
 })
}
function bank(b:Carpenter,n:number){
 channel(b,-8.025,3.86,-13.88,26)
 for(let i=0;i<11;i++){
  const x=-5.62-b.rnd()*.31,z=-8.24+1.67*i
  if((n===3||n===4)&&Math.abs(z+2.67)<2)continue
  b.scrub(x,z,.57,.84+.28*b.rnd(),.075,0xf6cc83)
 }
 b.tree(8.125,-5.33,.971,0)
 b.tree(-11.05,-5.12,1.2,n%2?1:4)
 b.tree(-5.89,-11.69,.789,n===2?2:0)
 if(n===1){
  rail(b,-5.51,-7.44,7.7,4,1.45,true)
  rail(b,-5.74,1.77,5.44,3,1.05,true)
  for(const i of [-1,0,1])b.box(cedar,-5.57+.168*i,.118+.07*(i+1),.769,.119,.1,2.57,.24*i)
  b.tree(-6.11,-4.13,.556,3)
  trough(b,5.64,4.12,false)
  b.fence([-3.79,0,-10.13],[4.53,0,-10.13],4,.997)
 }else if(n===2){
  ferry(b,-7.62,-3.83)
  for(let j=0;j<6;j++)b.box(j%2?wood:cedar,-7.11,.327,-.922+.315*j,3.72,.144,.309)
  for(const s of sides)for(const i of sides)b.rod(beam,-7.11+1.55*i,.45,-.126+.81*s,.141,.911)
  b.tub(-5.94,.402,-.017,.33)
  b.at(-1.683,0,-12.82,0,()=>eaves(b,5.3,3.6,2.77,2))
  haystack(b,6.39,3.9,.7)
  rail(b,5.55,-5.05,7.31,4,.91)
 }else if(n===3){
  wheel(b,-7.22,-3.75)
  trough(b,-5.83,-.284,true)
  for(const s of sides)b.box(cedar,-6.033+s*.22,.708,3.121,.1,.293,4.518)
  b.box(wood,-6.033,.601,3.121,.401,.079,4.518)
  for(const z of [1.12,3,5])b.box(beam,-6.033,.295,z,.503,.59,.192)
  b.tree(-2.4,-11.48,1.06,4)
  bedding(b,6.07,1.98,7)
  b.tub(5.719,0,6.25,.314)
 }else{
  // Arched crossing over the irrigation channel, ending before the lane.
  b.at(-8,0,-2.68,0,()=>{
   for(let i=-6;i<=6;i++){
    const u=i/6,y=.831-.68*u*u
    b.box(i%2?cedar:wood,.42*i,y,0,.437,.153,2.33,0,-.481*u)
    for(const s of sides){
     if(!(i%3))b.rod(red,.42*i,y+.43,s*1.063,.082,.86)
     b.box(plum,.42*i,y+.818,s*1.063,.443,.135,.135,0,-.481*u)
    }
   }
  })
  rail(b,-5.51,-8.77,4.52,3,.96)
  rail(b,-5.62,-.7,7.55,4,.96)
  trough(b,5.855,2.173,false)
  b.at(-1,0,-11.58,.05,()=>eaves(b,6.33,2.63,2.79,1))
 }
}
function beacon(b:Carpenter,x:number,z:number,k=1){
 b.at(x,0,z,0,()=>{
  for(let j=0;j<3;j++)b.at(0,0,0,j*2*pi/3,()=>b.bar(beam,[0,.02,.44],[0,1.264,-.26],.066))
  b.rod(ink,0,1.26,0,.45,.32)
  b.rod(0xe86525,0,1.427,0,.391,.046)
  for(let i=0;i<6;i++)b.at(0,0,0,i*pi/3,()=>{
   b.bar(i%2?0xe56b26:0xffb137,[0,1.482,.201],[.063,1.89+.166*(i%3),.142],.116)
  })
  b.ball(0xffcd55,0,1.613,0,.203,.319,.191)
 },k)
}
function archives(b:Carpenter,x:number,z:number,yaw:number){
 b.at(x,0,z,yaw,()=>{
  b.box(beam,0,1.16,-.397,3.49,2.32,.12)
  for(const i of sides)b.box(wood,i*1.71,1.145,.013,.124,2.29,.918)
  for(let j=0;j<4;j++)b.box(cedar,0,.189+j*.673,0,3.524,.107,.93)
  b.box(blue,0,2.268,0,3.72,.171,1.073)
  for(let j=0;j<3;j++)for(let i=-1;i<=1;i++){
   const x=i*1.05,h=j*.673
   if((i+j)%2){
    for(let m=0;m<4;m++)b.bar(m===3?rope:paper,[x+(m-1.5)*.228,h+.37,-.289],[x+(m-1.5)*.228,h+.37,.45],.111)
   }else{
    b.box(i?plum:blue,x,h+.443,.027,.937,.391,.74)
    b.box(rope,x,h+.448,.027,.108,.407,.761)
    b.box(paper,x-.213,h+.485,.405,.197,.086,.018)
   }
  }
 })
}
function sluice(b:Carpenter,x:number,z:number){
 b.at(x,0,z,1.04,()=>{
  for(const s of sides){
   b.box(slate,1.421*s,.528,0,.587,1.056,1.382)
   b.box(beam,1.315*s,1.738,0,.236,3.35,.43)
   b.rod(gold,s*1.32,3.396,0,.169,.128)
  }
  for(let i=0;i<6;i++)b.box(i%2?cedar:wood,0,.351+.322*i,0,2.61,.319,.193)
  b.box(beam,0,3.16,0,3.651,.238,.313)
  b.bar(cedar,[-1.735,2.775,.27],[1.895,2.775,.27],.175)
  for(const s of sides){
   b.bar(rope,[.691*s,1.186,.191],[.691*s,2.79,.37],.051)
   b.bar(rope,[.691*s-.186,2.775,.27],[.691*s+.186,2.775,.27],.207)
  }
 })
}
function survey(b:Carpenter,n:number){
 b.tree(-9.83,-8.1,1.28,4)
 b.tree(8.24,-3.41,.923,2)
 for(const s of sides)for(let i=0;i<10;i++)
  b.box(i%3?stone:slate,s*5.351,.053,-8.323+1.788*i,.643,.108,1.7)
 if(n===1){
  b.at(-8.48,0,-4.42,1.38,()=>b.house(5.86,3.46,3.1,3,blue))
  beacon(b,-5.706,-2.022)
  for(const [x,z] of [[-6.29,-.22],[-5.849,.563],[-6.53,.913],[5.62,3.9]])b.tub(x,.086,z,.361)
  b.tree(-7.53,3.49,.803,0)
  b.at(-1.82,0,-11.03,0,()=>b.fence([-4,0,0],[5,0,0],6,1.484))
 }else if(n===2){
  channel(b,-7.27,2.75,-10.9,22,true)
  sluice(b,-7.14,-3.997)
  // Graduated staff and plumb frame for the irrigation surveyors.
  b.at(-6.13,0,-.095,1.29,()=>{
   for(const s of sides)b.bar(wood,[s*.936,0,0],[0,2.6,0],.142,true)
   b.box(cedar,0,1.08,.063,1.257,.163,.097)
   b.rod(rope,0,1.72,.124,.022,1.643)
   b.rod(ink,0,.856,.124,.107,.258,true)
  })
  b.box(paper,-5.912,1,1.436,.165,2,.15)
  for(let j=0;j<5;j++)b.box(red,-5.912,.288+j*.359,1.436,.169,.176,.154)
  b.at(-2.68,0,-13.77,.084,()=>b.house(6.18,3.88,3.06,3,blue))
  plans(b,6.031,3.436,-1.349)
 }else if(n===3){
  b.tree(-7.911,-6.184,.948,2)
  archives(b,-6.46,-2.383,1.31)
  plans(b,-6.337,.866,1.16)
  for(let i=0;i<6;i++){
   b.box(paper,-5.608-b.rnd()*.805,.124+i*.005,2.488+b.rnd()*1.613,.465,.019,.617,i*1.27)
  }
  b.at(-1.81,0,-12.07,.068,()=>eaves(b,6.37,3.273,3.217,3))
  archives(b,7.158,-2.191,-1.258)
 }else{
  b.at(-7.49,0,-4.444,1.314,()=>{
   eaves(b,5.239,3.052,3.086,3)
   for(let i=-3;i<=3;i++){
    b.box(blue,i*.609,2.384,1.184,.592,.828,.042)
    if(i%2===0)b.crest(i*.609,2.395,1.224,.237)
   }
   b.box(wood,0,.105,.124,4.558,.214,2.83)
  })
  plans(b,-6.438,-.708,1.223)
  b.tree(-7.65,2.439,.802,2)
  b.at(-1.73,0,-13.18,0,()=>b.house(8.316,3.835,3.698,3,blue))
  beacon(b,-5.46,1.238,.82)
  beacon(b,5.677,1.852,.82)
  plans(b,6.071,5.096,-1.431)
 }
}

function watch(b:Carpenter,n:number,boss:boolean){
 const standard=(x:number,z:number,yaw:number,k=1)=>b.at(x,0,z,yaw,()=>{
  b.rod(beam,0,1.989,0,.073,4.079)
  b.bar(cedar,[-.171,3.932,0],[1.104,3.932,0],.059)
  b.box(plum,.527,2.542,0,.941,2.677,.056)
  for(const i of sides){
   b.box(brass,.527,2.542+i*1.193,0,.967,.091,.069)
   b.box(paper,.527+i*.141,2.836,.049,.147,.826,.04,0,i*.548)
  }
  b.rod(brass,0,4.058,0,.106,.137)
 },k)
 b.tree(-9.43,-9.47,1.226,4)
 b.tree(7.739,-3.106,.923,0)
 if(n===1){
  for(let i=0;i<13;i++){
   const h=2.574-.463*(i%3),x=-6.427+.213*Math.sin(1.77*i),z=-7.1+i*.666
   b.bar(wood,[x,.059,z],[x+.357,h,z],.223)
   b.rod(cedar,x+.357,h+.17,z,.215,.364,true)
  }
  for(const y of [.524,1.51])b.bar(beam,[-5.745,y,-7.403],[-5.745,y,1.149],.127)
  standard(-5.636,-3.185,1.31)
  b.fence([-5.33,0,-9.998],[5.69,0,-9.998],7,1.496,beam)
  beacon(b,-5.763,2.191)
  beacon(b,5.777,3.779,.76)
 }else if(n===2){
  b.at(-7.429,0,-4.737,1.193,()=>{
   eaves(b,3.638,3.414,4.385,3)
   b.box(wood,0,1.642,0,3.136,.261,2.954)
   for(const s of sides){
    b.bar(cedar,[s*1.472,.296,-1.27],[s*1.472,1.549,1.271],.149,true)
    b.bar(cedar,[s*1.472,.296,1.27],[s*1.472,1.549,-1.271],.149,true)
   }
   b.rod(beam,0,3.898,0,.119,.622)
   b.rod(0x4d7065,0,3.052,0,.796,1.292,true)
   b.rod(0x374d43,0,2.458,0,.88,.204)
   for(const y of [2.627,3.492])b.rod(brass,0,y,0,y<3?.77:.614,.059)
   b.bar(wood,[-1.212,2.91,1.023],[.659,2.91,1.023],.142)
   for(const x of [-.983,.489])b.bar(rope,[x,2.913,1.021],[x,4.156,1.144],.023)
  })
  b.tree(-7.348,.208,.711,1)
  rail(b,-5.49,-1.643,7.193,4,.98)
  b.at(-.973,0,-12.643,.073,()=>eaves(b,6.136,2.814,3.271,3))
  standard(5.962,.324,-1.291,.704)
 }else if(n===3){
  // The seized records house, with a blackened sill and heavy shutter.
  b.at(-7.518,0,-4.87,1.42,()=>{
   b.box(paper,0,1.559,0,5.176,3.072,2.971)
   b.box(ink,0,.587,0,5.282,1.167,3.081)
   for(let i=-3;i<=3;i++)b.box(slate,i*.731,.537,1.562,.695,.879,.028)
   b.box(beam,0,1.318,1.604,1.988,2.551,.201)
   for(const y of [.46,2.209])b.box(ink,0,y,1.729,1.941,.162,.081)
   b.box(brass,0,1.348,1.788,.316,.333,.114)
   for(const i of sides){
    b.box(ink,1.839*i,2.07,1.537,.757,.856,.111)
    for(const j of [-1,0,1])b.box(stone,1.839*i+j*.183,2.07,1.603,.063,.856,.049)
   }
   b.roof(5.916,3.636,3.321,1.019,3)
  })
  archives(b,-6.547,.441,1.187)
  plans(b,-6.127,3.686,1.432,true)
  b.at(-1.81,0,-11.133,0,()=>archives(b,0,0,0))
  rail(b,5.72,-6.336,10.387,5,.931)
 }else{
  // Campaign curtains surround the last command post, facing the road.
  b.at(-7.526,0,-4.898,1.32,()=>{
   eaves(b,5.617,3.318,3.187,3)
   b.box(wood,0,.134,0,5.116,.258,2.914)
   for(const i of [-1,0,1]){
    b.box(i?plum:ink,i*1.583,1.681,-.94,1.54,2.582,.08)
    b.box(gold,i*1.583,.638,-.884,1.49,.104,.025)
   }
   b.box(plum,0,.278,.21,1.695,.037,2.395)
   b.box(ink,0,.766,.24,1.163,.136,.722)
   for(const s of sides)b.box(cedar,.426*s,.531,.24,.128,.536,.569)
  })
  standard(-5.993,-1.486,1.324)
  standard(-6.112,.032,1.312,.827)
  plans(b,-6.351,1.419,1.208,true)
  b.at(-1.427,0,-13.556,.04,()=>b.house(8.724,4.159,3.918,3,plum))
  for(const i of sides)beacon(b,i*5.682,3.453,.784)
 }
 if(boss)for(const i of sides)standard(i*3.739,-9.807,.134,.917)
}

export function outerSites(b:Carpenter,area:number,ordinal:number,boss:boolean){
 switch(area){
  case 7:apothecary(b,ordinal);break
  case 8:stud(b,ordinal);break
  case 9:bank(b,ordinal);break
  case 10:survey(b,ordinal);break
  case 11:watch(b,ordinal,boss);break
  default:return
 }
 // Keep the foreground below the reserve slots even on a taller phone.
 if(area===7){
  bedding(b,2.813,12.494,5)
  b.tub(-2.982,0,11.679,.397)
 }else if(area===8){
  saddles(b,2.141,11.628,.08)
  haystack(b,-3.769,11.751,.648)
 }else if(area===9){
  b.fence([-4.16,0,11.983],[-1.469,0,11.983],2,.774)
  b.tub(2.811,0,11.917,.376)
 }else if(area===10)plans(b,2.182,11.962,-.181)
 else{
  for(const s of sides){
   b.box(beam,3.48*s,.311,11.809,1.22,.61,.746)
   b.box(ink,3.48*s,.67,11.809,1.32,.108,.821)
   for(const j of sides)b.box(brass,3.48*s+j*.419,.394,11.809,.083,.679,.834)
  }
 }
}
