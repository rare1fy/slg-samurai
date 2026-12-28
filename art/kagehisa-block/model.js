// Kagehisa | rigid game piece, drawn in turnaround coordinates.
// +Z forward. Y in the profiles is measured down from the top of the sheet.
// X=0 is the centre seam, Z=0 is the ankle. One guide pixel measures 2 mm.
import * as T from 'three'

const unit = .002, ground = 894
const palette = {
  navy:0x33334f, dark:0x1e2034, fold:0x22223a, hair:0x302929, ink:0x211b1b,
  skin:0xd99b75, lip:0x824535, gold:0xd6a640, brass:0xf0c253,
  belt:0x782526, cord:0xab2729, boot:0x332c2b, cuff:0x55515c, iron:0x332d2c
}

// A rigid part has its own pivot but shares the same unlit vertex-colour material.
// Bake a subtle value change into bevels so the silhouette reads on a small screen.
function part(parent, name, x, y, z, parentPivot = [0,ground,0]) {
  const pos = [], colors = [], pivot = [x,y,z]
  const mesh = new T.Mesh(new T.BufferGeometry(),parent.material || parent.userData.paint)
  mesh.name = name
  mesh.position.set((x-parentPivot[0])*unit, (parentPivot[1]-y)*unit,(z-parentPivot[2])*unit)
  parent.add(mesh)
  function tri(c,a,b,d,shade=true) {
    const v = [a,b,d].map(([u,v,w])=>new T.Vector3(u-x,y-v,w-z))
    const n = new T.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0]))
    if(n.lengthSq()<1e-9) return
    n.normalize()
    const tone = new T.Color(mesh.material.userData.dyes?.get(c) ?? c)
    if(shade) tone.multiplyScalar(1+.2*Math.max(0,n.y)+.035*n.z-.44*Math.max(0,-n.y)-.13*Math.abs(n.x)-.045*n.x)
    for(const p of v) {
      pos.push(p.x*unit,p.y*unit,p.z*unit)
      colors.push(...tone.toArray())
    }
  }
  function face(c,points,shade=true) {
    for(let i=2;i<points.length;i++) tri(c,points[0],points[i-1],points[i],shade)
  }
  function skin(c,rings) {
    face(c,rings[0])
    face(c,rings.at(-1).slice().reverse())
    for(let k=1;k<rings.length;k++){
      const top=rings[k-1], bot=rings[k]
      top.forEach((p,i)=>{
        const j=(i+1)%top.length
        face(c,[p,bot[i],bot[j],top[j]])
      })
    }
  }
  // Each level is [guideY, centreX, halfWidth, rearZ, frontZ, cornerCut].
  function loft(c,...rows) {
    skin(c,rows.map(([v,u,h,r,f,b=0])=>[
      [u-h+b,v,f],[u+h-b,v,f],[u+h,v,f-b],[u+h,v,r+b],
      [u+h-b,v,r],[u-h+b,v,r],[u-h,v,r+b],[u-h,v,f-b]
    ]))
  }
  function box(c,x1,x2,y1,y2,r,f,b=0){
    const a=[(x1+x2)/2,(x2-x1)/2,r,f,b]
    loft(c,[y1,...a],[y2,...a])
  }
  // A flat inlay, or a strip following the depth profile of a garment.
  function applique(c,Z,xy,back=false) {
    const pts=xy.map(([x,y])=>[x,y,typeof Z==='function'?Z(y,x):Z])
    const area=xy.reduce((s,[x,y],i)=>s+x*xy[(i+1)%xy.length][1]-y*xy[(i+1)%xy.length][0],0)
    if((area>0)!==back)pts.reverse()
    face(c,pts,false)
  }
  function oval(c,z,x,y,rx,ry,count=12,angle=0){
    const u=Math.cos(angle),v=Math.sin(angle)
    applique(c,z,Array.from({length:count},(_,i)=>{
      const a=i*Math.PI*2/count, w=rx*Math.cos(a),h=ry*Math.sin(a)
      return [x+u*w-v*h,y+v*w+u*h]
    }))
  }
  function finish(){
    const g=mesh.geometry
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    g.computeBoundingBox()
  }
  return {mesh,pivot,face,skin,loft,box,applique,oval,finish}
}

