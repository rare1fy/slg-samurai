import {white,navy,jade,paper,red,gold,txt,num,brush,at,shadow,label,badge,meter,mon,wash,jewel,ripple,scales,stamp,disc,tag} from '../art/preview/woodcut.mjs'
import {g,path,rect,circle,icon,defs,emblems} from '../art/preview/icons.mjs'
import './quest-book.css'
import {taskBanner} from './task-banner.ts'

import {current,halls} from './land.ts'
import {cargoSymbols,pad,cityHints,indoorHints,wingHints,effectsLayer,hand} from './feedback.js'
import {wingTask} from './wings.ts'
import {tariff} from './deposit.ts'
import {free, task, visible, power, targetPost, pickupAt, homeHandoff, collecting, harvestReady} from './game.ts'
import {hammerBubble,guideBubble} from './building-icons.ts'
import {posts, lots, sites, keys, home} from './design.ts'
import {avatars} from './cast-art.ts'
const leader=avatars[141]

import {symbols,mark} from './shogun-icons.js'
import {researchStatus} from './research.ts'
import {fieldStatus} from './field-actions.ts'

export function setup(){
 document.getElementById('defs').innerHTML='<defs>'+defs+scales+cargoSymbols+emblems(leader)+symbols+
  '<clipPath id="lord-mask"><rect x="-50" y="-52" width="100" height="103" rx="12"/></clipPath>'+
  '<image id="lord-face" x="-61" y="-53" width="122" height="124" href="'+leader+'"/></defs>'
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
 const row=taskBanner(s)
 if(!row)return ''
 const claim=row.mode==='claim',done=row.mode==='done'
 const color=row.mode==='short'?'#ffb19c':done?'#94f47f':'white'
 const label=type(109,0,row.text,fitSize(row.text,335,26),color,'start')
 return at(0,1265,g('class="directive" data-duty="'+s.step+'" data-display="'+row.mode+'"',
   rect(-9,-37,507,74,'#111e2ccc','none',0,12)+mark('quest',55,-4,84)+label+
   (claim?mark('gift',464,0,54):done?path('M450 0L461 10 480 -12','none','#8cee78',7):path('M459 -12L471 0 459 12','none','#ffc552',8))+
   dot(91,-35,claim)+at(52,0,hit('任务簿',104,104,'查看任务簿'))+at(303,0,hit(row.action,398,95,row.text))))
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
 const log=(name,msg,y)=>type(218,y,name,24,cream,'start')+type(284,y,compact(msg),fitSize(compact(msg),320,24),'white','start')
 const chat=rect(0,1341,824,123,'#101e2dec')+log('家臣',s.log[0],1375)+
  log('军报',s.march?'行军至'+sites[s.march.site].name:task(s).title,1424)+at(412,1400,hit('记录',425,120))+
  (!s.read?part('记录',601,1263,mark('chat',0,0,79)+dot(31,-30,true),96,100,'未读消息'):'')
 return chat+corner(true,'hero','家臣','英雄')+corner(false,city?'world':'city',city?'世界':world?'领地':'回城',city?'world':'city')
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
  ['战力','sword',202,81,displayedPower(s)],interior?['铜钱','coin',370,81,amount(v.coin)]:['勾玉','gem',728,53,amount(v.jade)]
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
  (shortcutIcon(ico)||mark(ico,0,0,55,54)||icon(ico,0,0,58))+(locked?lock(28,23):dot(32,-31,n)),94,88,act==='雷达'?'雷达（烽火楼）':act)
}
export function hud(s,demo,resourcesOnly=false){
 const gates=visible(s),city=s.scene==='city',world=s.scene==='world',prison=s.scene==='prison'
 let h=profile(s)
 if(resourcesOnly)return h
 if(s.scene==='wing')return h+quest(s)+corner(false,'city','主城','city')
 if(s.scene==='room'&&current(s)){
  return h+quest(s)+corner(false,'city','主城','city')+
   at(412,192,wash(-166,-29,332,58)+mon(-121,0,35)+txt(0,0,halls[s.land.hall],32,white,'middle','print')+mon(121,0,35))
 }
 if(demo)h+=at(506,81,rect(-46,-16,92,32,'#192937bd','none',0,6)+type(0,0,'演示',21))
 if(gates.bottom){
  h+=bottom(s)+part('队列抽屉',14,611,path('M-15 -61L23 -44V44L-15 61Z','#223d59dd','#bbd2df',3)+path('M-8 -18L10 0 -8 18Z',cream),61,133)
  if(city){
   const tech=researchStatus(s)
   h+=part('身份',58,211,mark('fan',0,-11,102,72)+type(0,29,'奉行',23))+
    queue('建造队列','build',316,s.order?'1/1':'0/1',s.order?.left===0||!!s.campaign.ready?.length)
   if(tech.total||demo||s.campaign.cleared>=10)h+=queue('研究','research',423,tech.total?tech.busy+'/'+tech.total:null,tech.red)
  }
  if(world){
   const m=s.march
   h+=part('编队',150,225,rect(-136,-34,272,68,'#132331bd','none',0,8)+icon('horse',-102,0,52)+
    type(-65,0,m?sites[m.site].name:'小队',24,white,'start')+type(119,0,m?Math.ceil(m.left)+'秒':'0/1',23,cream,'end'),272,77,'小队与编队')
  }
  if(prison){
   h+=quick('轮值','quest',252)+quick('wing','clinic',1069,!!wingTask(s.wings))+quick('令','goto',1161)
   h+=right('star','评星',956)
  }else{
   const fields=fieldStatus(s)
   const list=[['每日必做','daily'],['马车贸易','trade',fields.trade],['秘密行动','secret',fields.secret]]
   if(fields.tower||demo||s.campaign.cleared>=2)list.push(['雷达','radar',fields.radar,!fields.tower])
   list.push(city?['建造','tools']:['搜索','search'])
   list.forEach(([act,ico,n,locked],i)=>{h+=quick(act,ico,1171-(list.length-1-i)*92,n,locked)})
  }
  if(gates.events)h+=event('gift','首礼',631,169,!s.gift)+event('lantern','祭典',753,169)
  const y=gates.events?285:169
  h+=event('wanted','悬赏',631,y)+event('siege','攻城',753,y)
  if(gates.social)h+=right('alliance','同盟',1059)+right('mail','邮件',1162,!s.read)
  h+=right('bag','背包',1265)
 }else if(gates.town){
  if(!city)h+=corner(false,'city','主城','city')
  if(city&&gates.bag)h+=right('bag','背包',1265)
 }
 h+=quest(s)
 if(s.step===2||s.step===3)h+=at(466,1256,hand())
 return h
}
function pin(x,y,key,body,w=166,h=89,name=key){
 return at(Math.round(x),Math.round(y),body+hit(key,w,h,name))
}
import {constructionClock,levelPlate,siteName,storageBubble,targetRibbon,workMarker} from './scene-tags.ts'
import {roomNumbers} from './feedback.js'
const chevron=(x,y)=>at(x,y,g('class="bounce"',shadow(path('M-18 -9L0 3L18 -9L18 4L0 18L-18 4Z','#dda956','#6c4927',3)+path('M-15 -6L0 4L15 -6','none','#fbeac1',3))))
const limit=(a,b,c)=>Math.max(b,Math.min(c,a))
// A single hearing clock drives the two bars. Anchor the tails to the
// animated heads, not to the character's saved position outside the room.
function testimony(view,t){
 const {heads,progress,speaker}=view.hearing
 if(progress===null)return ''
 const width=138*progress
 const bubbles=heads.map(({x,y,z},j)=>{
  const [u,v]=view.project([x,z],y+(j?.58:.685))
  const live=speaker===j+1
  const tone=j?'#8e382a':'#18534f',paper=live?'#ffefcb':'#f9ebcf'
  const tail='M-70 -103H70Q88 -103 88 -85V-40Q88 -23 70 -23H14L0 -6L-14 -23H-70Q-88 -23 -88 -40V-85Q-88 -103 -70 -103Z'
  let speech=path(tail,paper,tone,5)
  speech+=txt(-22,-74,j?'供述':'问话',31,tone,'middle','print')
  for(let n=0;n<3;n++){
   const wave=live?Math.max(0,Math.sin(t*13-n*1.4)):0
   speech+=circle(25+n*16,-71-wave*6,4.6+wave,tone)
  }
  speech+=rect(-69,-50,138,13,'#4d392f','none',0,6)
  if(width>1)speech+=rect(-67,-48,Math.min(134,width),9,j?'#ffb464':'#72d6ae','none',0,4)
  return at(Math.round(u),Math.round(v),g('class="court-bubble" data-speaking="'+live+'" opacity="'+(live?1:.84)+'"',speech))
 })
 return g('role="progressbar" aria-label="审讯进度" aria-valuenow="'+Math.round(progress*100)+'" pointer-events="none"',bubbles.join(''))
}
export function markers(s,view,charge,namesVisible=false){
 const q=task(s),p=(a,h=0)=>view.project(a,h)
 let out=''
 if(s.scene==='prison'){
  if(view.hearing?.mix>0)return testimony(view,s.clock)
  if(s.approach?.time>=1.5){
   const u=s.clock%1.5/1.5
   out+=g('pointer-events="none" opacity="'+Math.sin(Math.PI*u)+'"',at(399+26*u,986-102*u,g('transform="scale(.7)"',hand())))
  }
  const k=targetPost(s)
  out+=roomNumbers(s,view,k)
  if(k){
   const [x,y]=p(posts[k].gate)
   const cost=tariff(s),side=free(s)?124:12
   const margin=cost?85:47
   const outside=y>1190-margin||y<137+margin||x<side+margin||x>824-side-margin
   out+=indoorHints(s,view,k,charge,pin,outside)
   if(s.step!==15&&outside){
    const name=posts[k].name,w=60+name.length*26,edge=side+w/2
    const u=limit(x,edge,824-edge),v=limit(y,240,1074)
    out+=pin(u,v,'令',targetRibbon(name,x-u,y-v),w+12,98,name)
   }else if(s.step!==15&&cost)out+=pin(x,y,'令','',148,124,posts[k].name)
   else if(s.step!==15&&!charge)out+=pin(x,y-48,'令',chevron(0,-15),117,134,posts[k].name)
  }
 }else if(s.scene==='room'){
  const b=current(s)
  if(b?.hall===s.land?.hall&&b?.at){
   const [x,y]=p(b.at,.13),[u,v]=p(s.wingPos,3)
   const tx=limit(x,134,690)
   if(x<85||x>739||y<292||y>1116){
    const edge=Math.min(181,46+b.title.length*13)
    const left=limit(x,edge,824-edge),top=limit(y,322,1084)
    out+=pin(left,top,'令',targetRibbon(b.title,x-left,y-top),2*edge,98,b.title)
   }else if(b.cost){
    out+=pad(s,view,b.at,b.cost)+pin(x,y,'令','',161,126,b.title)
   }else{
    out+=at(x,y,g('transform="scale(1 .7)"',circle(0,0,51,'#ffa61f62','#ffd66d',5)+circle(0,0,46,'none','#fff3c2',2)))
    if(charge>0)out+=at(u,v,workMarker(b.title+'  '+Math.max(0,Math.ceil((b.seconds||1)*(1-charge)))+'s',charge))
    else out+=pin(tx,limit(y-(b.at[1]===0?213:111),274,1100),'令',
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
   if(x<0||x>824||y<90||y>1200)continue
   if(q.action==='defend'){
    out+=pin(limit(x,86,738),Math.max(210,y-151),'开战',guideBubble('sword')+at(33,4,g('transform="scale(.72)"',hand())),152,154,'迎击')
    continue
   }
   if(collecting(s)){
    if(harvestReady(s)&&s.stockpile[k]>=1)
     out+=pin(limit(x,90,734),Math.max(210,y-147),'collect-'+k,
      storageBubble(k==='farm'?'food':'wood',Math.floor(s.stockpile[k]))+at(31,4,g('transform="scale(.72)"',hand())),158,148,'收取'+(k==='farm'?'稻米':'木材'))
    continue
   }
   const tagY=y+Math.min(107,96/view.zoom),name=lots[k].name
   const tagWidth=namesVisible?name.length*25+68:58
   // Preserve a model hit target independently of temporary text and bubbles.
   if(building){
    const tx=limit(x,85,739),ty=limit(y+24,196,1128)
    out+=pin(tx,ty,'l-'+k,constructionClock(s.order),170,104,name+'施工中')
    taken.push([tx,ty,170,104])
    continue
   }
   out+=pin(x,y-35,'l-'+k,'',184,151,name)
   taken.push([x,y-35,184,151])
   if(tagY<1174&&tagY>169&&x>tagWidth/2+8&&x<816-tagWidth/2){
    if(namesVisible)out+=pin(x,tagY,'l-'+k,siteName(name,lv),tagWidth,62,name)
    else if(lv&&free(s))out+=at(Math.round(x),Math.round(tagY),levelPlate(lv))
    if(namesVisible||lv) taken.push([x,tagY,tagWidth,62])
   }
   if(target)out+=at(x,y-102,chevron(0,0)+at(22,9,g('transform="scale(.72)"',hand())))
   if((k==='farm'||k==='mill')&&s.stockpile[k]>=1){
    const top=y-(target?222:152)
    if(top>179&&x>53&&x<771){
     out+=pin(x,top,'collect-'+k,storageBubble(k==='farm'?'food':'wood',Math.floor(s.stockpile[k])),106,106,'收取'+(k==='farm'?'稻米':'木材'))
     taken.push([x,top,106,106])
    }
   }
  }
  out+=cityHints(s,view,pin,namesVisible,taken)
  if(b?.at&&!b.post&&!b.hall&&!s.campaign.moving&&!s.order&&!['upgrade','build','assign','camp','second'].includes(b.kind)){
   const [x,y]=p(b.at,2)
   if(x>15&&x<809&&y>220&&y<1260)out+=pin(limit(x,218,606),y-86,'令',wash(-122,-24,244,48,red)+txt(0,0,b.title,Math.min(24,226/b.title.length))+chevron(0,41),244,72)
  }
  if(ready){
   const [x,y]=p(lots[ready].at),lift=ready==='castle'?353:185
   const top=y-Math.min(490,lift/view.zoom)
   if(x>0&&x<824&&y>100&&top<1195)
    out+=pin(limit(x,69,755),Math.max(210,top),'finish-'+ready,hammerBubble,134,136,'确认'+lots[ready].name+'完工')
  }
 }else{
  for(const k of [...keys(sites),'home']){
   const base=k==='home',site=sites[k]
   const [x,y]=p(base?home:site.at)
   const label=tag(0,0,base?'赤松城':site.name,base?s.levels.castle:site.level,base||s.owned.includes(k)?'#347569':k==='fort'?'#be4327':'#a56322')
   out+=pin(x,y+(base?114:74),'s-'+k,label+(!s.march&&q.where===k?chevron(0,-64):''),170,97)
  }
  if(s.march)out+=pin(426,626,'编队',wash(-118,-22,236,48,'#16685c')+txt(0,0,'行军至'+sites[s.march.site].name+'  '+Math.ceil(s.march.left)+'s',24),236,58)
 }
 return out+effectsLayer(s,view)
}
