import {cast,scenes} from './story'
import type {State} from './game'
const layer=document.getElementById('story')!
const say=document.getElementById('say')!,who=document.getElementById('who')!
let text='',shown=0,key=''

export function nextLine(s:State,skip:boolean){
 const scene=scenes[s.dialogue]
 if(!scene)return ''
 if(!skip&&shown<text.length){shown=text.length;say.textContent=text;return ''}
 if(!skip&&s.line+1<scene.lines.length){s.line++;paint(s,0);return ''}
 const id=s.dialogue
 s.seen.push(id);s.dialogue='';s.line=0
 paint(s,0)
 return id
}
export function paint(s:State,dt:number){
 const scene=scenes[s.dialogue]
 const id=s.dialogue+'-'+s.line
 if(key!==id){
  key=id;layer.hidden=!scene
  if(!scene)return
  const [speaker,line]=scene.lines[s.line],person=cast[speaker]
  who.textContent=person[0]
  layer.classList.toggle('left',speaker==='lord')
  document.getElementById('office')!.textContent=person[1]
  document.getElementById('episode')!.textContent=scene.title
  document.getElementById('counter')!.textContent=(s.line+1)+' / '+scene.lines.length
  say.textContent='';text=line;shown=0
 }
 if(scene&&shown<text.length){
  shown=Math.min(text.length,shown+dt*36)
  say.textContent=text.slice(0,Math.ceil(shown))
 }
}
