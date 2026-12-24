import {g,path,rect,circle,icon,defs} from './icons.mjs'
import {scLabel as labels,stages,vw as W,vh as H} from './layout.mjs'
const white='#fff8e7',navy='#232a3d',jade='url(#jade)',paper='url(#paper)',red='url(#red)',gold='#f4d390'
const txt=(x,y,str,sz=27,c=white,anchor='middle',font='title')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" dominant-baseline="central" color="'+c+'" fill="'+c+'" class="'+font+'" font-size="'+sz+'">'+str+'</text>'
const num=(x,y,str,sz=27,c=white,a='middle')=>txt(x,y,str,sz,c,a,'number')
const brush=(x,y,t,s=31,c=white,a='middle')=>txt(x,y,t,s,c,a,'brush')
const at=(x,y,v)=>g('transform="translate('+x+' '+y+')"',v)
const shadow=v=>g('class="shadow"',v)
const label=(x,y,t,s=28)=>g('class="floating"',txt(x,y,t,s,white,'middle','print'))
const badge=(x,y,n)=>n?at(x,y,circle(0,0,n===true?10:16,'#d9392b',white,2.4)+(n===true?'':num(0,0,n,21))):''
const meter=(x,y,w,f)=>rect(x,y,w,12,navy,white,1.5,6)+rect(x+2,y+2,(w-4)*f,8,jade,'none',0,5)
const parts={}
const part=(name,x,y,body,link='')=>{
 parts[name]={x,y}
 const corner=y>=1390
 const hit=link?g('data-page="'+link+'" aria-label="'+name+'" role="link" tabindex="0"',rect(corner?-80:-43,corner?-61:-43,corner?160:86,corner?120:86,'transparent')):''
 return g('data-ui="'+name+'"',at(x,y,body+hit))
}
// Three comma crest, crest-dyed cloth and tapered ink strokes
const mon=(x,y,s,c=gold)=>at(x,y,g('transform="scale('+s/64+')"',
 circle(0,0,29,'none',c,2.8)+[0,120,240].map(a=>g('transform="rotate('+a+')"',path('M0 -24C-19 -25 -30 -5 -22 8C-16 17 -5 12 -6 4C-6 -3 -16 -4 -16 -10Q-15 -20 0 -24Z',c))).join('')))
const wash=(x,y,w,h,c='url(#strip)')=>at(x,y,g('transform="scale('+w/200+' '+h/50+')"',
 path('M2 4Q86 1 198 3L183 6L199 8L196 16L200 18L195 39L184 40L199 44Q124 48 4 47L1 40L3 35L0 29Z',c)))
const jewel=shadow(at(-68,1,
 path('M-19 11C-28 -8 -14 -30 7 -25C19 -23 25 -10 18 2Q12 11 4 12Q-4 16 5 23C-6 24 -14 20 -19 11Z','url(#shell)')+
 path('M-19 5C-21 -10 -12 -26 5 -24C19 -23 23 -6 13 2C2 10 -9 7 -4 19Q-15 16 -19 5','url(#stone)')+
 circle(2,-8,6,'#883629','#89ead4',2)+path('M-14 -6Q-10 -19 2 -19','none','#efffee',3)))
const ripple=(x,y,w,h)=>g('opacity=".105"',rect(x,y,w,h,'url(#waves)'))
const scales='<pattern id="waves" patternUnits="userSpaceOnUse" width="54" height="27">'+
 [[0,27],[54,27],[27,40.5],[27,13.5],[0,0],[54,0]].map(([x,y])=>at(x,y,[24,18,12,6].map(r=>path('M-'+r+' 0a'+r+' '+r+' 0 0 1 '+2*r+' 0','none',gold,1.8)).join(''))).join('')+'</pattern>'
const stamp=(x,y,t)=>at(x,y,g('transform="rotate(-6)"',rect(-23,-23,46,46,'#bd3929','none',0,5)+rect(-19,-19,38,38,'none','#ffe4bc',1.3,4)+brush(0,1,t,33)))
function profile(kind,early){
 const compact=(key,x,y,w,ico,val)=>part(key,x,y,
    wash(-w/2+5,-22,w,46)+icon(ico,16-w/2,0,48)+num(19,0,val,26))
 let out=''
 if(!early){
  out+=compact('粮食',207,42,155,'food','2.08万')+compact('木材',372,42,145,'wood','7250')+compact('药材',529,42,143,'herb','9040')
  out+=part('勾玉',719,43,wash(-92,-26,181,54,red)+jewel+num(-2,0,'4907',27)+circle(57,0,16,white)+txt(57,-2,'+',26,'#ac3d27'))
 }
 out+=part('头像与体力',66,64,shadow(
  circle(0,-1,53,navy)+circle(0,-1,48,red,gold,3)+circle(0,-1,39,'#ffcf87')+icon('portrait',0,-5,97)
  +rect(-48,41,96,27,navy,gold,1.5,9)+rect(-46,43,early?92:77,23,'#328373','none',0,8)
  +num(0,54,early?'120':'96/120',21)))
 const money=kind==='prison'
 out+=compact(money?'铜钱':'战力',225,early?44:106,184,money?'coin':'sword',money?(early?'320':'6,660'):'127,246')
 return out
}
const disc=(ico,size=71,c=paper)=>shadow(at(0,0,g('transform="scale('+size/80+')"',
 circle(0,1,40,'#5b3e2f66')+circle(0,-1,39,c)+path('M-33 8A34 34 0 1 1 31 12','none','#90673d89',1.9)
 +path('M-25 21Q0 44 25 21Q4 51 -25 21Z','#a42f2399')+icon(ico,0,-3,64))))