function head(p, cfg){
  const {loft,box,applique,face,skin}=p
  const {skin:flesh,hair,ink,gold,lip}=palette
  // Clipped chin and flat cheek planes
  // Keep one set of eyes. The brow and eyes follow the cheek facets round
  // the corner, so a sliver of the same expression reads in full profile.
  const cheek=x=>54-Math.max(0,Math.abs(x)-12)*.408
  skin(flesh,[[110,54,-45,-6],[125,55,-48,0],[214,55,-45,0],[232,42,-44,0],[241,35,-42,-9]]
    .map(([y,w,rear,d])=>{
      const f=cheek(w-4)+d
      return [[-12,y,54+d],[12,y,54+d],[w-4,y,f],[w,y,f-5],[w,y,rear+4],
        [w-4,y,rear],[4-w,y,rear],[-w,y,rear+4],[-w,y,f-5],[4-w,y,f]]
    }))
  for(const s of [-1,1]){
    loft(flesh,[151,s*55,8,-22,2,3],[182,s*55,7,-22,2,3],[188,s*55,2,-19,0,1])
    if(cfg) continue
    const surface=(_,x)=>cheek(x)+.38
    applique(0x110b09,surface,[[s*21,157],[s*33,157],[s*33,170],[s*21,170]])
    applique(ink,surface, [[s*12,148],[s*44,137],[s*49,146],[s*14,154]])
  }
  if(!cfg)box(lip,-13,13,200.5,205.5,53.5,54.7)
  // The crown, nape and temples taper separately to leave the ears visible.
  if(cfg?.style==="bald"){ loft(flesh,[78,0,42,-43,36,7],[87,0,52,-46,47,6],[113,0,55,-48,54,6],[125,0,53,-47,52,7]);p.finish();return }
  loft(ink,[112,0,69,-73,24,9],[125,0,69,-74,22,9],
    [151,0,63,-68,6,7],[159,0,57,-66,4,5],
    [166,0,56,-64,-22,3],[204,0,55.5,-54,-26,3],[218,0,43,-51,-48,1])
  loft(hair,[72,0,26,-36,0,4],[80,0,53,-54,36,5],[92,0,59,-62,45,6],
    [101,0,70,-70,52,10],[121,0,69,-75,55,9],[123,0,64,-74,33,9])
  for(const s of [-1,1]){
    loft(0x282121,[118,59*s,8,1,32,2],[145,56*s,3,4,12,2],[156,56*s,1,5,9,1])
    face(0x272020,[[s*32,76,-15],[s*22,90,43],[s*21,74,-13]],false)
  }
  // Two blade-like locks that stand away from the brow (skip for female & headwear/receding styles).
  if(!cfg || (cfg.sex!=='f' && !["elder","recede","crop","sumo","cap","helm","wrap","hood","flower","braid","tail","straw"].includes(cfg.style))){
  loft(0x302827,[94,-31,9,32,55,4],[100,-42,13,41,61,4],
    [123,-57,11,47,74,4],[140,-61,7,44,73,3],[160,-62,4,62,68,2],[182,-63,1,61,63,.4])
  loft(0x251e1d,[91,-8,13,31,49,3],[103,-21,18,43,60,3],
    [122,-37,11,52,63,2],[144,-44,5,40,55,2],[168,-45,.5,40,43,.3])
  face(0x261f1e, [[-18,109,56],[5,121,55.4],[-35,122,55.5]],false)
  }
  if(cfg && !["knot","sumo","elder","recede","flower"].includes(cfg.style)){p.finish();return}
  // Tied knot, tilted towards the back in profile
  const knot=(c,rows)=>skin(c,rows.map(([y,r,z])=>Array.from({length:8},(_,i)=>{
    const a=(i-.5)*Math.PI/4, d=r*Math.cos(a)
    return [r*Math.sin(a),y-d*.27,z+d*.96]
  })))
  knot(gold,[[64,16,-42],[78,17,-38]])
  knot(0x292222,[[36.5,22,-51],[47,27,-49],[65,16,-43]])
  p.finish()
}

