// Presentation plates only. World, field and training values mirror the sample
// states in src/pxui and local game rules; no actions or saves run here.
const places=[
 ['稻荷村',2,85,'food','study-1','稻田每秒多产 3 份稻米'],
 ['青竹驿',3,130,'wood','wood','制材所每秒多产 3 份木材'],
 ['鹤见港',5,195,'iron','herb','每释放一人，多得两份药草'],
 ['白川关',6,265,'iron','study-4','拿下白川关，守住北边']
]
const people=[[132,'清水千代'],[147,'藤村宗次'],[170,'关口绫'],[142,'坂井玄次'],[153,'山冈甚六']]
const html=(cls,body,style='')=>'<div class="wd-'+cls+'" style="'+style+'">'+body+'</div>'
const str=(a,f)=>a.map(f).join('')
const n=(num,fn)=>Array.from({length:num},(_,i)=>fn(i)).join('')
const num=(v)=>'<b class="wd-n">'+v+'</b>'
const text=(v)=>'<span>'+v+'</span>'
const key=(v)=>'<strong>'+v+'</strong>'
const sub=(v)=>'<small>'+v+'</small>'
const flex=(v)=>html('flex',v)
const pair=(v,w)=>html('pair',v+w)
const row=(v,w)=>html('stat',text(v)+key(w))
const tag=(v,tone='')=>html('tag '+tone,v)
const gold=(v)=>'<em class="wd-gold">'+v+'</em>'
const flag=(label,tone='')=>html('flag '+tone,key(label))
const topLine=(v)=>html('sub',text(v))
const pager=()=>html('pager',text('‹　上一页')+num('1 / 2')+text('下一页　›'))
const ink=(size=1)=>'<svg class="wd-cloud" viewBox="0 0 400 80" aria-hidden="true"><path fill="#edd19a" opacity="'+size+'" d="M0 30h102c11-1 11-7 0-7H73c-9 0-9-6 0-6h88c7 0 7 5 0 5h-38c-8 0-8 8 0 8h52c27 0 27 10 0 10H62c-6 0-6 5 0 5h67c12 0 12 5 0 5H0ZM400 20H278c-13 0-13 6 0 6h27c8 0 8 8 0 8h-34c-14 0-14 11 0 11h83c11 0 11 6 0 6h-48c-7 0-7 7 0 7h94Z"/></svg>'
const stamp=(v)=>html('stamp',v)
const portrait=(id)=>'<img class="wd-face" src="../../ui/assets/agent-'+id+'.webp" alt="">'
const picture=(key)=>'<img class="wd-picture" src="../../ui/assets/'+key+(key==='ceremony-rays'?'.png':'.webp')+'" alt="">'

