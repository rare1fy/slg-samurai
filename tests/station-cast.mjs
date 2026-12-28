// Standalone regression & verification test for Batch 11:
// Ensures combat hero Chiyo (132) and other combat heroes (138, 153, etc.)
// are never instantiated as ordinary precinct staff/patrol/jailer/escort/bridge/wing
// employees in 3D scenes, while hero combat/story scenes, Genzo, prisoners, and
// legacy save compatibility remain fully intact.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import * as T from 'three'
import {ids,list,roster} from '../art/edo-cast/roster.js'
import {createCharacter} from '../art/edo-cast/character.js'
import {start,tick} from '../src/game.ts'
import {Skirmish,auto,createRoster} from '../src/battle/combat.ts'
import {wingIds} from '../src/wings.ts'

const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier.startsWith('.')&&existsSync(new URL(specifier+'.ts',ctx.parentURL)))return next(specifier+'.ts',ctx)
  return next(specifier,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|webp|png|mp3|ogg|wav)(\?|$)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  let source=readFileSync(new URL(url),'utf8')
  if(url.endsWith('/src/view.ts'))source+='\nexport {indoor,town,map}'
  if(url.endsWith('/src/engine/land-stage.ts')||url.endsWith('/src/dojo-briefing.ts')){
   source=source.replace(/new T\.WebGLRenderer/g,'new globalThis.SceneProbe')
  }
  return {source:stripTypeScriptTypes(source,{mode:'transform'}),format:'module',shortCircuit:true}
 }
})

const canvas=new Proxy({},{get:()=>()=>canvas})
const makeEl=()=>({
 clientWidth:390,clientHeight:740,style:{},dataset:{},isConnected:true,
 getContext:()=>canvas,getBoundingClientRect:()=>({width:84,height:36}),
 setAttribute(){},toggleAttribute(){},append(){},after(){},remove(){},focus(){},
 addEventListener(){},querySelector:makeEl,querySelectorAll:()=>[]
})
globalThis.document={createElement:makeEl,createElementNS:makeEl,addEventListener(){},hidden:false}
globalThis.window={addEventListener(){}}
globalThis.requestAnimationFrame=()=>0
globalThis.cancelAnimationFrame=()=>{}
globalThis.matchMedia=()=>({matches:false})
globalThis.Image=class {naturalWidth=1}
globalThis.devicePixelRatio=1
Object.defineProperty(globalThis,'localStorage',{value:{getItem(){return null},setItem(){}},configurable:true})
globalThis.SceneProbe=class {
 domElement={width:390,height:740,dataset:{}}
 shadowMap={}
 setClearColor(){}
 setPixelRatio(){}
 setSize(){}
 render(scene){if(this.autoClear!==false)globalThis.lastScene=scene}
 dispose(){}
 forceContextLoss(){}
}

const {Person}=await import('../src/engine/people.ts')
const {indoor,town,map}=await import('../src/view.ts')
const {bridge}=await import('../src/engine/bridge.ts')
const {rescue}=await import('../src/engine/rescue.ts')
const {blackwall}=await import('../src/engine/blackwall.ts')
const {landStage}=await import('../src/engine/land-stage.ts')
const {wingHall}=await import('../src/engine/wingHall.ts')
const {recruitYard}=await import('../src/engine/recruit-yard.ts')
const {ridingTrial}=await import('../src/inspection/range.ts')
const {townDefense}=await import('../src/engine/town-defense.ts')
const {soldier}=await import('../src/battle/soldier.ts')
const {openStory,beats}=await import('../src/land.ts')
const {playDojoBriefing}=await import('../src/dojo-briefing.ts')
hooks.deregister()

function visibleActorIds(root){
 const out=[]
 root.traverseVisible(o=>{if(o.name.startsWith('Actor_'))out.push(o.name.slice('Actor_'.length))})
 return out
}
function allActorIds(root){
 const out=[]
 root.traverse(o=>{if(o.name.startsWith('Actor_'))out.push(o.name.slice('Actor_'.length))})
 return out
}
function actorNameOf(obj){
 for(let n=obj;n;n=n.parent)if(n.name?.startsWith('Actor_'))return n.name
 return undefined
}

