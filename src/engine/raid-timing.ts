// Local editorial frames at 30 Hz. Flames, concussion and printed exclamations
// are deliberately separate cues. In particular the last ground fire leads
// the last explosion by a frame while the projectile is still visible.
type Impact={
 release:number,land:number,fire:number,burst:number,ink:number,
 rider:number,point:[number,number,number],word:[number,number,string,number,number]
}
function cue(a:number,b:number,f:number,d:number,i:number,rider:number,point:Impact['point'],word:Impact['word']):Impact{
 return {release:a/30,land:b/30,fire:f/30,burst:d/30,ink:i/30,rider,point,word}
}
export const impacts=[
 cue(65,98,97,97,97,1,[6.116,.133,16.139],[572,803,'砰！',-13,.77]),
 cue(81,113,112,113,112,1,[8.037,1.008,16.139],[728,868,'哐！',12,.63]),
 cue(93,128,127,127,127,0,[-12.555,.123,24.704],[131,929,'嚓！',-15,.82]),
 cue(110,144,143,144,138,0,[-11.467,.12,23.244],[267,1019,'砰！',11,.68]),
 cue(110,126,125,126,125,2,[5.997,3.485,33.055],[587,952,'啪！',-13,.72]),
 cue(120,137,137,137,136,2,[5.997,3.485,34.087],[725,1060,'喀！',11,.59]),
 cue(230,264,263,264,263,2,[-13.651,.466,42.14],[244,1199,'轰！',-13,1.54])
]
