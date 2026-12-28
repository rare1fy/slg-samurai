import * as T from 'three'
import {bake,box,cyl,group,pi,put,torus} from './kit'

type G=T.Group
type Station=[distance:number,offset:number,width:number,depth:number,side?:number]
type HorseOptions={coat?:number,mane?:number,cloth?:number,seed?:number,reins?:boolean}
const leather=0x452825,hoof=0x2f2528,brass=0xca9651,ivory=0xe6cfaa
const sides=[-1,1],black=0x17141b,up=new T.Vector3(0,1,0)
const matte=new T.MeshLambertMaterial({vertexColors:true})
const unit=new T.IcosahedronGeometry(1,1)
const paint=new Map<number,T.MeshLambertMaterial>()
const tone=(c:number,k:number)=>new T.Color(c).multiplyScalar(k).getHex()

// Elliptical sections, travelling up a limb (+Y) or forward along the back
// (+Z). Each section can drift sideways. Keep the coat continuous across
// the ribs, withers and croup, with lighter planes toward the dorsal line.
function form(g:G,c:number,vertical:boolean,sections:Station[],n=12){
 const pos:number[]=[],rgb:number[]=[],index:number[]=[],col=new T.Color(c)
 for(const [distance,o,w,h,side=0] of sections){
  for(let i=0;i<n;i++){
   const a=2*pi*i/n,x=side+w*Math.cos(a),y=Math.sin(a)
   if(vertical)pos.push(x,distance,o-h*y)
   else pos.push(x,o+h*y,distance)
   const k=.96+.17*y
   rgb.push(col.r*k,col.g*k,col.b*k)
  }
 }
 for(let j=0;j<sections.length-1;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n
  index.push(a,b,a+n,a+n,b,b+n)
 }
 const end=(sections.length-1)*n
 for(let i=1;i<n-1;i++)index.push(0,i+1,i,end,end+i,end+i+1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(index);geo.computeVertexNormals()
 put(g,new T.Mesh(geo,matte))
}
function oval(g:G,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
 if(!paint.has(c))paint.set(c,new T.MeshLambertMaterial({color:c}))
 const m=put(g,new T.Mesh(unit,paint.get(c)!),x,y,z)
 m.scale.set(w,h,d)
 return m
}
// Cache rigid groups by coat and tack. The same mesh is shared by the
// herd and by later battles. Only the articulated pivots are per animal.
const parts=new Map<string,T.Mesh>()
function piece(g:G,key:string,fn:()=>void){
 const base=parts.get(key)
 if(base){g.add(base.clone());return}
 if(g.children.length)throw Error('Build the coat before attaching joints')
 fn()
 parts.set(key,bake(g).clone())
}
function saddle(g:G,c:number){
 // Low wooden pommel and cantle over a lacquered seat and split side cloth.
 form(g,leather,false,[[-.45,1.327,.18,.054],[-.37,1.311,.285,.109],[-.27,1.294,.276,.056],
  [.078,1.303,.23,.055],[.137,1.341,.24,.094],[.18,1.319,.186,.058]])
 for(const s of sides){
  form(g,c,false,[[-.542,1.092,.025,.127,.313*s],[-.412,1.076,.058,.22,.312*s],
   [-.118,1.076,.044,.236,.313*s],[.112,1.1,.044,.212,.317*s],[.204,1.147,.034,.141,.315*s]],8)
  for(const [a,z,h,angle] of [[.155,-.477,.896,-.58],[.54,-.162,.871,-.045],[.126,.157,.961,.66]]){
   box(g,brass,.357*s,h,z,.02,.029,a,0).rotation.x=-angle
  }
  cyl(g,brass,s*.371,1.116,-.314,.078,.021,.078,12).rotation.z=pi/2
  cyl(g,c,s*.384,1.116,-.314,.058,.015,.058,12).rotation.z=pi/2
  for(let j=0;j<3;j++)oval(g,ivory,.394*s,1.116+.025*Math.cos(j*2.094),-.314+.025*Math.sin(j*2.094),.01,.021,.021)
  box(g,leather,s*.385,1.156,-.082,.032,.301,.069,.008).rotation.z=s*.18
  torus(g,brass,s*.411,.958,-.078,.087,.016).rotation.y=pi/2
  box(g,leather,s*.438,.876,-.066,.127,.046,.217,.012)
 }
}
function barrel(g:G,coat:number,cloth?:number){
 piece(g,'body'+coat+'/'+cloth,()=>{
  form(g,coat,false,[[-.907,1.066,.041,.08],[-.876,1.053,.147,.19],[-.785,1.036,.267,.284],
   [-.644,1.041,.336,.322],[-.5,1.022,.33,.314],[-.304,.995,.292,.291],
   [-.118,.981,.312,.307],[.102,.984,.327,.339],[.316,1.015,.32,.359],
   [.48,1.021,.313,.342],[.618,1.019,.274,.283],[.719,1.076,.178,.193],[.75,1.116,.086,.093]],16)
  for(const s of sides){
   // Hind haunches are broader at the stifle. Forelegs emerge from the
   // sloping shoulder, with the elbow set behind the point of the chest.
   form(g,coat,true,[[.601,-.518,.061,.089,s*.204],[.704,-.508,.112,.137,s*.207],
    [.825,-.557,.148,.229,s*.185],[.991,-.621,.184,.275,s*.181],
    [1.143,-.616,.165,.246,s*.166],[1.276,-.587,.103,.148,s*.143],[1.307,-.58,.054,.089,s*.137]])
   form(g,coat,true,[[.633,.442,.061,.094,s*.198],[.774,.416,.111,.177,s*.194],
    [.964,.473,.147,.211,s*.193],[1.081,.489,.142,.204,s*.192],
    [1.248,.432,.106,.148,s*.146],[1.311,.397,.063,.087,s*.108]])
  }
  if(cloth)saddle(g,cloth)
 })
}
function crest(g:G,coat:number,mane:number){
 piece(g,'neck'+coat+'/'+mane,()=>{
  form(g,coat,true,[[-.224,.048,.22,.231],[-.07,.054,.26,.314],[.13,.02,.235,.323],
   [.347,-.039,.199,.26],[.544,-.072,.161,.199],[.696,-.059,.145,.164],
   [.802,-.026,.149,.132],[.882,.009,.095,.082]],14)
  form(g,mane,true,[[.049,-.307,.015,.044],[.234,-.306,.083,.086],[.492,-.296,.094,.095],
   [.726,-.232,.087,.101],[.881,-.108,.077,.088],[.927,-.013,.026,.037]])
  for(let i=0;i<8;i++){
   const y=.292+.077*i,z=-.285+.155*(i/7)**3,d=i%2?-1:1
   form(g,tone(mane,i%3===0?1.35:1.04),true,[[y-.269,z-.109,.004,.005,d*.124],
    [y-.126,z-.032,.061,.075,d*.086],[y-.059,z,.057,.068,d*.074],[y+.024,z+.021,.027,.046,d*.052]],7)
  }
 })
}
function face(g:G,coat:number,mane:number,seed:number,cloth?:number){
 const band=cloth?0x952f24:leather
 piece(g,'head'+coat+'/'+mane+'/'+band+'/'+seed%3,()=>{
  // Wide jaw, long concave nasal bridge and narrow, soft muzzle.
  form(g,coat,false,[[-.139,.013,.059,.074],[-.081,.004,.13,.154],[.023,-.008,.161,.178],
   [.102,-.03,.171,.202],[.191,-.028,.154,.187],[.272,-.002,.132,.143],[.379,.019,.107,.111],
   [.462,.019,.112,.101],[.536,.014,.107,.08]],14)
  const nose=tone(0x513840,seed%2?.91:.76)
  form(g,nose,false,[[.444,.017,.107,.081],[.505,.018,.122,.098],[.555,.011,.121,.096],
   [.601,.014,.085,.067],[.608,.022,.062,.049]])
  oval(g,tone(nose,.83),0,-.051,.526,.093,.061,.075)
  if(seed%3!==1){
   const w=seed%3===0?.046:.024
   form(g,ivory,false,[[.071,.163,.008,.011],[.148,.16,w,.012],[.234,.149,w*.53,.012,.006],
    [.345,.137,w*.73,.008,.011],[.38,.128,.019,.008,-.007]],8)
  }
  form(g,band,false,[[.371,.008,.122,.128],[.383,.008,.129,.133],[.433,.01,.129,.126],[.441,.01,.12,.118]])
  for(const s of sides){
   oval(g,black,s*.105,.049,.547,.016,.016,.036).rotation.x=-.33
   oval(g,0x291c20,s*.09,-.049,.546,.014,.005,.045).rotation.x=-.12
   oval(g,tone(coat,.78),s*.14,.098,.148,.022,.021,.068).rotation.x=.15
   box(g,leather,s*.146,-.059,.214,.027,.033,.421,.008).rotation.y=-s*.125
   torus(g,brass,s*.134,-.052,.419,.044,.011).rotation.y=pi/2
   oval(g,brass,s*.165,-.059,.102,.017,.021,.018)
  }
  form(g,mane,false,[[-.084,.112,.084,.043],[.014,.155,.11,.068],[.119,.161,.086,.048,.022],
   [.191,.158,.043,.029,.039],[.255,.142,.006,.008,.084]],8)
 })
}

function limb(body:G,s:number,d:number,coat:number,mane:number,sock:boolean){
 const hip=group(body,s*.202,.917,d*.499-.062)
 const dark=tone(coat,.71)
 piece(hip,'thigh'+coat+'/'+d,()=>{
  form(hip,coat,true,[[-.464,0,.042,.047],[-.419,0,.062,.064],[-.326,.012*d,.067,.082],
   [-.239,.019*d,.086,.102],[-.118,-.013*d,.107,d>0?.123:.158],[.013,-.036*d,.128,.173],
   [.112,-.04*d,.095,.114]],9)
  oval(hip,dark,0,-.443,-d*.016,.063,.074,.063)
 })
 const shin=group(hip,0,-.456,0)
 piece(shin,'shin'+dark+'/'+mane+'/'+sock,()=>{
  form(shin,dark,true,[[-.353,-.009,.046,.046],[-.304,-.017,.058,.055],[-.243,-.008,.041,.043],
   [-.094,-.003,.041,.05],[-.05,-.006,.05,.063],[.018,0,.054,.058]],8)
  form(shin,sock?ivory:mane,true,[[-.381,.006,.056,.067],[-.335,-.005,.062,.063],
   [-.302,-.013,.063,.061],[-.25,-.009,.051,.053],[sock?-.208:-.235,-.008,.044,.047]],9)
 })
 const foot=group(shin,0,-.397,0)
 piece(foot,'hoof'+mane,()=>{
  form(foot,hoof,true,[[-.064,.018,.074,.092],[-.056,.018,.077,.093],[-.004,.013,.067,.079],[.027,0,.056,.058]],10)
  form(foot,mane,true,[[.019,0,.061,.067],[.037,0,.059,.063],[.052,-.001,.048,.052]],9)
 })
 return {s,d,hip,shin,foot}
}

export function buildHorse(body:G,trunk:G,options:HorseOptions={}){
 const {coat=0x944528,mane=0x372128,cloth,seed=0}=options
 barrel(trunk,coat,cloth)
 const neck=group(trunk,0,1.069,.404)
 neck.name='颈'
 crest(neck,coat,mane)
 const head=group(neck,0,.791,-.012)
 head.name='马首'
 face(head,coat,mane,seed,cloth)
 const tail=group(trunk,0,1.209,-.799)
 piece(tail,'tail'+mane,()=>{
  form(tail,mane,true,[[-.908,-.092,.011,.009],[-.76,-.14,.088,.061],[-.52,-.157,.119,.089],
   [-.292,-.129,.102,.104],[-.109,-.097,.091,.101],[.021,-.041,.076,.076],[.055,0,.041,.044]])
  for(const s of sides)form(tail,tone(mane,1.32),true,[[-.869,-.087,.008,.006,.081*s],
   [-.711,-.115,.046,.042,.058*s],[-.527,-.19,.069,.07,.049*s],[-.233,-.167,.052,.067,.032*s],
   [-.111,-.103,.014,.041,0]],8)
 })
 const legs=sides.flatMap(s=>sides.map(d=>limb(body,s,d,coat,mane,(seed*7+s*2+d+9)%4===0||seed===0&&s===1)))
 const slack=new T.Vector3(),contact=new T.Vector3(),grip=new T.Vector3(),delta=new T.Vector3()
 const ears=sides.map(s=>{
  const ear=group(head,.101*s,.086,-.043),eye=group(head,.149*s,.053,.171)
  piece(ear,'ear'+coat,()=>{
   form(ear,coat,true,[[0,0,.032,.034],[.074,.013,.046,.054],[.146,.016,.032,.045],[.208,.021,.004,.008]],8)
   oval(ear,tone(coat,.42),0,.107,.054,.028,.069,.013)
  })
  piece(eye,'eye',()=>{
   oval(eye,black,0,0,0,.021,.032,.05)
   oval(eye,0xffe6c9,.017,.01,.016,.007,.008,.008)
   oval(eye,0xffe6c9,-.017,.01,.016,.007,.008,.008)
  })
  const rope=options.reins?Array.from({length:6},()=>box(trunk,leather,0,0,0,.018,1,.019,0)):null
  return {s,ear,eye,rope}
 })
 function bit(out:T.Vector3,s=1,relative=trunk){
  return relative.worldToLocal(head.localToWorld(out.set(s*.134,-.052,.419)))
 }
 function breathe(t:number,gait:number,phase:number,look=0,nod=0){
  const clock=t+seed*1.748,step=phase*pi*2,pulse=Math.sin(clock*2.071)
  const bob=gait*Math.sin(2*step-.63),idle=1-gait
  const swivel=look+idle*(.036*Math.sin(clock*1.19)+.064*Math.sin(clock*.717))
  const graze=nod*(1+.018*Math.cos(3.1*clock))
  neck.rotation.set(.462+.074*bob+.056*gait+.023*pulse+1.619*graze,swivel,.018*pulse,'YXZ')
  head.rotation.set(.474-.037*bob+.045*Math.sin(clock*1.78)-1.003*graze,swivel*.36,-.037*swivel,'YXZ')
  const swish=Math.max(0,Math.cos(1.64*clock))**9*Math.sin(8.42*clock)
  tail.rotation.set(.171+.446*gait+.105*swish+.093*bob,.117*pulse,.128*Math.sin(3.25*clock)+.465*swish)
  for(const {s,ear,eye,rope} of ears){
   const flick=Math.max(0,Math.sin(2.82*clock+s*2.4))**16
   ear.rotation.set(-.855+.43*flick-.27*gait+.036*pulse,s*(.24+flick*.49),-s*(.215+.261*flick))
   eye.scale.y=1-.94*Math.max(0,Math.cos(clock*1.69+1.8))**215
   if(rope){
    bit(contact,s)
    slack.copy(contact)
    for(let j=0;j<rope.length;j++){
     const u=(j+1)/rope.length,h=Math.sin(pi*u)
     grip.set(s*.194,1.355,.118).lerp(contact,1-u)
     grip.y-=(.065+.052*idle)*h;grip.x+=s*.137*h
     delta.subVectors(grip,slack);rope[j].position.lerpVectors(slack,grip,.5)
     rope[j].scale.y=delta.length()+.002;rope[j].quaternion.setFromUnitVectors(up,delta.normalize())
     slack.copy(grip)
    }
   }
  }
  for(const {hip,shin,foot} of legs){
   const lift=hip.position.y-.456*Math.cos(hip.rotation.x)-.397*Math.cos(hip.rotation.x+shin.rotation.x)
   foot.rotation.x=-hip.rotation.x-shin.rotation.x+T.MathUtils.clamp((lift-.08)*2.9,0,.5)
  }
 }
 // Phase is driven by distance. Four staggered beats at a walk become
 // diagonal pairs at a trot. The planted interval has constant velocity.
 function stride(time:number,phase:number,gait:number,stance:number,span:number,look=0,nod=0){
  const beat=Math.cos(phase*4*pi-.89)*gait
  trunk.position.y=.035*beat+.009*Math.sin(time*2.63+seed)
  trunk.rotation.x=.042*Math.sin(2*pi*phase)*gait
  for(const {s,d,hip,shin} of legs){
   const stagger=stance>.42?(d===1?.232:0):d*.037
   const u=(phase+(s*d<0?.5:0)+stagger+1)%1,v=T.MathUtils.clamp((u-stance)/(1-stance),0,1)
   const swing=Math.sin(pi*v)**2
   const dz=span*(u<stance?1-2*u/stance:2*v*v*(3-2*v)-1)+.027*s*d*(1-gait)
   const y=.915-.119*gait+.024*beat-d*.442*trunk.rotation.x
   const a=.456,b=.397
   const drop=Math.min(y-.064-.198*swing*gait,Math.sqrt((a+b-.001)**2-dz*dz))
   hip.position.y=drop+.064+.198*swing*gait
   const knee=d*Math.acos(T.MathUtils.clamp((drop*drop+dz*dz-a*a-b*b)/(2*a*b),-1,1))
   hip.rotation.x=-Math.atan2(dz,drop)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee))
   shin.rotation.x=knee
  }
  breathe(time,gait,phase,look,nod)
 }
 stride(0,0,0,.5,0)
 return {legs,neck,head,tail,bit,breathe,stride}
}
