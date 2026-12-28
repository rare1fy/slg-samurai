import {fontCSS} from '../pxui/typography'
import {CanvasTexture,OrthographicCamera,Scene,Sprite,SpriteMaterial,SRGBColorSpace,type WebGLRenderer,Vector3,type Object3D,type Camera,type Mesh} from 'three'

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>1-(1-clamp(x))**3

type Obstacle={left:number,right:number,top:number,bottom:number}
const lifts=new WeakMap<Object3D,number>()

function crownLift(head:Object3D){
 let lift=lifts.get(head)
 if(lift!==undefined)return lift
 let top=.44
 head.traverse(o=>{
  const g=(o as Mesh).geometry
  if(!g)return
  if(!g.boundingBox)g.computeBoundingBox()
  if(g.boundingBox)top=Math.max(top,g.boundingBox.max.y)
 })
 lift=Math.min(.62,Math.max(.49,top+.05))
 lifts.set(head,lift)
 return lift
}

function obstacleBox(hostRect:DOMRect,target?:HTMLElement|null):Obstacle|null{
 if(!target)return null
 const r=target.getBoundingClientRect()
 if(r.width<=0||r.height<=0)return null
 let left=r.left,right=r.right,top=r.top,bottom=r.bottom
 // Reserve the portrait's full animated envelope (expression + breathing or
 // film slide-in) so the bubble stays steady and clears peak scale every frame.
 if(target.classList.contains('story-card')){
  const ir=target.querySelector('img')?.getBoundingClientRect()
  const maxTop=r.bottom-r.height*1.022
  const padW=r.width*.011
  left=Math.min(ir?.width?ir.left:r.left,r.left-padW)
  right=Math.max(ir?.width?ir.right:r.right,r.right+padW)
  top=Math.min(ir?.height?ir.top:r.top,maxTop)
  bottom=Math.max(ir?.height?ir.bottom:r.bottom,r.bottom)
 }else if(target.parentElement?.classList.contains('film-speech')&&target.offsetParent===target.parentElement&&target.offsetWidth>0){
  const pr=target.parentElement.getBoundingClientRect()
  const rl=pr.left+target.offsetLeft,rr=rl+target.offsetWidth
  const rt=pr.top+target.offsetTop,rb=rt+target.offsetHeight
  left=Math.min(left,rl);right=Math.max(right,rr)
  top=Math.min(top,rt);bottom=Math.max(bottom,rb)
 }
 return {
  left:left-hostRect.left,
  right:right-hostRect.left,
  top:top-hostRect.top,
  bottom:bottom-hostRect.top
 }
}

// Spoken text lives in the portrait. Only a silent, animated marker belongs to the actor.
export function speakingDots(canvas:HTMLElement,obstacle?:()=>HTMLElement|null){
 const el=document.createElement('div'),pos=new Vector3()
 el.className='actor-talking';el.hidden=true;el.setAttribute('aria-hidden','true')
 el.innerHTML='<svg viewBox="0 0 88 72"><path d="M40 56C20 55 2 46 2 30C2 -7 86 -7 86 30Q86 52 51 56L43 69Z" fill="#fff6e4" stroke="#201710" stroke-width="3" stroke-linejoin="round"/><g fill="#241a19"><circle cx="24" cy="29" r="6"/><circle cx="44" cy="29" r="6"/><circle cx="64" cy="29" r="6"/></g></svg>'
 const dots=Array.from(el.querySelectorAll('circle'))
 canvas.after(el)
 let active=false,rawX=50,rawY=50,activeRole=''
 function place(){
  if(!active||el.hidden)return
  const host=canvas.parentElement
  const hr=host?.getBoundingClientRect()
  if(!hr||hr.width<=0||hr.height<=0){
   el.style.left=rawX+'%';el.style.top=rawY+'%'
   return
  }
  const W=hr.width,H=hr.height,u=W/100
  const bw=el.offsetWidth||10.42*u,bh=el.offsetHeight||bw*72/88
  const sat=parseFloat(getComputedStyle(host!).scrollPaddingTop)||0
  const marginX=1.2*u,safeTop=Math.max(1.5*u,sat+1.5*u)
  let ax=Math.min(W-marginX-bw/2,Math.max(marginX+bw/2,rawX*W/100))
  let ay=Math.max(safeTop+bh+u,rawY*H/100)
  const obs=obstacleBox(hr,obstacle?.())
  if(obs){
   const padX=.8*u,padY=1.6*u
   const oLeft=obs.left-padX,oRight=obs.right+padX
   const oTop=obs.top-padY,oBottom=obs.bottom+padY
   const bLeft=ax-bw/2,bRight=ax+bw/2,bBottom=ay-u,bTop=bBottom-bh
   if(bRight>oLeft&&bLeft<oRight&&bBottom>oTop&&bTop<oBottom){
    const lift=bBottom-oTop
    const canLift=oTop-bh>=safeTop
    const onRight=(obs.left+obs.right)*.5>W*.5
    const sideX=onRight?oLeft-bw/2:oRight+bw/2
    const sidePush=onRight?ax-sideX:sideX-ax
    const canSide=onRight?sideX-bw/2>=marginX:sideX+bw/2<=W-marginX
    if((!canLift&&canSide)||(canSide&&sidePush>0&&sidePush<=bw*.42&&sidePush<lift*.5)){
     ax=sideX
    }else if(canLift){
     ay=oTop+u
    }else{
     ay=safeTop+bh+u
    }
   }
  }
  el.style.left=(ax/W*100)+'%'
  el.style.top=(ay/H*100)+'%'
 }
 const draw=(cam:Camera,head?:Object3D,role='',time=0)=>{
  if(!head||!role){active=false;activeRole='';el.hidden=true;return}
  for(let o:Object3D|null=head;o;o=o.parent)if(!o.visible){active=false;activeRole='';el.hidden=true;return}
  head.getWorldPosition(pos).applyMatrix4(cam.matrixWorldInverse)
  const e=head.matrixWorld.elements
  pos.y+=crownLift(head)*Math.hypot(e[4],e[5],e[6])
  pos.applyMatrix4(cam.projectionMatrix)
  const x=(1+pos.x)*50,y=(1-pos.y)*50
  el.hidden=pos.z>1||pos.z< -1||x<5||x>95||y<5||y>78
  active=!el.hidden
  if(!active){activeRole='';return}
  activeRole=role
  rawX=x;rawY=y
  if(el.dataset.speaker!==role)el.dataset.speaker=role
  el.style.transform='translate(-50%,calc(-100% - 1cqw)) scale('+(.58+.42*ease(time/.14))+')'
  const count=1+Math.floor((Math.max(0,time)%1.05)/.35)%3
  dots.forEach((d,i)=>d.style.opacity=i<count?'1':'0')
  place()
 }
 draw.sync=(expectedRole?:string)=>{
  if(expectedRole!==undefined&&(!expectedRole||expectedRole!==activeRole)){
   active=false;activeRole='';el.hidden=true;return
  }
  place()
 }
 return draw
}

