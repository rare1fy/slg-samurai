import {worker,appointment} from './workers.ts'

// 分馆沿用奉行令的站点交互。行走、读条和出征由主场景处理，存档只保留办理进度。
export const wingIds = ['clinic', 'dojo', 'range', 'stable'] as const
export type Wing = typeof wingIds[number]
export type WingSite = 'rice' | 'bamboo' | 'port' | 'fort'
export type WingPoint = [number, number]
export type WingStock = {coin:number, wood:number, food:number}
export const wingNames = {clinic:'医馆', dojo:'道场', range:'弓场', stable:'马厩'}
export const wingStaff = {clinic:'医师', dojo:'师范', range:'弓师', stable:'马夫'}
export const attendants={
 clinic:worker('114',wingStaff.clinic),dojo:worker('138',wingStaff.dojo),
 range:worker('153',wingStaff.range),stable:worker('120',wingStaff.stable)
}
export const wingPads = {
  left:[-6,0], middle:[0,0], right:[6,0], hire:[0,3]
} satisfies Record<string,WingPoint>
export type WingPost = keyof typeof wingPads
export type WingEvent = `${Wing}_${'intro'|'trouble'|'found'|'done'}`
export type WingRoom = {
  level:0|1|2|3
  staff:0|1|2
  auto:boolean
  served:number
  services:[number,number,number]
  gift:string
  elapsed:number
}
export type Wings = {
  rooms:Record<Wing,WingRoom>
  events:WingEvent[]
  phase:number
  done:number
  horses:number
  caught:boolean
}
export type WingTask = {
  wing:Wing
  kind:'build'|'serve'|'hire'|'battle'|'redeem'|'promote'|'inspect'|'chase'
  post:WingPost
  at:WingPoint
  title:string
  detail:string
  site:WingSite|null
  seconds:number
  cost:WingStock
  count:number
  done:number
}

export const tours = {
  clinic:{site:'rice', place:'稻荷村', gift:'金疮药箱', seconds:3, cycle:18, income:{coin:8,wood:0,food:0}},
  dojo:{site:'bamboo', place:'青竹驿', gift:'樫木桩', seconds:4, cycle:20, income:{coin:10,wood:0,food:0}},
  range:{site:'port', place:'鹤见港', gift:'绞丝弓弦', seconds:3, cycle:22, income:{coin:0,wood:4,food:0}},
  stable:{site:'fort', place:'白川关', gift:'两匹军马', seconds:1.5, cycle:24, income:{coin:0,wood:0,food:5}}
} as const
const roomIndex = {left:0, middle:1, right:2} as const
type Phase = Pick<WingTask,'kind'|'post'|'title'|'detail'|'count'|'cost'|'seconds'>
const price = (coin=0, wood=0, food=0):WingStock => ({coin,wood,food})
function phase(kind:Phase['kind'],post:WingPost,title:string,detail:string,seconds:number,cost=price(),count=1):Phase {
  return {kind,post,title,detail,seconds,cost,count}
}
const build = (post:Exclude<WingPost,'hire'>,title:string,detail:string) =>
  phase('build',post,title,detail,2,price(20,10))
const serve = (wing:Wing,post:Exclude<WingPost,'hire'>,title:string,detail:string,count=1) =>
  phase('serve',post,title,detail,tours[wing].seconds,price(),count)
const hire = (wing:Wing) => phase('hire','hire','雇用'+wingStaff[wing],
  '到入口登记，雇用'+appointment(attendants[wing])+'。',1.5,price(30,0,5))
const promote = (wing:Wing) => phase('promote','hire','让'+wingStaff[wing]+'当领班',
  '到入口请'+appointment(attendants[wing])+'当领班，战力 +10。',1.5,price(40,0,5))
function battle(wing:Wing){
  const {place,gift}=tours[wing]
  return phase('battle',wing==='stable'?'left':'right','出兵'+place,'攻下'+place+'，带回'+gift+'。',0)
}

