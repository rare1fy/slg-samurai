import * as T from 'three'
import {Carpenter,blue,beam,wood,red,ink,gold,pi,paper,ease} from './edo-scenes/joinery'
import {Person} from './people'
import {GroundedStride} from './grounded-stride'
import {group,box} from './kit'
import {tether} from './tether'
import {current} from '../landRoute'
import type {State} from '../game'

const mix=T.MathUtils.lerp
const outerZ=10.55,innerZ=1.22,secureZ=-10.48,scanZ=6.22
const cellX=4.15,cellZ=-13.95
const slate=0x414d5d,iron=0x263241

// Slide the two leaves into the wall. Lift the central lintel out of
// the camera cutaway as the party crosses under it.
function portal(root:T.Group,z:number,width:number,title:string,secure=false){
 const b=new Carpenter(19),bar=group(root,0,0,z)
 b.box(beam,0,3.21,0,width*2+.95,.39,.81)
 b.box(ink,0,3.48,0,width*2+1.11,.19,.93)
 b.box(gold,0,3.22,.43,.96,.14,.06)
 b.flush(bar,title+' · 门楣')
 const leaves=[-1,1].map(side=>{
  const post=side*(width+.22)
  b.box(slate,side*(width+4.6),1.39,0,9.1,2.78,.76)
  b.box(ink,side*(width+4.6),2.87,0,9.24,.19,1.02)
  for(let i=0;i<9;i++)b.box(slate,side*(width+.62+i*1.03),3.19,0,.56,.48,.83)
  b.box(secure?iron:red,post,1.71,0,.43,3.43,.92)
  for(const h of [.22,2.68,3.27])b.box(ink,post,h,0,.54,.21,1.02)
  b.lantern(side*(width+.93),1.91,.62,.31)
  b.flush(bar,title+' · 柱')
  const leaf=group(root),half=width/2
  if(secure){
   b.box(0x4d5d72,0,.85,0,width,1.7,.21)
   b.box(0x4d5d72,0,2.62,0,width,.86,.21)
  }
  for(let i=0;i<8;i++)b.box(iron,(i-3.5)*width/8,1.53,0,.09,3.06,.12)
  for(const h of [.19,1.57,2.93]){
   b.box(secure?iron:beam,0,h,0,width,.22,.27)
   for(let i=-2;i<=2;i++)b.ball(gold,width*i*.18,h,.151,.052)
  }
  b.box(iron,-side*(half-.066),1.51,0,.13,3.02,.26)
  b.box(gold,-side*(half-.17),1.47,.16,.18,.38,.072)
  b.flush(leaf,title+' · 闸扇')
  const lamp=box(root,0xff5433,post,2.24,z+.51,.22,.27,.1)
  const open=box(root,0x56edb3,post,2.24,z+.51,.22,.27,.1)
  return {leaf,side,lamp,open}
 })
 const lintel=bar.children[0]
 return (amount:number,heroZ:number)=>{
  lintel.visible=heroZ<z-4.7||heroZ>z+(amount>.68?3.72:.35)
  // The foreground parapet must not cover the handover on the far side.
  const cut=secure?ease(z-.59,z-1.61,heroZ):0
  bar.scale.y=1-.85*cut
  for(const {leaf,side,lamp,open} of leaves){
   leaf.scale.y=bar.scale.y
   lamp.position.y=open.position.y=2.24*bar.scale.y
   leaf.position.set(side*width*(.5+amount),0,z)
   lamp.visible=amount<.75;open.visible=!lamp.visible
  }
 }
}

