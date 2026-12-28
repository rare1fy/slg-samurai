import {cabinet,cashDesk,needsCash,wardAdmission} from './station.ts'
import {stationFrame,fromStation} from './station-floor.ts'
import {buildings} from './campaign.ts'
import {guestTravel,guestX,interviewSeconds,rows} from './report-office.ts'
import {dojoRack,dojoPads,dojoSetTime,dojoPractice,dojoRackFill,dojoChangeAge,dojoChangeTime} from './dojo.ts'
import {prisonTarget,onPlot,availableCells} from './land'
import {pubQueues} from './retainer-pub.ts'
import {hasIncome,starReady} from './indoor-rewards.ts'
import {expeditionHud} from './expeditions.ts'
import {headline,escapeText} from './messages.ts'
import {pending,drills,ledger,donationCap} from './civic.ts'
import {canGive} from './services.ts'
import {white,navy,jade,paper,red,gold,txt,num,brush,at,shadow,label,badge,meter,mon,wash,jewel,ripple,scales,stamp,disc,tag} from '../art/preview/woodcut.mjs'
import {g,path,rect,circle,icon,defs,emblems} from '../art/preview/icons.mjs'
import './quest-book.css'
import {taskBanner} from './task-banner.ts'

import {current,halls,beats} from './land.ts'
import {pad,townName,cityHints,indoorHints,wingHints,effectsLayer,hand} from './feedback.js'
import {wingTask} from './wings.ts'
import {tariff} from './deposit.ts'
import {free, task, visible, power, targetPost, pickupAt, homeHandoff, collecting, harvestReady} from './game.ts'
import {festivalEntry,directedOffice} from './landRoute.ts'
import {badgeImage,hammerBubble,repairBubble,guideBubble,invitationBubble} from './building-icons.ts'
import {buildingSymbols} from './building-art.ts'
import './building-badges.css'
import {posts, lots, sites, keys, home} from './design.ts'
import {avatars} from './cast-art.ts'
const leader=avatars[141]

import {symbols,mark} from './shogun-icons.js'
import {researchStatus} from './research.ts'
import {fieldStatus} from './field-actions.ts'
import {guideDefs} from './guide-art.ts'
import {stage,topOffset,bottomOffset,midOffset} from './viewport.ts'

