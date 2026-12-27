import './scene-transition.css'
import clouds from './passage-clouds.webp?inline'

// The cloud painting is shared by every bank and both scene owners.
const art=new Image()
art.src=clouds
const duration=1360

export function createSceneTransition(parent:HTMLElement,id:string){
 const cover=document.createElement('div')
 cover.id=id
 cover.hidden=true
 cover.className='scene-passage'
 cover.setAttribute('aria-hidden','true')
 cover.style.setProperty('--passage-duration',duration+'ms')
 cover.style.setProperty('--clouds','url("'+clouds+'")')
 const layer=(name:string)=>{
  const div=document.createElement('div')
  div.className=name
  cover.append(div)
  return div
 }
 const mist=layer('passage-mist')
 for(const side of ['north','west','south','east'])layer('passage-cloud '+side)
 parent.append(cover)

 // The mine calls hide only after drawing its next shot. Keep the clouds
 // closed until that signal, even if the new 3D view takes a slow frame.
 const mine=id==='mine-wipe'
 let start=0,drawn=false
 function reset(){
  cover.hidden=true
  cover.removeAttribute('data-open')
  cover.removeAttribute('data-release')
 }
 function hide(){
  if(cover.hidden||cover.hasAttribute('data-release'))return
  if(!mine){reset();return}
  cover.dataset.release=''
 }
 mist.addEventListener('animationend',e=>{
  if(e.animationName==='cloud-lift')reset()
 })
 function show(){
  if(!cover.hidden&&!cover.hasAttribute('data-release'))return remaining()
  cover.removeAttribute('data-release')
  cover.hidden=false
  cover.dataset.open=''
  drawn=false
  start=performance.now()
  return duration/1000
 }
 function remaining(){return Math.max(0,(start+duration-performance.now())/1000)}
 function covering(){
  if(drawn)return false
  const progress=(performance.now()-start)/duration
  if(progress<.47)return true
  // Don't reveal a new view through a half-closed cloud on a slow first frame.
  if(progress<.58&&Number(getComputedStyle(mist).opacity)<1)return true
  drawn=true
  return false
 }
 return {show,hide,active:()=>!cover.hidden,remaining,covering}
}
