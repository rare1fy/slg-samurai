import * as T from 'three'

// One palm-width is the unit. For reaching gestures the fingers point
// along +Y and +Z is the back of the right hand.
type Point=[number,number,number]
type Ring=[...Point,width:number,depth:number,tint:number]
const skin=0xe7a477,warm=0xe29a70,fold=0xd78b60,tip=0xedaa80,shade=0xc57c57
const indigo=0x353958,trim=0xd6a652,lining=0x769a8d,ivory=0xffe8bf
const across:Point=[-1,0,0]
const material=new T.MeshLambertMaterial({vertexColors:true})

function sculpt(){
 const positions:number[]=[],colors:number[]=[],indices:number[]=[]
 const color=new T.Color()
 function vertex(p:T.Vector3,tint:number,light=1){
  positions.push(p.x,p.y,p.z)
  color.setHex(tint).multiplyScalar(light)
  colors.push(color.r,color.g,color.b)
  return positions.length/3-1
 }
 function quad(a:number,b:number,c:number,d:number){
  indices.push(a,b,d,b,c,d)
 }
 // Sweep a rounded cross-section along the bones. The width axis keeps
 // the nail on the outside through tight bends (especially around a rod).
 function loft(rows:Ring[],axis:Point=across,sides=12,round=.82,nail=false){
  const centers=rows.map(([x,y,z])=>new T.Vector3(x,y,z))
  const start=positions.length/3
  const power=(x:number)=>Math.sign(x)*Math.abs(x)**round
  const rims=rows.map(([,,,w,d,tint],i)=>{
   const p=centers[i]
   const t=centers[Math.min(i+1,rows.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize()
   const v=t.clone().cross(new T.Vector3(...axis)).normalize()
   const u=v.clone().cross(t)
   const rim=(a:number)=>p.clone().addScaledVector(u,w*power(Math.cos(a))).addScaledVector(v,d*power(Math.sin(a)))
   for(let j=0;j<sides;j++){
    const a=2*Math.PI*j/sides
    const k=vertex(rim(a),tint,.93+.07*Math.sin(a))
    const next=j===sides-1?k+1-sides:k+1
    if(i)quad(k-sides,next-sides,next,k)
   }
   return {rim,v}
  })
  const end=start+sides*(rows.length-1)
  for(let i=1;i<sides-1;i++)indices.push(start,start+i+1,start+i,end,end+i,end+i+1)
  if(!nail)return
  // A curved inset following the distal joint. Its rounded corners and
  // short pale edge stay flush as the finger curls into the palm.
  const base=rims.length-5
  for(const [i,span] of [.27,.49,.49,.34].entries()){
   const {rim,v}=rims[base+i]
   for(let j=-2;j<=2;j++){
    const p=rim(Math.PI*.5+j*span*.5).addScaledVector(v,.004)
    const k=vertex(p,i===3?0xffddbb:i===0?0xeaa47f:0xf7bf9b)
    if(i&&j>-2)quad(k-6,k-5,k,k-1)
   }
  }
 }
 function digit(base:Point,knuckle:Point,joint:Point,pad:Point,r:number,axis=across,heel:Ring[]=[]){
  const part=(a:Point,b:Point,f:number,size:number,c:number):Ring=>[
   a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2]),r*size,r*size*1.03,c]
  loft([
   ...heel,part(base,knuckle,0,1.19,heel.length?skin:warm),part(base,knuckle,.31,1.075,skin),
   part(base,knuckle,.81,.91,skin),part(base,knuckle,1,1,warm),
   part(knuckle,joint,.26,.92,skin),part(knuckle,joint,.84,.8,skin),part(knuckle,joint,1,.86,warm),
   part(joint,pad,.21,.84,tip),part(joint,pad,.4,.82,tip),part(joint,pad,.73,.79,tip),
   part(joint,pad,.88,.68,warm),part(joint,pad,1,.39,warm)
  ],axis,12,.87,true)
 }
 function sleeve(wrist:Point,direction:Point,axis=across,length=10){
  const row=(s:number,w:number,d:number,tint:number):Ring=>[
   wrist[0]+direction[0]*s,wrist[1]+direction[1]*s,wrist[2]+direction[2]*s,w,d,tint]
  loft([
   row(0,.38,.276,0xad734f),row(.015,.468,.346,ivory),row(.049,.487,.358,ivory),
   row(.187,.501,.373,0xddbd8d),row(.2,.54,.415,lining),row(.236,.566,.426,lining),
   row(.25,.628,.477,0x25283e),row(.31,.66,.49,indigo),
   row(.39,.655,.485,indigo),row(.4,.664,.496,trim),row(.47,.667,.498,0xe9bb6c),
   row(.482,.655,.488,indigo),row(.56,.649,.48,indigo),row(.57,.652,.486,trim),
   row(.598,.652,.486,trim),row(.61,.65,.48,indigo),
   row(.94,.64,.47,0x2d334f),row(1.35,.687,.51,indigo),row(length,.88,.65,0x232841)
  ],axis,12,.76)
 }
 function finish(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
 }
 return {loft,digit,sleeve,finish}
}