// Silkscreen military relief of the four target sites. Their relative positions
// and the roads encode the current four destinations and their branching routes.
function survey(){
 let seed=97031
 const rand=()=> (seed=seed*48271%2147483647)/2147483647
 const ir=(a,b)=>Math.round(a+rand()*(b-a))
 const p=(d,fill,attrs='')=>'<path d="'+d+'" fill="'+fill+'" '+attrs+'/>'
 const line=(d,c,w,extra='')=>p(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" '+extra)
 const g=(x,y,b,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+b+'</g>'
 const hills=(y,h,hue,fill)=>p('M-8 380V'+y+n(48,i=>'L'+(i*8.5)+' '+(y+h*(Math.sin(i*.33+hue)+Math.cos(i*.18+hue)*.67+rand()*.5)).toFixed(2))+'V380Z',fill)
 const green=['#233f36','#24493f','#4e663d','#517244','#476841','#657440','#573b27','#9e522c','#eb943d','#b67628']
 const fir=(x,y,j,s)=>g(x,y,'<ellipse cx="-2" cy="2" rx="5" ry="2" fill="#24382b" opacity=".32"/>'+p('M0 -17l4 8h-2l4 6h-3l4 5h-14l4-5h-3l4-6h-2Z',green[j%10])+p('M0 -17l-4 8h3l-4 5h4L-6 1h4Z','#fff0a1','opacity=".28"'),s)
 const pathRiver='M68 -12C89 91 5 74 15 139S145 144 144 192S91 238 123 285S299 212 255 357L249 397'
 const roads=['M258 300 Q220 330 183 328 T74 309','M258 300 L316 241 307 185','M258 300 C218 264 238 225 184 180 L84 138','M184 180 Q128 154 162 119 L139 45']
 const peaks=[[290,56,1.4],[350,64,1.7],[247,84,.9],[350,109,.88],[198,77,.78],[41,64,1.5],[20,99,.99],[47,99,.64],[28,243,1.5],[79,234,1.05],[54,250,1.08],[8,281,.7],[354,284,.9],[298,364,.8]]
 const trees=[[13,74],[112,98],[142,121],[250,113],[341,142],[189,10],[347,232],[284,238],[342,317],[257,355],[61,260],[72,213],[185,279],[176,240],[110,363],[14,329],[307,70]]
 const foliage=trees.flatMap(([x,y],z)=>Array.from({length:20},()=>[x+ir(-33,33),y+ir(-15,15),ir(0,3)+(z%4===0?6:0),ir(42,122)/100])).sort((a,b)=>a[1]-b[1])
 return '<svg class="wd-map" viewBox="0 0 380 368" xmlns="http://www.w3.org/2000/svg">'+
 '<defs><linearGradient id="wdsky" x2="0" y2="1"><stop stop-color="#e2d49f"/><stop stop-color="#91a168" offset="1"/></linearGradient><linearGradient id="wdvale" x2="0" y2="1"><stop stop-color="#79935b"/><stop stop-color="#c7b376" offset=".7"/><stop stop-color="#928d4f" offset="1"/></linearGradient><pattern id="wdhash" width="19" height="13" patternUnits="userSpaceOnUse"><path d="M0 0L19 13M0 13L19 0" stroke="#755536" stroke-opacity=".12" stroke-width=".6" fill="none"/></pattern></defs>'+
 '<rect width="380" height="368" fill="url(#wdsky)"/>'+hills(18,7,3,'#88967b')+hills(28,11,6,'#637e6d')+hills(42,14,2,'url(#wdvale)')+
 '<rect width="380" height="368" fill="url(#wdhash)"/>'+
 n(800,()=>'<ellipse cx="'+ir(0,380)+'" cy="'+ir(0,368)+'" rx="'+ir(2,11)+'" ry="'+ir(1,5)+'" opacity=".14" fill="'+(rand()<.5?'#365134':'#ffe9a5')+'"/>')+
 str([[29,292],[173,300],[206,260],[326,224],[273,156],[116,202],[297,337]],([x,y])=>g(x,y,'<g transform="skewX(33) rotate(17)">'+n(5,i=>'<rect x="0" y="'+(i*5)+'" width="33" height="4" fill="'+(i%2?'#b29f49':'#d9bc60')+'" stroke="#795d36" stroke-width=".45"/>')+'</g>'))+
 line(pathRiver,'#55624d',26)+line(pathRiver,'#ebcc8e',24)+line(pathRiver,'#518282',19)+line(pathRiver,'#6ea5a0',14)+line(pathRiver,'#c5e3ce',1,'stroke-dasharray="3 6 14 16"')+
 str(peaks,([x,y,s])=>g(x,y,p('M-34 1L-18 -14L-13 -13L2 -36L13 -20L17 -20L30 -6L35 2Z','#4b6553')+p('M2 -36L-7 -12L-5 -13L-12 0L-34 1L-18 -14L-13 -13Z','#91a37a')+p('M2 -36L13 -20L8 -22L4 -19L1 -25L-8 -18Z','#e9dfbc')+line('M6 -19L17 -3M10 -17L22 -5M-6 -9L2 -17','rgba(32,46,40,.49)',1),s))+
 str(foliage,([x,y,j,s])=>fir(x,y,j,s))+
 str(roads,d=>line(d,'#786342',7)+line(d,'#dec088',5)+line(d,'#775833',.9,'stroke-dasharray="3 4"'))+
 line(roads[2],'#f9d076',4,'stroke-dasharray="1.8 7"')+line(roads[2],'white',2.2,'stroke-dasharray="1.8 7"')+
 g(302,39,'<circle r="21" fill="#2d372b" stroke="#ebc46a" stroke-width="1.7"/><circle r="16" fill="none" stroke="#e2c271"/>'+p('M0 -20 4 -2 14 0 3 4 0 15 -3 3 -15 0 -4 -2Z','#fff4ac')+p('M0 -20 V0 H-4Z','#c2402d'))+'</svg>'
}

import {directions} from './directions.mjs'
export function world(U){
 const {head,btn,img,icon,tabs,bar,item,backdrop,crest}=U
 const cards=[]
 const group=id=>id.startsWith('world')?'世界与行军':id.startsWith('field')?'贸易与情报':'训练与疗伤'
 const add=(id,name,content,cover=id)=>cards.push({id:'b_world_'+id.replace(/^world_|^wd_/,''),name,group:group(cover),covers:[cover],html:html('root',content)})
 const cost=(type,amount,size=24)=>html('cost',img(type,size)+num(amount))
 const action=(v,tone='gold')=>html('button',btn(v,tone))
 const energy=()=>html('energy',img('potion',26)+num('86 / 120')+key('＋'))
 const bottom=body=>html('bottom',body)
 const banner=(art,name,desc,tone='')=>html('banner '+tone,ink(.16)+html('view',picture(art))+html('words',key(name)+sub(desc)))
 const lineBar=(fraction,label='')=>html('fill',bar(fraction,'gold')+text(label))
 const sheet=(name,content,bg='world')=>backdrop(bg)+html('modal',html('frame',html('inner',html('title',icon('back',25)+key(name)+crest(25))+html('paper',content))))
 const full=(name,body,energyBar=true)=>html('full',head(name,energyBar?energy():'')+body)
 const mapPin=(x,y,label,art,tone='')=>html('pin '+tone,img(art,45)+key(label),'left:'+x+'px;top:'+y+'px')
 const terrain=()=>html('terrain',survey()+mapPin(140,49,'白川关','study-4','red')+mapPin(81,141,'鹤见港','herb','chosen')+
  mapPin(304,181,'青竹驿','horse','gold')+mapPin(70,294,'稻荷村','alliance','green')+mapPin(246,285,'烽火楼 Lv.2','radar','teal'))
 const badge=(id,label)=>html('badge',img(id,40)+text(label))
 const pointer=v=>'<i class="wd-pointer">'+v+'</i>'
 const job=(title,percent,clock,art)=>html('job',img(art,39)+html('grow',pair(key(title),num(clock))+lineBar(percent)))
 const teamTabs=(all=true,other=false)=>html('teams',str([['一番队',other?'鹤见港':'稻荷村'],['二番队','鱼鳞阵'],['三番队','青竹驿'],['四番队','雁行阵']].slice(0,all?4:3),([label,v],i)=>html('army '+(i===1?'active':i===3?'':'busy'),key(label)+sub(v))))
 const tactic=(force=291)=>html('tactic',html('lineup',n(5,i=>'<i class="wd-piece p'+i+'"></i>'))+html('grow',key('鱼鳞阵')+sub('节省体力'))+html('fo',sub('二番队战力')+num(force))+action('换阵','teal'))
 const backToSite=()=>html('link','查看其他据点　›')
 const sendRow=(name,desc,status,selected)=>html('place '+(selected?'active':''),name+
    html('grow',key(desc)+sub(status))+(selected?'<i>✓</i>':text('›')))
 add('world_search','世界搜索',sheet('世界搜索',html('results',str(places,([name,level,guard,material,graphic],i)=>
  sendRow(html('placepic',img(graphic,65)+img(material,24)),name+'　'+level+'级',['可采集稻米','行军中','守军 195','守军 265'][i],i===2)))+
  bottom(pair(action('管理小队','teal'),action('查看鹤见港')))))
 add('world_teams','编队和行军队列',sheet('小队编成　3／4',banner('study-7','二番队','鱼鳞阵　·　待命')+teamTabs(false)+tactic()+html('addteam','＋　新增小队')+
   topLine('行军队列')+job('一番队 · 采集稻荷村',.5,'00:03','food')+job('三番队 · 行军至青竹驿',.375,'00:05','siege')+bottom(action('选择据点'))))
 function dispatch(id,name,i,owned,force,low=false){
  const [title,lv,guard,material,art,effect]=places[i]
  const weak=!owned&&force<guard
  const verb=owned?'采集':weak?'强攻':'出阵'
  add(id,name,sheet(title+'　'+lv+'级',banner(art,owned?'已占领':'守军战力　'+guard,effect,owned?'':'red')+
    teamTabs(true,owned)+tactic(force)+html('kv', (owned?row('预期采集',cost(material,'+100')):'')+row(owned?'采集用时':'行军用时',num(i===0?'00:06':i===2?'00:10':'00:12'))+
      row('体力',cost('potion',(low?6:86)+' / 120')))+
    (weak||low?html('warning',text(low?'体力不足，去背包里用药草':'战力不足，建议提升武艺或换阵')):'')+
    bottom((weak||low?pair(action(low?'查看背包':'提升武艺','teal'),low?html('disabled',verb+' · 体力 10'):action(verb+' · 体力 10','red')):action(verb+' · 体力 10'))+backToSite())),'world_dispatch')
 }
 dispatch('world_dispatch','选择小队出阵',2,false,291)
 dispatch('wd_gather','占领后采集',0,true,291)
 dispatch('wd_charge','战力不足时强攻',3,false,214)
 dispatch('wd_drained','体力不足时补给',2,false,291,true)
 add('world_order','行军跟进',sheet('青竹驿　3级',html('route',ink(.42)+html('path',img('building-5',66)+html('track',img('study-6',53))+img('building-2',69))+pair(key('天守阁'),key('青竹驿')))+
  job('三番队 · 行军至青竹驿',.5,'00:04','siege')+row('出阵战力',num('291'))+bottom(pair(action('管理小队','teal'),action('查看行军')))))
 add('world_campaign','探路与驱雾',sheet('刀锻冶坊',banner('world','城下探路','派人探路，等雾散开，再夺回街口。')+row('城下进度','2 / 11')+row('天守阁','5 / 5')+bottom(action('驱散迷雾')),'town'))
 add('wd_duel','街口守军',sheet('宿场街 · 1-3',banner('siege','击退守兵','前排两人抵挡，后排三人侧攻。','red')+row('战力',num('291'))+bottom(action('出发迎战')),'town'),'world_campaign')
 add('wd_cache','街口宝箱',sheet('宿场街 · 宝箱',banner('chest','打开宝箱','宝箱里装着勾玉和铜钱。','amber')+row('战力',num('291'))+bottom(action('前去开箱')),'town'),'world_campaign')
 add('world_duty','值班安排',sheet('值班安排',banner('building-4','奉行所　3级','捕吏押送，审讯官查案，工匠传授手艺。')+
   html('stats',row('牢房','9 间')+row('在岗家臣','8 名')+row('已释放','26 人')+row('每八秒入账',cost('coin','30 文'))+row('家臣和步兵战力',gold('+24')))+
   html('info','释放过犯人后，可领取最多两小时的离线收入。')+
   bottom(pair(action('职人名册','teal'),action('扩建奉行所'))),'prison'))
 const suspects=[[171,'「刀疤」黑田佐助','奉行所重牢'],[133,'少主 · 朝仓义胤','黑壁狱铁牢'],[166,'「黑狼」水野源太','黑壁狱铁牢'],[126,'「蛮牛」杉山熊藏','黑壁狱重监'],[156,'「水獭」谷口右京','黑壁狱押解']]
 add('world_archive','烽火楼情报与押送',sheet('烽火楼 · 情报与押送',banner('radar','烽火在线','城外清剿 2 / 11 街区 · 据点 2 / 4')+
   html('info','烽火楼负责侦察河谷内赤鬼众的动向，调度重犯押赴幕府重狱「黑壁狱」。')+
   str(suspects,([face,name,place],i)=>html('record',html('thumb',portrait(face))+html('grow',key(name)+sub(place))+tag(i<3?'已押送归案':'追缉中',i<3?'settled':'')))+
   bottom(pair(action('赤鬼六恶悬赏榜','teal'),action('周边据点'))),'town'))

 const under=v=>html('under',v)
 const homeTabs=(i,ready=false)=>tabs(['我的马车'+(ready?U.dot(1):''),'运单记录'],i)
 function trade(status){
  const ready=status===2,busy=status===1,load=status!==0
  const effect=ready?picture('ceremony-rays'):''
  const art=html('stage '+(ready?'arrived':''),effect+ink(.29)+html('manifest',img('building-5',33)+text('天守阁')+'<em>➝</em>'+text('商人町')+img('building-15',33))+html('wagon',picture('study-8'))+
    html('time',text(ready?'货物已送达':busy?'运送中':'往返')+num(ready?'':busy?'00:00:03':'00:00:08'))+bar(ready?1:busy?.625:0))
  const controls=html('counter',(!load?text('−'):'')+key('3 批')+(!load?text('＋'):''))
  const receipt=html('invoice',pair(key('第 8 车 · 补给'),controls)+row('现有勾玉',cost('gem',load?75:84,29))+row(load?'已付':'发车支付',cost('gem',9,29))+html('reward',key('回城签收')+flex(item('food',180,'green',63)+item('wood',180,'green',63))))
  add(['field_trade','wd_trade_onroad','wd_trade_arrival'][status],['马车贸易','贸易途中','回城签收'][status],full('马车贸易',homeTabs(0,ready)+art+receipt+under(busy?html('disabled','运送中'):action(ready?'签收货物':'确认发车')),false),'field_trade')
 }
 trade(0);trade(1);trade(2)
 const history=str([3,4,1,6,3],(k,i)=>html('receipt',
    html('sealnum',num(7-i)+sub('车'))+html('grow',pair(key('天守阁　→　商人町'),tag('已签收','settled'))+
       flex(cost('gem','−'+(k*3))+cost('food','+'+(k*60))+cost('wood','+'+(k*60)))) ))
 add('field_history','运单记录',full('马车贸易',homeTabs(1)+html('records',history+pager())+under(action('返回马车')),false))
 const recordHead=chest=>tabs(['行动'+U.dot(2),'秘藏'+U.dot(1)],+chest)+
   html('post',ink(.16)+portrait(132)+html('lead',key(chest?'街区秘藏':'侦察据点')+pair(text(chest?'已收取':'已呈报'),num(chest?'3 / 11':'1 / 4'))+bar(chest?3/11:1/4)))
 const pay=()=>flex(cost('coin','65',22)+cost('wood','20',22)+cost('food','15',22))
 const postRow=(art,title,state,prize,button,kind='')=>html('mission '+kind,html('missionpic',picture(art))+html('grow',key(title)+sub(state)+prize)+button)
 add('field_secret','秘密行动',full('秘密行动',recordHead(false)+html('missions',str(places,([name,level,guard,m,art],i)=>
   postRow(art,name,['清水千代 · 已占领','藤村宗次 · 已返回','关口绫 · 已返回','Lv.6　00:00:12'][i],i>0?pay():'',
   i===0?stamp('已呈报'):action(i===3?'派遣':'领取',i===3?'teal':'gold'))))+
   under(action('全部领取　·　2'))))
 add('field_treasure','街区秘藏',full('秘密行动',recordHead(true)+html('missions',str(['宿场街','烽火台','刀锻冶坊','盟约堂'],(name,i)=>
    postRow('chest',name,'街区秘藏',flex(cost('gem',25,22)+cost('coin',250,22)),i===2?action('前往'):stamp('已取'),i===2?'open':'obtained')))+
   html('pages',pager())))
 function brief(active){
  const agents=str(active?people.slice(0,1):people,([id,name],i)=>html('agent '+(!i?'chosen':i===1?'away':''),html('agentPic',portrait(id))+(i===1?text('执行中'):!i?pointer('✓'):'')+key(name)))
  add(active?'wd_brief_active':'field_brief',active?'侦察途中':'选择执行人',full('行动详情',
  html('scouting',ink(.3)+html('signal',picture('study-4'))+html('task',key('侦察白川关　·　Lv.6')+
   (active?html('progress',bar(.5)+num('00:00:06')):text('鱼鳞阵　往返 00:00:12　体力 −10'))))+
  html('inset',topLine(active?'执行人':'选择执行人')+html('agents',agents)+topLine('行动报酬')+
  html('pays',item('coin',65,'gold',64)+item('wood',20,'green',64)+item('food',15,'green',64)))+
  under(active?html('disabled','侦察中'):action('派出清水千代'))),'field_brief')
 }
 brief(false);brief(true)
 add('field_radar','烽火楼侦察',full('雷达 · 烽火楼',html('maphead',pair(flex(img('radar',30)+key('烽火楼 Lv.2')),text('占领　'+num('1 / 4'))))+
   terrain()+html('selection',postRow('herb','鹤见港 · Lv.5','守军 195　 我军 291','',action('查看目标'))) + html('options',badge('sword','战场 3-0')+badge('chest','秘藏'+U.dot(1))+badge('quest','押送档案'))+under(action('搜索据点'))))
 add('field_locked','烽火楼未启用',full('雷达 · 烽火楼',html('locked',ink(.24)+html('station',picture('radar')+img('hero-lock',53)))+
   html('lockedtext',topLine('烽火楼尚未启用')+text('收复烽火台，建造烽火楼'))+under(action('查看当前任务'))))
 const drillRows=str(['空闲','00:00:28','足轻 200 人','空闲'],(state,i)=>html('lane',flag('一二三四'[i],i===2?'ready':'')+
   html('grow',pair(key('训练场 '+(i+1)),text(state))+bar([0,.53,1,0][i]))+(i===1?html('disabled','训练中'):action(i===2?'领取':'训练',i===2?'gold':'teal'))))
 add('training_drills','士兵训练',sheet('士兵训练',banner('study-2','足轻　940 / 2,000',bar(.47),'red')+
   html('healing',img('herb',29)+key('救治伤兵　60 人')+text('›'))+html('batch',key('训练 200 人')+flex(cost('food','稻米 25')+cost('coin','铜钱 50')))+html('lanes',drillRows),'town'))
 add('training_clinic','药师寮救治',sheet('药师寮',banner('herb','伤兵　60 / 100',bar(.6))+
   row('可用药草',cost('herb',12))+row('每份药草','救治 20 人')+html('info','本次消耗药草　'+key('3 份'))+bottom(action('救治 60 人')),'town'))
 add('training_gate','足轻长屋未解锁',sheet('士兵训练',html('gate',html('camp',ink(.38)+img('building-31',151))+topLine('足轻长屋')+text('第 5 街区'))+bottom(action('前往街区')),'town'))
 const info=(k,v,how,route)=>html('itemInfo',banner(k,v,how)+html('info','获取途径　·　'+key(route)))
 const bill=(art,name,amount,extra='')=>html('bill',img(art,34)+text(name)+html('amount',num(amount)+extra))
 const dialog=(title,body)=>backdrop('town')+U.panel(title,html('supply',body),372)
 add('misc_supply','确认补给',dialog('确认补给',bill('gem','勾玉','−6')+bill('food','稻米','+120')+bill('wood','木材','+120')+
   html('tick','<i>✓</i>本次游戏不再提示')+bottom(pair(action('取消','teal'),action('确认兑换')))))
 add('wd_missing','扩建材料不足',dialog('天守阁 · 所需材料',bill('food','稻米','16 / 80',tag('缺 64'))+bill('wood','木材','27 / 120',tag('缺 93'))+
   html('info',flex(text('消耗')+cost('gem',6)+text('勾玉')))+bottom(pair(action('返回建筑','teal'),action('补足材料')))),'misc_supply')
 add('wd_source','查看物资产地',dialog('木材',info('wood','木材　1,248','修建屋敷和修复街区所需的木料。','制材所')+
   bottom(pair(action('背包查看','teal'),action('前往制材所')))),'misc_supply')
 // The world HUD reuses the selected B mock directly, replacing the queue, map and return action.
 const city=directions(U).find(a=>a.id==='style_b').html.replace('65,780','2,160')
 const hud=(expanded)=>{
  const sq=html('squad',html('sqCap',(expanded?'▾':'▸')+'　小队　3 / 4')+(expanded?
    [['稻荷村','00:03'],['鱼鳞阵','待命'],['青竹驿','00:05']].map(([v,t],j)=>html('sqRow',img(j===1?'sword':'siege',25)+html('grow',key(v)+sub(t)))).join('')+html('sqAdd','＋ 新增小队'):''))
  return '<div class="mock m-b wd-world"><div class="m-map"></div><div class="m-scrim"></div>'+city.slice(city.indexOf('<div class="town-hud">')).replace(/<div class="m-work">.*?(?=<div class="m-functions">)/,sq).replaceAll('mono-tools','mono-search').replace('icon-world','icon-city').replace('>世界<','>领地<').replace('攻克 3-2','收复鹤见港')
 }
 cards.unshift(...[true,false].map(v=>({id:'b_world_home_'+(v?'squads':'map'),group:'世界与行军',name:v?'世界 · 行军队列':'世界 · 侧栏收起',covers:['home_world','home_field'],html:hud(v)})))
 const study=(id,name,content,cover=id)=>cards.push({id:'b_world_'+id,name,group:'学问所',covers:[cover],html:html('root',content)})
 const queue=(type=0)=>html('research',[[1,'build','营造术 Lv.3'],[2,'food','稻作 Lv.2']].map(([slot,art,title],i)=>{
  const locked=!!(i&&type===1),done=i&&!locked,empty=i&&type===2
  return html('scholar',html('no',slot)+img(locked?'hero-lock':empty?'research':art,41)+html('grow',key(locked?'第二研究队列':empty?'队列空闲':title)+(locked?sub('学问所 Lv.5 开放'):empty?'':done?sub('研究完成'):pair(bar(.48)+num('04:05'),'')))+(locked?'':action(empty?'研究':done?'领取':'查看',done?'gold':'teal')))
 }).join(''))
 study('study_guide','开放学问所',full('学问所',html('locked',ink(.22)+html('station',picture('building-36')+img('hero-lock',48)))+html('lockedtext',topLine('学问所尚未开放')+text('修复学问所，开放研究队列。'))+under(action('修复学问所')),false))
 const categories=[['发展','2%'],['经济','3%'],['家臣','0%'],['足轻','学问所 Lv.7'],['全面发展','学问所 Lv.13'],['繁荣经济','学问所 Lv.13'],['一番队','学问所 Lv.8'],['四番队','学问所 Lv.8']]
 study('study_list','研究门类',full('学问所',queue()+html('domains',str(categories,([label,level],i)=>html('domain '+(i>2?'dim':''),picture('study-'+i)+html('domainName',key(label)+sub(level))+(i>2?img('hero-lock',23):i<2?html('num',i+1):'')))),false))
 const tree=full('发展',queue(1)+html('tree','<svg viewBox="0 0 360 445"><path d="M180 75V178 M180 240V374 M180 294H60V374 M180 294H300V374" stroke="#987b54" stroke-width="3" fill="none"/><path d="M180 75V178" stroke="#b83924" stroke-width="4"/></svg>'+
  str([['build','营造术','04:05'],['research','研读法','0 / 5'],['city','增筑长屋','0 / 5'],['siege','扩建练兵场','0 / 5'],['lantern','增设病舍','0 / 5']],([art,title,state],i)=>html('node '+(i?'dim':''),html('circle',img(art,59)+(i?img('hero-lock',25):html('num',1)))+key(title)+text(state),'left:'+([180,180,60,180,300][i]-56)+'px;top:'+([0,154,316,316,316][i])+'px'))),false)
 study('study_tree','发展 · 科技树',tree)
 const popup=(title,x)=>tree+html('veil','')+U.panel(title,x)
 const lesson=()=>banner('build','营造术　Lv.2','主城营造速度　+2%　→　+3%','red')
 study('study_info','研习详情',popup('营造术',lesson()+topLine('研究条件')+row('学问所','Lv.3 / Lv.3')+
  str([['food','稻米','4,520 / 1,120'],['wood','木材','3,970 / 1,120'],['iron','铁砂','6,200 / 3,350']],([a,k,n])=>row(flex(img(a,26)+k),num(n)))+html('info','研究用时　08:00　→　07:52')+bottom(action('开始研究'))))
 study('study_locked','查看前置条件',popup('研读法',banner('research','研读法　Lv.0','研究速度　+0%　→　+2%')+topLine('研究条件')+row('学问所','Lv.3 / Lv.3')+row('营造术',gold('Lv.2 / Lv.3'))+row('稻米','4,520 / 2,520')+row('木材','3,970 / 2,520')+row('铁砂',gold('6,200 / 7,580'))+html('warning','研究条件未满足')),'study_info')
 study('study_busy','研究中',popup('营造术',lesson()+topLine('队列 1 · 研究中')+html('progress',bar(.48)+num('04:05'))),'study_info')
 study('study_newfarm','管理新田',popup('开垦新田',banner('food','开垦新田　Lv.1','新田已开垦，工匠在岗。')+row('空闲工匠','3 人')+row('稻米产量','6.12 / 秒')+row('新田存粮','285 / 480')+bottom(pair(action('召回工匠','teal'),action('收取稻米')))),'study_info')
 study('study_queue','研究队列与领取',dialog('研究队列',queue()))
 const battleUnits=[[45,35,65],[73,37,48],[49,56,65],[77,58,70],[48,30,95],[76,32,95],[47,14,100],[70,13,100],[94,17,100]]
 cards.push({id:'b_world_battle',name:'交锋 · 自动战斗',group:'世界与行军',covers:[],html:html('battle',html('warTitle',text('我方')+bar(.63)+key('激战')+bar(.84,'red')+text('敌军'))+str(battleUnits,([x,y,hp],i)=>html('hp '+(i>=4?'enemy':''),'<i style="width:'+hp+'%"></i>','left:'+x+'%;top:'+y+'%'))+html('damage','− 126')+
 html('bDeck',flex(str([[141,'雁返',.65],[142,'赤鬼斩',.48],[170,'穿云矢',.65],[153,'连珠箭',.7]],([face,name,rate])=>html('warrior',img('agent-'+face,61)+key(name)+bar(rate,'teal'))))+pair(action('1 ×','dark'),key('自动战斗')+action('跳过','dark'))))})
 return cards
}

