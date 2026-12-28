import * as T from 'three'
import {actor} from '../kagehisa-block/motion/actor.js'
import {part} from '../kagehisa-block/model.js'
import {attachFace} from './face.js'
import {ids,roster} from './roster.js'
import {profileHead,profileCoat,profileArm,fitBody} from './likeness.js'

const gold=0xd6a652,ink=0x242333,paper=0xf7e7c7,iron=0x606476,wood=0x885132
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex()
const dark=(c,a=.44)=>mix(c,0x111424,a)
function fabric(c){
 const {main,inside,accent,hair,skin}=c
 const trouser=mix(main,0x131627,c.prop==='prison'?.32:.74)
 const lapel=dark(main,.6)
 return new Map([[0x233c58,main],[0x14293e,lapel],[0x46647c,mix(main,paper,.19)],
  [0x78a5a1,inside],[0x33625f,dark(inside)],[0xbad3bd,mix(inside,paper,.44)],
  [0x25293b,trouser],[0x404457,mix(trouser,main,.36)],[0x6b7283,mix(trouser,inside,.27)],[0x1d2031,dark(trouser)],[0x191f2c,dark(trouser,.5)],
  [0x863026,dark(accent)],[0xa53e2a,accent],[0xf2c784,mix(accent,paper,.25)],
  [0xd99b75,skin],[0x302929,hair],[0x211b1b,dark(hair)],[0x282121,dark(hair,.22)],[0x251e1d,dark(hair,.33)],[0x302827,hair],[0x292222,dark(hair,.2)],[0x261f1e,dark(hair,.16)],[0x272020,dark(hair,.2)]])
}

