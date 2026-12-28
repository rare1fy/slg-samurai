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
 cue(65,98,97,97,97,1,[4.22,.18,12.46],[572,803,'砰！',-13,.77]),
 cue(81,113,112,113,112,1,[4.59,1.08,12.82],[728,868,'哐！',12,.63]),
 cue(93,128,127,127,127,0,[-4.48,.13,17.82],[131,929,'嚓！',-15,.82]),
 cue(110,144,143,144,138,0,[-4.19,.12,16.63],[267,1019,'砰！',11,.68]),
 cue(110,126,125,126,125,2,[4.32,2.74,21.15],[587,952,'啪！',-13,.72]),
 cue(120,137,137,137,136,2,[4.32,2.69,22.36],[725,1060,'喀！',11,.59]),
 cue(230,264,263,264,263,2,[-4.58,.23,38.78],[244,1199,'轰！',-13,1.54])
]