// 1. Roster & visual uniform differentiation checks
const femaleConstables=['147-patrol','147-escort']
const malePosts=['147-jailer','147-bailiff','147-release']
const stationVariants=[...femaleConstables,...malePosts]
const combatHeroes=new Set(['132','138','153','170','137','142','149'])
assert.equal(ids.guard,132,'ids.guard must remain 132 for combat hero Chiyo')
assert.equal(roster.get('147').sex,'m','first constable 147 must stay male')
assert.equal(roster.get('147').profile,'soji','first constable 147 must stay profile soji')
for(const id of stationVariants){
 assert.ok(!list.some(c=>c.id===id),id+' must stay outside the hero/recruitment catalogue list')
 const cfg=roster.get(id)
 assert.ok(cfg,'missing roster entry '+id)
 assert.equal(cfg.portrait,'',id+' must not carry a personal hero portrait')
 assert.equal(cfg.style,'hat',id+' must wear matching jingasa hat')
 assert.equal(cfg.prop,'cord',id+' must wear matching doshin shoulder cord')
 assert.notEqual(cfg.profile,'chiyo',id+' must never borrow hero Chiyo profile')
 assert.doesNotMatch(cfg.fullName,/千代|宗次|重信|甚六|守纲|清隆|三桥/,id+' must use generic job title only')
 if(femaleConstables.includes(id)){
  assert.equal(cfg.sex,'f',id+' second patrol/escort constable must be adult female')
  assert.equal(cfg.build,'slim',id+' should have trim adult female build distinct from male 147')
  assert.equal(cfg.profile,'constable',id+' must use dedicated non-hero female constable profile')
  assert.equal(cfg.fullName,'捕吏')
 }else{
  assert.equal(cfg.sex,'m',id+' post must remain male')
  assert.equal(cfg.build,'fit',id+' post must keep fit build')
  assert.equal(cfg.profile,'soji',id+' must share the non-hero male doshin silhouette (147)')
 }
}
const coatDyes=[roster.get('147').main,...stationVariants.map(id=>roster.get(id).main)]
assert.equal(new Set(coatDyes).size,coatDyes.length,'ordinary constable variants must have distinct uniform hues')

// Verify 3D female constable face sculpt, zero eye occlusion, and silhouette distinction from male 147 & hero 132
{
 const male147=createCharacter('147'),heroChiyo=createCharacter('132')
 male147.nodes.Head.getObjectByName('Headdress').geometry.computeBoundingBox()
 heroChiyo.nodes.Head.getObjectByName('Headdress').geometry.computeBoundingBox()
 const bb147=male147.nodes.Head.getObjectByName('Headdress').geometry.boundingBox
 const bb132=heroChiyo.nodes.Head.getObjectByName('Headdress').geometry.boundingBox
 for(const id of femaleConstables){
  const actor=createCharacter(id)
  const head=actor.nodes.Head,face=head.getObjectByName('FaceSculpt'),headdress=head.getObjectByName('Headdress')
  assert.ok(face&&headdress,id+' missing FaceSculpt or Headdress')
  const shapes=face.geometry.morphAttributes.position
  assert.deepEqual(shapes.map(s=>s.name),['lid','brow','jaw','corners'],id+' morph targets')
  const pos=face.geometry.attributes.position,lid=shapes[0]
  let lx=0,ly=0,lz=0,ln=0,rx=0,ry=0,rz=0,rn=0
  for(let i=0;i<pos.count;i++)if(Math.abs(lid.getY(i))>1e-7){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   if(x<0){lx+=x;ly+=y;lz+=z;ln++}else{rx+=x;ry+=y;rz+=z;rn++}
  }
  assert.ok(ln>0&&rn>0,id+' must have both sculpted eyes')
  actor.root.updateMatrixWorld(true)
  const rc=new T.Raycaster()
  for(const dir of [new T.Vector3(0,0,1),new T.Vector3(0,.044,1).normalize()]){
   for(const ec of [new T.Vector3(lx/ln,ly/ln,lz/ln),new T.Vector3(rx/rn,ry/rn,rz/rn)]){
    rc.set(ec.clone().addScaledVector(dir,.0012).applyMatrix4(head.matrixWorld),dir.clone().transformDirection(head.matrixWorld).normalize())
    assert.equal(rc.intersectObject(headdress,false).length,0,id+' Headdress occludes eye')
    assert.equal(rc.intersectObject(head,false).length,0,id+' Head occludes eye')
   }
  }
  headdress.geometry.computeBoundingBox()
  const bb=headdress.geometry.boundingBox
  assert.ok(bb.max.x-bb.min.x<bb147.max.x-bb147.min.x,'female '+id+' head width should be trimmer than male 147')
  assert.ok(Math.abs(bb.min.y-bb132.min.y)>.05,'female '+id+' jingasa silhouette must differ sharply from hero Chiyo 132')
  assert.ok(actor.root.scale.x<male147.root.scale.x&&actor.root.scale.y<male147.root.scale.y,id+' body scale must distinguish from male 147')
 }
}

