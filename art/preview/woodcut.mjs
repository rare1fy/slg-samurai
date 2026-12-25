import {g,path,rect,circle,icon} from './icons.mjs'
const white='#fff3d9',navy='#142936',jade='url(#jade)',paper='url(#paper)',red='url(#red)',gold='#d7b476'
const txt=(x,y,str,sz=27,c=white,anchor='middle',font='title')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" dominant-baseline="central" color="'+c+'" fill="'+c+'" class="'+font+'" font-size="'+sz+'">'+str+'</text>'
const num=(x,y,str,sz=27,c=white,a='middle')=>txt(x,y,str,sz,c,a,'number')
const brush=(x,y,t,s=31,c=white,a='middle')=>txt(x,y,t,s,c,a,'brush')
const at=(x,y,v)=>g('transform="translate('+x+' '+y+')"',v)
const shadow=v=>g('class="shadow"',v)
const label=(x,y,t,s=28)=>g('class="floating"',txt(x,y,t,s,white,'middle','print'))
const badge=(x,y,n)=>n?at(x,y,n===true?
 path('M0 -12L12 0L0 12L-12 0Z','#b33a29',white,2.2)+circle(0,0,2.7,white):
 rect(-16,-15,32,30,'#a83525',white,1.6)+num(0,0,n,21)):''
const meter=(x,y,w,f)=>rect(x,y,w,13,navy,gold,1.4)+rect(x+2,y+2,(w-4)*Math.min(1,Math.max(0,f)),9,jade)
// Dyed crests, fine gilt rules and slate-blue lacquer.
const mon=(x,y,s,c=gold)=>at(x,y,g('transform="scale('+s/64+')"',
 circle(0,0,29,'none',c,2.8)+[0,120,240].map(a=>g('transform="rotate('+a+')"',path('M0 -24C-19 -25 -30 -5 -22 8C-16 17 -5 12 -6 4C-6 -3 -16 -4 -16 -10Q-15 -20 0 -24Z',c))).join('')))
const wash=(x,y,w,h,c='url(#strip)')=>at(x,y,
 path('M5 0H'+(w-5)+'L'+w+' 5V'+(h-5)+'L'+(w-5)+' '+h+'H5L0 '+(h-5)+'V5Z',c)+
 path('M5 1H'+(w-5)+'M5 '+(h-1)+'H'+(w-5),'none','#ecd2a071',1.25))
const jewel=icon('gem',-66,0,46)
const ripple=(x,y,w,h)=>g('opacity=".088"',rect(x,y,w,h,'url(#waves)'))
const scales='<pattern id="waves" patternUnits="userSpaceOnUse" width="54" height="27">'+
 [[0,27],[54,27],[27,40.5],[27,13.5],[0,0],[54,0]].map(([x,y])=>at(x,y,[24,18,12,6].map(r=>path('M-'+r+' 0a'+r+' '+r+' 0 0 1 '+2*r+' 0','none',gold,1.8)).join(''))).join('')+'</pattern>'
const stamp=(x,y,t)=>at(x,y,g('transform="rotate(-5)"',rect(-23,-23,46,46,'#a33829')+rect(-19,-19,38,38,'none','#f1dcb2',1.3)+brush(0,1,t,33)))
const disc=(ico,size=71,c=navy)=>shadow(at(0,0,g('transform="scale('+size/80+')"',
 path('M-38 -24L-24 -38H24L38 -24V24L24 38H-24L-38 24Z',c,gold,2)+
 path('M-34 -21L-21 -34H21L34 -21M-34 21L-21 34H21L34 21','none','#b2935e88',1.4)+icon(ico,0,0,57))))
function tag(x,y,text,lv=1,color='#366b66'){
 const w=text.length*24+58
 return at(x,y,wash(-w/2,-19,w,40,'#102530ea')
  +rect(-w/2+3,-16,32,33,color)+num(-w/2+19,0,lv,22)+txt(15,0,text,24,white,'middle','print'))
}
export { white,navy,jade,paper,red,gold,txt,num,brush,at,shadow,label,badge,meter,mon,wash,jewel,ripple,scales,stamp,disc,tag }
