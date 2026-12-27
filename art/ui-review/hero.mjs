// Gallery only. The roster, roadside team and guided first draw use different rules.
// Figures from growth.attributes() at 304 power, without research. Portraits are local.
const cast=[
 ['赤松景久','奉行','UR','后阵',36,5,'月轮矢',2381,[847,5025,270,198],[853,5065,272]],
 ['清水千代','捕吏','SSR','前阵',28,4,'破阵枪',2301,[539,6525,327,186],[544,6589,331]],
 ['大场源藏','老牢番','SSR','后阵',25,3,'回春散',1164,[351,3443,174,164],[355,3481,176]],
 ['黑濑重信','武师','SR','后阵',23,2,'雁返',1191,[451,2913,155,154],[457,2949,156]],
 ['坂井玄次','赤鬼众','UR','前阵',18,6,'赤鬼斩',1736,[511,4602,274,166],[516,4652,277]],
 ['松井弥七','木匠','SR','后阵',13,2,'焙烙玉',940,[384,2221,115,135],[390,2258,117]],
 ['酒井宗平','掌柜','','',0,0],['山冈甚六','猎户','SSR','后排',17,0],['关口绫','弓手','SR','后排',15,0],['荒木甚内','浪人','UR','',0,0]
]
const roadParty=[7,3,4,8,9]
const labels=['攻击','体力','防御','带兵量']
const q=(i)=>cast[i][2]
const name=i=>cast[i][0]
const tier=(i,road=false)=>road?({3:'SSR',4:'SR'})[i]||q(i):q(i)
const fmt=n=>n.toLocaleString('zh-CN')
const tags=['属性','星级','技能','觉醒']
const medal=n=>'<span class="hr-medal">'+n+'</span>'
const img=(n,c='')=>'<img alt="" class="'+c+'" src="../../ui/assets/'+n+'.webp">'
const portrait=(i,kind='bust',c='')=>i>6?'<img alt="" class="'+c+'" src="../edo-cast/busts/'+[153,170,137][i-7]+'.webp">':img('hero-'+kind+'-'+i,c)
const ridge='<div class="hr-ridge"><i></i></div>'
const press='<span class="hr-guide">'+img('hand')+'</span>'
const emboss='<span class="hr-emboss"></span>'
const dot='<i class="hr-dot"></i>'
const arrow=k=>'<span class="hr-nav hr-nav-'+k+'"><svg viewBox="0 0 28 40"><path d="M20 3 4 20 20 37 23 33 14 20 23 7Z" fill="#ffe7a8" stroke="#563720" stroke-width="1.5"/></svg></span>'
const haze='<div class="hr-haze"></div>'
function pentagram(on){
 return '<svg viewBox="0 0 36 34" aria-hidden="true" class="hr-star s-'+on+'"><path d="M18 1 23 11 35 13 26 22 29 33 18 27 7 33 10 22 1 13 13 11Z" stroke-linejoin="round" stroke-width="1.8"/><path d="M18 2V18L3 14 14 12Z M18 18 24 21 27 31Z M18 18 33 14 25 21 27 31Z" fill="#fff" stroke="none" opacity=".38"/><path d="M18 18V3L22 12Z M18 18L8 31 10 22Z" fill="#291e08" stroke="none" opacity=".2"/></svg>'
}
const stars=(n,c=5)=>'<span class="hr-stars">'+Array.from({length:c},(_,k)=>pentagram(n>k+c?2:n>k?1:0)).join('')+'</span>'
const chip=(icon,n)=>'<span class="hr-chip">'+img(icon)+'<b>'+n+'</b></span>'
const stage=(body,style='')=>'<section class="hr-stage '+style+'">'+body+'</section>'
const backdrop=()=>'<div class="hr-veranda"></div>'
const flecks=()=>'<div class="hr-flakes">'+Array.from({length:51},(_,k)=>'<i style="left:'+((k*31+44)%100)+'%;top:'+((k*k*7+53*k)%101)+'%;scale:'+(k%5*.21+.4)+';rotate:'+(31*k)+'deg;opacity:'+(k%8*.1+.15)+'"></i>').join('')+'</div>'
const lining='<div class="hr-lining"></div>'
const tablist=(t,on)=>'<div class="hr-tabs">'+t.map((v,i)=>'<span class="'+(i===on?'hr-selected':'')+'">'+v+'</span>').join('')+'</div>'
const toneBtn=(U,title,cost='',tone='gold',guide=false)=>'<div class="hr-btn">'+U.btn('<span class="hr-action">'+title+(cost?'<small>'+cost+'</small>':'')+'</span>',tone)+(guide?press:'')+'</div>'
const amount=(k,n)=>'<span class="hr-value">'+img(k)+n+'</span>'
const veil='<div class="hr-veil"></div>'
function mon(U){
 return '<div class="hr-mon">'+U.crest(40)+'</div>'
}
function ring(U){
 return '<div class="hr-disc"><div class="hr-halo">'+U.crest(220)+'</div></div>'
}
function heroCard(i,road=false){
 const active=road?i!==9:i!==2&&i!==5
 const recruit=!road&&i===5
 const n=road?[0,0,0,15,16,0,0,17,15,0][i]:cast[i][4]
 const f=road?+(i===4):cast[i][5]
 const slot=road?0:[3,1,0,4,2,0][i]
 return '<div class="hr-unit hr-'+tier(i,road)+(active?'':recruit?' hr-open':' hr-off')+'"><div class="hr-pic">'+
  portrait(i)+haze+'<span class="hr-grade">'+tier(i,road)+'</span>'+(slot?'<span class="hr-slot">'+slot+'</span>':'')+
  '</div><div class="hr-info"><div>'+name(i)+'</div>'+(active?'<b>Lv.'+n+'</b>'+stars(f):'<strong>'+(recruit?'点击招募':road?'未入队':'未加入')+'</strong><small>'+(road?'':'碎片 '+(recruit?'10':'4')+' / 10')+'</small>')+
  '</div>'+((recruit||i===1||i===4)?dot:'')+'</div>'
}
function roster(U){
 return stage(backdrop()+'<div class="hr-ink"></div>'+U.head('家臣','<div class="hr-lineup">'+img('hero-horse')+'编队</div>')+
  '<div class="hr-filter">'+tablist(['全部',...['armor','bow','herb'].map((a,i)=>img('hero-'+a)+['前卫','远攻','医治'][i])],0)+'</div>'+
  '<div class="hr-roll">'+[0,1,2,3,4,5].map(i=>heroCard(i)).join('')+'</div>'+
  '<div class="hr-occupied">'+ridge+'<p>已加入　<b>4</b> / 6</p></div>'+
  '<div class="hr-fadebottom"></div><div class="hr-recruit">'+toneBtn(U,'招募家臣')+img('lantern','hr-reclamp')+'</div>','hr-list')
}
const statline=(values,after)=>'<div class="hr-statline">'+values.map((v,k)=>'<div><span>'+labels[k]+'</span><b>'+fmt(v)+'</b>'+(after?'<span class="hr-change">➜</span><b class="hr-new">'+fmt(after[k])+'</b>':'')+'</div>').join('')+'</div>'
const statgrid=(values,after)=>'<div class="hr-statgrid">'+values.slice(0,3).map((v,k)=>'<div><span>'+labels[k]+'</span><b>'+fmt(v)+'</b><i></i><b class="hr-new">'+fmt(after[k])+'</b></div>').join('')+'</div>'
function gear(i){
 return ['blade','armor','fan','drum'].map((k,j)=>{
  const on=j<2||j===3&&i===1
  return '<div class="hr-equip hr-pos'+j+(on?'':' hr-empty')+'"><div>'+img('hero-'+k)+'<i>'+(on?'✓':'+')+'</i></div><b>'+['太刀','胴丸','军扇','阵太鼓'][j]+'</b></div>'
 }).join('')
}
function spell(icon,n,locked=false,selected=false,small=false){
 return '<div class="hr-spell'+(locked?' hr-locked':'')+(selected?' hr-selected':'')+'">'+img('hero-'+icon)+
 (locked?img('hero-lock','hr-lock'):'')+(small?(locked?'':stars(n,3)):'<span>'+(locked?'未解锁':n+' 级')+'</span>')+'</div>'
}
const skillIcons=['sword','blade','armor','herb','drum']
function skillSlots(tab,selected){
 return '<div class="hr-icons '+(tab===1?'hr-inline':'hr-float')+'">'+skillIcons.map((v,k)=>spell(v,tab===1?1:[4,4,2,2,1][k],k===4,selected===k,tab===1)).join('')+'</div>'
}
const skillBonus=(locked=false)=>'<div class="hr-bonus">'+(locked?[2,6,10]:[1,5,10]).map(n=>'<div class="'+(locked||n>4?'hr-locked':'')+'">'+pentagram(1)+'<b>'+n+' 星</b><span>'+(locked?'减伤 +3%':'威力 +5%')+'</span></div>').join('')+'</div>'
function popupSkill(U){
 return '<div class="hr-tip"><div class="hr-x">'+U.close()+'</div><h3>破阵枪 <small>4 级</small></h3><p>自动施放 · 突刺面前的敌人，并以枪势抵挡伤害。</p><p>战技威力 <strong>109%</strong></p>'+skillBonus()+'<i></i></div>'
}
function detail(U,page=0,variant=''){
 const lock=variant==='locked',tip=variant==='tip'
 const i=page===0?(variant==='other'?1:0):page===3?4:1
 const [full,job,quality,position,lv,rank,skill,strength,stats,after]=cast[i]
 const awake=page===3
 const top='<div class="hr-herotop">'+U.head(full)+'<div class="hr-job">'+job+'　·　'+position+'</div></div>'
 const art='<div class="hr-art">'+backdrop()+(awake?ring(U):'')+portrait(i,'full','hr-heroart')+haze+flecks()+'</div>'
 const power='<div class="hr-power">'+img('sword')+'<strong>'+fmt(awake?6393:strength)+'</strong></div>'
 const controls=(i?arrow('left'):'')+arrow('right')+(page===0?gear(i):page===2?skillSlots(page,lock?4:0):'')
 let lower=''
 if(page===0){
  const title='<div class="hr-rankrow">'+medal(quality)+'<span>Lv.'+lv+'</span>'+stars(rank)+'</div>'
  const actions=toneBtn(U,'升级',25+lv*10+' 经验')+(i===0?toneBtn(U,'修习武艺',amount('coin',450)+'　'+amount('food',75),'teal'):'')
  lower=title+statline(stats)+'<div class="hr-cta">'+actions+'</div>'+(i===0?'<p class="hr-training">奉行武艺　3 段　·　修习后我军战力 <b>+35</b></p>':'')
 }else if(page===1){
  lower='<div class="hr-rankrow">'+stars(rank)+'<span>4 星</span><em>2 / 5 阶</em></div>'+statgrid(stats,after)+skillSlots(page,tip?0:-1)+
  '<div class="hr-upgrade"><div>'+amount('wild','8 / 2')+'＋'+amount('hero-face-1','6 / 6')+'</div><div>'+amount('hero-face-1','<span>6 / 8</span>')+'</div>'+toneBtn(U,'通用升星','','teal')+toneBtn(U,'升星','','dark')+'</div>'+
  '<p class="hr-more">武场演习　·　获取碎片 <b>›</b></p>'+(tip?popupSkill(U):'')
 }else if(page===2){
  lower='<div class="hr-skill-title"><b>'+(lock?'不动心':'破阵枪')+'</b><em>'+(lock?'未解锁':'4 / 30 级')+'</em><span>'+(lock?'被动':'自动施放')+'</span></div>'+
   '<p class="hr-skilltext">'+(lock?'达到 <strong>30 级</strong> 和 <strong>8 星</strong> 后解锁':'突刺面前的敌人，并以枪势抵挡伤害。<br>战技威力 <strong>109%</strong>')+'</p>'+skillBonus(lock)+
   '<div class="hr-cta">'+toneBtn(U,lock?'前往升星':'升级',lock?'':'技能书　620 / 100')+'</div>'
 }else{
  lower='<div class="hr-rankrow">'+stars(10)+'<span>觉醒</span><em>2 / 10</em></div>'+statgrid([1177,12083,636],[1193,12243,644])+
  '<div class="hr-cta">'+toneBtn(U,'觉醒','觉醒碎片　25 / 20')+'</div>'
 }
 const currency=page===1?'':'<div class="hr-currency">'+chip('star','经验 26,680')+chip('book','技能书 620')+'</div>'
 return stage(art+top+controls+'<div class="hr-params">'+lining+power+lower+currency+'</div><div class="hr-foot">'+U.tabs(tags.slice(0,awake?4:3),page)+'</div>','hr-detail hr-page'+page+(tip?' hr-tipped':'')+(i===0?' hr-lord':''))
}

