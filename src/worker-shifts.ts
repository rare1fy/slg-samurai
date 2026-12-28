import {assistants,buildings,districtCapacity,districtRate,fieldTrades,production} from './campaign.ts'
import {lots} from './design.ts'
import {idleMinutes,capacity,keeperBonus,names,rates,woodProtection,type State} from './game.ts'
import {current} from './landRoute.ts'
import {researchPercent} from './research.ts'
import {millHand,riceHand,worker,type Worker} from './workers.ts'

// Keep the order on the receipt, the portraits at work and the roster in sync.
export const shifts=[
 {key:'mill',name:lots.mill.name,first:millHand,second:worker('104'),effect:'木材基础产量翻倍'},
 {key:'farm',name:lots.farm.name,first:riceHand,second:worker('113'),effect:'稻米基础产量翻倍'},
 {key:'0',name:buildings[0].name,first:buildings[0].staff,second:assistants[0]!,effect:'铁砂基础产量翻倍'},
 {key:'4',name:buildings[4].name,first:buildings[4].staff,second:assistants[4]!,effect:'木材保护 +'+keeperBonus+'%'}
]
const trades=fieldTrades.map(({site,bonus})=>({
 key:String(site),name:buildings[site].name,person:buildings[site].staff,
 effect:names[production(site)]+'产量 +'+bonus+'%'
}))
const riders=[13,14].map((i,k)=>({name:'骑马营',person:buildings[i].staff,effect:'离线收益上限 +'+(k?'1小时1分':'30分')}))
const relief=shifts.map(({name,second:person,effect})=>({name,person,effect}))
// Receipt order and dispatch order differ. Keep each portrait paired with
// its own trade. The earlier group of three warehouse clerks is unchanged.
export function contracts(s:State){
 const id=current(s)?.id
 return id===110?riders:id===89?trades:id===74?relief:undefined
}
export const mineRate=(s:State)=>districtRate(s,0,1,researchPercent)
export function workerPortrait(person:Worker){
 const role=parseInt(person.role)
 return role===149?'hero-bust-5':role===142?'hero-bust-4':'ceremony-'+role
}

// Keep the same four seats visible after dispatch until the player closes
// the panel, even though landAct has advanced to the next building.
export function shiftPost(s:State,key:string){
 const b=current(s),l=s.land,post=shifts.find(p=>p.key===key)
 if(key==='13'&&l&&(b?.kind==='camp'||l.herdPending)){
  const m=idleMinutes(s),done=m>480
  const rows:[string,string][]=[['离线收益上限',Math.floor(m/60)+' 小时 '+(m%60?m%60+' 分':'')],['驻营加成','+'+(m>=540?'1 小时 ':'')+(m-480)%60+' 分']]
  return {name:'骑马营　1级',rows,people:done?[riders[1].person,riders[0].person]:[],action:'办妥-'+l.cursor,done}
 }
 const job=trades.find(p=>p.key===key)
 if(job&&b&&b.id>=90&&b.id<=93){
  const i=Number(key),level=s.campaign.levels[i]
  const done=s.campaign.workers.includes(i)
  if(!level||!done&&(b.kind!=='assign'||b.index!==i))return
  const speed=done?districtRate(s,i,level,researchPercent):0
  const minutes=speed?Math.floor(districtCapacity(level,i,s)/speed/60+1e-8):0
  const hours=Math.floor(minutes/60)
  const time=minutes?[(hours?hours+' 小时':''),(minutes%60?minutes%60+' 分':'')].filter(Boolean).join(' '):'—'
  const rows:[string,string][]=[
   ['每小时产出','+'+(speed*3600).toLocaleString('zh-CN',{maximumFractionDigits:2})],
   ['产满用时',time]
  ]
  return {name:job.name+'　'+level+'级',rows,people:done?[job.person]:[],action:'入驻-'+i,done}
 }
 if(!post||!l||!b||b.id<75||b.id>79)return
 const done=l.seconds.includes(key)
 if(!done&&(b.kind!=='second'||(b.lot??String(b.index))!==key))return
 const lot=key==='mill'||key==='farm'?key:undefined
 const level=lot?s.levels[lot]:s.campaign.levels[+key]
 const assigned=lot?s.assigned[lot]:s.campaign.workers.includes(+key)
 const people=assigned?[post.first]:[]
 if(done)people.push(post.second)
 const rows:[string,string][]=[]
 if(key==='4'){
  rows.push(['木材保护','+'+woodProtection(s)+'%'],['在岗库管',people.length+' / 4'])
 }else{
  const speed=assigned?(lot?rates(s)[lot]:districtRate(s,+key,level,researchPercent)):0
  const cap=lot?capacity(s,lot):districtCapacity(level,+key,s)
  const minutes=speed?Math.floor(cap/speed/60+1e-8):0
  const hours=Math.floor(minutes/60)
  const time=minutes?[(hours?hours+' 小时':''),(minutes%60?minutes%60+' 分':'')].filter(Boolean).join(' '):'—'
  rows.push(['每小时产出','+'+(speed*3600).toLocaleString('zh-CN',{maximumFractionDigits:2})],['产满用时',time])
 }
 const action='办妥-'+(done?l.cursor-1:l.cursor)
 return {name:post.name+'　'+level+'级',rows,people,action,done}
}
