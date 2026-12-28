import {indoorPanel} from './indoor-rewards.ts'
import {expeditionPanel} from './expeditions.ts'
import {contents} from '../art/edo-ui/runtime/supplies.ts'
import {exercises} from './inspection'
import {upgradePanel} from './upgrade.ts'
import {ceremony,resources,prizeGrid} from './ceremony.ts'
import {openingPay,bountyPay,firstGift,festivalPay} from './quest-payout.ts'
import {questBook} from './quest-book.ts'
import {researchPanel} from './research'
import {fieldPanel} from './field-actions'
import {cityPanel} from './city-panel'
import {dailyPanel} from './daily-ui.ts'
import {retainerPanel} from './retainers.ts'
import {storyPanel} from './story-panels.ts'
import {mainQuestCount,current} from './land'
import {pict} from './hud.js'
import {buildings,zones,points,production,nextPoint} from './campaign'
import {wingTask,wingNames,wingIds,attendants} from './wings'
import {worker,appointment,builder,millHand,riceHand,riceHead,type Worker} from './workers'
import {contracts,shiftPost,shifts} from './worker-shifts.ts'
import {task,free,power,forces,tactics,costs,rates,capacity,bill,enough,names,workerReward} from './game'
import {keys,lots,sites,story,posts} from './design'
import type {State} from './game'
import type {Lot,Site,Post} from './design'
import {readManual} from './saves'
import {busts} from './cast-art.ts'

const button=(act:string,text:string,style='',icon='',disabled=false)=>
 '<button class="'+style+'" data-act="'+act+'" '+(disabled?'disabled':'')+'>'+(icon?pict(icon):'')+text+'</button>'
const title=(ico:string,name:string,body:string,closable=true)=>
 '<h1 id="heading">'+pict(ico)+name+(closable?'<button class="close" data-act="关" aria-label="关闭"></button>':'')+'</h1>'+body
const row=(label:string,value:string|number,icon='')=>'<div class="row"><span>'+(icon?pict(icon):'')+label+'</span><b>'+value+'</b></div>'
const card=(body:string)=>'<article>'+body+'</article>'
const intro=(body:string)=>'<p>'+body+'</p>'
const fine=(body:string)=>'<small>'+body+'</small>'
const campaignRecord=(rows:[string,string|number][])=>'<div class="campaign-record">'+rows.map(([label,n])=>
 '<div>'+label+'<strong>'+n+'</strong></div>').join('')+'</div>'
