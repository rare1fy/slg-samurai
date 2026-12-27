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
function radialIcon(kind:string){
 if(kind==='escort')return path('M-11 4A8 8 0 1 1-11-12M11-4A8 8 0 1 1 11 12M-6-4L6 4','none','#ffe4a3',4.2)
 if(kind==='cloth')return path('M-12-9L-6-13L0-8L6-13L12-9L14 1L9 2L8 12H-8L-9 2L-14 1Z','#66a9b5','#182b33',2.6)+path('M-5-11L0-2L5-11','none','#f6e7c6',2.2)
 if(kind==='photo'||kind==='stamp')return path('M-13-4H13V12H-13Z','#d95238','#2a1a16',2.5)+path('M-7-4V-13H7V-4','none','#ffe4a3',4)+path('M-8 3H8','none','#fff3d1',2.8)
 if(kind==='water')return path('M0-16Q12-2 12 6A12 12 0 1 1-12 6Q-12-2 0-16Z','#73dfeb','#173c4a',2.8)+path('M-4 4A5 5 0 0 0 1 10','none','#e4ffff',2.4)
 if(kind==='jail')return path('M-13-13H13V13H-13ZM-5-13V13M5-13V13','none','#ffe3a8',3.4)
 if(kind==='court')return path('M-13-11H13V13H-13Z','#f5e6c4','#3d291d',2.5)+path('M-8-4H8M-8 2H8M-8 8H2','none','#783022',2.8)
 if(kind==='labor')return path('M-14 6L8-14L15-7L-7 13Z','#d6dce2','#242f3a',2.5)+path('M-16 12L-8 4','none','#c58344',5.5)
 if(kind==='key'||kind==='release')return circle(-7,0,7,'none','#ffd672',3.6)+path('M0 0H14M9 0V6M14 0V5','none','#ffd672',3.6)
 return path('M-11 11L9-9M-9-11L11 9','none','#ffe3a3',4.2)
}
// Sheriff Wars style 360-degree radial ring overhead progress badge (Filled Radial360)
export function workMarker(name:string,ratio:number,kind='work'){
 const pct=Math.max(0,Math.min(100,Math.round(ratio*100)))
 const done=ratio>=1,w=Math.max(106,Math.min(240,28+name.length*22))
 const arc=pct>0?'<circle cx="0" cy="0" r="32" fill="none" pathLength="100" stroke="'+(done?'#ffe870':'#a8f058')+
  '" stroke-width="8.5" stroke-linecap="round" transform="rotate(-90)" stroke-dasharray="'+pct+' 100"/>':''
 return art('work-progress',
  circle(0,0,42,'#101d2ae8',done?'#ffe88e':'#e7c385',3.4)+
  circle(0,0,32,'none','#08121b',8.5)+
  arc+
  radialIcon(kind)+
  rect(-w/2,44,w,34,'#12202ee8','#d9b677',2,10)+
  txt(0,61,name,Math.min(22,(w-18)/Math.max(1,name.length)),'#fff6df'))
}
// Compact Sheriff Wars CriminalProgressBadge for active jail / interrogation / labor prisoners.
// Pass ratio=null for static ambient inmates (no fake ticking ring, status icon only).
export function prisonerBadge(kind:'jail'|'court'|'labor',ratio:number|null,ready=false){
 const pct=ratio===null?0:Math.max(0,Math.min(100,Math.round(ratio*100)))
 const ringColor=ready?'#ffd95e':kind==='labor'?'#8ee862':kind==='court'?'#f6b25c':'#6ad3dc'
 const ring=ratio===null?'':
  circle(0,0,22,'none','#09131c',5.8)+
  (pct>0?'<circle cx="0" cy="0" r="22" fill="none" pathLength="100" stroke="'+ringColor+
   '" stroke-width="5.8" stroke-linecap="round" transform="rotate(-90)" stroke-dasharray="'+pct+' 100"/>':'')
 return art('prisoner-badge',
  path('M-8 25A28 28 0 1 1 8 25L0 35Z','#12202ee6',ready?'#ffe588':'#d9b677',2.6)+
  ring+
  g('transform="scale(.72)"',radialIcon(kind)))
}
