import {fontCSS} from '../pxui/typography'
import {CanvasTexture,OrthographicCamera,Scene,Sprite,SpriteMaterial,SRGBColorSpace,type WebGLRenderer,Vector3,type Object3D,type Camera} from 'three'

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>1-(1-clamp(x))**3

// Spoken text lives in the portrait. Only a silent, animated marker belongs to the actor.
export function speakingDots(canvas:HTMLElement){
 const el=document.createElement('div'),pos=new Vector3()
 el.className='actor-talking';el.hidden=true;el.setAttribute('aria-hidden','true')
 el.innerHTML='<svg viewBox="0 0 88 72"><path d="M40 56C20 55 2 46 2 30C2 -7 86 -7 86 30Q86 52 51 56L43 69Z" fill="#fff6e4" stroke="#201710" stroke-width="3" stroke-linejoin="round"/><g fill="#241a19"><circle cx="24" cy="29" r="6"/><circle cx="44" cy="29" r="6"/><circle cx="64" cy="29" r="6"/></g></svg>'
 const dots=Array.from(el.querySelectorAll('circle'))
 canvas.after(el)
 return (cam:Camera,head?:Object3D,role='',time=0)=>{
  if(!head||!role){el.hidden=true;return}
  for(let o:Object3D|null=head;o;o=o.parent)if(!o.visible){el.hidden=true;return}
  head.getWorldPosition(pos).applyMatrix4(cam.matrixWorldInverse)
  const e=head.matrixWorld.elements
  pos.y+=.49*Math.hypot(e[4],e[5],e[6])
  pos.applyMatrix4(cam.projectionMatrix)
  const x=(1+pos.x)*50,y=(1-pos.y)*50
  el.hidden=pos.z>1||pos.z< -1||x<5||x>95||y<5||y>78
  if(el.hidden)return
  if(el.dataset.speaker!==role)el.dataset.speaker=role
  el.style.left=x+'%';el.style.top=y+'%'
  el.style.transform='translate(-50%,calc(-100% - 1cqw)) scale('+(.58+.42*ease(time/.14))+')'
  const count=1+Math.floor((Math.max(0,time)%1.05)/.35)%3
  dots.forEach((d,i)=>d.style.opacity=i<count?'1':'0')
 }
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