// Verify 3D vertex colors (sRGB-perceived torso & garment) differ from 147 and from hero 132, and spear flags match duties
function torsoAvgColor(id){
 const {nodes}=createCharacter(id),col=nodes.Torso.geometry.getAttribute('color'),tmp=new T.Color()
 let r=0,g=0,b=0
 for(let i=0;i<col.count;i++){
  tmp.setRGB(col.getX(i),col.getY(i),col.getZ(i)).convertLinearToSRGB()
  r+=tmp.r;g+=tmp.g;b+=tmp.b
 }
 return [r/col.count,g/col.count,b/col.count]
}
const base147=torsoAvgColor('147'),chiyo132=torsoAvgColor('132')
for(const id of stationVariants){
 const avg=torsoAvgColor(id)
 const diff147=Math.hypot(avg[0]-base147[0],avg[1]-base147[1],avg[2]-base147[2])
 const diff132=Math.hypot(avg[0]-chiyo132[0],avg[1]-chiyo132[1],avg[2]-chiyo132[2])
 assert.ok(diff147>0.03,id+' torso tint should be distinguishable from 147 ('+diff147+')')
 assert.ok(diff132>0.05,id+' torso tint should not look like hero 132 ('+diff132+')')
 const p=new Person(new T.Group(),id)
 assert.equal(!!p.spear,id!=='147-release'&&id!=='147-bailiff','spear flag mismatch on '+id)
}
assert.ok(new Person(new T.Group(),'guard').spear,'combat hero guard (132) must still carry spear')

