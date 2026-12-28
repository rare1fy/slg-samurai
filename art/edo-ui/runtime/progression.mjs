// X21 / 英雄培养. Rules shared by the sheet, battle formation and simulation.
// The offline build has no server. Never grant resources from rendering a panel.
export const rarity=['UR','SSR','SSR','SR','UR','SR']
export const levelCap=200
export const unitCost=10
export const costs=[2,3,4,6,8,12,25,35,40,60]
export const openAt=[1,5,10,20,30]
export const bonusAt=[[1,5,10],[2,6,10],[2,6,10],[2,6,10],[2,6,10]]
export const skillType=['战技','攻击','防御','体力','减伤']
export const passive=['','兵法','具足','坚忍','不动心']
export const capAwake=10
export const count=i=>rarity[i]==='SR'?4:5
// Each retainer has a set of issued gear. No independent inventory or currency.
export const equipment=[
 {name:'太刀',icon:'blade',effect:'攻击 +5%'},
 {name:'胴丸',icon:'armor',effect:'防御 +10%'},
 {name:'军扇',icon:'fan',effect:'体力 +5%'},
 {name:'阵太鼓',icon:'drum',effect:'带兵量 +10，体力 +3%'}
]
export function team(r,allowed,stage){
 if(stage!==3)return allowed
 return [...allowed,...[2,5].filter(i=>r.recruits[i]&&!allowed.includes(i))]
}
const num=(v,a=0,b=1e8)=>Number.isSafeInteger(v)?Math.max(a,Math.min(b,v)):a
export function init(r,demo=false){
 const fresh=r.growthVersion!==1
 const arr=(k,fn)=>rarity.map((grade,i)=>fn(r[k]?.[i],i,grade))
 r.levels=arr('levels',v=>num(v,1,levelCap))
 r.stars=arr('stars',v=>num(v,0,10))
 r.steps=arr('steps',(v,i)=>r.stars[i]===10?0:num(v,0,4))
 r.recruits=arr('recruits',v=>v===true)
 r.equipped=arr('equipped',v=>equipment.map((_,j)=>v?.[j]===true))
 r.awake=arr('awake',(v,i,q)=>q==='UR'&&r.stars[i]===10?num(v,0,capAwake):0)
 r.awakePieces=arr('awakePieces',(v,i,q)=>q==='UR'?(fresh&&demo?50:num(v)):0)
 r.pieces=arr('pieces',(v,i)=>fresh?(demo?[7,10,10,2,4,10][i]:0):num(v))
 r.wild=Object.fromEntries(['UR','SSR','SR'].map(q=>[q,fresh?(demo?24:0)+num(r.seals)*3:num(r.wild?.[q])]))
 r.books=fresh?(demo?1200:0):num(r.books)
 r.skills=arr('skills',(v,i)=>Array.from({length:count(i)},(_,j)=>num(v?.[j],1,limit(r,i,j))))
 r.experience=fresh&&demo?Math.max(num(r.experience),500):num(r.experience)
 r.growthVersion=1
 r.seals=0
 return r
}
export function supply(r,i){
 const q=rarity[i],need=costs[r.stars[i]]||0
 const owned=r.pieces[i],used=Math.min(owned,need),extra=need-used
 return {q,owned,used,need,extra,wild:r.wild[q],can:need>0&&extra<=r.wild[q]}
}
export function rankUp(r,i,mix){
 const {q,used,can,extra}=supply(r,i)
 if(!can||(!mix&&extra))return false
 r.pieces[i]-=used
 r.wild[q]-=extra
 if(++r.steps[i]===5){r.steps[i]=0;r.stars[i]++}
 return true
}
export function preview(r,i,key){
 const copy={...r}
 for(const k of ['steps','stars','awake','levels'])copy[k]=r[k].slice()
 if(key==='star'&&r.stars[i]<10){
  if(++copy.steps[i]===5){copy.steps[i]=0;copy.stars[i]++}
 }else if(key==='awake'&&r.awake[i]<capAwake)copy.awake[i]++
 return copy
}
export function recruit(r,i){
 if(r.recruits[i]||r.pieces[i]<unitCost)return false
 r.pieces[i]-=unitCost
 r.recruits[i]=true
 return true
}
export const limit=(r,i,j)=>j===4?1:r.awake[i]?40:30
export function skill(r,i,j){
 const lv=r.skills[i][j],max=limit(r,i,j),needLv=openAt[j],needStar=j===4?8:0
 const stars=r.stars[i],locked=r.levels[i]<needLv||stars<needStar
 const next=lv+1,books=Math.ceil(next/5)*100
 // X21 explicitly gates Lv.11 at 7 stars. Other intermediate gates are
 // local pacing for the short campaign. See STARS.md for the REA difference.
 const gate=next<=10?[0,0,1,1,2,2,3,4,4,5,6][next]:Math.min(10,7+Math.floor((next-11)/5))
 const bonuses=bonusAt[j].filter(n=>stars>=n).length
 const step=[3,1,1,1,0][j],base=[100,4,5,5,5][j]
 const effect=base+step*(lv-1)+(bonuses-(j===0?1:0))*[5,3,4,4,3][j]
 return {lv,max,needLv,needStar,locked,gate,books,bonuses,step,effect,
  ready:!locked&&lv<max&&stars>=gate&&r.books>=books}
}
export function learn(r,i,j){
 if(!skill(r,i,j).ready)return false
 r.books-=skill(r,i,j).books
 r.skills[i][j]++
 return true
}
export const wakeCost=(r,i)=>r.awake[i]?10*r.awake[i]:50
export function awaken(r,i){
 if(rarity[i]!=='UR'||r.stars[i]!==10||r.awake[i]>=capAwake||r.awakePieces[i]<wakeCost(r,i))return false
 r.awakePieces[i]-=wakeCost(r,i)
 r.awake[i]++
 return true
}
const armorBase=h=>h.front?60:40
const incoming=(defense,base,resist=0)=>(1-resist)*500/(500+Math.max(0,defense-base))
// These two travellers have their own level curves, no city gear or passive
// skills. Only the defence bought through research mitigates incoming damage.
export function traveller(h,factor,hpMul,atkMul,research={attack:0,defense:0}){
 const armor=armorBase(h)*factor
 const defense=Math.round(armor*(1+research.defense/100))
 return {hp:Math.round(h.hp*hpMul*factor),attack:Math.round(h.attack*atkMul*factor*(1+research.attack/100)),
  defense,incoming:incoming(defense,Math.round(armor))}
}
export function attributes(r,i,force,h,research={attack:0,defense:0}){
 const multi=j=>{if(j>=count(i))return 0;const s=skill(r,i,j);return s.locked?0:s.effect/100}
 const rank=r.stars[i]+r.steps[i]/5
 const factor=1+.095*(r.levels[i]-1)+.22*(rank-1)+Math.max(0,Math.min(480,force-70))*.001+.12*r.awake[i]
 const base=armorBase(h)
 const [blade,armor,fan,drum]=r.equipped?.[i]??[]
 const defense=Math.round(base*factor*(1+multi(2)+(armor?0.10:0)+research.defense/100))
 const resist=multi(4)+r.awake[i]/100
 const troops=100+(r.levels[i]-1)*2+Math.round(rank*5)+(drum?10:0)
 return {hp:Math.round(h.hp*factor*(1+multi(3)+(fan?0.05:0)+(drum?0.03:0))),
  attack:Math.round(h.attack*factor*(1+multi(1)+(blade?0.05:0)+research.attack/100)),
  defense,resist,troops,ability:multi(0),incoming:incoming(defense,base,resist)}
}
// Locked techniques cannot contribute to the current rating. Preserve the
// normal-attack baseline while waiting for the level-ten unlock.
export const specialFactor=u=>u.abilityReady===false?1:(u.ability??1)*(u.technique??1)
// Compare effective durability and a mix of ordinary hits and automatic skills.
// Enemy units have no training modifiers. The same function feeds both totals.
// Road encounters convert both sides' real HP and attack weights onto one shared score scale.
export const roadScale=3.63
const score=(u,scale)=>{
 const hp=u.max??u.hp
 return Math.round((hp*.15/(u.incoming??1)+u.attack*1.45*(.75+.25*specialFactor(u)))*scale)
}
export function rating(u){return score(u,1)}
export function roadRating(u){return score(u,roadScale)}
export function spoils(r,o,won,first,items=[]){
 if(!won||o.road||!o.drill&&o.stage<=3)return ''
 const n=o.drill?30:first?6:3,books=o.drill?1200:first?300:100
 r.books+=books
 const target=o.drill?o.target:o.stage===0?5:(o.stage-1)%6
 const quality=rarity[target]
 items.push({kind:'piece',id:target,amount:n,quality},{kind:'wild',amount:o.drill?10:n,quality})
 if(o.drill&&quality==='UR')items.push({kind:'awake',id:target,amount:10,quality})
 items.push({kind:'books',amount:books})
 if(o.drill){
  const i=target
  r.pieces[i]+=n
  r.wild[rarity[i]]+=10
  if(rarity[i]==='UR')r.awakePieces[i]+=10
  return '专属 +30　通用 +10'+(rarity[i]==='UR'?'　觉醒 +10':'')+'　技能书 +1200'
 }
 // Stage zero is the defence of the west gate with Yashichi.
 const i=target
 r.pieces[i]+=n
 r.wild[rarity[i]]+=n
 return rarity[i]+' 通用 +'+n+'　'+['景久','千代','源藏','重信','玄次','弥七'][i]+'专属 +'+n+'　技能书 +'+books
}

