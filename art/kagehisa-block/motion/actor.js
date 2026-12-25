// Keep the 2 mm drafting grid of the first turnaround. +Z is forward.
// The two outfits share joint names, bind transforms and animation clips.
import * as T from 'three'
import { part,head,hand,tunic,shoulder,leg } from '../model.js'

const indigo=0x233c58, midnight=0x14293e, lining=0x46647c, ivory=0xfcf1d5,
      jade=0x78a5a1, pine=0x33625f, cord=0xa53e2a, ochre=0xd7a04f,
      charcoal=0x25293b, pleat=0x404457, ash=0x6b7283, straw=0xc69051
function mon(p,x,y,z,r){
  // A reserved, uncoloured plum blossom set into the indigo dye.
  const d=Math.sign(z)
  p.oval(ivory,z,x,y,r,r,24)
  p.oval(indigo,z+d*.22,x,y,r*.88,r*.88,24)
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4
    p.oval(ivory,z+d*.4,x+r*.45*Math.sin(a),y-r*.45*Math.cos(a),r*.31,r*.31,9)
  }
  p.oval(ochre,z+d*.65,x,y,r*.15,r*.15,8)
}

// A sector of folded cloth is recessed inside the two adjoining blocks
// at rest. The outside of the bend exposes the sector as the hinge opens.
// The insert belongs to the proximal part, preserving the original pivots.
function fold(p,color,x,y,z,half,radius,turn,steps,pleated=false) {
  const section=(i,u,r)=>{
    const a=turn*i/steps
    return [x+half*u,y+Math.sin(Math.abs(a))*r,z+Math.sign(turn)*Math.cos(a)*r]
  }
  const bevel=3
  const rim=1-bevel/half
  const draw=(c,points,invert=false,shade=false)=>{
    if((turn>0)!==invert)points.reverse()
    p.face(c,points,shade)
  }
  for(let i=0;i<steps;i++){
    const band=(c,u,r,v,t)=>draw(c,[section(i,u,r),section(i,v,t),
      section(i+1,v,t),section(i+1,u,r)],u>v)
    band(color,-rim,radius,rim,radius)
    for(const side of [-1,1]) {
      band(color,side*rim,radius,side,radius-bevel)
      draw(color,[section(0,side,0),section(i,side,radius-bevel),section(i+1,side,radius-bevel)],side>0,true)
    }
    if(pleated)for(const center of [-.53,0,.53]){
      band(pleat,center-.23,radius+.45,center+.09,radius+5.45)
      band(0x1d2031,center+.09,radius+5.45,center+.22,radius+.45)
      band(ash,center+.015,radius+4.55,center+.042,radius+4.95)
    }
  }
  for(const i of [0,steps]) draw(color,[
    section(i,-1,0),section(i,1,0),section(i,1,radius-bevel),section(i,rim,radius),
    section(i,-rim,radius),section(i,-1,radius-bevel)],i!==0)
}

