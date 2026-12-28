// Pose selection is keyed by the existing scripted beat. Neither the localized
// text nor the voice timer determines which costume or expression is shown.
import type {Speaker} from './story.ts'
const src=(read:()=>string)=>{try{return read()}catch{return ''}}
export const acting={
 inquiry:src(()=>new URL('../art/edo-cast/expressions/lord-inquiry.webp',import.meta.url).href),
 command:src(()=>new URL('../art/edo-cast/expressions/lord-command.webp',import.meta.url).href),
 alarmed:src(()=>new URL('../art/edo-cast/expressions/elder-alarmed.webp',import.meta.url).href),
 pleased:src(()=>new URL('../art/edo-cast/expressions/elder-pleased.webp',import.meta.url).href),
 report:src(()=>new URL('../art/edo-cast/expressions/soji-report.webp',import.meta.url).href),
 angry:src(()=>new URL('../art/edo-cast/expressions/genji-angry.webp',import.meta.url).href),
 defiant:src(()=>new URL('../art/edo-cast/expressions/genji-defiant.webp',import.meta.url).href),
 wounded:src(()=>new URL('../art/edo-cast/expressions/hunter-wounded.webp',import.meta.url).href),
 smile:src(()=>new URL('../art/edo-cast/expressions/aya-smile.webp',import.meta.url).href),
 alarm:src(()=>new URL('../art/edo-cast/expressions/aya-alarm.webp',import.meta.url).href),
 rally:src(()=>new URL('../art/edo-cast/expressions/ine-rally.webp',import.meta.url).href)
}
const pleased=new Set(['trial_offer','festival','b2-5','pasture','roadblock','fences','downstream','b8-4'])
const urgent=new Set(['trial_bridge','trial_tunnel','guide','p1-4','p4-1','p5-4','p8-1'])
// The two halves of a conversation can change in tone while the speaker
// stays put. Match the exact beat and speaker, never Chinese punctuation.
export const officeActs={
 lord:{
  inquiry:['3_2','9_1','11_0','11_2','14_0','14_2','15_5','16_1','17_0','shortage_0','p5-1_1','b5-4_3'],
  command:['2_1','3_1','6_6','15_1','15_3','mill_1','32_6','37_1','p3-0_7','p3-0_9','p4-3_1','p4-3_3','b4-3_4','downstream_1','b5-4_1']
 },
 elder:{
  alarmed:['7_2','15_2','shortage_1','32_5'],
  pleased:['13_0','28_0','31_2','32_2','37_3']
 },
 soji:{report:['6_0','6_4','32_0']}
} as const
const stageDirections=new Map<string,keyof typeof acting>()
for(const [role,beats] of Object.entries(officeActs)){
 for(const [tone,ids] of Object.entries(beats)){
  for(const id of ids)stageDirections.set(role+'/'+id,tone as keyof typeof acting)
 }
}
export function expression(speaker:Speaker,scene:string,line=0){
 if(speaker in officeActs)return stageDirections.get(speaker+'/'+scene+'_'+line)
 if(speaker==='gang')return scene==='6'?'angry':scene==='14'?'defiant':undefined
 if(speaker==='hunter'&&scene==='hunter')return 'wounded'
 if(speaker==='farmer'&&scene==='allies')return 'rally'
 if(speaker==='aya'){
  if(pleased.has(scene))return 'smile'
  if(urgent.has(scene)||scene==='p3-0'&&(line===0||line===3))return 'alarm'
 }
}
