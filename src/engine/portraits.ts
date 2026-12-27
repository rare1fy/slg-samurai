/// <reference types="vite/client" />
import type {WebGLRenderer} from 'three'
import {acting,expression} from '../expressions.ts'
import type {Speaker} from '../story'
import {avatars as castAvatars,busts} from '../cast-art.ts'

const avatars={
 spokesman:castAvatars[130],
 lord:castAvatars[141],soji:castAvatars[147],guard:castAvatars[132],elder:castAvatars[139],
 carpenter:castAvatars[149],farmer:castAvatars[135],gang:castAvatars[142],ronin:castAvatars[138]
}

const faces:Record<Speaker,string>={
 spokesman:busts[130],hostess:busts[136],joiner:busts[108],
 shop:busts[144],veteran:busts[138],ronin:busts[137],scar:busts[171],aya:busts[170],heir:busts[173],
 deputy:busts[176],warden:busts[150],envoy:busts[140],innkeeper:busts[148],wolf:busts[166],
 hunter:busts[153],bull:busts[126],engineer:busts[151],shino:busts[158],otter:busts[156],
 thug:busts[165],villager:busts[164],
 lord:busts[141],soji:busts[147],guard:busts[132],elder:busts[139],carpenter:busts[149],farmer:busts[135],gang:busts[142]
}

function costume(speaker:Speaker,detained:boolean){
 if(detained&&speaker==='gang')return busts[143]
 if(detained&&speaker==='carpenter')return busts[145]
 return faces[speaker]
}

// Battle cards use the same civilian costumes, including both released men.
// Vite embeds these images in offline builds. Keep the repeated deck HTML small.
const urls=new Map<string,string>()
export function battlePortrait(role:string){
 const speaker=role==='genji'?'gang':role
 if(!Object.hasOwnProperty.call(avatars,speaker))throw new Error('缺少战斗立绘 '+role)
 const src=avatars[speaker as keyof typeof avatars]
 if(!src.startsWith('data:image/'))return src
 if(!urls.has(src)){
  const comma=src.indexOf(','),semi=src.indexOf(';')
  const bytes=Uint8Array.from(atob(src.slice(comma+1)),c=>c.charCodeAt(0))
  urls.set(src,URL.createObjectURL(new Blob([bytes],{type:src.slice(5,semi)})))
 }
 return urls.get(src)!
}

export function portraits(){
 const frame=document.createElement('div')
 frame.className='story-card'
 frame.setAttribute('aria-hidden','true')
 document.getElementById('speech')!.prepend(frame)
 let active=''
 const cache=new Map<string,HTMLImageElement>()
 // The story layer also owns the portrait, so suspending a cutscene hides both.
 // Leave the in-world actor's speaking animation to the scene renderer.
 return (_renderer:WebGLRenderer,speaker:Speaker,_time:number,detained:boolean,voice=-1,scene='',line=0)=>{
  const mood=expression(speaker,scene,line)
  const src=mood&&acting[mood]||costume(speaker,detained)
  if(active!==src){
   active=src
   if(!cache.has(src)){
    const image=new Image()
    image.alt='';image.draggable=false;image.src=src
    cache.set(src,image)
   }
   frame.dataset.speaker=speaker
   frame.dataset.expression=mood||'base'
   frame.classList.toggle('detained',detained)
   frame.replaceChildren(cache.get(src)!)
  }
  frame.classList.toggle('talking',voice>=0)
 }
}
