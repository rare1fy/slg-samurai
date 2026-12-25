import {g,path,rect,circle,icon} from '../art/preview/icons.mjs'
import {at,num,txt} from '../art/preview/woodcut.mjs'
import {buildings} from './campaign.ts'
import {currentJob,researchStatus} from './research.ts'
import type {State} from './game.ts'

// Map units match the markers SVG (824 × 1464). Decorative layers never take
// the pointer from the existing marker or the model underneath it.
const ink='#191f29',ivory='#fff6da'
const art=(kind:string,body:string)=>g('class="'+kind+'" pointer-events="none"',body)
export function levelPlate(level:number){
 return art('site-level',
  path('M-24-16H24V15H-24Z','#6e422e','#301d18',3)+
  path('M-21-13H21V-6H-21Z','#966343')+
  path('M-20-12H20M-20 12H20','none','#d8a66b',1.5)+
  circle(-19,0,1.9,'#e1ad75')+circle(19,0,1.9,'#e1ad75')+
  num(0,-1,level||'+',21,ivory))
}
export function siteName(name:string,level:number){
 const w=name.length*25+62
 return art('site-name',
  rect(-w/2,-22,w,44,'#161e29eb','#d5b478',2,9)+
  at(25-w/2,0,levelPlate(level))+txt(23,0,name,24,'#fff'))
}
function materialMark(resource:string){
 return resource==='iron'?
  path('M-28 2 -14-17 15-26 29-13 14 6 -14 16Z','#b9c5cd','#39404c',3)+
  path('M-26 2 -13 14 12 5 25-11 1-2 -9 8Z','#606c79')+
  path('M-10-16 14-23 22-16 -4-8Z','#faffff'):icon(resource,0,-6,58)
}
export function storageBubble(resource:string,amount:number){
 return art('production-bubble',
  path('M-8 30A36 36 0 1 1 8 30L0 40Z','#e5edf3','#425362',2.5)+
  path('M-33-6A33 33 0 0 1 31-16','none','#fff',3)+materialMark(resource)+
  g('class="floating"',num(0,31,amount,amount>=1000?22:25,'#fff')))
}
export function timerLabel(seconds:number){
 const t=Math.max(0,Math.ceil(seconds)),two=(v:number)=>String(v).padStart(2,'0')
 return (t>=3600?two(Math.floor(t/3600))+':':'')+two(Math.floor(t/60)%60)+':'+two(t%60)
}
const book=g('stroke-linejoin="round"',
 path('M-28-24Q-12-26 0-18Q12-26 28-24V14Q12 12 0 20Q-12 12-28 14Z','#37597c',ink,3)+
 path('M-24-29Q-9-28 0-21Q9-28 24-29V8Q9 8 0 15Q-9 8-24 8Z','#fff9df','#563e2a',2.5)+
 path('M0-21V15M-18-17L-6-14M-18-9L-6-6M6-14L18-17M6-6L18-9','none','#83522c',2.6)+
 path('M11-26L18-28V0L14-4L11 0Z','#b53a25'))
const studyMarks:Record<number,string>={1001:'build',2001:'food',2002:'wood',2003:'iron'}
// MDCollegeInfoTop + BuildingInfoTop: the academy's yellow tip shows a
// topic and timer while busy. No alliance help or speed items exist here.
export function studyTip(s:State,i:number){
 if(s.scene!=='city'||buildings[i]?.style!=='institute'||s.campaign.ready?.includes(i)||!researchStatus(s).total)return
 const job=currentJob(s),finished=job?.left===0
 const timer=job&&!finished?timerLabel(job.left):''
 const w=timer.length>5?134:104
 const body=art('study-bubble',
  path('M-10 31A40 40 0 1 1 10 31L0 44Z',finished?'#f6ac25':'#f4c45b','#55341a',3)+
  circle(0,-8,36,finished?'#ffdf6c':'#ffebac','#fff5c5',3)+
  (job&&studyMarks[job.id]?materialMark(studyMarks[job.id]):book)+
  (finished?g('stroke-linejoin="round"',
   path('M6 18L13 11L20 18L35 0L43 6L21 33Z','#74d749','#234722',3)+
   path('M11 18L13 16L20 23L35 5','none','#efffa6',2.4)):'')+
  (timer?rect(4-w/2,15,w-8,32,ink,'#f7d989',2,14)+num(0,30,timer,24,'#fff'):''))
 const act=!job?'tech-list':finished?'tech-claim-'+job.id+'-'+job.level:null
 return {body,w,h:108,act,label:!job?'学问所研习':finished?'领取研究成果':'研究中 '+timer}
}
export function constructionClock(order:{left:number,time:number}){
 const progress=Math.round(100*Math.min(1,Math.max(0,1-order.left/order.time)))
 return art('construction-clock',
  rect(-64,-19,128,38,ink,'#e5c785',2,19)+
  circle(-45,0,18,'#427718','#141b22',2)+
  '<circle cx="-45" cy="0" r="15.5" fill="none" pathLength="100" stroke="#a1f738" stroke-width="4" transform="rotate(-90 -45 0)" stroke-dasharray="'+progress+' 100"/>'+
  path('M-51 9-42-3M-51-10-36 4','none','#1d3817',7)+
  path('M-51 9-42-3M-51-10-36 4','none',ivory,4)+num(16,0,timerLabel(order.left),25,'#fff'))
}
export function doorPlate(index:number,active:boolean){
 const trim=active?'#ffe584':'#d7b67b'
 return art('jail-number',
  rect(-17,-17,34,34,active?'#903b22':'#29374a',trim,2,4)+
  path('M-12-13H12M-12 13H12','none',trim,1)+num(0,0,index,23,ivory))
}
export function targetRibbon(name:string,dx:number,dy:number){
 const w=Math.min(332,Math.max(116,name.length*26+60))
 const angle=Math.round(Math.atan2(dy,dx)*180/Math.PI)
 return art('post-direction',rect(-w/2,-23,w,46,'#182731ef','#e4ba6b',2,23)+
  at(23-w/2,0,g('transform="rotate('+angle+')"',path('M-8-12 12 0-8 12-4 0Z','#ffcd53')))+
  txt(15,0,name,Math.min(25,(w-52)/name.length),'#fff'))
}
export function workMarker(name:string,ratio:number){
 const w=Math.max(150,Math.min(320,30+name.length*25))
 return art('work-progress',rect(-w/2,-30,w,58,'#15212eeb','#e7c385',2,12)+
  txt(0,-8,name,Math.min(25,(w-20)/name.length),'#fff')+
  rect(10-w/2,10,w-20,9,'#050c13','none',0,4)+
  rect(10-w/2,10,(w-20)*Math.max(0,Math.min(1,ratio)),9,'#a5e958','none',0,4))
}