function coat(p){
  const {loft,applique,box}=p
  loft(0xd99b75,[198,0,35,-32,26,4],[248,0,35,-30,28,3],[266,0,33,-30,25,3])
  loft(ivory,[226,0,42,-49,20,4],[247,0,50,-56,31,4])
  loft(midnight,[232,0,50,-55,15,5],[252,0,74,-60,31,4])
  // Shoulder seam and the curved upper surface of the kosode.
  loft(indigo,[251,0,126,-34,29,5],[281,0,137,-52,43,7],[349,0,108,-54,44,7])
  for(const s of [-1,1]){
    loft(indigo,[253,s*132,21,-33,22,5],[264,s*133,31,-46,31,6],
      [290,s*133,33,-53,37,6],[313,s*129,24,-40,25,5])
  }
  const levels=[[242,35,55,55],[252,46,61,110],[296,77,72,114],[338,80,74,110],[435,76,69,99],[467,74,69,98]]
  loft(indigo,...levels.map(([y,f,b,w])=>[y,0,w,-b,f,6]))
  const depth=y=>{
    let i=levels.findIndex(r=>r[0]>=y)
    if(i<=0)return 35
    const [a,b]=levels[i-1],[c,d]=levels[i]
    return b+(d-b)*(y-a)/(c-a)
  }
  function strip(c,rows,delta){
    for(let j=1;j<rows.length;j++){
      const [a,l,r]=rows[j-1],[b,L,R]=rows[j]
      applique(c,v=>depth(v)+delta,[[l,a],[r,a],[R,b],[L,b]])
    }
  }
  strip(jade,[[242,-42,42],[252,-47,47],[296,-51,51],[338,-57,57],[435,-67,67]],.9)
  strip(ivory,[[242,-44,44],[252,-39,39],[296,-10,10],[311,0,0]],1.5)
  strip(0xd99b75,[[242,-31,31],[252,-24,24],[284,0,0]],2)
  strip(pine,[[242,-53,-44],[252,-53,-39],[296,-32,-10],[338,-5,20],[351,4,30]],2.4)
  strip(pine,[[242,44,53],[252,39,53],[296,10,34],[338,-18,8],[419,-72,-47]],2.9)
  strip(0xbad3bd,[[252,37,40],[296,8,11],[338,-20,-17],[401,-61,-58]],3.1)
  // Open jacket. The edge runs over the obi on both sides.
  for(const s of [-1,1]){
    strip(midnight,[[242,s*44,s*53],[252,s*46,s*69],[296,s*47,s*68],
      [338,s*48,s*71],[435,s*60,s*85]],3.7)
    strip(lining,[[252,s*45,s*48],[296,s*46,s*49],[338,s*47,s*50],[435,s*59,s*62]],4.1)
    mon(p,88*s,325,81.6,12.3)
    // Braided haori-himo, two loops and a pair of small ivory tassels.
    applique(ivory,86,[[s*54,371],[s*54,377],[0,389],[0,382]])
    applique(0xe0ccb0,86.5,[[s*4,383],[s*15,387],[s*22,406],[s*9,409]])
    applique(ivory,87,[[s*6,384],[s*13,387],[s*18,404],[s*10,405]])
  }
  p.oval(ivory,87.2,0,384,9,7)
  mon(p,0,325,-75,29)
  box(0x863026,-103,103,423,466,-73,84,7)
  box(cord,-104,104,429,460,-74,85,6)
  box(0xf2c784,-105,105,441,446,-74.5,86,6)
  for(const s of [-1,1]){
    loft(indigo,[414,83*s,20,-70,81,2],[465,92*s,28,-83,90,2])
    loft(midnight,[414,69*s,12,77,83,1],[466,75*s,12,81,92,1])
  }
  loft(indigo,[402,0,98,-72,-57,4],[428,0,103,-78,-58,6],
    [458,0,101,-81,-42,5],[478,0,87,-72,-37,5])
  p.finish()
}

function sleeve(p,s,lower){
  const {loft}=p
  if(!lower) {
    loft(indigo,[248,143*s,23,-34,27,5],[259,146*s,40,-59,41,6],
      [301,148*s,45,-71,46,6],[390,151*s,46,-76,49,5],[418,151*s,43,-67,46,4])
    fold(p,indigo,151*s,399,-8,45,64,-1.76,6)
  }else{
    loft(indigo,[388,152*s,44,-64,45,4],[409,154*s,48,-84,50,5],
      [474,159*s,54,-105,56,4],[494,159*s,54,-107,56,4])
    loft(midnight,[493,159*s,54,-107,56,4],[506,159*s,54,-107,56,4])
    loft(0x5e8191,[479,159*s,54.4,-106.5,56.6,4],[483,159*s,54.4,-107,56.6,4])
    loft(pine,[480,156*s,42,-57,46,4],[523,156*s,42,-57,46,3])
    loft(ivory,[519,156*s,39,-51,41,2],[536,156*s,39,-51,41,2])
    loft(0xd99b75,[529,155*s,31,-46,32,4],[544,155*s,30,-44,30,3],
      [551,155*s,26,-41,27,3])
  }
  p.finish()
}

function tails(p,s) {
  p.loft(indigo,[429,58*s,55,-78,-6,4],[490,59*s,62,-92,-14,4],
    [586,61*s,69,-109,-52,5],[642,62*s,73,-121,-77,5])
  p.loft(midnight,[630,62*s,73,-120,-75,4],[647,62*s,73,-122,-76,4])
  p.finish()
}

