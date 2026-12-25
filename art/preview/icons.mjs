export const g=(attributes,body)=>'<g '+attributes+'>'+body+'</g>'
export const circle=(x,y,r,fill,s='none',w=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+w+'"/>'
export const rect=(x,y,w,h,fill,s='none',sw=0,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+sw+'"/>'
export const path=(d,fill,s='none',w=0)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+w+'"/>'

// Commissioned objects have one legible outline at HUD size. The same inlaid
// designs serve on pale ledgers and on the lacquered, dark navigation rails.
const ink='#172837',blue='#45667b',gold='#d3aa64',leaf='#78a596',paper='#f7e9c8',
      rust='#b24b35',red='#8c3426',bronze='#966135',steel='#b4c7c5',none='none'
const shape=(d,c=paper,s=ink,w=2)=>path(d,c,s,w)
const line=(d,c=ink,w=2)=>path(d,none,c,w)
const pair=body=>body+g('transform="translate(64 0) scale(-1 1)"',body)
const rotate=(a,body)=>g('transform="rotate('+a+' 32 32)"',body)
const rays=(n,body)=>Array.from({length:n},(_,i)=>rotate(360*i/n,body)).join('')
const disc=(x,y,r,c=gold)=>circle(x,y,r,c,ink,2)
const blossom=rays(5,circle(32,24,5,paper))+circle(32,32,3,gold)
const roof=(y,w)=>g('transform="translate(32 '+y+') scale('+w+' '+w+')"',
 shape('M-28 4L-19 2L0 -11L19 2L28 4L19 9H-19Z',blue)+line('M-25 3L-16 2L0 -9L16 2L25 3',gold,2.5))
const castle=rect(12,34,40,21,paper,ink,2)+rect(18,20,28,17,paper,ink,2)+rect(22,10,20,14,paper,ink,2)+
  line('M22 51V44M42 51V44M26 31V23M38 31V23M32 16V2',ink,3)+shape('M32 3H50L45 7L50 11H32Z',rust,ink,1)+
  roof(17,.64)+roof(29,.87)+roof(41,1.1)+shape('M10 53H54L59 60H5Z',gold)+rect(29,49,6,9,ink)
const helm=shape('M11 27L5 48L18 56L32 47L46 56L59 48L53 27Z',blue)+
  pair(line('M12 34L24 38M10 40L22 45M8 46L19 51',gold,2))+
  shape('M14 27Q16 8 32 8Q48 8 50 27Z',blue)+shape('M18 32H46L43 48L32 59L21 48Z',ink)+
  shape('M5 5Q11 26 32 21Q53 26 59 5Q55 28 37 30H27Q9 28 5 5Z',gold)+
  shape('M32 10L40 23L32 34L24 23Z',gold)+path('M32 14L36 22L32 27L28 22Z',paper)+
  shape('M17 27L32 30L47 27L59 35L42 35L32 33L22 35H5Z',rust)+
  pair(path('M20 37L30 39L26 42Z',paper)+line('M23 45L30 48',gold))+line('M28 52H36',gold)
const gem=shape('M36 59C18 54 8 42 9 29C9 6 36 -2 50 13C64 28 49 44 37 39Q21 35 27 46Q30 53 36 59Z',leaf)+
  line('M15 33Q12 19 28 13',paper,3)+disc(35,23,6,ink)
const rice=rotate(17,line('M24 61Q33 34 33 6',bronze,4)+
  [8,18,28,38].map((y,i)=>g('transform="translate('+(1-i)+' '+y+')"',pair(
    shape('M31 12Q18 11 19 -2Q29 0 31 12Z',gold,ink,1.6)))).join('')+
  shape('M24 60Q5 53 5 32Q19 38 24 60Z',leaf)+shape('M27 58Q31 43 53 37Q48 51 27 58Z',leaf))
const log=(x,y)=>g('transform="translate('+x+' '+y+')"',shape('M-8 -6L19 -21Q28 -23 31 -13L30 -5L6 9Z',bronze)+
  line('M3 -6L23 -16M8 0L27 -10',gold)+disc(0,0,10)+circle(0,0,5,none,bronze,2))
const blade=shape('M12 47Q44 27 60 3Q60 15 47 29L19 53Z',steel)+
  line('M20 47Q42 30 54 15',paper,3)+shape('M3 55L18 43L22 47L8 61Z',rust)+line('M11 39L26 55',gold,5)
const coin=disc(32,32,27)+circle(32,32,22,none,bronze,2.4)+rect(23,23,18,18,ink,bronze,3)+
  rays(4,path('M31 12H34V20H31ZM26 14H39V17H26Z',bronze))
const box=shape('M6 21H58V53H6Z',bronze)+shape('M4 14H60V27H4Z',rust)+
  line('M7 29H57M7 50H57',gold)+rect(15,14,5,39,gold,ink,1.6)+rect(44,14,5,39,gold,ink,1.6)+
  shape('M32 23L40 31L32 39L24 31Z',gold)+disc(32,31,2,ink)
const bowl=shape('M16 16H48L40 26Q55 32 53 51Q52 59 32 60Q12 59 11 51Q9 32 24 26Z',blue)+
  shape('M19 23H45V29H19Z',gold)+line('M21 27L12 33M43 27L52 33',gold,3)
const motifs={
  portrait:helm,hero:helm,gem,jade:gem,city:castle,coin,food:rice,
  wood:log(25,29)+log(13,49)+log(34,51),
  herb:shape('M32 53C30 40 5 50 4 16Q29 20 32 44Q29 18 54 5Q61 35 39 40Q49 34 61 36Q52 55 34 53L32 61Z',leaf)+
    line('M13 26Q26 38 31 49L49 17M34 50L52 41',ink,2),
  sword:g('transform="translate(64 0) scale(-1 1)"',blade)+blade,
  build:rotate(-36,shape('M28 17H36V60H28Z',bronze)+shape('M5 10H59V31H5Z',gold)+
    rect(13,10,5,21,bronze,ink,2)+rect(46,10,5,21,bronze,ink,2)+line('M21 15H43',paper,2)),
  gift:box,
  quest:rotate(9,shape('M12 7H51V54H12Z')+shape('M8 6H54Q60 12 54 15H8Z',gold)+shape('M10 49H55Q60 56 55 58H10Z',gold)+
    line('M19 23H43M19 30H34M19 37H29',ink,3)+rect(36,34,11,11,rust)),
  star:disc(32,32,25,blue)+circle(32,32,21,none,gold,2)+
    rays(5,shape('M32 5L39 24L32 30L25 24Z',gold,ink,1.6))+blossom,
  alliance:rotate(-17,shape('M16 5V58H12V5Z',gold)+shape('M16 8H43L38 20L43 33H16Z',red)+disc(26,21,5))+
    rotate(13,shape('M30 4H34V60H30Z',gold)+shape('M34 8H59L54 22L59 36H34Z',leaf)+disc(44,22,6,ink)),
  mail:rotate(-7,shape('M5 15H59V51H5Z')+line('M5 51L32 28L59 51',bronze,1.8)+shape('M5 15L32 37L59 15Z',paper,bronze,2)+rect(26,28,12,12,rust,red,1.5)),
  bag:bowl+g('transform="translate(10 21) scale(.69)"',blossom),
  world:shape('M4 15L22 7L42 14L60 6V48L42 57L22 50L4 58Z')+
    path('M23 9L42 16V55L23 48Z',gold)+path('M7 38L16 22L22 30L30 15L43 40L27 32L19 41Z',leaf)+
    line('M22 8V49M42 15V56',bronze)+line('M11 47L33 39L49 21',red,2.5)+disc(49,21,5,rust),
  ronin:shape('M18 46L26 39H38L46 46L59 54V60H5V54Z',blue)+shape('M18 24H46V38L36 47H28L18 38Z',ink)+
    shape('M2 28L27 8H37L62 28L49 31H15Z',gold)+line('M12 28L28 12M51 28L36 12M32 12V29',bronze)+line('M21 33H27M37 33H43',paper,2),
  horse:shape('M11 57Q21 43 18 34L10 30L3 21L20 12L19 3L31 9L41 5L40 11L51 14L45 16Q60 30 58 57Z',bronze)+
    path('M32 12Q50 24 52 53H40Q49 35 32 12Z',ink)+line('M11 19L16 31M26 10L30 25L18 32M30 25L42 35',paper,2.4)+circle(22,18,2.5,ink),
  search:rotate(-46,shape('M28 35H36V61H28Z',bronze)+disc(32,23,21)+disc(32,23,16,blue)+line('M22 22Q23 14 31 13',paper,2.8)),
  clinic:rect(11,22,42,33,paper,ink,2)+rect(19,26,26,29,blue,ink,2)+roof(17,1.07)+line('M7 57H57M28 27V54M36 27V54',ink,4)+rect(23,30,18,10,red),
  fan:shape('M3 22Q32 -5 61 22L34 57H30Z',paper)+shape('M3 22Q32 -5 61 22L54 31Q32 10 10 31Z',rust)+
    line('M32 56L13 16M32 56L23 11M32 56V9M32 56L41 11M32 56L51 16',bronze,1.6)+disc(32,54,4),
  lantern:rect(20,5,24,52,ink,gold,1.4)+shape('M19 10H45Q61 31 45 52H19Q3 31 19 10Z',rust)+
    line('M18 14H46M14 21H50M13 30H51M14 39H50M18 47H46M32 54V62',gold,2.3),
  help:disc(32,32,26,blue)+line('M22 24Q22 15 32 15Q43 15 42 24Q42 29 32 34V40',paper,4)+circle(32,48,3,paper),
  potion:bowl+path('M30 34H34V41H41V45H34V52H30V45H23V41H30Z',paper)+rect(22,8,20,9,bronze,ink,2)
}
let useSymbols=false
export function emblems(leader){
  useSymbols=true
  return Object.entries(motifs).map(([k,v])=>'<g id="edo-'+k+'">'+(k==='portrait'?
    '<svg width="64" height="64" viewBox="0 0 64 64" overflow="hidden"><image href="'+leader+'" x="0" y="0" width="64" height="64" preserveAspectRatio="xMidYMid slice"/></svg>':v)+'</g>').join('')
}
export function icon(name,x,y,size){
  const id=Object.prototype.hasOwnProperty.call(motifs,name)?name:'help'
  return g('transform="translate('+(x-size/2)+' '+(y-size/2)+') scale('+size/64+')" stroke-linejoin="round" stroke-linecap="round"',
    useSymbols?'<use href="#edo-'+id+'"/>':motifs[id])
}
export const defs=Object.entries({
 paper:['#f8edd2','#e5d4ae'],red:['#a64231','#802d26'],indigo:['#223c48','#12212e'],
 stone:['#94c3ae','#477f78'],shell:['#659380','#214f4c'],
 jade:['#70a49a','#3a716a'],gold:['#e2c489','#a27a4b'],wood:['#875337','#422d27'],
 fade:['#122636fa','#243742e0'],strip:['#142a36f5','#182934e3']
}).map(([id,c])=>'<linearGradient id="'+id+'" x2="'+(id==='fade'?1:0)+'" y2="'+(id==='fade'?0:1)+'">'+c.map((f,i)=>'<stop offset="'+i+'" stop-color="'+f+'"/>').join('')+'</linearGradient>').join('')
