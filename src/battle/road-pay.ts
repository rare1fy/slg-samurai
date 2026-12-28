import {battleStage,points,resolvePoint} from '../campaign.ts'
import type {State} from '../game.ts'
import {resources,type Prize} from '../items.ts'
import {heroes,wolfShards,wolfTickets} from './combat.ts'
import {battlePrizeItems,type BattleReport} from './report.ts'

// Map stock is credited only when the player leaves the report. Project that
// transaction on private copies of the two ledgers that resolvePoint touches.
// This also honours out-of-order captures and the last post of each district.
export function roadPay(s:State,i:number){
 const c=s.campaign,p=points[i]
 const pay={stage:battleStage(c,i),items:[] as Prize[]}
 if(!p||p.kind==='chest'||p.kind==='loss'||c.won.includes(i))return pay
 const copy:State={...s,stock:{...s.stock},campaign:{...c,won:[...c.won],party:[...p.at],moving:null,arrival:i}}
 resolvePoint(copy,i,true)
 for(const k of ['jade','coin','food','wood','iron'] as const){
  const amount=Math.round(copy.stock[k]-s.stock[k])
  if(amount>0)pay.items.push(...resources({[k]:amount}))
 }
 const count=copy.artisans-s.artisans
 if(count>0)pay.items.push({name:'工匠',amount:count,art:'assets/mono-hammer.webp',tone:'blue',owned:s.artisans})
 return pay
}
export type RoadPay=ReturnType<typeof roadPay>

export function roadPrizeItems(result:BattleReport['result'],pay:RoadPay,inventory?:BattleReport['inventory']){
 const rewards=battlePrizeItems(result,id=>'assets/hero-face-'+id+'.webp',inventory)
 const map=pay.items.map(p=>({...p,description:(p.description?p.description+'\n':'')+'返回地图后到账。'}))
 rewards.splice(result.xp?1:0,0,...map)
 // These fragments live in the district roster, separate from ordinary
 // retainer pieces granted by the growth system.
 if(result.first&&pay.stage===12){
  const {hero,amount}=wolfShards,name=heroes[hero].name
  rewards.push({
   name:name+'碎片',amount,art:'assets/hero-face-'+hero+'.webp',tone:'blue',mark:'城外',
   description:'用于城外家臣'+name+'升星。',owned:inventory?.road?.shards?.[hero],
  },{
   name:'招募券',amount:wolfTickets,art:'assets/hero-slips.webp',tone:'gold',
   description:'在赤松酒屋寻访家臣时使用。',owned:inventory?.pub?.tickets,
  })
 }
 return rewards
}

export function prizeAsset(p:Prize){
 if(p.stock)return 'assets/'+(p.stock==='jade'?'gem':p.stock)+'.webp'
 if(p.art.startsWith('assets/')||p.mark)return p.art
 const key=p.name==='修行经验'?'star':p.name==='朱印'?'wanted':p.name==='技能书'?'book':'wild'
 return 'assets/'+key+'.webp'
}
