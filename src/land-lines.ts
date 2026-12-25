import type {LandId} from './engine/land-stage'

// An untimed beat is a mandatory action. Only camera beats accept fast-forward.
export type Beat=[step:string,caption:string,seconds?:number]
// Spoken lines are timed independently of the camera and input beats.
const shot=(step:string,seconds:number):Beat=>[step,'',seconds]
const arrest:Beat[]=[
 ['warrant','拿押送单'],
 ['board','押解状已核，押上囚车。',2.43],
 ['depart','点马出发'],
 ['inbound','押往黑壁狱',4.2],
 ['arrive','前方就是黑壁狱，凭押解状交人。',2.34]
]
const backToOffice:Beat[]=[
 ['dispatch','带上凭证回奉行所'],
 ['ride','空车出关，回案房复命。',4.5],
 ['greet','书记已经备好卷宗，正等着那张朱印。',1.65],
 ['handoff','去案房核对印章']
]
export const stories:Record<LandId,[string,...Beat[]]>={
 receipt:['送完少主回奉行所',...backToOffice],
 receiptWolf:['送完黑狼回奉行所',...backToOffice],
 heir:['赤松保卫战',
  shot('order',3.6),
  ['intercept','鸣锣迎敌'],
  shot('pursuit',4.2),shot('halt',4.1),shot('answer',2.4),
  ['bind','接应乡亲'],
  shot('rice',4.2),shot('timber',3.6),shot('arrest',4.1),
  shot('counter',3.3),shot('breach',5),shot('flee',3.2),shot('rout',3.6)],
 river:['银川通水',
  ['banks','下游烽火已举，乡亲们都到了高坡。',3.5],
  ['open','发令拆坝'],
  ['flow','水过旧桥，银川村的田渠又有活水了！',6]],
 escort:['押送少主',...arrest],
 rescue:['火场救援',
  ['fire','有人在砸门！火场里还有人！',2.67],
  ['beam','抬开断梁'],
  ['lift','门闩露出来了。',1.12],
  ['shackle','打开门锁'],
  ['free','山冈甚六脱险。猎户认得那伙人逃走的小路。',3.27]],
 wolf:['再审黑狼',
  ['hearing','上月官银劫案，目击者亲手画押。先将画像与水野源太核对！',4.5],
  ['inspect','核对目击画像'],
  ['testimony','画像与庄门上的指纹都对上了。水野源太，判终身监禁，押往黑壁狱！',5.5],
  ['verdict','黑狼已定罪。赃银下落未明，如何追查？'],
  ['sentence','',2.96]],
 return:['押送黑狼',...arrest.map(([step,text,seconds]):Beat=>[step,
  step==='warrant'?'核对黑狼的押送单':step==='board'?'水野源太画押，封车。':text,seconds])],
 ranch:['暴动追逃',
  ['signal','牢里起了暴动，重犯夺马逃往山口了！',3.33],
  ['prepare','追上逃犯'],
  ['swing','指针进入金色区域时，点一下抛绳。'],
  ['caught','抓住一个！还有几个逃进了山里，速回奉行所。',2.94]],
 cart:['蛮牛脱身',
  ['decoy','蛮牛留下守卫，自己上了车！',2.84],
  ['escape','车冲过关门，往河边工地跑了！',4.2],
  ['inspect','查看守卫'],
  ['reveal','空甲！想拖住咱们？先夺回刀锻冶，再去河边追他！',3.21]]
}

export const verdicts={
 confess:'黑狼供出藏银处，派人收回官银。',
 track:'捕吏循同伙找到藏匿的铁砂，黑狼照判押送。'
}
export function takeName(scene:LandId,name:string,decision=''){
 const group=scene.startsWith('receipt')?'receipt':(scene==='escort'||scene==='return')?'prison':scene
 return name==='sentence'?'wolf_'+decision:name==='board'&&scene==='return'?'wolf_board':group+'_'+name
}
