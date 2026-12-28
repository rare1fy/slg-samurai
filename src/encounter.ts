import {gradeTag} from './pxui/grade.ts'
import {roadPay,roadPrizeItems,prizeAsset} from './battle/road-pay'
import * as T from 'three'
import {roster as cast} from '../art/edo-cast/roster.js'
import {init as initGrowth,roadRating} from '../art/edo-ui/runtime/progression.mjs'
import {points,battleStage} from './campaign'
import {createRoster,power,reward,Skirmish,type Challenge} from './battle/combat'
import {battleSlot,validRoster} from './saves'
import {busts,raiderFaces} from './cast-art'
import {itemNumber,relief,resources,type Prize} from './items'
import {opponents} from './engine/districts'
import {Person,type Role} from './engine/people'
import {stage} from './viewport'
import type {State} from './game'
import type {View} from './view'

// Square enemy art is scoped to this card. Keep story busts transparent.
// A small offscreen portrait is rendered once per role on the existing GL context.
const portraits=new Map<Role,string>()
function portrait(view:View,role:Role){
 if(raiderFaces[Number(role)])return raiderFaces[Number(role)]
 if(busts[Number(role)])return busts[Number(role)]
 const cached=portraits.get(role)
 if(cached)return cached
 const n=144,scene=new T.Scene(),pool=new T.Group(),sun=new T.DirectionalLight(0xffe6b8,2.46)
 sun.position.set(-2,4,3)
 scene.add(pool,sun,new T.HemisphereLight(0xfff9ea,0xefe2ff,1.94))
 const actor=new Person(pool,role)
 actor.pose(0,0,.12,1,0,0,0,'angry')
 actor.head.rotation.y=.05
 const head=actor.head.getWorldPosition(new T.Vector3()),camera=new T.OrthographicCamera(-.38,.38,.38,-.38,.1,6)
 head.y+=.051
 camera.position.copy(head).add(new T.Vector3(0,.12,3))
 camera.lookAt(head)
 const renderer=view.renderer,prev=renderer.getRenderTarget(),target=new T.WebGLRenderTarget(n,n,{colorSpace:T.SRGBColorSpace})
 const canvas=document.createElement('canvas'),pixels=new Uint8Array(n*n*4)
 canvas.width=canvas.height=n
 try{
  scene.background=new T.Color(0x814937)
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.readRenderTargetPixels(target,0,0,n,n,pixels)
 }finally{
  renderer.setRenderTarget(prev)
  target.dispose()
 }
 const ctx=canvas.getContext('2d')!,bitmap=ctx.createImageData(n,n)
 for(let i=0;i<n;i++)bitmap.data.set(pixels.subarray(i*n*4,(i+1)*n*4),(n-1-i)*n*4)
 ctx.putImageData(bitmap,0,0)
 const src=canvas.toDataURL()
 portraits.set(role,src)
 return src
}

// Match the formation screen's total. Preview on a disposable roster so
// opening, closing or double tapping a target never writes a first win.
export function encounterPreview(s:State,i:number,demo=false){
 const point=points[i],loss=point.kind==='loss',boss=point.kind==='boss'||loss
 const challenge:Challenge={stage:battleStage(s.campaign,i),checkpoint:point,opponent:opponents[point.label],title:point.label,force:0,road:i<=14,
  guided:!!s.land?.active,boss,scriptedLoss:loss}
 const roster=createRoster()
 initGrowth(roster,demo)
 roster.slots.fill(-1)
 try{
  const saved=JSON.parse(localStorage.getItem(battleSlot(demo))||'null')
  if(validRoster(saved))roster.wins=[...saved.wins]
 }catch{/* A fresh encounter can run without persistent storage. */}
 const enemies=new Skirmish(challenge,roster).units.filter(u=>!u.ally)
 const strength=enemies.reduce((n,u)=>n+(challenge.road?roadRating(u):power(u.max,u.attack)),0)
 const drops:Prize[]=[]
 if(!loss&&challenge.road) drops.push(...roadPrizeItems(reward(roster,challenge,true),roadPay(s,i)))
 else if(!loss){
  const {xp,seals}=reward(roster,challenge,true)
  const last=points.every((p,j)=>j===i||p.area!==point.area||p.kind==='chest'||s.campaign.won.includes(j))
  if(seals)drops.push({name:'朱印',art:relief('wanted'),tone:'gold',amount:seals})
  drops.push({name:'修行经验',art:relief('star'),amount:xp,tone:'green'})
  drops.push(...resources(last?{coin:980,food:380,wood:380,iron:300}:{coin:180,food:70,wood:70}))
 }
 return {strength,drops,role:opponents[point.label]??(boss?'boss':'bandit')}
}