// 2. Prison indoor() checks across recruitment, street-arrest patrol loop, Step 16 report,
// automated jailer/bailiff/release staff, and legacy save reloads.
{
 const room=new T.Group()
 let lastSpeakerHead=null
 const draw=indoor(room,head=>{lastSpeakerHead=head})
 // Confirm no hero 132/152/163/151 was even instantiated into the indoor staff pool
 const pooled=allActorIds(room)
 assert.ok(!pooled.includes('132'),'hero 132 must not exist anywhere in indoor precinct pool')
 assert.ok(!pooled.includes('152'),'152 must not be used as indoor jailer')
 assert.ok(!pooled.includes('163'),'enemy 163 must not be used as indoor court escort')
 assert.ok(!pooled.includes('151'),'engineer 151 must not be used as indoor release escort')
 for(const id of ['147',...stationVariants.filter(v=>v!=='147-escort')]){
  assert.ok(pooled.includes(id),'indoor pool missing '+id)
 }

 // Step 7: hiring second patrol constable (original bug showed Chiyo 132)
 const s7={...start(),step:7,phase:'talk',dialogue:'7',line:0,lineTime:.4,beatTime:.4,guards:2,cells:1}
 draw(s7,1,1/30,false)
 const vis7=visibleActorIds(room)
 assert.ok(vis7.includes('147-patrol')&&vis7.includes('147'),'Step 7 must show ordinary constables 147 & 147-patrol')
 assert.ok(!vis7.includes('132'),'Step 7 must never show hero Chiyo 132')
 assert.equal(actorNameOf(lastSpeakerHead),'Actor_147-patrol','Step 7 guard speaker head must bind to 147-patrol')

 // Step 8..15: continuous street-patrol arrest loop bringing inmate 120-cell into holding pen
 const sPatrol={...start(),step:10,dialogue:'',guards:2,cells:2,idle:3.2,clock:20}
 draw(sPatrol,20,1/30,false)
 const visPatrol=visibleActorIds(room)
 assert.ok(visPatrol.includes('147-patrol')&&visPatrol.includes('120-cell'),'patrol arrest must use 147-patrol + inmate 120-cell')
 assert.ok(!visPatrol.includes('132'),'hero Chiyo 132 must never arrest prisoners in precinct')
 assert.ok(room.getObjectByName('值勤押送绳')?.visible,'duty escort rope must still work for 147-patrol')

 // Step 16: fire report
 const s16={...start(),step:16,phase:'talk',dialogue:'16',line:0,lineTime:.5,beatTime:1.5,guards:2,cells:2}
 draw(s16,25,1/30,false)
 assert.ok(visibleActorIds(room).includes('147-patrol')&&!visibleActorIds(room).includes('132'))
 assert.equal(actorNameOf(lastSpeakerHead),'Actor_147-patrol')

 // Step 28..34 & legacy save without land/rioterIds: jailer, bailiff, release escort, Genzo, prisoners intact
 for(const step of [28,29,31,34]){
  const legacy={...start(),scene:'prison',step,dialogue:'',guards:step>=34?8:step>=31?7:step>=29?4:3,cells:6,clock:100+step,idle:4}
  draw(legacy,legacy.clock,1/30,false)
  const vis=visibleActorIds(room)
  assert.ok(!vis.includes('132'),'legacy step '+step+' leaked hero 132')
  assert.ok(!vis.includes('152')&&!vis.includes('163')&&!vis.includes('151'),'legacy step '+step+' leaked non-doshin staff')
  assert.ok(vis.includes('139'),'elder Genzo (139) must remain visible at step '+step)
 }
 // Step 34 full automation over time must show 147-jailer, 147-bailiff, 147-release, and never 132
 const sAuto={...start(),scene:'prison',step:34,dialogue:'',guards:8,cells:6,clock:200,idle:4}
 const seenAuto=new Set()
 for(let k=0;k<200;k++){
  tick(sAuto,.1)
  draw(sAuto,sAuto.clock,.1,false)
  for(const id of visibleActorIds(room))seenAuto.add(id)
 }
 for(const id of ['147','147-patrol','147-jailer','147-bailiff','147-release','139','141']){
  assert.ok(seenAuto.has(id),'missing '+id+' in automated precinct cycle')
 }
 assert.ok(!seenAuto.has('132')&&!seenAuto.has('152')&&!seenAuto.has('163')&&!seenAuto.has('151'))
}

// 3. Town outdoor sentries, raids, and world-map march columns (src/view.ts town() & map())
{
 const cityRoot=new T.Group()
 const tDraw=town(cityRoot)
 const sIdle={...start(),scene:'city',step:20,dialogue:'',clock:5}
 tDraw.draw(sIdle,5,1/30,false)
 const idleVis=visibleActorIds(cityRoot)
 assert.ok(idleVis.includes('147')&&idleVis.includes('147-patrol'),'town gate sentries must be 147 and 147-patrol')
 assert.ok(!idleVis.includes('132'),'hero 132 must not stand as town gate sentry')

 const sMill={...start(),scene:'city',step:16,dialogue:'mill',phase:'talk',line:0,lineTime:.5,beatTime:6,clock:6}
 const millHead=tDraw.draw(sMill,6,1/30,false)
 assert.equal(actorNameOf(millHead),'Actor_147-patrol')
 assert.ok(!visibleActorIds(cityRoot).includes('132'))

 const worldRoot=new T.Group()
 const mDraw=map(worldRoot)
 const sMarch={...start(),scene:'world',step:38,clock:10,march:{site:'rice',time:10,left:5,force:100}}
 mDraw(sMarch,10)
 const marchVis=visibleActorIds(worldRoot)
 assert.deepEqual(marchVis.sort(),['147','147-jailer','147-patrol'])
 assert.ok(!marchVis.includes('132'))
}

