import {g,path,rect,circle,icon,defs} from './icons.mjs'
import {scLabel as labels,stages,vw as W,vh as H} from './layout.mjs'
const white='#fff',navy='#213e62',jade='url(#jade)',glass='#22374ab5'
const txt=(x,y,str,sz=27,c=white,anchor='middle',font='title')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" dominant-baseline="central" fill="'+c+'" class="'+font+'" font-size="'+sz+'">'+str+'</text>'
const num=(x,y,str,sz=27,c=white,a='middle')=>txt(x,y,str,sz,c,a,'number')
const at=(x,y,v)=>g('transform="translate('+x+' '+y+')"',v)
const shadow=v=>g('class="shadow"',v)
const label=(x,y,t,s=25)=>g('class="floating"',txt(x,y,t,s))
const badge=(x,y,n)=>n?at(x,y,circle(0,0,n===true?10:16,'#ff433b','#fff5d8',2.5)+(n===true?'':num(0,0,n,21))):''
const meter=(x,y,w,f)=>rect(x,y,w,13,navy,'#fff9',2,6)+rect(x+2,y+2,(w-4)*f,9,jade,'none',0,5)
const parts={}
const part=(name,x,y,body,link='')=>{
 parts[name]={x,y}
 const corner=y>=1390
 const hit=link?g('data-page="'+link+'" aria-label="'+name+'" role="link" tabindex="0"',rect(corner?-80:-43,corner?-61:-43,corner?160:86,corner?120:86,'transparent')):''
 return g('data-ui="'+name+'"',at(x,y,body+hit))
}
// Portrait anchor points from the three-screen reference. Visibility is configured separately.
function profile(kind,early){
 const compact=(key,x,y,w,ico,val,shade='#2049748f')=>part(key,x,y,
    rect(-w/2,-19,w,38,shade,'none',0,10)+icon(ico,19-w/2,0,47)+num(19,-1,val,26))
 let out=''
 if(!early){
  out+=rect(0,0,W,83,'url(#top)')+path('M0 83V0H524L163 83Z','#ffffff0b')+rect(0,81,W,2,'#dcf4ff6b')
  out+=compact('粮食',207,41,152,'food','2.08万')+compact('木材',369,41,145,'wood','7250')+compact('药材',524,41,138,'herb','9040')
  out+=part('钻石',717,42,rect(-92,-27,184,54,'url(#gold)','none',0,14)+icon('gem',-64,1,56)+num(3,0,'4907',28,'#74452b')+circle(67,0,17,'#fff5cd')+txt(67,-2,'+',26,'#b9662f'))
 }
 out+=part('头像与体力',66,64,shadow(
  rect(-49,-49,98,98,'url(#pale)',white,4,20)+icon('portrait',0,-2,99)
  +rect(-48,41,96,28,'#233952','#d6f5ff',2,11)+rect(-46,43,early?92:77,24,'#28a785','none',0,10)
  +num(0,55,early?'120':'96/120',21)))
 const money=kind==='prison'
 out+=compact(money?'铜钱':'战力',225,early?44:115,184,money?'coin':'sword',money?(early?'320':'6,660'):'127,246',glass)
 return out
}
const disc=(ico,size=71,skin='url(#blue)')=>shadow(circle(0,2,size/2,'#23446e9e')+circle(0,-1,size/2,skin,'#ffffffc7',2.3)+icon(ico,0,-3,size*.78))
function upper(kind){
 const left=kind==='city'?
  part('身份',56,222,shadow(icon('fan',0,-10,81))+label(0,25,'VIP 3',23))+
  part('建造队列',56,330,disc('build',72,'url(#bubble)')+rect(-27,11,54,29,navy,'none',0,10)+num(0,25,'1/2',21))
  :kind==='prison'?part('离线收益',56,222,disc('coin',70,'url(#bubble)')):''
 const drawer=part('收起的侧栏',0,732,path('M0 -51H12Q33 -51 33 -30V30Q33 51 12 51H0Z','#2b5e8dcc')+path('M10 -12L21 0L10 12','none',white,5))
 return left+drawer+[
  ['hero','首礼',false],['gift','祭典',true],['quest','悬赏',false],['city','攻城',false],
 ].map(([ico,title,b],i)=>part(title,763,[165,289,409,529][i],
  shadow(icon(ico,0,-9,81))+label(0,39,title)+badge(32,-35,b))).join('')
}
function lower(kind){
 const dock=(ico,key,y,number=0)=>part(key,761,y,
   rect(-43,-39,86,86,'#304d7680','none',0,21)+shadow(icon(ico,0,-16,65))+label(0,25,key,24)+badge(38,-33,number))
 let out=dock('star','评星',939)+dock('alliance',labels.hud_nav_alliance,1044)
    +dock('mail',labels.hud_sc_mail,1148,3)+dock('bag',labels.hud_sc_bag,1250)
    +part('互助',656,1046,shadow(rect(-33,-33,66,66,'url(#gold)','#fff8',2,16)+icon('help',0,0,57)))
 const left=(key,ico,y,n=0,link='')=>part(key,55,y,disc(ico,72)+badge(30,-27,n),link)
 if(kind==='prison'){
  out+=left('派遣','alliance',1163)+part('接收',547,1147,disc('quest',62,jade))
    +part('雇用',665,1147,disc('portrait',62,jade))
 }else out+=left(kind==='city'?'奉行所':'定位主城',kind==='city'?'clinic':'city',980,false,kind==='city'?'prison':'city')
   +left(kind==='city'?'编队':'行军','horse',1076,kind==='world'?1:0)
   +left(kind==='city'?'建造':'搜索',kind==='city'?'build':'search',1170)
 return out
}
function quest(title,amount){
 return part('主线引导',232,1272,
  rect(-166,-35,392,70,'url(#fade)','none',0,15)+at(-168,0,disc('quest',88))+
  txt(-111,0,title,29,white,'start')+num(126,0,amount,28,'#ffdf74')+
  path('M180 -9L189 0L180 9','none',white,5))
}
function corner(left,ico,name,link='',standalone=false){
 return part(name,left?91:733,1400,
   (standalone?rect(-77,-56,154,113,'url(#bottom)','#fff7',2,21):'')+
   shadow(icon(ico,0,-23,99))+txt(0,35,name,28),link)
}
function bottom(kind){
 const city=kind==='city'
 const bar=rect(0,1336,W,H-1336,'url(#bottom)')+rect(0,1336,W,3,'#b4e6fe')+
   path('M0 1339H420L0 1458Z','#ffffff0e')
 const chat=part('聊天',412,1400,rect(-235,-49,470,101,'#1d446ca8','none',0,18)
    +txt(-211,-22,'家臣',24,'#8af5c7','start')+txt(-139,-22,'青竹驿已送来木材',24,white,'start')
    +txt(-211,20,'军报',24,'#ffdc8d','start')+txt(-139,20,'白川关发现敌军',24,white,'start'))
 return bar+chat+corner(true,'hero',labels.hud_nav_hero)+corner(false,city?'world':'city',city?'世界':kind==='prison'?'主城':'领地',city?'world':'city')
  +part('斗笠',602,1279,disc('ronin',84,'url(#bubble)'),kind==='prison'?'city':'prison')
}
function tag(x,y,text,lv=1,color='#1f978b'){
 const w=text.length*23+56
 return at(x,y,rect(-w/2,-18,w,37,'#243747a8','none',0,11)
  +rect(-w/2+2,-16,34,33,color,'none',0,9)+num(-w/2+19,0,lv,22)+txt(16,-1,text,22))
}
function scene(kind,step){
 const loc=(x,y,...a)=>tag(x*W/941,y*H/1672,...a)
 if(kind==='prison'){
   const early=step!=null
   if(step===0)return loc(245,728,'牢房',1)+loc(160,1160,'收押处',1)
   return loc(245,728,'牢房',early?1:3)+loc(698,1020,'改造工坊',early?1:2)+loc(166,1145,'收押处',early?1:2)+loc(608,1384,'放免所',1)
    +meter(544,690,111,.68)
 }
 if(kind==='city')return loc(455,765,'天守阁',4)+loc(178,976,'奉行所',3)+loc(693,1045,'稻田',2)+loc(270,1330,'制材所',2)+loc(675,1371,'武家屋敷',1)
   +meter(523,1071,86,.49)+at(569,1028,disc('build',55,'url(#bubble)'))
 if(kind==='world')return loc(413,590,'白川关',6,'#cc543e')+loc(169,784,'鹤见港',5,'#bf8130')+loc(799,835,'青竹驿',3,'#bf8130')
    +loc(238,1258,'稻荷村',2,'#bf8130')+loc(602,1293,'赤松城',4)
    +at(459,570,rect(-64,-20,128,40,'#187d87','none',0,13)+txt(-21,0,'行军',22)+num(33,0,'8s',23))
}
export function render(kind,step){
 const data=stages[step],early=!!data
 for(const k of Object.keys(parts))delete parts[k]
 let body=scene(kind,step)+profile(kind,early)
 if(!early)body+=upper(kind)+lower(kind)+bottom(kind)
 if(early&&data.out)body+=corner(false,'city','主城','city',true)
 const task=early?(step===0?'押送囚犯入牢':'建造制材所'):
   kind==='city'?'修建武家屋敷':kind==='world'?'攻占白川关':'押送囚犯入牢'
 body+=quest(task,'0/1')
 return {body,parts:{...parts}}
}
export const head='<svg class="hud" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round"><defs>'+defs+'</defs>'
