import {homeRide,lobbyWarning,breakOut,order,remount} from './ranch-timing.ts'
import type {LandId} from './engine/land-stage'

// An untimed beat is a mandatory action. Only camera beats accept fast-forward.
export type Beat=[step:string,caption:string,seconds?:number]
// Spoken lines are timed independently of the camera and input beats.
const shot=(step:string,seconds:number):Beat=>[step,'',seconds]
const arrest:Beat[]=[
 shot('warrant',1.28),
 ['board','押解状已核，押上囚车。',2.43],
 shot('depart',1.22),
 shot('inbound',16.05),
 shot('arrive',2.48)
]
const backToOffice:Beat[]=[shot('dispatch',.84),shot('ride',6.2)]
export const stories:Record<LandId,[string,...Beat[]]>={
 receipt:['押送归来',shot('dispatch',1.05),shot('ride',7.5),shot('office',1.32)],
 receiptWolf:['送完源十郎回奉行所',...backToOffice],
 heir:['赤松保卫战',
  shot('order',3.6),
  shot('pursuit',4.2),shot('halt',4.1),shot('answer',2.4),
  shot('rice',4.2),shot('timber',3.6),shot('arrest',4.1),
  shot('counter',3.3),shot('breach',5),shot('flee',3.2),shot('rout',3.6)],
 river:['银川通水',
  ['banks','下游烽火已举，乡亲们都到了高坡。',3.5],
  ['open','发令拆坝'],
  ['flow','水过旧桥，银川村的田渠又有活水了！',6]],
 escort:['押送少主',shot('brief',16.68),['claim','领取奖励'],...arrest],
 rescue:['火场救援',
  ['fire','有人在砸门！火场里还有人！',2.67],
  ['beam','抬开断梁'],
  ['lift','门闩露出来了。',1.12],
  ['shackle','打开门锁'],
  ['free','山冈甚六脱险。猎户认得那伙人逃走的小路。',3.27]],
 wolf:['再审源十郎',
  ['hearing','呈上银库案卷。',4.5],
  ['inspect','核对目击画像'],
  ['testimony','庄门上留下的，正是你的指印。押下去！',5.5],
  ['verdict','源十郎已定罪。赃银下落未明，如何追查？'],
  ['sentence','',2.96]],
 return:['押送源十郎',shot('inbound',7.6),shot('arrive',2.48)],
 ranch:['暴动追逃',
  shot('homeRide',homeRide),shot('warning',lobbyWarning),
  ['signal','牢里起了暴动，重犯夺马逃往山口了！',breakOut],
  shot('order',order),shot('prepare',remount),['swing','撒网'],shot('caught',1.96)],
 cart:['弥五郎脱身',
  ['decoy','弥五郎留下守卫，自己上了车！',2.84],
  ['escape','车冲过关门，往河边工地跑了！',4.2],
  ['inspect','查看守卫'],
  ['reveal','空甲！想拖住咱们？先夺回刀锻冶，再去河边追他！',3.21]]
}

export const verdicts={
 confess:'收押望月源十郎。',
 track:'捕吏循同伙找到藏匿的铁砂，源十郎照判押送。'
}
export function takeName(scene:LandId,name:string,decision=''){
 const group=scene.startsWith('receipt')?'receipt':(scene==='escort'||scene==='return')?'prison':scene
 return name==='sentence'?'wolf_'+decision:name==='board'&&scene==='return'?'wolf_board':group+'_'+name
}