// 4. South bridge patrol incident (src/engine/bridge.ts)
{
 const root=new T.Group()
 const br=bridge(root)
 const cam=new T.PerspectiveCamera(47,390/740,.1,160)
 br.draw(1.2,1.2,cam)
 const early=visibleActorIds(root)
 assert.ok(early.includes('147')&&early.includes('147-patrol'),'bridge patrol pair must be 147 and 147-patrol')
 assert.ok(early.includes('138')&&early.includes('141')&&early.includes('124'),'early bridge actors 138/141/124 must stay on bridge')
 assert.ok(!early.includes('132'),'hero Chiyo 132 must not patrol the bridge')
 br.draw(6.2,6.2,cam)
 const vis=visibleActorIds(root)
 assert.ok(vis.includes('147')&&vis.includes('147-patrol')&&vis.includes('138')&&vis.includes('141'))
 assert.ok(!vis.includes('132'),'hero Chiyo 132 must not patrol the bridge during standoff')
}

// 5. Street cart rescue (src/engine/rescue.ts)
{
 const root=new T.Group()
 const drawRescue=rescue(root)
 drawRescue(.35,true)
 const vis=visibleActorIds(root)
 assert.ok(vis.includes('151')&&vis.includes('147-patrol'),'rescue must show prisoner 151 and constable 147-patrol')
 assert.ok(!vis.includes('132'),'hero Chiyo 132 must not act as street rescue guard')
}

// 6. Blackwall prison & prison-cart escort/return (src/engine/blackwall.ts & land-stage.ts)
{
 const bwRoot=new T.Group()
 const drawBw=blackwall(bwRoot)
 const sBw=start()
 sBw.step=38;openStory(sBw)
 sBw.scene='room';sBw.land.hall='blackwall';sBw.land.cursor=beats.findIndex(b=>b.transfer==='scan')
 drawBw(sBw,2)
 const bwVis=visibleActorIds(bwRoot)
 assert.ok(bwVis.includes('147-escort')&&bwVis.includes('141')&&bwVis.includes('170')&&bwVis.includes('150'))
 assert.ok(!bwVis.includes('132'),'hero Chiyo 132 must not act as silent Blackwall escort guard')

 for(const id of ['escort','return']){
  const stage=landStage(makeEl(),id)
  stage.draw('board',.5,1,0,'',1/30,{hidden:true},1)
  const idsSeen=visibleActorIds(globalThis.lastScene)
  assert.ok(idsSeen.includes('147-escort')&&idsSeen.includes('141')&&idsSeen.includes('170'),id+' missing 147-escort/141/170')
  assert.ok(!idsSeen.includes('132'),id+' must not use hero 132 as wagon hatch guard')
  stage.dispose()
 }
}

// 7. Wing halls (src/engine/wingHall.ts): zero combat heroes as hired wing staff or guests, zero duplicates
{
 const root=new T.Group()
 const drawWing=wingHall(root)
 for(const kind of wingIds){
  const s={...start(),scene:'wing',step:38,dialogue:kind+'_intro',clock:4}
  s.wings.rooms[kind].level=3
  s.wings.rooms[kind].staff=1
  drawWing(s,4,false,true)
  const vis=visibleActorIds(root)
  assert.equal(new Set(vis).size,vis.length,'duplicate 3D actor in wing '+kind+': '+vis.join(','))
  for(const id of vis){
   assert.ok(!combatHeroes.has(id),'combat hero '+id+' must not appear as ordinary staff/guest in wing '+kind)
  }
  assert.ok(vis.includes('141'),'player magistrate 141 must stay visible when visiting wing '+kind)
 }
}

