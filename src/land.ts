import {dojoDoor,dojoPads,dojoRack,dojoDrillTime,dojoTakeTime} from './dojo.ts'
import {bankShift,medicine,patient,cabinet} from './station.ts'
import {credit,bountyReward,bountyXp,grantOnce,queueXpClaim,syncEconomy} from './quest-payout.ts'
import {story,lots,posts,type Point,type Post,type Lot,type Task} from './design.ts'
import {buildings,horseCampAt,campGate,points,zones,develop,reveal,postsTaken} from './campaign.ts'
import type {State} from './game.ts'
import {newDeposit,type Tariff} from './deposit.ts'
import {beats,current} from './landRoute.ts'
import {riderOrder} from './districtStory.ts'
import {hirePad,interviewSeconds,officeStart,recordSeat} from './report-office.ts'
export {beats,current}
export {mayMarch} from './campaign.ts'

export function onPlot(s:State){
 return s.scene==='room'&&(s.land?.hall==='east'||s.land?.hall==='west')
}
export const halls={east:'奉行所',west:'奉行所',blackwall:'黑壁狱',office:'案房',clinic:'疗伤所',dojo:'训练场'}
export type Hall=keyof typeof halls
export type LandState={
 wantedUntil?:number,
 wolfPanel?:'receipt'|'hearing'|'checking',wolfMarks?:number,
 wolfVisit?:{phase:'offer'|'card'|'order'|'home',line:number},
 fair?:{day:number,used:number[],points:number,tickets:number,record?:number[][]},
 active:boolean,survey?:number,rallied?:boolean,defended?:boolean,cursor:number,hall:Hall,done:number[],paid?:number[],xpPaid?:string[],xpDue?:string[],counts:Record<number,number>,opened:number[],
 seconds:string[],members:number[],credentials:number,prisoners:number[],branch?:'confess'|'track',wolfEvidence?:number,rioters?:number,rioterIds?:number[],weights?:number,dojoChangeAt?:number,briefing?:boolean,wolfOffice?:boolean,herdPending?:boolean,
 seals:number[],bounties:number[],rewards:number[],trained:number[],camp:number[],wounded:number,
 townVisit?:number,stationVisit?:number,worldVisit?:number,heldDispatch?:number|'mill'|'farm',workerCard?:number,officeRows?:boolean,clerkAt?:number[],
 campIncomeAt?:number,
 archiveDue?:number,archiveAt?:number,archiveStored?:number,
 firstTavern?:'host'|'ready'|'back'|'face'|'signed'|'return',
 deskCoin?:number,deskPaidAt?:number,cellCoins?:number[],cellPaidAt?:number[],
 bandage?:boolean,clinicAt?:number,annexMap?:boolean,annexCells?:number[],cellPad?:number,
 defensePaid?:boolean,defensePanel?:'claim'|'receipt',prisonStop?:'outer'|'warden'|'special',
 commendationReply?:boolean,commendationClaim?:'heir'|'wolf',commendationUse?:'heir'|'wolf',commendationsUsed?:string[],
}
type Kind='case'|'hall'|'post'|'build'|'assign'|'second'|'upgrade'|'scene'|'letter'|'flag'|'explore'|'battle'|'bounty'|'reward'|'summon'|'camp'
export type Beat={
 id:number,kind:Kind,title:string,detail:string,at?:Point,hall?:Hall,transfer?:'scan'|'gate'|'cell'|'warden'|'report',post?:Post,lot?:Lot,index?:number,
 cost?:Tariff,seconds?:number,action?:string,part?:boolean,level?:number,amount?:number,actor?:number,scene?:string,delay?:number,before?:string
}
// GuideTaskId is a tracking number. The story follows prerequisites, including the out-of-order 102, 356, 306 and 307.
const guides:Record<number,number>={
 39:13775,40:13800,41:13850,42:13900,43:14000,44:14200,45:14300,46:14400,47:14500,48:14600,
 49:15000,50:15002,51:15004,52:15010,53:15050,54:15052,55:15054,56:14950,57:14100,58:15075,
 59:15100,60:15200,61:15300,62:15400,64:16021,102:16750,65:16755,66:16756,67:16757,68:16758,
 69:16001,70:16002,71:16003,72:16004,73:16005,74:16006,75:16007,76:16008,77:16009,78:16010,
 79:16025,80:16050,81:16100,82:16300,83:16400,84:16110,85:16120,86:16130,87:16140,88:16150,
 89:16160,90:16170,91:16180,92:16190,93:16191,94:16192,95:16193,96:16194,97:16195,98:16450,
 99:16500,100:16600,101:16700,104:16800,105:17000,103:16760,356:16810,106:18000,107:18190,
 108:18195,109:18100,110:18160,111:18170,112:18175,113:18178,114:18176,306:18181,115:18177,
 307:18182,117:18180,118:18200,119:18220,120:18230,121:18240,122:18280,123:18290
}
function add(id:number,kind:Kind,title:string,detail:string,opt:Partial<Beat>={}){
 beats.push({id,kind,title,detail,...opt})
}
function room(id:number,hall:Hall,at:Point,title:string,coin=0,wood=0,extra:Partial<Beat>={}){
 const cost=coin?wood?{coin,wood}:{coin,food:Math.round(coin/3)}:undefined
 add(id,'hall',title,halls[hall]+' · '+(cost?'站进地上的光圈，材料会自动一点点交上去。':'走到标记处站好，等进度条走完。'),{hall,at,cost,...extra})
}
function wing(id:number,h:Hall){
 // Same aisle and scale as the first six cells. The threshold belongs to
 // the old floor. Nothing beyond it is traversable until the plot opens.
 if(h==='east'){
  room(id,h,[15.95,-10.86],'扩建奉行所',0,0,{cost:{coin:0,iron:500},detail:'站在隔墙前，投入五百铁砂。'})
  for(let j=0;j<3;j++)room(id+1,h,[15.95,-14.11-4*j],'清扫第'+(7+j)+'号牢房',200,100,{part:j!==2})
  room(id+2,h,[15.95,-26.11],'开设第三审讯间',300,100)
  room(id+3,h,[17.23,-13.03],'给新监区招看守',200,0,{cost:{coin:200,food:100}})
  room(id+4,h,[16.33,-25.82],'给新监区招审讯官',300,0,{cost:{coin:300,food:100}})
  return
 }
 // The second row faces cells 7–9 across the existing passage.
 room(id,h,[17.75,-10.86],'扩建奉行所',0,0,{cost:{coin:0,iron:1000},detail:'走进门前的地框，交付一千铁砂。'})
 for(let j=0;j<3;j++)room(id+1,h,[19.52,-14.11-4*j],'清扫第'+(10+j)+'号牢房',300,100,{part:j!==2})
 room(id+2,h,[19.52,-26.11],'开设第四审讯间',400,100)
 room(id+3,h,[17.72,-12.74],'给新监区招看守',200,0,{cost:{coin:200,food:100}})
 room(id+4,h,[18.24,-26.14],'给新监区招审讯官',0,0,{cost:{coin:300,food:100}})
}
function post(id:number,p:Post,title:string,detail:string,extra:Partial<Beat>={}){
 add(id,'post',title,detail,{post:p,at:posts[p].gate,...extra})
}
function hire(id:number,count:number,detail:string){
 post(id,'claim','招'+count+'名工人',detail,{amount:count})
}
function build(id:number,index:number,level=1,part=false){
 const b=buildings[index],title=level>1?b.name+'升到'+level+'级':(index>20?'修复':'修建')+b.name
 add(id,'build',title,level>1?'点开建筑，选择升级。':'备好木材和铜钱，点地基开工。',{index,at:b.at,level,part})
}
function assign(id:number,index:number){
 const b=buildings[index]
 add(id,'assign','给'+b.name+'派人','派'+b.staff.fullName+'去'+b.name+'，让这里开工。',{index,at:b.at})
}
function upgrade(id:number,lot:Lot,level:number){
 add(id,'upgrade',lots[lot].name+'升到'+level+'级','点开建筑，选择升级，等工匠完工。',{level,lot,at:lots[lot].at})
}
function scene(scene:string,title:string,delay=0){add(0,'scene',title,'跟着画面上的提示操作。',{scene,delay})}
function arrest(id:number,name:string,actor:number){
 // Keep all seven cursor slots, including the identity check outside Blackwall.
 room(id,'blackwall',[0,8],'带'+name+'过狱门查验',0,0,{part:true,actor,transfer:'scan',seconds:3.75,detail:'牵住犯人走到门前，等候查验。'})
 room(id,'blackwall',[0,2.45],'开启狱门',0,0,{part:true,actor,transfer:'gate',seconds:1.3})
 room(id,'blackwall',[4.15,-12.8],'将'+name+'送入重牢',0,0,{part:true,actor,transfer:'cell',seconds:2.83})
 room(0,'blackwall',[3.3,-12.8],'拜见特使',0,0,{actor,transfer:'warden',seconds:4.82})
 scene(id===64?'receipt':'receiptWolf','囚车返程')
 room(id,'office',[0,3.24],'回奉行所复命',0,0,{part:true,seconds:7.64,transfer:'report',actor})
 add(id,'letter','交上收押凭证',name+'已押入黑壁狱。交回狱方签押的收据，回所复命。',{actor,action:'交凭证',hall:'office'})
}
function bounty(area:number,caption:string){
 add(0,'bounty','讨捕状 · '+zones[area-1].name,caption,{index:area,action:'领命出阵',at:zones[area-1].at,...(area>=4?{delay:1.25}:{})})
}
function fight(id:number,index:number){
 const p=points[index]
 add(id,'battle',zones[p.area-1].name+' '+p.label,p.kind==='loss'?'掩护同伴撤出弥五郎的包围圈。':'带队靠近敌人，排好阵型再开战。',{at:p.at,index})
}
function flag(id:number,n:number){
 const zone=zones[n-1]
 add(id,'flag','解锁地块 '+n,zone.name+'已经夺回来了。插上奉行旗，让大家进来。',{at:zone.at,index:n,action:'插旗开放街区'})
}
function reward(n:number,detail:string){
 add(0,'letter','复命 · '+zones[n-1].name,detail,{index:n,action:'盖上奉行印',at:zones[n-1].at})
 add(0,'reward','论功领赏',zones[n-1].name+'的战报已盖奉行印。',{index:n,action:'论功领赏',at:zones[n-1].at})
}
function explore(n:number){
 add(0,'explore','探查'+zones[n-1].name,'先派人探路。等雾散了，看清敌人在哪儿再出发。',{index:n,action:'派人探路',at:zones[n-1].at,delay:1})
}

