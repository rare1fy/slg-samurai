import {Vector3 as V} from 'three'

// Linear light intensities. Keep the sun fixed in the world during camera cuts.
// An unset direction retains the key from the authored shot (notably dusk and siege).
const street={
 direction:new V(-1,1.26,-.60).normalize(),fog:0xe3e5dc,
 sun:new V(1.37,1.17,.92),sky:new V(.345,.437,.625),bounce:new V(.21,.155,.14),
 air:new V(1.08,.98,.84),haze:.055,road:.19,bloom:.70,gloss:.84,grade:.92,
 interior:false,station:false
}
const hall={
 ...street,direction:new V(-1,1.12,-.58).normalize(),fog:0,
 sun:new V(1.08,.94,.79),sky:new V(.29,.37,.53),bounce:new V(.205,.17,.166),
 haze:0,road:0,bloom:.34,gloss:.51,grade:.94,interior:true
}
const staged={...street,direction:null,fog:0}
export const lights={
 outdoor:street,
 city:{
  ...street,direction:new V(-.28,1.21,-1.14).normalize(),fog:0xe7e6d8,
  sun:new V(1.43,1.16,.88),sky:new V(.35,.44,.632),road:.23,bloom:.74
 },
 battle:{
  ...street,direction:new V(-1,1.36,-.57).normalize(),
  sun:new V(1.36,1.16,.98),sky:new V(.335,.425,.59),haze:.032,road:.13,bloom:.52,gloss:.8
 },
 courtyard:{
  ...street,direction:new V(.81,1.29,-.56).normalize(),fog:0xc6d5da,
  sun:new V(1.02,.98,.91),sky:new V(.35,.465,.65),road:0,bloom:.37,gloss:.5
 },
 indoor:hall,
 station:{...hall,station:true},
 clinic:{...hall,direction:new V(-.78,1.38,.52).normalize(),sun:new V(.85,.83,.76),sky:new V(.49,.59,.72),bounce:new V(.35,.32,.29)},
 dusk:{
  ...staged,sun:new V(1.56,.82,.43),sky:new V(.35,.39,.59),
  air:new V(1.25,.67,.41),haze:.085,bloom:.86,gloss:1,grade:.64
 },
 night:{...staged,haze:0,road:0,bloom:.87,grade:0},
 inspection:{...hall,direction:null,sun:new V(.36,.36,.35),sky:new V(.58,.68,.79),grade:.38,bloom:.05}
}
export type LightMode=keyof typeof lights
