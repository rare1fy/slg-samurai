// One set of offsets for captions, speech and the actors on the long street.
// Scene seconds, relative to the gate opening. A caption may outlive its shot.
export const streetAt=1.4
export const raidLength=15
// Loader only. The riders have already left the shot by the explosion.
// At 3.18 both riders, the rear wagon and the first three rounds are visible.
// Finish at the gate to leave the scene posed for its first real frame.
export const streetPreviews=[8.91,3.18,0] as const
export const streetLines=[
 {at:0,end:1.85,id:'street_0',speaker:'spokesman',text:'让开！街上有火枪！'},
 {at:2.05,end:4.30,id:'street_1',speaker:'spokesman',text:'赤鬼众来砸店了！'},
 {at:4.40,end:7.82,id:'street_2',speaker:'gang',text:'新奉行，接好这份见面礼！'},
 {at:7.82,end:8.75,id:'street_3',speaker:'lord',text:'趴下！'},
 {at:11.65,end:raidLength,id:'street_4',speaker:'spokesman',text:'杂货铺着火了，快救人！'}
] as const
export const raidCue=(t:number,offset=0)=>streetLines.find(line=>t>=offset+line.at&&t<offset+line.end)
