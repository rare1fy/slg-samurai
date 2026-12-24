import {g,path,rect,circle,icon,defs} from './icons.mjs'
const white='#fff8e7',navy='#232a3d',jade='url(#jade)',paper='url(#paper)',red='url(#red)',gold='#f4d390'
const txt=(x,y,str,sz=27,c=white,anchor='middle',font='title')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" dominant-baseline="central" color="'+c+'" fill="'+c+'" class="'+font+'" font-size="'+sz+'">'+str+'</text>'
const num=(x,y,str,sz=27,c=white,a='middle')=>txt(x,y,str,sz,c,a,'number')
const brush=(x,y,t,s=31,c=white,a='middle')=>txt(x,y,t,s,c,a,'brush')
const at=(x,y,v)=>g('transform="translate('+x+' '+y+')"',v)
const shadow=v=>g('class="shadow"',v)
const label=(x,y,t,s=28)=>g('class="floating"',txt(x,y,t,s,white,'middle','print'))
const badge=(x,y,n)=>n?at(x,y,circle(0,0,n===true?10:16,'#d9392b',white,2.4)+(n===true?'':num(0,0,n,21))):''
const meter=(x,y,w,f)=>rect(x,y,w,12,navy,white,1.5,6)+rect(x+2,y+2,(w-4)*f,8,jade,'none',0,5)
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
const disc=(ico,size=71,c=paper)=>shadow(at(0,0,g('transform="scale('+size/80+')"',
 circle(0,1,40,'#5b3e2f66')+circle(0,-1,39,c)+path('M-33 8A34 34 0 1 1 31 12','none','#90673d89',1.9)
 +path('M-25 21Q0 44 25 21Q4 51 -25 21Z','#a42f2399')+icon(ico,0,-3,64))))
function tag(x,y,text,lv=1,color='#347569'){
 const w=text.length*24+58
 return at(x,y,wash(-w/2,-19,w,40,'#262838ce')
  +rect(-w/2+3,-15,32,31,color,'none',0,4)+num(-w/2+19,0,lv,22)+txt(15,0,text,24,white,'middle','print'))
}
export { white,navy,jade,paper,red,gold,txt,num,brush,at,shadow,label,badge,meter,mon,wash,jewel,ripple,scales,stamp,disc,tag }
