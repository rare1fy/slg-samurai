const list=[[166,'黑狼','水野源太','烽火楼'],[126,'蛮牛','杉山熊藏','河畔工地'],[156,'水獭','谷口右京','银川总坛'],[172,'赤焰','赤坂传次','山砦火场'],[174,'伏弓','弓削绿','刀锻冶坊'],[176,'鬼将','鬼头玄蕃','西门夜袭']]
export function warrants(U){
 const out=[]
 const person=(id,size)=>U.img('../edo-cast/busts/'+id+'.webp',size)
 const add=(id,name,html,group='悬赏追缉',covers=[])=>out.push({id:'b_warrant_'+id,group,name,covers,html:'<div class="nw">'+html+'</div>'})
 function suspects(state='',major=false){
  return '<div class="nw-grid">'+list.map(([id,n,who,place],i)=>{
   const done=i===5||major&&(i===0||i===3),holes=!major&&!i&&['claim','receipt','trial'].includes(state)
   return '<section class="nw-card '+(done?'sealed':'')+' '+(i===0&&state==='poster'?'pick':'')+'"><div class="nw-ink"><i></i>'+person(id,118)+'</div><b>'+n+'</b><div class="nw-by">'+who+'</div>'+(major?'<small>盘踞 · '+place+'</small><strong>'+(done?i===5?'已逐出赤松':'已伏法':i===4?'追缉中':'迷雾未散')+'</strong>':'<small>★ ★ ★</small>')+
   (done?'<em>'+(i===5?'击溃':'伏法')+'</em>':'')+(holes?'<div class="nw-holes"><i></i><i></i><i></i></div>':'')+(state==='poster'&&!i?'<div class="nw-hand">'+U.img('hand',53)+'</div>':'')+'</section>'
  }).join('')+'</div>'
 }
 for(const [state,n] of [['speech','初见 · 黑濑重信'],['reply','初见 · 赤松景久'],['notice','揭榜出城'],['poster','选中黑狼通缉令'],['claim','三处穿孔 · 领取赏金'],['receipt','赏金入账'],['trial','返回榜单 · 立即审讯']]){
  const intro=state==='speech'||state==='reply'||state==='notice'
  const title='<div class="nw-roof"><div class="nw-sign">'+U.crest(24)+'赤鬼六恶悬赏榜'+U.crest(24)+'</div><div class="nw-time">'+U.img('clock',18)+(intro?'23:59:55':'22:54:12')+'</div></div>'
  const line=state==='reply'?'<div class="nw-speech reply">'+person(141,193)+'<div><b>赤松景久</b><p>我记住他了。先把街上的乡亲们接回来，再顺着脚印去找黑狼。</p><i>▼</i></div></div>':state==='speech'?'<div class="nw-speech">'+person(138,193)+'<div><b>黑濑重信</b><p>大人，守桥的弟兄认出了这张脸。黑狼的人，刚往宿场街去了！</p><i>▼</i></div></div>':''
  const cta={notice:'揭榜出城',claim:'领取赏金',trial:'立即审讯'}[state]
  const reward=state==='receipt'?'<div class="nw-receipt"><div>'+U.crest(42)+'<h1>获得赏金</h1>'+U.item('gem','10','purple',82)+'<b>勾玉</b><p>轻触继续</p></div></div>':''
  add(state,n,U.backdrop('town')+'<div class="nw-wall">'+title+suspects(state)+'</div>'+(cta?'<div class="nw-go">'+U.btn(cta,state==='claim'?'teal':'red')+'</div>':'')+line+reward)
 }
 add('book','悬赏榜 · 常驻追缉',U.head('赤鬼六恶 · 悬赏榜')+'<div class="nw-log"><div class="nw-meta">幕府甲级通缉榜<span>已伏法　3 / 6</span></div>'+suspects('track',true)+'<div class="nw-total"><b>清剿总赏格</b><span>3 / 6</span>'+U.bar(.5,'red')+'</div><p>大场源藏　「幕府悬赏连破大案，全城百姓都在看着奉行所！」</p><footer>'+U.btn('前往当前追捕','dark')+U.btn('领地功绩','red')+'</footer></div>','悬赏追缉',['quest_wanted'])
 const order=(id,who,title,txt,note,button,urgent=false)=>add(id,title,U.backdrop(urgent?'world':'town')+'<div class="nw-order '+(urgent?'urgent':'')+'"><div class="b-cover '+(urgent?'fight':'')+'">'+person(who,177)+(urgent?'<span>急报</span>':U.close())+'</div><h2>'+title+'</h2><p>'+txt+'</p>'+(note?'<div class="nw-summary">'+note+'</div>':'')+U.btn(button,'red')+'</div>','主线任务',['quest_order'])
 order('letter',170,'铁山复工','关口绫带回第一车铁砂。回奉行所看看羁押室的情况。','增建拨款　铜钱 +850　木材 +180','收下这封信')
 order('emergency',132,'急报传令 · 奉行所急报','修路的人堵住了官道。牢中暴动，重犯抢马出逃，请大人速回！','','策马回援',true)
 add('post','任务地点 · 羁押室',U.backdrop('prison')+U.panel('羁押室','<div class="nw-post">'+U.img('wanted',72)+'<h3>带弥七去羁押室</h3><p>从奉行间领回弥七，沿着指引送到羁押室。</p></div>',324),'主线任务',['quest_post'])
 for(const use of [false,true])add(use?'use':'merit',use?'嘉奖令 · 疗伤所':'嘉奖令 · 领取',U.backdrop('town')+'<div class="nw-merit"><div class="nw-script">'+U.crest(42)+'<p>幕 府 御 赐</p><h1>嘉奖令</h1><div>赤松奉行　景久</div><b>平定赤鬼众</b>'+(use?'<h3>疗伤所</h3>':'')+'<em>奉行<br>之印</em></div><div class="b-cover"></div></div><div class="nw-take">轻触收下</div>','主线任务',['quest_merit'])
 return out
}
