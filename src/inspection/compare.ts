import * as T from 'three'
import {reachHand} from './hands'
import {likenessOverlay} from './likeness'
import {busts} from '../cast-art'
import {Person} from '../engine/people'
import {GroundedStride} from '../engine/grounded-stride'
import {bake,box,group,pi,torus} from '../engine/kit'
import {Carpenter,beam,wood,ink,gold,paper,sides,ease,clamp} from '../engine/edo-scenes/joinery'
import {fx} from '../foley'
import {trialSpeech} from '../trial-speech'
import {hearingCut} from './hearing-cut'
import type {Stage,Activity} from './types'
import './compare.css'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const font='"West Gate Kai",KaiTi,STKaiti,SimSun,serif'
type Book={hand:T.Group,stamp:()=>void,dispose:()=>void}

function jail(root:T.Group){
 const b=new Carpenter(771),cell=group(root,2.27,0,0,-pi/2),gate=group(cell)
 b.box(paper,0,1.32,-1.46,3.1,2.64,.09)
 b.box(wood,0,.26,-1.39,3.1,.52,.07)
 for(const s of sides){
  b.box(beam,s*.69,1.21,0,.102,2.42,.131)
  b.box(ink,s*.69,.18,.01,.109,.36,.138)
  for(let i=1;i<=5;i++){
   b.box(beam,s*(.69+i*.155),1.21,0,.056,2.42,.085)
   b.box(beam,s*1.42,1.21,-i*.23,.056,2.42,.085)
  }
 }
 b.box(beam,0,2.26,0,3.2,.24,.17)
 b.box(beam,0,.048,0,3.2,.096,.15)
 b.box(gold,0,2.26,.097,.47,.184,.03)
 b.crest(0,2.26,.126,.076,ink)
 b.flush(cell,'牢口')
 for(let i=-4;i<=4;i++)b.box(i%2?beam:0x533731,i*.157+.06,1.12,.013,.036,2.04,.052)
 for(const y of [.19,1.03,2.073]){
  b.box(beam,0,y,.066,1.38,.104,.079)
  for(const s of sides)b.box(ink,s*.598,y,.109,.12,.115,.024)
 }
 b.flush(gate,'栅门')
 const lock=group(gate,-.55,1.02,.15)
 torus(lock,gold,0,0,0,.061,.014)
 box(lock,gold,0,-.096,0,.164,.106,.068,.01)
 box(lock,ink,0,-.086,.038,.018,.036,.007,0)
 return (age:number)=>{
  gate.position.x=1.47*(1-ease(2.24,2.68,age))
  lock.visible=age>=2.68
  lock.rotation.z=.39*Math.sin(Math.max(0,age-2.68)*21)*Math.exp(-Math.max(0,age-2.68)*6)
 }
}

function courtSeal(root:T.Group){
 const seal=group(root),b=new Carpenter(254)
 b.box(0x7d211b,0,0,0,.125,.059,.099)
 b.box(gold,0,.033,0,.129,.012,.103)
 b.rod(0xb43922,0,.081,0,.037,.086,true)
 b.rod(gold,0,.124,0,.032,.012)
 b.flush(seal,'奉行印')
 return seal
}

function warrant(root:T.Group){
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=524
 const c=canvas.getContext('2d')!
 c.fillStyle='#efd7a5';c.fillRect(0,0,384,524)
 c.lineWidth=9;c.strokeStyle='#60371e';c.strokeRect(12,12,360,500)
 c.fillStyle='#512d19';c.font='bold 70px '+font;c.textAlign='center'
 c.fillText('收 押 状',192,103)
 c.fillRect(38,128,308,5)
 c.font='bold 47px '+font;c.fillText('黑田佐助',192,209)
 for(let y=241;y<460;y+=49)c.fillRect(47,y,288,3)
 c.translate(263,368);c.rotate(-.17)
 c.strokeStyle=c.fillStyle='#9d2718';c.strokeRect(-58,-63,116,126)
 c.font='bold 74px '+font;c.fillText('验',0,24)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const sheet=new T.Mesh(new T.PlaneGeometry(.356,.487),new T.MeshBasicMaterial({map}))
 root.add(sheet);sheet.rotation.x=-pi/2
 return {sheet,dispose(){map.dispose();sheet.geometry.dispose();sheet.material.dispose()}}
}