function crest(p) {
  const {applique,oval}=p
  const x=63, y=320
  oval(0xd9aa41,81.65,x,y,23.7,22.3,32)
  const ink=0x37344b
  for(const s of [-1,1]){
    const points=[[3,22],[7,16],[13,9],[14,3],[13,-6],[8,-15]]
    for(let i=1;i<points.length;i++) {
      const [a,b]=points[i-1], [u,v]=points[i]
      applique(ink,82.1,[[x+s*(a-.72),y+b],[x+s*(a+.72),y+b],
        [x+s*(u+.72),y+v],[x+s*(u-.72),y+v]])
    }
    for(const [u,v,a] of [[7,15,.7],[12,8,.3],[14,1,-.12],[12,-6,-.56],[8,-13,-.75]]){
      oval(ink,82.22,x+s*(u+2.3),y+1+v,1.85,3.28,6,s*(a+.78))
      oval(ink,82.32,x+s*(u-2.4),y-2+v,1.7,3.1,6,s*(a-.58))
    }
  }
  applique(ink,82.35,[[59,324],[63,318],[67,324],[65,336],[61,336]])
  oval(ink,82.45,63,339,4.5,5.1,8)
}

function tunic(p) {
  const {loft,box,applique}=p
  const {navy,dark,skin,fold,gold,belt}=palette
  loft(skin,[215,0,37,-41,27,4],[247,0,37,-41,26,5],[251,0,31,-46,27,3])
  loft(0xf1eada,[226,0,42,-48,27,4],[236,0,44,-54,28,3],[247,0,47,-55,32,3])
  loft(fold,[236,0,44,-54,26,4],[256,0,62,-61,42,4])
  // Recessed cloth under each sleeve keeps the seam closed at rest.
  loft(dark,[250,0,128,-27,31,4],[270,0,118,-61,40,2],
    [425,0,116,-62,42,2],[489,0,118,-62,42,2])
  const slope=[[242,35,55],[246,39,58],[265,57,62],[310,81,71],[446,80,71],[492,80,71],[580,80,71]]
  const widths=[44,108,109,109,107,109,111]
  loft(navy,...slope.map(([y,f,r],i)=>[y,0,widths[i],-r,f, i>=2?4:3]))
  function chest(y) {
    const n=slope.findIndex(t=>t[0]>=y)
    if(n<=0) return slope[0][1]+.6
    const [a,b]=slope[n-1],[c,d]=slope[n]
    return b+(d-b)*(y-a)/(c-a)+.6
  }
  // Split at the same levels as the tunic to keep the crossed bands flush.
  function ribbon(col,points,offset=0) {
    for(let i=1;i<points.length;i++) {
      const [a,l,r]=points[i-1],[b,L,R]=points[i]
      applique(col,y=>chest(y)+offset,[[l,a],[r,a],[R,b],[L,b]])
    }
  }
  ribbon(0xf5efde,[[241,-42,42],[246,-39,39],[265,-26,26],[303,0,0]])
  ribbon(skin,[[241,-30,30],[246,-26,26],[265,-11,11],[278,0,0]],.5)
  ribbon(fold,[[242,-47,-41],[246,-74,-39],[265,-61,-26],[310,-30,6],[334,-14,20]],.2)
  ribbon(dark,[[242,41,47],[246,39,74],[265,26,61],[310,-5,32],[446,-84,-50]],.55)
  box(0x372e2c,-111,111,470,492,-73,82,3)
  box(belt,-110,110,446,473,-73.5,83,3)
  box(gold,-25.5,25.5,446,482,80,86,1)
  box(0x682121,-15.5,15.5,455,473,85.8,86.4)
  box(gold,-16,-10,461,466,86.3,86.9)
  box(gold,13,16,461,466,86.3,86.9)
  crest(p)
  p.finish()
}