function upper(kind){
 const left=kind==='city'?
  part('身份',56,222,shadow(icon('fan',0,-10,81))+label(0,25,'正三品',23))+
  part('建造队列',56,330,disc('build',72)+wash(-33,10,66,32,navy)+num(0,25,'1/2',21))
  :kind==='prison'?part('离线收益',56,222,disc('coin',70)):''
 const drawer=part('收起的侧栏',0,732,path('M0 -46L31 -31V31L0 46Z','#2a3447dd')+path('M8 -12L20 0L8 12','none',gold,4))
 return left+drawer+[
  ['gift','首礼',false],['lantern','祭典',true],['quest','悬赏',false],['city','攻城',false],
 ].map(([ico,title,b],i)=>part(title,763,[165,289,409,529][i],
  shadow(icon(ico,0,-11,75))+wash(-43,15,86,37,'#272639bd')+txt(0,33,title,27,white,'middle','print')+badge(31,-35,b))).join('')
}
function lower(kind){
 const dock=(ico,key,y,number=0)=>part(key,761,y,
    shadow(icon(ico,0,-15,64))+wash(-41,10,82,34,'#26283bc4')+txt(0,26,key,25,white,'middle','print')+badge(31,-35,number))
 let out=dock('star','评星',939)+dock('alliance',labels.hud_nav_alliance,1044)
    +dock('mail',labels.hud_sc_mail,1148,3)+dock('bag',labels.hud_sc_bag,1250)
    +part('互助',656,1046,disc('help',67))
 const left=(key,ico,y,n=0,link='')=>part(key,55,y,disc(ico,71)+badge(30,-27,n),link)
 if(kind==='prison'){
  out+=left('派遣','alliance',1163)+part('接收',547,1147,disc('quest',62))
    +part('雇用',665,1147,disc('portrait',62))
 }else out+=left(kind==='city'?'奉行所':'定位主城',kind==='city'?'clinic':'city',980,false,kind==='city'?'prison':'city')
   +left(kind==='city'?'编队':'行军','horse',1076,kind==='world'?1:0)
   +left(kind==='city'?'建造':'搜索',kind==='city'?'build':'search',1170)
 return out
}
function quest(title,amount){
 const rod=x=>rect(x-6,-48,12,96,'url(#wood)','none',0,4)+rect(x-7,-41,14,82,'#bf7644','none',0,4)
    +rect(x-7,-41,14,5,gold)+rect(x-7,36,14,5,gold)
 return part('主线引导',232,1272,shadow(
  rect(-204,-36,408,72,paper,'#b48555',1.3)+path('M-196 -27H196M-196 27H196','none','#ba8a4b70',1.6)+
  rod(-205)+rod(205)+stamp(-166,0,'令')+txt(-128,0,title,31,'#33272a','start','print')+num(103,0,amount,27,'#9f3927')+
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
function bottom(kind){
 const city=kind==='city'
 const bar=path('M0 1342Q92 1333 198 1344H626Q735 1333 824 1342V1465H0Z','#25293bee')
  +path('M0 1342Q92 1333 198 1344H626Q735 1333 824 1342','none','#ddb777',3)+ripple(0,1438,824,27)
 const chat=part('聊天',412,1400,
   rect(-219,-34,66,32,'#35796e','none',0,5)+txt(-186,-19,'家臣',22,white,'middle','print')+txt(-138,-20,'青竹驿已送来木材',24,white,'start')
  +rect(-219,10,66,32,'#a74833','none',0,5)+txt(-186,25,'军报',22,white,'middle','print')+txt(-138,24,'白川关发现敌军',24,white,'start'))
 return bar+chat+corner(true,'hero',labels.hud_nav_hero)+corner(false,city?'world':'city',city?'世界':kind==='prison'?'主城':'领地',city?'world':'city')
   +part('斗笠',602,1279,disc('ronin',84),kind==='prison'?'city':'prison')
}
function tag(x,y,text,lv=1,color='#347569'){
 const w=text.length*24+58
 return at(x,y,wash(-w/2,-19,w,40,'#262838ce')
  +rect(-w/2+3,-15,32,31,color,'none',0,4)+num(-w/2+19,0,lv,22)+txt(15,0,text,24,white,'middle','print'))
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
   +meter(523,1071,86,.49)+at(569,1028,disc('build',55))
 if(kind==='world')return loc(413,590,'白川关',6,'#bd472d')+loc(169,784,'鹤见港',5,'#ac722a')+loc(799,835,'青竹驿',3,'#ac722a')
    +loc(238,1258,'稻荷村',2,'#ac722a')+loc(602,1293,'赤松城',4)
    +at(459,570,wash(-67,-22,134,44,'#22655b')+txt(-21,0,'行军',24,white,'middle','print')+num(33,0,'8s',23))
}
export function render(kind,step){
 const data=stages[step],early=!!data
 for(const k of Object.keys(parts))delete parts[k]
 let body=scene(kind,step)+profile(kind,early)
 if(!early)body+=upper(kind)+lower(kind)+bottom(kind)
 if(early&&data.out)body+=corner(false,'city','主城','city')
 const task=early?(step===0?'押送囚犯入牢':'建造制材所'):
    kind==='city'?'修建武家屋敷':kind==='world'?'攻占白川关':'押送囚犯入牢'
 body+=quest(task,'0/1')
 return {body,parts:{...parts}}
}
export const head='<svg class="hud" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round"><defs>'+defs+scales+'</defs>'