function hakama(p,s,lower){
  // Both halves flare below the knee. The fold pattern lines up at the bend.
  const x=60*s
  const rows=lower ? [[667,55,63],[685,56,65],[780,60,72],[816,61,73]]
                   : [[468,49,67],[548,54,71],[652,54,63],[693,55,65]]
  p.loft(charcoal,...rows.map(([y,w,d])=>[y,x,w,-d,d,5]))
  for(const sign of [-1,1]){
    for(let j=-1;j<=1;j++){
      const u=j*.53
      for(let i=1;i<rows.length;i++){
        const [a,w,d]=rows[i-1], [b,W,D]=rows[i]
        const v=(y,r,z,o,h=0)=>[x+(u+o)*r,y,(z+.45+h)*sign]
        const panel=(c,l,k,L,K)=>p.face(c,[v(a,w,d,l,k),v(b,W,D,l,k),v(b,W,D,L,K),v(a,w,d,L,K)],false)
        panel(pleat,-.23,0,.09,5)
        panel(0x1d2031,.09,5,.22,0)
        panel(ash,.015,4.55,.042,4.95)
      }
    }
  }
  if(lower){
    p.loft(0x191f2c,[808,x,61.4,-73.5,79.5,5],[819,x,61.4,-73.5,79.5,5])
    p.box(ivory,x-34,x+34,800,863,-39,36,3)
    fold(p,ivory,x,852,0,32,34,-1.29,5)
    fold(p,ivory,x,852,0,32,34,1.0,4)
  } else fold(p,charcoal,x,681,0,54.8,64.5,2.39,9,true)
  p.finish()
}

function sandals(p,s){
  const x=60*s
  p.loft(ivory,[841,x,32,-37,32,4],[857,x,35,-38,47,4],[866,x,37,-40,76,5],[879,x,37,-40,78,5])
  p.loft(straw,[876,x,39,-44,81,5],[889,x,39,-44,81,5])
  p.box(0x77462f,x-38,x+38,888,894,-44,81,5)
  for(const a of [-1,1]){
    p.face(midnight,[[x+a*38,879,-5],[x+a*34,855,34],[x-5*s,864,73],[x-5*s,877,79]])
    p.face(midnight,[[x+a*34,856,34],[x+a*29,854,29],[x-5*s,863,68],[x-5*s,868,78]])
  }
  p.box(midnight,x-s*5-4,x-s*5+4,865,878,75,79,1)
  p.loft(midnight,[854,x,36,-8,34,4],[859,x,38,-9,48,5],[870,x,38,-7,44,5])
  p.finish()
}

function swords(p) {
  // Curved lacquer saya and wrapped hilt, tied into the left side of the obi.
  for (const short of [true,false]) {
    const r=short?8:11, len=short?211:342, base=short?113:102
    const point=(z,u,v)=>[base-z*.116+u, (short?474:450)-z*(short?.13:.34)
      -Math.pow(Math.min(0,z)/len,2)*42+v,z+51]
    function band(c,sections) {
      p.skin(c,sections.map(([z,h])=>Array.from({length:8},(_,i)=>{
        const a=(i+.5)*Math.PI/4
        return point(z,h*.82*Math.cos(a),h*Math.sin(a))
      })))
    }
    band(short?0x542420:0x191c28,[[-len,r*.92],[-len*.67,r],[-len*.34,r],[0,r*1.17],[43,r*1.18]])
    band(ochre,[[-len-2,r],[-len+10,r*1.03]])
    band(cord,[[9,r*1.25],[29,r*1.28]])
    band(ochre,[[34,r*1.28],[39,r*1.28]])
    band(0x3c2621,[[43,r*2.6],[52,r*2.6]])
    band(ochre,[[46,r*2.66],[49,r*2.66]])
    const last=short?134:173
    band(midnight,[[52,r],[last,r]])
    for(let z=62;z<last-5;z+=15)for(const a of [-1,1]){
      p.face(ivory,[point(z-6,r*.8*a,0),point(z,r*.8*a,-r*.42),
        point(z+6,r*.8*a,0),point(z,r*.8*a,r*.42)],false)
      p.face(ivory,[point(z-6,0,r*a),point(z,r*.34,r*a),
        point(z+6,0,r*a),point(z,-r*.34,r*a)],false)
    }
    band(ochre,[[last-9,r*1.09],[last+2,r*1.09]])
  }
  p.finish()
}

function child(parent,name,x,y,z){
  return part(parent.mesh,name,x,y,z,parent.pivot)
}