export type SoundMark={at:number,word:string,point:Vector3|Object3D,dx:number,dy:number,angle:number,size:number,span?:number,edge?:[number,number]}

// Brush lettering is composited after depth of field on the same WebGL surface.
// One texture per distinct word. Ink and paper passes keep the counters open.
function printWord(word:string){
 const letters=Array.from(word.replace(/[!！]$/,''))
 const c=document.createElement('canvas')
 c.width=128*(letters.length+1);c.height=212
 const g=c.getContext('2d')!
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
 g.font=fontCSS('kai',137)
 function stamp(fill:string,width:number,dy:number){
  g.fillStyle=g.strokeStyle=fill;g.lineWidth=width
  for(const [j,letter] of letters.entries()){
   g.save()
   g.translate(94+j*127,106+dy+(j%2?-6:3))
   g.transform(1,.01,-.16,1.05,0,0)
   g.rotate(j%2?.09:-.07)
   g.strokeText(letter,0,0);g.fillText(letter,0,0)
   g.restore()
  }
  g.save()
  g.translate(c.width-63,100+dy);g.rotate(.24)
  g.beginPath();g.moveTo(-16,-69);g.lineTo(18,-75);g.lineTo(7,17);g.lineTo(-7,19);g.closePath()
  g.stroke();g.fill()
  g.beginPath();g.moveTo(-11,39);g.lineTo(10,35);g.lineTo(13,56);g.lineTo(-9,61);g.closePath()
  g.stroke();g.fill()
  g.restore()
 }
 stamp('#170e11',21,7);stamp('#211418',18,0);stamp('#fff3d6',.85,0)
 const texture=new CanvasTexture(c)
 texture.colorSpace=SRGBColorSpace
 return texture
}
export function soundMarks(renderer:WebGLRenderer){
 const scene=new Scene(),lens=new OrthographicCamera(-.5,.5,.5,-.5,0,2),p=new Vector3()
 const pool=new Map<SoundMark,Sprite>(),words=new Map<string,CanvasTexture>()
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 lens.position.z=1
 const output=renderer.domElement.dataset
 function sprite(m:SoundMark){
  let map=words.get(m.word)
  if(!map){map=printWord(m.word);words.set(m.word,map)}
  const s=new Sprite(new SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}))
  s.material.rotation=-m.angle*Math.PI/180
  s.renderOrder=pool.size
  scene.add(s);pool.set(m,s)
  return s
 }
 function clear(){if(output.impacts)delete output.impacts}
 return {
  clear,
  draw(cam:Camera,marks:readonly SoundMark[],time:number,space?:Object3D){
   let visible=''
   for(const s of pool.values())s.visible=false
   const aspect=renderer.domElement.width/renderer.domElement.height
   for(const m of marks){
    const age=time-m.at,span=m.span??.91
    if(age<0||age>=span)continue
    if(m.point instanceof Vector3){
     p.copy(m.point)
     if(space)space.localToWorld(p)
    }else m.point.getWorldPosition(p)
    p.project(cam)
    const out=p.z< -1||p.z>1||Math.abs(p.x)>1.06||Math.abs(p.y)>1.06
    if(out&&!m.edge)continue
    const s=pool.get(m)??sprite(m)
    s.visible=true
    const size=m.size*.01,scale=still?1:.45+.72*ease(age/.104)-.17*ease((age-.104)/.16)
    const width=s.material.map!.image.width/128
    const margin=Math.min(.42,size*width*.56)
    const x=out?m.edge![0]:(1+p.x)*.5+m.dx*.01
    const y=out?m.edge![1]:(1-p.y)*.5+m.dy*.01*aspect
    s.position.set(Math.min(1-margin,Math.max(margin,x))-.5,.5-Math.max(.136,Math.min(.735,y))+(still?0:.034*age/span)*aspect,0)
    s.scale.set(width*size*scale,212/128*size*scale*aspect,1)
    s.material.opacity=clamp(age/.032)*clamp((span-age)/.18)
    visible+=m.word
   }
   if(!visible){clear();return}
   if(output.impacts!==visible)output.impacts=visible
   const auto=renderer.autoClear
   try{renderer.autoClear=false;renderer.render(scene,lens)}
   finally{renderer.autoClear=auto}
  },
  dispose(){
   clear()
   for(const s of pool.values())s.material.dispose()
   for(const map of words.values())map.dispose()
   scene.clear();words.clear();pool.clear()
  }
 }
}