function grounds(root:T.Group){
 const b=new Carpenter(78)
 b.box(0x383f49,0,-.32,0,38,.49,60)
 // Continue the two apron rows outside the back wall and the entire
 // approach under the camera. Keep the courtyard's seeded stone pattern.
 const apron=new Carpenter(88)
 for(let i=-7;i<8;i++)for(let j=-17;j<18;j++){
  const x=1.64*i+.81*(j%2)
  const stone=j<1?[0x697583,0x5d6b7a,0x64727e]:[0x808084,0x8f8c84,0x888782]
  b.box((Math.abs(j)>11?apron:b).pick(stone),x,-.057,j*1.67,1.628,.15,1.657)
 }
 for(const side of [-1,1]){
  b.at(side*5.72,0,14.4,0,()=>b.house(4.2,5.18,3.21,0,blue,true))
  b.banner(side*3.14,12.33,-side*.34,blue,.89)
  b.box(slate,side*3.37,1.29,5.88,.58,2.58,9.23)
  b.box(ink,side*3.37,2.67,5.88,.76,.18,9.36)
  for(const z of [3.7,8.44])b.lantern(side*3,1.68,z,.24)
  b.box(blue,side*.91,1.14,scanZ,.18,2.28,.63)
  for(const y of [.24,1.73,2.03])b.box(gold,side*.91,y,scanZ,.207,.07,.66)
  // Leave a reception bay ahead of the two rows of occupied cells.
  for(const z of [-5.7,-8.79]){
   b.box(beam,side*4.44,.081,z,3.88,.16,3.06)
   b.box(ink,side*6.33,1.24,z,.19,2.48,3.08)
   b.box(0x817664,side*4.54,.24,z,2.63,.15,1.26)
   b.box(paper,side*5.42,.39,z,.52,.15,1.04)
   for(const d of [-1,1]){
    b.box(wood,side*4.41,1.14,z+d*1.5,3.91,2.28,.13)
    b.box(beam,side*2.51,1.33,z+d*1.5,.159,2.66,.169)
   }
   b.box(beam,side*2.51,2.47,z,.21,.22,3.14)
   for(let i=-6;i<=6;i++)b.box(iron,side*2.51,1.22,z+i*.24,.129,2.46,.094)
   b.lantern(side*2.61,2.02,z-1.35,.202)
  }
  b.box(wood,side*4.54,1.42,-2.36,.23,2.84,3.74)
  b.box(blue,side*4.14,1.39,-4.11,3.4,2.78,.23)
  b.lantern(side*3.94,1.96,-3.85,.32)
 }
 b.box(beam,0,2.21,scanZ,2.21,.24,.66)
 // The warden's map desk sits outside the player's walkable corridor.
 b.box(wood,3.48,.45,-2.12,1.78,.9,2.74)
 b.box(beam,3.48,.94,-2.12,1.93,.112,2.87)
 b.box(paper,3.35,1.01,-2.12,1.21,.04,1.87)
 for(let j=0;j<6;j++)b.box(blue,3.25+j*.11,1.04,-2.23,.035,.015,.79+.4*b.rnd())
 for(let i=0;i<4;i++){
  b.box(gold,2.88+i*.47,1.71,-3.94,.44,.81,.04)
  b.box(0x508699,2.88+i*.47,1.71,-3.91,.37,.75,.033)
  b.box(paper,2.88+i*.47,1.71,-3.88,.18,.49,.03)
 }
 b.box(wood,-3.8,.48,-2.22,.91,.96,2.13)
 b.box(beam,-3.8,1,-2.22,1.08,.12,2.24)
 for(let i=0;i<4;i++)b.box(i%2?red:paper,-3.77,1.13+i*.11,-2.32,.61,.1,.74)
 // The right-hand room opens north. The open roof keeps the inmate
 // visible after the barred door closes behind him.
 b.box(slate,0,1.46,-17.56,18,2.92,.54)
 for(const x of [-3.43,.36,cellX,7.94]){
  b.box(0x414a54,x,.062,-15.65,3.76,.096,3.32)
  b.box(wood,x-.76,.23,-15.81,1.23,.25,2.49)
  b.box(0xb5a27a,x-.76,.4,-15.81,1.17,.106,2.41)
  b.box(paper,x-.76,.52,-16.55,1,.14,.43)
  for(const d of [-1,1]){
   b.box(iron,x+1.85*d,1.25,-15.64,.18,2.5,3.44)
   b.box(slate,x+1.47*d,1.23,cellZ,.89,2.46,.36)
   b.box(beam,x+1.08*d,1.29,cellZ,.21,2.58,.51)
   b.lantern(x+1.41*d,1.83,cellZ+.28,.195)
  }
  if(x!==cellX)for(let i=-4;i<=4;i++)b.box(iron,x+i*.21,1.14,cellZ,.086,2.28,.09)
 }
 b.flush(root,'黑壁狱 · 验身门与专押监舍')
 const cell=group(root,cellX,0,cellZ)
 for(let i=-4;i<=4;i++)b.box(ink,i*.22,1.14,0,.094,2.28,.102)
 for(const y of [.22,1.92,2.22])b.box(beam,0,y,0,1.96,.132,.18)
 b.box(gold,-.72,1.04,.09,.2,.31,.13)
 b.flush(cell,'特监牢门')
 return cell
}

