import assert from 'node:assert/strict'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import * as T from 'three'
import {start} from '../src/game.ts'
import {cityShot} from '../src/timeline.ts'
import {scenes} from '../src/story.ts'
import {lots} from '../src/design.ts'
import {cityWidth} from '../src/city-plan.ts'
// Exercise the real town actor graph and terrain without a browser or renderer.
// Only the test loader exposes the private scene builder and stubs asset URLs.
const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier.startsWith('.')&&existsSync(new URL(specifier+'.ts',ctx.parentURL)))return next(specifier+'.ts',ctx)
  return next(specifier,ctx)
 },
 load(url,ctx,next){
  if(/\.(css|webp|png|mp3|ogg|wav)/.test(url))return {source:'export default ""',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  let source=readFileSync(new URL(url),'utf8')
  if(url.endsWith('/src/view.ts'))source+='\nexport {town}'
  return {source:stripTypeScriptTypes(source,{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const canvas=new Proxy({},{get:()=>()=>canvas})
globalThis.document={createElement:()=>({getContext:()=>canvas})}
const {town}=await import('../src/view.ts')
hooks.deregister()
const root=new T.Group()
const world=town(root)

const s={...start(),phase:'talk',scene:'city'}
const ray=new T.Raycaster(),up=new T.Vector3(0,1.4,0),down=new T.Vector3(0,-1,0)
const pitch=37*Math.PI/180,axis=Math.SQRT1_2*Math.cos(pitch)
const direction=new T.Vector3(-axis,Math.sin(pitch),axis)
const actors=new Map(),scenery=[]
function draw(dialogue,step,seconds,line=0){
 Object.assign(s,{dialogue,step,line,lineTime:1.6,beatTime:seconds,assigned:{mill:step>18,farm:step>35}})
 s.levels.mill=Number(step>18);s.levels.farm=Number(step>33)
 s.phase=(dialogue==='farm'&&seconds<3.6||dialogue==='mill'&&seconds<4.8)?'enter':'talk'
 const speaker=world.draw(s,seconds)
 actors.clear();scenery.length=0
 root.updateMatrixWorld(true)
 root.traverseVisible(o=>{
  if(o.userData.castActor){
   const id=o.children[0].name.slice('Actor_'.length)
   assert(!actors.has(id),'duplicate visible '+id)
   actors.set(id,o)
  }
  if(!o.isMesh||o.material.transparent)return
  for(let p=o;p;p=p.parent)if(p.userData.castActor)return
  scenery.push(o)
 })
 return speaker
}
function trace(p,d,max){
 ray.set(p,d);ray.far=max
 return ray.intersectObjects(scenery,false)[0]
}
const position=a=>a.getWorldPosition(new T.Vector3())
const head=id=>actors.get(id)?.getObjectByName('Head')
let cues=0,checks=0
const cast={lord:'141',elder:'139',soji:'147',veteran:'138',guard:'147-patrol'}
for(const [dialogue,step,ids] of [
 ['mill',16,['147-patrol','141','155','162','171']],
 ['21',21,['141','139']],
 ['32',32,['141','139','147','138']],
 ['farm',32,['147-patrol','141','138','155','162','171']],
 ['34',34,['141','139','138']],
 ['37',37,['141','139','147']]
]){
 for(const [i,[role]] of scenes[dialogue].lines.entries()){
  const actor=draw(dialogue,step,6.6+i*3.5,i)
  assert(actor&&actor===head(cast[role]),dialogue+' bubble '+i+' should be '+role)
  cues++
 }
 const shot=cityShot(s)??{at:lots.mill.at,scale:1}
 const [x,z]=shot.focus??shot.at,w=cityWidth*shot.scale
 for(const ratio of [720/405,844/390]){
  const h=w*ratio
  const camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,200)
  const focus=new T.Vector3(x,.5,z)
  camera.position.copy(focus).addScaledVector(direction,65)
  camera.lookAt(focus);camera.updateMatrixWorld()
  for(const id of ids){
   const tag=dialogue+' '+id
   assert(head(id),tag+' missing')
   const p=position(head(id)),a=p.clone().project(camera)
   const blocker=trace(p,direction,15)
   assert(!blocker,tag+' blocked by '+blocker?.object.parent.name)
   if(dialogue==='37'&&id!=='141'){
    const foot=position(actors.get(id))
    const floor=trace(foot.clone().add(up),down,3)
    assert.ok(floor&&Math.abs(foot.y-floor.point.y)<.04,tag+' not on apron')
    for(const offset of [-.14,0,.14])for(const h of [.2,.49,.81]){
     const leg=new T.Vector3(foot.x+offset,floor.point.y+h,foot.z+offset)
     assert.ok(!trace(leg,direction,15),tag+' hidden by gate eaves')
    }
   }
   // The speaker dot is 0.49 world units above the head in camera space.
   const bubble=a.y+.98/h
   assert(Math.abs(a.x)<.87&&bubble<.79&&a.y>-.06,tag+' below portrait or outside shot')
   checks++
  }
 }
}
const gate=cityShot({...s,dialogue:'32'}),pan=t=>cityShot({...s,dialogue:'farm',beatTime:t})
assert.deepEqual(pan(0).at,gate.at)
assert.equal(pan(0).scale,gate.scale)
assert.deepEqual(pan(3.6),pan(20))
// The incident, the following dialogue and the opening of the farm pan
// must keep the same actors standing on the live south bridge.
draw('32',32,0)
const crossing=world.southBridge(),close=new T.PerspectiveCamera(47,390/740,.1,160)
assert.equal(crossing.root.parent,root)
const footmarks=new Map()
for(const id of ['141','147-patrol','147','138','139']){
 const actor=actors.get(id),foot=position(actor)
 assert.equal(actor.parent,crossing.root)
 const ground=trace(foot.clone().add(new T.Vector3(0,.12,0)),down,.25)
 assert.equal(ground?.object.parent.name,'大手通与朱桥',id+' is off the road')
 assert(Math.abs(ground.point.y-foot.y)<.02,id+' is not standing on the deck')
 footmarks.set(id,foot)
}
crossing.draw(11,11,close)
for(const [id,p] of footmarks)assert(position(actors.get(id)).distanceTo(p)<1e-4)
draw('farm',32,0)
for(const [id,p] of footmarks)assert(position(actors.get(id)).distanceTo(p)<1e-4)
const approach={}
for(const [key,step,extra] of [['mill',16,'104'],['farm',32,'135']]){
 const ids=['141','147-patrol','155','162','171',extra]
 if(step===32)ids.push('138')
 let spacing=Infinity,samples=0
 const previous=new Map()
 for(let i=0;i<90;i++){
  const t=i/30,active=[]
  draw(key,step,t+(step===16?2:1))
  for(const id of ids){
   if(!actors.has(id))continue
   if(step===32&&actors.get(id).parent===crossing.root){
    assert(position(actors.get(id)).distanceTo(footmarks.get(id))<1e-4)
    continue
   }
   const actor=actors.get(id),p=position(actor),last=previous.get(id)
   const wall=trace(p.clone().add(up),down,1.35)
   assert(!wall,key+' '+id+' crosses '+wall?.object.parent.name+' at '+t)
   for(const other of active)spacing=Math.min(spacing,other.distanceTo(p))
   if(last){
    const motion=p.clone().sub(last)
    const moving=id===extra||(['141','147-patrol','138'].includes(id)?t<=2.22:t<1.06)
    if(moving&&motion.length()>.002)assert(motion.normalize().dot(actor.getWorldDirection(new T.Vector3()))>.97,key+' '+id+' running sideways')
   }
   active.push(p);previous.set(id,p);samples++
  }
 }
 assert(spacing>.75,key+' collision '+spacing)
 approach[key]={samples,spacing}
}
console.log({cues,checks,approach})
