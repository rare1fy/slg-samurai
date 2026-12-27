import {directions} from './directions.mjs'
import {arc} from './estate.mjs'
import fs from 'node:fs'
function scaffolding(){
 const posts=[[65,327],[127,353],[191,380],[251,364],[310,348]]
 const stroke=(d,w,c)=>'<path d="'+d+'" stroke-width="'+w+'" stroke="'+c+'"/>'
 const beam=(d,w)=>stroke(d,w+1.5,'#4f2e20')+stroke(d,w,'#a7653b')+'<g transform="translate(-.8 -1)">'+stroke(d,w*.32,'#f6c784')+'</g>'
 let braces='',bars='',ties=''
 for(const [i,[x,y]] of posts.entries()){
   bars+=beam('M'+x+' '+y+'v-111',4.6)
   if(i){
    const [a,b]=posts[i-1]
    braces+=beam('M'+a+' '+(b-5)+'L'+x+' '+(y-52),2.5)
   }
   for(const h of [11,53,96])ties+='<g transform="translate('+x+' '+(y-h)+')">'+stroke('M-3 -2L3 2M3 -2L-3 2',2.2,'#f5ce8f')+'</g>'
 }
 for(const h of [11,53,96])braces+=beam('M'+posts.map(([x,y])=>x+' '+(y-h)).join('L'),h===53?5:3.5)
 return '<svg style="position:absolute;inset:0;pointer-events:none;filter:drop-shadow(1px 2px 1px #29160396)" width="412" height="732" viewBox="0 0 412 732" fill="none" stroke-linecap="round" stroke-linejoin="round">'+braces+bars+ties+'</svg>'
}
export function port(U){
 const screens=[],add=(id,group,name,covers,html)=>screens.push({id:'b_'+id,group,name,covers,html})
 const preset=Object.fromEntries(directions(U).filter(s=>s.id.startsWith('style_b')).map(s=>[s.id.slice(7),s.html]))
 const main=preset[''].replace('65,780','2,160').replace('铁砂场完成升级','铁砂场升级完成').replace('骑马营物资可以领取了','骑马营物资可领取').replace('奉行所的守卫开始轮班了','奉行所的守卫开始轮班了')
 const city=['home_profile','home_common','home_city','home_bag','home_quest','home_field']
 const drawer=(closed=false)=>{
  const block=(icon,name,rows,hide=false)=>'<section><h3>'+U.icon(icon,20)+name+'<b>'+(hide?'＋':'−')+'</b></h3>'+(hide?'':rows.map(([label,value,done,p])=>'<div class="db-row"><span>'+label+'</span><b class="'+(done?'ready':'')+'">'+value+'</b><i></i>'+(p?U.bar(p,'teal'):'')+'</div>').join(''))+'</section>'
  return '<div class="db-fog"></div><aside class="db-menu">'+
   block('sword','士兵训练',[['训练场 1','可领取',1,1],['训练场 2','00:01:24',0,.58],['训练场 3','空闲'],['训练场 4','空闲']],closed)+
   block('research','同盟科技',[['同盟科技','可捐献  26/30',1]])+
   block('hero','酒屋招募',[['工匠招募','免费招募',1],['家臣招募','00:08:32',0,.67]])+
   block('build','城内事务',[['建造队列','空闲'],['研究队列 1','空闲'],['研究队列 2','空闲'],['职人名册','空闲工匠  3 人']])+
   block('trade','领地产出',[['制材所','166 / 320',0,.52],['稻田','135 / 320',0,.42]])+
   block('sword','军务',[['出阵部队','待命']])+'<i class="db-fold">‹</i></aside>'
 }
 add('city','城下町','主城 · 自由经营',city,main)
 add('drag','城下町','拖动 · 楼名与等级',city,main.replace('mock m-b','mock m-b is-drag'))
 add('income','城下町','制材所 · 木材入账',city,main.replace(/<div class="lot-bubble bubble-wood[\s\S]*?<\/div>/,'<div class="b-fly">'+[9,18,26,34,42,51].map((q,i)=>'<div style="left:'+Math.round(82+q*.7+Math.sin(i/5*3.14)*50)+'px;top:'+(520-q*8)+'px;rotate:'+(i*17-40)+'deg">'+U.img('wood',26)+'</div>').join('')+'<b>+166</b></div>'))
 const menu=(mode,options={})=>preset['_'+mode].split('<section class="arc ')[0]+(mode==='speed'?scaffolding():'')+arc(U,mode,options)+'</div>'
 for(const [mode,title] of [['one','引导 · 仅升级'],['wheel','天守阁 · 常态轮盘'],['speed','自由施工 · 五键']])add(mode,'城下町',title,['building_wheel'],menu(mode,mode==='speed'?{time:'00:08',percent:38}:{}))
 add('drawer','城下町','队列抽屉 · 展开',['ledger_queues'],main+drawer())
 add('fold','城下町','队列抽屉 · 折叠训练组',['ledger_queues'],main+drawer(true))
 for(const [k,n,c] of [['first','得力干将 · 待领','mine_field'],['chapter','围剿赤鬼众 · 开启','mine_board'],['focus','围剿赤鬼众 · 限时入口','home_profile'],['claim','围剿赤鬼众 · 领奖','mine_board'],['wanted','赤鬼六恶 · 通缉令入口','home_pursuit']]){
  let t=preset['_'+k].replace('65,780',k==='wanted'?'1,364':'986')
  if(k==='focus')t=t.replace('23:44:46','23:58:46').replace('busts/155.', 'busts/133.').replace('busts/162.','busts/176.').replace('busts/173.','busts/156.')
  add('notice_'+k,'限时任务',n,k==='focus'?[c,'home_defense']:[c],t)
 }
 const papers=preset['_wanted'].match(/<div class="ch-badge[\s\S]*?(?=<div class="ch-guide")/)[0].replace('23:58:15','22:49:16')
 const late=main.replace(/<div class="m-work">[\s\S]*?(?=<div class="m-functions">)/,papers)
 if(late.includes('m-work')||!late.includes('ch-badge'))throw Error('late slot')
 add('notice_late','主城入口切换','引导结束 · 通缉令与常驻悬赏',[...city.filter(x=>x!=='home_city'),'home_pursuit'],late)
 const extras='天守阁操作分支'
 const upgrade=['upgrade','升级'],staff=['ronin','派工'],enter=['clinic','进入']
 const branch=(id,title,mode,level,actions)=>add(id,extras,title,['building_wheel'],menu(mode,{level,actions}))
 branch('early','尚未解锁进入','wheel',2,[upgrade,staff])
 branch('guide117','升至五级 · 选中','wheel',4,[upgrade,staff,enter])
 branch('quick117','升至五级 · 仅加速','speed',4,[['speed','加速']])
 // The runtime now references shared art symbols rather than an inline path.
 const hammer='<div style="position:absolute;top:206px;left:179px;width:54px;height:54px;filter:drop-shadow(0 3px 2px #2c130c74)">'+
  '<img style="width:100%" src="../../ui/assets/b-estate-collect.webp">'+
  '<img style="position:absolute;left:9px;top:5px;width:32px" src="../../ui/assets/b-icon-build.webp">'+
  '<img style="position:absolute;left:26px;top:23px;width:21px" src="../edo-ui/slices/webp/price-check.webp"></div>'
 const dot='<i class="m-dot"></i>'
 const ready=main.replace('0/1</span>','1/1</span>'+dot).replace('</div></div><div class="m-fold">',dot+'</div></div><div class="m-fold">'+dot)
 add('built',extras,'完工 · 点击锤子确认',city,ready.replace('mock m-b','mock m-b has-arc-ready').replace('<section class="estate">',scaffolding()+hammer+'<section class="estate">'))
 branch('cap','满级 · 派工与进入','wheel',8,[staff,enter])
 return screens
}