function pub(U,worker=false,overlay=''){
 const i=worker?6:2
 const title=U.head('赤松酒屋',chip('hero-slips','18')+chip('gem','56'))
 const offer='<div class="hr-offer">'+img('gift')+'<b>每日特惠</b>'+amount('hero-slips','5')+amount('book','100')+amount('wild','2')+'<strong>'+amount('gem','6')+'</strong></div>'
 const boards='<div class="hr-publeft"><div>'+img('quest')+'招募详情</div>'+[10,50].map(n=>'<div>'+img((!worker&&n===10)?'ceremony-chest':'chest')+((!worker&&n===10)?dot+'<b>领取</b>':(worker?'8':'12')+' / '+n)+'</div>').join('')+'</div>'
 const person='<div class="hr-pubface">'+(worker?img('agent-148'):portrait(i))+haze+'</div>'+nametag(U,i)
 const context=worker?'<div>'+img('agent-148')+'</div><span>空闲工匠　<b>3</b> 名</span>'+toneBtn(U,'职人名册','','teal'):
 '<div>'+portrait(2,'face','hr-picked')+portrait(5,'face')+'</div><span>专属碎片　<b>4</b> / 10</span>'+toneBtn(U,'演习获取碎片','','teal')
 const path='<div class="hr-context">'+context+'</div>'
 const booth='<div class="hr-pubdeck">'+lining+
  '<p>'+(worker?'每收复一片街区，增派三名工匠。':'已加入家臣　<b>4</b> 名')+'</p><div class="hr-pubcta">'+
  toneBtn(U,'招募一次',worker?amount('hero-slips','1'):'免费','teal')+toneBtn(U,'招募 10 次',amount('hero-slips','10'))+
  '</div><span>'+(worker?'03:12:48 后免费':'每 24 小时可免费招募一次')+'</span></div>'+
  '<div class="hr-foot">'+U.tabs(['家臣招募','工匠招募'],+worker)+'</div>'
 return stage(backdrop()+ring(U)+person+flecks()+boards+path+booth+title+offer+(overlay?pubOverlay(U,overlay):''),'hr-pub'+(worker?' hr-worker':''))
}
function nametag(U,i){
 return '<div class="hr-nameplate">'+mon(U)+'<span>'+name(i)+'</span><small>'+cast[i][1]+'</small></div>'
}
function pubOverlay(U,key){
 const cases={
  info:['家臣招募详情','每次获得一位家臣的专属碎片 × 3<br>六位家臣的概率均为 1/6，十连独立抽取。',[0,1,2,3,4,5].map(i=>[i,name(i)]),'集齐 10 枚专属碎片即可招募，入队后可用碎片升星。每 24 小时免费一次，家臣和工匠共用招募券，冷却与累计次数分别计算。','确定'],
  deal:['每日特惠','',['hero-slips','book','wild'].map((n,i)=>[n,['招募券 × 5','技能书 × 100','UR 通用碎片 × 2'][i]]),'每日限兑一次　·　持有 56 勾玉','兑换　'+amount('gem','6')],
  box:['累计招募宝箱','', [['hero-slips','招募券 × 2']],'家臣累计招募　12 / 10','领取'],
  result:['招募结果','', [0,1,2,3,4,5].map((i)=>[i,cast[i][0].slice(-2)+' × '+[3,6,3,9,6,3][i]]),'专属碎片已收入背包','确定'],
  artisan:['工匠招募详情','每次招募可获得 1 名空闲工匠。<br>前往职人名册即可派工。',[[6,'工匠']],'每 8 小时免费一次。两池共用招募券，冷却与累计次数分别计算。','确定']
 }
 const [title,intro,things,note,cta]=cases[key]
 return veil+'<div class="hr-popup">'+U.panel(title,
  (intro?'<p class="hr-desc">'+intro+'</p>':'')+
  '<div class="hr-prizes'+(things.length===1?' hr-solitary':'')+'">'+things.map(([item,label])=>{
   const id=item===6?'agent-148':typeof item==='number'?'hero-'+(item===6?'bust':'face')+'-'+item:item
   const tone=typeof item==='number'?({UR:'gold',SSR:'purple',SR:'blue'})[q(item)]||'green':item==='book'?'blue':item==='hero-slips'?'purple':'gold'
   return '<div>'+U.item(id,'',tone,things.length===1?90:65)+'<span>'+label+'</span></div>'
  }).join('')+'</div>'+
  (key==='box'?U.bar(1):'')+'<p class="hr-notes">'+note+'</p><div class="hr-cta">'+toneBtn(U,cta)+'</div>')+'</div>'
}
const frames=(U,title,content,close=true)=>'<article class="hr-frame">'+lining+'<header>'+U.crest(24)+'<b>'+title+'</b>'+U.crest(24)+'</header>'+(close?'<div class="hr-x">'+U.close()+'</div>':'')+content+'</article>'
function trio(ids){
 return '<div class="hr-trio">'+ids.map(i=>typeof i==='string'?img(i):portrait(i)).join('')+haze+'</div>'
}
function cardBack(U,opened=false,road=false){
 return '<div class="hr-flip'+(opened?' hr-flipped':'')+'"><div class="hr-mat">'+(opened?
  portrait(road?7:4)+haze+'<p>'+(road?'山冈甚六碎片':'坂井玄次')+'</p>'+(road?'<b>× 10</b>':''):
  '<span class="hr-lattice"></span><div class="hr-bloom">'+mon(U)+'</div><div class="hr-foil">'+(road?'赤松':'侍')+'</div>')+'</div>'+
  (!opened?press:'')+'</div>'
}
export function hero(U){
 const items=[]
 const row=(id,label,content,keys=[])=>items.push({id:'b_'+id,name:label,group:'家臣与酒屋',covers:keys,html:content})
 row('hero_list','家臣名册',roster(U),['hero_list'])
 row('hero_attr','家臣属性 · 奉行武艺',detail(U),['hero_attr'])
 row('hero_gear','装备 · 穿戴与卸下',detail(U,0,'other'),['hero_attr'])
 row('hero_rank','家臣升星 · 碎片合用',detail(U,1),['hero_rank'])
 row('hero_tip','星级页 · 技能说明',detail(U,1,'tip'),['hero_tip'])
 row('hero_skill','技能修习',detail(U,2),['hero_skill'])
 row('hero_locked','技能 · 解锁条件',detail(U,2,'locked'),['hero_skill'])
 row('hero_awake','满星觉醒',detail(U,3),['hero_awake'])
 row('hero_pub','赤松酒屋 · 家臣招募',pub(U),['hero_pub'])
 row('hero_worker','赤松酒屋 · 工匠招募',pub(U,true),['hero_pub'])
 for(const [k,id,label] of [['info','dialog','家臣招募详情'],['artisan','artisan','工匠招募详情'],['deal','deal','每日特惠'],['box','box','累计招募宝箱'],['result','result','十连招募 · 碎片入袋']]){
  row('hero_'+id,label,pub(U,k==='artisan',k),['hero_dialog'])
 }
 return items
}
export {frames,trio,cardBack,chip,toneBtn,stage,portrait,img,haze,press,lining,amount,ring,backdrop,mon,medal,name,q,flecks,tablist,roadParty,heroCard,fmt,tags,arrow,stars,veil,ridge,cast}
