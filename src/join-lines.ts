import {dialogue} from './lines.ts'
import type {Callout} from './engine/siege-bubbles'
import type {FxName} from './foley'
export const titles={entry:'浪人荒木甚内',pay:'收押之后',post:'招贤榜',range:'马上试射',join:'招募关口绫'}
export type Part=keyof typeof titles
export const calls:Callout[]=[]
const counts:Partial<Record<Part,number>>={}
function line(step:Part,actor:number,at:number,span:number,bubble:string,dx=0,lift=6){
 const idx=counts[step]??0
 counts[step]=idx+1
 const id=actor===139?'join_'+step:'join_'+step+'_'+idx
 calls.push({step,actor,at,span,id,bubble:dialogue(id,bubble),dx,lift,speaker:actor===171?'thug':''})
}
line('entry',130,.48,1.39,'是荒木甚内！')
line('entry',144,2.12,1.4,'快让道！')
line('entry',137,9.62,1.79,'来人，交犯！')
line('entry',147,14.65,1.83,'竟是黑田佐助！')
line('entry',141,17.55,2.13,'押上公堂！')
line('pay',137,.04,1.52,'赏银呢？')
line('pay',137,3.27,1.26,'我回山了！')
line('pay',139,4.86,1.7,'总算拿下他了！',-5)
line('pay',141,6.76,1.93,'源藏，张榜招人。',-1)
line('post',170,3.45,1.48,'我来应征！')
line('post',139,4.94,1.56,'会骑射吗？')
line('post',170,6.48,1.44,'马场见！')
line('join',141,.95,1.7,'三箭全中！')
line('join',170,2.72,1.56,'够格了吗？')
line('join',141,4.36,1.98,'绫，明日起当值！')
export const cues:Record<Part,[number,FxName][]>={
 entry:[[.2,'plank'],[.57,'hammer'],[.82,'plank'],[1.19,'hammer'],[1.44,'plank'],[1.81,'hammer'],[2.06,'plank'],[2.43,'hammer'],[2.68,'plank'],[3.05,'hammer'],[3.47,'plank'],[3.88,'hammer'],[5.32,'cloth'],[8.88,'impact'],[8.92,'plank'],[9.31,'hammer'],[11.82,'ropeSwing'],[12.49,'fall'],[12.88,'cloth'],[13.47,'armorHit']],pay:[[1.9,'cloth'],[2.26,'coins'],[2.78,'collect'],[3.63,'cloth']],
 post:[[.24,'page'],[1.64,'plank'],[2,'hammer'],[2.31,'plank'],[2.66,'hammer'],[3.02,'plank'],[3.35,'hammer'],[8.24,'hammer'],[8.59,'plank'],[8.9,'hammer'],[9.21,'plank'],[9.55,'hammer']],
 range:[],join:[[.83,'cloth'],[4.63,'armorHit'],[6.67,'recruit']]
}
