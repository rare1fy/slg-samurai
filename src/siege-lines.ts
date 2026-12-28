import type {Speaker} from './story.ts'

// Actor numbers match the lanes in defense-blocking. Times are local to a
// camera beat, so a pause at the gong or the battle report costs no lines.
export const siegeGroups={alarm:'西门夜警',allies:'赤松町的火把',panic:'鬼头内膳败退',routed:'赤松守住了'}
type Group=keyof typeof siegeGroups
const who:Partial<Record<number,Speaker>>={
 0:'lord',1:'deputy',2:'guard',3:'veteran',5:'thug',6:'thug',
 16:'shop',17:'spokesman',18:'carpenter',19:'farmer',20:'joiner',21:'hostess'
}
// Keep the complete recording and journal text. The overhead calls must fit on one line.
// Dialogue follows the edit without changing shot lengths. The orders at the
// west gate can finish across the cut to the gong. The three panic shouts
// start on their portrait panels, even when no head label can be shown.
function call(group:Group,step:string,at:number,span:number,actor:number,text:string,bubble:string,dx:number,lift:number){
 return {group,step,at,span,actor,text,bubble,dx,lift,speaker:who[actor]!,id:'gate_'+step+'_'+actor}
}
export const siegeLines=[
 call('alarm','order',.08,2.1,1,'撞开西门！把少主抢回来！','把少主抢回来！',-11,8),
 call('alarm','order',2.26,1.46,6,'赤鬼众，冲！','冲！',3,5),
 call('alarm','pursuit',.34,1.76,0,'死守西门，一步不退！','守住西门！',-11,8),
 call('alarm','pursuit',2.58,1.51,3,'贼人太多，兵力吃亏！','人太多了！',13,7),
 call('allies','halt',1.08,1.84,16,'乡亲们，举起火把跟我上！','快，这边！',-15,6),
 call('allies','halt',3,1.08,17,'奉行大人！','大人！',7,5),
 call('allies','answer',.12,2.08,17,'今夜全镇百姓都来护您！','这回咱们护你！',13,7),
 call('allies','rice',.18,1.77,18,'西门是我修的，左路我守！','左边我来！',-12,7),
 call('allies','rice',2.02,1.72,17,'受够三年欺压了，拼了！','我守右边！',12,6),
 call('allies','timber',.63,1.87,16,'还我米铺！赶走赤鬼众！','还我米铺！',-11,5),
 call('allies','arrest',0,1.54,0,'官民同心，往外推！','往外推！',15.8,10),
 call('panic','counter',.02,1.83,1,'不可能！破奉行所怎会赢？！','谁敢退！',11,6),
 call('panic','counter',1.94,1.54,5,'泥腿子竟替官府卖命，破了！','左边失守了！',-12,6),
 call('panic','breach',.32,1.79,6,'百姓和官差杀来了，顶不住！','顶不住了！',12,7),
 call('panic','breach',2.93,1.58,1,'废物，闪开！','我来！',-9,6),
 call('panic','flee',1.91,1.13,1,'撤！这笔血账迟早讨回！','撤！',8,8),
 call('routed','rout',.08,1.74,17,'赤松守住了！多谢大人！','守住了！',11,6),
 call('routed','rout',1.88,1.71,0,'即刻押少主上黑壁狱！','押少主上路！',-12,7)
]
export type SiegeLine=typeof siegeLines[number]
export const legacySiegeTake:Record<string,string>=Object.fromEntries(
 Object.keys(siegeGroups).flatMap(group=>
  siegeLines.filter(c=>c.group===group).map((c,i)=>[group+'_'+i,c.id])
 )
)