// 医馆、道场和弓场需要先处理两人，再由新人协助。马厩要先追回军马。
const plans:Record<Wing,Phase[]> = {
  clinic:[
    build('left','搭起诊棚','在左边铺好草席，让受轻伤的步兵躺下。'),
    serve('clinic','left','包扎伤口','给两名步兵洗净伤口，再用布带包好。',2),
    hire('clinic'),
    build('middle','布置诊室','在中间备好夹板，收治伤得更重的士兵。'),
    serve('clinic','middle','固定伤腿','和医师一起用夹板固定士兵的伤腿。'),
    battle('clinic'),
    phase('redeem','right','送回金疮药箱','把药箱送到右边，备好救急的伤药。',1.5),
    serve('clinic','right','救治重伤探子','给探子上药止血，守到他醒来。'),
    promote('clinic')
  ],
  dojo:[
    build('left','整修道场','在左边铺好新席子，画出练步的线。'),
    serve('dojo','left','教新兵练步法','带两名新兵各练一遍前进和后退。',2),
    hire('dojo'),
    build('middle','摆好兵器架','在中间摆好架子，挂上竹刀和护具。'),
    serve('dojo','middle','练习挡刀','和师范对练，挡住他迎面劈来的一刀。'),
    battle('dojo'),
    phase('redeem','right','装好樫木桩','把抢回来的木桩装进右边的石座里。',1.5),
    serve('dojo','right','试打新木桩','连着打木人的肩膀和手腕，试试新木桩。'),
    promote('dojo')
  ],
  range:[
    build('left','竖起近靶','在左边捆好两束稻草，立起来当箭靶。'),
    serve('range','left','射近靶练手','带两名弓手练习搭箭、拉弓和放箭。',2),
    hire('range'),
    build('middle','架起远靶','在中间立好木靶，后面装上挡箭墙。'),
    serve('range','middle','练习射远靶','听弓师报靶，调整弓的角度再射一箭。'),
    battle('range'),
    phase('redeem','right','换上绞丝弓弦','到右边取下断弦，给强弓换上新弦。',1.5),
    serve('range','right','试射强弓','和弓师一起拉满强弓，射穿披甲的靶子。'),
    promote('range')
  ],
  stable:[
    phase('inspect','left','查看马蹄印','看空马栏前的蹄印，找出盗马贼逃跑的方向。',1.5),
    battle('stable'),
    phase('redeem','left','把马牵进马厩','修好左边的马栏，把两匹军马牵进去。',2,price(20,10)),
    serve('stable','left','添草喂马','给两匹军马各添一槽干草。',2),
    hire('stable'),
    build('middle','搭起马鞍架','在中间搭好马鞍架，挂上缰绳。'),
    serve('stable','middle','给军马装鞍','和马夫一起给两匹军马装好马鞍。',2),
    build('right','搭个修蹄架','在右边搭好架子，挂上锉刀和蹄铁。'),
    serve('stable','right','修蹄钉马掌','给两匹军马修好蹄子，换上新蹄铁。',2),
    phase('chase','left','骑马追贼','回左边的马栏骑上军马，沿驿道拦住盗马贼。',3),
    promote('stable')
  ]
}

