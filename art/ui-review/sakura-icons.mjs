// Original 64-unit silhouettes for the spring city. Flat fills keep the small HUD legible.
const ink='#263058',blue='#5367a6',navy='#384780',aqua='#98d7eb',sky='#c9ebf6',steel='#7196c7'
const jade='#45c3a0',green='#268686',mint='#a1f3c1',ivory='#fff5d8',paper='#fffdf5',shade='#efc78b'
const red='#ee4752',ruby='#b8294d',pink='#ff9885',gold='#ffcd48',amber='#e68832',sun='#fff197',wood='#b95e39'
const path=(d,f,w=2.65)=>'<path d="'+d+'" fill="'+f+'" stroke-width="'+w+'"/>'
const patch=(d,f)=>path(d,f,0)
const line=(d,f=ink,w=2.2)=>'<path d="'+d+'" stroke="'+f+'" stroke-width="'+w+'" fill="none"/>'
const oval=(x,y,rx,ry,f,w=2.5)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" stroke-width="'+w+'"/>'
const dot=(x,y,r,f,w=0)=>oval(x,y,r,r,f,w)
const t=(xf,body)=>'<g transform="'+xf+'">'+body+'</g>'
const flip=body=>t('translate(64 0) scale(-1 1)',body)
const glint=(x,y,s=1)=>t('translate('+x+' '+y+') scale('+s+')',path('M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8Z',sun,1.65))
const bloom=(x,y,s,f=ivory)=>t('translate('+x+' '+y+') scale('+s+')',[0,72,144,216,288].map(a=>t('rotate('+a+')',patch('M0 0Q-8-5-3-10L0-8L3-10Q8-5 0 0',f))).join('')+dot(0,0,1.6,amber))
const grain=(x,y,a)=>t('translate('+x+' '+y+') rotate('+a+')',path('M0 7Q-9 2-2-7Q8-5 5 2Q4 6 0 7Z',gold,2.25)+patch('M0 6Q-6 2-2-4L1-3Q-2 0 0 6',sun))
const log=(x,y)=>t('translate('+x+' '+y+')',path('M0-10L20-17C27-19 34-9 28 0Q27 3 24 4L2 11Z',wood)+patch('M3-9L20-16Q27-18 29-11L6-3Z','#ef9952')+line('M9-7L22-12',shade,2.5)+line('M12 1L20-2')+oval(0,0,9.5,10.5,shade)+patch('M-7 2Q-8-9 2-9Q6-8 8-3Q-3-8-7 2',ivory)+line('M-2 5Q-9-1-2-5Q4-7 5 0T0 6Q-3 4-1 1',wood,1.9))
const ingot=(x,y)=>t('translate('+x+' '+y+')',path('M0 11L4 0L22-7L30-3L34 8L15 16Z',steel)+path('M0 11L4 0L12 3L15 16Z',aqua,2.15)+path('M4 0L22-7L30-3L12 3Z',paper,2.15)+line('M16 4L27 0',sky,2)+patch('M20 5L24 3L25 10L21 12Z',sky))
const katana=path('M24 38Q45 19 58 5Q56 23 31 45Z',paper)+patch('M28 39Q46 27 55 13Q51 25 30 43Z',aqua)+
 path('M22 37L28 43L13 59Q9 60 5 54Z',red)+line('M10 51L16 54M14 47L20 50M18 43L24 46',ivory,2.1)+
 path('M16 36L20 32L35 46L31 50Z',gold)+line('M20 35L24 39',sun,2)+path('M5 52L8 49L16 57L13 60Q8 59 5 52Z',gold,2.2)
