import {credit,shiftPay,bountyPay} from './quest-payout.ts'
import {story,lots,posts,type Point,type Post,type Lot,type Task} from './design.ts'
import {buildings,points,zones,develop,reveal} from './campaign.ts'
import type {State} from './game.ts'
import {newDeposit,type Tariff} from './deposit.ts'
import {beats,current} from './landRoute.ts'
export {beats,current}
export {mayMarch} from './campaign.ts'

export const halls={east:'东牢',west:'西牢',office:'案房',clinic:'疗伤所',dojo:'训练场'}
export type Hall=keyof typeof halls
export type LandState={
 active:boolean,rallied?:boolean,defended?:boolean,cursor:number,hall:Hall,done:number[],counts:Record<number,number>,opened:number[],
 seconds:string[],members:number[],credentials:number,prisoners:number[],branch?:'confess'|'track',wolfEvidence?:number,
 seals:number[],bounties:number[],rewards:number[],trained:number[],camp:number[],wounded:number,
 commendationClaim?:'heir'|'wolf',commendationUse?:'heir'|'wolf',commendationsUsed?:string[],
}
type Kind='case'|'hall'|'post'|'build'|'assign'|'second'|'upgrade'|'scene'|'letter'|'flag'|'explore'|'battle'|'bounty'|'reward'|'summon'|'camp'
export type Beat={
 id:number,kind:Kind,title:string,detail:string,at?:Point,hall?:Hall,post?:Post,lot?:Lot,index?:number,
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
 const n=h==='east'?7:10
 room(id,h,[0,3],'开放'+halls[h],100,40)
 for(let j=0;j<3;j++)room(id+1,h,[-6+j*4,0],'清扫第'+(n+j)+'号牢房',60,20,{part:j!==2})
 room(id+2,h,[6,0],'开设第'+(n===7?'三':'四')+'审讯间',90,40)
 room(id+3,h,[-3,3],'给'+halls[h]+'招看守',80)
 room(id+4,h,[3,3],'给'+halls[h]+'招审讯官',100)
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
 post(id,'intake','向黑壁狱移交'+name,'把人带到黑壁狱羁押室，交给狱卒。',{part:true,actor})
 post(id,'record','登记犯人身份','到换衣处，让他按手印，再登记姓名。',{part:true,actor,seconds:2})
 post(id,'claim','去拿收押凭证','在交接窗口拿上黑壁狱盖过章的凭证。',{part:true,actor})
 add(0,'letter','领取收押凭证',name+'的收押凭证已经盖好章。拿上凭证，回案房结案。',{actor,action:'收好凭证',at:lots.prison.at})
 scene(id===64?'receipt':'receiptWolf','囚车返程')
 room(id,'office',[0,0],'回案房交凭证',0,0,{part:true,seconds:.65})
 add(id,'letter','交上收押凭证',name+'已经关进牢房了。交上盖过章的凭证，就能领到赏金。',{actor,action:'交凭证',hall:'office'})
}
function bounty(area:number,caption:string){
 add(0,'bounty','悬赏 · '+zones[area-1].name,caption,{index:area,action:'接下悬赏',at:zones[area-1].at})
}
function fight(id:number,index:number){
 const p=points[index]
 add(id,'battle',zones[p.area-1].name+' '+p.label,p.kind==='loss'?'掩护同伴撤出蛮牛的包围圈。':'带队靠近敌人，排好阵型再开战。',{at:p.at,index})
}
function flag(id:number,n:number){
 const zone=zones[n-1]
 add(id,'flag','解锁地块 '+n,zone.name+'已经夺回来了。插上奉行旗，让大家进来。',{at:zone.at,index:n,action:'插旗开放街区'})
}
function reward(n:number,detail:string){
 add(0,'letter','完成悬赏 · '+zones[n-1].name,detail,{index:n,action:'盖上奉行印',at:zones[n-1].at})
 add(0,'reward','领取悬赏',zones[n-1].name+'的悬赏单盖好章了。收好赏金，镇上的工匠们已经在等候调遣了。',{index:n,action:'领取奖励',at:zones[n-1].at})
}
function explore(n:number){
 add(0,'explore','探查'+zones[n-1].name,'先派人探路。等雾散了，看清敌人在哪儿再出发。',{index:n,action:'派人探路',at:zones[n-1].at,delay:1})
}

