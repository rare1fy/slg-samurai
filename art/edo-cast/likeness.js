// Guide coordinates match the block actor. Keep hair and costume details in
// the existing rigid meshes, with no extra pivots, materials or draw calls.
const gold=0xe8ad42,glint=0xffda77,white=0xf8e7cd
const sides=[-1,1]
const tau=Math.PI*2
function gem(p,c,x,y,z,a,b=a,d=a,n=7){
 p.skin(c,[[-1,.33],[-.35,1],[.52,.87],[1,.2]].map(([t,r])=>
  Array.from({length:n},(_,i)=>[x+a*r*Math.sin(i*tau/n),y+b*t,z+d*r*Math.cos(i*tau/n)])))
}
function band(p,c,y=106,w=68){
 p.loft(c,[y,0,w-1,-70,62,18],[y+13,0,w+2,-72,65,19],[y+29,0,w,-69,62,18])
}
function tail(p,c,x,y,z,s){
 p.loft(c,[y,x,11,z-8,z+6,3],[y+26,x+s*22,15,z-20,z-9,2],[y+57,x+s*43,11,z-21,z-16,1])
 p.loft(c,[y,x,7,z-5,z+6,3],[y+11,x+s*28,13,z-28,z-17,2],[y+26,x+s*57,17,z-36,z-28,2])
}
function cap(p,m){
 p.loft(m,[66,0,31,-41,23,12],[75,0,54,-55,42,19],[99,0,64,-64,58,15],
   [123,0,63,-66,58,14],[140,0,62,-60,29,13],[157,0,55,-55,4,9])
 p.loft(m,[121,0,59,-63,-23,10],[189,0,56,-57,-28,8],[211,0,43,-52,-41,4])
}
function tuft(p,c,s,x,y,z,w,h){
 p.loft(c,[y,x,w*.72,z-10,z+6,5],[y+h*.29,x-s*9,w,z-20,z+10,6],
  [y+h*.62,x+s*4,w*.75,z-14,z+7,5],[y+h,x+s*20,1,z-12,z-7,1])
}
function crest(p,m,bandColour,height=0){
 const y=height
 p.loft(m,[68,0,21,-55,-14,6],[93,0,23,-58,-12,5])
 p.tube(bandColour,[0,84,-29],[0,56+y,-49],18,21,9)
 p.tube(m,[0,59+y,-51],[0,32+y,-81],20,37,8)
 p.loft(m,[7+y,0,19,-95,-63,6],[23+y,0,36,-122,-50,12],[48+y,0,31,-127,-57,8],[66+y,0,13,-119,-102,4])
}
function mane(p,m,dye,flare=false,loose=false){
 cap(p,m)
 for(let j=0;j<11;j++){
  const t=tau*j/11,s=Math.sin(t),c=Math.cos(t)
  const x=49*s,z=34*c-8
  if(flare)p.tube(j%3?m:dye,[x,94,z],[x*1.52+13,40+14*Math.sin(t*4),z*1.65-13],22,1,5)
  else{
   const d=loose?1:-1
   p.loft(j%3?m:dye,[54+8*c,x*.63-6*d,10,z*.92-8,z*.92+10,3],[69,x*1.08+12*d,21,z*1.26-26,z*1.26+12,8],
    [92+8*s,x*1.35+7*d,23,z*1.47-25,z*1.47+13,8],[122+9*c,x*1.7-10*d,2,z*1.35-14,z*1.35-6,1])
  }
 }
 for(const s of sides){
  for(let j=0;j<4;j++)tuft(p,j===1?dye:m,s,s*(58+3*j),76+17*j,30-26*j,20,flare?69:112)
  tuft(p,m,s,32*s,126,-51,24,flare?94:148)
  p.tube(m,[s*47,113,21],[s*56,156,19],16,4,6)
 }
}
export function profileHead(p,c){
 const {profile:id,hair:m,prop,skin}=c
 const {loft,tube}=p
 const stripped=prop==='prison'||prop==='patch',work=prop==='apron'
 if(id==='soji'){
  // Short sideburns and tight chin cords under the patrol hat.
  cap(p,m)
  tube(0x25263d,[0,41,-7],[0,106,-7],14,108,12)
  tube(0xd8a85e,[0,102,-7],[0,110,-7],108,110,12)
  tube(0xe8bd6b,[0,36,-7],[0,45,-7],11,15,9)
  for(const s of sides){
   loft(m,[102,s*54,10,8,44,5],[154,s*53,8,8,39,4],[177,s*51,3,17,42,2])
   p.chain(0x2b2941,3.4,[s*63,109,6],[s*56,187,34],[s*26,227,53],[0,237,55])
  }
  gem(p,0x35314a,0,237,55,7)
 }else if(id==='aya'){
  cap(p,m)
  // The cut opens in front of the neck and fans out towards the nape.
  loft(m,[81,0,49,-59,-14,12],[121,0,71,-78,-5,14],[178,0,75,-82,-14,11],
    [216,0,84,-81,1,10],[225,0,74,-77,0,9])
  for(const s of sides){
   loft(m,[100,56*s,12,-18,37,4],[150,62*s,12,-21,44,6],[212,69*s,16,-18,30,5],[230,61*s,9,7,31,5])
   loft(0x312c44,[94,47*s,11,12,46,6],[148,52*s,9,22,49,4],[202,54*s,5,26,42,2],[222,45*s,.7,39,42,.5])
  }
  for(let i=-3;i<=3;i++){
   const x=i*15
   loft(i%3===0?0x292338:m,[76,x*.64,8,16,42,4],[99,x*.87,10,36,62,4],
    [128+(i+3)%3*2,x,8,42,64-Math.abs(i)*1.3,2])
  }
  tube(gold,[48,126,53],[112,115,18],4,2.5,7)
  for(let i=0;i<5;i++)gem(p,gold,59+Math.cos(i*tau/5)*10,125+Math.sin(i*tau/5)*10,51,6,7,5,5)
  gem(p,glint,59,125,56,6)
 }else if(id==='jinroku'){
  cap(p,m)
  for(let i=0;i<14;i++){
   const t=i*tau/14,x=Math.sin(t),z=Math.cos(t)
   tube(i%3?m:0x392e34,[x*48,90,z*39-6],[x*76+10,49+Math.sin(t*5)*10,z*57-16],17,1,5)
  }
  for(let i=-2;i<=2;i++)tube(m,[i*17,82,-7],[i*19+8,42+(i%2)*5,-26],16,1,5)
  band(p,0xf2e5d1,99)
  loft(0xbba896,[119,0,70,-73,66,20],[124,0,69,-72,65,20])
  gem(p,white,-19,115,-70,18,15,14)
  for(const s of sides){
   loft(m,[126,52*s,10,-3,36,3],[156,53*s,10,6,42,4],[188,47*s,10,14,44,3],[208,50*s,6,18,40,2],[216,57*s,1,22,29,1])
   tube(m,[50*s,161,31],[39*s,196,44],10,2,5)
  }
  loft(m,[213,0,5,47,58,1],[225,0,13,37,61,3],[243,0,7,31,52,2],[249,0,1,38,46,1])
 }else if(id==='yashichi'){
  cap(p,m)
  for(let j=0;j<12;j++){
   const a=j*tau/12,x=Math.sin(a),z=Math.cos(a)
   gem(p,j%3===0?0x8a4831:m,x*53,91+Math.sin(3*a)*7,z*42-9,23,28,23,6)
   const y=69+Math.sin(4*a)*9
   loft(j%2?0x8a4831:0x6c372c,[y-14,x*62+6,6,z*46-11,z*46+4,3],
    [y-2,x*64-5,16,z*50-21,z*50+9,6],[y+15,x*59,17,z*48-12,z*48+16,6],[y+26,x*62+12,6,z*46-7,z*46+6,3])
  }
  for(const s of sides){
   gem(p,skin,s*61,170,1,15,24,11)
   gem(p,0xc37a58,s*65,170,8,7,14,6,6)
   for(let j=0;j<3;j++)gem(p,j%2?m:0x6c372c,s*(53-j*10),130+22*j,-41-j*9,20,26,24,6)
   gem(p,0x673127,56*s,137,34,12,17,13,6)
   tube(m,[s*57,135,31],[s*54,160,23],11,3,6)
  }
  for(let j=-1;j<=1;j++){
   const x=j*29,z=stripped?(j?46:53):40
   loft(j?m:0x904831,[78,x-9,11,z-20,z+1,4],[96,x+7,19,z-15,z+19,6],
    [118,x+3,20,z-8,z+18,9],[131+(j+1)*3,x-8,12,z,62,4],[136+(j+1)*3,x-19,1,57,60,1])
  }
  if(!stripped){
   const scarf=work?0xc59238:0xf1b837
   band(p,scarf,97,74)
   gem(p,scarf,59,108,48,19,20,17)
   tail(p,scarf,61,108,42,1)
  }
 }else if(id==='tatsukichi'){
  cap(p,m)
  gem(p,m,0,50,-47,39,38,39,9)
  for(const s of sides)tuft(p,m,s,s*51,101,23,12,62)
  const rope=0xc78840
  const path=[[0,63],[23,63],[48,63],[69,43],[69,14],[69,-14],[69,-49],[48,-71],[23,-71],[0,-71]]
  for(const s of sides)for(let i=0;i<path.length-1;i++){
   const [x,z]=path[i],[u,v]=path[i+1]
   tube((i+(s<0))%2?rope:0xe3a954,[s*x,110+s*4,z],[s*u,110-s*4,v],11,11,6)
  }
  gem(p,rope,68,117,-6,16,16,15)
  tail(p,rope,66,113,-6,1)
 }else if(id==='gonroku'){
  // Cropped high at the temples. Leave the crown bare even after arrest.
  for(const s of sides){
   loft(m,[76,38*s,7,-46,28,4],[88,44*s,12,-49,37,4],[96,48*s,11,-49,38,5],[132,54*s,6,-49,27,4],[171,53*s,4,-42,16,3])
  }
  loft(m,[76,0,42,-47,-23,6],[90,0,54,-51,-29,5],[116,0,59,-58,-27,7],[184,0,55,-54,-31,8],[206,0,42,-50,-34,4])
  if(!stripped){
   band(p,white,99,61)
   gem(p,white,-36,112,-64,17,19,18)
   tail(p,white,-48,114,-64,-1)
  }
 }else if(id==='genji'){
  loft(0x6c5048,[74,0,42,-46,38,6],[89,0,56,-54,50,8],[115,0,57,-53,56,6],[136,0,57,-54,23,8],[163,0,55,-54,-28,4])
  loft(0x6c5048,[132,0,55,-56,-31,6],[201,0,47,-52,-30,5])
  loft(m,[60,0,12,-49,-15,5],[69,0,25,-53,29,7],[89,0,34,-59,55,6],
   [106,0,32,-58,59,5],[116,0,18,-49,58,4],[121,0,5,-45,56,2])
  crest(p,m,gold)
  if(!work&&!stripped){
   band(p,0xca2f35,98,61)
   gem(p,0xb42931,-26,117,-69,18,18,15)
   tail(p,0xca2f35,-28,117,-71,-1)
  }
  loft(m,[216,0,8,44,55,3],[225,0,18,35,58,5],[241,0,12,29,54,4],[250,0,5,29,45,3])
 }else if(id==='araki'){
  mane(p,m,0x47364e)
  for(const s of sides){
   tuft(p,m,s,54*s,84,42,13,122)
   for(let j=0;j<4;j++){
    const y=64+j*23+(s>0?6:-7),z=33-26*j
    loft(j%2?0x45354b:m,[y,s*37,11,z-15,z+2,4],[y+16,s*62,18,z-17,z+10,5],
     [y+21,s*79,12,z-22,z+5,4],[y+34,s*(93+j*3),1,z-26,z-20,1])
   }
  }
  tube(0x443348,[5,78,0],[48,41,-36],24,3,5)
  loft(0xe5dbd3,[65,-8,7,19,40,3],[83,-23,13,39,60,4],[129,-41,11,35,68,5],
   [148,-57,8,41,57,4],[177,-83,1,29,35,1])
  loft(0xa59eb0,[93,-32,4,47,60,2],[125,-52,6,43,63,2],[161,-75,1,27,35,1])
 }else if(id==='ine'){
  cap(p,m)
  const cloth=0xf1b348
  loft(cloth,[42,0,34,-58,8,12],[63,0,57,-80,38,14],[94,0,76,-84,62,18],[112,0,77,-78,65,18],[135,0,70,-77,39,12])
  loft(cloth,[111,0,75,-79,-13,12],[158,0,74,-88,-26,13],[192,0,64,-85,-38,8])
  gem(p,0xdb9135,-57,168,-73,34,29,26)
  tail(p,cloth,-66,168,-72,-1)
  loft(0xfac65a,[54,-22,16,-56,12,5],[84,-47,13,-79,57,7],[124,-65,9,-69,58,6])
  for(const s of sides)gem(p,skin,47*s,189,12,13,30,22,8)
  for(const s of sides)tuft(p,m,s,51*s,113,31,12,57)
 }else if(id==='shino'){
  cap(p,m)
  gem(p,m,0,66,-62,63,51,51,10)
  gem(p,m,0,125,-81,63,65,44,10)
  tube(gold,[0,70,-30],[0,60,-51],33,31)
  tube(0xad2539,[-112,75,-39],[88,49,-62],5,4,8)
  for(const s of sides){
   loft(0xc7bfc1,[85,s*28,7,29,55,4],[111,s*51,13,32,61,5],[134,s*59,9,-12,40,4],[171,s*58,2,-18,10,1])
   tube(0xdbd2cd,[s*59,123,39],[s*67,108,-56],7,3,6)
   tuft(p,m,s,52*s,119,30,8,75)
  }
 }else if(id==='heir'&&c.seed===173&&!stripped){
  for(const s of sides)loft(m,[79,44*s,9,-48,27,5],[100,51*s,12,-59,47,7],[145,56*s,7,-55,27,4],[183,51*s,4,-44,-16,2])
  loft(m,[73,0,34,-55,-23,6],[106,0,62,-66,-27,11],[184,0,53,-62,-31,8],[217,0,31,-53,-36,4])
  crest(p,m,gold,-4)
 }else if(id==='heir'){
  mane(p,m,0x493548,false,true)
  crest(p,m,0x563744,7)
  for(const s of sides){
   tuft(p,m,s,52*s,87,46,10,s>0?101:165)
   tuft(p,m,s,53*s,98,-29,12,s>0?163:97)
  }
  tuft(p,0x47354b,-1,-19,71,52,10,130)
 }else if(id==='denji')mane(p,m,0x973745,true)
}