function shoulder(p,s) {
  const {box,loft}=p
  const {navy,dark,gold,iron,cord}=palette
  loft(navy,[250,s*140,22,-40,26,3],[262,s*142,31,-60,41,4],
    [429,s*151,40,-60,42,5],[507,s*155,41,-60,43,5],[515,s*155,39,-59,42,4])
  loft(dark,[509,s*155,39,-53,36,3],[535,s*156,38,-52,36,3])
  if(s>0){
    loft(iron,[250,147,14,-52,32,4],[262,147,29,-63,44,3])
    box(iron,118,161,249,262,-57,39,4)
    loft(gold,[243,132,12,-23,2,1],[245,132,13,-24,3,1],[254,132,13,-24,3,1])
  }
  if(s<0) {
    // Folded scarlet cord passing over the shoulder, visible on both sides.
    box(cord,-141,-126,249,254,-61,43,1)
    loft(cord,[251,-133,7,-64,45,1],[338,-135,9,-65,47,1],[343,-135,8,-63,45,1])
    for(const z of [-65,39]) box(gold,-144,-119,244,256,z-1,z+10,1.5)
  } else {
    for(let i=0;i<3;i++){
      const y=260+40*i,u=147+i*5
      loft(0x1f1b1b,[y+3,u,28,-65,43,3],[y+42,u+4,30,-65,43,3])
      loft(iron,[y,u,29,-64,44,2],[y+37,u+4,30,-64,44,2])
      for(const z of [-66,42]){
        loft(gold,[y+13,u+13,6,z+.5,z+3.5,.7],[y+15,u+13,7,z,z+4,.8],[y+26,u+14.5,7,z,z+4,.8],[y+28,u+14.5,6,z+.7,z+3.3,.8])
      }
      loft(gold,[y+15,u+30,1,-20,-3,1],[y+18,u+30,3,-20,-3,1],[y+30,u+32,3,-20,-3,1],[y+32,u+32,1,-20,-3,1])
    }
  }
  p.finish()
}

function hand(p,s){
  const {skin}=palette
  // Block palm, separate thumb and three curved, staggered finger sections.
  p.loft(skin,[530,156*s,32,-46,34,3],[555,158*s,32,-46,34,4],
    [568,170*s,22,-46,34,3],[581,179*s,14,-45,33,3])
  p.loft(skin,[533,139*s,15,-16,28,2],[554,136*s,13,-15,40,3],
    [582,137*s,10,-10,38,2],[586,138*s,9,-8,35,1])
  for(const [z0,z1,d] of [[-45,-20,-7],[-20,8,0],[8,34,-3]]) {
    p.loft(skin,[569,174*s,17,z0+.2,z1-.2,2],[579,179*s,14,z0+.3,z1-.3,2],
      [600+d,170*s,14,z0+.5,z1-.5,2],[611+d,161*s,12,z0+1,z1-1,1.5],[621+d,167*s,.7,z0+2,z1-2,.5])
  }
  p.finish()
}

function leg(p,s) {
  const {loft,box}=p
  const {dark,cuff,boot}=palette
  const x=59.5*s
  loft(dark,[536,x,43,-46,48,2],[580,x,42,-46,48,2],[764,x,39,-41,42,1])
  box(cuff,x-41,x+41,759,778,-45,44,1)
  loft(boot,[777,x,39,-42,41,1],[849,x,37.5,-40,39,1])
  box(cuff,x-38.5,x+38.5,847.5,861,-41,40,1)
  loft(0x261f1f,[860,x,35.8,-39,35,1],[876,x,35.8,-39,71,1],[894,x,35.8,-39,71,1])
  p.finish()
}

// Shared by the articulated costume study.
export {part, head, hand, tunic, shoulder, leg}

export function createKagehisa() {
  const root=new T.Group()
  root.name='Kagehisa_Block'
  root.userData.paint=new T.MeshBasicMaterial({vertexColors:true,name:'Dyed lacquer',side:T.DoubleSide})
  const t=part(root,'Torso',0,559,0)
  tunic(t)
  head(part(t.mesh,'Head',0,235,0,t.pivot))
  for(const s of [-1,1]) {
    const side=s===1?'L':'R'
    const a=part(t.mesh,'Arm_'+side,144*s,277,-8,t.pivot)
    shoulder(a,s)
    hand(part(a.mesh,'Hand_'+side,154*s,534,-8,a.pivot),s)
    leg(part(root,'Leg_'+side,59.5*s,563,0),s)
  }
  delete root.userData.paint
  return root
}