// Small faceted tubes follow the lashings, temari, tools and hair strands.
// Coordinates are in the same front / side guide as the rig.
function extras(parent,pivot,name){
 const p=part(parent,name,...pivot,pivot)
 const tube=(c,a,b,r,R=r,n=7)=>{
   const start=new T.Vector3(...a),end=new T.Vector3(...b)
   const u=end.clone().sub(start).normalize()
   const v=u.clone().cross(Math.abs(u.x)<.75?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
   const w=u.clone().cross(v)
   p.skin(c,[start,end].map((o,k)=>Array.from({length:n},(_,i)=>{
    const t=i*2*Math.PI/n,d=k?R:r
    return o.clone().addScaledVector(v,Math.cos(t)*d).addScaledVector(w,Math.sin(t)*d).toArray()
   })))
 }
 const chain=(c,r,...pts)=>pts.slice(1).forEach((b,i)=>tube(c,pts[i],b,r))
 const ring=(c,x,y,z,r,w,n=10)=>chain(c,w,...Array.from({length:n+1},(_,i)=>[x+r*Math.cos(Math.PI*2*i/n),y+r*Math.sin(Math.PI*2*i/n),z]))
 return {...p,tube,ring,chain}
}
function haircut(h,c){
 const group=extras(h,[0,235,0],'Headdress')
 if(c.profile){profileHead(group,c);group.finish();return}
 const {loft,box,tube,ring,chain,finish}=group
 const {style:k,hair:m,accent:a,main,sex,age,seed}=c
 if(['long','tail','loose','braid','tousle','wild','cap','wrap','flower','hood','mask'].includes(k)){
   for(const s of [-1,1]){
     const l=sex==='f'?64:44
     loft(m,[108,s*53,11,20,52,3],[142,s*58,6,15,45,3],[135+l,s*60,1,19,27,.4])
   }
 }
 // Soft parted feminine fringe for non-profiled female townsfolk (replaces Kagehisa's male bangs).
 if(sex==='f'&&['flower','tail','braid','hood','straw'].includes(k)&&age<55){
   for(const s of [-1,1]){
     loft(m,[90,s*20,17,26,56,4],[112,s*36,16,24,58,4],[134,s*48,8,22,50,3])
   }
 }
 if(k==='tail'||k==='wild'||(k==='band'&&sex==='f')){
   loft(m,[32,-4,17,-82,-49,5],[47,0,33,-106,-39,8],[78,0,27,-99,-33,6])
   loft(a,[60,0,28,-90,-31,5],[74,0,30,-90,-30,5])
   const l=k==='tail'?195:k==='wild'?118:84
   loft(m,[39,0,24,-108,-81,5],[66,6,36,-125,-80,5],[75+l*.45,14,29,-147,-98,7],[65+l*.87,28,17,-147,-106,7],[72+l,44,2,-130,-125,1])
   for(const s of [-1,1])tube(a,[0,70,-85],[s*46,126,-122],8,3.5,4)
 }else if(k==='band'){
   // Male headband workers/fighters: neat short bun or spiky tuft instead of a giant ponytail.
   if(seed%2===0){
     loft(m,[36,0,20,-58,-22,6],[58,0,26,-64,-24,7],[74,0,20,-58,-28,5])
     tube(a,[0,72,-34],[0,60,-40],18,19,8)
   }else{
     for(let i=0;i<6;i++){
       const t=i*Math.PI/3
       tube(m,[Math.sin(t)*34,82,Math.cos(t)*30-6],[Math.sin(t)*54,54+(i%2)*9,Math.cos(t)*46-12],13,2,5)
     }
   }
 }
 if(['band','wild'].includes(k)||c.id==='142'||c.id==='158'){
   loft(a,[98,0,71,-77,59,11],[116,0,71,-78,58,10])
   loft(dark(a),[114,0,71,-78,59,10],[119,0,71,-78,59,10])
   tube(a,[62,113,-46],[89,122,-63],10,12)
 }
 if(k==='flower'){
   if(age>=55){
     // Elder women (116, 125): stately swept silver/grey updo + gold cross-pin (NO girlish pink lollipop!).
     loft(m,[44,0,28,-64,-18,8],[68,0,36,-72,-18,9],[92,0,32,-68,-24,8])
     tube(gold,[-68,72,-44],[74,62,-46],4,3.5,7)
     if(c.id==='116')loft(a,[74,0,34,-70,-22,8],[84,0,36,-72,-22,8])
   }else{
     // Young women (101, 123): sleek high Edo bun + distinct ribbon / twin small sakura ornament.
     tube(m,[6,86,-52],[14,116,-96],34,27,9)
     tube(gold,[-46,96,-28],[84,52,-38],3)
     if(c.id==='101'){
       // Twin ribbon bow on back bun
       for(const s of [-1,1])tube(a,[10,96,-88],[10+s*46,118,-102],12,6,5)
     }else{
       for(let i=0;i<5;i++){
         const x=54+9*Math.cos(i*1.257),y=92+9*Math.sin(i*1.257)
         tube(0xd84644,[x,y,30],[x,y,53],6,6,6)
       }
       tube(gold,[54,92,42],[54,92,56],5)
     }
   }
 }
 if(k==='braid'){
   // Sleek side-braid with jade/ivory pin (never a pink flower!).
   tube(m,[8,108,-58],[16,134,-94],32,25,8)
   tube(paper,[-32,108,-48],[66,92,-56],3)
   for(let i=0;i<7;i++)tube(m,[12+i*4,122+i*21,-88],[22+i*4,144+i*21,-94],14-i*.8,12-i*.8)
 }
 if(k==='long'||k==='loose'||k==='mask'||k==='hood'){
   for(const s of [-1,0,1])loft(m,[82,s*36,21,-46,3,4],[137,s*43,24,-79,-19,7],
     [214,s*48,22,-85,-37,5],[sex==='f'?336:277,s*53,9,-103,-68,4])
 }
 if(k==='loose'||k==='tousle'||k==='wild'){
   for(let i=0;i<7;i++){
     const t=i*.87
     tube(m,[30*Math.sin(t),92,-20+21*Math.cos(t)],[88*Math.sin(t),48+13*Math.cos(2*t),-17+68*Math.cos(t)],27,2,5)
   }
 }
 if(['cap','wrap','hood','mask'].includes(k)){
   const scarf=k==='hood'?main:a
   loft(scarf,[46,0,29,-74,-8,8],[64,0,60,-86,35,11],[104,0,76,-90,60,11],[116,0,75,-88,54,9])
   loft(dark(scarf),[105,0,76,-90,61,11],[112,0,76,-90,61,11])
   for(const s of [-1,1])tube(scarf,[0,94,-72],[56*s,177,-99],17,6,5)
   if(k==='hood')for(const s of [-1,1])loft(scarf,[81,s*57,10,-50,34,5],[152,s*67,15,-78,22,5],[247,s*66,20,-69,13,5])
 }
 if(c.seed===171&&k==='mask')loft(a,[181,0,58,-47,61,6],[206,0,60,-48,67,9],[232,0,52,-48,62,7],[247,0,42,-45,54,5])
 else if(c.id==='168')loft(a,[177,0,59,-45,60,8],[205,0,61,-49,65,9],[221,0,57,-49,61,8],[247,0,43,-46,53,5])
 else if(k==='mask'||c.id==='174')loft(a,[180,0,57,-37,60,8],[202,0,58,-44,63,8],[246,0,40,-46,44,5])
 if(k==='hat'||k==='straw'||k==='helm'){
   const hat=k==='straw'?0xc99c58:k==='helm'?main:0x292638
   if(k==='straw'){
     // Wide flared woven bamboo sugegasa hat with crown cap + chin ties.
     tube(hat,[0,36,-6],[0,96,-6],16,126,14)
     tube(0x9a6d36,[0,94,-6],[0,104,-6],126,132,14)
     tube(0x885c2d,[0,31,-6],[0,40,-6],12,20,10)
     for(const s of [-1,1])chain(paper,3,[s*68,104,8],[s*54,186,36],[s*22,232,52],[0,240,54])
     if(sex==='f'){
       for(const s of [-1,1])loft(m,[116,s*52,10,-44,24,4],[228,s*58,12,-68,-8,4],[298,s*54,6,-82,-32,3])
     }
   }else{
     tube(hat,[0,43,-7],[0,105,-7],k==='helm'?45:15,k==='helm'?82:116,12)
     tube(gold,[0,104,-7],[0,111,-7],k==='helm'?85:117,k==='helm'?88:117,12)
   }
   if(k==='helm'){
     for(const s of [-1,1]){
       for(let j=0;j<3;j++){
        const y=107+j*26
        loft(main,[y,(72+5*j)*s,8,-69,31,3],[y+25,(75+j*5)*s,10,-74,32,3])
        tube(gold,[s*(75+5*j),y+14,30],[s*(75+5*j),y+14,36],4)
       }
       tube(gold,[0,90,86],[s*58,57,87],9,7,5)
       tube(gold,[s*56,60,87],[s*83,13,88],7,1,5)
     }
   }
 }
 // Sculpted chevron moustaches and jaw beards now live in face.js; keep the
 // lower chin drop beard loft here for bearded elders/generals and the 3D eyepatch.
 if(c.mark==='beard'||c.id==='138')loft(m,[218,0,36,39,54,4],[235,0,32,21,55,6],[age>55?274:248,0,10,30,45,3])
 if(c.mark==='patch'){
  tube(ink,[26,162,46],[26,162,56],17,16,9)
  chain(ink,3,[-43,115,49],[27,161,54],[56,167,37])
 }
 finish()
}

function dress(nodes,c){
 const {prop:q,main:m,accent:a,inside:b}=c
 const garment=extras(nodes.Torso,[0,450,0],'Garment')
 const {loft,box,tube,chain,ring,finish}=garment
 // Short hanten with a shared three-bar mark, legible from above and behind.
 if(c.id.startsWith('watch-')){
   const dye=0xe1e1cf
   ring(dye,0,323,-86,35,4,12)
   for(const i of [-1,0,1])box(dye,-17,17,319+13*i,327+13*i,-91,-86,1)
   for(const s of [-1,1])chain(dye,6,[s*25,266,-74],[s*68,282,-73],[s*88,310,-59])
 }
 const armor=q==='armor',weapon=q==='axe'||q==='tools'||q==='hammer'||q==='torch'
 if(!['crest','swords'].includes(q)){
  for(const s of [-1,1])box(m,88*s-15,88*s+15,311,340,77,83,3)
  box(m,-34,34,294,357,-77,-70,5)
 }
 if((q==='scarf'&&!['suzu','sohei','tadanobu','seikichi'].includes(c.profile))||q==='fur'&&c.profile!=='araki'){
   const r=q==='fur'?98:76
   loft(a,[228,0,r-14,-63,45,11],[250,0,r+7,-67,65,10],[279,0,r,-71,84,12],[303,0,r*.6,-58,89,12])
   tube(a,[-15,279,-59],[-102,363,-139],18,15,4)
 }
 if(c.id==='108'){
   // Kashiwagi Koharu (108): neat white workshop towel draped cleanly around neck matching busts/108.webp.
   for(const s of [-1,1])chain(paper,9,[s*50,246,-36],[s*50,252,38],[s*44,314,82],[s*38,376,84])
 }
 if(q==='keys'||q==='ledger'||q==='jitte'||q==='fan'){
   chain(0x663a29,8,[88,266,62],[47,313,89],[-83,435,88])
   if(q==='keys'){
    ring(gold,-75,470,111,25,4)
    for(let i=0;i<3;i++){
      const x=-88+i*14
      tube(iron,[x,490,116],[x,540-i*6,116],4)
      box(iron,x-2,x+10,529-6*i,540-6*i,111,121)
    }
   }else if(q==='jitte'){
    tube(iron,[-68,400,103],[-96,567,124],7)
    tube(iron,[-73,436,107],[-92,448,107],4)
    tube(iron,[-92,446,107],[-97,478,107],4)
    tube(0x9f3126,[-67,393,102],[-74,425,105],9)
   }else box(q==='fan'?gold:b,-91,-43,398,482,86,106,4)
 }
 if(q==='beads'&&c.profile!=='genji'){
   for(let i=0;i<=10;i++){
     const t=i*Math.PI/10,x=74*Math.cos(t),y=283+89*Math.sin(t)
     tube(0x3e2931,[x,y,75],[x,y,98],10,11)
   }
 }
 if(c.id==='141'){
   // Match the red shoulder braid and the three lacquered plates in his bust.
   chain(0xa72c25,9,[-104,267,-44],[-102,250,13],[-88,264,69],[-77,309,89])
   ring(0xc33929,-75,303,91,10,5,8)
   for(const s of [-1,1])tube(0xb63328,[-76,310,92],[-79+s*11,370,89],4,6,6)
 }
 if(c.id==='147'||c.id.startsWith('147-')){
   chain(a,8,[-93,265,-50],[-98,242,14],[-91,258,58],[-72,300,82])
   for(const s of [-1,1]){
    ring(a,-72+s*15,297,90,13,4,8)
    tube(a,[-72,295,91],[-72+s*14,365,93],5,4)
   }
 }else if(q==='cord'||q==='rope'||q==='sash'||q==='quiver'||q==='basket'||weapon){
   chain(q==='rope'?paper:wood,q==='rope'?13:9,[-90,268,56],[-38,319,91],[81,434,89])
   box(a,45,73,399,426,87,102,3)
 }
 if(q==='quiver'){
   tube(wood,[27,477,-100],[-109,251,-128],33,32)
   for(let i=0;i<5;i++){
     const x=-130+i*12
     tube(wood,[x,264,-125],[x-46,161+i*6,-135],3)
     tube(paper,[x-29,191+i*6,-131],[x-46,161+i*6,-135],6,4,4)
   }
 }
 if(q==='basket'){
   loft(wood,[275,0,99,-161,-69,12],[467,0,85,-143,-71,11])
   for(let y=276;y<=452;y+=36)box(0xba9357,-96,96,y,y+9,-164,-74,8)
 }
 if(weapon){
   tube(wood,[95,516,-103],[-122,200,-108],9,8)
   if(q==='hammer')tube(wood,[-165,250,-108],[-80,187,-108],29,30,8)
   if(q==='tools')tube(iron,[-186,259,-108],[-66,185,-108],2,17,6)
   if(q==='axe')loft(iron,[181,-113,20,-124,-91,4],[245,-148,30,-126,-91,4],[259,-165,22,-120,-98,3])
   if(q==='torch')tube(a,[-118,211,-109],[-164,146,-111],24,12)
 }
 if(q==='apron'||q==='prison'){
  loft(b,[326,0,55,79,90,1],[455,0,83,80,92,3])
  if(q==='prison')box(ink,-24,24,347,389,91,94)
  else box(m,-39,39,375,418,90,97,2)
 }
 if(armor&&!['aya','kuro','naizen','tetsunosuke'].includes(c.profile)){
   for(let i=0;i<4;i++){
     const y=304+i*34
     box(dark(m),-96,96,y,y+35,71,93,5)
     box(a,-92,92,y+28,y+33,92,95,1)
     for(const x of [-70,-50,50,70])tube(gold,[x,y+9,92],[x,y+9,97],4)
   }
 }
 if(c.profile)profileCoat(garment,c)
 finish()
 for(const s of [-1,1]){
   const d=s>0?'_L':'_R',p=extras(nodes['Arm'+d],[144*s,277,-8],'Trim'+d)
   if(c.id==='141'&&s>0){
     for(let j=0;j<3;j++){
      const y=236+21*j
      p.loft(0x544041,[y,146+4*j,42,-51,42,7],[y+20,149+4*j,48,-65,57,6])
      p.box(0xbc8f55,109+j*4,189+j*4,y+15,y+19,56,59,1)
     }
   }else if(c.seed===171&&s<0&&(q==='sash'||q==='patch')){
     for(let j=0;j<5;j++)p.tube(0xe3b991,[-185+8*j,271+5*j,52],[-180+8*j,262+5*j,55],2.4)
   }else if(armor&&!['aya','kuro','naizen','juzo','tetsunosuke'].includes(c.profile)){
     for(let j=0;j<3;j++){
       const y=261+j*33
       p.loft(dark(m),[y,154*s,46,-71,50,4],[y+32,(156+j*4)*s,49,-83,56,5])
       p.box(a,154*s-46,154*s+46,y+23,y+29,55,59,1)
     }
   }else if(q==='patch'||q==='prison'||c.id==='149'){
     p.box(c.id==='130'?0x393449:dark(b),s*154-26,s*154+26,278,332,45,50,2)
     for(let x=-20;x<=20;x+=10)p.box(paper,154*s+x,154*s+x+3,326,336,49,52)
   }else if(c.id==='132'||c.id==='135'){
     for(let i=-1;i<=1;i++)p.ring(c.id==='132'?paper:gold,s*150+22*i,352,51,14,2)
   }else p.box(a,151*s-41,151*s+41,351,356,49,51)
   if(c.profile)profileArm(p,c,s)
   p.finish()
 }
}
const cache=new Map()
export function createCharacter(key='lord'){
 const id=String(ids[key]??key)
 // Stripped of weapons and insignia on arrest, but still wearing the
 // civilian colours from the portrait until registration at the counter.
 const original=roster.get(id.replace(/-(held|cell)$/,''))
 let cfg=roster.get(id)
 if(!cfg&&original&&id.endsWith('-held'))cfg={...original,prop:'patch',
   main:mix(original.main,0x716459,.19),inside:mix(original.inside,0x605349,.28),
    accent:original.style==='mask'?original.accent:0x726049}
 if(!cfg&&original&&id.endsWith('-cell'))cfg={...original,prop:'prison',
   main:0xbfb19c,inside:0x998b79,accent:0x765141}
 if(!cfg)throw new Error('Unknown character '+key)
 if(!cache.has(id)){
   const root=actor(true,cfg.profile?{...cfg,style:'bald'}:cfg,fabric(cfg))
   const n={}
   root.traverse(o=>{n[o.name]=o})
   if(!n.Daisho){
     const socket=new T.Group()
     socket.name='Daisho';n.Hips.add(socket)
   }
   haircut(n.Head,cfg)
   dress(n,cfg)
   if(cfg.profile){
     root.traverse(o=>{n[o.name]=o})
     fitBody(n,cfg)
   }
   const [w,h]=({slim:[.87,.95],giant:[1.3,1.085],stout:[1.13,.951],fit:[1,1]})[cfg.build]
   root.scale.set(w,h,w)
   n.Head.scale.set(h/w,1,h/w)
   if(cfg.prop!=='swords' && !['armor','crest','fur'].includes(cfg.prop)){
     for(const node of [n.Coat_L,n.Coat_R])node.scale.y=cfg.prop==='prison'?.27:.52
   }
   root.name='Actor_'+id
   cache.set(id,root)
 }
 const root=cache.get(id).clone()
 const nodes={}
 root.traverse(o=>{nodes[o.name]=o})
 const face=attachFace(nodes.Head,cfg)
 return {root,nodes,face,cfg}
}