;['保卫铁山','修复铁山','召集矿工','派矿工下井','收取铁砂'].forEach((title,j)=>
 add(39+j,'case',title,['核对佐助的刀痕与劫案弹痕，定罪收押。招募关口绫，阻止赤鬼众炸毁铁山。','把塌了的矿道修好。','到奉行所柜台招募矿师。','派金山井助下井采矿。','去铁山收下第一车铁砂。'][j],{at:buildings[0].at}))
add(0,'letter','铁山复工','关口绫带回第一车铁砂。回奉行所看看羁押室的情况。',{actor:170,action:'收下这封信'})
wing(44,'east')
build(49,4);build(50,5);build(51,3)
hire(52,3,'三座仓库都建好了。到招工处找三个人看仓库。')
assign(53,4);assign(54,5);assign(55,3)
build(56,6,2);upgrade(57,'castle',3)
post(58,'lobby','去前厅见米仓初','米铺掌柜亲自来找您了。去前厅听听她的来意。')
room(59,'office',officeStart,'开设案房',400,100)
room(60,'office',recordSeat,'记录口供',0,0,{seconds:interviewSeconds,detail:'记下米仓初的状子，查清赤鬼众强占米铺的经过。'})
room(61,'office',hirePad(0),'雇第一位记录员',300,0,{cost:{coin:300,food:100}})
room(62,'office',hirePad(1),'雇第二位记录员',300,0,{cost:{coin:300,food:100}})
scene('heir','赤松保卫战');scene('escort','押送朝仓义胤')
arrest(64,'朝仓义胤',133)
// The shutters are at z = 3.14. Both payments belong on the corridor
// floor in front of them, inside the walkable range even before opening.
room(102,'clinic',[0,4.23],'修建疗伤所',600,0,{cost:{coin:600},detail:'走到伤员身旁的地标，交六百文开设疗伤所。'})
for(const part of [true,false]){
 room(65,'clinic',patient,part?'包扎第一位伤员':'包扎下一位伤员',0,0,{part,seconds:1.8,detail:'去药柜取绷带，再走到伤员身旁。'})
}
room(66,'clinic',[0,4.01],'请医师驻诊',200,0,{cost:{coin:200,food:100},detail:'在门口交二百文和一百稻米，请医师接手。'})
// These save slots used to require two beds. The clinician now accepts
// both patients at hiring. Their actual care advances on the shift clock.
for(const [id,title] of [[67,'医师接诊'],[68,'安排候诊']] as const){
 for(const part of [true,false])room(id,'clinic',patient,title,0,0,{part,detail:'医师接手后，伤员会依次入座。'})
}
upgrade(69,'mill',2);upgrade(70,'farm',2);build(71,0,2);build(72,4,2);build(73,6,3)
hire(74,4,'工地缺人。去招工处找四个人来轮班。')
;(['mill','farm',0,4] as const).forEach((target,j)=>{
 const b=typeof target==='string'?lots[target]:buildings[target]
 add(75+j,'second',b.name+'再派一人',j===3?'益田萩守第二班，木材保护提高至 2.6%。':['桧山幸','田畑春吉','岩井石松'][j]+'来上工了。安排第二班，提高产量。',{at:b.at,...typeof target==='string'?{lot:target}:{index:target},action:'再派一人'})
})
build(79,10)
add(0,'letter','赤松祭典','米仓初带来了新米，弥七搭起了祭台。今夜全町一起举杯，为那些守住了家园的人！',{actor:144,at:buildings[10].at,action:'鸣鼓开祭'})
explore(1);bounty(1,'赤鬼众封了宿场街。夺回驿道，接应返乡的百姓。')
fight(80,0);fight(81,1);fight(82,3);fight(83,4)
reward(1,'酒井宗平平安归来。帮他把赤松酒屋重新开张，招揽各地浪人。')
build(84,21,1,true);assign(84,21)
add(85,'summon','招募家臣','坂井玄次交回了腰牌。“前几仗算我帮忙。以后，我想正式跟着您干！”',{actor:142,at:buildings[21].at,action:'免费招募'})
build(86,15);build(87,18);build(88,1)
hire(89,3,'东制材所、西田和铁砂场各缺一人。去招三名工人。')
assign(90,15);assign(91,18);assign(92,1)
wing(93,'west');upgrade(98,'castle',4);flag(99,1)
explore(2);bounty(2,'砦主望月源十郎占了烽火楼。先破山砦，再拿人。')
fight(100,5);fight(101,6);fight(104,7);fight(105,9)
scene('rescue','救治山冈甚六',.4)
room(103,'clinic',cabinet,'去药柜取绷带',0,0,{seconds:.73})
room(356,'clinic',patient,'给山冈甚六包扎',0,0,{seconds:1.8,actor:153,detail:'山冈甚六拒受赤鬼众的火印，被打成重伤。快替他止血！'})
bounty(2,'跟着猎户甚六绕上后山，截断源十郎的退路。')
fight(106,10);reward(2,'源十郎落网，官银劫案与庄主遇害案终于可以审理了。')
scene('wolf','二审源十郎')
build(107,22)
add(0,'letter','重燃烽火','烽火楼升起赤松旗，知会黑壁狱准备接收重犯。',{at:buildings[22].at,action:'查看信号'})
scene('return','押送望月源十郎')
arrest(108,'望月源十郎',166);flag(109,2)
add(0,'letter','重开骑马营','草场已经夺回来了。再找两名熟悉马性的守卫，分驻两营。',{at:horseCampAt[0],delay:.4,action:'回去找守卫'})
post(110,'claim','找两名守卫','回招工处找真壁半藏和城户守纲。',{amount:2})
for(const j of [0,1])add(111,'camp','派遣骑手',riderOrder,{at:horseCampAt[0],index:13+j,part:j===0,action:'派遣骑手'})
add(0,'letter','奉行所急报','修路的人堵住了官道。牢中暴动，重犯抢马出逃，请大人速回！',{actor:147,at:campGate,delay:.3,action:'策马回援'})
scene('ranch','追缉逃犯',.4)
room(112,'dojo',dojoDoor,'开设训练场',600,0,{cost:{coin:600}})
room(113,'dojo',dojoPads[0],'带第一名捕吏试斩',0,0,{seconds:dojoDrillTime,part:true})
room(113,'dojo',dojoPads[0],'带第二名捕吏试斩',0,0,{seconds:dojoDrillTime})
room(114,'dojo',dojoPads[1],'开放二号道场',120,40)
room(306,'dojo',dojoPads[1],'练习正面迎敌',0,0,{seconds:2.5})
room(115,'dojo',dojoPads[2],'开放三号道场',120,40)
room(307,'dojo',dojoPads[2],'练习包围敌人',0,0,{seconds:2.5})
upgrade(117,'castle',5)
explore(3);bounty(3,'堀田弥五郎要在御马牧开赌坊。先夺回刀锻冶坊。')
fight(118,11);scene('cart','追往河畔的车')
fight(119,12);fight(120,13);fight(121,14)
reward(3,'赤鬼众撤往河畔。把刀锻冶交还匠人，再去截住弥五郎。')
build(122,23,1,true)
add(122,'letter','接管刀锻冶','把刀锻冶的印章还给铁之助。以后，赤松的刀都在这里打。',{actor:175,at:buildings[23].at,action:'交还印章'})
flag(123,3)
// New chapters are appended. Previous saves keep their exact subtask and payments.
const oldEnd=beats.length
function march(area:number,id:number,mission:string){
 explore(area);bounty(area,mission)
 for(const [i,p] of points.entries())if(p.area===area&&p.kind!=='chest')fight(id++,i)
}
function dispatch(id:number,actor:number,title:string,detail:string,action:string,area:number,before?:string){
 add(id,'letter',title,detail,{actor,action,at:zones[area-1].at,before})
}
march(4,124,'直追河畔工地，擒住弥五郎，解救被绑的营造匠师。')
dispatch(127,139,'押送弥五郎','烽火楼已备好快马，押送堀田弥五郎前往黑壁狱。','签发押解状',4,'bullTransfer')
build(128,24)
dispatch(129,170,'重修牧场','拆除工地的黑铁栏，和乡亲们一起立起木栅。','拆栏立栅',4,'fences')
flag(130,4)
upgrade(131,'castle',6)
march(5,132,'查清银川村断水的缘由，夺回赤鬼众占据的足轻营。')
build(136,25);assign(137,25);flag(138,5)
march(6,139,'沿河寻找失踪的银川村人，夺回大练兵场。')
build(143,26);flag(144,6)
upgrade(145,'castle',7)
march(7,146,'攻入药师寮，救下被扣为人质的村民。')
build(150,27);flag(151,7)
march(8,152,'守住侧门，护下崖边的马群，阻止宗兵卫逼卖田地。')
build(156,28);flag(157,8)
upgrade(158,'castle',8)
march(9,159,'肃清牧场出口，给马群找回饮水的地方。')
build(163,29);assign(164,29);flag(165,9)
march(10,166,'在赤鬼众烧毁图纸前夺回学问所，查明安全泄水的办法。')
build(170,30)
dispatch(171,158,'疏散下游','三桥绢按图分流。请志乃赶回银川村，带乡亲和牲畜撤上高坡。','送出急信',10)
flag(172,10)
march(11,173,'查封银川问屋，拿下川合宗兵卫，追回田契。')
build(177,31)
add(178,'scene','银川通水','收到下游平安的回信后，发令拆坝。',{scene:'river',at:zones[10].at,before:'safe'})
flag(179,11)