function savePanel(id:string,demo:boolean){
 const manual=readManual(demo),mode=demo?'演示':'主线'
 const saved=typeof manual==='string'?null:manual.state
 const date=new Date(saved?.saved??0)
 const pad=(n:number)=>String(n).padStart(2,'0')
 const time=pad(date.getMonth()+1)+'月'+pad(date.getDate())+'日 '+pad(date.getHours())+':'+pad(date.getMinutes())
 const summary=saved?time+' · '+(demo?'天守阁 '+saved.levels.castle+' 级':saved.step+' / '+mainQuestCount):
  manual==='empty'?'尚未保存':manual==='invalid'?'存档损坏或版本不兼容':'本机存储不可用'
 const info=row('手动存档',summary,'slips')
 const cancel=button('头像','取消','alt')
 if(id==='重置')return title('quest','从头开始',
  intro(demo?'演示进度将回到四级主城。':'主线将从米铺追捕重新开始。')+
  intro('当前'+mode+'进度和战斗养成将重置。<br>手动存档和'+(demo?'主线':'演示')+'进度会保留。')+
  button('确认重开','确认从头开始')+cancel)
 if(id==='存档'||id==='读档'){
  const load=id==='读档'
  const preview=card(info+(saved?row('存档任务',task(saved).title):''))
  return title('slips',load?'读取存档':'覆盖存档',preview+
   intro(load?'读取这份'+mode+'存档？<br>此后的进度和战斗养成将丢失。':'用当前进度覆盖这份'+mode+'手动存档？<br>覆盖后无法撤销。')+
   (load?button('确认读档','确认读档','','',!saved):button('确认覆盖','确认覆盖'))+cancel)
 }
 return '<div class="profile-save">'+info+'<div class="actions">'+
  button('存档','存档','sub','',manual==='unavailable')+button('读档','读档','alt','',!saved)+button('重置','从头开始')+
  '</div></div>'
}
const seconds=(n:number)=>Math.ceil(n)+' 秒'
const lotArt={castle:'city',farm:'food',mill:'wood',prison:'clinic',house:'hero'}
function rosterLine(site:string,person:Worker,status:string,action=''){
 const content='<span>'+site+'</span><span>'+person.job+'</span><b>'+person.fullName+'</b><span>'+status+'</span>'
 return action?button(action,content,'staff-row'):'<div class="staff-row">'+content+'</div>'
}
function staffBook(s:State){
 const c=s.campaign
 const main=rosterLine('制材所',millHand,s.assigned.mill?'在岗':'待安排','l-mill')+
  rosterLine('稻田',riceHead,'负责人','l-farm')+
  rosterLine('稻田',riceHand,s.assigned.farm?'在岗':'待安排','l-farm')
 const second=shifts.filter(p=>s.land?.seconds.includes(p.key)).map(p=>rosterLine(p.name,p.second,'第二班')).join('')
 const sworn=(s.land?.members||[]).map(id=>rosterLine('奉行所',worker(String(id) as Worker['role'],id===153?'猎户':id===142?'家臣':undefined),'战力 +8')).join('')
 const wings=wingIds.map(k=>rosterLine(wingNames[k],attendants[k],['待聘','在岗','领班'][s.wings.rooms[k].staff])).join('')
 const towns=buildings.map((b,i)=>{
  const open=b.area<=c.cleared
  const status=c.workers.includes(i)?'在岗':!open?'未收复':c.levels[i]?'待安排':'待修复'
  return rosterLine(b.name,b.staff,status,open&&s.scene==='city'?'b-'+i:'')
 }).join('')
 return title('alliance','职人名册',
  '<h2 class="staff-head">城内工作</h2>'+main+second+sworn+
  (s.research?.levels[2007]?button('tech-info-2007','新田 · 管理派工','sub','food'):'')+
  '<h2 class="staff-head">四馆值班</h2>'+wings+button('wing','巡查分馆','sub','clinic')+
  '<h2 class="staff-head">主城工作地点　'+c.workers.length+' / '+buildings.length+'</h2>'+
  fine(s.scene==='city'?'点开已收复的建筑，可以派人干活，也能把人叫回来。':'回主城后，点开建筑就能安排人手。')+
  (s.scene==='city'?'':button('city','返回主城','sub','city'))+towns)
}
const formation=(s:State)=>row('阵法',tactics[s.formation]+' · 战力 '+forces(s),'horse')+button('换阵','切换至'+tactics[(s.formation+1)%3],'sub')
export function panel(s:State,id:string,demo:boolean){
 const q=task(s),lv=s.levels,can=free(s)
 const b=current(s),l=s.land
 if(id.startsWith('库管-')&&workerReward(s)>=3){
  const count=workerReward(s),n=Number(id.split('-')[1])
  const group=contracts(s),shift=group?.[n]
  const place=shift??(!group&&count===3?buildings[[4,5,3][n]]:undefined)
  if(!place)return ''
  const person='person' in place?place.person:place.staff
  return ceremony((shift?'新职人':'新库管')+'　'+(n+1)+' / '+count,'<div class="join-hire"><img alt="" src="'+busts[parseInt(person.role)]+'"><strong>'+person.fullName+
   '</strong><span>'+place.name+' · '+person.job+'</span>'+(shift?'<em>'+shift.effect+'</em>':'')+'</div>',button('领取工人','确认','edict-btn'))
 }
 if(id==='新农夫'&&workerReward(s)===1){
  return ceremony('农夫入职','<div class="join-hire"><img src="'+busts[parseInt(riceHand.role)]+'" alt=""><strong>'+riceHand.fullName+
   '</strong><span>稻田 · 农夫</span></div>',button('领取工人','确认','edict-btn'))
 }
 if(id==='招工'){
  const count=workerReward(s)
  if(!count)return ''
  const group=contracts(s)
  const people=group?group.map(p=>p.person):count===3?[4,5,3].map(i=>buildings[i].staff):count===2?[millHand,worker('142-work','工匠')]:[riceHand]
  const portraits=people.map((person,i)=>({name:count>=3?person.fullName:appointment(person),
   art:'<img class="edict-portrait" src="'+busts[parseInt(person.role)]+'" alt="">',tone:count>=3?count===3&&i===(group?0:2)?'green' as const:'silver' as const:'gold' as const}))
  return ceremony('恭喜获得',prizeGrid(portraits,true),group?button('领取工人','点击屏幕继续','edict-next'):button('领取工人','领取','edict-btn'))
 }
 if(id==='任务簿'||id.startsWith('任务簿-'))return questBook(s,id,demo,busts,pict)
 if(id==='平定'&&l)return ceremony('银川重归清流','<div class="edict-line">宗兵卫落网，银川通水。赤松和银川的乡亲从此守望相助。</div>'+
  campaignRecord([['主线',s.step+' / '+mainQuestCount],['收复地块',l.seals.length+' / '+zones.length],['已训练步兵',l.trained.reduce((n,v)=>n+v,0)]]),
  button('关','返回城下','edict-btn')+button('战报','查看战报','edict-btn cool'),'win')
 const modular=indoorPanel(s,id,pict)??expeditionPanel(s,id)??dailyPanel(s,id,demo)??researchPanel(s,id)??fieldPanel(s,id)??cityPanel(s,id,pict)??
  retainerPanel(s,id==='奉行令'&&b?.kind==='summon'?'酒馆':id,demo)??storyPanel(s,id,pict)
 if(modular!==undefined)return modular
 if(id==='奉行令'&&b&&l){
  const icon=b.kind==='flag'?'city':b.kind==='reward'?'gift':b.kind==='explore'?'search':'quest'
  const art=b.actor&&busts[b.actor]?'<img class="edict-portrait" src="'+busts[b.actor]+'" alt="">':''
  const result=b.title==='重燃烽火'?(l.branch==='confess'?'口供核对完毕 · 铜钱 +300':'找到藏起来的铁砂 · 铁砂 +100'):''
  const detail=b.kind==='reward'?row('额外赏赐','勾玉 +'+bountyPay.jade,'gem'):b.kind==='second'||b.kind==='camp'?row('空闲人手',s.artisans,'ronin'):
   b.id===64||b.id===108?row('收押凭证',l.credentials+' / 1','quest'):!b.id&&b.actor===170?row('增建拨款','铜钱 +850 · 木材 +180','coin'):result?fine(result):''
  return title(icon,b.title,'<div class="edict">'+art+intro(b.detail)+'</div>'+ (detail?card(detail):'')+
   '<div class="duty-receipt">'+button('任务簿','任务目录','alt','quest')+button('办妥-'+l.cursor,b.action||'接受任务','',icon)+'</div>')
 }
 if(id==='亲手查验')return title('search','亲手查验',
  fine('回看不会推进任务或发放报酬。')+
  keys(exercises).map(k=>button('查验-'+k,exercises[k].title,'sub')).join('')+
  button('头像','返回','alt'))
 if(id==='战报')return ceremony('赤松与银川',campaignRecord([['收复街区',s.campaign.cleared+' / '+zones.length],
  ['战斗与宝箱',s.campaign.won.length+' / '+points.length]]),button('关','回城','edict-btn'),'built')
 if(id==='zone'){
  const z=zones[s.campaign.cleared]
  if(!z)return ''
  const ok=s.levels.castle>=z.gate
  return title('search',z.name,card(row('城下进度',s.campaign.cleared+' / '+zones.length)+row('天守阁',lv.castle+' / '+z.gate,'city'))+
   intro(ok?'派人探路，等雾散开，再一个个夺回街口。':'先升级天守阁，才能派人去探路。')+button('开雾',ok?'驱散迷雾':'前往天守阁','','search'))
 }
 if(id.startsWith('pt-')){
  const i=Number(id.slice(3)),p=points[i],chest=p.kind==='chest'
  if(!p)return ''
  return title(chest?'gift':'sword',zones[p.area-1].name+' · '+p.label,
   card(row('目标',chest?'打开宝箱':p.kind==='loss'?'退出弥五郎的伏圈':p.kind==='boss'?'敌方头领':'击退守兵')+row('战力',forces(s),'sword'))+
   fine(chest?'打开宝箱，拿到勾玉和铜钱。':'前排两人挡住敌人，后排三人从侧面进攻。')+
   button('进军-'+i,chest?'前去开箱':'出发迎战','','horse',!!s.campaign.moving))
 }
 if(id.startsWith('staff-')){
  const key=id.slice(6),shift=shiftPost(s,key)
  if(shift){
   const slots=Array.from({length:4},(_,i)=>{
    const person=shift.people[i]
    return person?'<span><img src="'+busts[parseInt(person.role)]+'" alt=""><small>'+person.fullName+'</small></span>':'<span aria-label="空位">＋</span>'
   }).join('')
   return title('ronin',shift.name,card(shift.rows.map(([k,v])=>row(k,v)).join('')+'<div class="join-slots">'+slots+'</div>')+
    button(shift.action,shift.done?'已派遣':'派遣','alt','',shift.done))
  }
  if(key==='mill'||key==='farm'){
   const assigned=s.assigned[key],worker=key==='mill'?millHand:riceHand
   const hiring=!can&&!assigned&&q.where===key&&q.action==='assign'
   if(key==='farm'&&!can&&(q.action==='assign'||assigned&&q.action==='collect')){
    const speed=rates(s).farm,cap=capacity(s,'farm'),seconds=speed?Math.ceil(cap/speed):0
    const workerSlot=(w:Worker)=>'<span><img src="'+busts[parseInt(w.role)]+'" alt="'+w.fullName+'"><small>'+w.fullName+'</small></span>'
    const slots=Array.from({length:4},(_,i)=>i===0&&assigned?workerSlot(worker):'<span aria-label="空位">＋</span>').join('')
    return title('food','稻田　'+s.levels.farm+' 级',card(row('每秒产出','＋'+speed,'food')+
      row('产满用时',seconds?Math.floor(seconds/60)+' 分 '+seconds%60+' 秒':'—')+
      '<div class="join-slots">'+slots+'</div>')+button('派遣-farm',assigned?'已派遣':'派遣','',undefined,assigned))
   }
   return title('ronin',lots[key].name+' · 派工',card(
    (key==='farm'?row(riceHead.job,riceHead.fullName):'')+
    row(assigned?'在岗':'候选',appointment(worker),'ronin')+
    (l?.seconds.includes(key)?row('第二班',key==='mill'?'桧山幸':'田畑春吉'):'')+
    row('库存',Math.floor(s.stockpile[key])+' / '+capacity(s,key),lotArt[key])+row('每秒产出',rates(s)[key]))+
    (hiring?button('派遣-'+key,'派遣'+appointment(worker),'','ronin'):''))
  }
  const i=Number(key),site=buildings[i],c=s.campaign,worker=c.workers.includes(i)
  if(!site||!c.levels[i])return ''
  if(site.style==='warehouse'&&b&&b.id>=53&&b.id<=56){
   const member='<span><img src="'+busts[parseInt(site.staff.role)]+'" alt=""><small>'+site.staff.fullName+'</small></span>'
   const slots=Array.from({length:4},(_,j)=>!j&&worker?member:'<span>＋</span>').join('')
   return title('ronin',site.name+'　'+c.levels[i]+' 级',card(row('在岗库管',worker?'1 / 4':'0 / 4')+
    row(worker?'已入岗':'候选',site.staff.fullName)+'<div class="join-slots">'+slots+'</div>')+button('入驻-'+i,worker?'已派遣':'派遣','',undefined,worker))
  }
  const heldStory=worker&&l?.heldDispatch===i
  const item=production(i)
  return title('ronin',site.name+' · 派工',card(row(worker?'在岗':'候选',appointment(site.staff),'ronin')+
   (l?.seconds.includes(key)?row('第二班',i===0?'岩井石松':'益田萩'):'')+row('空闲工匠',s.artisans+' 人')+
   row(names[item]+'库存',Math.floor(c.stored[i]||0)+' / '+c.levels[i]*180))+
   (heldStory?button('入驻-'+i,'已派遣','sub','ronin',true):button((worker?'召回-':'入驻-')+i,worker?'召回':'派工','sub','ronin')))
 }
 if(id.startsWith('l-')||id.startsWith('b-'))return upgradePanel(s,id)
 if(id==='头像')return title('portrait','赤松奉行所',
  card(row(demo?'演示存档':'主线进度',demo?'自由经营':s.step+' / '+mainQuestCount,'quest')+
  row('当前任务',q.title)+fine(q.detail)+(l?'<div class="profile-stats">'+row('已开放街区',l.seals.length+' / '+zones.length)+
   row('牢房 · 审讯间',s.cells+' · '+(2+Number(l.done.includes(46))+Number(l.done.includes(95))))+
   row('步兵训练',l.trained.reduce((a,v)=>a+v,0)+' / 4')+'</div>':''))+
  savePanel(id,demo)+
  (l?'':intro('拖动摇杆或按方向键走路，在光圈里站到进度条走完。<br>点左下角「任务」看列表，点任务名称看指引。'))+
  button('任务簿','查看任务列表','alt','quest')+
  button('关','继续','sub')+(can&&!s.trial?.done?button('审案','去门口看看','','quest'):'')+button('亲手查验','回看第一人称小游戏','sub','search')+button('追捕','回看米铺追捕','sub','horse')+button('街劫','回看街头突袭','sub','sword')+button('音效','开关声音','alt')+(can?button('wing',wingTask(s.wings)?.title||'查看分馆','sub','clinic'):'')+button('切档',demo?'返回主线存档':'切换到演示存档','','world')+
  fine('单机版 0.7.0　·　自动保存不会覆盖手动存档'))
 if(id==='存档'||id==='读档'||id==='重置')return savePanel(id,demo)
 if(id==='竣工')return ceremony('赤松开城',prizeGrid(resources(openingPay(38)))+
  '<div class="edict-line">天守阁升至二级。奉行所门外传来一阵喧哗。</div>',
  button('审案','审理黑田佐助案','edict-btn')+button('wing','前往医馆','edict-btn cool')+
  button('world','前往大地图','edict-btn cool')+button('关','留在城中','edict-btn cool'),'built')
 if(/^(待办|搜索|攻城|找寻-|背包|囊-|资材-|总览-|短缺-|折兑-|入库单-)/.test(id))return contents(s,id,demo)
 if(id==='记录'||id==='邮件')return title('mail','最近记录',s.log.slice(0,10).map((msg,i)=>row(i?'之前':'最新',msg)).join(''))
 if(id==='职人名册'&&can)return staffBook(s)
 if(id==='轮值'||id==='家臣'||id==='身份')return title('alliance','值班安排',
  card(row('牢房',s.cells+' 间','clinic')+row('在岗家臣',s.guards+' 名','alliance')+row('已释放',s.released+' 人')+
  row('每八秒入账',lv.prison*10+' 文','coin')+(l?row('家臣和步兵战力','+'+(8*l.members.length+5*l.trained.reduce((a,v)=>a+v,0)),'sword'):''))+fine('捕吏负责押送，审讯官负责查案，工匠负责教手艺。有人办释放手续后，离线也能领到离线收入。')+
  (can?button('职人名册','查看城内和四馆的人手','sub','ronin'):'')+
  button('l-prison','扩建奉行所','sub'))
 if(id==='首礼')return ceremony('上任礼物',prizeGrid(resources(firstGift)),
  button('领礼',s.gift?'已领取':'收下贺礼','edict-btn','',s.gift)+button('关','返回','edict-btn cool'))
 if(id==='祭典')return ceremony('丰收祭',prizeGrid(resources(festivalPay))+'<div class="edict-line">消耗稻米 20</div>',
  button('开祭',s.festival?seconds(s.festival)+'后可以再办':'举办祭典','edict-btn','',s.festival>0||s.stock.food<20)+button('关','返回','edict-btn cool'))
 if(id==='评星'||id==='缉捕')return title('star',id==='评星'?'领地功绩':'赤松讨捕状',card(row('占领据点',s.owned.length+' / 4','world')+row('完成巡查',s.rounds+' 轮','clinic'))+intro('每占领一个据点就能得到 10 枚勾玉。亲自巡查一圈牢房，还能多拿 3 枚。')+button('搜索','查看据点','','world'))
 if(id==='英雄')return title('hero','赤松奉行',card(row('武艺',s.hero+' 段','sword')+row('战力',power(s)))+
  (s.hero>=6?intro('武艺已满级'):intro('练武后战力 +35')+button('修习',bill({coin:150*s.hero,food:25*s.hero}),'','sword',!enough(s,{coin:150*s.hero,food:25*s.hero})))+button('编队','调整队伍','sub','horse'))
 if(id==='建造')return title('build','主城建造',card((s.order?row(lots[s.order.lot].name,s.order.left?seconds(s.order.left):'待确认'):row('建造队列','空闲'))+row(builder.job,builder.fullName))+
  (can?button('职人名册','工匠名单 · 空闲工匠 '+s.artisans+' 人','','ronin'):'')+
  keys(lots).filter(k=>k!=='prison').map(k=>button('l-'+k,lots[k].name+'　'+(lv[k]?'等级 '+lv[k]:'待建造'),'sub',lotArt[k])).join(''))
 if(id.startsWith('p-')){
  const k=id.slice(2) as Post
  return title('clinic',posts[k].name,intro('当前任务 · '+q.title)+fine(q.detail)+button('令','查看指引'))
 }
 return ''
}