export function setup(){
 const root=document.getElementById('defs')
 const markup='<defs>'+guideDefs+buildingSymbols+defs+scales+emblems(leader)+symbols+
  '<clipPath id="lord-mask"><rect x="-50" y="-52" width="100" height="103" rx="12"/></clipPath>'+
  '<image id="lord-face" x="-61" y="-53" width="122" height="124" href="'+leader+'"/></defs>'
 // Browsers fetch SVG images even in unused definitions. Keep the offline
 // data URLs intact and attach external URLs on the first real <use>.
 if(!markup.includes('href="./assets/')||typeof MutationObserver==='undefined'){
  root.innerHTML=markup
  return
 }
 root.innerHTML=markup.replace(/(<image\b[^>]*?\s)href="(?=\.\/assets\/)/g,'$1data-src="')
 const pending=new Map()
 for(const image of root.querySelectorAll('image[data-src]')){
  const id=image.closest('[id]')?.id
  // Guides and payments can finish before a first-use fetch returns.
  // Give these small, shared images a head start, leaving the large sheets lazy.
  if(!id||id===root.id||/^(?:site-img-(?:door|speech|coin|iron|wood|food|seal|plate|next|down|floor|edict|clock|star|ready|check)|ui-cut-(?:price-.+|hand|icon-coin|paid|upgrade))$/.test(id)){
   image.setAttribute('href',image.dataset.src)
   image.removeAttribute('data-src')
   continue
  }
  if(!pending.has(id))pending.set(id,[])
  pending.get(id).push(image)
 }
 // The relief icons share a single nested image (#edo-items).
 const aliases=new Map()
 for(const use of root.querySelectorAll('symbol use[href^="#"]')){
  const id=use.getAttribute('href').slice(1)
  if(pending.has(id))aliases.set(use.closest('symbol').id,id)
 }
 function activate(use){
  const ref=use.getAttribute('href')
  if(!ref?.startsWith('#'))return
  const name=ref.slice(1),id=aliases.get(name)||name
  const images=pending.get(id)
  if(!images)return
  for(const image of images){
   image.setAttribute('href',image.dataset.src)
   image.removeAttribute('data-src')
  }
  pending.delete(id)
 }
 function scan(node){
  if(node.nodeType!==1)return
  if(node.localName==='use')activate(node)
  else if(node.childElementCount)node.querySelectorAll('use').forEach(activate)
 }
 const play=document.getElementById('play')
 const observer=new MutationObserver(changes=>{
  for(const change of changes){
   if(change.type==='attributes')activate(change.target)
   else change.addedNodes.forEach(scan)
  }
  if(!pending.size)observer.disconnect()
 })
 scan(play)
 if(pending.size)observer.observe(play,{subtree:true,childList:true,attributeFilter:['href']})
}
export function pict(name,size=68){
 return '<svg class="pict" viewBox="-50 -50 100 100" width="'+size+'" height="'+size+'">'+(mark(name,0,0,97)||icon(name,0,0,100))+'</svg>'
}
const fitSize=(s,w,max)=>Math.min(max,w/Math.max(1,Array.from(String(s)).reduce(
 (t,c)=>t+(/[\x00-\x7f]/.test(c)?.6:1),0)))
const hit=(link,w,h,name=link)=>g('class="tap" data-act="'+link+'" role="button" tabindex="0" aria-label="'+name+'"',rect(-w/2,-h/2,w,h,'transparent'))
const part=(key,x,y,body,w=100,h=100,label=key)=>at(x,y,body+hit(key,w,h,label))
const ink='#172433',cream='#fff6db'
const type=(x,y,t,size,c='#fff',anchor='middle')=>txt(x,y,t,size,c,anchor,'edo-type')
const dot=(x,y,n)=>n?at(x,y,circle(0,0,n===true?10:15,'#e23a24','#982619',2)+(n===true?'':type(0,-1,Math.min(99,n),20))):''
const lock=(x,y)=>at(x,y,path('M-7 -2V-7A7 7 0 011 -14Q7 -14 7 -7V-1','none',cream,4)+rect(-11,-3,22,16,cream,ink,1,4)+circle(0,4,3,ink))
function quest(s){
 const banner=taskBanner(s)
 if(!banner)return ''
 const stop=s.land?.prisonStop
 const row=(stop||[65,113].includes(current(s)?.id))&&s.scene==='room'?{...banner,text:prisonTarget(s,current(s)).title}:banner
 const claim=row.mode==='claim',done=row.mode==='done'
 const color=row.mode==='short'?'#ffb19c':done?'#94f47f':'white'
 const label=type(109,0,row.text,fitSize(row.text,335,26),color,'start')
 return at(0,1265,g('class="directive" data-duty="'+s.step+'" data-display="'+row.mode+'"',
   rect(-9,-37,507,74,'#111e2ccc','none',0,12)+mark('quest',55,-4,84)+label+
   (claim?mark('gift',464,0,54):done?path('M450 0L461 10 480 -12','none','#8cee78',7):path('M459 -12L471 0 459 12','none','#ffc552',8))+
   dot(91,-35,free(s)?pending(s)+Number(claim):claim)+at(52,0,hit('任务簿',104,104,'查看任务簿'))+at(303,0,hit(row.action,398,95,row.text))))
}
function corner(left,ico,name,link=name){
 const plate=left?'M0 0H169Q184 0 199 21V128H0Z':'M0 128V21Q15 0 30 0H199V128Z'
 return at(left?0:625,1336,path(plate,left?'#913631':'#345879')+
   path(left?'M0 0H169Q184 0 199 21':'M0 21Q15 0 30 0H199','none','#fff0cc70',3)+
   mark(ico,100,21,left?142:178,124)+type(100,97,name,38)+at(100,56,hit(link,198,144,name)))
}
const compact=(str,n=13)=>String(str||'').slice(0,n)
function bottom(s){
 const city=s.scene==='city',world=s.scene==='world'
 const rows=headline(s),unread=s.civic?.unread||0
 const chat=rect(0,1341,824,123+stage.safeBottom+12,'#101e2dec')+
  rows.map(([name,text],i)=>{
   const y=1441-(rows.length-i-1)*37,line=compact(text,16)
   return type(211,y,name,22,cream,'start')+type(270,y,escapeText(line),fitSize(line,335,23),'white','start')
  }).join('')+at(412,1400,hit('记录',425,120,'领地聊天'))+
  (unread?part('记录',601,1263,mark('chat',0,0,79)+dot(31,-30,unread),96,100,'未读消息'):'')
 return chat+corner(true,'hero','家臣','英雄')+corner(false,city?'world':'city',city?'世界':world?'领地':'回城',city?'world':'city')
}
// All status signals in this badge have a matching destination in the drawer.
const recruitStatus=new WeakMap()
function drawerBadge(s,demo){
 if(drills(s).some(d=>d.ready)||s.order?.left===0||s.campaign.ready?.length)return true
 const second=Math.floor(Date.now()/1000)
 let recent=recruitStatus.get(s)
 if(!recent||recent.second!==second){
  recent={second,ready:pubQueues(demo).some(q=>q.ready)}
  recruitStatus.set(s,recent)
 }
 return recent.ready
}
const roll=new WeakMap()
function displayedPower(s){
 const value=power(s)
 let r=roll.get(s)
 if(!r){r={from:value,to:value,shown:value,at:s.clock};roll.set(s,r)}
 if(r.to!==value){r.from=r.shown;r.to=value;r.at=s.clock}
 const t=Math.min(1,Math.max(0,s.clock-r.at)/.4)
 r.shown=Math.round(r.from+(r.to-r.from)*(1-(1-t)**3))
 return r.shown.toLocaleString('en-US')
}
const amount=n=>n>=10000?Math.floor(n/1000)/10+'万':Math.floor(n).toLocaleString('en-US')
function profile(s){
 const v=s.stock,interior=['prison','room','wing'].includes(s.scene)
 let out=part('头像',62,61,
  rect(-53,-55,106,109,'#27415a','#f3d699',3,14)+'<use href="#lord-face" clip-path="url(#lord-mask)"/>'+
  rect(-54,60,109,29,ink,'none',0,8)+rect(-52,62,105*Math.max(0,Math.min(1,s.energy/120)),25,'#609f3d','none',0,7)+
  path('M-54 56H-36L-46 71H-35L-60 96 -54 79H-63Z','#ffd349','#78541d',1.6)+type(6,74,Math.floor(s.energy)+'/120',20),117,136)
 for(const [name,key,x,y,val] of [
  ['稻米','food',202,31,amount(v.food)],['木材','wood',370,31,amount(v.wood)],['铁砂','iron',538,31,amount(v.iron)],
  ...(interior?[['铜钱','coin',202,81,Math.floor(v.coin).toLocaleString('en-US')]]:[['战力','sword',202,81,displayedPower(s)],['勾玉','gem',728,53,amount(v.jade)]])
 ]){
  const jewel=key==='gem',w=jewel?174:155
  const bar=jewel?rect(-87,-42,174,85,'#f2a332','#ffe4a3',3,11)+mark('gem',-50,-6,58)+type(23,14,val,fitSize(val,111,28)):
   rect(-77,-20,155,40,'#111e2cd9','none',0,8)+(mark(key,-57,0,46)||icon(key,-57,0,43))+type(18,0,val,fitSize(val,108,24))
  out+=g('data-rss="'+key+'" aria-label="'+name+' '+val+'"',part(key==='sword'?'战力':'背包',x,y,bar,w,jewel?92:48,name))
 }
 return out
}
function queue(id,ico,y,status,alert=false){
 const locked=status===null
 return part(id,58,y,rect(-44,-42,88,84,'#132332ce','#d8d6c176',1.6,11)+
  mark(ico,0,-10,75,70)+(locked?lock(26,27):type(0,30,status,23))+dot(38,-34,alert),100,101,id+(locked?' 未解锁':' '+status))
}
function event(ico,key,x,y,alert=false){
 return part(key,x,y,circle(0,-5,37,'#342818ad','#edc175',2.8)+mark(ico,0,-9,85,80)+type(0,34,key,24)+dot(38,-36,alert),106,106)
}
function right(ico,key,y,n=false){
 return part(key,759,y,rect(-49,-32,98,79,'#345675f2','#92b2ca',2,11)+(mark(ico,0,-21,73,62)||icon(ico,0,-21,67))+type(0,29,key,24)+dot(42,-35,n),110,101)
}
// The small utility column is monochrome, distinct from events and inventory.
function shortcutIcon(key){
 const shapes={
  chest:'M-26-7Q-26-20-14-20H14Q26-20 26-7V-2H7V-6H-7V-2H-26ZM-25 2H-7V10H7V2H25V19H-25ZM-3-3H3V7H-3ZM-19-17V-6H-15V-17ZM15-17V-6H19V-17Z',
  daily:'M-24 20V-1L-29-1L-18-14V-19H-7L0-28L9-19H18V-13L29-1H24V20H9V5Q0-6-9 5V20ZM-15-11H-9V-4H-15ZM9-11H15V-4H9Z',
  trade:'M-28-21Q-29-25-24-25H21Q25-25 25-21L21-4H26V3H19A22 22 0 0 0-19 3H-25V-4H-22ZM-18-17L-16-9H14L16-17ZM0-6A17 17 0 1 0 .01-6ZM-2-1V7L-10 2Q-7-1-2-1ZM2-1V7L10 2Q7-1 2-1ZM-11 6L-4 11 -11 16Q-14 11-11 6ZM11 6L4 11 11 16Q14 11 11 6ZM-2 23V15L-10 20Q-7 23-2 23ZM2 23V15L10 20Q7 23 2 23Z',
  secret:'M-22-24H19V22H-22L-18 16V-17ZM-12-7H-4C-4-15 8-14 5-8C4-5-5-5-5 5H3C3 0 13-2 13-10C13-24-12-23-12-7ZM-5 10V17H3V10Z',
  radar:'M-29-6Q-8-13 0-26Q7-14 29-6L25-2H17V7H22V13H16L22 26H13L9 15H-9L-13 26H-22L-16 13H-22V7H-17V-2H-25ZM-11-2V7H-3V-2ZM3-2V7H11V-2Z',
  tools:'M-26 20L-2-5 -10-13 -16-10 -24-17Q-13-29-3-23L22-5 12 5 6 1 -17 28Z',
  goto:'M-28 14L-17 9 0 16 18 8 28 14 0 26ZM-22-2H-12Q-5-32 21-18Q5-19 2-2H11L-6 13Z',
  search:'M-5 10A20 20 0 1 1 2 16L-16 30 -25 21ZM-4-3A12 12 0 1 0 20-3A12 12 0 1 0-4-3'
 }
 return shapes[key]?'<path d="'+shapes[key]+'" fill-rule="evenodd" fill="#f3f4f5"/>':''
}
function quick(act,ico,y,n=false,locked=false){
 return part(act,56,y,circle(0,0,39,'#0c1a29b5','#f7f0df85',2.6)+
  (shortcutIcon(ico)||mark(ico,0,0,55,54)||icon(ico,0,0,58))+(locked?lock(28,23):dot(32,-31,n)),94,88,act==='瞭望'?'烽火楼瞭望':act)
}
export function hud(s,demo,resourcesOnly=false){
 const gates=visible(s),city=s.scene==='city',world=s.scene==='world',prison=s.scene==='prison'
 const dyTop=topOffset(),dyBot=bottomOffset(),dyMid=midOffset()
 const shift=(dy,body)=>dy&&body?at(0,dy,body):body
 let top=profile(s),mid='',bot=''
 if(resourcesOnly)return shift(dyTop,top)
 if(s.scene==='wing')return shift(dyTop,top)+shift(dyBot,quest(s)+corner(false,'city','主城','city'))
 if(s.scene==='room'&&(current(s)||s.land?.hall==='clinic')){
  top+=at(412,192,wash(-166,-29,332,58)+mon(-121,0,35)+txt(0,0,halls[s.land.hall],32,white,'middle','print')+mon(121,0,35))
  return shift(dyTop,top)+shift(dyBot,wardAdmission(s)?'':quest(s)+(s.land.hall==='blackwall'?'':corner(false,'city','主城','city')))
 }
 if(demo)top+=at(506,81,rect(-46,-16,92,32,'#192937bd','none',0,6)+type(0,0,'演示',21))
 if(gates.bottom){
  bot+=bottom(s)
  const drawerY=Math.round((465+dyTop+764+dyBot)/2)
  mid+=part('队列抽屉',14,drawerY,path('M-15 -61L23 -44V44L-15 61Z','#223d59dd','#bbd2df',3)+path('M-8 -18L10 0 -8 18Z',cream)+dot(17,-45,drawerBadge(s,demo)),61,133)
  if(city){
   const tech=researchStatus(s)
   top+=part('身份',58,211,mark('fan',0,-11,102,72)+type(0,29,'奉行',23))+
    queue('建造队列','build',316,s.order?'1/1':'0/1',s.order?.left===0||!!s.campaign.ready?.length)
   if(tech.total||demo||s.campaign.cleared>=10)top+=queue('研究','research',423,tech.total?tech.busy+'/'+tech.total:null,tech.red)
  }
  if(world)top+=expeditionHud(s)
  if(prison){
   top+=quick('轮值','quest',252)
   bot+=quick('挂机收益','chest',1069,hasIncome(s))+quick('令','goto',1161)
   if(!s.land)bot+=right('star','评星',956,starReady(s))
  }else{
   const fields=fieldStatus(s)
   const list=[['每日必做','daily',pending(s)>0||drills(s).some(q=>q.ready)],['马车贸易','trade',fields.trade],['秘密行动','secret',fields.secret]]
   if(fields.tower||demo||s.campaign.cleared>=2)list.push(['瞭望','radar',fields.radar,!fields.tower])
   list.push(city?['建造','tools',s.order?.left===0||!!s.campaign.ready?.length]:['搜索','search'])
   list.forEach(([act,ico,n,locked],i)=>{bot+=quick(act,ico,1171-(list.length-1-i)*92,n,locked)})
  }
  if(gates.events){
   if(!s.gift)top+=event('gift','首礼',631,169,true)
   top+=event('lantern','祭典',753,169,!s.festival&&s.stock.food>=20)
  }
  const y=gates.events?285:169
  top+=event('wanted','缉捕',631,y)+event('siege','攻城',753,y)
  if(gates.social)bot+=right('alliance','同盟',1059,canGive(s)&&ledger(s).donations<donationCap&&s.stock.coin>=10&&s.stock.wood>=10)+right('mail','邮件',1162,!s.read&&(s.civic?.mail||true))
  bot+=right('bag','背包',1265,!!s.civic?.unseen?.length)
 }else if(gates.town){
  if(!city){
   bot+=corner(false,'city','主城','city')
   if(!s.dialogue&&task(s).scene==='city')bot+=at(745,1345,hand(true,745))
  }
  if(city&&gates.bag)bot+=right('bag','背包',1265)
 }
 bot+=quest(s)
 if(s.step===2||s.step===3)bot+=at(466,1256,hand())
 return shift(dyTop,top)+mid+shift(dyBot,bot)
}
function pin(x,y,key,body,w=166,h=89,name=key){
 return at(Math.round(x),Math.round(y),body+hit(key,w,h,name))
}
import {constructionClock,levelPlate,storageBubble,targetRibbon,workMarker,prisonerBadge,taskArt,taskDial} from './scene-tags.ts'
import {roomNumbers,prisonerBadges} from './feedback.js'
const chevron=(x,y)=>at(x,y,g('class="bounce post-arrow"',badgeImage('down',0,0,54)))
const limit=(a,b,c)=>Math.max(b,Math.min(c,a))
// A single hearing clock drives the Sheriff Wars radial progress badge above
// the defendant plus crisp compact speaker indicators without duplicate bars.
function testimony(view,t){
 const {heads,progress,speaker}=view.hearing
 if(progress===null)return ''
 const bubbles=heads.map(({x,y,z},j)=>{
  const [u,v]=view.project([x,z],y+(j?.58:.685))
  const live=speaker===j+1
  const tone=j?'#8e382a':'#18534f'
  let speech=badgeImage('speech',0,-44,164,76)
  speech+=txt(-20,-52,j?'供述':'问话',29,tone,'middle','print')
  for(let n=0;n<3;n++){
   const wave=live?Math.max(0,Math.sin(t*13-n*1.4)):0
   speech+=circle(24+n*15,-50-wave*5,4.4+wave,tone)
  }
  const ringBadge=j?at(0,-122,prisonerBadge('court',progress,progress>=1)):''
  return at(Math.round(u),Math.round(v),g('class="court-bubble" data-speaking="'+live+'" opacity="'+(live?1:.84)+'"',speech+ringBadge))
 })
 return g('role="progressbar" aria-label="审讯进度" aria-valuenow="'+Math.round(progress*100)+'" pointer-events="none"',bubbles.join(''))
}
function dotted(points,p){
 return '<path d="'+points.map((q,i)=>(i?'L':'M')+p(q,.15).join(' ')).join(' ')+'" stroke="#fff9e9" stroke-linecap="round" stroke-width="7" stroke-dasharray="1 18" opacity=".9" fill="none"/>'
}
// The rack and the receiving blade remain separate progress targets.
function dojoHints(s,p,b,charge){
 const carrying=!!s.land.weights,active=b?.id===113
 if(dojoChangeAge(s)<dojoChangeTime)return ''
 const [x,y]=p(dojoRack,.13),[u,v]=p([dojoPads[0][0]-1.48,dojoPads[0][1]-.99],1.79)
 const progress=limit(carrying?(s.workTime-dojoSetTime)/dojoPractice:s.workTime/dojoRackFill,0,1)
 let out=''
 if(!carrying&&(!active||s.workTime<dojoRackFill)){
  const frame=badgeImage('floor',0,0,100,74)
  const fill=active&&progress?rect(-45,34-68*progress,90,68*progress,'#44bc35','none',0,6):''
  out+=at(x,y,g('data-dojo="rack" role="progressbar" aria-label="取三卷草靶" aria-valuenow="'+Math.round(progress*100)+'"',fill+frame+taskArt('straw',56)))
  if(active)out+=pin(x,y,'令','',104,90,b.title)
 }
 const fill=carrying?progress:0
 out+=at(u,v,g('data-dojo="target" role="progressbar" aria-label="捕吏试斩" aria-valuenow="'+Math.round(fill*100)+'"',
  taskDial('blade',fill,fill===1,1.1)))
 return out+(active&&carrying?pin(...p(dojoPads[0],.13),'令','',105,90,b.title):'')
}
function dressingGauge(x,y,progress,ground){
 const fill=limit(progress,0,1)
 const attrs='role="progressbar" aria-valuenow="'+Math.round(fill*100)+'"'
 if(ground){
  return at(x,y,g('data-care="supply" aria-label="取绷带" '+attrs,
   (fill?rect(-46,33-66*fill,92,66*fill,'#4dc425','none',0,6):'')+
   badgeImage('floor',0,0,100,74)+taskArt('bandage',54)))
 }
 return at(x,y,g('data-care="patient" aria-label="包扎" '+attrs,taskDial('bandage',fill,fill===1,1.15)))
}
function clinicHints(s,p,charge){
 const l=s.land,b=current(s),age=s.clock-(l.clinicAt??-2)
 const attending=l.done.includes(66)
 if(b?.id===103||b?.id===356){
  const target=p([-4.62,2.15],2.54)
  return (age>=1.38?dressingGauge(...target,b.id===356?charge:0,false):'')+(b.id===103?dressingGauge(...p(cabinet,.18),charge,true):'')
 }
 const self=b?.id===65
 const u=attending&&age>=5.4?age-6:age
 let out=''
 if(self&&!l.bandage||b?.id===66||attending&&age<2.4)out+=dressingGauge(...p(cabinet,.18),self?charge:attending?(age-1.69)/.71:0,true)
 const waiting=attending?l.wounded&&age<11.4&&(age<5.4||age>=6.78):age>=(b?.id===66?3.54:1.38)
 if(waiting&&!l.done.includes(105)){
  const prog=attending?(u-3.6)/1.8:self&&l.bandage?charge:0
  out+=dressingGauge(...p([-4.62,2.15],2.54),prog,false)
 }
 return out
}
export function markers(s,view,charge,namesVisible=0){
 const q=task(s),p=(a,h=0)=>view.project(a,h)
 const topY=topOffset(),botY=stage.h-stage.safeBottom,midY=midOffset()
 let out=''
 if(s.scene==='prison'){
  if(view.hearing?.mix>0)return testimony(view,s.clock)
  if(s.approach?.time>=1.5){
   const u=s.clock%1.5/1.5
   out+=g('pointer-events="none" opacity="'+Math.sin(Math.PI*u)+'"',at(399+26*u,986+midY-102*u,g('transform="scale(.7)"',hand(false))))
  }
  const k=targetPost(s)
  out+=roomNumbers(s,view,k)
  out+=prisonerBadges(s,view)
  if(k){
   const [x,y]=p(posts[k].gate)
   const cost=tariff(s),side=free(s)?124:12
   const margin=cost?85:47
   const outside=y>botY-274-margin||y<topY+137+margin||x<side+margin||x>824-side-margin
   out+=indoorHints(s,view,k,charge,pin,outside)
   if(k==='claim'&&current(s)?.id===110){
    out+=pin(x,y,'令','',186,75,posts[k].name)
   }else if(s.step!==15&&outside){
    const name=posts[k].name,w=60+name.length*26,edge=side+w/2
    const u=limit(x,edge,824-edge),v=limit(y,topY+240,botY-390)
    out+=pin(u,v,'令',targetRibbon(name,x-u,y-v),w+12,98,name)
   }else if(s.step!==15&&cost)out+=pin(x,y,'令','',148,124,posts[k].name)
   else if(s.step!==15&&!charge)out+=pin(x,y-48,'令',chevron(0,-15),117,134,posts[k].name)
  }
 }else if(s.scene==='room'){
  const base=current(s)
  if(s.land.hall!=='blackwall'&&!onPlot(s)){
   const common={project:(a,h)=>view.stationProject(a,h),inmateHeads:view.inmateHeads,inmateProgress:view.inmateProgress}
   out+=roomNumbers(s,common,null)+prisonerBadges(s,common)
  }
  const b=base&&{...base,...prisonTarget(s,base)}
  if(s.land.hall==='dojo'&&[113,117].includes(base?.id))return out+dojoHints(s,p,b,charge)+effectsLayer(s,view)
  if(s.land.hall==='clinic'&&(b?.before==='recover'||b?.id===106))return out+effectsLayer(s,view)
  if(s.land.hall==='clinic'&&b?.hall!=='clinic')return out+clinicHints(s,p,charge)+effectsLayer(s,view)
  if(b?.hall===s.land?.hall&&b?.at){
   if(b.hall==='blackwall'&&b.actor===166){
    // Come through the security gate before turning right along the cells.
    if(s.workTime||b.transfer==='warden')return out
    const stop=s.land.prisonStop||b.transfer
    const bend=stop==='cell'&&s.wingPos[1]>-11.18
    out+=dotted(bend?[s.wingPos,[0,-12.8],b.at]:[s.wingPos,b.at],p)
    const [x,y]=p(b.at,.13)
    if(x<38||x>786||y<topY+212||y>botY-279)return out
    return out+pin(x,y,'令',taskDial(stop,null,false,1.2),108,108,b.title)
   }
   if(onPlot(s))out+=roomNumbers(s,view,null)+prisonerBadges(s,view)
   if(b.hall!=='blackwall'&&needsCash(s,b)){
    const to=fromStation(cashDesk,stationFrame(s))
    const [dx,dy]=p(to,.55),cx=limit(dx,167,657),cy=limit(dy,topY+306,botY-375)
    const tag=s.land.deskCoin?'放行桌收钱':'等看守交钱'
    if(dx!==cx||dy!==cy)out+=at(cx,cy,targetRibbon(tag,dx-cx,dy-cy))
    return out+pad(s,view,b.at,b.cost)+effectsLayer(s,view)
   }
   if(b.hall==='office'&&b.id>=59&&b.id<=62){
    // Progress moves with the guest, leaving the writing surface clear.
    const gauge=(i,progress)=>{
     const [cx,cy]=p([guestX,rows[i]],2.83)
     return at(cx,cy,g('data-reception="'+i+'" transform="scale(1.18)" pointer-events="none"',prisonerBadge('reception',progress,progress>=1)))
    }
    if(b.id===60&&charge>0){
     const [cx,cy]=p(b.at,2.97)
     return out+at(cx,cy,g('data-reception="lord" transform="scale(1.18)" pointer-events="none"',prisonerBadge('reception',charge,false)))+effectsLayer(s,view)
    }
    if(b.id===62){
     const began=s.land.clerkAt?.[0]
     const elapsed=began==null?Infinity:s.clock-began-guestTravel[0]
     if(elapsed>=0)out+=gauge(0,Math.min(1,elapsed/interviewSeconds))
    }
    if(b.id===60){
     const [x,y]=p(b.at,.13)
     if(x<85||x>739||y<topY+292||y>botY-348){
      const edge=Math.min(181,46+b.title.length*13)
      const left=limit(x,edge,824-edge),top=limit(y,topY+322,botY-380)
      return out+pin(left,top,'令',targetRibbon(b.title,x-left,y-top),2*edge,98,b.title)+effectsLayer(s,view)
     }
     return out+pin(x,y,'令','',110,110,b.title)+effectsLayer(s,view)
    }
   }else if(b.hall==='blackwall'&&!charge){
    const stop=s.land.prisonStop||b.transfer
    const bend=stop==='cell'&&s.wingPos[1]>-11.18
    out+=dotted(bend?[s.wingPos,[0,-12.8],b.at]:[s.wingPos,b.at],p)
   }
   if(b.hall==='clinic'&&[65,103,356].includes(b.id)){
    const [x,y]=p(b.at,.13)
    if(x<85||x>739||y<topY+292||y>botY-348){
     const edge=Math.min(181,46+b.title.length*13)
     const left=limit(x,edge,824-edge),top=limit(y,topY+322,botY-380)
     out+=pin(left,top,'令',targetRibbon(b.title,x-left,y-top),2*edge,98,b.title)
    }
    return out+clinicHints(s,p,charge)+effectsLayer(s,view)
   }
   if(b.hall==='clinic'&&b.id===66)out+=clinicHints(s,p,charge)
   if(b.id===94){
    for(const cell of availableCells(s)){
     if(cell.at!==b.at)out+=pad({...s,deposit:undefined},view,cell.at,cell.cost)
    }
   }
   if(b.id===45){
    for(const next of beats.slice(s.land.cursor+1,s.land.cursor+3)){
     if(next.id===b.id)out+=pad({...s,deposit:undefined},view,next.at,next.cost)
    }
   }
   const [x,y]=p(b.at,.13),[u,v]=p(s.wingPos,3)
   const tx=limit(x,134,690)
   const nearRow=b.hall==='west'&&y>=topY+255&&y<=botY-295
   if(x<85||x>739||!nearRow&&(y<topY+292||y>botY-348)){
    const edge=Math.min(181,46+b.title.length*13)
    const left=limit(x,edge,824-edge),top=limit(y,topY+322,botY-380)
    out+=pin(left,top,'令',targetRibbon(b.title,x-left,y-top),2*edge,98,b.title)
   }else if(b.cost){
    out+=pad(s,view,b.at,b.cost)+pin(x,y,'令','',161,126,b.title)
   }else{
    if(!charge||b.hall!=='blackwall')out+=at(x,y,g('transform="scale(1 .7)"',circle(0,0,51,'#ffa61f62','#ffd66d',5)+circle(0,0,46,'none','#fff3c2',2)))
    if(charge>0){
     const stop=s.land.prisonStop||b.transfer
     const kind=b.hall==='blackwall'?(stop==='scan'?'scan':stop==='warden'?'warden':'lock'):'work'
     out+=at(u,v,workMarker(b.title+'  '+Math.max(0,Math.ceil((b.seconds||1)*(1-charge)))+'s',charge,kind))
    }else out+=pin(tx,limit(y-(b.at[1]===0?213:111),topY+274,botY-364),'令',
     rect(-130,-23,260,46,'#172432ef','#dfbc7b',2,23)+txt(0,0,b.title,Math.min(25,227/b.title.length),'#fff')+chevron(0,48),260,75,b.title)
   }
  }
 }else if(s.scene==='wing')out+=wingHints(s,view,pin,charge)
 else if(s.scene==='city'){
  const b=current(s)
  const ready=s.order?.left===0?s.order.lot:null
  const taken=[]
  for(const k of keys(lots)){
   if(k==='prison'||ready===k||homeHandoff(s))continue
   if(!free(s)&&q.where!==k)continue
   const [x,y]=p(lots[k].at),lv=s.levels[k],target=b?b.lot===k:q.where===k,building=s.order?.lot===k
   if(x<0||x>824||y<topY+90||y>botY-264)continue
   if(q.action==='defend'){
    out+=pin(limit(x,86,738),Math.max(topY+210,y-151),'开战',guideBubble('sword')+hand(true,x,'attack'),152,154,'迎击')
    continue
   }
   if(target&&b?.kind==='second'&&!building){
    const u=limit(x,86,738),v=Math.max(topY+210,y-144)
    out+=pin(u,v,'staff-'+k,guideBubble('ronin')+hand(true,u),151,154,b.title)
    taken.push([u,v,151,154])
    continue
   }
   if(k==='farm'&&!building&&(s.step===33||s.step===35)){
    const build=s.step===33
    const icon=build?repairBubble:guideBubble('ronin')
    out+=pin(limit(x,86,738),Math.max(topY+210,y-144),build?'建造-farm':'staff-farm',
      icon+hand(true,x),151,154,build?'修复稻田':'派遣农夫')
    continue
   }
   if(collecting(s)){
    if(s.stockpile[k]>=1&&(harvestReady(s)||k==='farm'&&s.step===36&&s.produceAt===undefined&&s.stockpile.farm>=1000))
     out+=pin(limit(x,90,734),Math.max(topY+210,y-147),'collect-'+k,
      storageBubble(k==='farm'?'food':'wood',Math.floor(s.stockpile[k]))+(harvestReady(s)?hand(true,x,'harvest'):''),158,148,'收取'+(k==='farm'?'稻米':'木材'))
    continue
   }
   const tagY=y+Math.min(107,96/view.zoom),name=lots[k].name
   const tagWidth=namesVisible?name.length*25+68:58
   // Preserve a model hit target independently of temporary text and bubbles.
   const tower=k==='castle',towerWidth=Math.min(274,250/view.zoom)
   if(building){
    const timed=tower&&b?.id===117
    const tx=limit(x,85,739),ty=limit(y+(timed?-62:24),topY+196,botY-336)
    const clock=constructionClock(s.order,timed,timed)
    out+=tower?pin(x,y-114,'l-'+k,at(tx-x,ty-y+114,clock),towerWidth,360,name+'施工中'):
     pin(tx,ty,'l-'+k,clock,170,104,name+'施工中')
    taken.push([tx,ty,170,104])
    continue
   }
   out+=tower?pin(x,y-114,'l-'+k,'',towerWidth,360,name):pin(x,y-35,'l-'+k,'',184,151,name)
   taken.push([x,y-35,184,151])
   if(tagY<botY-290&&tagY>topY+169&&x>tagWidth/2+8&&x<816-tagWidth/2){
    if(namesVisible)out+=pin(x,tagY,'l-'+k,townName(name,lv,namesVisible),tagWidth,62,name)
    else if(lv&&free(s))out+=at(Math.round(x),Math.round(tagY),levelPlate(lv))
    if(namesVisible||lv) taken.push([x,tagY,tagWidth,62])
   }
   if(target&&tower&&b?.id===57)out+=at(x,y,hand(true,x,'site'))
   else if(target&&(!tower||b?.id!==117))out+=at(x,y-102,chevron(0,0)+hand(true,x))
   if((k==='farm'||k==='mill')&&s.stockpile[k]>=1){
    const top=y-(target?222:152)
    if(top>topY+179&&x>53&&x<771){
     out+=pin(x,top,'collect-'+k,storageBubble(k==='farm'?'food':'wood',Math.floor(s.stockpile[k])),106,106,'收取'+(k==='farm'?'稻米':'木材'))
     taken.push([x,top,106,106])
    }
   }
  }
  const officePrompt=directedOffice(b)
  if(free(s)&&!homeHandoff(s)&&!officePrompt&&!s.campaign.moving&&s.levels.castle&&ready!=='castle'){
   // The star belongs to the tower, even when construction is running.
   // Only one live entry: a directed story bubble replaces the regular one.
   const [cx,cy]=p(lots.castle.at)
   const x=cx+Math.min(203,185/view.zoom),y=cy-Math.min(117,106/view.zoom)
   if(x>47&&x<777&&y>topY+159&&y<botY-282){
    out+=pin(x,y,'prison',guideBubble('office'),102,112,'进入奉行所')
    taken.push([x,y,102,112])
   }
  }
  out+=cityHints(s,view,pin,namesVisible,taken)
  if(s.land?.done.includes(111)&&!s.campaign.moving){
   const [x,y]=p(buildings[10].at,2.2)
   if(x>30&&x<794&&y>topY+212&&y<botY-244)
    out+=pin(limit(x,95,729),y,'马场比试',rect(-81,-31,162,62,'#204639','#f4be62',4,29)+txt(0,0,'马场比试',27,'#ffefbf'),170,100,'马场比试')
  }
  if(officePrompt){
   const [x,y]=p(lots.prison.at,3)
   out+=pin(limit(x,90,734),limit(y-72,topY+210,botY-280),'令',guideBubble(b.id===93?'build':'office')+hand(true,x),160,158,b.title)
  }
  if(b?.kind==='summon'){
   const [x,y]=p(b.at,0)
   if(x>15&&x<809&&y>topY+220&&y<botY-204)
    out+=pin(limit(x,90,734),y-93,'令',invitationBubble+at(0,51,hand(true,x)),164,208,b.title)
  }else if(festivalEntry(b)){
   const [x,y]=p(b.at,2)
   if(x>15&&x<809&&y>topY+220&&y<botY-204)out+=pin(limit(x,90,734),y-86,'令',guideBubble('ticket')+hand(true,x),154,146,b.title)
  }else if(b?.at&&b.title!=='重燃烽火'&&b.index!==2&&b.scene!=='rescue'&&!b.post&&!b.hall&&!s.campaign.moving&&!s.order&&!['upgrade','build','assign','camp','second','battle','flag'].includes(b.kind)){
   const [x,y]=p(b.at,2)
   if(x>15&&x<809&&y>topY+220&&y<botY-204)out+=pin(limit(x,218,606),y-86,'令',wash(-122,-24,244,48,red)+txt(0,0,b.title,Math.min(24,226/b.title.length))+chevron(0,41),244,72)
  }
  if(ready&&s.step!==33&&s.step!==37){
   const [x,y]=p(lots[ready].at),lift=ready==='castle'?353:185
   const top=y-Math.min(490,lift/view.zoom)
   if(x>0&&x<824&&y>topY+100&&top<botY-269)
    out+=pin(limit(x,69,755),Math.max(topY+210,top),'finish-'+ready,hammerBubble,134,136,'确认'+lots[ready].name+'完工')
  }
 }else{
  for(const k of [...keys(sites),'home']){
   const base=k==='home',site=sites[k]
   const [x,y]=p(base?home:site.at)
   const label=tag(0,0,base?'赤松城':site.name,base?s.levels.castle:site.level,base||s.owned.includes(k)?'#347569':k==='fort'?'#be4327':'#a56322')
   out+=pin(x,y+(base?114:74),'s-'+k,label+(!s.march&&q.where===k?chevron(0,-64):''),170,97)
  }
 }
 return out+effectsLayer(s,view)
}
