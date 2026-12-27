import {gestureRenderer} from '../guide-art'
import {stage} from '../viewport'
import {fontCSS,textStyle,type Face} from './typography'

export type TextEntry={edit:(value:string,numeric:boolean,update:(text:string)=>void,submit:()=>void)=>void,close:()=>void}
function keyboard(host:HTMLElement):TextEntry{
 let input:HTMLInputElement|undefined
 function close(){input?.remove();input=undefined}
 function edit(value:string,numeric:boolean,update:(text:string)=>void,submit:()=>void){
  close()
  const field=document.createElement('input')
  input=field
  field.setAttribute('aria-label',numeric?'使用份数':'聊天内容')
  field.maxLength=numeric?3:80
  field.inputMode=numeric?'numeric':'text'
  field.enterKeyHint=numeric?'done':'send'
  field.autocomplete='off'
  // The operating system owns composition. Only the glyphs in the WebGL layer are visible.
  field.style.cssText='position:absolute;bottom:0;left:0;pointer-events:none;width:1px;height:1px;opacity:0;font-size:16px'
  field.value=value
  field.oninput=()=>update(field.value)
  field.onkeydown=e=>{
   if(e.key==='Escape')return
   e.stopPropagation()
   if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();submit()}
  }
  host.appendChild(field)
  field.focus({preventScroll:true})
  if(numeric)field.select()
 }
 return {edit,close}
}

export type Touch={type:'down'|'up'|'move'|'cancel',id:number,x:number,y:number}
export function surface(play:HTMLElement,canvas:HTMLCanvasElement) {
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true})
 if(!gl)throw Error('无法初始化游戏界面 WebGL')
 const canvasSize=()=>({w:stage.w/2,h:stage.h/2})
 function resize(){
  if(canvas.width!==stage.w)canvas.width=stage.w
  if(canvas.height!==stage.h)canvas.height=stage.h
 }
 resize()
 let receive=(ev:Touch):boolean=>false
 // Only glyphs are rasterised offscreen. Layout, outlines and batching stay in pxui.
 // A detached DOM canvas shares the loaded document fonts on mobile WebViews too.
 const glyph=document.createElement('canvas')
 const ctx=glyph.getContext('2d')
 function glyphTexture(ch:string,w:number,height:number,face:Face){
  if(!ctx)return null
  glyph.width=w;glyph.height=height
  // The layout gives the close mark a half-width slot. Keep the two arms equal.
  if(ch==='×'){
   const radius=Math.min(w*.4,height*.25)
   ctx.translate(w/2,height/2)
   ctx.strokeStyle='#fff'
   ctx.lineWidth=Math.max(1,height*.096)
   ctx.beginPath()
   ctx.moveTo(-radius,-radius);ctx.lineTo(radius,radius)
   ctx.moveTo(-radius,radius);ctx.lineTo(radius,-radius)
   ctx.stroke()
   return glyph
  }
  const size=Math.round(height*(face==='kai'?.98:face==='digits'?.94:.925))
  ctx.font=fontCSS(face,size)
  ctx.fillStyle='#fff'
  ctx.textAlign='center'
  ctx.textBaseline='alphabetic'
  // Center ink, including the asymmetric bearings of East Asian punctuation.
  if(face==='status'){
   const mark=ch==='！'?'!':ch
   ctx.font=fontCSS(face,height)
   const bounds=ctx.measureText(mark)
   const x=(w+bounds.actualBoundingBoxLeft-bounds.actualBoundingBoxRight)/2
   const y=(height+bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)/2
   ctx.fillText(mark,x,y)
   return glyph
  }
  const m=ctx.measureText(face==='digits'?'0':'奉')
  ctx.fillText(ch,w/2,Math.round((height+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2),w)
  return glyph
 }
 const platform={glyphTexture,textStyle,drawSprite:gestureRenderer(canvas),
  canvas,canvasSize,safeArea:()=>({top:stage.safeTop/2,bottom:stage.safeBottom/2}),
  loadImage:(src:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{
   const im=new Image()
   im.onload=()=>resolve(im)
   im.onerror=reject
   im.src=src
  }),
  now:()=>performance.now(),setTimeout:window.setTimeout.bind(window),clearTimeout:window.clearTimeout.bind(window),log:console.warn,
  onPointer:(fn:typeof receive)=>{receive=fn},
  query:(key:string)=>new URLSearchParams(location.search).get(key),
  attach:(ui:any)=>{Object.assign(window,{PXUI:ui})}
 }
 function hook(enabled:()=>boolean,hit:(x:number,y:number)=>string|null,modal:()=>boolean,drawer:()=>void){
  let press:(Touch & {sid:string|null})|undefined
  for(const type of ['down','move','cancel','up'] as const){
   play.addEventListener('pointer'+type,(event)=>{
    const e=event as PointerEvent
    if(!e.isPrimary||type==='down'&&e.button!==0)return
    if(type==='down'? !enabled() : press?.id!==e.pointerId)return
    const b=play.getBoundingClientRect()
    const p={id:e.pointerId,type,x:(e.clientX-b.left)*stage.w/b.width/2,y:(e.clientY-b.top)*stage.h/b.height/2}
    if(type==='down'){
     const sid=hit(p.x,p.y)
     if(!sid&&!modal())return
     press={...p,sid}
     play.setPointerCapture(e.pointerId)
    }
    e.stopImmediatePropagation()
    if(e.cancelable)e.preventDefault()
    const start=press
    if(type==='up'||type==='cancel')press=undefined
    if(start?.sid)receive(enabled()?p:{...p,type:'cancel'})
    if(type==='up'&&start?.sid==='home_drawer'&&p.x-start.x>35&&p.x-start.x>Math.abs(p.y-start.y))drawer()
   },{capture:true,passive:false})
  }
 }
 return {platform,gl,resize,hook,input:keyboard(play),raise:(on:boolean)=>{canvas.style.zIndex=on?'28':''}}
}