// The four rows follow the index through the little finger. Angles are
// absolute inclinations for each phalanx, followed by lateral spread.
const bends={
 rest:[[-.04,.22,.49,-.109],[.04,.42,.67,-.014],[.16,.59,.91,.049],[.25,.78,1.05,.138]],
 point:[[-.05,.29,.62,-.18],[-.58,.88,1.82,.02],[-.51,1.06,2.12,.08],[-.45,1.22,2.25,.17]],
 roll:[[-.19,.08,.45,-.09],[0,.31,.81,.006],[.19,.57,1.03,.046],[.28,.77,1.28,.1]],
 grip:[[-.44,.52,1.49,-.09],[-.29,.88,1.8,0],[-.17,1.11,2.01,.01],[-.04,1.37,2.31,.04]],
 flat:[[.15,.2,.09,-.14],[.16,.2,.1,-.02],[.15,.2,.11,.06],[.13,.17,.1,.21]]
}
type Pose=keyof typeof bends|'seal'
function fingers(pose:keyof typeof bends,i:number){
 const [a,b,c,spread]=bends[pose][i]
 const length=[1.01,1.093,1.012,.84][i]
 const base:Point=[[-.348,-.11,.131,.35][i],[-.161,-.12,-.15,-.235][i],[0,.025,.014,-.023][i]]
 function bone([x,y,z]:Point,pitch:number,part:number):Point{
  const l=length*part
  return [x+l*spread,y+l*Math.cos(pitch),z-l*Math.sin(pitch)]
 }
 const proximal=bone(base,a,.45),middle=bone(proximal,b,.29)
 return [base,proximal,middle,bone(middle,c,.26)] as const
}
function dorsal(pose:Pose){
 const {loft,digit,sleeve,finish}=sculpt()
 loft([
  [.043,-1.16,-.02,.368,.249,shade],[.034,-.971,0,.354,.224,shade],
  [.026,-.84,.004,.357,.217,skin],[-.004,-.654,-.009,.409,.236,skin],
  [-.02,-.46,-.014,.469,.252,skin],[-.011,-.253,.006,.489,.224,skin],
  [-.009,-.119,.012,.478,.192,skin],[-.022,-.037,.014,.454,.162,skin],
  [-.048,.05,.015,.385,.108,warm],[-.073,.084,.014,.292,.072,fold]
 ],across,16,.78)
 for(let i=0;i<4;i++){
  const r=[.127,.13,.121,.105][i]
  if(pose==='seal'){
   // Curl over the crown and hook the fingertips below the rim.
   const x=[-.347,-.112,.13,.351][i],reach=[.369,.458,.42,.294][i]
   digit([x,-.16,0],[x*1.12,reach-.084,.039],[x*1.15,reach,-.246],[x*.88,reach-.155,-.486],r)
  }else digit(...fingers(pose,i),r)
 }
 // The thumb starts at the heel of the palm, opposed to the fingers.
 const close=pose==='grip'||pose==='seal'
 loft([[-.186,-.827,-.041,.149,.128,shade],[-.298,-.547,-.074,.212,.188,skin],
  [-.392,-.35,-.118,.178,.158,skin],[-.436,-.231,-.135,.114,.11,warm]],[-1,-.52,0])
 if(close)digit([-.326,-.506,-.092],[-.515,-.28,-.16],[-.535,-.047,-.316],
  pose==='seal'?[-.358,.072,-.488]:[-.411,.226,-.476],.141,[-.16,-.59,-.8])
 else{
  const spread=pose==='flat'||pose==='roll'
  digit([-.32,-.519,-.083],[-.532,-.28,-.13],spread?[-.732,-.137,-.137]:[-.652,-.054,-.19],
   spread?[-.876,.078,-.121]:[-.684,.186,-.298],.14,[-.24,-.55,-.78])
 }
 sleeve([.038,-.93,0],[.126,-1,.072])
 return finish()
}

