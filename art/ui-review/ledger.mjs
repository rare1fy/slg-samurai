const marks=['全部','资源','英雄','特殊']
const hues={star:'blue',herb:'silver',gem:'purple',food:'silver',iron:'green',wood:'silver',book:'green',coin:'silver'}
const resources=[['food','稻米','45,000'],['wood','木材','39,000'],['iron','铁砂','23,000'],['coin','铜钱','82,600'],['herb','药草','26'],['gem','勾玉','1,080']]
const mini=['4.5万','3.9万','2.3万','8.3万','26','1,080']
const page=(U,title,body,aside='')=>'<section class="lg-stage">'+U.head(title,aside)+body+'</section>'
const prizes=(U,things,size=40)=>'<div class="lg-prizes">'+things.map(([k,n])=>U.item(k,n,hues[k],size)).join('')+'</div>'
const caption=(text)=>'<h3 class="lg-caption">'+text+'</h3>'
const duties=[
 ['收取制材所产出','1 / 1',[['star',15],['wood',30]],'领取'],
 ['捐献同盟科技','2 / 3',[['star',15],['wood',30],['food',30]],'前往'],
 ['收取稻田产出','0 / 1',[['star',15],['food',30]],'收取'],
 ['签收马车','0 / 1',[['star',15],['coin',50],['wood',20]],'前往'],
 ['巡查奉行所','0 / 1',[['star',20],['gem',3]],'前往'],
 ['每日登录','1 / 1',[['star',5],['herb',2],['gem',1]],'已领取'],
 ['举办丰收祭','1 / 1',[['star',15],['coin',60],['herb',5]],'已领取'],
 ['完成士兵训练','1 / 1',[['star',15],['food',40],['iron',10]],'已领取'],
 ['完成建筑升级','1 / 1',[['star',15],['coin',100],['wood',20]],'已领取']
]
function daily(U,end){
 const score=end?100:50
 const tabs=U.tabs(['主线'+U.dot(),'日常'+(end?'':U.dot(2))],1)
 const head='<div class="lg-strip b-cover farm"><div class="lg-countdown">'+U.img('clock',18)+'09:37:24</div><div class="lg-track">'+U.bar(score/100,'gold')+'<div>'+U.img('star',32)+'<b>'+score+'</b></div>'+
 [20,40,60,80,100].map((n,i)=>'<div>'+U.img(n===100?'ceremony-chest':'chest',n===100?48:42)+(end||i===0?'<small>已领取</small>':i===1?U.dot():'')+'<b>'+n+'</b></div>').join('')+'</div></div>'
 const list=(end?[...duties.slice(5),duties[0]]:duties.slice(0,5)).map(([title,goal,pay,act])=>{
 const label=end?'已领取':act
 return '<div class="lg-line"><div><h4>'+title+' <small>'+goal+'</small></h4>'+prizes(U,pay,38)+'</div>'+
 (label==='已领取'?'<span class="lg-stamp">已领取</span>':U.btn(label,label==='领取'?'red':label==='收取'?'gold':'teal'))+'</div>'
 }).join('')
 return page(U,'每日任务',tabs+head+'<div class="lg-duties">'+list+'</div>')
}
function events(U){
 const data=[
 ['quest','日常任务','活跃度 50 / 100　可领取 2'],
 ['siege','士兵训练','可领取 1 / 4'],
 ['lantern','丰收祭','消耗稻米 20',[['coin',120],['herb',5]]],
 ['horse','周边据点','占领 2 / 4',[['gem',10],['coin',180],['wood',30],['food',40]]],
 ['fan','奉行所巡查','本轮 2 / 7',[['gem',3]]]
 ]
 return page(U,'每日必做','<div class="lg-evhead b-cover farm"></div><div class="lg-events">'+data.map(([icon,title,status,rewards])=>'<div class="lg-line">'+U.img(icon,64)+'<div><h4>'+title+'</h4><p>'+status+'</p>'+(rewards?prizes(U,rewards,33):'')+'</div><i>›</i></div>').join('')+'</div>')
}
function box(U,taken){
 return page(U,'活跃度宝箱','<div class="lg-treasure b-cover night"><div></div>'+U.img('ceremony-chest',192)+'</div><div class="lg-box"><h2>'+(taken?20:80)+' 活跃度宝箱</h2>'+U.bar(taken?1:.625,'teal')+'<b>'+(taken?'已领取':'50 / 80')+'</b>'+caption('奖励')+prizes(U,taken?[['coin',100]]:[['iron',50],['wood',60]],74)+U.btn('返回日常','red')+'</div>')
}
const ranks=['UR','SSR','SSR','SR','UR','SR']
const shards=['赤松景久','清水千代','大场源藏','黑濑重信','坂井玄次','松井弥七'].map((n,i)=>['hero-face-'+i,n+'专属碎片',[5,6,4,1,8,10][i],ranks[i],'专属'])
const inventory=[...resources,...shards,...['UR','SSR','SR'].map((v,i)=>['wild',v+' 通用碎片',[8,6,14][i],v]),['book','技能书',620],['hero-face-0','赤松景久觉醒碎片',9,'UR','觉醒'],['hero-face-4','坂井玄次觉醒碎片',25,'UR','觉醒']]
function bag(U,t=0,focus=-1,energy=28){
 const items=[inventory,inventory.slice(0,4),inventory.slice(6),inventory.slice(4,6)][t]
 const tabs=U.tabs(marks.map((n,i)=>n+(i===3&&!t?U.dot():'')),t)
 const summary='<div class="lg-wallet">'+resources.slice(0,3).map(([k],i)=>'<b>'+U.img(k,26)+mini[i]+'</b>').join('')+'</div>'
 let body=''
 for(let i=0;i<items.length;i+=4){
  const local=items.slice(i,i+4)
  body+='<div class="lg-shelf">'+local.map(([k,n,qty,rank,mark],j)=>'<div class="lg-cell '+(focus===i+j?'lg-active':'')+'">'+U.item(k,mini[resources.findIndex(v=>v[0]===k)]||qty,rank?({UR:'gold',SSR:'purple',SR:'blue'})[rank]:hues[k],74)+(rank?'<b>'+rank+'</b>':'')+(mark?'<i>'+mark+'</i>':'')+(!t&&k==='herb'?U.dot():'')+'</div>').join('')+'</div>'
  if(focus>=i&&focus<i+4){
   const [k,n,q,,mark]=items[focus]
   const [copy,cta]=({herb:['消耗 5 株药草，最多恢复 40 点体力。',energy===120?'体力已满':'使用 · 5 份药草'],gem:['3 枚勾玉可换稻米、木材各 60。','以勾玉换取补给'],iron:['冶炼兵器的原料，可从收复的铁山取得。','前往铁山'],wild:['升星时按 1 比 1 补足同品质英雄缺少的专属碎片。','使用']})[k]||[mark==='专属'?'凑齐 10 枚可招募未加入的英雄，加入后用于升星。':'英雄达到十星后，集齐 50 枚可觉醒。','使用']
   body+='<div class="lg-detail" style="--slot:'+(focus-i)+'"><h3>'+n+'　× '+q+'</h3><p>'+copy+'</p>'+U.btn(cta,energy===120?'dark':'red')+'</div>'
  }
 }
 const foot='<div class="lg-foot">'+U.img('potion',37)+'体力　'+energy+' / 120'+(items[focus]?.[0]==='gem'?'':U.btn('以勾玉换取补给','teal'))+'</div>'
 return page(U,'背包',summary+tabs+'<div class="lg-goods">'+body+'</div>'+foot,'统计　›')
}
function total(U){
 return page(U,'资源总览','<div class="lg-evhead b-cover farm"></div><div class="lg-sums">'+resources.map(([k,n,q])=>'<div>'+U.img(k,42)+n+'<b>'+q+'</b></div>').join('')+'</div><div class="lg-rate">'+U.img('potion',27)+'体力　28 / 120　　每三秒恢复一点</div><div class="lg-back">'+U.btn('返回背包','red')+'</div>')
}
function dose(U){
 return bag(U,3,0)+'<div class="lg-shade"></div>'+U.panel('使用药草','<div class="lg-medicine">'+U.item('herb',26,'silver',66)+'<div><h3>体力　28 / 120</h3><p>每份消耗 5 株　<b>体力 +40</b></p></div></div><div class="lg-slide"><b>−</b><div>'+U.bar(.5,'teal')+U.img('badge',30)+'</div><b>＋</b><span>2</span></div><div class="lg-back">'+U.btn('使用 10 株','red')+'</div>',345)
}
export function ledger(U){
 const rows=[]
 const add=(k,name,html,cover='bag')=>rows.push({id:'b_ledger_'+k,name,group:'日常与背包',html,covers:[cover==='dose'?'misc_dose':'ledger_'+cover]})
 add('events','每日必做',events(U),'events')
 add('daily','每日任务 · 可领取',daily(U,false),'daily')
 add('done','每日任务 · 活跃度已满',daily(U,true),'daily')
 add('box','活跃度宝箱 · 预览',box(U,false),'box')
 add('taken','活跃度宝箱 · 已领取',box(U,true),'box')
 add('bag','背包 · 全部',bag(U))
 add('resource','背包 · 资源去向',bag(U,1,2))
 add('hero','背包 · 专属碎片',bag(U,2,1))
 add('wild','背包 · 通用碎片',bag(U,2,6))
 add('awake','背包 · 觉醒碎片',bag(U,2,10))
 add('special','背包 · 药草',bag(U,3,0))
 add('full','背包 · 体力已满',bag(U,3,0,120))
 add('jade','背包 · 勾玉兑换',bag(U,3,1))
 add('dose','药草用量',dose(U),'dose')
 add('total','资源总览',total(U),'total')
 return rows
}