// Coordinates are on the original bust, in its own frame. Both portraits
// use the same crop, so the marks stay aligned when the viewport changes.
function likeness(stage:Stage){
 const {host,hint,progress,finish}=stage
 const overlay=document.createElement('div')
 overlay.className='sasuke-pair'
 const art='<img alt="">'+likenessOverlay+
  '<i data-trait="scar"></i><i data-trait="seam"></i>'
 overlay.innerHTML='<div class="sasuke-live">'+art+'</div><div class="sasuke-sheet">'+
  '<div class="sasuke-sketch">'+art+'</div><strong>人相书</strong><em>缉</em></div>'
 for(const img of overlay.querySelectorAll('img'))img.src=busts[171]
 host.insertBefore(overlay,host.querySelector('header'))
 const traits=['scar','seam'],names=['右眼下的刀痕','肩头的缝线']
 const points=traits.map(trait=>overlay.querySelector<HTMLElement>('.sasuke-sketch [data-trait="'+trait+'"]')!)
 let bits=0
 const next=()=>bits===1?1:0
 const help=()=>{
  const i=next()
  overlay.dataset.guide=traits[i]
  hint('点画像上的'+names[i])
 }
 return {
  help,
  tap(x:number,y:number){
   if(bits===3)return
   const r=host.getBoundingClientRect()
   const index=points.findIndex(el=>{
    const b=el.getBoundingClientRect()
    return Math.hypot(x*r.width+r.left-b.left-b.width/2,y*r.height+r.top-b.top-b.height/2)<r.width*.106
   })
   if(index<0||bits&(1<<index)){fx('uiDeny');help();return}
   bits|=1<<index
   for(const mark of overlay.querySelectorAll('[data-trait="'+traits[index]+'"]'))mark.setAttribute('data-ok','')
   delete overlay.dataset.guide
   progress(bits===3?2:1,2)
   fx('uiConfirm')
   if(bits===3)finish('两处相符，正是黑田佐助')
   else help()
  },
  dispose:()=>overlay.remove()
 }
}