// Project the card into the same pxui surface as the HUD. Only a fresh tap
// on the action button may start a march. A tap on the map merely closes it.
export function bindEncounter(ui:any,act:(id:string)=>void,preview:(p:Prize)=>void){
 const node=(k:string)=>ui.node('road_target_'+k)
 const set=(k:string,v:number|string)=>node(k).set({vars:{v}})
 const card=ui.world('road_target_card')
 let index=-1,view:View|undefined,drops:Prize[]=[],height=232,arrow=0
 node('outside').on('tap',()=>act('关'))
 node('go').on('tap',()=>{if(index>=0)act('进军-'+index)})
 for(let j=0;j<10;j++)node('drop'+j).on('tap',()=>{if(drops[j])preview(drops[j])})
 card.follow(()=>{
  if(!view||index<0)return null
  const [x,y]=view.project(points[index].at)
  const left=Math.max(242,Math.min(stage.w-242,x))
  const bottom=Math.max(stage.safeTop+height*2+38,Math.min(stage.h-stage.safeBottom-168,y-105))
  const next=Math.round(Math.max(13,Math.min(193,103+(x-left)/2)))
  if(next!==arrow){arrow=next;node('arrow').set({x:arrow})}
  return {nx:2*left/stage.w-1,ny:1-2*bottom/stage.h}
 })
 function close(){
  if(view)view.encounterAim(null)
  index=-1;drops=[];view=undefined
 }
 function open(s:State,i:number,demo:boolean,camera:View){
  view=camera;index=i
  const info=encounterPreview(s,i,demo)
  drops=info.drops
  const p=points[i],rescue=p.label==='1-4'||p.label==='2-4'
  view.encounterAim(i)
  set('name',cast.get(info.role)?.fullName??(p.kind==='boss'?'赤鬼头领':'赤鬼浪人'))
  set('power','敌方战力　'+info.strength.toLocaleString('en-US'))
  set('clan','赤鬼众　'+p.label)
  node('portrait').set({src:portrait(view,info.role)})
  set('caption',drops.length?'战利品':'伏兵')
  node('warning').set({visible:!drops.length})
  const rows=drops.length>5?2:1,cols=Math.max(1,Math.ceil(drops.length/rows))
  height=rows===2?232:189
  node('card').set({h:height})
  node('rim').set({h:height-12})
  node('sheet').set({h:height-16})
  node('go').set({y:height-57,act:'进军-'+i,vars:{v:rescue?'救人':'出战'}})
  node('arrow').set({y:height-19})
  for(let j=0;j<10;j++){
   const k='drop'+j,v=drops[j]
   node(k).set({visible:!!v})
   if(!v)continue
   const row=Math.floor(j/cols),count=Math.min(cols,drops.length-row*cols)
   node(k).set({frame:'item_'+(v.tone||'silver'),x:96+43*(j%cols-(count-1)/2),y:87+row*43})
   node(k+'_art').set({src:prizeAsset(v)})
   set(k+'_count',v.amount?itemNumber(v.amount):'')
   node(k+'_rank').set(gradeTag(v.rank))
  }
 }
 return {open,close}
}