// Cue a conversation at the preceding hand-off. No extra cursor slots before area 4.
const introductions:Record<number,string>={
 49:'stores',52:'storekeepers',53:'sendKeepers',56:'fortify',57:'keep',
 58:'respect',59:'complaint',60:'witness',61:'petition',
 66:'doctor',69:'repairs',74:'shifts',79:'festival',86:'homecoming',93:'west',99:'expedition',
 118:'p3-0',112:'drill',113:'coach',114:'teacher',117:'advance',
 128:'alliance',130:'downstream',179:'victory'
}
const interludes:Record<string,string>={
 ranch:'riot','铁山复工':'iron','重燃烽火':'watchtower',
 '重开骑马营':'pasture','奉行所急报':'roadblock'
}
for(const b of beats){
 if(b.id){
  if(introductions[b.id]){b.before=introductions[b.id];delete introductions[b.id]}
 }else if(b.kind==='explore'&&b.index===1)b.before='wanted'
 else if(b.kind==='bounty'&&b.index===1)b.before='guide'
 else if(b.kind==='bounty'&&b.index===2)b.before=beats.indexOf(b)<beats.findIndex(x=>x.id===100)?'tower':'recover'
 else if(interludes[b.scene||b.title])b.before=interludes[b.scene||b.title]
}