;['保卫铁山','修复铁山','召集矿工','派矿工下井','收取铁砂'].forEach((title,j)=>
 add(39+j,'case',title,['核对刀疤与劫案弹痕，定罪收押。招募关口绫，阻止赤鬼众炸毁铁山。','把塌了的矿道修好。','到矿口招募矿工。','派金山井助下井采矿。','去秤台收下第一车铁砂。'][j],{at:buildings[0].at}))
add(0,'letter','铁山复工','关口绫带回第一车铁砂。工匠把新打的牢门送到了奉行所，等您验收。',{actor:170,action:'收下这封信'})
wing(44,'east')
build(49,4);build(50,5);build(51,3)
hire(52,3,'三座仓库都建好了。到招工处找三个人看仓库。')
assign(53,4);assign(54,5);assign(55,3)
build(56,6,2);upgrade(57,'castle',3)
post(58,'lobby','去前厅见米仓初','米铺掌柜亲自来找您了。去前厅听听她的来意。')
room(59,'office',[0,3],'开设案房',90,30)
room(60,'office',[0,0],'记录口供',0,0,{seconds:5,detail:'记下米仓初的状子，查清赤鬼众强占米铺的经过。'})
room(61,'office',[-5,0],'在左边雇记录员',90)
room(62,'office',[5,0],'在右边雇记录员',90)
scene('heir','赤松保卫战');scene('escort','押送朝仓义胤')
arrest(64,'朝仓义胤',133)
room(102,'clinic',[0,3],'修建疗伤所',120,40)
room(65,'clinic',[-6,0],'包扎左床的伤员',0,0,{part:true,detail:'走到左床，向左拖动绷带包扎伤口。'})
room(65,'clinic',[-2,0],'包扎右床的伤员',0,0,{detail:'走到右床，向右拖动绷带包扎伤口。'})
room(66,'clinic',[0,3],'请医生来治伤',100)
for(const [id,x,name] of [[67,2,'中度伤'],[68,6,'重伤']] as const){
 room(id,'clinic',[x,0],'给'+name+'员加床位',80,30,{part:true})
 room(id,'clinic',[x,0],'救治'+name+'员',0,0,{seconds:id===67?2:3})
}
upgrade(69,'mill',2);upgrade(70,'farm',2);build(71,0,2);build(72,4,2);build(73,6,3)
hire(74,4,'工地缺人。去招工处找四个人来轮班。')
;(['mill','farm',0,4] as const).forEach((target,j)=>{
 const b=typeof target==='string'?lots[target]:buildings[target]
 add(75+j,'second',b.name+'再派一人',['桧山幸','田畑春吉','岩井石松','益田萩'][j]+'来上工了。现在两班轮换，产量翻倍。',{at:b.at,...typeof target==='string'?{lot:target}:{index:target},action:'再派一人'})
})
build(79,10)
add(0,'letter','赤松祭典','米仓初带来了新米，弥七搭起了祭台。今夜全町一起举杯，为那些守住了家园的人！',{actor:144,at:buildings[10].at,action:'鸣鼓开祭'})
explore(1);bounty(1,'赤鬼六恶仍盘踞城外。先打通通往烽火楼的宿场街，接应返乡的百姓。')
fight(80,0);fight(81,1);fight(82,3);fight(83,4)
reward(1,'酒井宗平平安归来。帮他把赤松酒屋重新开张，招揽各地浪人。')
build(84,21,1,true);assign(84,21)
add(85,'summon','招募家臣','坂井玄次交回了腰牌。“前几仗算我帮忙。以后，我想正式跟着您干！”',{actor:142,at:buildings[21].at,action:'免费招募'})
build(86,15);build(87,18);build(88,1)
hire(89,3,'东制材所、西田和铁砂场各缺一人。去招三名工人。')
assign(90,15);assign(91,18);assign(92,1)
wing(93,'west');upgrade(98,'castle',4);flag(99,1)
explore(2);bounty(2,'黑狼水野源太占着烽火楼，先破山砦，再擒首恶。')
fight(100,5);fight(101,6);fight(104,7);fight(105,9)
scene('rescue','山路上的呼救',1)
room(103,'clinic',[-6,0],'救治受伤的捕吏',0,0,{seconds:1.8})
room(356,'clinic',[6,0],'救回山冈甚六',0,0,{seconds:3,actor:153,detail:'山冈甚六拒受赤鬼众的火印，被打成重伤。快替他止血！'})
bounty(2,'猎户甚六认得后山的路。趁水野源太还没逃回深山，堵住烽火楼的退路。')
fight(106,10);reward(2,'黑狼落网，官银劫案与庄主遇害案终于可以审理了。')
scene('wolf','二审黑狼')
build(107,22)
add(0,'letter','重燃烽火','烽火楼升起赤松旗，知会黑壁狱准备接收重犯。',{at:buildings[22].at,action:'查看信号'})
scene('return','押送水野源太')
arrest(108,'水野源太',166);flag(109,2)
add(0,'letter','重开骑马营','草场已经夺回来了。再找两名熟悉马性的守卫，分驻两营。',{at:buildings[13].at,delay:1.5,action:'回去找守卫'})
post(110,'claim','找两名守卫','回招工处找真壁半藏和城户守纲。',{amount:2})
for(const j of [0,1])add(111,'camp','派出'+buildings[13+j].staff.fullName,'营地得有人轮班看守。先把守卫安排好，再去西边探路。',{at:buildings[13+j].at,index:13+j,part:j===0,action:'安排守卫'})
add(0,'letter','奉行所急报','修路的人堵住了官道。牢中暴动，重犯抢马出逃，请大人速回！',{actor:132,at:points[11].at,delay:1.5,action:'策马回援'})
scene('ranch','追缉逃犯',.4)
room(112,'dojo',[0,3],'开设训练场',150,50)
room(113,'dojo',[-6,0],'训练第一名步兵',0,0,{seconds:2,part:true})
room(113,'dojo',[-6,0],'训练第二名步兵',0,0,{seconds:2})
room(114,'dojo',[0,0],'开放二号道场',120,40)
room(306,'dojo',[0,0],'练习正面迎敌',0,0,{seconds:2.5})
room(115,'dojo',[6,0],'开放三号道场',120,40)
room(307,'dojo',[6,0],'练习包围敌人',0,0,{seconds:2.5})
upgrade(117,'castle',5)
explore(3);bounty(3,'蛮牛杉山熊藏强占草场修建赌坊。先拿下他把持的刀锻冶。')
fight(118,11);scene('cart','追往河畔的车')
fight(119,12);fight(120,13);fight(121,14)
reward(3,'赤鬼众撤往河畔。把刀锻冶交还匠人，再去截住蛮牛。')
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
march(4,124,'直追河畔工地，擒住蛮牛，解救被绑的营造匠师。')
dispatch(127,139,'押送蛮牛','烽火楼已备好快马，押送杉山熊藏前往黑壁狱。','签发押解状',4,'bullTransfer')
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
march(8,152,'守住侧门，护下崖边的马群，阻止水獭逼卖田地。')
build(156,28);flag(157,8)
upgrade(158,'castle',8)
march(9,159,'肃清牧场出口，给马群找回饮水的地方。')
build(163,29);assign(164,29);flag(165,9)
march(10,166,'在赤鬼众烧毁图纸前夺回学问所，查明安全泄水的办法。')
build(170,30)
dispatch(171,158,'疏散下游','三桥绢按图分流。请志乃赶回银川村，带乡亲和牲畜撤上高坡。','送出急信',10)
flag(172,10)
march(11,173,'捣破总坛，拿下谷口右京，收回逼签的田契。')
build(177,31)
add(178,'scene','银川通水','收到下游平安的回信后，发令拆坝。',{scene:'river',at:zones[10].at,before:'safe'})
flag(179,11)

