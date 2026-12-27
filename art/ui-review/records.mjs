import fs from 'node:fs'
const chapters=JSON.parse(fs.readFileSync(new URL('_qa/chapters.json',import.meta.url),'utf8'))
export function records(U){
 const screens=[]
 const add=(id,group,name,key,body)=>screens.push({id:'b_records_'+id,group,name,covers:[key],html:'<div class="qr-root">'+body+'</div>'})
 const tabs=U.tabs(['主线','日常'+U.dot(1)],0)
 const title=U.head('主线任务')+tabs
 const tally='<div class="qr-meta"><b>主线进度　43 / '+chapters.at(-1)[2]+'</b><span>任务目录　›</span></div>'
 const foot='<footer class="qr-nav"><b>‹　上一章</b>'+U.btn('章节一览','dark')+'<b>下一章　›</b></footer>'
 const cover='<div class="b-cover qr-cover">'+U.img('../edo-cast/busts/170.webp',174)+'<span>第六章</span><h2>铁山擒少主</h2><p>本章进度　<b>5 / 10</b></p>'+U.bar(.5,'red')+'</div>'
 const smallPay=(arr)=>'<div class="qr-pay">'+arr.map(([key,num])=>'<span>'+U.img(key,19)+num+'</span>').join('')+'</div>'
 const row=(q)=>'<section class="qr-step '+(q.id===44?'live':'')+'"><b>'+q.id+'</b><div><h3>'+q.title+(q.id===44?'　0/1':'')+'</h3><small>'+q.location+(q.id===44?' · 站进光圈自动投料':'')+'</small></div>'+(q.id===44?U.btn('指引','red'):U.img('../edo-ui/slices/webp/icon-lock.webp',21))+smallPay(Object.entries(q.pay))+(q.id===44?'<div class="qr-detail">站在隔墙前，投入五百铁砂。<div>'+U.img('iron',22)+'铁砂　500</div></div>':'')+'</section>'
 add('book','主线任务','主线任务 · 当前目标','quest_book',title+cover+tally+'<div class="qr-list">'+chapters[5][4].slice(5,9).map(row).join('')+'</div>'+foot)
 const entries=chapters.map(([name,start,end,actor],i)=>'<section class="qr-index '+(i===5?'live':'')+'"><b>'+String(i+1).padStart(2,'0')+'</b>'+U.img('agent-'+actor,40)+'<span>'+name+'</span><small>'+(i===5?'当前 · 5/10':i<5?'已完成':end-start+' 项')+'</small><strong>›</strong></section>')
 add('contents','主线任务','主线任务 · 章节一览','quest_book',title+'<div class="qr-meta"><b>章节一览</b><span>完成 43 / 180</span></div><div class="qr-indexes">'+entries.slice(0,9).join('')+'</div><footer class="qr-nav center">'+U.btn('回到当前','red')+'</footer>')
 add('contents2','主线任务','任务目录 · 第十至十八章','quest_book',title+'<div class="qr-meta"><b>章节一览</b><span>完成 43 / 180</span></div><div class="qr-indexes">'+entries.slice(9,18).join('')+'</div><footer class="qr-nav center">'+U.btn('回到当前','red')+'</footer>')
 add('contents3','主线任务','任务目录 · 最后五章','quest_book',title+'<div class="qr-meta"><b>章节一览</b><span>完成 43 / 180</span></div><div class="qr-indexes">'+entries.slice(18).join('')+'</div><footer class="qr-nav center">'+U.btn('回到当前','red')+'</footer>')
 const progress=(name,value,banner,p,scene='night')=>'<div class="b-cover qr-banner '+scene+'"><small>'+name+'</small><b>'+value+'</b>'+U.bar(p,'gold')+'<p>'+banner+'</p></div>'
 const award=(name,rows)=>'<div class="qr-gifts"><b>'+name+'</b>'+rows.map(([k,q])=>U.item(k,q,'green',48)).join('')+'</div>'
 const tab=(n,v)=>'<div class="qr-fact"><span>'+n+'</span><strong>'+v+'</strong></div>'
 add('afk','奉行所经营','挂机收益 · 待领取','misc_afk',U.head('挂机收益')+progress('离线累计','01:05:00','最多累计 2 小时',65/120)+'<div class="qr-income"><h3>每轮收益</h3>'+tab('奉行所','铜钱 30　药草 1　/　8 秒')+tab('医馆','铜钱 8　/　18 秒')+tab('道场','铜钱 10　/　20 秒')+award('待领取',[['coin','18,288'],['herb','487']])+'<p>在线轮值自动入账，离线收益最多累计 2 小时。</p></div><div class="qr-two">'+U.btn('查看分馆','dark')+U.btn('领取','red')+'</div>')
 const halls=[['医馆','coin',8,125],['道场','coin',10,138],['弓场','wood',4,170],['马厩','food',5,117]]
 add('rating','奉行所经营','奉行所星级 · 分馆轮值','misc_rating',U.head('奉行所星级')+progress('四馆总增益','战力 +20','星级　2 / 4',.5,'fight')+
 '<div class="qr-halls">'+halls.map(([name,k,v,role],i)=>'<section><div class="qr-pic '+(i<2?'':'locked')+'">'+U.img('star',48)+'</div><div><h3>'+ (i+1)+' 星 · '+name+'</h3><p>'+(i<2?'自动轮值　战力 +10':'完成分馆轮值安排')+'</p><b class="'+(i===1?'go':'')+'">'+(['已领取','可领取','未开放','未开放'][i])+'</b></div>'+U.item(k,v,'green',44)+'</section>').join('')+'</div><div class="qr-two">'+U.btn('领取奖励','red')+'</div>')
 const msg=(from,body,own=false)=>'<div class="qr-message '+(own?'own':'')+'"><small>'+from+'</small><p>'+body+'</p></div>'
 add('chat','领地事务','领地聊天 · 消息记录','misc_chat',U.head('领地聊天')+'<div class="qr-chat"><h3>领地</h3>'+msg('城报','天守阁升到五级')+msg('城报','铁砂场升级完成')+msg('城报','骑马营物资可领取')+msg('城报','奉行所的守卫开始轮班了')+msg('领地　17:26','烽火楼那边还有人吗？')+msg('我　17:27','有，我带队过去。',true)+'<footer><small>仅同一浏览器的游戏窗口可见</small><div></div>'+U.btn('发送','red')+'</footer></div>')
 return screens
}