function emptyRoom():WingRoom{
  return {level:0,staff:0,auto:false,served:0,services:[0,0,0],gift:'',elapsed:0}
}
export function newWings():Wings {
  return {
    rooms:{clinic:emptyRoom(),dojo:emptyRoom(),range:emptyRoom(),stable:emptyRoom()},
    events:['clinic_intro'],phase:0,done:0,horses:0,caught:false
  }
}
export function wingTask(w:Wings):WingTask|null{
  const wing=wingIds.find(k=>!w.rooms[k].auto)
  if(!wing)return null
  const step=plans[wing][w.phase]
  return {...step,wing,at:[...wingPads[step.post]],cost:{...step.cost},done:w.done,
    site:step.kind==='battle'?tours[wing].site:null}
}
export function wingPower(w:Wings){
  return wingIds.filter(k=>w.rooms[k].auto).length*10
}
function completeStep(w:Wings,q:WingTask){
  if(++w.done<q.count)return q.title+' · '+w.done+'/'+q.count
  w.done=0
  w.phase++
  if(q.kind==='promote'){
    w.rooms[q.wing].auto=true
    w.phase=0
    w.events.push(`${q.wing}_done`)
    const next=wingTask(w)
    if(next)w.events.push(`${next.wing}_intro`)
    return '战力 +10，'+appointment(attendants[q.wing])+'当上了领班'
  }
  if(plans[q.wing][w.phase].kind==='battle')w.events.push(`${q.wing}_trouble`)
  if(q.kind==='hire')return '已雇用'+appointment(attendants[q.wing])
  return q.title+'　已完成'
}
// 对已占领据点可在进入出征阶段时补发一次。其他胜利不提前发放任务道具。
export function winWing(w:Wings,site:WingSite):string{
  const q=wingTask(w)
  if(!q||q.kind!=='battle'||q.site!==site)return ''
  const gift=tours[q.wing].gift
  w.rooms[q.wing].gift=gift
  if(q.wing==='stable')w.horses=2
  w.events.push(`${q.wing}_found`)
  completeStep(w,q)
  return '带上'+gift+'，回'+wingNames[q.wing]
}
export function workWing(w:Wings,stock:WingStock,wing:Wing,post:WingPost,paid?:WingStock):string{
  const q=wingTask(w)
  if(!q||q.site||q.wing!==wing||q.post!==post)return ''
  const room=w.rooms[wing]
  if(q.kind==='redeem'&&room.gift!==tours[wing].gift)return ''
  const coin=Math.max(0,q.cost.coin-(paid?.coin||0))
  const wood=Math.max(0,q.cost.wood-(paid?.wood||0))
  const food=Math.max(0,q.cost.food-(paid?.food||0))
  if(stock.coin<coin)return '铜钱不足，等奉行所自动进账'
  if(stock.wood<wood)return '木材不足，去制材所收木材'
  if(stock.food<food)return '稻米不足，去稻田收稻米'
  stock.coin-=coin
  stock.wood-=wood
  stock.food-=food
  switch(q.kind){
    case 'build':
    case 'redeem':
      room.level=post==='left'?1:post==='middle'?2:3
      if(q.kind==='redeem')room.gift=''
      break
    case 'hire':room.staff=1;break
    case 'promote':room.staff=2;break
    case 'serve':
      if(post!=='hire')room.services[roomIndex[post]]++
      room.served++
      break
    case 'chase':w.caught=true;break
  }
  return completeStep(w,q)
}
// 整批结算离线轮值，余秒随存档保留。自动工作不替玩家完成其他馆的引导。
export function tickWings(w:Wings,stock:WingStock,dt:number):string{
  if(!Number.isFinite(dt)||dt<=0)return ''
  const gains=price()
  for(const id of wingIds){
    const room=w.rooms[id]
    if(!room.auto)continue
    const {cycle,income}=tours[id]
    room.elapsed+=dt
    const batches=Math.floor(room.elapsed/cycle)
    room.elapsed-=batches*cycle
    if(!batches)continue
    room.served+=batches
    gains.coin+=batches*income.coin
    gains.wood+=batches*income.wood
    gains.food+=batches*income.food
  }
  stock.coin+=gains.coin
  stock.wood+=gains.wood
  stock.food+=gains.food
  const amounts=[gains.coin&&'铜钱 +'+gains.coin,gains.wood&&'木材 +'+gains.wood,gains.food&&'稻米 +'+gains.food].filter(Boolean)
  return amounts.length?'各馆进账 · '+amounts.join(' · '):''
}
