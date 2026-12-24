import {white,navy,jade,paper,red,gold,txt,num,brush,at,shadow,label,badge,meter,mon,wash,jewel,ripple,scales,stamp,disc,tag} from '../art/preview/woodcut.mjs'
import {g,path,rect,circle,icon,defs} from '../art/preview/icons.mjs'
function quest(title,amount){
 const rod=x=>rect(x-6,-48,12,96,'url(#wood)','none',0,4)+rect(x-7,-41,14,82,'#bf7644','none',0,4)
    +rect(x-7,-41,14,5,gold)+rect(x-7,36,14,5,gold)
 return part('令',232,1272,shadow(
  rect(-204,-36,408,72,paper,'#b48555',1.3)+path('M-196 -27H196M-196 27H196','none','#ba8a4b70',1.6)+
  rod(-205)+rod(205)+stamp(-166,0,'令')+txt(-128,0,title,Math.min(31,205/title.length),'#33272a','start','print')+num(103,0,amount,27,'#9f3927')+
  path('M161 -9L171 0L161 9','none','#9a432f',5)))
}
function corner(left,ico,name,link=''){
 const color=left?red:'url(#indigo)'
 return part(name,left?91:733,1400,shadow(
   path('M-79 -54Q0 -66 79 -54L73 61Q0 67 -73 61Z',color)+ripple(-72,12,144,48)
   +path('M-79 -52Q0 -64 79 -52','none','#e3ba7a',3)
   +mon(-52,31,22,'#fcdd9e99')+mon(52,31,22,'#fcdd9e99')
   +icon(ico,0,-25,94)+brush(0,32,name,37)),link)
}

import {free, task, visible, power, targetPost, pickupAt} from './game.ts'
import {posts, lots, sites, keys, home, patrol} from './design.ts'
import sprites from '../art/preview/atlas.png?inline'

export function setup(){
 document.getElementById('defs').innerHTML='<defs>'+defs+scales+'<image id="sprites" width="1254" height="1254" href="'+sprites+'"/></defs>'
}
export function pict(name,size=68){
 return '<svg class="pict" viewBox="-50 -50 100 100" width="'+size+'" height="'+size+'">'+icon(name,0,0,100)+'</svg>'
}
const hit=(link,w,h)=>g('class="tap" data-act="'+link+'" role="button" tabindex="0" aria-label="'+link+'"',rect(-w/2,-h/2,w,h,'transparent'))
function part(name,x,y,body,link='',w=99,h=97){
 if(y>=1390){w=156;h=120}
 if(name==='令'){w=428;h=96}
 return at(x,y,body+hit(link||name,w,h))
}
const compact=(key,x,y,w,ico,val)=>part(key,x,y,
 wash(-w/2+5,-22,w,46)+icon(ico,16-w/2,0,48)+num(19,0,val,26),'背包',w,59)
const dock=(ico,key,y,n=0,x=761)=>part(key,x,y,
 shadow(icon(ico,0,-15,66))+wash(-41,10,82,34,'#26283bc4')+txt(0,26,key,25,white,'middle','print')+badge(31,-35,n))
