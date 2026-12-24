/** Original symbols drawn on a 64-unit square for the HUD mockup. */
const ink='#251921',gold='url(#gold)',paper='url(#paper)',red='url(#red)',blue='url(#indigo)',jade='url(#jade)',wood='#bf7135'
export const g=(attributes,body)=>'<g '+attributes+'>'+body+'</g>'
export const circle=(x,y,r,fill,s=ink,w=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+w+'"/>'
export const rect=(x,y,w,h,fill,s=ink,sw=2,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+sw+'"/>'
export const path=(d,fill,s=ink,w=3)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+w+'"/>'
export const pen=(d,c=ink,w=3)=>path(d,'none',c,w)
const cp=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const rot=(a,b)=>g('transform="rotate('+a+' 32 32)"',b)
const double=b=>b+g('transform="translate(64) scale(-1 1)"',b)
export const tomoe=(c='#fff0c4',r=false)=>circle(32,32,29,'none',c,3)+cp(3,i=>rot(120*i,path('M32 7C16 7 6 20 8 35C9 43 14 46 20 45C31 43 31 29 21 27C16 26 16 13 32 7Z',c,'none')))+(r?circle(32,32,4,c,'none'):'')
const dot=(x,y,r=2,c='#fff2bc')=>circle(x,y,r,c,'none')
const helm=path('M11 34Q10 10 32 9Q54 10 53 34L60 48L46 50L45 33H19L18 50L4 48Z',blue)
 +double(path('M10 33L19 35L17 46L7 44Z',red)+pen('M9 40L17 42','#ee9a51',2))
 +path('M10 30Q32 25 54 30L58 35Q32 32 6 35Z','#252638','#201626',2)
 +pen('M17 23Q19 16 25 15','#858abc',2)
 +path('M12 5Q32 29 52 5Q51 22 32 26Q13 22 12 5Z',gold,'#372022',2.8)
 +path('M32 20L37 26L32 31L27 26Z',gold,ink,1.5)
const face=path('M13 60L16 47L48 47L51 60Z',red)+rect(14,26,36,28,'#ffca8b',ink,3,7)+rect(21,35,4.7,10,ink,'none',0,2)+rect(38,35,4.7,10,ink,'none',0,2)+dot(20,47,2.8,'#ee9269')+dot(44,47,2.8,'#ee9269')+pen('M23 54L41 54','#8b3829',2)
const log=(x,y)=>path('M'+x+' '+y+'l23 -10q12 -2 12 15l-26 12Z',wood)+circle(x+4,y+7,9,'#fac675')+circle(x+4,y+7,4,'none','#b86a3d',2)+pen('M'+(x+13)+' '+(y+2)+'l16 -6','#f2a258',2)
const bud=path('M31 58Q20 30 2 28Q-1 56 31 58Z','#70aa4f')+path('M30 54Q9 19 33 3Q57 23 30 54Z','#98cc63')+path('M30 57Q34 22 62 22Q59 53 30 57Z','#46a16d')+pen('M32 59V19M31 56L51 34M31 57L11 38','#266049',3)
const roof=(y,w)=>g('transform="translate(32 '+y+') scale('+w+' 1) translate(-32)"',path('M17 0H47Q51 10 62 8Q54 17 32 16Q10 17 2 8Q14 10 17 0Z',blue,ink,3)+pen('M7 11Q32 17 57 11','#e8bf68',2))
const blade=path('M28 39L28 11L33 0L37 11V39Z','#f5f3d7')+path('M32 36L33 9L36 12V36Z','#94aeba','none')+rect(28,39,9,22,red,ink,2,2)+rect(20,37,25,6,gold,ink,2,2)+pen('M30 48L35 53M30 55L34 59','#ffd392',2)
const scroll=rect(10,10,43,44,paper,ink,3,2)+rect(5,6,53,9,gold,ink,3,3)+rect(5,49,53,9,gold,ink,3,3)+pen('M18 23H43M18 30H34M18 37H28','#6c4328',3)+circle(45,40,10,red,ink,2)+pen('M41 40L44 44L51 35','#fff8c8',3)
const knot=path('M32 38Q8 37 13 28Q18 22 32 38Q48 22 51 28Q56 37 32 38M32 37L21 48M32 37L43 48','none','#8f221d',4)+dot(32,37,3,'#ffcf63')
const flag=rect(10,4,5,56,gold,ink,2)+path('M16 9Q27 2 40 9Q53 15 59 7L57 42Q49 51 37 44Q27 38 16 44Z',red)+g('transform="translate(23 13) scale(.45)"',tomoe())
const crest=path('M6 10Q31 5 58 10L55 38L32 60L9 38Z',blue)+g('transform="translate(12 9) scale(.625)"',tomoe('#ffd77c'))
const icons={
 coin:circle(32,32,27,gold,'#4f281c',4)+circle(32,32,20,'none','#ac5e28',3)+rect(24,24,16,16,'#804528','#ffe8a2',3,1)+pen('M9 32Q10 15 28 9','#fff6b8',3),
 gift:rect(7,21,50,37,red,ink,3,5)+rect(3,14,58,15,red,ink,3,4)+rect(25,17,14,41,gold,ink,2)+path('M32 16Q7 -5 9 9Q9 19 32 16Q56 19 55 9Q56 -5 32 16Z',gold,ink,3)+circle(32,16,6,gold,ink,2)+pen('M12 21H21M44 21H52','#ffb883',3)+dot(16,39)+dot(48,47),
 fan:path('M3 25Q32 -10 61 25L32 52Z',red)+pen('M17 15L32 52L47 15M32 50V10M7 26L32 52L57 26','#ffcd61',2)+path('M11 34Q32 17 53 34L32 52Z',paper,ink,2)+pen('M15 33L38 58M49 33L26 58M32 30V52','#773729',3)+dot(32,52,3,'#fff6a3'),
 star:path('M32 2L41 21L62 24L47 39L50 60L32 50L14 60L17 39L2 24L23 21Z',gold,ink,3.5)+path('M32 10L35 27L51 28L32 35L12 28L27 26Z','#fff4a8','none')+path('M32 35L43 39L46 52L32 45Z','#e89131','none'),
 horse:path('M8 51Q10 39 26 31L12 36Q9 37 5 29L21 15L22 3L33 10L48 6L45 14Q56 18 59 30L54 29L60 41L52 39L55 52L52 58H7Z',paper,ink,3)+pen('M15 24L24 34Q53 25 36 14','#bd4426',4)+dot(24,20,2,ink)+pen('M48 53Q52 32 42 25L40 14',ink,3),
 ronin:path('M11 57Q13 42 25 42L39 42Q51 42 53 57Z',blue)+circle(32,30,16,'#f4c38a')+path('M12 33L52 33L45 45L30 51L18 44Z','#2f2634')+path('M3 27Q11 19 32 4Q53 19 61 27L62 31Q32 24 2 31Z',gold)+pen('M15 23L31 9L25 23M43 22L33 9L52 24','#a8622a',2)+path('M17 46Q31 52 46 46L40 55H24Z',red,ink,2),
 help:path('M6 29L17 16L30 21L46 16L59 30L48 44L36 54L25 51L17 45Z',paper)+path('M9 10L23 16L13 42L0 36Z',red)+path('M55 10L41 16L51 42L64 36Z',blue)+pen('M44 19L33 20L23 30Q24 36 31 33L36 30L48 42M19 39L30 49M27 37L40 49','#894930',3),
 leaf:bud,
 vip:crest,
 portrait:face+helm,
 sword:rot(45,blade)+rot(-45,blade),
 energy:path('M30 4L7 37L27 36L20 60L58 21L36 22L49 4Z',gold,'#472326',4)+pen('M34 9H40L33 16','#fff0af',3),
 gem:path('M14 9H49L62 25L32 57L2 25Z','#47b7d5',ink,4)+path('M2 25L32 57L62 25Z','#4189ba',ink,2)+path('M19 25L31 9L45 25L32 55Z','#81eeec','#1c5581',2)+pen('M10 24L17 14L26 14M23 24L31 15','#edffff',3),
 food:path('M16 20L14 8L29 12L50 8L47 20Q67 54 50 57Q32 61 14 57Q-3 54 16 20Z','#dda557')+path('M12 20Q12 10 21 12Q23 1 33 6Q42 1 46 13Q55 10 53 21Z','#fff8da',ink,2.6)+pen('M10 22Q32 31 54 22','#804426',3)+pen('M33 51V32M24 33L41 49M42 33L24 49M21 40H45','#583127',3.3),
 wood:log(12,20)+log(6,39)+log(22,43),
 herb:bud+path('M17 47L41 52L41 59L17 54Z',red,ink,2),
 build:rot(41,rect(27,18,10,43,wood,ink,3,3)+rect(10,6,44,23,gold,ink,3,5)+pen('M17 8V26M47 8V26','#995229',3)+pen('M23 11H41','#fff1c3',3)),
 tech:rot(-14,scroll),
 train:rot(-42,blade)+rot(42,blade),
 quest:rot(10,scroll),
 mail:rot(-8,rect(4,12,56,41,paper,ink,3,4)+pen('M6 49L27 32M57 49L37 32','#ab6940',2)+path('M4 15L32 37L60 15Z','#fff5d7',ink,2.5)+circle(32,35,7,red,ink,2)),
 chat:path('M18 21H50Q62 21 62 32V43Q62 51 54 51V60L42 51H18Z',jade)+path('M14 6H39Q50 6 50 17V29Q50 42 37 42H23L10 52L11 41Q2 40 2 31V18Q2 6 14 6Z',paper)+[14,26,38].map(x=>dot(x,24,3,ink)).join(''),
 bag:path('M21 18L13 5L32 9L49 5L44 18Q76 59 32 59Q-10 59 21 18Z',red)+pen('M19 18Q32 24 45 18','#ffc958',5)+circle(31,41,12,gold,ink,2)+rect(27,37,8,8,'#92442b',ink,1),
 rank:path('M10 21L19 47H46L54 21L42 28L32 10L22 28Z',gold)+rect(16,45,32,9,gold,ink,3,3)+[10,32,54].map((x,i)=>circle(x,i===1?10:21,5,red,ink,2)).join('')+path('M32 25L39 34L32 41L25 34Z',red,ink,2),
 collect:rect(5,12,54,42,wood,ink,3,6)+rect(5,14,54,19,'#e69f4f',ink,3,5)+rect(11,11,6,44,gold,ink,2)+rect(47,11,6,44,gold,ink,2)+rect(25,28,14,13,gold,ink,2,2)+dot(32,34,2,ink),
 more:cp(4,i=>rect(7+27*(i%2),7+27*Math.floor(i/2),22,22,[red,gold,gold,blue][i],ink,3,4)),
 search:rot(-40,rect(26,33,12,30,wood,ink,3,3)+circle(32,25,21,gold)+circle(32,25,15,'#88d5da',ink,2)+pen('M23 24Q23 17 32 16','white',3)),
 march:flag,
 rally:rot(22,blade)+rot(-22,blade)+g('transform="translate(9 19) scale(.72)"',crest),
 report:rot(-12,scroll)+g('transform="translate(30 13) scale(.63)"',rot(37,blade)),
 city:rect(11,34,42,20,paper)+rect(18,16,28,16,paper)+roof(25,1)+roof(9,.75)+pen('M21 6L26 10H38L43 6','#ffcb65',4)+rect(25,44,14,12,red)+rect(5,54,54,6,'#8790a2',ink,2)+pen('M17 45V48M47 45V48',ink,3),
 hero:rect(18,28,28,28,'#313140')+pen('M22 38L29 40M42 38L35 40','#ffe0a2',3)+path('M18 45L32 48L46 45L45 55L32 60L19 55Z',red)+pen('M25 51L32 54L39 51','#fca854',2)+helm,
 clinic:rect(10,16,44,40,'#3c2b2b')+cp(4,i=>rect(11+12*i,19,6,37,'#e8ad65',ink,2))+roof(4,1)+rect(6,52,52,7,wood,ink,2)+rect(21,36,22,14,gold,ink,2,2)+circle(32,43,2.5,ink,1),
 world:path('M3 15L21 7L42 15L60 7V49L42 57L21 49L3 57Z',paper)+pen('M21 9V47M42 17V54','#c28b52',2)+path('M5 44L16 28L21 37L29 30L42 48L21 44Z','#58a490',ink,1.5)+path('M41 39Q14 8 41 3Q68 8 41 39Z',red,ink,2.5)+dot(41,16,5),
 alliance:rot(18,g('transform="translate(3 2) scale(.85)"',flag))+rot(-25,g('transform="translate(1 8) scale(.79)"',flag.replace(red,jade)))+g('transform="translate(16 23) scale(.57)"',crest),
 mon:tomoe(),
 seal:rect(5,4,54,56,red,'#5e1d19',3,5)+g('transform="translate(7 7) scale(.78)"',tomoe('#fff4ca')),
}
export function icon(name,x,y,size) {
 if (!(name in icons)) throw Error(name)
 return g('transform="translate('+(x-size/2)+' '+(y-size/2)+') scale('+size/64+')"',icons[name])
}
export const defs=Object.entries({
 gold:['#fff4a0','#ffcf58','#d08022'],indigo:['#716988','#393955','#1d1d31'],
 red:['#ff7950','#d93b26','#922019'],jade:['#62d7bc','#268a82','#154a51'],
 paper:['#fffadc','#ffe7b5','#e9b773'],ink:['#463541','#2b2431','#1e1c29'],
 active:['#ff7140','#c23523','#8a211f'],copper:['#ffebb2','#dc9b4a','#a5682c'],
 ebony:['#4a3640','#342330','#251b27']
}).map(([id,c])=>'<linearGradient id="'+id+'" x2="0" y2="1">'+c.map((f,i)=>'<stop offset="'+i/2+'" stop-color="'+f+'"/>').join('')+'</linearGradient>').join('')