// Shoulder lines and the nape read first in the high, rear battle camera.
function ruff(p,large){
 const fur=large?0x443442:0xe3c297,shade=large?0x312838:0xb79271
 p.loft(shade,[232,0,55,-61,40,9],[257,0,111,-78,68,15],[289,0,102,-85,84,16],[319,0,38,-65,87,10])
 for(const s of sides){
  for(let i=0;i<5;i++){
   const x=s*(16+i*20),y=300-i*13,z=90-i*8
   p.tube(i%2?shade:fur,[x,y-19,z-13],[x+s*12,y+19,z+5],18,3,6)
   p.tube(fur,[x,y-21,z-10],[x+s*9,y+7,z+10],15,3,5)
   p.tube(i%2?fur:shade,[x,246,-54],[x+s*17,large?317:289,-91],25,2,6)
  }
 }
}
function wave(p,x,y,z,r){
 for(const radius of [r,r*.68]){
  const pts=Array.from({length:6},(_,j)=>[x+Math.cos(j*Math.PI/5)*radius,y-Math.sin(j*Math.PI/5)*radius,z])
  p.chain(0xe6b55e,2.35,...pts)
 }
}
export function profileCoat(p,c){
 const {profile:id,prop}=c
 if(prop==='prison'||prop==='patch'||prop==='apron')return
 if(id==='jinroku'||id==='araki')ruff(p,id==='araki')
 if(id==='aya'||id==='shino'){
  for(const s of sides){
   p.chain(gold,5,[90*s,266,50],[81*s,288,83],[58*s,304,97])
   p.ring(gold,71*s,300,98,11,4,7)
   p.tube(gold,[57*s,301,98],[52*s,334,99],4,7,6)
   p.box(0x2c2c4b,54*s-10,54*s+10,285,417,-86,-63,4)
   p.box(gold,54*s-4,54*s+4,292,416,-88,-80,2)
  }
  p.box(0x1c263f,-76,76,275,410,-83,-72,4)
  for(let j=0;j<3;j++)p.box(gold,-72,72,306+j*32,311+j*32,-85,-81,1)
  p.ring(gold,0,335,-88,22,4,10)
  for(let i=0;i<5;i++)gem(p,gold,Math.sin(i*tau/5)*9,335+Math.cos(i*tau/5)*9,-88,6,6,4,5)
 }
 if(id==='genji'){
  for(let i=0;i<=12;i++){
   const a=i*Math.PI/12
   gem(p,i%2?0x382333:0x4a2a35,80*Math.cos(a),266+103*Math.sin(a),66+36*Math.sin(a),14,15,14,7)
  }
  for(let i=-3;i<=3;i++)gem(p,0x392535,25*i,274-3*Math.abs(i),-74,14,14,13,6)
  for(const s of sides)p.chain(0x422532,10,[101*s,263,-66],[104*s,327,-80],[49*s,413,-87])
 }
 if(id==='ine'){
  p.loft(0xf2dfbd,[323,0,60,77,90,3],[431,0,83,82,94,3],[540,0,89,80,94,4])
  for(const s of sides){
   p.chain(white,7,[86*s,260,37],[64*s,292,83],[49*s,342,94])
   gem(p,white,62*s,302,85,14,12,10)
   p.chain(white,7,[86*s,260,-53],[63*s,335,-82],[30*s,417,-83])
  }
  p.loft(0x95703e,[317,0,75,-139,-68,16],[458,0,63,-128,-70,11])
  for(let i=-3;i<=3;i++){
   const x=i*16
   p.tube(0xa09039,[x,322,-99],[x*1.6,239+Math.sin(i)*20,-124],5,3,5)
   const y=217+Math.sin(i)*20
   p.tube(0xf2be50,[x*1.6,y+22,-124],[x*1.76+12,y,-119],8,6,5)
   p.tube(0xdca234,[x*1.76+12,y,-119],[x*1.83+32,y+20,-114],8,3,5)
  }
 }
 if(id==='heir'){
  for(const s of sides){
   wave(p,90*s,361,86,16)
   wave(p,62*s,359,-79,20)
  }
  if(c.seed===133){
   p.chain(0xe4cdac,7,[-71,251,-60],[-51,257,50],[-15,305,86])
   p.chain(0xe4cdac,7,[71,251,-60],[51,257,50],[-25,339,87])
  }
 }
 if(id==='denji'){
  p.loft(0xac4827,[235,0,56,-67,39,9],[272,0,99,-86,68,19],[294,0,71,-83,85,9],[326,0,23,-64,93,5])
  p.loft(0x9e4325,[256,0,97,-94,-55,14],[309,0,84,-123,-74,12],[359,0,43,-94,-70,10])
 }
}
export function profileArm(p,c,s){
 const {profile:id,prop}=c,x=153*s
 if(prop==='prison'||prop==='patch'||prop==='apron')return
 if(id==='genji'){
  for(let i=0;i<2;i++){
   const y=273+i*61
   p.loft(0x422632,[y,x,47,-75,54,7],[y+24,x,48,-79,55,8])
  }
 }else if(id==='aya'||id==='shino'){
  for(let j=0;j<3;j++){
   const y=261+j*33
   p.loft(c.accent,[y+26,(156+j*4)*s,50,-84,57,6],[y+33,(156+j*4)*s,50,-84,57,6])
   if(id==='shino')for(const z of [-86,60])for(let i=-1;i<=1;i++)p.box(gold,x+24*i-4,x+24*i+4,y+10,y+23,z-3,z+3,1)
  }
 }else if(id==='araki'){
  p.loft(0x49384c,[234,127*s,15,-41,28,9],[262,144*s,58,-71,52,13],[289,148*s,55,-75,54,12])
  for(let i=0;i<4;i++)p.tube(i%2?0x49384c:0x372c3f,[170*s,252,-56+33*i],[218*s,302+7*(i%2),-70+i*40],21,2,5)
 }else if(id==='heir'){
  wave(p,x,296,50,26)
  wave(p,x,329,-77,26)
 }
}

