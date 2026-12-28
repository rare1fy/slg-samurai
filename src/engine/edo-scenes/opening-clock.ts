// One film clock for staged contact, camera marks and sound.
export const mountAt=9.40,disarmAt=20.30,arrestAt=21.00,bindDoneAt=23.25
export const looseAt=16.95,hitAt=17.42,crashAt=17.85,splashAt=18.30
export const arrivalDisembarkAt=23.2,arrivalDisembarkEnd=25.95
export const landingProgress=.697
// Sakai Genji's intimidation stomp & sweep during arrival_street_2 (10.45..13.20s),
// landing in the brief breath pause (11.48..11.82s) between its two clauses.
export const arrivalThreatAt=11.55

// Actor, road side, position, cue time, captions and optional listener.
// Quieter remarks can overlap the three foreground calls without holding
// the procession. Use the same timing and side for sound and animation.
export const arrivalAsides=[
 ['136', 1,40.7,5.45,'这破衙门谁敢待……','この役所、誰が残るかね…','105'],
 ['108',-1,35.6,6.43,'看着真年轻啊。','ずいぶん若いお奉行ね。','119'],
 ['106',-1,24.7,8.78,'上任都没活过三月……','前のお奉行もすぐ…'],
 ['164',-1,11.8,12.10,'快关门，又要出事了！','戸を閉めて、また揉めるぞ！','104']
] as const
