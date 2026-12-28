import * as T from 'three'
import {Person} from '../engine/people'
import {GroundedStride} from '../engine/grounded-stride'
import {bake,box,cedar,cream,cyl,dark,gold,group,ink,pi,puff,torus} from '../engine/kit'
import type {BattleEffects} from './effects'
import {bowBurst,cartBurst,skillReady,step,windup,type Unit} from './combat'

const ease=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b)
const ramp=(t:number,a:number,b:number,c:number,d:number)=>ease(t,a,b)*(1-ease(t,c,d))
const arc=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))

function longbow(grip:T.Group){
 const bow=group(grip),stave=group(bow)
 for(let i=-5;i<=5;i++){
  const v=i/5
  box(stave,i===0?gold:dark,0,v*.62,-.22*v*v,.046,.143,.051,.012).rotation.x=-Math.atan(.71*v)
 }
 bake(stave)
 const strings=[-1,1].map(()=>box(bow,cream,0,0,0,.012,1,.012,0))
 const nock=group(bow)
 const arrow=missile(nock,'arrow')
 return {bow,nock,draw(depth:number,loaded:boolean){
  arrow.visible=loaded
  nock.position.set(0,0,-.22-depth)
  strings.forEach((line,i)=>{
   const sign=i?1:-1
   line.position.set(0,sign*.31,-.22-depth*.5)
   line.rotation.x=sign*Math.atan2(depth,.62)
   line.scale.y=Math.hypot(.62,depth)
  })
 }}
}

type Shot='arrow'|'bomb'
export function missile(parent:T.Object3D,kind:Shot){
 const g=group(parent)
 if(kind==='arrow'){
  cyl(g,cedar,0,0,.311,.019,.622,.019,6).rotation.x=pi/2
  cyl(g,0xf8f4de,0,0,.662,0,.168,.066,5).rotation.x=pi/2
  for(const side of [-1,1])box(g,cream,.03*side,0,.069,.058,.023,.139,.004).rotation.y=side*.18
 }else if(kind==='bomb'){
  puff(g,ink,0,0,0,.133)
  cyl(g,cedar,0,.14,0,.022,.093)
  puff(g,0xff8623,0,.203,0,.043)
 }
 bake(g)
 return g
}

// The woodcutter carries his axe on his back in the map rig. It shares
// Garment with the front sash, so move only the rear tool into his hand.
// Keep the cached character intact for subsequent map and preview renders.
function equipAxe(garment:T.Mesh,weapon:T.Group){
 const source=garment.geometry,pos=source.getAttribute('position')
 const sash:number[]=[],axe:number[]=[]
 // The garment guide ends at z=-77 and the axe starts at -91 (2 mm/unit).
 for(let i=0;i<pos.count;i+=3){
  const part=pos.getZ(i)<-.168?axe:sash
  part.push(i,i+1,i+2)
 }
 garment.geometry=source.clone().setIndex(sash)
 const tool=new T.Mesh(source.clone().setIndex(axe),garment.material)
 // Rotate the original diagonal handle to local +Y and its edge forwards.
 const grip=new T.Vector3(.19,-.132,-.206).lerp(new T.Vector3(-.244,.5,-.216),.19)
 tool.geometry.translate(-grip.x,-grip.y,-grip.z).rotateZ(-Math.atan2(.434,.632)).rotateY(pi/2)
 // The giant rig's wide shoulders extend his reach. Place the cutting edge
 // on the same contact arc as the sword tip used by the hit effect.
 tool.scale.set(1.43,1.71,1.43)
 tool.castShadow=tool.receiveShadow=true
 weapon.scale.y=.6
 weapon.add(tool)
}

type FarmTalk={other?:Unit,elapsed:number,age:number,speaking:boolean,opening?:number}