const icons={
 food:path('M15 60L31 31L38 33L23 61Z',amber)+path('M23 48Q4 38 6 20Q14 22 21 31Q19 15 29 6Q31 26 36 36Z',jade)+
 line('M11 28L25 45M26 18L27 32',mint,2.7)+path('M27 46Q43 24 60 26Q54 43 30 48Z',jade)+line('M34 43L52 31',mint,2.5)+
 path('M20 44Q29 7 52 12L54 17Q35 16 27 46Z',gold)+grain(53,14,-46)+grain(43,20,-48)+grain(42,8,-71)+
 grain(33,14,3)+grain(35,28,-55)+grain(24,23,-6)+grain(30,37,-61)+grain(19,33,-15)+
 path('M14 41L20 36L34 46L30 53Z',red)+line('M19 41L27 46',pink,2.5),
 wood:path('M27 23Q22 3 8 6Q5 18 27 23Z',jade)+path('M26 21Q24 6 37 3Q43 14 26 21Z',mint)+
 log(19,34)+log(11,47)+log(30,43)+log(23,28)+line('M12 10L19 15',mint,2),
 iron:ingot(26,32)+ingot(4,30)+ingot(24,43)+ingot(14,15)+glint(52,11,1.02)+glint(8,19,.62),
 gem:path('M35 5C53 3 63 23 56 39C50 55 29 62 11 55Q8 53 13 51C24 49 29 45 31 41C7 36 13 7 35 5ZM34 17C27 17 26 28 34 29C42 29 43 17 34 17Z',jade)+
 patch('M16 54Q45 55 50 29Q55 19 49 12Q62 26 53 42Q43 58 16 54',green)+patch('M18 25Q17 12 32 8Q46 6 50 18Q35 7 25 21Z',mint)+line('M23 17Q26 12 32 11',paper,3.6)+line('M40 34Q46 30 45 24',mint,2.6)+glint(51,44,.9),
 sword:flip(katana)+katana+glint(31,10,.65),
 fan:path('M30 49L30 58L36 58L35 47Z',gold)+path('M31 52L4 27Q4 18 12 18Q12 10 21 11Q25 5 32 9Q39 5 43 11Q52 10 52 18Q60 18 60 27L34 52Z',red)+
 patch('M6 27L13 20L29 46ZM15 18L22 13L30 45ZM24 12L32 11V46ZM35 11L42 12L34 46ZM45 14L51 19L35 46ZM53 20L58 26L37 45Z',ivory)+
 path('M17 40Q32 29 47 40L34 53H30Z',gold,2.3)+line('M23 38L32 50L41 38M32 49V36',wood,2)+dot(32,50,2.2,ink)+bloom(32,24,.87,sun),
 build:t('translate(-3 6) scale(.96) rotate(34 32 32)',path('M28 21H37L38 59Q32 63 26 59Z',wood)+line('M31 31V54',amber,3)+path('M25 38H39V45H25Z',red)+line('M28 40H35',pink,1.5)+
 path('M12 7Q31 4 52 7L54 28Q33 32 12 28Z',gold)+patch('M14 23Q32 27 52 22V27Q35 30 14 27Z',amber)+line('M18 12H36',sun,3)+
 path('M8 6H16V30H8Q4 16 8 6Z',red)+path('M48 6H56Q60 17 56 30H48Z',red)+line('M11 10V15M52 10V15',ivory,2.4)+path('M26 18L32 12L38 18L32 24Z',paper,2))+glint(10,32,.85),
 research:path('M10 18L44 9L58 47L22 59Q14 61 12 55L5 31Z',navy)+path('M8 40L49 33L55 45L20 56Q11 57 11 51Z',ivory)+
 line('M18 52L45 43',shade,2)+path('M37 46L45 43L49 56L43 54L40 59Z',red,1.9)+
 path('M5 18Q4 13 11 12L43 4L55 37L19 48Q12 49 12 54Z',blue)+patch('M16 14L41 8L49 31Z',steel)+
 path('M5 18Q5 12 14 11L24 46L17 48Q13 49 12 54Z',jade,2.2)+line('M11 17L18 43',mint,2)+
 line('M20 16L41 10M28 40L47 34',gold,1.7)+t('rotate(-16 33 25)',bloom(33,25,1,gold))+glint(52,11,.73),
 gift:path('M8 26H56V53Q56 58 51 58H13Q8 58 8 53Z',red)+patch('M10 30H54V38H10ZM10 51Q38 57 54 42V54L51 56H13Q10 56 10 51Z',ruby)+
 path('M27 31H37V58H27Z',gold,2)+line('M30 39V54',sun,2)+path('M5 19H59V33H5Z',red)+line('M9 23H53',pink,3)+
 path('M30 20Q6 22 11 9Q17-3 32 15Q47-3 53 9Q58 22 34 20Z',gold)+path('M21 18Q12 15 17 11Q21 9 28 18ZM36 18Q45 9 48 12Q52 18 36 18Z',amber,2)+
 path('M25 20Q32 15 39 20V33H25Z',gold,2.25)+line('M29 23H34',sun,2.8)+bloom(18,46,.55)+glint(48,44,.68),
 lantern:path('M29 47H35L39 60L33 59L30 61L25 60Z',gold,2.2)+path('M22 14V8Q32-2 42 8V14Z',navy)+
 path('M20 45H44V53Q32 56 20 53Z',navy)+path('M18 11Q32 7 46 11Q61 26 46 49Q32 53 18 49Q3 31 18 11Z',red)+
 patch('M40 11Q55 32 31 50Q43 50 46 47Q60 27 45 12Z',ruby)+line('M14 21Q32 16 50 21M12 29Q32 25 52 29M13 37Q32 34 51 37M17 45Q32 42 47 45',ruby,1.8)+
 line('M19 14Q32 11 45 14M21 47Q32 49 43 47',gold,2.2)+line('M20 18Q15 25 17 32',pink,3)+bloom(32,30,1.22)+dot(51,16,3.7,gold,1.7)+
 line('M52 19L55 32',ink,2.2)+path('M54 25Q61 30 60 39L55 37L52 39Q49 31 54 25Z',gold,2),
 wanted:t('rotate(-8 32 32)',path('M12 9H52V22L49 25L52 27V54H39L36 50L34 54H12V39L16 36L12 34Z',ivory)+
 patch('M14 10H50V18H14ZM14 45L49 41V48H14Z',shade)+path('M10 5H54Q59 10 54 14H10Q6 11 10 5Z',gold)+line('M14 8H38',sun,2)+
 path('M10 49H54Q59 54 54 58H10Q6 54 10 49Z',gold)+line('M15 52H37',sun,2)+
 patch('M19 42Q19 37 26 36Q22 32 23 27Q18 28 16 31L18 24Q24 21 25 26Q23 19 31 19Q41 16 41 29Q41 34 37 36Q44 37 45 42Z',ink)+
 patch('M25 27L39 26L38 32H26Z',ivory)+line('M27 29L30 30M37 29L34 30',ink,2)+dot(46,40,10,red,2.3)+line('M46 34V41',paper,3.5)+dot(46,45,1.7,paper)),
 siege:path('M13 41H51L58 57H6Z',steel)+line('M13 49H52M21 46L20 49M43 46L44 49',ink,2)+path('M15 30H49V44H15Z',ivory)+
 path('M20 16H44V33H20Z',paper)+path('M32 15V4L47 6L43 10L46 13L32 11Z',red,2.2)+path('M12 21Q25 22 32 11Q39 22 52 21L47 26H17Z',blue)+line('M24 24H40',gold,2)+
 path('M4 34Q23 34 32 24Q41 34 60 34L54 39H10Z',navy)+line('M14 36L24 35M40 35L50 36',aqua,2)+
 path('M25 57V47Q32 40 39 47V57Z',red)+line('M32 46V56M19 41V43M45 41V43',ink,2.2)+dot(32,33,2.5,gold)+glint(9,17,.8),
 alliance:path('M6 27L18 14L29 20L36 17L45 22L55 36L43 50L37 52L13 41Z',shade)+
 path('M9 29L21 19Q24 17 29 20L46 31Q55 38 49 41Q50 46 44 46Q44 51 38 50Q36 55 31 52L14 42Z',ivory)+
 line('M49 41L42 35M44 46L37 40M38 50L32 45',wood,2.2)+path('M47 20L37 17Q33 16 29 20L20 29Q22 36 29 32L34 28L49 40L54 34Z',shade)+patch('M24 29L31 22Q35 18 41 21L36 24L33 24Z',paper)+
 path('M29 10L10 39L3 34V18L13 5Z',red)+path('M35 10L54 39L61 34V18L51 5Z',jade)+line('M23 10L8 32M41 10L56 32',paper,3)+
 path('M12 41Q10 37 16 35Q21 34 20 39Q25 36 26 42Q31 40 31 46L26 52Q22 54 21 49Q15 50 16 45Q11 46 12 41Z',shade,2.3)+line('M20 39L16 44M26 42L21 49',ink,1.8)+glint(32,9,.7),
 mail:t('rotate(-8 32 32)',path('M5 17Q5 14 9 14H55Q59 14 59 17V50Q59 53 55 53H9Q5 53 5 50Z',ivory)+
 patch('M7 19L32 35L57 19V27L32 42L7 26Z',shade)+path('M6 50L26 32H38L58 50Q58 53 55 53H9Q6 53 6 50Z',ivory,2.1)+
 path('M6 17Q6 14 10 14H54Q58 14 58 17L36 35H28Z',paper,2.3)+line('M13 17H50',shade,2)+dot(32,36,10,red,2.3)+bloom(32,36,.67,sun))+glint(53,11,.9),
 bag:path('M21 20L14 9Q18 4 25 8Q33 0 39 8Q46 5 50 10L42 21Z',blue)+line('M25 11L29 18M40 11L36 18',sky,2.2)+
 path('M22 20Q6 25 5 46Q6 59 32 59Q58 59 59 46Q57 26 42 20Z',blue)+patch('M9 50Q48 59 47 25Q58 35 57 46Q53 59 26 57Q12 56 9 50Z',navy)+
 patch('M10 44Q12 31 24 25L18 35Z',steel)+line('M14 44L18 40',sky,2.4)+path('M20 16Q30 19 44 16L46 22Q32 26 18 22Z',gold)+
 path('M38 21Q58 21 55 39L49 40Q55 27 38 26Z',gold,2.2)+path('M46 46L48 35L56 34L61 44L55 45L52 48Z',red,2)+
 dot(40,22,4.5,gold,2.1)+bloom(31,41,1.15,gold),
 quest:t('rotate(10 32 32)',path('M9 9H48Q56 9 56 23H46V47Q46 56 39 56H12V16Z',shade)+
 path('M12 18Q12 8 20 8H48Q42 8 42 17V47Q42 56 35 56H12Z',ivory)+line('M17 17V42',paper,3)+line('M22 18H36M22 25H33M22 32H28',wood,2.3)+
 path('M6 45H35Q33 52 39 56H12Q5 56 6 45Z',gold)+line('M10 48H29',sun,2)+
 dot(44,40,13,jade)+path('M32 39L36 34L43 40L55 24L61 29L44 51Z',paper,2.25)),
 hero:path('M9 30Q9 6 32 6Q55 6 55 30L58 39H6Z',navy)+patch('M16 21Q23 7 32 8Q43 8 48 21L32 26Z',blue)+
 path('M29 7Q32 4 35 7L37 30H27Z',gold,2.1)+dot(32,7,4,gold,2.2)+
 path('M9 32H55L61 51L42 59H22L3 51Z',red)+path('M13 36H51L61 45L56 49L43 51H21L8 49L3 45Z',ruby,2.2)+
 path('M10 32H54L60 39L48 44H16L4 39Z',red,2.2)+line('M9 39L14 40M55 39L50 40M8 50L13 52M56 50L51 52',gold,2.25)+
 path('M13 34Q32 27 51 34L46 52L38 58H26L18 52Z',ink)+patch('M17 38L29 42L28 47L20 45ZM47 38L35 42L36 47L44 45Z',sun)+
 path('M21 51L32 44L43 51L37 59H27Z',blue,2.1)+line('M28 52L36 52M30 55H34',ink,2)+
 path('M7 35L15 27L32 24L49 27L57 35L40 36L32 40L24 36Z',red)+line('M12 34L24 33M52 34L40 33',sun,2.4)+
 path('M3 5Q12 21 32 21Q52 21 61 5Q57 29 32 33Q7 29 3 5Z',gold)+patch('M7 13Q16 24 31 23L30 26Q16 25 7 13ZM57 13Q48 24 34 23L34 26Q48 25 57 13Z',sun)+
 path('M23 25L32 13L41 25L32 36Z',gold,2.2)+path('M28 25L32 19L36 25L32 30Z',red,1.8),
 world:t('rotate(-6 32 32)',path('M9 13L26 8L39 13L56 9V49L39 55L26 50L9 55Z',sky)+
 patch('M26 10L39 15V53L26 48Z',aqua)+path('M11 28L18 27L24 19L28 24L34 23L37 31L30 35L24 34L18 41L11 39Z',jade,1.8)+
 patch('M12 30L19 29L24 22L26 25L19 32L12 32Z',mint)+path('M33 43L40 37L46 39L52 29L54 47L39 52Z',jade,1.8)+
 line('M14 46L22 45M32 40L35 38M25 44L27 44',ivory,2.6)+
 path('M4 14Q4 10 14 11V54Q14 59 4 55Z',gold)+path('M50 10Q51 5 60 8V50Q57 54 50 52Z',gold)+
 line('M8 16V46M54 12V42',sun,2.5)+line('M5 49H13M51 46H59',wood,2.3)+
 path('M40 34Q30 23 30 17A10 10 0 1 1 50 17Q50 24 40 34Z',red,2.3)+dot(40,17,4,ivory,1.5))
}
export function sakuraIcon(name,size=32) {
 if (!Object.hasOwn(icons,name)) return null
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke="'+ink+'" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd">'+icons[name]+'</svg>'
 return '<img class="u-img" style="width:'+size+'px;height:'+size+'px" alt="" src="data:image/svg+xml,'+encodeURIComponent(svg)+'">'
}

