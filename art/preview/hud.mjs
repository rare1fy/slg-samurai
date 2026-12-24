import {g,path,pen,rect,circle,icon,defs} from './icons.mjs'
import {scLabel as labels,stages,vw as W,vh as H} from './layout.mjs'
const dark='#211620',ivory='#fff5d5',gold='#ffdb7a',black='url(#ink)',red='url(#active)',jade='url(#jade)',brass='url(#copper)',paper='url(#paper)'
const txt=(x,y,str,sz=28,c=ivory,stroke=dark,sw=0,anchor='middle',font='title')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" dominant-baseline="central" fill="'+c+'" class="'+font+'" font-size="'+sz+'" stroke="'+stroke+'" stroke-width="'+sw+'" paint-order="stroke fill">'+str+'</text>'
const num=(x,y,str,sz=28,c=ivory,sw=0,a='middle')=>txt(x,y,str,sz,c,dark,sw,a,'number')
const at=(x,y,v)=>g('transform="translate('+x+' '+y+')"',v)
const shadow=(v)=>g('class="shadow"',v)
const plate=(x,y,w,h,fill=black,border=brass,k=8,s=2.5)=>{
 let d='M'+k+' 0 H'+(w-k)+' l'+k+' '+k+' V'+(h-k)+' l-'+k+' '+k+' H'+k+' L0 '+(h-k)+' V'+k+'Z'
 return at(x,y,path(d,fill,dark,s+4)+path(d,fill,border,s))
}
const waves='<pattern id="wave" width="44" height="22" patternUnits="userSpaceOnUse">'+[[-22,21],[22,21],[66,21],[0,32],[44,32],[0,10],[44,10]].map(([x,y])=>at(x,y,[21,16,11,6].map(r=>pen('M-'+r+' 0a'+r+' '+r+' 0 0 1 '+(r*2)+' 0','#ffdc93',1.9)).join(''))).join('')+'</pattern>'
const print=(x,y,w,h,opacity=.12)=>g('opacity="'+opacity+'"',rect(x,y,w,h,'url(#wave)','none'))
const badge=(x,y,n)=>n?at(x,y,circle(0,0,n===true?11:17,'url(#red)','#6b2016',3)+circle(0,0,n===true?10:16,'none','#ffdc88',2)+(n===true?circle(-3,-4,3,'#fff5d5','none'):num(0,0,n,22,'#fff6db',1))):''
const silk=(x,y,L=19)=>at(x,y,path('M-3 0H3L4 10H-4Z',gold,dark,2)+path('M-5 11Q-10 17 -10 '+(L+12)+'Q0 '+(L+19)+' 10 '+(L+12)+'Q10 17 5 11Z',red,'#612522',2)+pen('M0 18V'+(L+10),'#fc9659',2)+circle(0,10,6,brass,dark,1.5))
const mon=(x,y,s,a=.22)=>g('opacity="'+a+'"',icon('mon',x,y,s))
const meter=(x,y,w,f,col=jade)=>rect(x,y,w,12,dark,'#ffda90',2,6)+rect(x+2,y+2,(w-4)*f,8,col,'none',0,5)
const parts={}
const part=(name,x,y,body,link='')=>{
 parts[name]={x,y}
 return g('data-ui="'+name+'" '+(link?'data-page="'+link+'" role="link" tabindex="0"':''),at(x,y,body))
}
// Coordinates on the 206 x 366 design column, rendered at four samples per art unit.
// Each section uses the center of the corresponding control in the supplied triptych.
function profile(kind,early){
 let out=part('头像与体力',67,69,shadow(
  plate(-51,-51,102,102,red,brass,13,5)+print(-46,-46,92,92)+circle(0,0,41,'#77221e','#e4a952',3)+icon('portrait',0,1,95)
  +rect(-51,46,102,29,'#2a2424','#f3cb81',2,7)+rect(-48,49,early?94:79,23,'#418954','none',0,4)
  +icon('energy',-37,60,29)+num(6,60,early?'120':'96/120',20,ivory,3)
 )+badge(47,-42,!early))
 const compact=(key,x,y,w,ico,val,color=ivory)=>part(key,x,y,plate(-w/2,-22,w,44,black,'#ac804c',8,2)+icon(ico,23-w/2,0,49)+num(19,0,val,28,color,1.4))
 if(!early){
  out+=compact('粮食',213,38,160,'food','2.08万')+compact('木材',382,38,155,'wood','7250')+compact('药材',541,38,145,'herb','9040')
  out+=part('勾玉',725,55,shadow(plate(-87,-37,174,74,red,brass,13,4)+print(-80,-33,160,66)+icon('gem',-48,1,66)+num(25,0,'4907',32,'#fff3b1',4)+badge(78,-32,true)))
 }
 if(kind==='prison'||early)out+=compact('铜钱',235,early?43:98,196,'coin',early?'320':'6,660',gold)
 else out+=compact('战力',240,98,206,'sword','127,246',gold)
 return out
}
const ring=(ico,size=84,skin=black)=>shadow(circle(0,0,size/2,skin,dark,5)+circle(0,0,size/2-3,'none',brass,3)+circle(0,0,size/2-9,'none','#967446',1.5)+icon(ico,0,0,size*.8))
function upper(kind){
 const left=kind==='city'?
   part('身份',57,225,ring('vip',79)+num(0,32,'VIP 3',24,gold,5)+badge(31,-29,true))+
   part('建造队列',57,333,ring('build',79)+num(1,32,'1/2',25,ivory,5)+badge(31,-28,true))
   :kind==='prison'?part('离线收益',57,225,ring('gift',76)+badge(32,-26,true)):''
 const drawer=part('收起的侧栏',0,732,shadow(path('M-3 -60L35 -40V40L-3 60Z',black,dark,5)+pen('M-2 -58L34 -39V39L-2 58',brass,3)+path('M8 -20L26 0L8 20Z',ivory,'none'))+badge(31,-45,true))
 return left+drawer+[
   ['portrait','首礼',true],['gift','祭典',true],['quest','悬赏',false],['city','攻城',false],
 ].map(([ico,title,b],i)=>part(title,763,[160,288,409,527][i],
  shadow(path('M-36 -38H36V26L0 46L-36 26Z',i===2?jade:red,dark,5)+pen('M-32 -37V24L0 41L32 24V-37',brass,3)
   +rect(-46,-43,92,9,brass,dark,2.3,3)+icon(ico,0,-7,83)
   +txt(0,39,title,29,'#fff3c4',dark,6))+badge(36,-34,b))).join('')
}
function lower(kind){
 const dock=(ico,key,y,number=0)=>part(key,761,y,shadow(
    plate(-47,-38,94,77,black,brass,10,3)+print(-42,-30,84,62)
    +icon(ico,0,-18,62)+txt(0,24,key,26,ivory,dark,5)
   )+badge(39,-33,number))
 let out=dock('star','评星',939)+dock('alliance',labels.hud_nav_alliance,1044,true)
  +dock('mail',labels.hud_sc_mail,1148,3)+dock('bag',labels.hud_sc_bag,1250,true)
  +part('互助',652,1046,shadow(plate(-37,-38,74,76,paper,brass,9)+icon('help',0,0,69)))
 const left=(key,ico,y,n=0,link='')=>part(key,56,y,ring(ico,76)+badge(30,-27,n),link)
 if(kind==='prison'){
   out+=left('派遣','march',1163)+part('接收',553,1149,ring('quest',68,jade))
      +part('雇用',663,1149,ring('hero',68,jade)+badge(29,-25,true))
 }else out+=left(kind==='city'?'奉行所':'定位主城',kind==='city'?'clinic':'city',980,true,kind==='city'?'prison':'city')
   +left(kind==='city'?'编队':'行军','horse',1076,kind==='world'?1:3)
   +left(kind==='city'?'建造':'搜索',kind==='city'?'build':'search',1170)
 return out
}
function quest(title,amount,claim=false){
 return part('主线引导',236,1271,shadow(
   plate(-192,-37,380,77,paper,'#eeb366',8,3)
   +rect(-199,-45,15,94,brass,'#3a2321',3,4)+rect(181,-45,15,94,brass,'#3a2321',3,4)
   +pen('M-174 -29H172M-174 31H172','#9c622d',1.8)
   +icon('quest',-174,1,105)
   +txt(-117,0,title,29,'#3e2021','none',0,'start')
   +num(139,0,amount,25,'#943127')
   +(claim?circle(186,0,22,'#319365',ivory,3)+pen('M174 0L184 9L201 -11',ivory,6):'')
 )+badge(-140,-38,claim?1:false))
}
function corner(left,ico,name,link=''){
 return part(name,left?91:733,1400,shadow(
  plate(-85,-58,170,127,black,brass,12,3)+print(-78,-50,156,102)
  +path('M-59 -53H59L47 20L0 34L-47 20Z',left?red:jade,'#cf9c53',3)
  +mon(0,-13,86,.24)+icon(ico,0,-22,108)+txt(0,36,name,31,ivory,dark,6)
 )+badge(64,-47,left&&true),link)
}
function bottom(kind){
 const city=kind==='city'
 const chat=part('聊天',412,1400,rect(-236,-59,472,123,'#211b25e8','none')+pen('M-232 -58H232','#e4b46b',3)+print(-236,-55,472,117,.045)+
   txt(-214,-24,'家臣',26,'#8cdbb8','none',0,'start')+txt(-142,-24,'青竹驿已送来木材',26,ivory,'none',0,'start')
   +txt(-214,23,'军报',26,'#ffbf75','none',0,'start')+txt(-142,23,'白川关发现敌军',26,ivory,'none',0,'start')+badge(208,-47,2))
 return chat+corner(true,'hero',labels.hud_nav_hero)+corner(false,city?'world':'city',city?'世界':kind==='prison'?'主城':'领地',city?'world':'city')
  +part('监狱经营',602,1279,ring('ronin',88,paper),kind==='prison'?'city':'prison')
}
function tag(x,y,text,lv=1,color=red){
 const w=text.length*24+63
 return at(x,y,shadow(plate(-w/2,-19,w,38,black,'#eec784',6,2)+
   rect(-w/2+3,-17,36,34,color,'none',0,4)+num(-w/2+21,0,lv,24,ivory,1)+txt(18,-1,text,23,ivory,dark,2)))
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
    +meter(523,1071,86,.49)+at(569,1028,shadow(plate(-26,-26,52,52,paper,brass,7)+icon('build',0,0,44)))
 if(kind==='world')return loc(413,590,'白川关',6)+loc(169,784,'鹤见港',5,brass)+loc(799,835,'青竹驿',3,brass)
    +loc(238,1258,'稻荷村',2,brass)+loc(602,1293,'赤松城',4,jade)
    +at(459,570,shadow(plate(-73,-21,146,42,jade,ivory,7,2)+txt(-21,0,'行军',23)+num(37,0,'8s',24)))
}
export function render(kind,step){
 const data=stages[step]
 const early=!!data
 for(const k of Object.keys(parts))delete parts[k]
 let body=scene(kind,step)+profile(kind,early)
 if(!early)body+=upper(kind)+lower(kind)+bottom(kind)
 if(early&&data.out)body+=corner(false,'city','主城','city')
 const task=early?(step===0?'押送囚犯入牢':'建造制材所'):
   kind==='city'?'修建武家屋敷':kind==='world'?'攻占白川关':'押送囚犯入牢'
 body+=quest(task,'0/1')
 return {body,parts:{...parts}}
}
export const head='<svg class="hud" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round"><defs>'+defs+waves+'</defs>'
