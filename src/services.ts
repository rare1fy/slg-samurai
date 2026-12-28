import {buildings} from './campaign.ts'
import {lots} from './design.ts'
import {bill,free,note,type State} from './game.ts'
import {batch,barracks,clinic,fitTroops,healTroops,vacancies,donate,donationCap,drill,drills,giftCost,ledger,office,trainCost} from './civic.ts'

type Controls={show:(id:string)=>void,act:(id:string)=>void,save:()=>void,toast:(message:string)=>void,previous:string}
const hall=buildings.findIndex(b=>b.style==='alliance')
const field=buildings.findIndex(b=>b.style==='training')
const camp=buildings.findIndex(b=>b.style==='barracks')
export const canTrain=(s:State)=>!!(s.campaign.levels[field]||s.campaign.levels[camp])
export const canGive=(s:State)=>!!s.campaign.levels[hall]
export const peace=(s:State)=>Math.max(0,(s.civic?.shieldUntil||0)-s.clock)
const robes=['绀青','朱赤','松绿']
const swatches=['#253949','#bd3527','#368f83']
const format=(time:number)=>[Math.floor(Math.ceil(time)/3600),Math.floor(Math.ceil(time)/60)%60,Math.ceil(time)%60].map(n=>String(n).padStart(2,'0')).join(':')
const button=(id:string,title:string,disabled=false,wide=false)=>`<button class="${wide?'works-link':'works-go'}" data-act="${id}" ${disabled?'disabled':''}>${title}</button>`
const shell=(title:string,content:string)=>`<div class="works-panel services"><h1 id="heading"><button class="works-back" data-act="关" aria-label="关闭"><i class="scene-next prev" aria-hidden="true"></i></button>${title}</h1><div class="works-body">${content}</div></div>`
const row=(name:string,value:string)=>`<div class="works-row"><span>${name}</span><b>${value}</b></div>`
function gate(s:State,title:string,i:number){
 const b=buildings[i],open=s.campaign.cleared>=b.area
 return shell(title,row(b.name,open?'待修复':'第 '+b.area+' 街区')+button(open?'b-'+i:'推图',open?'前往修复':'前往街区'))
}
export function servicePanel(s:State,id:string,pict:(k:string)=>string){
 if(!free(s))return
 const hero=(icon:string,content:string)=>'<div class="works-power">'+pict(icon)+content+'</div>'
 if(id==='伤兵救治'){
  const n=s.civic?.wounded||0
  return shell('药师寮',hero('herb','伤兵　'+n+' / '+clinic(s))+
    row('可用药草',String(Math.floor(s.stock.herb)))+row('每份药草','救治 20 人')+
    button('treat',n?'救治 '+Math.min(n,Math.floor(s.stock.herb)*20)+' 人':'暂无伤兵',!n||s.stock.herb<1))
 }
 if(id==='士兵训练'){
  if(!canTrain(s))return gate(s,id,camp)
  return shell(id,hero('sword','足轻　'+fitTroops(s)+' / '+barracks(s))+
   (s.civic?.wounded?button('伤兵救治','救治伤兵　'+s.civic.wounded+' 人',false,true):'')+
   row('训练 '+Math.min(batch(s),vacancies(s))+' 人',bill(trainCost))+
   drills(s).map(({index,left,time,ready})=>{
    const act=ready?'领取':time?format(left):vacancies(s)?'训练':'已满'
    return `<div class="works-row"><b>训练场 ${index+1}</b>${time?'<div class="work-progress"><i style="width:'+100*(1-left/time)+'%"></i></div>':''}
      ${button('drill-'+(ready?'take':'start')+'-'+index,act,!!left||(!time&&!vacancies(s)))}</div>`
   }).join(''))
 }
 if(id==='同盟科技'){
  if(!canGive(s))return gate(s,id,hall)
  const count=s.civic?.alliance||0,l=ledger(s)
  return shell(id,hero('alliance','同盟军备　Lv.'+Math.floor(count/3))+
   row('全军战力','+'+Math.floor(count/3)*5)+row('下一级',count%3+' / 3')+
   row('今日可捐献',donationCap-l.donations+' / '+donationCap)+row('每次捐献',bill(giftCost))+
   button('contribute-'+l.day,'捐献',l.donations>=donationCap))
 }
 if(id.startsWith('加速-')){
  const job=s.order
  if(!job||job.lot!==id.slice(3)||!job.left)return shell('建造加速',button('建造队列','查看队列'))
  return shell('建造加速',hero('build',lots[job.lot].name)+row('剩余时间',format(job.left))+row('持有勾玉',String(s.stock.jade))+
   button('quick-'+job.lot+'-'+s.levels[job.lot],pict('gem')+'1　立即完成',s.stock.jade<1))
 }
 if(id==='装扮'){
  return shell('天守阁装扮',hero('city','旗帜与门柱')+robes.map((title,i)=>
   button('cloth-'+i,`<i style="background:${swatches[i]}"></i>${title}${i===(s.civic?.banner||0)?'　已使用':''}`,i===(s.civic?.banner||0),true)).join(''))
 }
 if(id==='防护罩'||id.startsWith('撤防-')){
  const left=peace(s),leaving=id.startsWith('撤防-')
  return shell('防护罩',hero('city',left?'守城中　'+format(left):'天守阁')+
   '<p>'+(leaving?'出征会解除防护罩。确定继续？':'本地守城状态持续一小时。主动出征时需要先解除。')+'</p>'+
   button(leaving?'confirm-'+id.slice(3):left?'peace-off':'peace-on',leaving?'解除并出征':left?'解除防护':'开启防护',!left&&!!s.march)+
   (!left&&s.march?'<p>部队正在行军</p>':''))
 }
}
export function handleService(s:State,id:string,api:Controls){
 if(!free(s))return false
 const [action,arg,k]=id.split('-')
 if(action==='quick'){
  const job=s.order
  if(job&&job.lot===arg&&job.left>0&&s.levels[job.lot]===Number(k)&&s.stock.jade>=1){
   s.stock.jade--
   job.left=0
   api.save()
   api.act('l-'+arg)
  }else api.show('建造队列')
 }else if(action==='cloth'&&robes[Number(arg)]){
  office(s).banner=Number(arg);api.save()
 }else if(action==='peace'){
  if(arg==='on'&&!s.march&&!peace(s))office(s).shieldUntil=s.clock+3600
  if(arg==='off')office(s).shieldUntil=0
  api.save()
 }else if(action==='treat'){
  if(healTroops(s))api.save()
  api.show('伤兵救治')
 }else if(action==='drill'){
  const unit=drills(s)[Number(k)]
  if(canTrain(s)&&drill(s,Number(k),arg==='take')){
   if(arg==='take')note(s,'训练完成 · 足轻 +'+unit.size)
   api.save()
  }else api.toast('请核对训练状态与所需物资')
  api.show('士兵训练')
 }else if(action==='contribute'){
  if(canGive(s)&&ledger(s).day===+arg&&donate(s))api.save()
  else api.toast('请核对可捐献次数与物资')
  api.show('同盟科技')
 }else return false
 return true
}