// Cue a conversation at the preceding hand-off. No extra cursor slots before area 4.
const introductions:Record<number,string>={
 44:'east',47:'jailers',49:'stores',52:'storekeepers',53:'sendKeepers',56:'fortify',57:'keep',
 58:'respect',59:'complaint',60:'witness',61:'petition',64:'blackwall',102:'commendation',
 66:'doctor',69:'repairs',74:'shifts',79:'festival',86:'homecoming',93:'west',99:'expedition',
 103:'hunter',107:'beacon',108:'warden',112:'drill',113:'coach',114:'teacher',117:'advance',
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
 if(s.land&&!s.land.active&&s.land.cursor===oldEnd&&s.land.done.includes(123))s.land.active=true
 if(s.land||s.step!==story.length)return
 s.land={active:true,cursor:0,hall:'east',done:[],counts:{},opened:[],seconds:[],members:[],credentials:0,prisoners:[],
  seals:[],bounties:[],rewards:[],trained:[0,0,0],camp:[],wounded:0}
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
   // Daily stipends for new work, never pay again for a completed mine or a pre-cleared battle.
   if(['hall','post'].includes(b.kind))credit(s,shiftPay)
  }
 }
 s.leg=0;s.progress=b.part?l.counts[b.id]:0;s.workTime=0;s.deposit=newDeposit()
 l.active=l.cursor<beats.length
 return b.title+'  ✓'
}
// Reconcile confirmed progress on play and when loading saves. Never simulate player input.
export function syncLand(s:State){
 let msg=''
 for(let b=current(s);b;b=current(s)){
  const c=s.campaign
  const done=b.kind==='case'?!!s.trial&&(s.trial.done||['repair','recruit','assign','collect'].indexOf(s.trial.phase)>=b.id-39):
   b.kind==='upgrade'?s.levels[b.lot!]>=b.level!:
   b.kind==='build'?(c.levels[b.index!]||0)>=b.level!:
   b.kind==='assign'?c.workers.includes(b.index!):
   b.kind==='battle'?c.won.includes(b.index!):
   b.kind==='explore'?c.opened>=b.index!:false
  if(!done)break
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
export function landRoom(s:State,b:Beat){
 const l=s.land!
 if(!l||current(s)!==b||!b.hall||l.hall!==b.hall||s.scene!=='room')return ''
 if(b.cost&&Object.entries(b.cost).some(([k,v])=>s.deposit.paid[k as keyof Tariff]<v))return ''
 switch(b.id){
  case 45:case 94:s.cells++;break
  case 47:case 48:case 96:case 97:s.guards++;break
  case 102:l.wounded=4;break
  case 67:case 68:case 65:case 103:case 356:
   if(b.part&&b.id!==65){l.opened.push(b.id);break}
   l.wounded=Math.max(0,l.wounded-1)
   if(b.id===356){l.members.push(153);delete s.campaign.waitingWave}
   break
  case 113:l.trained[0]++;break
  case 306:l.trained[1]++;break
  case 307:l.trained[2]++;break
 }
 return next(s,b)
}
export function landSceneEnd(s:State,id:string,result:string){
 const b=current(s),l=s.land!
 if(!b||b.kind!=='scene'||b.scene!==id)return ''
 if(id==='wolf'){
  if(result!=='track'&&result!=='confess')return ''
  l.branch=result
  if(result==='track')s.stock.iron+=100
  else s.stock.coin+=300
 }
 if(id==='heir'){delete l.rallied;delete l.defended}
 if(id==='rescue')l.wounded=2
 if(id==='cart')delete s.campaign.waitingWave
 if(id==='escort'||id==='return'){
  s.escorting=true;s.scene='prison';s.pos=[...posts.gate.gate]
 }
 return next(s,b)
}
export function landAct(s:State,cursor:number){
 const b=current(s),l=s.land!
 if(!b||l.cursor!==cursor||s.scene!==(b.hall?'room':'city'))return ''
 const i=b.index!,c=s.campaign
 if((b.kind==='camp'||b.kind==='second')&&c.ready?.includes(i))return '请先点'+buildings[i].name+'上方的锤子'
 switch(b.kind){
  case 'letter':
   if(b.id===127)l.prisoners.push(126)
   if(b.index===undefined&&b.actor===144)s.festival=60
   if(!b.id&&(b.actor===133||b.actor===166))l.credentials++
   if(!b.id&&b.actor===170){if(!l.members.includes(170))l.members.push(170);s.stock.coin+=850;s.stock.wood+=180}
   if(b.id===64||b.id===108){
    if(!l.credentials||!l.prisoners.includes(b.actor!))return ''
    l.credentials--;s.stock.coin+=550;s.stock.wood+=140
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
  case 'camp':
   if(!c.workers.includes(i)){
    if(!s.artisans)return '先召回一名工匠'
    if(!c.levels[i]){c.fixed.push(i);c.levels[i]=1}
    develop(s,i,'入驻')
   }
   l.camp.push(i);break
  case 'explore':
   if(c.opened<i&&!reveal(s))return '先夺回上一个街区'
   break
  case 'bounty':l.bounties.push(i);break
  case 'reward':l.rewards.push(i);credit(s,bountyPay);break
  case 'flag':
   if(c.cleared<i)return ''
   if(i===4&&!l.members.includes(151))l.members.push(151)
   if(i===5&&!l.members.includes(158))l.members.push(158)
   if(i===11)l.prisoners.push(156)
   l.seals.push(i);break
  default:return ''
 }
 return next(s,b)
}