export function soldier(root:T.Group,u:Unit,effects?:BattleEffects,onCart=false){
 const role=u.ally&&u.role==='genji'?'gang':u.role
 const actor=new Person(root,u.model??role,u.boss?1.28:u.ally?1.12:1.045,u.id*1.8,role==='130'&&u.front)
 const n=actor.nodes,spear=actor.spear
 // Hand props inherit each character's torso width. Fit the shorter
 // village spear to Tatsukichi's wider grip and the same melee reach.
 const villageSpear=role==='130'&&!!spear
 if(villageSpear)spear.scale.y=.58
 const bow=!u.front&&role!=='elder'&&role!=='carpenter'&&(onCart||!u.boss||role==='174')?longbow(actor.grip.L):null
 const missileKind=bow?'arrow':role==='carpenter'?'bomb':'spirit'
 const weapon=spear??group(actor.grip.R)
 // Hachiro's broad shoulders put the hand farther forward. Fit his
 // short blade to the same point of contact as the other swords.
 if(role==='155')weapon.scale.y=.77
 const blade=u.front&&!spear
 const muzzle=bow?.nock??new T.Group()
 if(blade&&role==='126')equipAxe(n.Garment as T.Mesh,weapon)
 else if(blade){
  cyl(weapon,ink,0,.011,0,.032,.284,.032,8)
  cyl(weapon,gold,0,.157,0,.11,.035,.11,8)
  box(weapon,0xf9efd4,0,.604,0,.06,.87,.107,.009)
  cyl(weapon,0xf9efd4,0,1.08,0,0,.135,.054,4)
  bake(weapon)
 }else if(role==='carpenter'){
  muzzle.position.set(0,.042,.088)
  missile(muzzle,'bomb')
 }else if(!bow&&!spear){
  cyl(weapon,cedar,0,.226,0,.029,1.672,.029,8)
  cyl(weapon,gold,0,1.048,0,.061,.155,.061,8)
  torus(weapon,gold,0,1.208,0,.132,.028)
  puff(weapon,u.boss?0xea3d21:0x46beac,0,1.209,0,.079)
  bake(weapon)
  muzzle.position.y=1.21
 }
 if(!bow&&!spear&&!blade)weapon.add(muzzle)
 const target=new T.Vector3(),restPoint=new T.Vector3()
 const stride=new GroundedStride(actor)
 let yaw=u.angle,lastClock=-1,x=u.x,z=u.z,travel=0
 let strideLean=0,lastHit=-1,startBack=0,startSide=0,back=0,side=0
 function draw(clock:number,time:number,preview:boolean,outcome:boolean|null,tail:number,talk?:FarmTalk){
  const dt=lastClock<0?0:Math.max(0,clock-lastClock)
  lastClock=clock
  const death=u.hp?-1:time-u.death
  // The defeated heir is taken alive. Leave his rig on the pass until
  // the report covers the field, including after a fast-forward.
  if(role==='173'&&death>=0){
   weapon.visible=false
   actor.pose(u.x,u.z,yaw,clock,0,0,0,'angry')
   actor.pinKneel(.36*Math.sin(clock*5),ease(death,0,.47),1)
   if(death>.48)actor.bound()
   return
  }
  actor.root.visible=death<.84
  if(!actor.root.visible)return

  // Wind-up uses the simulation's discrete release tick. The hands reach
  // contact on that tick, hold it briefly, then carry the weight through.
  const winding=!!u.hp&&u.windup>0&&outcome===null
  const ticks=Math.ceil(u.windup/step-1e-8)
  const age=winding?time-(Math.floor(time/step+1e-6)+ticks)*step:time-(u.strike?.at??-5)
  const strong=winding?skillReady(u,ticks*step):!!u.strike?.special
  const burst=onCart&&(winding?u.guard>0:u.strike?.volley)?cartBurst:strong?bowBurst(u):undefined
  const lastRelease=burst?burst[burst.length-1]:0
  const high=winding?(u.strike?!u.strike.high:u.slot%2===0):!!u.strike?.high
  const overhead=blade&&high&&!strong
  // A spear springs from the rear hip. The heavier cross-cut takes a longer
  // path and brakes later. Both meet the target on the same release tick.
  const launch=spear?-.066:overhead?-.087:strong?-.119:-.093
  const hold=strong?.07:overhead?.058:.037
  const follow=spear?.127:strong?.218:.173
  const load=ramp(age,-windup,launch-.012,launch,0)
  const drive=ramp(age,launch,0,hold,follow)
  const finish=ramp(age,hold,follow,follow,strong?.57:.435)
  const push=drive+.62*finish
  const advance=ramp(age,-.175,-.025,.219,strong?.485:.42)
  const lift=u.front?.082*Math.sin(pi*advance):0
  // Once the farm is clear, lower the weapon and step round to the
  // surviving partner. Turn before planting the feet, never after IK.
  const restArms=talk?ease(talk.elapsed,.03,.71):0
  const end=ease(tail,.22,1.04)
  const triumph=outcome===u.ally&&u.hp?end*(1-restArms):0
  const slump=outcome!==null&&outcome!==u.ally?end:0
  let heading=preview?(u.ally?pi-u.x*.085:-u.x*.082):
   !u.hp?yaw:u.strike&&age>=0&&age<lastRelease+(u.walking?.075:.194)?u.strike.angle:u.angle
  if(talk?.other){
   const facing=Math.atan2(talk.other.x-u.x,talk.other.z-u.z)
   heading+=arc(heading,facing)*ease(talk.elapsed,.09,1.12)
  }
  const turn=arc(yaw,heading)
  const committed=winding||age>=0&&age<hold
  const limit=(committed?14.2:8.8)*dt
  if(preview||!dt)yaw=heading
  else yaw+=T.MathUtils.clamp(turn*(committed?1:1-Math.exp(-19*dt)),-limit,limit)
  const look=T.MathUtils.clamp(arc(yaw,heading),-.65,.65)
  const struck=time-(u.hit?.at??-5),blocked=u.hit?.blocked
  const incoming=(u.hit?.angle??yaw)-yaw
  // A flurry starts from the current flinch, avoiding a reset to neutral
  // for every arrow. A parry catches the blow on the shaft, not the chest.
  if(u.hit&&u.hit.at!==lastHit){
   lastHit=u.hit.at;startBack=back;startSide=side
  }
  const heavy=u.hit?.heavy
  const shock=ease(struck,-.009,blocked?.033:.052)
  const recover=1-ease(struck,heavy?.118:.076,blocked?.234:heavy?.389:.284)
  const impact=(blocked?.34:heavy?1.26:.84)*(1-.74*drive)
  back=T.MathUtils.lerp(startBack,impact*Math.cos(incoming),shock)*recover
  side=T.MathUtils.lerp(startSide,impact*Math.sin(incoming),shock)*recover
  const recoil=Math.hypot(back,side)
  const block=blocked?ramp(struck,-.018,.034,.091,.279):0
  const guard=spear&&u.hp&&!u.walking?.42*ease(u.guard,0,.18)*ease(age,.17,.37):0
  const brace=(guard+(1-guard)*block)*(1-drive)*(1-load)
  const drop=ease(death,.026,.33),fall=ease(death,.117,.48)-.067*ramp(death,.48,.54,.54,.65)
  const breathing=Math.sin(clock*4.6+u.id*2.71)*(1-drop)
  const low=1-u.hp/u.max
  const distance=Math.hypot(u.x-x,u.z-z)
  const run=!onCart&&u.walking&&!!u.hp&&outcome===null
  travel+=distance;x=u.x;z=u.z
  strideLean+=((run?1:0)-strideLean)*(1-Math.exp(-dt*(run?18:24)))
  actor.pose(x,z,yaw,clock,+run,0,.045,
    death>=0||struck<.173?'hurt':preview||talk||triumph>.55?'idle':'battle',travel)

  // The leading foot lands just before contact. The rear foot stays
  // planted, and the hips transfer weight between them through recovery.
  const lead=blade?-1:1
  if(!run){
   const front=.116+(u.front?.135*advance:.03)+.211*drop,rear=-.134+.238*drop
   const depth=(u.front?.068:.031)*advance
   actor.plant(lead>0?front:rear,lead>0?rear:front,
    .706+.013*breathing-.044*load-depth-.037*recoil-.031*low-.308*drop-.174*fall+.029*triumph-.042*brace,
    .022*breathing-.075*load+(u.front?.152:.067)*push-.069*back-.107*drop,
    .049,lead>0?lift:0,lead<0?lift:0)
  }
  // During weapon contact both soles carry weight. Do not auto-correct
  // the stance by taking another step until the blade starts to recover.
  if(u.hp)stride.update(clock,!run,!run&&u.front&&age>=-.022&&age<.194)
  else stride.reset()
  // Ease out of the running lean independently of lower-body foot locking.
  n.Torso.rotation.x+=.245*(strideLean-Number(run))
  const pitch=.083+.04*low+(overhead?-.114:.04)*load+.157*push-.27*back-1.75*fall+.22*slump-.105*triumph
  const aim=ramp(age,-windup,-.052,burst?lastRelease+.03:.077,burst?lastRelease+.26:.33)
  const twist=(blade?.06-(overhead?.185:strong?.68:.48)*load+.28*drive+(overhead?.275:strong?.76:.51)*finish:
   spear?-.435+.16*load-.19*push+.271*brace:bow?-.32-.52*aim:-.31*load+.29*push)*(1-fall)+.32*look
  const roll=.18*side+.083*lead*(load-push)+.174*fall*lead
  n.Torso.rotation.x+=pitch
  n.Torso.rotation.y+=twist
  n.Torso.rotation.z+=roll
  n.Head.rotation.x+=-.65*pitch-.19*back+.09*finish+.19*slump-.61*fall
  n.Head.rotation.y=(preview?n.Head.rotation.y:.022*breathing)-.89*twist+look
  n.Head.rotation.z+=-.68*roll+.151*side
  if(talk){
   const nod=ramp(talk.age,.09,.31,.37,.72)
   if(talk.speaking){
    actor.face('talk',talk.age,talk.opening)
    n.Head.rotation.x+=.16*nod+.038*Math.sin(talk.age*7.3)
    n.Torso.rotation.x+=.067*nod
   }else if(talk.other)n.Head.rotation.x+=.105*ramp(talk.age,.58,.79,.84,1.16)
  }
  const rest=.029*breathing+.068*recoil
  if(spear){
   // Alternate the preparation above and below the opponent's guard.
   // Leave the contact pose unchanged so the point still lands on line.
   const chamber=strong?-.127:high?.098:-.071
   actor.reach('L',target.set(.13-.085*load+.058*brace,
    .18+rest+.082*push+.245*triumph+.084*brace+chamber*load,.446-.118*load+.091*push-.117*brace))
   spear.rotation.set(1.23+.24*drive+(.38+.84*chamber)*finish-(.372+2*chamber)*load-.93*triumph+.67*fall-.157*brace,
    (villageSpear?.314:.211)-.064*drive+1.135*brace,0,'YXZ')
   actor.reach('R',target.set(0,-.389,0),spear)
  }else if(blade){
   actor.reach('R',target.set(-.22-(overhead?.101:.337)*load+.037*drive+.24*finish-.16*triumph-.123*restArms,
    .166+rest+(overhead?.52:.243)*load+.114*drive-.094*finish+.606*triumph-.22*restArms,.4-.215*load+.136*drive-.027*finish-.18*triumph-.22*restArms))
   weapon.rotation.set(.743-(overhead?1.21:.056)*load+.736*drive+(overhead?1.46:strong?.764:1.118)*finish+.41*fall-.59*triumph+1.16*restArms,
    .17-.69*restArms-(overhead?.563:strong?1.88:1.517)*load-.147*drive+(overhead?.346:strong?1.55:.94)*finish,0,'YXZ')
   actor.reach('L',target.set(.179+.169*load+.186*push,.112+rest+.107*load-.087*push-.14*restArms,.341+.132*load-.193*push-.14*restArms))
  }else if(bow){
   // Keep the first snap fast, then use the gap to nock and draw
   // the next arrow. The hunter has longer to draw than the triple shot.
   let index=0
   while(burst&&index+1<burst.length&&age+1e-7>=burst[index+1])index++
   const release=burst?age-burst[index]:age
   const repeat=burst&&age>=0&&index+1<burst.length
   const gap=repeat?burst[index+1]-burst[index]:0,nock=gap*.53
   const pull=(release<0?ease(age,-windup,-.022):1-ease(release,0,.036))+
    (repeat?ease(release,nock,gap*.93):0)
   // The fingers follow the string until release, then continue back by
   // the cheek while the string springs forward independently.
   const loose=ramp(release,0,.036,repeat?.038:.072,repeat?nock:.273)
   // Bring the bow in as the hand returns. With the elbow fully extended
   // the unbent string is beyond the drawing hand's reach.
   const gather=repeat?ramp(release,.032,nock*.96,nock,gap*.89):0
   actor.reach('L',target.set(.237+.153*aim-.036*gather,.115+rest+.257*aim-.129*restArms,.422+.106*aim-.115*gather-.173*restArms))
   bow.bow.rotation.set(.29-.366*aim+.46*restArms,.295-.162*aim,-.62+.489*aim,'YXZ')
   bow.draw(.331*pull,age>=-windup&&age<0||!!repeat&&release>=nock)
   if(restArms){
    n.Torso.worldToLocal(bow.nock.getWorldPosition(target))
    actor.reach('R',target.lerp(restPoint.set(-.24,.008+rest,.18),restArms))
   }else actor.reach('R',target.set(-.092*loose,.013*loose,-.384*loose),bow.nock)
  }else{
   const bomb=role==='carpenter',heal=role==='elder'&&strong
   actor.reach('R',target.set(-.305-.184*load+.123*push,.114+rest+(bomb?.565:.285)*load+
    (bomb?.349:.209)*drive-.057*finish+.37*triumph,.318-(bomb?.532:.19)*load+.204*drive+.094*finish))
   actor.reach('L',target.set(.266+.112*push,.078+rest+.192*load+.245*+heal*push,.275+.178*load-.192*push))
   weapon.rotation.set(.184-.56*load+(heal?-.37:.983)*drive+.568*finish-.34*triumph,.19,0,'YXZ')
   if(bomb)weapon.visible=age<0||age-Math.max(0,death)>.379
  }
  if(fall>0){
   // Release the second hand. The elbows fall out to the sides and the
   // weapon settles horizontally instead of remaining raised in the air.
   for(const hand of ['L','R'] as const){
    const sign=hand==='L'?1:-1
    n['Coat_'+hand].rotation.x+=1.08*fall
    n.Torso.worldToLocal(actor.grip[hand].getWorldPosition(target))
    actor.reach(hand,target.lerp(restPoint.set(sign*.666,-.03,.015),fall))
   }
   const prop=bow?.bow??weapon
   prop.rotation.x+=(pi/2-prop.rotation.x)*fall
   prop.rotation.y+=((spear?.63:bow?.05:-1.51)-prop.rotation.y)*fall
   prop.rotation.z*=1-fall
  }
  effects?.actor(u,actor,weapon,muzzle,age,strong,preview)
 }
 return {draw,muzzle,missileKind,actor,weapon}
}