const line=(msg,y,name,fill)=>rect(-219,y-16,66,32,fill,'none',0,5)+txt(-186,y,name,22,white,'middle','print')+txt(-138,y,msg.slice(0,14),23,white,'start')
function bottom(s){
 const city=s.scene==='city'
 const bar=path('M0 1342Q92 1333 198 1344H626Q735 1333 824 1342V1465H0Z','#25293bef')
 +path('M0 1342Q92 1333 198 1344H626Q735 1333 824 1342','none','#ddb777',3)+ripple(0,1438,824,27)
 const chat=at(412,1400,line(s.log[0],-19,'家臣','#35796e')+line(s.march?'行军至'+sites[s.march.site].name:task(s).title,23,'军报','#a74833')+hit('记录',446,108))
 return bar+chat+corner(true,'hero','英雄')+corner(false,city?'world':'city',city?'世界':s.scene==='prison'?'主城':'领地',city?'world':'city')
 +part('斗笠',602,1279,disc('ronin',84),s.scene==='prison'?'city':'prison')
}
function profile(s){
 const early=!free(s),v=s.stock
 let out=''
 if(!early){
  out+=compact('粮食',207,42,155,'food',v.food)+compact('木材',372,42,145,'wood',v.wood)+compact('药材',529,42,143,'herb',v.herb)
  out+=part('勾玉',719,43,wash(-92,-26,181,54,red)+jewel+num(-2,0,v.jade,27)+circle(57,0,16,white)+txt(57,-2,'+',26,'#ac3d27'),'背包',180,65)
 }
 out+=part('头像',66,64,shadow(
  circle(0,-1,53,navy)+circle(0,-1,48,red,gold,3)+circle(0,-1,39,'#ffcf87')+icon('portrait',0,-5,97)
  +rect(-48,41,96,27,navy,gold,1.5,9)+rect(-46,43,92*s.energy/120,23,'#328373','none',0,8)
  +num(0,54,Math.floor(s.energy)+(early?'':'/120'),21)),'头像',112,134)
 const money=s.scene==='prison'||early
 out+=compact(money?'铜钱':'战力',225,early?44:106,184,money?'coin':'sword',money?v.coin:power(s))
 return out
}
const left=(key,ico,y,link='',n=false)=>part(key,55,y,disc(ico,71)+badge(30,-27,n),link)
export function hud(s,demo,folded){
 const q=task(s),gates=visible(s),city=s.scene==='city',prison=s.scene==='prison'
 let h=profile(s)
 if(demo)h+=at(62,163,wash(-46,-18,92,36,'#253246bb')+txt(0,0,'演示',22))
 if(gates.bottom){
  h+=bottom(s)+part('收起',0,732,path('M0 -46L31 -31V31L0 46Z','#2a3447dd')+
    path(folded?'M8 -12L20 0L8 12':'M21 -12L9 0L21 12','none',gold,4))
  if(!folded){
   if(city)h+=part('身份',56,229,shadow(icon('fan',0,-10,81))+label(0,25,s.levels.castle>=4?'正三品':'从五品',23))+
    part('建造',56,330,disc('build',72)+wash(-33,10,66,32,navy)+num(0,25,s.order?'1/1':'0/1',21))
   if(prison)h+=left('轮值','coin',240)+left('家臣','alliance',1163)
   if(!prison)h+=left(city?'奉行所':'领地',city?'clinic':'city',980,city?'prison':'city')+
    left(city?'编队':'行军','horse',1076,'编队',s.march?1:0)+left(city?'建造':'搜索',city?'build':'search',1170)
   if(gates.events)h+=dock('gift','首礼',168,!s.gift)+dock('lantern','祭典',288,!s.festival)
   h+=dock('quest','悬赏',407)+dock('city','攻城',526)+dock('star','评星',939)
   if(gates.social)h+=dock('alliance','家臣',1044)+dock('mail','邮件',1148,!s.read)
   h+=dock('bag','背包',1250)
  }
 }else if(gates.town){
  h+=corner(false,city?'clinic':'city',city?'奉行所':'主城',city?'prison':'city')
  if(city&&gates.bag)h+=dock('bag','背包',1250)
 }
 const title=s.march?'出阵'+sites[s.march.site].name:s.order&&!free(s)?'营造中':(prison&&free(s)?['入监净身','登记名册','押送入牢','开庭审讯','工坊服役','放免归乡'][s.duty]:q.title)
 h+=quest(title,s.march?Math.ceil(s.march.left)+'s':s.order&&!free(s)?Math.ceil(s.order.left)+'s':(prison&&free(s)?s.duty+'/6':s.progress+'/'+q.count))
 if(s.step===0)h+=at(280,1361,wash(-243,-28,486,56)+txt(0,0,'拖动行走，或点奉行令自动前往',26))
 return h
}
function pin(x,y,key,body,w=166,h=89){
 return at(Math.round(x),Math.round(y),body+hit(key,w,h))
}
const chevron=(x,y)=>at(x,y,g('class="bounce"',shadow(path('M-18 -9L0 3L18 -9L18 4L0 18L-18 4Z','#ffca20','#a05c18',3)+path('M-15 -6L0 4L15 -6','none','#fff1a6',3))))
const limit=(a,b,c)=>Math.max(b,Math.min(c,a))
export function markers(s,view,charge,fight){
 const q=task(s),p=(a,h=0)=>view.project(a,h)
 let out=''
 if(s.scene==='prison'){
  const k=targetPost(s)
  for(const j of keys(posts)){
   const t=posts[j],level={cell:s.cells,staff:s.guards,court:s.step>=27?2:s.step>=10?1:0,shop:s.step>=12?1:0,exit:s.step>=17?1:0}[j]??1
   if(!level&&k!==j||s.step<2&&j==='staff'||j==='wash'&&k!=='wash'&&!free(s))continue
   const [x,y]=p(t.at)
   if(x<-10||x>834||y>1230||y<108)continue
   out+=pin(limit(x,80,744),y+(j==='cell'?97:49),'p-'+j,tag(0,0,t.name,level||'改',level?'#347569':'#b75327'))
  }
  if(k){
   let [x,y]=p(posts[k].gate)
   const [u,v]=p(s.pos,3.35)
   if(charge>0)out+=at(u,v,meter(-68,-5,136,charge)+label(0,-32,pickupAt(s)?'接引中':'办理中',23))
   else if(pickupAt(s))out+=pin(limit(x,106,714),limit(y-79,175,1142),'令',wash(-74,-22,148,45,red)+txt(0,0,'接引囚犯',25)+chevron(0,44),148,140)
   else if(y>1170||y<147||x<40||x>784)out+=pin(limit(x,106,714),limit(y,205,1142),'令',wash(-88,-22,176,45,red)+txt(0,0,(y>1170?'↓ ':y<147?'↑ ':x<40?'← ':'→ ')+posts[k].name,25))
   else out+=pin(x,y-56,'令',chevron(0,-8),135,154)
  }
 }else if(s.scene==='city'){
  for(const k of keys(lots)){
   const [x,y]=p(lots[k].at),lv=s.levels[k],target=q.where===k,building=s.order?.lot===k
   const tagY=y+(k==='castle'?107:k==='mill'?108:88)
   let marker=tag(0,0,lots[k].name,lv||'+',lv?'#347569':'#b36826')
   if(building)marker+=meter(-74,-39,148,1-s.order.left/s.order.time)+label(0,-68,Math.ceil(s.order.left)+'s')
   else if(target&&!fight)marker+=chevron(0,-61)
   out+=pin(x,tagY,'l-'+k,marker,184,112)
   if((k==='farm'||k==='mill')&&s.stockpile[k]>=1&&!building)
    out+=pin(x,y-82,'collect-'+k,disc(k==='farm'?'food':'wood',68)+wash(-41,16,82,33,navy)+num(0,31,Math.floor(s.stockpile[k]),22),106,106)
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
 if(fight){
  out=at(412,253,wash(-194,-73,388,148)+label(0,-35,'击退山贼   '+(6-fight.hits)+'/6',31)+meter(-139,-3,278,fight.life/100)+txt(0,39,'连续点击场地挥刀',25))
  const [x,y]=p(lots[fight.lot].at,1.4)
  out+=at(x,y,fight.cool>0?path('M-83 40Q0 20 75 -65Q33 9 -83 40','#fff4b1'):'')
 }
 return out
}
