import * as T from 'three'
import {Person} from '../engine/people'
import {Carpenter,ink,wood,beam,cedar,gold,paper,blue,ease} from '../engine/edo-scenes/joinery'
import {busts} from '../cast-art'
import {fx} from '../foley'
import type {Activity,Stage} from './types'
import './docket.css'

function overlay(host:HTMLElement,html:string){
 const el=document.createElement('div')
 el.className='case-desk';el.innerHTML=html
 host.querySelector('canvas')!.after(el)
 return el
}

// A poster is selected only after the search has stopped. Neither the
// opening tap nor a held pointer can also clear the reveal.
export function writ({host,root,camera,scene,finish,hint}:Stage):Activity{
 const a=new Carpenter(322)
 scene.background=new T.Color(0x372929)
 for(let k=-9;k<=9;k++)a.box(k%2?wood:cedar,0,-.08,k*.51,9,.15,.501)
 for(const side of [-1,1]){
  a.box(paper,side*2.59,.93,-2.94,3.23,1.86,.09)
  for(let j=0;j<6;j++)a.box(beam,side*(1+j*.58),.97,-2.87,.088,1.95,.096)
  a.box(beam,side*2.59,1.87,-2.94,3.24,.14,.19)
  a.box(blue,side*.48,1.64,-2.94,.94,.49,.069)
  a.crest(side*.48,1.62,-2.87,.15)
  a.box(beam,side*1.22,.37,1.47,.12,.74,.64)
 }
 a.box(beam,0,.75,1.47,2.8,.14,.9)
 a.box(wood,0,.827,1.47,2.76,.028,.875)
 a.box(paper,.48,.864,1.49,.6,.045,.39)
 a.box(ink,-.54,.88,1.47,.32,.094,.29)
 a.rod(gold,-.8,.922,1.48,.067,.19)
 a.flush(root,'奉行所 · 当值案头')
 const magistrate=new Person(root,'141'),bounty=new Person(root,'137'),thief=new Person(root,'171-held')
 const el=overlay(host,'<div class="writ-scroll"><span>御用</span>悬赏卷</div><div class="writ-poster"><strong>悬　赏　令</strong><img><span></span><em>缉</em></div>')
 const pic=el.querySelector('img')!,name=el.querySelector('.writ-poster span')!
 let pick=-1,clock=0,from=-1,at=-1,down=-1,cut=false
 const rows:[number,string][]=[[166,'水野源太'],[133,'朝仓义胤'],[171,'黑田佐助']]
 hint('点开悬赏卷')
 return {
  pointer(action,x,y){
   if(action==='down'){down=clock;return}
   if(action!=='up'||down<0||at>=0)return
   if(from<0&&y>.15&&y<.8){from=clock;el.dataset.search='';fx('page');hint('')}
   else if(pick===2&&down>from+1.28&&x>.08&&x<.92&&y>.15&&y<.85){
    at=clock;el.dataset.found='';fx('seal');hint('')
   }
   down=-1
  },
  frame(dt,time){
   clock=time
   const t=from<0?0:time-from
   if(from>=0&&at<0){
    const idx=t<.44?0:t<.86?1:2
    if(pick!==idx){
     pick=idx;pic.src=busts[rows[idx][0]];name.textContent=rows[idx][1]
     el.dataset.poster=String(idx);fx('page')
     pic.parentElement!.animate([{transform:'translate(-105%, -48%) rotate(-9deg)'},{transform:'translate(-50%,-50%)'}],{duration:225})
    }
    if(t>1.28)hint('点画像提审')
   }
   const step=at<0?0:time-at
   const track=ease(.05,1.6,step)
   camera.position.set(-.54+.54*track,7.66-3.41*track,4.61-.43*track)
   camera.lookAt(0,.44+.38*track,.87-1.29*track)
   magistrate.pose(0,2.28,Math.PI,time,0,.2);magistrate.kneel(.83)
   const z=-2.52+track*2.64
   thief.pose(.18,z,0,time,step>0&&step<1.6?.68:0,0,0,'hurt',2.64*track)
   thief.bound()
   bounty.pose(-.56,z-.61,.22,time,step>0&&step<1.6?.72:0,0,0,'idle',2.64*track)
   if(!cut&&step>1.51){cut=true;finish('提审黑田佐助')}
  }
 }
}

export function report({host,root,camera,hint,finish,progress}:Stage):Activity{
 const a=new Carpenter(23)
 for(let n=-9;n<=9;n++){
  a.box(n%2?wood:cedar,0,-.082,n*.65,8,.16,.641)
  for(let i=0;i<6;i++)a.box(wood,Math.sin(25*n+i)*2,.002,n*.65+i*.094-.24,1+.45*Math.cos(n+i),.003,.006)
 }
 a.flush(root,'验物台')
 camera.position.set(0,6,.03);camera.lookAt(0,0,0)
 const lines='<i></i><i></i><i></i>'
 const el=overlay(host,'<div class="file-envelope"><span>赤松奉行所</span><strong>劫案证物</strong><div>'+lines+'</div><em>封</em></div><div class="file-print">火铳验痕录<div>'+lines+'</div><span>黑田佐助　所持火铳</span></div><div class="file-arrow">↑</div>')
 const card=el.querySelector<HTMLElement>('.file-print')!
 let down=0,v=0,drag=false,matched=false,rest=0,clock=0
 hint('向上推，对准弹痕')
 const align=(y:number)=>{
  v=Math.max(0,Math.min(1,(down-y)/.327));progress(Math.floor(v*100),100)
  if(v>=.89&&!matched){
   matched=true;drag=false;v=1;el.dataset.match='';fx('seal');rest=clock
   finish('弹痕吻合')
  }
 }
 return {
  pointer(action,x,y){
   if(matched)return
   if(action==='down'){drag=x>.13&&x<.87&&y>.54;down=y;return}
   if(drag&&action!=='cancel')align(y)
   if(action==='up'||action==='cancel')drag=false
  },
  frame(dt,time){
   clock=time
   if(!matched&&!drag){v*=Math.exp(-12*dt);progress(Math.floor(v*100),100)}
   card.style.top=(74-32.7*v)+'%'
   if(matched)card.style.opacity=String(1-ease(.65,1.17,clock-rest))
  }
 }
}
