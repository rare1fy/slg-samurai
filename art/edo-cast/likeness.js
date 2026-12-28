// Guide coordinates match the block actor. Keep hair and costume details in
// the existing rigid meshes, with no extra pivots, materials or draw calls.
const gold=0xe8ad42,glint=0xffda77,white=0xf8e7cd,ink=0x211e2b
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
function recedeCap(p,m,high=false){
 const top=high?86:78,front=high?18:28
 for(const s of sides){
  p.loft(m,[top,s*42,10,-48,front,4],[106,s*52,11,-55,front+6,5],
   [138,s*57,8,-54,20,4],[170,s*55,5,-46,6,3])
 }
 p.loft(m,[top-2,0,44,-52,-22,7],[106,0,58,-61,-25,9],
  [168,0,57,-59,-27,8],[208,0,43,-52,-36,5])
}
function chonmage(p,m,tieCol,folded=false,lift=0){
 if(folded){
  // Classic Edo shaved-crown chonmage folded forward cleanly over the crown.
  p.tube(m,[0,96,-54],[0,62+lift,-60],19,16,8)
  p.tube(tieCol,[0,74+lift,-58],[0,64+lift,-58],18,18,8)
  p.loft(m,[44+lift,0,17,-62,-2,6],[56+lift,0,21,-66,18,7],[70+lift,0,15,-56,22,5])
 }else{
  p.tube(tieCol,[0,78+lift,-39],[0,61+lift,-44],17,19,9)
  p.loft(m,[22+lift,0,22,-65,-26,7],[38+lift,0,30,-74,-22,9],
   [56+lift,0,24,-66,-27,7],[66+lift,0,17,-58,-33,5])
 }
}
function partBangs(p,m,len=64,dye=m){
 for(const s of sides){
  p.loft(m,[86,s*22,18,24,57,5],[108,s*40,18,22,60,5],
   [136,s*53,11,18,52,4],[136+len,s*56,2,20,33,1])
  p.loft(dye,[92,s*12,10,36,58,3],[116,s*26,9,40,60,3],[134,s*38,3,44,53,1])
 }
}
function chinBeard(p,m,full=true,drop=254){
 const w=full?44:34
 p.loft(m,[214,0,w,26,56,6],[234,0,w-5,14,57,7],[drop,0,full?24:11,22,49,5],[drop+10,0,full?10:3,28,42,3])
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
function kabuto(p,shell,trim,kind){
 // Bowl + raised brow visor + 3-tier shikoro neck plates + distinctive maedate.
 p.loft(shell,[44,0,40,-44,32,12],[58,0,66,-68,54,18],[92,0,78,-78,68,18],[112,0,82,-82,74,16])
 p.loft(trim,[108,0,84,-84,78,16],[115,0,84,-84,78,16])
 // Rear & side shikoro plates
 for(let j=0;j<3;j++){
  const y=116+j*25,w=78+j*6
  p.loft(shell,[y,0,w,-82-j*6,22-j*3,10],[y+21,0,w+4,-86-j*6,20-j*3,10])
  p.loft(trim,[y+18,0,w+5,-87-j*6,21-j*3,10],[y+22,0,w+5,-87-j*6,21-j*3,10])
 }
 // Flared fukigaeshi ear guards
 for(const s of sides){
  p.loft(shell,[110,s*78,10,12,48,3],[144,s*85,12,8,44,3])
  p.box(trim,s*76-6,s*76+6,116,138,44,50,1)
 }
 if(kind==='fork'){
  // Moritsuna (152): square gold brow plaque + tall straight V-fork gold maedate.
  p.box(trim,-18,18,80,108,68,78,2)
  p.box(shell,-11,11,86,102,75,80,1)
  for(const s of sides){
   p.tube(trim,[s*8,88,75],[s*48,40,78],8,6,5)
   p.tube(trim,[s*48,40,78],[s*56,2,79],6,2,5)
  }
 }else if(kind==='crescent'){
  // Kiyotaka (163): sweeping golden crescent moon horns.
  gem(p,trim,0,94,76,12,12,8,8)
  for(const s of sides){
   p.chain(trim,7,[0,94,76],[s*38,84,78],[s*72,56,77],[s*88,18,74],[s*78,-10,72])
  }
 }else if(kind==='horns'){
  // Naizen (176): massive Akoni crimson-and-gold curved bull horns + central sun crest.
  p.loft(trim,[66,0,22,64,78,6],[98,0,24,66,80,6])
  gem(p,glint,0,82,81,13,13,6,8)
  for(const s of sides){
   p.tube(trim,[s*14,90,76],[s*56,64,80],11,9,6)
   p.tube(trim,[s*56,64,80],[s*96,24,78],9,6,6)
   p.tube(glint,[s*96,24,78],[s*108,-18,74],6,2,5)
  }
 }
}

export function profileHead(p,c){
 const {profile:id,hair:m,prop,skin,main,accent}=c
 const {loft,tube,box,chain}=p
 const stripped=prop==='prison'||prop==='patch',work=prop==='apron'

 // --- CORE PROTAGONISTS & HEROES ---
 if(id==='kagehisa'){
  // Swept-up samurai hair with flared temple wings, single center-left curved forelock, high gold-banded chonmage.
  cap(p,m)
  const hi=0x342f45
  // Dramatic upswept temple wings on both sides
  for(const s of sides){
   loft(m,[88,s*50,14,-44,44,4],[106,s*66,18,-48,42,5],[124,s*76,14,-44,34,4],[136,s*85,4,-38,24,2])
   loft(hi,[72,s*36,12,-34,36,4],[90,s*54,15,-38,34,4],[106,s*68,8,-32,26,3])
   loft(m,[116,s*57,9,6,40,3],[154,s*56,6,8,34,2],[174,s*54,2,14,28,1])
  }
  // Signature curved forelock dropping between brows
  loft(m,[78,-6,11,26,56,3],[98,-12,11,42,63,3],[124,-18,8,48,65,2],[146,-14,2,52,60,1])
  loft(hi,[82,12,10,28,54,3],[102,22,10,38,60,3],[122,28,5,44,57,2])
  // High full magistrate bun with broad bright gold collar
  tube(gold,[0,74,-26],[0,55,-34],20,22,10)
  tube(glint,[0,68,-29],[0,60,-32],22.5,22.5,10)
  loft(m,[12,0,20,-55,-14,7],[28,0,34,-69,-4,11],[48,0,32,-67,-8,10],[58,0,22,-56,-18,7])
 }else if(id==='chiyo'){
  // Flowing high chestnut-auburn wavy ponytail tied with big scarlet bow + parted curtain bangs.
  cap(p,m)
  const hi=0x78493c
  partBangs(p,m,78,hi)
  // High voluminous cascading wavy ponytail sweeping clearly out to viewer's left (-X) so silhouette pops from front & back
  loft(m,[14,0,28,-66,-22,9],[38,-14,38,-94,-24,11],[82,-34,42,-112,-38,11],
   [146,-48,38,-126,-56,10],[214,-56,30,-134,-74,8],[280,-60,18,-128,-88,5],[326,-62,5,-114,-98,2])
  loft(hi,[36,-18,24,-96,-38,6],[102,-38,28,-118,-54,6],[178,-52,22,-130,-74,5],[252,-58,12,-124,-88,3])
  // Big bright scarlet ribbon band + prominent side bow + twin fluttering tails
  tube(0xc93036,[0,62,-30],[-10,40,-54],24,26,10)
  for(const s of sides){
   gem(p,0xd83a3f,-8+s*30,44,-46,20,13,13,6)
   tail(p,0xc22e34,-12+s*22,52,-54,s)
  }
 }else if(id==='genzo'){
  // High receding silver-white hairline, swept-back sides, elevated elder silver bun with dark wood band.
  recedeCap(p,m,true)
  const shade=0xb9b2ab
  for(const s of sides){
   loft(m,[92,s*48,12,-46,34,4],[124,s*58,10,-46,24,4],[164,s*57,6,-38,8,3])
   loft(shade,[110,s*56,7,-22,22,3],[150,s*56,4,-14,14,2])
  }
  // Swept-back silver crown & small high elder topknot
  loft(m,[68,0,34,-54,-12,9],[84,0,46,-60,-14,10])
  tube(0x5d493c,[0,66,-34],[0,52,-42],17,18,9)
  loft(m,[20,0,18,-62,-24,7],[36,0,26,-70,-18,8],[52,0,20,-62,-24,6])
 }else if(id==='shigenobu'){
  // Rugged high samurai topknot + long windswept layered hair behind shoulders + parted bangs + left eyepatch & strap.
  cap(p,m)
  const hi=0x393344
  // High rugged topknot with gold cord
  tube(gold,[0,74,-28],[0,56,-40],18,20,9)
  loft(m,[14,0,19,-64,-20,6],[32,0,31,-78,-14,9],[52,0,26,-72,-20,8])
  // Long windswept dark hair streaming behind shoulders
  for(const s of [-1,0,1]){
   loft(s===0?m:hi,[96,s*40,22,-54,-6,6],[168,s*48,26,-84,-24,7],
    [244,s*54,25,-98,-46,6],[316,s*62,16,-112,-70,4],[352,s*68,4,-114,-90,2])
  }
  // Parted framing front locks leaving forehead & eyepatch strap clearly visible
  for(const s of sides){
   loft(m,[92,s*34,14,24,57,4],[128,s*52,11,16,52,4],[176,s*58,8,10,38,3],[224,s*62,3,6,22,1])
  }
  // Left-eye leather eyepatch + diagonal strap across forehead
  tube(ink,[26,162,46],[26,162,56],17,16,9)
  chain(ink,3.5,[-45,112,50],[27,161,55],[57,168,36])
 }else if(id==='soji'){
  cap(p,m)
  tube(0x25263d,[0,41,-7],[0,106,-7],14,108,12)
  tube(0xd8a85e,[0,102,-7],[0,110,-7],108,110,12)
  tube(0xe8bd6b,[0,36,-7],[0,45,-7],11,15,9)
  for(const s of sides){
   loft(m,[102,s*54,10,8,44,5],[154,s*53,8,8,39,4],[177,s*51,3,17,42,2])
   chain(0x2b2941,3.4,[s*63,109,6],[s*56,187,34],[s*26,227,53],[0,237,55])
  }
  gem(p,0x35314a,0,237,55,7)
 }else if(id==='constable'){
  // Adult female ordinary constable: matching navy-and-gold conical jingasa hat and chin cord,
  // soft parted dark framing locks clearing both eyes, and a neat low nape bun beneath the brim.
  cap(p,m)
  const hi=0x383242
  tube(0x25263d,[0,41,-7],[0,106,-7],14,108,12)
  tube(0xd8a85e,[0,102,-7],[0,110,-7],108,110,12)
  tube(0xe8bd6b,[0,36,-7],[0,45,-7],11,15,9)
  for(const s of sides){
   loft(m,[98,s*26,15,18,54,4],[114,s*44,13,16,56,4],[144,s*54,9,10,44,3],[184,s*54,4,14,34,2],[204,s*50,1,20,26,1])
   loft(hi,[102,s*18,9,30,55,3],[116,s*34,7,34,57,3],[130,s*46,3,34,49,1])
   chain(0x2b2941,3.4,[s*61,109,6],[s*53,187,34],[s*24,227,53],[0,237,55])
  }
  gem(p,0x35314a,0,237,55,7)
  tube(0x37334c,[0,158,-54],[0,162,-68],23,23,8)
  gem(p,m,0,164,-76,34,28,28,9)
  gem(p,hi,0,168,-84,23,19,18,8)
 }else if(id==='aya'){
  // Sleek hime-bob curving cleanly inward under chin + crisp straight bangs + delicate gold plum hairpin.
  cap(p,m)
  loft(m,[81,0,49,-59,-14,12],[121,0,70,-78,-5,14],[178,0,73,-82,-14,11],
    [214,0,78,-80,-2,10],[228,0,66,-74,-8,9])
  for(const s of sides){
   loft(m,[100,56*s,12,-18,37,4],[150,62*s,12,-21,44,6],[208,65*s,14,-16,32,5],[228,52*s,8,12,34,4])
   loft(0x312c44,[94,47*s,11,12,46,6],[148,52*s,9,22,49,4],[198,51*s,5,28,44,2],[222,40*s,1,40,44,.6])
  }
  for(let i=-3;i<=3;i++){
   const x=i*15
   loft(i%3===0?0x292338:m,[76,x*.64,8,16,42,4],[99,x*.87,10,36,62,4],
    [130+(i+3)%3*2,x,8,42,64-Math.abs(i)*1.3,2])
  }
  tube(gold,[48,126,53],[112,115,18],4,2.5,7)
  for(let i=0;i<5;i++)gem(p,gold,59+Math.cos(i*tau/5)*10,125+Math.sin(i*tau/5)*10,51,6,7,5,5)
  gem(p,glint,59,125,56,6)
  // Small gold dangling tassel from hairpin
  tube(glint,[64,132,50],[70,162,46],3,4.5,5)
 }else if(id==='shino'){
  // Bold swept-back high chignon with bright silver temple streaks + long diagonal crimson kanzashi.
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
 }else if(id==='denji'){
  mane(p,m,0x973745,true)

 // --- HIGH-FREQUENCY SUPPORTING CAST ---
 }else if(id==='suzu'){
  // Wind-swept asymmetric silver-white layered short hair + flaring side plumes + forward silver braid over right shoulder.
  cap(p,m)
  const shade=0xbcb7bd
  // Dramatic asymmetrical feathery silver bangs & side sweeps matching busts/140.webp
  loft(m,[58,16,36,16,60,9],[88,-20,44,30,68,9],[120,-46,32,34,66,7],[152,-64,12,34,54,3])
  loft(shade,[74,38,24,22,60,6],[112,60,20,16,54,5],[156,70,9,12,40,2])
  // Layered feathery silver spikes fanning boldly outward & upward
  for(let j=0;j<9;j++){
   const ang=-1.45+j*.36,x=Math.sin(ang)*58,z=-Math.cos(ang)*46
   tube(j%2?m:shade,[x*.75,86,z*.75],[x*1.65,44+Math.abs(j-4)*10,z*1.58],19,3,5)
  }
  // Single slender silver braid draped prominently forward over right shoulder (x < 0)
  for(let i=0;i<7;i++){
   const y=168+i*22,x=-52-i*3.6,z=14+i*7
   gem(p,i%2?m:shade,x,y,z,12-i*.6,13,11-i*.5,6)
  }
  tube(0x3a483f,[-73,296,56],[-75,314,59],8.5,6.5,6)
 }else if(id==='hatsu'){
  // Young rice-shop heroine: sweet parted bangs + prominent low left side-bun + coral flower cluster & tassel.
  cap(p,m)
  partBangs(p,m,64,0x583631)
  gem(p,m,64,140,-20,32,32,26,9)
  // Trailing soft cheek lock on viewer's left
  loft(m,[130,-54,9,18,48,3],[184,-59,7,20,45,2],[228,-56,3,24,38,1])
  // Coral-cream blossom cluster & ivory hairpin clearly visible on her left side-bun
  tube(0xf2e2c4,[24,102,4],[98,118,-18],3.5,2.5,6)
  for(let i=0;i<5;i++){
   const a=i*tau/5
   gem(p,i%2?0xee7464:0xf8b2a0,58+Math.cos(a)*12,114+Math.sin(a)*12,24,8,8,7,5)
  }
  gem(p,glint,58,114,30,6)
  tube(0xee7464,[64,126,22],[70,168,26],3.5,5.5,5)
 }else if(id==='fuji'){
  // Inn hostess: stately tall classic Edo shimada coiffure (winged side-buns + high back chignon + twin gold kanzashi).
  cap(p,m)
  // Smooth upswept wings on both temples (classic Edo bin)
  for(const s of sides){
   loft(m,[86,s*48,16,-44,32,5],[118,s*70,20,-50,24,7],[152,s*66,16,-48,14,6],[172,s*52,10,-42,4,4])
  }
  // Tall rounded shimada top loop + rear mage
  loft(m,[28,0,26,-54,6,8],[54,0,34,-68,14,10],[78,0,32,-70,8,9])
  gem(p,m,0,122,-78,44,40,34,9)
  // Ornate gold comb on front crown + twin long gold kanzashi pins
  loft(gold,[58,0,28,22,42,4],[72,0,30,26,44,4])
  tube(gold,[-98,74,-28],[98,74,-28],4,4,7)
  gem(p,0xd4464c,-100,74,-28,9,9,9,6)
  gem(p,glint,100,74,-28,8,8,8,6)
 }else if(id==='chigusa'){
  // Clinic physician / herbalist: neat dark side-parted hair + forward-draped woven side-braid + visible jade & ivory hairpin.
  cap(p,m)
  partBangs(p,m,58,0x423540)
  gem(p,m,0,136,-66,34,32,26,8)
  for(let i=0;i<7;i++){
   gem(p,i%2?m:0x423540,46+i*3.5,164+i*22,2+i*7.5,12-i*.6,12.5,10.5-i*.5,6)
  }
  tube(0xede2cc,[58,288,46],[62,306,50],7,5,6)
  tube(0xede2cc,[24,96,12],[82,116,18],3.5,3,6)
  gem(p,0x3d7d8a,54,108,28,10,10,8,6)
  gem(p,0xede2cc,54,108,34,5,5,4,5)
 }else if(id==='kinu'){
  // Public works engineer: dark-indigo tied bandana over crown + smooth curved brown forelock + knotted side tails.
  cap(p,m)
  loft(m,[98,-12,24,36,60,6],[116,4,26,42,64,6],[132,22,16,46,62,4],[146,36,5,46,56,2])
  for(const s of sides)tuft(p,m,s,s*52,118,22,9,66)
  loft(m,[138,0,24,-78,-50,6],[196,0,20,-90,-62,5],[240,0,8,-88,-74,3])
  if(!stripped){
   const cloth=0x334260,trim=0x233049
   loft(cloth,[56,0,38,-56,22,12],[74,0,64,-74,48,16],[104,0,72,-78,62,16],[116,0,70,-76,58,14])
   loft(trim,[102,0,73,-79,63,16],[110,0,73,-79,63,16])
   gem(p,cloth,-64,116,-24,18,16,15,7)
   tail(p,cloth,-68,118,-26,-1)
  }
 }else if(id==='kuro'){
  // Blackwall Warden: broad flat dark-iron kasa hat with central brass boss & thin brass rim + neat trimmed dark beard.
  cap(p,m)
  tube(0x272a36,[0,52,-6],[0,104,-6],26,118,14)
  tube(gold,[0,46,-6],[0,55,-6],16,28,10)
  tube(gold,[0,101,-6],[0,108,-6],118,121,14)
  for(const s of sides)chain(0x88643a,3.4,[s*66,108,8],[s*54,186,36],[s*22,232,52],[0,240,54])
  gem(p,gold,0,242,55,7)
  chinBeard(p,m,false,244)
 }else if(id==='moritsuna'){
  // Garrison Captain (152): silver-grey hair + dark steel kabuto with square gold brow plaque & tall forked V-horn maedate.
  recedeCap(p,m,false)
  kabuto(p,0x30475e,gold,'fork')
 }else if(id==='hanzo'){
  // HQ Shinobi Guard (168): NO long back hair! Short spiky crown + deep violet shinobi headband with metal brow plate + side tail + violet lower mask.
  cap(p,m)
  for(let i=0;i<8;i++){
   const a=i*tau/8
   tube(m,[Math.sin(a)*38,80,Math.cos(a)*34-8],[Math.sin(a)*62,48+(i%2)*10,Math.cos(a)*54-14],14,2,5)
  }
  const cloth=0x51365c
  band(p,cloth,96,70)
  box(0x9ca4b4,-26,26,99,119,60,68,2)
  gem(p,cloth,-66,112,-34,16,15,14,7)
  tail(p,cloth,-70,114,-36,-1)
  loft(cloth,[176,0,60,-46,62,8],[204,0,62,-48,66,9],[244,0,44,-46,52,6])
 }else if(id==='kaede'){
  // Bow Captain (174): soft draped forest-green archer cowl/hood + feminine dark side bangs + green half-mask.
  cap(p,m)
  // Feminine hair sweeping gently across left brow inside hood
  loft(m,[98,10,20,34,60,4],[122,26,16,40,62,3],[150,42,7,38,52,2])
  const hood=0x2d5346,fold=0x213d34
  loft(hood,[40,0,42,-66,24,14],[68,0,72,-84,56,18],[108,0,80,-88,64,16],[140,0,76,-84,38,14])
  loft(hood,[112,0,76,-88,-16,14],[184,0,76,-94,-24,12],[242,0,72,-86,-30,10])
  for(const s of sides){
   loft(fold,[82,s*62,14,-44,44,5],[152,s*68,16,-62,34,5],[234,s*68,18,-56,28,5])
  }
  loft(0x3a6454,[178,0,58,-38,60,8],[204,0,60,-44,64,8],[246,0,42,-44,48,6])
 }else if(id==='naizen'){
  // Akoni Deputy General (176): giant crimson-and-gold horned kabuto + thick iron-grey full beard.
  recedeCap(p,m,false)
  kabuto(p,0x96342a,gold,'horns')
  chinBeard(p,m,true,262)

 // --- LATE-STAGE LOOKALIKE CLUSTERS ---
 }else if(id==='sohei'){
  // Sake Shopkeeper (148): jolly round bare-crown with taller upright chonmage bun.
  recedeCap(p,m,true)
  chonmage(p,m,white,false,-10)
 }else if(id==='sobei'){
  // River Merchant Boss (156): wide heavy-jowled high forehead + tight compact merchant chonmage.
  recedeCap(p,m,true)
  chonmage(p,m,gold,true,-2)
 }else if(id==='sohachi'){
  // Tenant Farmer (115): weathered shaved-sides crown + classic folded farmer chonmage.
  recedeCap(p,m,true)
  chonmage(p,m,0x8a7965,true,4)
 }else if(id==='yagoro'){
  // Gambling Boss Giant (126): gleaming bald dome + huge full rounded black beard.
  chinBeard(p,m,true,264)
 }else if(id==='tetsunosuke'){
  // Master Blacksmith Giant (175): bald dome (spiral temple tattoo drawn in face.js + side loft here).
  for(const [y1,y2,z1,z2] of [[106,114,4,34],[114,132,26,34],[124,132,8,30],[114,126,8,16]]){
   box(ink,-56,-52,y1,y2,z1,z2,0)
  }
 }else if(id==='tomekichi'){
  // Rogue Jailer (159): bare bald brute dome (war paint drawn in face.js).
 }else if(id==='juzo'){
  // Naval Captain (154): tall wide flared navy-and-gold naval jingasa + massive bushy black beard.
  cap(p,m)
  tube(0x213654,[0,34,-6],[0,104,-6],16,124,14)
  tube(gold,[0,99,-6],[0,109,-6],122,127,14)
  gem(p,glint,0,72,58,14,14,7,8)
  for(const s of sides)chain(gold,4,[s*68,108,8],[s*56,184,34],[s*26,230,52],[0,238,54])
  chinBeard(p,m,true,260)
 }else if(id==='kiyotaka'){
  // Cavalry Captain (163): sleek black hair + navy-and-gold crescent-moon kabuto.
  recedeCap(p,m,false)
  kabuto(p,0x273558,gold,'crescent')
 }else if(id==='genjuro'){
  // Fort Boss (166): twisted dark-indigo bandit bandana + spiky wild bangs bursting above & below.
  cap(p,m)
  for(let i=0;i<10;i++){
   const a=i*tau/10
   tube(m,[Math.sin(a)*44,82,Math.cos(a)*36-8],[Math.sin(a)*76,42+(i%3)*9,Math.cos(a)*58-16],17,2,5)
  }
  for(let i=-2;i<=2;i++)tuft(p,m,i<0?-1:1,i*18,100,48,10,44+Math.abs(i)*8)
  if(!stripped){
   const cloth=0x2d4468
   band(p,cloth,94,72)
   gem(p,cloth,-68,108,-18,19,17,16,7)
   tail(p,cloth,-72,110,-20,-1)
  }
 }else if(id==='tadanobu'){
  // Loyal Retainer (128/129): tall swept samurai hair + elevated knot + thick dense full black beard.
  cap(p,m)
  for(const s of sides){
   loft(m,[92,s*52,14,-44,44,4],[124,s*64,14,-44,36,4],[164,s*58,10,-32,32,3])
  }
  crest(p,m,c.id==='129'?white:gold,4)
  chinBeard(p,m,true,260)
 }else if(id==='rikizo'){
  // Sumo Wrestler (131): oiled flat ginkgo-leaf oicho-mage topknot over wide sumo head.
  recedeCap(p,m,false)
  // Wide fan-shaped ginkgo leaf topknot resting forward on crown
  p.tube(white,[0,74,-52],[0,62,-56],16,17,8)
  loft(m,[38,0,18,-62,-22,6],[46,0,38,-56,28,10],[62,0,40,-52,32,10],[72,0,26,-44,24,7])
 }else if(id==='hachiro'){
  // Water Bandit (155): spiky black hair + twisted cobalt-blue pirate bandana with side knot (NO ponytail!).
  cap(p,m)
  for(let i=0;i<9;i++){
   const a=i*tau/9
   tube(m,[Math.sin(a)*42,84,Math.cos(a)*34-8],[Math.sin(a)*70,46+(i%2)*11,Math.cos(a)*54-14],15,2,5)
  }
  if(!stripped){
   const cloth=0x3978ae
   band(p,cloth,96,71)
   gem(p,cloth,68,108,-16,17,16,15,7)
   tail(p,cloth,72,110,-18,1)
  }
 }else if(id==='seikichi'){
  // Smuggler (160): styled floppy tousled chestnut hair swept organically across brow & temples (NO starburst cones!).
  cap(p,m)
  const hi=0x6b4335
  // Swept layered floppy locks
  loft(m,[64,0,46,-54,40,12],[86,-8,62,-64,58,14],[108,-14,64,-62,62,12])
  loft(hi,[72,-18,24,18,58,6],[98,-26,22,34,66,5],[128,-38,12,40,62,3],[150,-44,3,42,50,1])
  loft(m,[80,20,22,22,56,6],[110,36,18,32,62,4],[142,48,8,34,52,2])
  for(const s of sides)tuft(p,m,s,s*54,114,14,12,72)
 }else if(id==='kurando'){
  // Horse Thief (162): wild high-tied spiky ponytail + bright orange headband + jagged front locks.
  cap(p,m)
  for(let i=-2;i<=2;i++)tuft(p,m,i<0?-1:1,i*17,96,46,11,50+(i%2)*14)
  crest(p,m,0xc2692c,2)
  // Spiky flaring ponytail tufts
  for(let j=0;j<5;j++)tube(m,[0,36,-72],[(-2+j)*28,76+j*12,-132],18,3,5)
  if(!stripped){
   band(p,0xc2692c,98,70)
   gem(p,0xc2692c,66,110,-24,16,15,14,7)
   tail(p,0xc2692c,70,112,-26,1)
  }
 }else if(id==='tsuru'){
  // Displaced Villager (164): base costume has prop:'patch', so keep her dusty-rose rural shawl-hood except in prison!
  cap(p,m)
  partBangs(p,m,74,0x73493b)
  if(prop!=='prison'){
   const shawl=0xa97276,patch=0x8d5e63
   loft(shawl,[46,0,40,-62,22,14],[74,0,70,-82,56,16],[112,0,78,-86,62,16],[146,0,74,-82,34,12])
   loft(shawl,[114,0,74,-86,-18,14],[186,0,72,-90,-26,12],[238,0,66,-82,-32,10])
   for(const s of sides)loft(s>0?shawl:patch,[88,s*60,13,-42,40,5],[158,s*66,15,-60,32,5],[230,s*64,16,-54,26,4])
  }else{
   loft(m,[126,0,58,-68,-24,10],[220,0,54,-74,-38,8],[296,0,40,-76,-52,5])
  }
 }else if(id==='nikichi'){
  // Lumberyard Bruiser (127): short cropped spiky black hair + crisp white knotted hachimaki (NO ponytail!).
  cap(p,m)
  for(let i=0;i<10;i++){
   const a=i*tau/10
   tube(m,[Math.sin(a)*40,80,Math.cos(a)*34-6],[Math.sin(a)*58,52+(i%2)*8,Math.cos(a)*50-10],14,3,5)
  }
  if(!stripped){
   band(p,white,98,69)
   gem(p,white,-64,110,-28,16,16,14,7)
   tail(p,white,-68,112,-30,-1)
  }
 }else if(id==='matsu'){
  // Ranch Manager (161, 51yo): sturdy crimson ane-san-kaburi tied headwrap + silver-streaked wisps (contrasts 121 Akane!).
  cap(p,m)
  const cloth=0xb3342e,darkCloth=0x872420
  loft(cloth,[48,0,42,-60,24,13],[72,0,68,-78,52,16],[104,0,75,-82,62,16],[122,0,72,-80,44,12])
  loft(darkCloth,[102,0,76,-83,63,16],[112,0,76,-83,63,16])
  gem(p,cloth,0,126,-78,34,26,22,8)
  tail(p,cloth,-32,126,-80,-1)
  // Silver-streaked temple wisps tucked cleanly under kerchief
  for(const s of sides)loft(0xc8c0bc,[116,s*54,7,14,42,3],[156,s*56,5,12,32,2])
 }else if(id==='ichibei'){
  // Lumberyard Steward (134, 54yo): iron-grey receding temples + tall austere topknot.
  recedeCap(p,m,true)
  chonmage(p,m,gold,false,2)
 }else if(id==='kanemitsu'){
  // Dike Supervisor Elder (167, 64yo): tall traditional black lacquer eboshi cap fitting flush + long pointed white beard.
  cap(p,m)
  loft(0x21202c,[4,0,22,-42,20,8],[32,0,38,-56,38,10],[68,0,56,-66,54,14],[106,0,68,-72,62,16])
  loft(0x3a3748,[98,0,69,-73,63,16],[108,0,69,-73,63,16])
  for(const s of sides)chain(white,3.2,[s*58,108,12],[s*50,186,36],[s*18,232,52],[0,240,54])
  // Long pointed scholar beard
  loft(m,[214,0,28,28,56,5],[242,0,20,24,55,5],[278,0,9,30,49,3],[294,0,2,34,44,1])
 }else if(id==='hatsune'){
  // Master Carpenter Elder (169, 68yo): folded dark-indigo work kerchief fitting smoothly + snowy-white hair & neat granny bun.
  cap(p,m)
  const cloth=0x283d58
  loft(cloth,[50,0,42,-58,24,13],[72,0,68,-78,52,16],[104,0,75,-80,63,16],[118,0,72,-78,44,14])
  loft(0x1b2b40,[102,0,76,-81,64,16],[110,0,76,-81,64,16])
  gem(p,m,0,144,-76,34,30,26,9)
  for(const s of sides)loft(m,[112,s*54,8,12,42,3],[156,s*55,5,10,32,2])

 // --- NAMED TOWN ARTISANS (SILHOUETTE & PORTRAIT LIKENESSES) ---
 }else if(id==='saki'){
  // Waitress Wakamatsu Saki (101, f21): youthful low-side bun with cream-ivory ribbon bow clearly peeking on viewer's left.
  cap(p,m)
  const hi=0x573733
  partBangs(p,m,54,hi)
  // Soft wispy central brow locks stopping well above brows (y<=124)
  loft(hi,[84,-10,9,36,58,3],[108,-14,7,44,61,2],[122,-18,2,48,57,1])
  loft(m,[86,10,8,36,58,3],[108,16,6,44,60,2],[120,20,2,48,56,1])
  // Side-angled youthful bun behind right ear (-X) + prominent cream ribbon bow & tails
  gem(p,m,-56,128,-24,30,29,25,9)
  tube(0xf0e6ce,[-44,110,-16],[-66,116,-14],12,12,7)
  gem(p,0xf5ebd5,-74,104,-8,16,12,11,6)
  gem(p,0xe5d9be,-72,124,-14,15,11,11,6)
  tail(p,0xf0e6ce,-66,124,-18,-1)
 }else if(id==='sachi'){
  // Sawyer Hiyama Sachi (104, f28): vermilion folded work headscarf knotted at back-left + curved parted dark bangs (ceremony-104.webp).
  cap(p,m)
  const hi=0x5a372f
  partBangs(p,m,64,hi)
  if(prop!=='prison'){
   const cloth=0xb82e30,fold=0x8e2023
   loft(cloth,[48,0,42,-62,20,14],[70,0,68,-78,52,16],[102,0,74,-82,62,16],[115,0,72,-80,46,14])
   loft(fold,[98,0,75,-83,63,16],[108,0,75,-83,63,16])
   gem(p,cloth,-60,118,-36,20,18,16,7)
   tail(p,cloth,-64,120,-38,-1)
  }
  gem(p,m,0,136,-72,30,26,22,8)
 }else if(id==='genpachi'){
  // Master Joiner Kimura Genpachi (107, m63): high receding snowy-white temples + small white topknot with gold cord (ceremony-107.webp).
  recedeCap(p,m,true)
  const shade=0xbcb6b0
  for(const s of sides){
   loft(m,[88,s*48,12,-46,34,4],[120,s*58,10,-46,24,4],[160,s*56,6,-38,8,3])
   loft(shade,[106,s*56,6,-20,20,3],[144,s*55,4,-12,12,2])
  }
  loft(m,[68,0,34,-54,-14,8],[84,0,45,-60,-16,9])
  tube(gold,[0,66,-34],[0,51,-42],16,17,9)
  loft(m,[22,0,17,-62,-26,7],[38,0,25,-69,-20,8],[52,0,19,-61,-26,6])
 }else if(id==='koharu'){
  // Woodworker Kashiwagi Koharu (108, f30): rich chestnut high bouncy ponytail sweeping clearly left + feathered parted bangs (busts/108.webp).
  cap(p,m)
  const hi=0x7a4f3e
  partBangs(p,m,76,hi)
  // High bouncy wavy ponytail sweeping out to viewer's left (-X) so silhouette contrasts 110 & 121
  tube(0x88563c,[0,62,-32],[-10,42,-52],21,23,9)
  loft(m,[18,-4,26,-64,-24,9],[42,-18,36,-90,-26,10],[86,-36,40,-108,-40,10],
   [146,-48,34,-118,-56,9],[206,-54,24,-120,-70,7],[258,-56,8,-112,-82,3])
  loft(hi,[38,-22,22,-92,-38,6],[98,-40,24,-112,-54,6],[164,-50,18,-120,-68,5])
 }else if(id==='sumi'){
  // Master Builder Miyamoto Sumi (110, f34): sleek jet-black swept-back high formal builder knot + indigo/gold tie + horizontal wood pin.
  cap(p,m)
  const hi=0x332d42
  // Clean taut swept-back side wings + crisp minimal single right-temple sweep (no fluffy bangs)
  for(const s of sides){
   loft(m,[86,s*46,12,-46,36,4],[118,s*58,10,-48,26,4],[152,s*55,6,-44,12,3])
  }
  loft(hi,[82,10,14,34,58,4],[106,28,12,38,60,3],[128,44,6,36,52,2])
  // Tall taut builder's folded knot on crown + royal-blue & gold cord + horizontal wood kanzashi measure pin
  tube(0x315992,[0,74,-24],[0,56,-34],20,22,9)
  tube(gold,[0,66,-28],[0,60,-31],22.5,22.5,9)
  loft(m,[14,0,22,-56,-12,7],[34,0,32,-68,-8,9],[54,0,26,-62,-16,8])
  tube(0x9c6238,[-92,42,-36],[92,42,-36],4.2,4.2,6)
  gem(p,gold,-94,42,-36,7.5,7.5,7.5,6)
  gem(p,gold,94,42,-36,7.5,7.5,7.5,6)
 }else if(id==='shosuke'){
  // Elder Rice Farmer Inada Shosuke (111, m65): broad woven conical sugegasa hat + neat white temple hair + pointed white beard (ceremony-111.webp).
  cap(p,m)
  // Soft symmetrical white hair framing temples under straw hat (no jagged male lock)
  for(const s of sides){
   loft(m,[98,s*46,14,-44,36,4],[130,s*58,11,-46,24,4],[164,s*56,6,-42,8,3])
  }
  if(prop!=='prison'){
   tube(0xc99c58,[0,34,-6],[0,96,-6],15,126,14)
   tube(0x9a6d36,[0,94,-6],[0,104,-6],126,132,14)
   tube(0x885c2d,[0,29,-6],[0,38,-6],12,20,10)
   for(const s of sides)chain(white,3,[s*66,104,8],[s*54,186,36],[s*22,232,52],[0,240,54])
  }
  chinBeard(p,m,false,260)
 }else if(id==='ume'){
  // Nurserywoman Wakabayashi Ume (112, f43): cream-ivory folded rural kerchief + soft parted dark hair framing temples cleanly.
  cap(p,m)
  partBangs(p,m,60,0x4c3435)
  if(prop!=='prison'){
   const cloth=0xf0e0c6,trim=0xd4c1a3
   loft(cloth,[45,0,34,-56,16,14],[66,0,66,-76,48,16],[102,0,75,-82,62,16],[115,0,73,-80,46,14])
   loft(trim,[101,0,76,-83,63,16],[109,0,76,-83,63,16])
   gem(p,cloth,0,126,-78,30,24,20,8)
   tail(p,cloth,30,126,-80,1)
  }
  gem(p,m,0,144,-74,28,24,20,8)
 }else if(id==='harukichi'){
  // Young Farmer Tabata Harukichi (113, m23): neat short brown topknot + curved side forelock + dark-indigo hachimaki with right-side bow (ceremony-113.webp).
  cap(p,m)
  const hi=0x754938
  // Soft curved youthful forelock on viewer's left (stays clear of eye)
  loft(hi,[84,-16,12,30,58,4],[110,-32,12,34,62,4],[136,-48,8,30,52,3],[160,-54,3,26,38,1])
  for(const s of sides)loft(m,[110,s*52,10,-40,34,3],[152,s*54,6,-36,20,2])
  // Neat rounded high topknot tied with indigo cord
  tube(0x364a7a,[0,72,-28],[0,58,-34],19,20,9)
  loft(m,[24,0,20,-54,-16,7],[42,0,28,-62,-12,9],[58,0,22,-56,-18,7])
  if(prop!=='prison'){
   const cloth=0x364a7a
   band(p,cloth,98,70)
   gem(p,cloth,68,110,-10,17,16,15,7)
   tail(p,cloth,70,112,-12,1)
  }
 }else if(id==='shizu'){
  // Silkworm Elder Kuwahara Shizu (116, f65): soft parted snowy-white waves + low rounded back-nape chignon + warm tortoiseshell comb (contrasts 125).
  cap(p,m)
  const shade=0xc9c3bc
  for(const s of sides){
   loft(m,[82,s*26,18,16,55,5],[112,s*52,14,-44,44,5],[152,s*57,10,-48,24,4],[182,s*52,5,-44,4,2])
   loft(shade,[96,s*42,10,22,52,3],[132,s*54,6,14,36,2])
  }
  // Low gentle grandma bun at nape + warm tortoiseshell comb arching cleanly atop crown
  gem(p,m,0,144,-76,36,30,28,9)
  loft(0xb66828,[54,0,26,6,26,5],[68,0,30,12,32,5])
  loft(gold,[58,0,28,12,28,4],[63,0,28,12,28,4])
 }else if(id==='isuke'){
  // Veteran Miner Kanayama Isuke (117, m63): ochre wrapped miner's bandana with left knot & tails + silver temple hair + trimmed goatee (busts/117.webp).
  cap(p,m)
  // Swept silver-grey temple tufts peeking clearly under ochre bandana
  for(const s of sides){
   loft(m,[106,s*52,12,-46,34,4],[136,s*62,10,-46,28,4],[164,s*56,6,-40,12,3])
  }
  if(prop!=='prison'){
   const cloth=0xc99238,fold=0xa27026
   loft(cloth,[46,0,44,-62,24,14],[68,0,68,-78,52,16],[98,0,75,-82,62,16],[112,0,73,-80,54,14])
   loft(fold,[82,0,74,-81,60,16],[89,0,74,-81,60,16])
   loft(fold,[104,0,75,-82,63,16],[111,0,75,-82,63,16])
   gem(p,cloth,-64,104,-24,22,20,18,8)
   tail(p,cloth,-68,110,-26,-1)
  }
  chinBeard(p,m,false,248)
 }else if(id==='fumi'){
  // Iron Prospector Sunagawa Fumi (118, f25): high dark-brown bun + narrow slate headband with left tail + long right-cheek forelock (ceremony-118.webp).
  cap(p,m)
  const hi=0x52362d
  // High rounded bun tied with tan cord (no hanging ponytail)
  tube(0xc59a5c,[0,74,-22],[0,60,-28],22,23,9)
  loft(m,[18,0,24,-54,-6,8],[38,0,34,-64,-2,10],[58,0,28,-58,-8,9])
  // Long curved forelock sweeping down viewer's left cheek cleanly outside eye
  loft(hi,[80,-10,14,28,58,4],[108,-36,14,32,62,4],[144,-54,9,24,52,3],[184,-58,5,20,40,2],[214,-54,2,20,30,1])
  loft(m,[96,36,14,20,56,4],[136,54,8,16,44,3],[172,56,3,16,30,1])
  if(prop!=='prison'){
   const cloth=0x667486,trim=0x4a5768
   band(p,cloth,94,71)
   loft(trim,[112,0,72,-73,65,18],[117,0,72,-73,65,18])
   gem(p,cloth,-66,108,-32,16,14,14,7)
   tail(p,cloth,-70,110,-34,-1)
  }
 }else if(id==='juro'){
  // Ranch Herdsman Makino Juro (120, m29): tousled shaggy chestnut hair (NO topknot!) + tilted cream headband knotted on viewer's left.
  cap(p,m)
  const hi=0x6f4738
  // Windswept tousled top & choppy nape locks (clearly distinct from 105 spiky & 113 topknot)
  for(let i=0;i<7;i++){
   const a=-1.4+i*.46,x=Math.sin(a)*46,z=-Math.cos(a)*36-4
   loft(i%2?m:hi,[62+(i%2)*6,x*.7,12,z-12,z+14,4],[84,x*1.12,15,z-16,z+14,5],[116,x*1.28,8,z-18,z+6,3])
  }
  loft(hi,[84,-8,16,32,60,4],[108,10,18,38,63,4],[126,28,10,42,59,3])
  for(const s of sides)tuft(p,m,s,s*54,116,14,11,68)
  if(prop!=='prison'){
   const cloth=0xf2e4c4,trim=0xc7a876
   band(p,cloth,97,71)
   loft(trim,[114,0,72,-73,65,18],[119,0,72,-73,65,18])
   gem(p,cloth,-68,108,-12,18,17,15,7)
   tail(p,cloth,-72,110,-14,-1)
  }
 }else if(id==='akane'){
  // Horse Trainer Kurama Akane (121, f28): rich auburn high flaring rider ponytail sweeping clearly right + crimson-gold tie + dynamic bangs.
  cap(p,m)
  const hi=0x884234
  // Swept asymmetrical rider bangs clearing both eyes cleanly
  loft(hi,[82,12,18,28,58,4],[106,-14,22,36,63,5],[128,-42,14,34,58,4],[158,-56,6,26,44,2])
  loft(m,[92,34,15,24,58,4],[130,54,10,18,48,3],[172,58,5,16,34,2])
  // High flaring athletic ponytail angled cleanly to viewer's right (+X) — mirrors & separates from 108!
  tube(0xc93235,[0,60,-30],[14,36,-48],22,24,9)
  tube(gold,[6,49,-38],[10,43,-43],24.5,24.5,9)
  loft(m,[12,10,24,-62,-20,8],[38,30,36,-90,-22,10],[88,48,38,-110,-40,10],
   [152,58,30,-120,-58,8],[216,62,18,-118,-74,6],[262,64,6,-108,-84,2])
  loft(hi,[36,34,20,-92,-36,5],[102,52,22,-114,-54,5],[172,60,14,-120,-68,4])
  gem(p,0xc93235,28,44,-44,14,12,12,6)
  tail(p,0xc93235,26,48,-48,1)
 }else if(id==='soan'){
  // Wood Store Keeper Kurata Soan (122, m60): dignified swept receding snowy-white hair + gold-banded small topknot (ceremony-122.webp).
  recedeCap(p,m,false)
  const shade=0xbcb6b0
  for(const s of sides){
   loft(m,[86,s*48,14,-48,38,5],[120,s*60,12,-50,28,5],[162,s*57,7,-44,10,3])
   loft(shade,[106,s*58,7,-22,22,3],[146,s*56,4,-14,14,2])
  }
  loft(m,[64,0,38,-56,-12,9],[84,0,50,-62,-12,10])
  tube(gold,[0,66,-32],[0,52,-40],17,18,9)
  loft(m,[22,0,18,-60,-22,7],[38,0,26,-68,-18,8],[52,0,20,-60,-24,6])
 }else if(id==='hagi'){
  // Bookkeeper Masuda Hagi (123, f25): sleek high black bun + gold collar + diagonal gold pin + coral sakura flower at upper-right (ceremony-123.webp).
  cap(p,m)
  const hi=0x372d3d
  partBangs(p,m,64,hi)
  // High sleek centered top-bun with broad gold collar
  tube(gold,[0,74,-22],[0,58,-28],22,24,9)
  loft(m,[18,0,24,-54,-8,8],[38,0,34,-64,-2,10],[58,0,28,-58,-10,9])
  // Fine diagonal gold kanzashi pin + crisp 5-petal coral-red sakura flower on viewer's right (+X)
  tube(gold,[6,56,-12],[78,24,-18],3.5,2.5,6)
  for(let i=0;i<5;i++){
   const a=i*tau/5
   gem(p,0xe04a42,46+Math.cos(a)*10,92+Math.sin(a)*10,34,6.5,6.5,5.5,5)
  }
  gem(p,glint,46,92,39,5,5,4.5,5)
 }else if(id==='yoshino'){
  // Rice Store Supervisor Yoneyama Yoshino (125, f56): sturdy swept silver-grey double updo + gold collar, pin & golden plum flower (ceremony-125.webp).
  cap(p,m)
  const shade=0xb5afa9
  for(const s of sides){
   loft(m,[82,s*46,16,-48,38,5],[118,s*60,14,-52,26,5],[156,s*57,9,-46,12,4])
  }
  // Smooth curved silver face-framing strand on viewer's left (stays cleanly outside eye)
  loft(m,[82,-18,14,28,58,4],[114,-44,11,28,58,4],[152,-54,7,22,46,3],[188,-54,3,18,32,1])
  loft(shade,[88,22,14,28,56,4],[116,46,10,24,52,3])
  // Tall double-tiered supervisor updo + gold collar + diagonal gold pin + 5-petal golden plum flower
  tube(gold,[0,74,-26],[0,58,-32],21,23,9)
  loft(m,[18,0,23,-58,-12,8],[38,0,33,-68,-8,10],[58,0,27,-62,-16,9])
  gem(p,shade,0,98,-66,34,28,24,9)
  tube(gold,[8,54,-16],[80,22,-22],3.5,2.5,6)
  for(let i=0;i<5;i++){
   const a=i*tau/5
   gem(p,0xf0b83a,46+Math.cos(a)*10,88+Math.sin(a)*10,38,6.8,6.8,5.8,5)
  }
  gem(p,glint,46,88,43,5,5,4.5,5)
 }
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
 if(id==='genzo'){
  // Twin vertical dark leather shoulder straps/suspenders matching full/139.webp.
  for(const s of sides){
   p.chain(0x4b3830,10,[s*58,248,-46],[s*60,248,38],[s*58,310,80],[s*56,422,82])
   p.chain(0x4b3830,9,[s*58,252,-46],[s*56,334,-74],[s*54,424,-74])
   p.box(0x886845,s*58-9,s*58+9,326,342,82,88,1)
  }
 }
 if(id==='chiyo'){
  // Brass chest buckle on her jitte strap + thick braided crimson obi sash & hanging tassels.
  p.box(gold,30,52,312,332,84,93,2)
  p.box(0xb83038,-108,108,424,462,-76,88,6)
  for(const s of sides){
   p.tube(0xc9383f,[s*20,456,88],[s*26,522,90],9,12,6)
  }
 }
 if(id==='shigenobu'){
  // Tall charcoal-indigo stand-up collar with gold trim stitches + thick draped crimson scarf/cloak.
  p.loft(0x2b2535,[220,0,58,-64,46,8],[248,0,66,-68,54,8])
  for(const s of sides)p.chain(gold,2.5,[s*48,226,46],[s*54,244,50])
  p.loft(0x7c2534,[238,0,70,-74,56,12],[264,0,94,-82,78,12],[292,0,104,-88,90,12],[310,0,62,-76,94,10])
  p.chain(0x9a3644,13,[-94,268,34],[-52,296,86],[36,306,94],[106,268,36])
  p.tube(0x782332,[44,262,-62],[118,354,-142],24,14,5)
 }
 if(id==='aya'){
  // Sleek royal-blue kimono with crisp gold-trimmed V-lapels + gold back plum crest (NO boxy dark iron chest bars!).
  for(const s of sides){
   p.chain(gold,5,[62*s,250,44],[42*s,294,81],[6*s,348,86])
   p.chain(gold,4.5,[88*s,266,48],[78*s,292,82],[56*s,310,92])
   p.ring(gold,68*s,304,94,10,3.5,7)
  }
  p.ring(gold,0,334,-82,22,4,10)
  for(let i=0;i<5;i++)gem(p,gold,Math.sin(i*tau/5)*9,334+Math.cos(i*tau/5)*9,-82,6,6,4,5)
 }
 if(id==='shino'){
  // Heavy charcoal-indigo laced samurai do-maru chest & back armor with gold rivets.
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
 if(id==='suzu'){
  // Layered dark forest-green envoy cowl draped asymmetrically across shoulders + silver clasp pin.
  p.loft(0x3a483c,[238,0,66,-68,50,12],[264,0,98,-76,74,14],[294,0,90,-78,86,12],[318,0,46,-68,88,8])
  p.chain(0x4d5e4e,11,[-92,268,30],[-36,304,88],[46,294,88],[94,264,34])
  gem(p,0xd5dce2,-44,296,90,9,9,6,6)
 }
 if(id==='kuro'){
  // Warden dark slate mantle with vertical gold frog-clasp closures down the center.
  p.loft(0x222633,[236,0,72,-70,54,10],[266,0,102,-74,78,10])
  for(let j=0;j<3;j++){
   const y=296+j*36
   p.box(gold,-28,28,y,y+8,84,96,2)
   gem(p,glint,0,y+4,97,6,6,5,6)
  }
 }
 if(id==='sohei'){
  // Crisp folded white-and-navy sake brewer's tenugui towel draped flat down both sides of collar.
  for(const s of sides){
   p.chain(white,12,[s*54,244,-44],[s*54,248,38],[s*50,308,84],[s*46,396,86])
   p.box(0x2d3b5c,s*46-11,s*46+11,368,380,86,96,1)
  }
 }
 if(id==='sobei'){
  // Rich merchant haori with thick braided golden haori-himo chest cord & twin large gold tassels.
  p.chain(gold,7,[-58,342,84],[0,362,92],[58,342,84])
  gem(p,glint,0,362,94,10,9,8,7)
  for(const s of sides)p.tube(gold,[s*12,366,92],[s*22,404,92],5,9,6)
 }
 if(id==='tetsunosuke'){
  // Heavy iron-studded blacksmith cuirass + high raised twisted white-and-gold rope coils over shoulders.
  p.loft(0x2b2931,[232,0,92,-76,62,10],[266,0,122,-80,86,10])
  for(const s of sides){
   p.chain(0xe8d9be,14,[s*84,234,-42],[s*80,238,44],[s*58,312,94])
   p.chain(gold,9,[s*92,240,-40],[s*88,244,46],[s*64,318,96])
  }
  p.box(0x2b2931,-86,86,296,416,80,98,4)
  for(let i=-2;i<=2;i++)gem(p,gold,i*30,314,99,6.5,6.5,4.5,6)
 }
 if(id==='yagoro'){
  // Keep ALL yagoro coat additions at z >= -76 so battle soldier.ts equipAxe (z < -84) detaches ONLY his axe!
  p.loft(0x5c2321,[244,0,104,-72,66,10],[276,0,114,-74,84,10])
  for(const s of sides){
   p.chain(0xe6d3b2,9,[s*68,256,48],[s*46,312,88],[s*24,376,90])
  }
 }
 if(id==='naizen'){
  // Heavy crimson-and-gold laced o-yoroi collar & grand chest plates.
  p.loft(0x882c24,[236,0,84,-76,58,10],[268,0,112,-80,84,10])
  for(let j=0;j<4;j++){
   const y=296+j*34
   p.box(0x7e2520,-98,98,y,y+30,78,98,5)
   p.box(gold,-94,94,y+24,y+29,96,101,1)
  }
 }
 if(id==='tadanobu'&&c.id==='128'){
  // Chunky wrapped burnt-orange wool muffler matching raider-128.webp.
  p.loft(0xb85b33,[226,0,68,-70,56,12],[258,0,98,-80,82,14],[294,0,92,-84,92,14],[318,0,50,-70,94,10])
  p.chain(0xd16e3e,13,[-86,274,40],[0,304,96],[86,274,40])
 }
 if(id==='genjuro'){
  // Thick braided bandit rope strap + ragged dark fur shoulder tuft.
  p.chain(0xdfd0b4,12,[-94,260,-36],[-86,262,56],[0,330,92],[84,418,88])
  for(let i=0;i<4;i++)p.tube(0x3a323e,[-88-i*6,246,-36+i*24],[-118-i*4,274,-32+i*26],16,3,5)
 }
 if(id==='hachiro'){
  // Thick coiled ivory ship-rope slung across chest matching busts/155.webp.
  for(let k=0;k<3;k++){
   const o=k*13
   p.chain(k%2?0xded3be:0xf3ead8,9,[-92+o*.6,262,48],[-32+o*.4,324,92+k*2],[78+o*.4,424,88+k*2])
  }
 }
 if(id==='seikichi'){
  // Rich turquoise-teal draped smuggler scarf matching raider-160.webp.
  p.loft(0x379698,[234,0,66,-68,52,12],[264,0,90,-74,78,12],[298,0,76,-76,88,12],[322,0,42,-62,90,8])
  p.tube(0x2a787b,[-24,296,86],[-42,392,92],16,12,6)
 }
 if(id==='rikizo'){
  // Thick white sumo tsuna rope belt with dangling shide tabs.
  p.loft(white,[416,0,114,-82,92,10],[456,0,116,-84,94,10])
  for(let i=-2;i<=2;i++)p.box(white,i*36-8,i*36+8,452,492,90,98,1)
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
 }else if(id==='aya'){
  // Sleek tapered layered shoulder plates with delicate gold cord trim (lighter than shino).
  for(let j=0;j<2;j++){
   const y=258+j*36
   p.loft(0x27477e,[y,(152+j*4)*s,48,-76,52,6],[y+28,(155+j*4)*s,50,-80,54,6])
   p.loft(gold,[y+25,(155+j*4)*s,51,-81,55,6],[y+31,(155+j*4)*s,51,-81,55,6])
  }
 }else if(id==='shino'){
  for(let j=0;j<3;j++){
   const y=261+j*33
   p.loft(c.accent,[y+26,(156+j*4)*s,50,-84,57,6],[y+33,(156+j*4)*s,50,-84,57,6])
   for(const z of [-86,60])for(let i=-1;i<=1;i++)p.box(gold,x+24*i-4,x+24*i+4,y+10,y+23,z-3,z+3,1)
  }
 }else if(id==='naizen'){
  // Broad heavy crimson o-sode pauldrons with bold gold studs.
  for(let j=0;j<3;j++){
   const y=256+j*36
   p.loft(0x8c2a22,[y,(156+j*5)*s,54,-86,60,6],[y+32,(160+j*5)*s,56,-88,62,6])
   p.loft(gold,[y+28,(160+j*5)*s,57,-89,63,6],[y+34,(160+j*5)*s,57,-89,63,6])
  }
 }else if(id==='juzo'){
  // Naval captain navy-and-gold trimmed pauldrons.
  for(let j=0;j<2;j++){
   const y=260+j*36
   p.loft(0x233858,[y,(154+j*4)*s,50,-80,56,6],[y+30,(157+j*4)*s,52,-82,58,6])
   p.loft(gold,[y+26,(157+j*4)*s,53,-83,59,6],[y+32,(157+j*4)*s,53,-83,59,6])
  }
 }else if(id==='tetsunosuke'){
  // Raised riveted heavy blacksmith iron shoulder pauldrons with bold gold rims matching busts/175.webp.
  for(let j=0;j<3;j++){
   const y=242+j*36
   p.loft(0x2d2a33,[y,(160+j*5)*s,58,-88,62,6],[y+30,(164+j*5)*s,60,-90,64,6])
   p.loft(gold,[y+26,(164+j*5)*s,61,-91,65,6],[y+33,(164+j*5)*s,61,-91,65,6])
  }
 }else if(id==='kaede'&&s<0){
  // Quilted brown leather archery guard on right shoulder.
  p.loft(0x5c3e2b,[254,-150,48,-76,52,6],[316,-154,50,-80,54,6])
  p.box(gold,-196,-108,284,290,52,58,1)
 }else if(id==='araki'){
  p.loft(0x49384c,[234,127*s,15,-41,28,9],[262,144*s,58,-71,52,13],[289,148*s,55,-75,54,12])
  for(let i=0;i<4;i++)p.tube(i%2?0x49384c:0x372c3f,[170*s,252,-56+33*i],[218*s,302+7*(i%2),-70+i*40],21,2,5)
 }else if(id==='heir'){
  wave(p,x,296,50,26)
  wave(p,x,329,-77,26)
 }
}

// Profiles whose bare forehead or scalp is exposed (never recess upper scalp).
const bareCrown=new Set([
 'gonroku','genzo','sohei','sobei','sohachi','ichibei','yagoro','tetsunosuke','tomekichi','rikizo',
 'genpachi','soan'
])

// Change only vertex positions, leaving every transform, reach and IK target
// untouched. Apply the same jaw deformation to the separately cached relief.
export function fitHead(g,c){
 const measures={
  kagehisa:[1.0,.94],chiyo:[.95,.87],genzo:[1.10,1.07],shigenobu:[1.04,.98],
  soji:[1.085,1.035],constable:[.955,.88],genji:[1.19,1.085],yashichi:[1,.87],jinroku:[1.1,1.03],aya:[.97,.89],
  ine:[1.14,1.04],shino:[1.025,.96],heir:[1,.91],denji:[1,.92],araki:[1.045,.99],
  tatsukichi:[1.23,1.04],gonroku:[1.05,1.12],
  suzu:[.95,.88],hatsu:[.96,.89],fuji:[.94,.88],chigusa:[.96,.89],kinu:[.96,.89],
  kuro:[1.08,1.04],moritsuna:[1.06,1.03],hanzo:[1.0,.95],kaede:[.95,.88],naizen:[1.14,1.09],
  yagoro:[1.15,1.12],tetsunosuke:[1.16,1.14],sohei:[1.16,1.08],sobei:[1.20,1.16],sohachi:[1.04,1.06],ichibei:[1.0,.95],
  juzo:[1.12,1.10],kiyotaka:[1.04,.98],genjuro:[1.04,.97],tadanobu:[1.08,1.05],rikizo:[1.24,1.16],
  hachiro:[1.06,1.02],tomekichi:[1.15,1.13],seikichi:[.98,.92],kurando:[1.03,.97],tsuru:[.94,.87],
  nikichi:[1.07,1.05],matsu:[1.06,1.03],kanemitsu:[.97,.92],hatsune:[.99,.94],
  saki:[.93,.86],sachi:[.96,.89],genpachi:[.96,.91],koharu:[.96,.89],sumi:[.97,.91],
  shosuke:[.98,.94],ume:[1.05,1.03],harukichi:[1.01,.95],shizu:[.98,.94],isuke:[1.06,1.03],
  fumi:[.95,.88],juro:[1.02,.97],akane:[.96,.88],soan:[1.03,1.01],hagi:[.95,.88],yoshino:[1.06,1.03]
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
 if(c.seed!==173&&!bareCrown.has(c.profile)){
  const scalp=n.Head.geometry.attributes.position
  for(let i=0;i<scalp.count;i++)if(scalp.getY(i)>.24){
   scalp.setX(i,scalp.getX(i)*.83);scalp.setZ(i,scalp.getZ(i)*.85)
  }
 }
 fitHead(n.Head.geometry,c);fitHead(n.Headdress.geometry,c)
 // Note: 154 (juzo), 163 (kiyotaka), 155 (hachiro) stay unscaled here so battle
 // alternate weapon paths stay bit-identical in tests/enemy-identities.mjs.
 const shape={
  chiyo:[.92,.90,.90],genzo:[1.06,1.08,1.05],shigenobu:[1.03,1.04,1.04],
  soji:[.94,.97,.94],constable:[.93,.92,.91],genji:[1.13,1.18,1.19],yashichi:[.94,.91,.85],jinroku:[1.06,1.07,1.09],
  aya:[.93,.92,.93],ine:[1.09,1.21,1.1],shino:[1.01,.99,.99],heir:[.97,.95,.93],denji:[.96,.93,.91],araki:[1.06,1.09,1.06],
  suzu:[.91,.90,.89],hatsu:[.92,.92,.90],fuji:[.94,.93,.92],chigusa:[.92,.91,.90],kinu:[.93,.92,.91],
  kuro:[1.08,1.08,1.06],sohei:[1.06,1.10,1.04],sobei:[1.18,1.24,1.12],sohachi:[.91,.90,.90],
  naizen:[1.10,1.12,1.10],yagoro:[1.14,1.14,1.12],tetsunosuke:[1.08,1.08,1.12],rikizo:[1.16,1.20,1.14],
  tsuru:[.91,.90,.89],matsu:[1.06,1.08,1.04],kanemitsu:[.94,.92,.92],hatsune:[.95,.94,.93],
  saki:[.91,.90,.89],sachi:[.93,.92,.91],genpachi:[.95,.93,.93],koharu:[.93,.92,.91],sumi:[.95,.94,.93],
  shosuke:[.95,.93,.93],ume:[1.06,1.08,1.04],shizu:[.95,.94,.93],isuke:[1.06,1.06,1.04],
  fumi:[.92,.91,.90],akane:[.93,.92,.91],soan:[1.02,1.02,1.01],hagi:[.91,.90,.89],yoshino:[1.06,1.07,1.04]
 }[c.profile]
 if(!shape)return
 const [w,z,s]=shape
 for(const name of ['Torso','Garment','Hips'])n[name].geometry.scale(w,1,z)
 for(const side of ['_L','_R']){
  for(const name of ['Arm','Forearm','Trim'])n[name+side].geometry.scale(s,1,s)
  for(const name of ['Leg','Shin','Coat'])n[name+side].geometry.scale(w,1,z)
 }
}