// Plane-clip the comparison outfit, preserving its exact vertex colours. A
// recessed insert at each hinge covers the seam when the limb flexes.
function segment(dst,src,top,bottom) {
  const {position,color}=src.mesh.geometry.attributes
  function clip(a,y,sign){
    const res=[]
    for(let i=0;i<a.length;i++){
      const v=a[i],w=a[(i+1)%a.length],from=(v[1]-y)*sign,to=(w[1]-y)*sign
      if(from>=0)res.push(v)
      if((from<0)!==(to<0))res.push(v.map((x,j)=>x+(w[j]-x)*from/(from-to)))
    }
    return res
  }
  for(let i=0;i<position.count;i+=3){
    const a=[i,i+1,i+2].map(j=>[src.pivot[0]+500*position.getX(j),src.pivot[1]-500*position.getY(j),src.pivot[2]+500*position.getZ(j)])
    const v=clip(clip(a,top,1),bottom,-1)
    if(v.length>2)dst.face(new T.Color().fromBufferAttribute(color,i),v,false)
  }
}
export function actor(edo=true,cfg=null,dyes=null) {
  const root=new T.Group()
  root.name=edo?'Kagehisa_Edo':'Kagehisa_Previous'
  root.userData.paint=new T.MeshBasicMaterial({vertexColors:true,name:'Dyed cloth',side:T.DoubleSide})
  if(dyes)root.userData.paint.userData.dyes=dyes
  const hips=part(root,'Hips',0,510,0)
  if(edo){
    hips.loft(charcoal,[430,0,94,-62,64,8],[459,0,100,-74,72,6],[485,0,104,-76,74,5])
    hips.loft(indigo,[410,0,85,-69,-48,5],[439,0,103,-84,-49,6],
      [475,0,109,-91,-53,6],[494,0,106,-86,-61,6])
    hips.loft(charcoal,[456,0,95,-68,67,5],[482,0,108,-76,80,6],[557,0,110,-73,68,6])
    hips.box(ash,-107,107,466,481,-77,81,5)
    hips.box(pleat,-109,109,478,494,-78,80,4)
    hips.applique(charcoal,83,[[-63,490],[62,463],[76,470],[-48,496]])
    hips.applique(charcoal,84,[[-62,463],[62,490],[47,496],[-75,471]])
    hips.box(pleat,-12,12,466,489,81,87,2)
    if(!cfg||cfg.prop==='swords')swords(child(hips,'Daisho',115,452,42))
  }else hips.box(charcoal,-72,72,509,568,-38,42)
  hips.finish()
  const torso=child(hips,'Torso',0,450,0)
  if(edo)coat(torso)
  else tunic(torso)
  head(child(torso,'Head',0,235,0),cfg)
  for(const s of [-1,1]){
    const d=s>0?'_L':'_R'
    const arm=child(torso,'Arm'+d,144*s,277,-8)
    const fore=child(arm,'Forearm'+d,151*s,399,-8)
    hand(child(fore,'Hand'+d,154*s,534,-8),s)
    const thigh=child(hips,'Leg'+d,60*s,510,0)
    const shin=child(thigh,'Shin'+d,60*s,681,0)
    const ankle=child(shin,'Foot'+d,60*s,852,0)
    if(edo){
      tails(child(hips,'Coat'+d,81*s,465,-55),s)
      sleeve(arm,s,false);sleeve(fore,s,true)
      hakama(thigh,s,false);hakama(shin,s,true);sandals(ankle,s)
    }else{
      const a=part(root,'Source',0,0,0),b=part(root,'Source',0,0,0)
      shoulder(a,s);leg(b,s)
      segment(arm,a,0,406);segment(fore,a,397,538)
      arm.box(0x25253d,150*s-34,150*s+34,371,426,-48,32,5)
      fold(arm,0x33334f,151*s,399,-8,37,49,-1.76,6)
      fore.box(0xd99b75,155*s-30,155*s+30,527,547,-43,29,4)
      segment(thigh,b,536,691);segment(shin,b,674,854);segment(ankle,b,846,896)
      thigh.box(0x1e2034,60*s-36,60*s+36,535,713,-37,38,4)
      fold(thigh,0x1e2034,60*s,681,0,39,43,2.39,9)
      fold(shin,0x332c2b,60*s,852,0,35,37,-1.22,5)
      fold(shin,0x332c2b,60*s,852,0,35,37,1.0,4)
      for(const q of [arm,fore,thigh,shin,ankle])q.finish()
      root.remove(a.mesh,b.mesh)
    }
  }
  delete root.userData.paint.userData.dyes
  delete root.userData.paint
  return root
}