// 8. Recruit yard, horse-archery onlookers, and dojo briefing
{
 const yardActors=new Map()
 const yard=recruitYard(new T.Group(),new T.PerspectiveCamera(40,390/740,.1,100),'post',yardActors)
 assert.equal(yardActors.get(304)?.role,'147-patrol')
 assert.ok(![...yardActors.values()].some(a=>a.role==='132'||a.role==='guard'))
 yard.dispose()

 const rangeRoot=new T.Group()
 ridingTrial(rangeRoot,new T.PerspectiveCamera(39,390/740,.1,100),()=>{})(0)
 const rangeVis=visibleActorIds(rangeRoot)
 assert.ok(rangeVis.includes('147')&&rangeVis.includes('147-patrol')&&rangeVis.includes('170')&&rangeVis.includes('141')&&rangeVis.includes('139'))
 assert.ok(!rangeVis.includes('132'),'hero 132 must not be used as ordinary constable spectator at range')

 const scene=new T.Scene(),prison=new T.Group(),sun=new T.DirectionalLight()
 scene.add(prison,sun)
 const view={scene,root:{prison},renderer:new SceneProbe(),sun,perspective:new T.PerspectiveCamera(40,390/740,.1,120)}
 let rafCb
 globalThis.requestAnimationFrame=fn=>{rafCb=fn;return 1}
 globalThis.cancelAnimationFrame=()=>{}
 const close=playDojoBriefing(makeEl(),()=>{},()=>{},view)
 rafCb(50)
 const briefIds=visibleActorIds(prison)
 assert.ok(briefIds.includes('147-jailer')&&briefIds.includes('141')&&briefIds.includes('139')&&briefIds.includes('131-cell'))
 assert.ok(!briefIds.includes('132')&&!briefIds.includes('152'))
 close()
}

// 9. Combat heroes MUST remain intact in combat & hero battle cutscenes!
{
 // Stage 1 combat: Kagehisa (141) + Hero Chiyo (132, spear)
 const r=createRoster()
 auto(r,1)
 const sim=new Skirmish({stage:1,title:'制材所',boss:false,force:0},r)
 const battleRoot=new T.Group()
 const allies=sim.units.filter(u=>u.ally).map(u=>soldier(battleRoot,u))
 const allyIds=allies.map(s=>s.actor.root.children[0].name.slice('Actor_'.length))
 assert.ok(allyIds.includes('132'),'hero Chiyo 132 must stay in battle formation')
 assert.ok(allyIds.includes('141'),'hero Kagehisa 141 must stay in battle formation')
 const chiyoUnit=allies.find(s=>s.actor.root.children[0].name==='Actor_132')
 assert.ok(chiyoUnit?.actor.spear,'hero Chiyo 132 must keep her spear in combat')

 // West Gate siege battle (town-defense.ts): hero Chiyo 132 fights alongside 141 and 138
 const tdRoot=new T.Group(),tdCast=[]
 const tdPlayer=role=>{const p=new Person(tdRoot,role);tdCast.push(p);return p}
 townDefense(tdRoot,tdPlayer('141'),tdPlayer,new T.Vector3(),()=>new T.Group())
 const tdRoles=tdCast.map(p=>p.role)
 assert.ok(tdRoles.includes('132')&&tdRoles.includes('141')&&tdRoles.includes('138'),'West Gate siege must keep heroes 132, 141, 138')

 // Heir alarm prelude (land-stage.ts): hero Chiyo 132 rushes out with 141 & 138
 const liveCity={root:new T.Group(),slide(){},draw(){}}
 const heirStage=landStage(makeEl(),'heir',undefined,liveCity)
 heirStage.draw('alarm',.8,2.6,0,'',1/30,{hidden:true},2.6)
 const alarmIds=visibleActorIds(globalThis.lastScene)
 assert.ok(alarmIds.includes('132')&&alarmIds.includes('141')&&alarmIds.includes('138')&&alarmIds.includes('139'),
  'West Gate alarm prelude must preserve combat heroes 132/141/138 and Genzo 139')
 heirStage.dispose()
}

console.log('PASS station-cast: all 3D precinct/patrol/bridge/escort/rescue/wing roles use non-hero ordinary staff; heroes preserved in battle/story.')
