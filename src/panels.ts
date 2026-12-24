import {pict} from './hud.js'
import {task,free,price,power,forces,tactics,costs,rates,capacity,bill,enough,names} from './game'
import {keys,lots,sites,story,posts} from './design'
import type {State} from './game'
import type {Lot,Site,Post} from './design'

const button=(act:string,text:string,style='',icon='',disabled=false)=>
 '<button class="'+style+'" data-act="'+act+'" '+(disabled?'disabled':'')+'>'+(icon?pict(icon):'')+text+'</button>'
const title=(ico:string,name:string,body:string)=>
 '<h1 id="heading">'+pict(ico)+name+'<button class="close" data-act="关" aria-label="关闭">×</button></h1>'+body
const row=(label:string,value:string|number,icon='')=>'<div class="row"><span>'+(icon?pict(icon):'')+label+'</span><b>'+value+'</b></div>'
const card=(body:string)=>'<article>'+body+'</article>'
const intro=(body:string)=>'<p>'+body+'</p>'
const fine=(body:string)=>'<small>'+body+'</small>'
const seconds=(n:number)=>Math.ceil(n)+' 秒'
const lotArt={castle:'city',farm:'food',mill:'wood',prison:'clinic',house:'hero'}
const formation=(s:State)=>row('阵法',tactics[s.formation]+' · 战力 '+forces(s),'horse')+button('换阵','切换至'+tactics[(s.formation+1)%3],'sub')
const effects={castle:'提升战力和建筑等级上限。三级开启祭典，四级开启家臣与邮件。',farm:'农夫定时收获稻米，用来训练和扩建。',mill:'工匠定时产出木材，用来修缮和营造。',prison:'每级增加轮值铜钱收入。',house:'每级增加 46 点战力。'}
export function panel(s:State,id:string,demo:boolean){
 const q=task(s),lv=s.levels,can=free(s)
 if(id==='头像')return title('portrait','赤松奉行所',
  card(row(demo?'演示存档':'主线进度',demo?'自由经营':s.step+' / '+story.length,'quest')+
  row('奉行令',q.title)+fine(q.detail))+
  intro('拖动或用方向键行走，站在金圈内办差。<br>点左下角卷轴可自动前往。')+
  button('关','继续','sub')+button('切档',demo?'返回主线存档':'体验三屏 · 独立演示档','','world')+
  button('重置','重开'+(demo?'演示':'主线')+'存档','alt')+fine('单机版 0.5.0　·　进度自动保存在本机'))
 if(id==='重置')return title('quest','重开存档',intro('当前'+(demo?'演示':'主线')+'存档将被清空，另一份存档会保留。')+button('确认重开','确认重开')+button('关','取消','alt'))
 if(id==='禀报')return title('portrait','捕吏禀报',intro(q.detail)+button('已阅','调人增援'))
 if(id==='竣工')return title('city','赤松开城',intro('两处工坊与稻田已开工。幕府拨下军资，命你领兵平定四方。')+card(row('稻米','+ 120','food')+row('木材','+ 90','wood')+row('勾玉','+ 20','gem'))+button('world','前往大地图','','world')+button('关','留在城中','sub'))
 if(id==='背包')return title('bag','行囊',
  card(keys(names).map(k=>row(names[k],s.stock[k],k==='jade'?'gem':k)).join('')+row('体力',Math.floor(s.energy)+' / 120','potion'))+
  fine('体力每三秒恢复一点。'+(can?'使用药草可立即恢复。':'办差可赚取铜钱，雇人花费 30 文。'))+
  (can?button('用药','药草 5 · 恢复 40 体力','sub','potion',s.energy>=120||s.stock.herb<5)+button('兑换','勾玉 3 · 换取 60 木材与稻米','','gem',s.stock.jade<3):''))
 if(id==='记录'||id==='邮件')return title('mail','奉行日录',s.log.slice(0,10).map((msg,i)=>row(i?'旧报':'新报',msg)).join(''))
 if(id==='轮值'||id==='家臣'||id==='身份')return title('alliance','番所轮值',
  card(row('牢房',s.cells+' 间','clinic')+row('在职家臣',s.guards+' 名','alliance')+row('累计放免',s.released+' 人')+
  row('每八秒入账',lv.prison*10+' 文','coin'))+fine('捕吏押送、审讯官查案、工匠教习。放免官值守期间，离线最多结算两小时。')+
  button('prison','巡视牢房','','clinic')+button('l-prison','扩建奉行所','sub'))
 if(id==='首礼')return title('gift','就任贺礼',card(row('铜钱',300,'coin')+row('勾玉',10,'gem'))+button('领礼',s.gift?'已领取':'收下贺礼','','',s.gift))
 if(id==='祭典')return title('lantern','丰收祭',intro('消耗 20 份稻米犒赏家臣，换取 120 文铜钱与 5 份药草。')+button('开祭',s.festival?seconds(s.festival)+'后可再举办':'举办祭典','','lantern',s.festival>0||s.stock.food<20))
 if(id==='评星'||id==='悬赏')return title('star',id==='评星'?'领地功绩':'幕府悬赏',card(row('平定据点',s.owned.length+' / 4','world')+row('完成巡查',s.rounds+' 轮','clinic'))+intro('每占领一处据点，获 10 枚勾玉。亲自在狱中巡查一轮，另得 3 枚。')+button('搜索','查看据点','','world')+button('prison','返回奉行所','sub','clinic'))
 if(id==='英雄')return title('hero','赤松奉行',card(row('武艺',s.hero+' 段','sword')+row('战力',power(s)))+
  (s.hero>=6?intro('武艺已臻化境'):intro('修习后战力 +35')+button('修习',bill({coin:150*s.hero,food:25*s.hero}),'','sword',!enough(s,{coin:150*s.hero,food:25*s.hero})))+button('编队','整备队伍','sub','horse'))
 if(id==='建造')return title('build','城下营造',card(s.order?row(lots[s.order.lot].name+'施工中',seconds(s.order.left)):row('建造队列','空闲'))+
  keys(lots).map(k=>button('l-'+k,lots[k].name+'　'+(lv[k]?'等级 '+lv[k]:'待建造'),'sub',lotArt[k])).join(''))
 if(id==='搜索'||id==='攻城')return title('world','周边据点',card(row('我军战力',forces(s),'sword'))+keys(sites).map(k=>
  button('s-'+k,sites[k].name+'　'+(s.owned.includes(k)?'已占领':'守军 '+sites[k].guard),s.owned.includes(k)?'alt':forces(s)>=sites[k].guard?'sub':'','world')).join(''))
 if(id==='编队')return title('horse','出阵整备',card(s.march?row('行军至'+sites[s.march.site].name,seconds(s.march.left)):row('队伍','待命'))+
  (s.march?button('world','查看行军') : formation(s)+fine('鱼鳞阵省体力，鹤翼阵增 45 战力，雁行阵增 20 战力且行军更快。')+button('搜索','选择目标','','world')))
 if(id.startsWith('s-')){
  const k=id.slice(2) as Site,n=sites[k],won=s.owned.includes(k),cost=costs[s.formation]
  const gain={rice:'稻田每秒多产 3 份稻米',bamboo:'制材所每秒多产 3 份木材',port:'每次放免额外获得两份药草',fort:'平定白川关，镇守北境'}
  return title('world',n.name,card(row('守军战力',won?'已平定':n.guard,'sword')+row('体力',Math.floor(s.energy)+' / 120'))+
   fine(gain[k])+(won?button('city','返回主城'):s.march?button('world','行军中 · '+seconds(s.march.left)):
   formation(s)+intro(forces(s)>=n.guard?'兵力充足，胜券在握':'兵力不足，强攻将败。修习武艺或扩建武家屋敷。')+
   button('出阵-'+k,(forces(s)<n.guard?'强攻':'出阵')+' · 体力 '+cost,'','horse',s.energy<cost)+button('英雄','修习武艺','alt')))
 }
 if(id.startsWith('l-')){
  const k=id.slice(2) as Lot,n=lots[k],level=lv[k],c=price(s,k)
  let actions=''
  if(s.order?.lot===k)actions=button('关','施工中 · '+seconds(s.order.left),'sub')
  else if(!can&&q.where===k){
   if(q.action==='defend')actions=button('开战','迎击山贼','','sword')
   if(q.action==='assign')actions=button('派遣-'+k,q.title+' · 1 人','','ronin')
   if(q.action==='collect')actions=button('collect-'+k,q.title,'',k==='mill'?'wood':'food')
  }
  if(can&&(k==='mill'||k==='farm'))actions=card(row('库存',Math.floor(s.stockpile[k])+' / '+capacity(s,k),lotArt[k])+row('每秒产出',rates(s)[k]))+button('collect-'+k,'收取产出','sub',lotArt[k])
  if((can||q.where===k&&['build','upgrade'].includes(q.action))&&s.order?.lot!==k){
   const lock=k!=='castle'&&level>=lv.castle
   actions+=level===5?intro('已满级'):lock?button('l-castle','先扩建天守阁','alt'):intro(bill(c))+
     button('建造-'+k,s.order?'工匠忙碌':!enough(s,c)?'资材不足':(level?'升级':'建造')+' · '+(3+level*2)+' 秒','','build',!!s.order||!enough(s,c))
  }
  if(k==='prison')actions+=button('prison','进入奉行所','sub','clinic')
  return title(lotArt[k],n.name,card(row('等级',level||'未建造')+fine(!can&&q.where===k?q.detail:effects[k]))+(actions||button('令','前往当前奉行令')))
 }
 if(id.startsWith('p-')){
  const k=id.slice(2) as Post
  return title('clinic',posts[k].name,intro('当前奉行令 · '+q.title)+fine(q.detail)+button('令','前往办理'))
 }
 return ''
}
