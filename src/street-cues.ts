import {districtScenes} from './districtStory.ts'
import {dialogue} from './lines.ts'
import type {LandId} from './engine/land-stage'
import type {Callout} from './engine/siege-bubbles'

// Index into the actors created for each set. A call only lives while the
// current camera beat is showing its speaker. Never hold a shot for narration.
export function streetCues(id:LandId){
 const lines:Callout[]=[]
 function call(step:string,actor:number,at:number,span:number,bubble:string,dx=0,lift=6,cue?:string){
  lines.push({step,actor,at,span,bubble:cue?dialogue(cue,bubble):bubble,dx,lift,id:cue})
 }
 if(id==='escort'||id==='return'){
  call('board',0,.14,1.34,'押上车！',0,6,'cue_escort_board')
  call('depart',0,.04,1.12,'启程！',0,6,'cue_escort_depart')

  call('arrive',0,.36,1.83,'到黑壁狱了！',-3,6,'cue_escort_arrive')
 }else if(id.startsWith('receipt')){
  call('dispatch',0,.04,.97,'回城！',0,6,'cue_receipt_dispatch')
  call('greet',1,.16,1.53,'大人，您回来了！')
  call('handoff',0,.23,1.53,'收押凭证在此。',6)
  call('handoff',1,1.89,1.23,'印信相符。',-3)
 }else if(id==='rescue'){
  call('fire',0,.34,1.91,'里面有人！',0,6,'cue_rescue_fire')
  call('lift',0,.03,1.06,'抬！',0,6,'cue_rescue_lift')
  call('free',1,1.84,1.38,'我认得那条路！',-3,6,'cue_rescue_free')
 }else if(id==='wolf'){
  call('hearing',2,.54,2.15,'先核对画像。',0,6,'cue_wolf_hearing')
  call('testimony',1,.28,1.64,'是我干的……',0,6,'cue_wolf_admit')
  call('testimony',2,2.39,2.47,'画押，押往黑壁狱！',0,6,'cue_wolf_verdict')
  call('confess',1,0,1.04,'赃银在庄后。',0,6,'cue_wolf_stash')
  call('track',0,.25,2.33,'跟住他的同伙！',0,6,'cue_wolf_chase')
 }else if(id==='ranch'){
  const line=(i:number)=>dialogue('riot_'+i,districtScenes.riot.lines[i][1])
  call('warning',5,.08,3.32,line(1),7,4,'riot_1')
  call('signal',1,1.55,1.6,'拦住他们！',0,6,'cue_ranch_block')
  call('order',0,.04,2.6,line(2),-8,5,'riot_2')
  call('prepare',0,2.51,1.21,'追！',0,6,'cue_ranch_chase')
 }else if(id==='cart'){
  call('decoy',2,.17,1.83,'他上车了！',0,6,'cue_cart_board')
  call('reveal',2,1.21,1.83,'空甲！追到河边去！',0,6,'cue_cart_empty')
 }else if(id==='river'){
  call('banks',2,.35,2.75,'乡亲们都撤了。',4,5)
  call('flow',3,3.8,1.94,'通水了！',0,6)
 }
 return lines
}