export function question(stage:Stage,book:Book,commit:boolean):Activity{
 const {host,root,scene,camera,hint,progress,finish}=stage
 scene.background=new T.Color(0xffe4b6)
 const thief=new Person(root,'171-held'),escort=new Person(root,'137',1.13)
 const feet=new GroundedStride(thief),boots=new GroundedStride(escort)
 const hood=group(thief.head,0,.109,.02)
 box(hood,0x9c7959,0,0,0,.469,.476,.463,.081)
 box(hood,0x75583e,0,-.168,0,.48,.067,.472,.025)
 box(hood,0x554130,0,-.166,0,.484,.014,.478,.006)
 for(const side of sides){
  box(hood,0xc29a68,.181*side,.182,0,.083,.134,.337,.028).rotation.z=-.33*side
  for(let i=0;i<5;i++)box(hood,0xdab984,.151*side,.046*i-.06,.234,.031,.009,.006,.002).rotation.z=-.44*side
 }
 const bag=bake(hood)
 const hand=reachHand(root,1,'rest',commit?'seal':'grip'),file=commit?warrant(root):null
 const stampAxis=new T.Quaternion().setFromAxisAngle(v(1,0,0),pi/2)
 const twist=new T.Quaternion().setFromAxisAngle(v(0,0,1),.52)
 const orientation=new T.Quaternion()
 const cell=commit?jail(root):null
 const shutter=commit?hearingCut(root):null
 const laidFlat=new T.Quaternion().setFromEuler(new T.Euler(-pi/2,0,-.18))
 const seal=commit?courtSeal(root):null
 const cue=document.createElement('div')
 cue.className=commit?'sasuke-lock':'sasuke-hood'
 cue.innerHTML=commit?'收　押':'<i></i><i></i><i></i><i></i>'
 host.insertBefore(cue,host.querySelector('header'))
 const {nodes:n}=thief
 let down:number[]|undefined,age=0,stamp=false,locked=false
 let speech=!commit&&stage.display?trialSpeech(host,stage.display,'trial_poster'):undefined
 let pair:ReturnType<typeof likeness>|undefined
 let cx=.5,cy=.48
 const phase=(name:string)=>{host.dataset.compare=name;age=0}
 phase(commit?'arrest':speech?'listen':'unwrap')
 hint(!commit&&!speech?'点头罩，揭开它':'')
 cue.hidden=!!speech
 progress(0,commit?1:2)
 const onHood=(x:number,y:number)=>Math.hypot((x-cx)*camera.aspect,y-cy)<.157
 const point=v()
 function screen(g:T.Object3D,x:number,y:number,z:number,scale:number,angle:number){
  const h=z*Math.tan(camera.fov*pi/360)
  g.position.set((2*x-1)*h*camera.aspect,(1-2*y)*h,-z).applyMatrix4(camera.matrixWorld)
  g.scale.setScalar(scale*h)
  g.quaternion.copy(camera.quaternion)
  g.rotateZ(angle)
 }
 return {
  pointer(action,x,y){
   const state=host.dataset.compare
   if(speech){if(action==='up')speech.advance();return}
   if(action==='down'){down=[x,y];return}
   if(action==='move')return
   const tap=action==='up'&&down&&Math.hypot(x-down[0],y-down[1])<.079
   down=undefined
   if(!tap)return
   if(state==='unwrap'&&onHood(x,y)){
    phase('reveal');hint('');fx('cloth');cue.hidden=true
   }else if(state==='match')pair?.tap(x,y)
   else if(state==='arrest'&&Math.abs(x-.5)<.218&&Math.abs(y-.8)<.046){
    phase('take');cue.hidden=true;fx('uiConfirm');hint('押入牢中')
   }
  },
  frame(dt,time){
   age+=dt
   if(speech?.draw(dt)){
    speech.dispose();speech=undefined;phase('unwrap');cue.hidden=false
    hint('点头罩，揭开它');fx('page')
   }
   const state=host.dataset.compare!
   if(state==='match'){
    if(age>=2.2&&age-dt<2.2)pair?.help()
    return
   }
   const taking=state==='take'?age:0
   const reveal=state==='reveal'?ease(.21,.78,age):0
   const pan=ease(.47,2.39,taking)
   const cross=ease(.53,2.36,taking)
   const guide=ease(.63,1.88,taking)
   const close=ease(0,.83,taking)
   const standing=commit?1:reveal
   camera.fov=51-3*reveal+4*pan
   camera.position.set(-.08*pan,1.624+.053*pan,2.11+.32*pan-.26*reveal)
   camera.lookAt(1.96*pan,1.095+.088*reveal-.125*pan,.015*pan)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   const resist=(commit?.39:1)*(1-standing*.48)*(1-close)
   const sway=resist*(.109*Math.sin(time*6.9)+.032*Math.sin(time*13))
   const nod=resist*(.09+.11*Math.sin(time*9))
   thief.pose(.021+sway+2.67*cross,-.074-.108*cross,1.57*ease(.18,.84,taking)-2.71*ease(1.75,2.44,taking),time,cross>0&&cross<1?.65:0,0,0,'angry',cross*2.67)
   feet.update(time)
   thief.bound()
   n.Torso.rotation.x+=.55*(1-standing)+nod+.17*(1-close)
   n.Torso.rotation.z+=1.31*sway
   n.Head.rotation.set(.159-.272*standing+.61*nod,-sway*3.5,.32*sway)
   hood.visible=!commit&&reveal<.9
   hood.position.set(.65*reveal,.109+.46*reveal,.02+.17*reveal)
   hood.rotation.z=-1.02*reveal
   // After the hood comes off, move the escort to the near shoulder so
   // that the view of both faces stays clear as the pair turn to the gate.
   const offset=commit?.34*(1-guide):0
   escort.pose(.022+.19*sway+1.52*guide-offset,-.607+.17*guide,.32*offset+1.27*ease(.34,1.01,taking),time,guide>0&&guide<1?.67:0,0,0,'battle',1.52*guide)
   boots.update(time)
   escort.nodes.Torso.rotation.x+=.16*(1-close)
   escort.nodes.Head.rotation.x+=.25*(1-close)
   for(const s of sides){
    const arm=n[s>0?'Arm_L':'Arm_R']
    const aim=arm.localToWorld(v(s*.035,.08,-.089))
    const side=s>0?'L':'R'
    const target=aim.lerp(escort.grip[side].getWorldPosition(point),ease(.66,1.42,taking))
    if(taking<1.42)escort.reach(side,root.worldToLocal(target),root)
   }
   const centre=hood.getWorldPosition(point).project(camera)
   cx=(1+centre.x)/2;cy=(1-centre.y)/2
   if(!commit){
    cue.style.left=100*cx+'%';cue.style.top=100*cy+'%'
    const lower=state==='listen'?1:state==='unwrap'?1-ease(0,.49,age):0
    screen(book.hand,.257,.746+.012*Math.sin(time*2)+.38*(reveal+lower),.76,.49,-.101+.018*Math.sin(time))
    book.hand.rotateY(-.075)
   }else{
    const lift=ease(.37,1.57,taking)
    screen(book.hand,.31,.74,.76,.42,.111)
    book.hand.rotateX(-.43)
    book.hand.position.lerp(point.set(-.352,.897,.828),1-lift)
    book.hand.scale.lerp(point.setScalar(.31),1-lift)
    book.hand.quaternion.slerp(laidFlat,1-lift)
    file!.sheet.position.set(.037+.28*close,.898,.83)
    file!.sheet.rotation.z=.084-.29*close
    cell!(taking)
    shutter!.close((taking-3.13)/.75)
    if(taking>.34&&!stamp){stamp=true;fx('plank')}
    if(taking>=2.53&&taking-dt<2.53){book.stamp();fx('stampHeavy')}
    if(taking>=2.68&&!locked){
     locked=true;fx('iron');progress(1,1);finish('黑田佐助，收押入牢')
    }
   }
   const grasp=state==='reveal'?ease(0,.22,age):0
   const press=ease(1.88,2.53,taking)-ease(2.66,3.17,taking)
   screen(hand,.841-.13*pan-.35*press,.851-.051*pan-.19*press,.62,.167,.48)
   hand.rotateX(-.27)
   if(seal){
    const reach=ease(.08,.66,taking),pick=ease(.66,1.16,taking)
    const contact=ease(2.16,2.53,taking)-ease(2.61,2.95,taking)
    const onDesk=reach*(1-pick)
    hand.morphTargetInfluences![0]=ease(.46,.73,taking)
    // Both motions pivot at the crown. Keep the fingers over it from
    // pickup until the bottom of the seal meets the moving register.
    hand.rotateY(.85*pick)
    hand.rotateX(-.285*pick)
    hand.position.lerp(point.set(.204,1.076,.506),onDesk)
    hand.scale.lerp(point.setScalar(.147),onDesk)
    hand.quaternion.slerp(orientation.copy(stampAxis).invert().multiply(twist),onDesk)
    hand.quaternion.slerp(orientation.copy(book.hand.quaternion).multiply(twist),contact)
    if(reach===1){
     const size=hand.scale.x/.147
     seal.scale.setScalar(size)
     seal.quaternion.copy(hand.quaternion).multiply(stampAxis)
     seal.position.copy(hand.position).add(point.set(0,-.009,-.158).multiplyScalar(size).applyQuaternion(hand.quaternion))
    }else seal.position.set(.208,.918,.498)
    if(contact){
     root.worldToLocal(book.hand.localToWorld(point.set(0,-.161,.013)))
     point.sub(seal.position).multiplyScalar(contact)
     seal.position.add(point)
     hand.position.add(point)
    }
   }else if(grasp){
    // Follow the same corner as the hood turns, in the near camera plane.
    const corner=hood.localToWorld(point.set(.023,-.139,.192)).project(camera)
    screen(hand,.841+grasp*((1+corner.x)/2-.811),.851+grasp*((1-corner.y)/2-.829),.62,.167,.48+.23*grasp-.42*reveal)
    hand.rotateX(-.27+.25*grasp)
    hand.morphTargetInfluences![0]=ease(.09,.24,age)
   }
   if(state==='reveal'&&age>.84){
    pair=likeness(stage)
    phase('match');fx('page');hint('点下方画像，找刀痕和肩缝')
   }
  },
  dispose(){
   speech?.dispose()
   shutter?.dispose()
   book.dispose();bag.geometry.dispose();hand.geometry.dispose();cue.remove();pair?.dispose();file?.dispose()
  }
 }
}
