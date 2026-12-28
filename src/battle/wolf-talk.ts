import {fitSpeech} from '../speech-fit.ts'
import {acting} from '../expressions'
import {busts} from '../cast-art'
import {fx} from '../foley'
import {dialogue} from '../lines.ts'
import {prepareVoice,speak,stopVoice,voicePending} from '../voice.ts'
import {arakiId} from './wolf-relief'
import '../land-scenes.css'

const challenge=[
 [arakiId,'荒木甚内','让开！我追了源十郎三天，今天可不能让他再溜了。','wolf_battle_0']
] as const
const after=[
 [138,'黑濑重信','马还没停稳，甚内就把源十郎按在了地上。','wolf_battle_1'],
 [170,'关口绫','要是能请他跟咱们一道巡山，赤鬼众就没地方藏了！','wolf_battle_2']
] as const

// This caption sits above both the WebGL battle and the town's score sheet.
// Only the challenge has a projected speaker; the debrief covers the field.
export function wolfTalk(parent:HTMLElement,done:()=>void,head?:()=>{left:number,top:number}|undefined){
 const lines=head?challenge:after
 const box=document.createElement('div')
 box.className='film-speech bt-wolf-talk'
 box.setAttribute('role','dialog')
 box.tabIndex=0
 box.innerHTML='<div><strong></strong><p></p></div><i class="bt-speaking" hidden aria-hidden="true"><i></i><i></i><i></i></i>'
 const portraits=lines.map(([id])=>{
  const image=new Image()
  image.alt='';image.src=id===170?acting.smile:busts[id];image.hidden=true
  box.prepend(image)
  return image
 })
 const name=box.querySelector('strong')!,words=box.querySelector('p')!
 const bubble=box.querySelector<HTMLElement>('.bt-speaking')!
 const handoff=new AbortController()
 function remove(){stopVoice('land');handoff.abort();box.remove()}
 let index=0,elapsed=0,spoken=-1
 function draw(dt:number){
  if(index>=lines.length)return
  const [id,speaker,raw,cue]=lines[index]
  const copy=dialogue(cue,raw)
  if(spoken!==index){
   spoken=index
   box.dataset.actor=String(id);box.dataset.cue=cue
   portraits.forEach((image,i)=>image.hidden=index!==i);name.textContent=speaker
   speak('land',cue)
   if(index+1<lines.length)prepareVoice('land',lines[index+1][3])
   fx('page')
  }
  elapsed+=dt
  const text=copy.slice(0,1+Math.floor(elapsed*17))
  if(text!==words.textContent||words.dataset.unread!==copy.slice(text.length)){
   words.textContent=text;words.dataset.unread=copy.slice(text.length)
   fitSpeech(words,copy)
  }
  const p=head?.()
  bubble.hidden=!p
  if(p){bubble.style.left=p.left+'%';bubble.style.top=p.top+'%'}
  if(elapsed>=1.82+copy.length/17&&!voicePending('land',cue))next()
 }
 function next(){
  if(elapsed<.16||index>=lines.length)return
  if(++index===lines.length){remove();done();return}
  elapsed=0;draw(0)
 }
 // The score sheet listens on play in capture phase. Do not let it take
 // pointer capture away from the foreground conversation.
 for(const type of ['pointerdown','pointerup','pointercancel','pointermove']){
  window.addEventListener(type,e=>{
   if(e.target instanceof Node&&box.contains(e.target))e.stopPropagation()
  },{capture:true,signal:handoff.signal})
 }
 box.onclick=e=>{e.stopPropagation();next()}
 parent.append(box)
 box.focus({preventScroll:true})
 draw(0)
 return {next,draw,remove}
}
