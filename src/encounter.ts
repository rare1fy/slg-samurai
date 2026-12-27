import './encounter.css'
import './items.css'
import * as T from 'three'
import {roster as cast} from '../art/edo-cast/roster.js'
import {init as initGrowth} from '../art/edo-ui/runtime/progression.mjs'
import {points,battleStage} from './campaign'
import {createRoster,power,reward,Skirmish,type Challenge} from './battle/combat'
import {battleSlot,validRoster} from './saves'
import {busts} from './cast-art'
import {itemFrame,relief,resources,type Prize} from './items'
import {opponents} from './engine/districts'
import {Person,type Role} from './engine/people'
import {stage} from './viewport'
import type {State} from './game'
import type {View} from './view'

// Use the field costume even for raiders who have no painted dialogue bust.
// A small offscreen portrait is rendered once per role on the existing GL context.
const portraits=new Map<Role,string>()
function portrait(view:View,role:Role){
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
 const challenge:Challenge={stage:battleStage(s.campaign,i),title:point.label,force:0,road:i<=14,
  guided:!!s.land?.active,boss,scriptedLoss:loss}
 const roster=createRoster()
 initGrowth(roster,demo)
 roster.slots.fill(-1)
 try{
  const saved=JSON.parse(localStorage.getItem(battleSlot(demo))||'null')
  if(validRoster(saved))roster.wins=[...saved.wins]
 }catch{/* A fresh encounter can run without persistent storage. */}
 const enemies=new Skirmish(challenge,roster).units.filter(u=>!u.ally)
 const strength=enemies.reduce((n,u)=>n+power(u.max,u.attack),0)
 const drops:Prize[]=[]
 if(!loss){
  const {xp,seals}=reward(roster,challenge,true)
  const last=points.every((p,j)=>j===i||p.area!==point.area||p.kind==='chest'||s.campaign.won.includes(j))
  if(seals)drops.push({name:'朱印',art:relief('wanted'),tone:'gold',amount:seals})
  drops.push({name:'修行经验',art:relief('star'),amount:xp,tone:'green'})
  drops.push(...resources(last?{coin:980,food:380,wood:380,iron:300}:{coin:180,food:70,wood:70}))
 }
 return {strength,drops,role:opponents[point.label]??(boss?'boss':'bandit')}
}

export function createEncounter(play:HTMLElement,getView:()=>View,act:(id:string)=>void){
 let sheet:HTMLDivElement|undefined,card:HTMLElement|undefined,index=-1
 const close=()=>{
  if(!sheet)return
  sheet.remove()
  getView().encounterAim(null)
  sheet=undefined
  card=undefined
  index=-1
 }
 function draw(){
  if(!card)return
  const view=getView(),[x,y]=view.project(points[index].at)
  const [u,v]=view.project(view.encounter.rider)
  // Leave the rider beside the card when the party approaches from above.
  const shift=v<y-38&&v>y-615?Math.sign(x-u)*Math.max(0,Math.min(145,267-Math.abs(x-u))):0
  const left=Math.min(594,Math.max(230,x+shift))
  // The triangle tracks the character during the pan, including a target
  // initially near the edge of a very tall phone.
  card.style.left=left/stage.w*100+'%'
  card.style.top=Math.max(stage.safeTop+465,Math.min(stage.h-stage.safeBottom-147,y-165))/stage.h*100+'%'
  card.style.setProperty('--tip',Math.max(-21,Math.min(21,(x-left)*100/stage.w))+'cqw')
 }
 function open(s:State,i:number,demo=false){
  close()
  const view=getView(),{strength,drops,role}=encounterPreview(s,i,demo)
  const name=cast.get(role)?.fullName??(points[i].kind==='boss'?'赤鬼头领':'赤鬼浪人')
  const face=portrait(view,role),rescue=['1-4','2-4'].includes(points[i].label)
  index=i
  view.encounterAim(i)
  sheet=document.createElement('div')
  sheet.className='encounter-layer'
  sheet.dataset.point=String(i)
  card=document.createElement('div')
  card.className='encounter'
  card.setAttribute('role','dialog')
  card.setAttribute('aria-label',name+' · 战前情报')
  card.innerHTML=`<div class="enc-body">
   <header><img src="${face}" alt="" draggable="false">
    <div><h3>${name}</h3><small>赤鬼众　${points[i].label}</small>
     <b>敌方战力　${strength.toLocaleString('en-US')}</b></div>
   </header>
   ${drops.length?`<h4>战利品</h4><div class="enc-drops" style="--tile:${drops.length>4?7.42:10.25}cqw">
    ${drops.map(v=>itemFrame(v,'aria-label="'+v.name+' × '+v.amount+'" title="'+v.name+'"')).join('')}
   </div>`:'<p>山路有伏兵，护住后队！</p>'}
   <button type="button" data-act="进军-${i}">${rescue?'救人':'出战'}</button>
  </div>`
  sheet.append(card)
  for(const event of ['pointerdown','pointerup','pointercancel'])sheet.addEventListener(event,e=>e.stopPropagation())
  // A touch that opened the panel can produce a synthetic click on
  // the new backdrop. Only a fresh press on the panel may activate it.
  let armed=false
  sheet.addEventListener('pointerdown',()=>{armed=true})
  sheet.addEventListener('pointercancel',()=>{armed=false})
  sheet.addEventListener('click',e=>{
   e.stopPropagation()
   if(!armed&&!(e.target instanceof Element&&e.target.closest('button')&&e.detail===0))return
   armed=false
   if(e.target===sheet)act('关')
   else if(e.target instanceof Element&&e.target.closest('button'))act('进军-'+i)
  })
  play.append(sheet)
  draw()
 }
 return {open,close,draw}
}
