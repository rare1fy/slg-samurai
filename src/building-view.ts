import './building-menu.css'
import {wheelIcon} from './building-icons'
import {levelPlate,constructionClock} from './scene-tags'
import {lots} from './design'
import {stage} from './viewport'
import type {BuildingMenu} from './building-menu'
import type {View} from './view'

const svgNS='http://www.w3.org/2000/svg'
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v))
const radius=3.51*74,angle=26*Math.PI/180

export function buildingView(host:HTMLElement,select:(id:string)=>void){
 const group=host.firstElementChild as HTMLElement
 const boards=document.createElementNS(svgNS,'svg')
 boards.setAttribute('viewBox','0 0 824 1464')
 boards.setAttribute('aria-hidden','true')
 boards.classList.add('city-plates')
 host.insertBefore(boards,group)
 let selected:BuildingMenu|null=null
 let cleanup=0,clock:SVGSVGElement|null=null,lastProgress=-1
 let press:{id:number,x:number,y:number,hit:HTMLButtonElement|null}|null=null
 const button=(e:Event)=>e.target instanceof Element?e.target.closest('button'):null
 host.addEventListener('pointerdown',e=>{
  // During a reverse animation the city is live again behind this overlay.
  if(!selected){e.stopPropagation();return}
  if(!e.isPrimary||e.button!==0){press=null;return}
  press={id:e.pointerId,x:e.clientX,y:e.clientY,hit:button(e)}
 })
 function checkPress(e:PointerEvent){
  if(press?.id===e.pointerId&&Math.hypot(press.x-e.clientX,press.y-e.clientY)>10)press=null
 }
 host.addEventListener('pointermove',checkPress)
 host.addEventListener('pointerup',checkPress)
 host.addEventListener('pointercancel',()=>{press=null})
 host.addEventListener('click',e=>{
  // Opening the wheel on the scene's pointerup can redirect its synthetic
  // click here. Also reject drags between actions and onto the backdrop.
  const hit=button(e),down=press
  press=null
  const keyboard=e.detail===0&&hit&&(!e.isTrusted||hit===document.activeElement)
  if(!selected||(!keyboard&&(!down||down.hit!==hit)))return
  if(hit?.dataset.act)select(hit.dataset.act)
  else if(e.target===host)select('关')
 })
 const hide=()=>{
  host.hidden=true;group.replaceChildren();boards.replaceChildren()
  host.classList.remove('closing')
 }
 return {
  open(menu:BuildingMenu){
   window.clearTimeout(cleanup)
   host.classList.remove('closing')
   selected=menu;press=null;clock=null;lastProgress=-1
   const count=menu.actions.length
   group.setAttribute('aria-label',menu.name+'功能')
   group.toggleAttribute('data-hq',menu.at===lots.castle.at)
   group.dataset.count=String(count)
   const title=document.createElement('span')
   title.className='city-title'
   if(menu.level){
    const level=document.createElement('b')
    level.textContent='Lv.'+menu.level
    title.append(level)
   }
   title.append(menu.name)
   group.replaceChildren(title)
   boards.innerHTML=(menu.nearby||[]).map(b=>levelPlate(b.level)).join('')
   if(menu.timer){
    clock=document.createElementNS(svgNS,'svg')
    clock.setAttribute('viewBox','-68 -23 136 46')
    clock.classList.add('city-timer')
    group.append(clock)
   }
   for(const [index,{act,label,icon,order}] of menu.actions.entries()){
    const node=document.createElement('button')
    node.type='button'
    node.dataset.act=act
    if(order)node.dataset.order=String(order)
    const a=(index-(count-1)/2)*angle
    node.style.setProperty('--dx',Math.sin(a)*radius/8.24+'cqw')
    node.style.setProperty('--dy',(Math.cos(a)*radius-.26*74)/8.24+'cqw')
    node.style.setProperty('--open-delay',index*50+'ms')
    node.innerHTML=wheelIcon(order===2?'upgrade':icon)
    const caption=document.createElement('strong')
    caption.textContent=label
    node.append(caption)
    group.append(node)
   }
   host.hidden=false
  },
  close(animate=false){
   selected=null;press=null
   if(!animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){hide();return}
   host.classList.add('closing')
   cleanup=window.setTimeout(hide,200)
  },
  position(view:View){
   if(!selected)return
   boards.setAttribute('viewBox','0 0 824 '+stage.h)
   const [x,y]=view.project(selected.at)
   const extent=radius*Math.sin((selected.actions.length-1)/2*angle)
   const edge=Math.max(100,extent*1.045+66)
   const left=clamp(x,edge,824-edge)
   const top=clamp(y-Math.min(130,(selected.at===lots.castle.at?70:101)/view.zoom),stage.safeTop+147,stage.h-stage.safeBottom-338)
   group.style.left=left/8.24+'%'
   group.style.top=top/stage.h*100+'%'
   const timer=selected.timer
   if(clock&&timer){
    const percent=Math.ceil(timer.left)
    if(lastProgress!==percent){clock.innerHTML=constructionClock(timer);lastProgress=percent}
   }
   // Project the small boards with their own buildings during camera travel.
   selected.nearby?.forEach(({at},i)=>{
    const [u,v]=view.project(at)
    const a=Math.round(u),b=Math.round(v+Math.min(108,79/view.zoom))
    const clear=Math.abs(a-left)>edge||b<top-148||b>top+340
    const node=boards.children[i] as SVGGElement
    node.style.display=clear&&a>32&&a<792&&b>28&&b<stage.h-28?'':'none'
    if(clear)node.setAttribute('transform','translate('+a+' '+b+')')
   })
  }
 }
}