// Only the detainee passes through the scanner. The retainers follow
// the outer lanes until they can regroup on the inner side.
export function blackwall(root:T.Group){
 const cell=grounds(root)
 const outer=portal(root,outerZ,2.44,'外门')
 const inner=portal(root,innerZ,2.44,'内门')
 const secure=portal(root,secureZ,1.82,'特监门',true)
 const scan=box(root,0x65f9ef,0,2,scanZ,1.63,.057,1.02)
 const redLight=box(root,0xff4129,-.24,2.22,scanZ+.34,.4,.14,.09)
 const greenLight=box(root,0x32f095,.24,2.22,scanZ+.34,.4,.14,.09)
 const glow=new T.PointLight(0x5ffff4,4,2.1);root.add(glow)
 const hero=new Person(root,'141'),aya=new Person(root,'170'),guard=new Person(root,'147-escort')
 const warden=new Person(root,'150'),envoy=new Person(root,'140')
 hero.head.name='lord';warden.head.name='warden';envoy.head.name='envoy'
 const custody=[new Person(root,'133-held'),new Person(root,'166-held')]
 const uniform=[new Person(root,'133-cell'),new Person(root,'166-cell')]
 const rope=tether(root,'押解绳')
 const scroll=group(root)
 box(scroll,paper,0,0,0,.5,.036,.44)
 for(const d of [-1,1])box(scroll,gold,0,.027,d*.21,.59,.047,.05)
 box(scroll,red,.08,.029,.045,.092,.024,.09)
 const stride=new Map<Person,GroundedStride>(),poses=new Map<Person,T.Vector3>()
 let prior=-1
 function walk(p:Person,x:number,z:number,yaw:number,t:number,y=.025){
  const from=poses.get(p),dx=x-(from?.x??x),dz=z-(from?.z??z),moving=Math.hypot(dx,dz)>.001
  p.pose(x,z,moving?Math.atan2(dx,dz):yaw,t,moving?.6:0,0,y)
  if(!from){
   poses.set(p,p.root.position.clone())
   stride.set(p,new GroundedStride(p))
  }else from.copy(p.root.position)
  stride.get(p)!.update(t)
 }
 const edge=new T.Vector3()
 return (s:State,t:number)=>{
  const q=current(s),stop=s.land?.prisonStop,age=s.workTime
  const certificate=q?.scene==='receiptWolf'
  const action=stop??(q?.transfer==='warden'||certificate?'envoy':q?.transfer)
  const [x,z]=s.wingPos
  const checking=action==='scan',atGate=action==='gate',receiving=action==='warden'
  const locking=action==='cell',award=action==='envoy'
  const checked=action!=='outer'&&(!checking||age>=2.91)
  const index=q?.actor===166||certificate?1:0
  const prisoner=(checked?uniform:custody)[index]
  for(const p of [...custody,...uniform])p.root.visible=p===prisoner
  const opening=ease(.11,1.11,age)
  outer(action==='outer'?opening:1,z)
  inner(action==='outer'||checking?0:atGate?opening:1,z)
  secure(locking||award?1:action==='special'?opening:0,z)
  const enter=award?1:locking?ease(.55,2.06,age):0
  cell.position.x=cellX+(locking?1.98*(ease(.03,.5,age)-ease(2.11,2.75,age)):0)
  // Move aside before walking past a scanner post. Endpoints match
  // the coordinates committed by the room controller at the cut.
  const leave=checking?ease(.44,1.36,age):0,pass=atGate?ease(.54,1.3,age):0
  const transfer=award?1:locking?ease(.01,.57,age):0
  const hx=checking?mix(x,1.52,ease(0,.45,age))-.15*leave:atGate?mix(x,0,pass):mix(x,3.3,transfer)
  const lane=locking&&z< -11?Math.min(z,-11-.33*ease(1.15,1.61,hx)):z
  const hz=checking?mix(z,5.22,leave):atGate?mix(z,1.86,pass):mix(lane,-12.8,transfer)
  const talk=receiving&&age>0
  const facing=talk?Math.atan2(-2.82-hx,-2.6-hz):award||transfer>.91?pi/2:
   checking&&leave===1?-1.07:locking&&z<-11.22?pi/2:pi
  walk(hero,hx,hz,facing,t)
  // As the leader turns right, each follower walks to the bend before
  // turning too. No diagonal shortcut through the high-security wall.
  function follow(rank:number,side:number){
   const turn=locking?ease(-10.36,-11.53,hz)*ease(.12,1.81,hx):0
   const along=hx-rank
   const wide=side*(.77+.8*(1-ease(0,1.31,Math.abs(hz+rank-scanZ))))
   const lineX=side?wide+hx*.18:hx*.7
   const eastX=Math.max(0,along)+side*.74*(1-ease(-.86,.12,along))
   const eastZ=Math.min(hz,-12.13)+Math.max(0,-along)+side*.66*ease(-.86,.12,along)
   return [mix(lineX,eastX,turn),mix(hz+rank,eastZ,turn)]
  }
  let [px,pz]=follow(1.42,0)
  if(checking){
   px=mix(px,0,ease(0,.6,age))
   pz=mix(z+1.42,scanZ,ease(.45,1.47,age))
  }else if(atGate){
   const gather=ease(5.22,3.56,hz)
   px*=gather;pz=mix(scanZ,pz,gather)
  }else if(locking||award){
   const line=award?1:ease(.05,.81,age)
   px=mix(px,cellX+.22*enter,line)
   // Step around the magistrate's right shoulder before turning north.
   const around=locking?ease(0,.38,age)-ease(.49,.85,age):0
   pz=mix(pz,-12.17,line)+.72*around-3.23*enter
  }
  const turnBack=ease(.84,1,enter)
  walk(prisoner,px,pz,pi*(1-turnBack),t,.025+.09*ease(cellZ+.21,cellZ-.21,pz))
  prisoner.bound()
  for(const [i,p] of [aya,guard].entries()){
   const side=i?1:-1
   let [ax,az]=follow(2.82,side)
   if(checking){
    ax=mix(ax,side*1.57,ease(.19,1.23,age))
    az=mix(z+2.82,7.54,ease(.48,1.75,age))
   }else if(atGate){
    ax=mix(side*1.57,ax,ease(5.22,4.11,hz))
    az=mix(7.54,az,ease(5.22,4.11,hz))
   }
   if(locking||award){
    const wait=award?1:transfer
    ax=mix(ax,1.64+.87*i,wait)
    az=mix(az,-12.21+.49*i,wait)
   }
   walk(p,ax,az,locking&&z<-11.55||award?1.99:pi,t)
  }
  if(enter>.05||checking&&age>.27||talk)rope()
  else rope(hero,prisoner)
  rope.draw(Math.max(0,Math.min(.12,t-prior)));prior=t
  const sweep=age-1.42
  scan.visible=glow.visible=checking&&sweep>=0&&sweep<2.27
  scan.position.y=1.94-1.83*ease(.13,1.7,sweep)
  glow.position.copy(scan.position);glow.position.z+=.44
  glow.intensity=4*(ease(0,.21,sweep)-ease(1.92,2.27,sweep))
  greenLight.visible=checked;redLight.visible=!checked

  warden.pose(-2.82,-2.6,Math.atan2(hx+2.82,hz+2.6),t,0,0,.025)
  if(talk){
   if(age<2.01){
    hero.reply(age)
    warden.bow(.5*Math.sin(pi*ease(.12,1.42,age)))
   }else{
    warden.reply(age-2.01)
    const point=ease(2.34,2.92,age)-ease(4,4.56,age)
    warden.nodes.Arm_L.rotation.x-=point*1.17
    warden.nodes.Arm_L.rotation.z+=point*.47
    hero.bow(.32*Math.sin(pi*ease(3.81,4.81,age)))
   }
  }
  // The envoy approaches only as the cell locks, then offers a sealed
  // scroll. Both hands use the same world-space edge during the handoff.
  envoy.root.visible=!certificate&&(award||!index&&locking&&age>1.32)
  scroll.visible=award&&!certificate&&age>.65
  if(envoy.root.visible){
   const arrive=award?1:ease(1.32,2.83,age)
   walk(envoy,mix(7.52,4.89,arrive),-12.79,-pi/2,t)
  }
  if(award&&!certificate&&age>0){
   if(age<2.9)envoy.reply(age)
   else{
    hero.reply(age-2.9)
    hero.bow(.81*Math.sin(pi*ease(3.49,4.69,age)))
    envoy.bow(.51*Math.sin(pi*ease(3.76,4.81,age)))
   }
   if(scroll.visible){
    const offer=ease(.65,1.36,age),take=ease(2.37,3.18,age)
    scroll.position.set(4.56-.45*offer-.41*take,.95+.29*offer-.13*take,-12.78)
    if(take<.86)envoy.reach('R',edge.copy(scroll.position).setX(scroll.position.x+.22),root)
    if(age>1.77)hero.reach('L',edge.copy(scroll.position).setX(scroll.position.x-.22),root)
   }
  }
 }
}