export const questIds=beats.filter(b=>b.id&&!b.part).map(b=>b.id)
export const mainQuestCount=story.length+questIds.length
export function landTask(b:Beat):Task{
 return {id:b.id?14246000+b.id:0,guide:guides[b.id]||0,hide:false,title:b.title,scene:b.hall?'room':b.post?'prison':'city',
  where:b.lot||b.post||'prison',action:b.kind==='upgrade'?'upgrade':'land-'+b.kind,detail:b.detail,count:beats.filter(q=>q.id===b.id).length}
}
export function openStory(s:State){
 syncEconomy(s)
 if(s.land&&!s.land.active&&s.land.cursor===oldEnd&&s.land.done.includes(123))s.land.active=true
 if(s.land||s.step!==story.length)return
 s.land={active:true,cursor:0,hall:'east',done:[],counts:{},opened:[],seconds:[],members:[],credentials:0,prisoners:[],
  seals:[],bounties:[],rewards:[],trained:[0,0,0],camp:[],wounded:0,
  ...(!s.trial?.done&&!s.campaign.won.length&&s.levels.castle<3?{xpPaid:[]}:{})
 }
 s.leg=0;s.progress=0;s.workTime=0;s.escorting=false;s.deposit=newDeposit()
 syncLand(s)
}
function complete(s:State,b:Beat){
 const l=s.land!
 if(b!==current(s))return ''
 l.cursor++
 if(b.id){
  l.counts[b.id]=(l.counts[b.id]||0)+1
  if(!b.part){
   l.done.push(b.id)
   s.step=story.length+l.done.length
  }
 }
 s.leg=0;s.progress=b.part?l.counts[b.id]:0;s.workTime=0;s.deposit=newDeposit()
 l.active=l.cursor<beats.length
 return b.title+'　已完成'
}
// Reconcile confirmed progress on play and when loading saves. Never simulate player input.
export function syncLand(s:State,payQuests=false){
 syncEconomy(s)
 let msg=''
 for(let b=current(s);b;b=current(s)){
  const c=s.campaign
  // The west gate already guards the town. Early saves had its model but
  // no level, which inserted a second repair into the first upgrade.
  // Never turn a paid, unclaimed repair into a free second level.
  if(b.id===56&&!c.levels[6]&&!c.ready?.includes(6)){
   c.levels[6]=1
   if(!c.fixed.includes(6))c.fixed.push(6)
  }
  const done=(b.id===67||b.id===68)?s.land!.done.includes(66):
   b.kind==='case'?!!s.trial&&(s.trial.done||['repair','recruit','assign','collect'].indexOf(s.trial.phase)>=b.id-39):
   b.kind==='upgrade'?s.levels[b.lot!]>=b.level!:
   b.kind==='build'?(c.levels[b.index!]||0)>=b.level!:
   b.kind==='assign'?c.workers.includes(b.index!):
   b.kind==='battle'?(b.id>=80&&b.id<=82?postsTaken(c)>=b.id-79:b.index!>=5&&b.index!<=7?postsTaken(c,2)>=b.index!-4:c.won.includes(b.index!)):
   b.kind==='explore'?c.opened>=b.index!:false
  if(!done)break
  if(payQuests&&b.kind==='battle'&&b.id)grantOnce(s,b.id)
  if(b.id===105&&!c.won.includes(10))c.waitingWave='206'
  if(b.id===118&&!c.won.includes(12))c.waitingWave='302'
  msg=complete(s,b)
 }
 return msg
}
function next(s:State,b:Beat){
 const msg=complete(s,b)
 syncLand(s)
 return msg
}
export function landPost(s:State,p:Post){
 const l=s.land!,b=current(s)
 if(!b||p!==b.post||s.scene!=='prison')return ''
 if(p==='intake'&&!s.escorting)return ''
 if(p==='intake')s.escorting=false
 if(p==='record')l.prisoners.push(b.actor!)
 if(p==='claim'&&!b.actor)s.artisans+=b.amount||0
 return next(s,b)
}
// Intermediate checkpoints do not renumber the ledger or old save slots.
export const envoyReplyAt=2.9
export const prisonStops={
 outer:{at:[0,11.7] as Point,title:'开启外门',seconds:1.3},
 warden:{at:[-1.4,-2.3] as Point,title:'面见典狱长',seconds:4.82},
 special:{at:[0,-9.5] as Point,title:'开启重牢门',seconds:1.3}
}
// Three covers on the same corridor are separate purchases. Task 94 counts
// purchases, while the indices preserve which covers were actually removed.
export const secondRow=beats.filter(b=>b.id===94)
export function availableCells(s:State){
 const l=s.land!
 const open=l.annexCells??[0,1,2].slice(0,l.counts[94]??0)
 return secondRow.filter((_,i)=>!open.includes(i))
}
export function prisonTarget(s:State,b:Beat){
 if(b.id===94&&s.land){
  // Dwell may start the payment animation one frame before any debit.
  // Only a real outstanding balance ties the player to this doorway.
  const paid=s.deposit.paid
  const options=availableCells(s),locked=(paid.coin||paid.wood)?secondRow[s.land.cellPad??-1]:undefined
  if(locked&&options.includes(locked))return locked
  const [x,z]=s.wingPos
  return options.find(c=>Math.hypot(x-c.at![0],z-c.at![1])<.89)??options[0]??b
 }
 if(b.id===113&&!s.land?.weights)return {at:dojoRack,title:'取三卷草靶',seconds:dojoTakeTime}
 if(b.id===65&&!s.land?.bandage)return medicine
 const stop=s.land?.prisonStop
 return stop&&b.hall==='blackwall'?prisonStops[stop]:b
}
export function landRoom(s:State,b:Beat){
 const l=s.land!
 if(!l||current(s)!==b||!b.hall||l.hall!==b.hall||s.scene!=='room')return ''
 if(b.cost&&Object.entries(b.cost).some(([k,v])=>(s.deposit.paid[k as keyof Tariff]??0)<v))return ''
 if(b.id===113&&!l.weights){
  // Old saves keep the count on this key. A carried load is three straw targets.
  l.weights=3;s.workTime=0
  return '已取草靶'
 }
 if(b.id===65&&!l.bandage){
  l.bandage=true;s.workTime=0
  return '已取绷带'
 }
 if(b.id===65||b.id===102||b.id===66){l.clinicAt=s.clock;delete l.bandage}
 if(b.hall==='blackwall'&&l.prisonStop){
  const prior=l.prisonStop
  if(prior==='warden')l.prisonStop='special'
  else delete l.prisonStop
  s.workTime=0
  return prisonStops[prior].title+'　已完成'
 }
 if(b.transfer==='gate')l.prisonStop='warden'
 if(b.transfer==='cell'){
  if(!l.prisoners.includes(b.actor!))l.prisoners.push(b.actor!)
  s.escorting=false
 }
 if(b.transfer==='warden'){
  if(!l.prisoners.includes(b.actor!))return ''
  l.credentials++
  if(l.commendationReply)delete l.commendationReply
  else l.commendationClaim=b.actor===133?'heir':'wolf'
 }
 switch(b.id){
  case 94:{
   const chosen=prisonTarget(s,b) as Beat
   const index=secondRow.indexOf(chosen)
   const open=l.annexCells??=[0,1,2].slice(0,l.counts[94]??0)
   if(index<0||open.includes(index))return ''
   open.push(index);delete l.cellPad;s.cells++
   next(s,b)
   return chosen.title+'　已完成'
  }
  case 45:s.cells++;break
  case 61:case 62:(l.clerkAt??=[])[b.id-61]=s.clock;break
  case 47:case 48:case 96:case 97:s.guards++;break
  case 102:l.wounded=4;break
  case 103:l.bandage=true;break
  case 65:case 356:
   l.wounded=Math.max(0,l.wounded-1)
   if(b.id===356){delete l.bandage;delete s.campaign.waitingWave}
   break
  case 112:l.briefing=true;break
  case 113:{
   delete l.weights;l.trained[0]++;l.dojoChangeAt=s.clock
   // Retire the four old expansion objectives without charging or unlocking
   // their equipment. Keep the saved quest indices stable for existing slots.
   if(!b.part){
    const msg=complete(s,b)
    while(current(s)?.hall==='dojo')complete(s,current(s)!)
    syncLand(s);return msg
   }
   break
  }
  case 306:l.trained[1]++;break
  case 307:l.trained[2]++;break
 }
 return next(s,b)
}
export function landSceneEnd(s:State,id:string,result:string,rioterIds?:number[]){
 const b=current(s),l=s.land!
 if(!b||b.kind!=='scene'||b.scene!==id)return ''
 if(id==='wolf'){
  if(result!=='track'&&result!=='confess')return ''
  delete l.wolfPanel;delete l.wolfMarks
  l.branch=result
 }
 if(id==='heir'){delete l.rallied;delete l.defended}
 if(id==='rescue'){l.wounded=1;l.clinicAt=s.clock}
 if(id==='ranch'){
  l.rioters=Math.max(0,parseInt(result)||0)
  l.rioterIds=rioterIds?.slice(0,l.rioters)
 }
 if(id==='cart')delete s.campaign.waitingWave
 if(id==='escort'||id==='return'){
  l.prisonStop='outer';s.escorting=true;s.scene='room';l.hall='blackwall';s.wingPos=[-.78,15.06]
 }
 return next(s,b)
}
export function landAct(s:State,cursor:number){
 const b=current(s),l=s.land!
 if(!b||l.cursor!==cursor)return ''
 // A second visit to this bounty is a personal invitation in the ward.
 // Older saves may have returned to town before showing the card.
 const bedside=b.before==='recover'&&s.scene==='room'&&l.hall==='clinic'
 if(!bedside&&s.scene!==(b.hall?'room':'city'))return ''
 const i=b.index!,c=s.campaign
 if((b.kind==='camp'||b.kind==='second')&&c.ready?.includes(i))return '请先点'+buildings[i].name+'上方的锤子'
 switch(b.kind){
  case 'letter':
   if(b.id===127)l.prisoners.push(126)
   if(b.index===undefined&&b.actor===144)s.festival=60
   if(!b.id&&(b.actor===133||b.actor===166))l.credentials++
   if(!b.id&&b.actor===170){
    if(!l.members.includes(170))l.members.push(170)
    // The mine chapter pauses the city tick while the magistrate is away;
    // settle the station's away-shifts onto its physical desk piles for manual pickup.
    bankShift(s,16,10*s.levels.prison)
   }
   if(b.id===64||b.id===108){
    if(!l.credentials||!l.prisoners.includes(b.actor!))return ''
    l.credentials--
    bankShift(s,16,10*s.levels.prison)
   }
   break
  case 'summon':l.members.push(b.actor!);break
  case 'second':{
   const key=b.lot||String(i)
   if(b.lot?!s.assigned[b.lot as 'mill'|'farm']:!c.workers.includes(i)){
    if(b.lot)return '先把第一班的人手补齐'
    const msg=develop(s,i,'入驻')
    return msg
   }
   if(!s.artisans)return '人手不够，先从别处召回一名工匠'
   s.artisans--;l.seconds.push(key);break
  }
  case 'camp':{
   const missing=[13,14].filter(n=>!c.workers.includes(n))
   if(missing.length>s.artisans)return '请先召回闲置的工匠'
   for(const n of missing){
    if(!c.levels[n]){if(!c.fixed.includes(n))c.fixed.push(n);c.levels[n]=1}
    develop(s,n,'入驻')
   }
   for(const n of [13,14])if(!l.camp.includes(n))l.camp.push(n)
   // Retain the second cursor for saves already between the two assignments.
   if(i===13)complete(s,b)
   grantOnce(s,111)
   l.herdPending=true
   return next(s,current(s)!)
  }
  case 'explore':
   if(c.opened<i&&!reveal(s))return '先夺回上一个街区'
   break
  case 'bounty':
   // The patient remains in the ward until the player accepts the offer.
   // Older saves may already include him at the end of treatment.
   if(b.before==='recover'&&!l.members.includes(153))l.members.push(153)
   if(!l.bounties.includes(i))l.bounties.push(i)
   break
  case 'reward':{
   if(l.rewards.includes(i))return ''
   l.rewards.push(i)
   credit(s,bountyReward(i))
   if(bountyXp(i)>0)queueXpClaim(s,'bounty'+i)
   break
  }
  case 'flag':
   if(c.cleared<i)return ''
   if(i===1)grantOnce(s,99)
   if(i===4&&!l.members.includes(151))l.members.push(151)
   if(i===5&&!l.members.includes(158))l.members.push(158)
   if(i===11)l.prisoners.push(156)
   l.seals.push(i);break
  default:return ''
 }
 return next(s,b)
}
