import {g,path,rect,circle} from '../art/preview/icons.mjs'
import {at,num,txt} from '../art/preview/woodcut.mjs'
import {badgeDialY,badgeImage,badgePlate} from './building-icons.ts'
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
type Yield='iron'|'wood'|'food'|'coin'|'star'
function tag(value:string,y:number,w:number,font:number,color='#fff7df'){
 return badgeImage('edict',0,y,w,34)+num(0,y-1,value,font,color)
}
export function storageBubble(resource:Yield,amount:number){
 const text=String(amount),size=Math.min(27,Math.floor(108/text.length))
 return art('production-bubble',badgePlate(92,true)+
  badgeImage(resource,0,-11,resource==='coin'||resource==='star'?48:57)+
  num(0,20,text,size,'#fff'))
}
export function campBubble(timer:string,full:boolean){
 return art('camp-bubble',badgePlate(112,full,-5)+badgeImage('chest',0,-21,69)+
  tag(timer,32,148,26,full?'#ffd978':'#fff7df'))
}
export function timerLabel(seconds:number,showHours=false){
 const t=Math.max(0,Math.ceil(seconds)),two=(v:number)=>String(v).padStart(2,'0')
 return (showHours||t>=3600?two(Math.floor(t/3600))+':':'')+two(Math.floor(t/60)%60)+':'+two(t%60)
}
const studyMarks:Partial<Record<number,Yield|'build'>>={1001:'build',2001:'food',2002:'wood',2003:'iron'}
// MDCollegeInfoTop + BuildingInfoTop: the academy's yellow tip shows a
// topic and timer while busy. No alliance help or speed items exist here.
export function studyTip(s:State,i:number){
 if(s.scene!=='city'||buildings[i]?.style!=='institute'||s.campaign.ready?.includes(i)||!researchStatus(s).total)return
 const job=currentJob(s),finished=job?.left===0
 const timer=job&&!finished?timerLabel(job.left):''
 const w=timer.length>5?134:104
 const topic=job&&studyMarks[job.id]||'book'
 const body=art('study-bubble',badgePlate(108,finished)+
  badgeImage(topic,0,timer?-14:-8,timer?60:66)+
  (finished?g('class="site-check"',badgeImage('check',23,13,46)):'')+
  (timer?tag(timer,30,w-4,24):''))
 const act=!job?'tech-list':finished?'tech-claim-'+job.id+'-'+job.level:null
 return {body,w,h:108,act,label:!job?'学问所研习':finished?'领取研究成果':'研究中 '+timer}
}
export function constructionClock(order:{left:number,time:number},bar=false,showHours=false){
 const progress=Math.round(100*Math.min(1,Math.max(0,1-order.left/order.time)))
 if(bar)return art('construction-clock',
  rect(-84,-17,168,34,'#181821ca','#342720',2,4)+
  rect(-83,-16,1.66*progress,32,'#289344','none',0,3)+
  num(0,0,timerLabel(order.left,showHours),25,'#fff'))
 return art('construction-clock',
  rect(-64,-19,128,38,ink,'#e5c785',2,19)+
  circle(-45,0,18,'#427718','#141b22',2)+
  '<circle cx="-45" cy="0" r="15.5" fill="none" pathLength="100" stroke="#a1f738" stroke-width="4" transform="rotate(-90 -45 0)" stroke-dasharray="'+progress+' 100"/>'+
  badgeImage('clock',-45,0,22)+num(16,0,timerLabel(order.left),25,'#fff'))
}
export function doorPlate(index:number,active:boolean){
 return art('jail-number',badgeImage(active?'seal':'door',0,0,39)+num(0,-1,index,23,ivory))
}
export function targetRibbon(name:string,dx:number,dy:number){
 const w=Math.min(332,Math.max(116,name.length*26+60))
 const angle=Math.round(Math.atan2(dy,dx)*180/Math.PI)
 return art('post-direction',badgeImage('edict',0,0,w,46)+
  at(24-w/2,0,g('transform="rotate('+angle+')" class="post-arrow"',badgeImage('next',0,0,44)))+
  txt(15,0,name,Math.min(25,(w-52)/name.length),'#fff'))
}
// Cost pads and status bubbles share the same hand-painted object set.
// Occupations without an original matching prop use a typeset seal.
const tasks={build:'build',water:'tools',escort:'ronin',photo:'stamp',stamp:'stamp',jail:'lock',court:'quest',reception:'ledger',
 labor:'tools',release:'stamp',key:'lock',lock:'lock',work:'ledger',expand:'build',recruit:'ronin',grille:'lock',questioning:'chat',
 healer:'doctor',sickbed:'clinic',scan:'search',warden:'chat',cell:'lock',blade:'blade'} as const
const seals={cloth:'衣',straw:'草靶',bandage:'绷带'} as const
export function taskArt(kind:string,size:number){
 const mark=seals[kind as keyof typeof seals]
 if(mark)return badgeImage('seal',0,0,size)+txt(0,-1,mark,size*(mark.length===1?.77:.44),ivory,'middle','print')
 return badgeImage(tasks[kind as keyof typeof tasks]||'ledger',0,0,size)
}
// Only the progress stroke is dynamic. A null ratio has no progress ring.
export function taskDial(kind:string,ratio:number|null,ready=false,scale=1){
 const pct=ratio===null?0:Math.round(100*Math.min(1,Math.max(0,ratio)))
 const ring=pct?'<circle r="26" fill="none" pathLength="100" stroke="'+(ready?'#de6e20':'#469052')+
  '" stroke-width="4" stroke-linecap="round" transform="rotate(-90)" stroke-dasharray="'+pct+' 100"/>':''
 // Keep the tip anchored. Centre both the stroke and symbol on the painted rim.
 // Square seals, boxy stamps and the long blade need clearance from the stroke at the corners.
 const size=61,icon=tasks[kind as keyof typeof tasks]
 const width=kind in seals?33:icon==='blade'?37:icon==='stamp'?38:icon==='build'?39:41
 return g('class="task-dial" transform="scale('+scale+')"',badgePlate(size)+
  at(0,badgeDialY(size),ring+taskArt(kind,width)))
}
// Sheriff Wars style 360-degree radial ring overhead progress badge (Filled Radial360)
export function workMarker(name:string,ratio:number,kind='work'){
 const w=Math.max(106,Math.min(240,28+name.length*22))
 return art('work-progress',
  taskDial(kind,ratio,ratio>=1,1.25)+
  badgeImage('edict',0,62,w,35)+
  txt(0,62,name,Math.min(22,(w-18)/Math.max(1,name.length)),'#fff6df'))
}
// Compact Sheriff Wars CriminalProgressBadge for active jail / interrogation / labor prisoners.
// Pass ratio=null for static ambient inmates (no fake ticking ring, status icon only).
export function prisonerBadge(kind:'jail'|'court'|'labor'|'reception',ratio:number|null,ready=false){
 return art('prisoner-badge',taskDial(kind,ratio,ready))
}