function mount(parent:T.Object3D,geometry:T.BufferGeometry,scale:number){
 const mesh=new T.Mesh(geometry,material)
 mesh.scale.setScalar(scale)
 mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh)
 return mesh
}

export function reachHand(parent:T.Object3D,scale:number,pose:Pose,curl?:Pose){
 const geo=dorsal(pose)
 if(curl){
  // The two poses have identical topology. Only the weight changes per
  // frame, keeping the moving fingers and sleeve in one draw.
  const closed=dorsal(curl)
  geo.morphAttributes.position=[closed.attributes.position]
  geo.morphAttributes.normal=[closed.attributes.normal]
 }
 return mount(parent,geo,scale)
}

// The parent follows the touched surface. Put the fleshy pad under the
// nail at that pivot so a wrist rotation can't swing it off the target.
export function fingertipHand(parent:T.Object3D,scale:number,pose:'roll'|'point'){
 const mesh=reachHand(parent,scale,'rest',pose)
 const [,,joint,pad]=fingers(pose,0)
 const contact=new T.Vector3(...pad).lerp(new T.Vector3(...joint),.21)
 const pitch=bends[pose][0][2]
 contact.y-=.097*Math.sin(pitch)
 contact.z-=.097*Math.cos(pitch)
 mesh.position.copy(contact).multiplyScalar(-scale)
 return mesh
}

// X=0 is the edge of the sheet. Only the thumb comes across its face.
// Flip the finished mesh for the register held in the left hand.
export function paperHand(parent:T.Object3D,scale:number,left=false){
 const {loft,digit,sleeve,finish}=sculpt()
 const width:Point=[-.79,-.61,0]
 loft([
  [.553,-.928,-.143,.337,.237,shade],[.485,-.804,-.124,.348,.217,skin],
  [.368,-.599,-.144,.425,.231,skin],[.199,-.396,-.188,.47,.207,skin],
  [.041,-.246,-.214,.472,.183,skin],[-.06,-.185,-.214,.411,.167,warm],
  [-.138,-.164,-.207,.288,.128,shade]
 ],width)
 for(let i=0;i<4;i++){
  const x=.194-i*.137,y=.048-i*.184,r=.124-i*.008
  digit([x,y,-.195],[x-.247,y+.19,-.15],[x-.482,y+.26,-.128],[x-.702+i*.031,y+.29,-.112],r,[0,1,0])
 }
 digit([.217,-.227,.108],[.067,-.06,.15],[-.115,.084,.151],[-.298,.237,.112],.164,width,[
  [.488,-.771,-.108,.22,.148,shade],[.387,-.578,-.047,.245,.198,skin],[.289,-.368,.044,.231,.189,skin]
 ])
 sleeve([.51,-.827,-.131],[.467,-.885,-.026],width)
 const mesh=mount(parent,finish(),scale)
 if(left)mesh.scale.x*=-1
 return mesh
}

// Here the axis of the bamboo is Z. Place the pads on its 39 mm radius
// from opposite sides, leaving the ferrules clear of the outer fingers.
export function bambooHand(parent:T.Object3D){
 const {loft,digit,sleeve,finish}=sculpt()
 const width:Point=[0,0,-1]
 loft([
  [.589,-.759,.275,.341,.242,shade],[.536,-.599,.164,.36,.234,skin],
  [.475,-.358,.103,.453,.229,skin],[.477,-.144,.061,.493,.204,skin],
  [.481,.052,.044,.472,.179,skin],[.464,.194,.047,.356,.122,warm]
 ],width)
 for(let i=0;i<4;i++){
  const z=-.31+.236*i,r=[.122,.123,.116,.102][i]
  digit([.4,-.214,z],[.063,-.462,z+.03],[-.302,-.357,z+.024],[-.46,-.018-.037*i,z],r,width)
 }
 digit([.43,.149,.009],[.305,.356,-.122],[.052,.464,-.264],[-.2,.422,-.336],.155,[0,.09,1],[
  [.496,-.267,.064,.325,.174,shade],[.46,-.041,.064,.36,.215,skin],[.453,.035,.05,.285,.201,skin]
 ])
 sleeve([.562,-.636,.21],[.334,-.823,.457],width,3.2)
 return mount(parent,finish(),.118)
}