// Change only vertex positions, leaving every transform, reach and IK target
// untouched. Apply the same jaw deformation to the separately cached relief.
export function fitHead(g,c){
 const measures={
  soji:[1.085,1.035],genji:[1.19,1.085],yashichi:[1,.87],jinroku:[1.1,1.03],aya:[1,.91],
  ine:[1.14,1.04],shino:[1.025,.96],heir:[1,.91],denji:[1,.92],araki:[1.045,.99],
  tatsukichi:[1.23,1.04],gonroku:[1.05,1.12]
 }[c.profile]
 if(!measures)return
 const a=g.attributes.position
 for(let i=0;i<a.count;i++){
  const y=235-a.getY(i)*500
  const t=Math.min(1,Math.max(0,(y-165)/67))
  const width=a.getX(i)*measures[0]
  a.setX(i,width*(1+(measures[1]-1)*t))
  // Keep the moving lip on the same cheek plane as the fitted head.
  for(const shape of g.morphAttributes.position||[]){
   const moved=Math.min(1,Math.max(0,(y-shape.getY(i)*500-165)/67))
   shape.setX(i,width*(measures[1]-1)*(moved-t))
  }
 }
 g.computeVertexNormals();g.computeBoundingBox()
}
export function fitBody(n,c){
 if(!c.profile)return
 // Bare crowns expose the scalp. Recess the rest of the heads
 // under the other custom caps, including the beveled corners at the temples.
 if(c.seed!==173&&c.profile!=='gonroku'){
  const scalp=n.Head.geometry.attributes.position
  for(let i=0;i<scalp.count;i++)if(scalp.getY(i)>.24){
   scalp.setX(i,scalp.getX(i)*.83);scalp.setZ(i,scalp.getZ(i)*.85)
  }
 }
 fitHead(n.Head.geometry,c);fitHead(n.Headdress.geometry,c)
 const shape={soji:[.94,.97,.94],genji:[1.13,1.18,1.19],yashichi:[.94,.91,.85],jinroku:[1.06,1.07,1.09],
  aya:[.96,.96,.97],ine:[1.09,1.21,1.1],shino:[1,.97,.96],heir:[.97,.95,.93],denji:[.96,.93,.91],araki:[1.06,1.09,1.06]}[c.profile]
 if(!shape)return
 const [w,z,s]=shape
 for(const name of ['Torso','Garment','Hips'])n[name].geometry.scale(w,1,z)
 for(const side of ['_L','_R']){
  for(const name of ['Arm','Forearm','Trim'])n[name+side].geometry.scale(s,1,s)
  for(const name of ['Leg','Shin','Coat'])n[name+side].geometry.scale(w,1,z)
 }
}

