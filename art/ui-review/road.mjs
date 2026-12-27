import {frames,trio,cardBack,chip,toneBtn,stage,portrait,img,haze,press,lining,amount,ring,backdrop,mon,medal,name,q,flecks,tablist,roadParty,heroCard,fmt,tags,arrow,stars,veil,ridge,cast} from './hero.mjs'
function roadHouse(U,mode){
 const closed=mode==='back',opened=mode==='flip',cards=closed||opened
 const castBox=cards?cardBack(U,opened,true):'<div class="hr-wallet">'+chip('gem',56)+'</div>'+trio([3,4,'ceremony-aya'])
 const content=castBox+(cards&&!opened?'<p class="hr-roadprompt">轻触翻牌</p>':'')+
  '<div class="hr-rbox">'+lining+'<div>'+chip('hero-slips','招募券　'+(cards?5:6))+'<p>免费寻访还需　<strong>9 时 59 分</strong></p></div>'+
  '<div class="hr-invitebuttons">'+toneBtn(U,'查看家臣','','teal')+toneBtn(U,'寻访一次',amount('hero-slips',1),closed?'dark':'gold')+'</div></div>'
 return stage(U.backdrop('town')+frames(U,'赤松酒屋',content),'hr-innroad '+(cards?'hr-isCard':''))
}
function roadList(U){
 const content=tablist(['全部','前排','后排'],0)+'<div class="hr-roll">'+roadParty.map(i=>heroCard(i,true)).join('')+'</div><div class="hr-cta">'+toneBtn(U,'前往酒屋')+'</div>'
 return stage(U.backdrop('town')+frames(U,'出阵家臣',content),'hr-roadlist')
}

function profile(U,tab=0,tip=''){
 const stats=['攻击','体力','战力']
 const high=tab===2||tip==='star'
 const a=high?[454,4326,1307]:[307,2923,884], b=[454,4326,1307]
 const power='<div class="hr-power">'+img('sword')+fmt(a[2])+'</div>'
 const intro='<div class="hr-rapidpic">'+backdrop()+portrait(4,'full')+haze+arrow('left')+arrow('right')+medal('SR')+img('hero-sword','hr-roadjob')+'</div>'
 const attr='<span class="hr-lv">Lv.15</span><div class="hr-statline">'+stats.map((k,j)=>'<div><span>'+k+'</span><b>'+fmt(a[j])+'</b></div>').join('')+'</div><p>长按连续升级</p>'
 const rank=stars(high?1:0)+'<div class="hr-perks">本星进度　'+(high?0:5)+' / 6　'+Array.from({length:6},(_,k)=>'<i class="'+(k<5&&!high?'hr-loaded':'')+'"></i>').join('')+'</div><div class="hr-statgrid">'+stats.map((k,j)=>'<div><span>'+k+'</span><b>'+fmt(a[j])+'</b><i></i><b class="hr-new">'+fmt(high?b[j]+[4,41,13][j]:b[j])+'</b></div>').join('')+'</div><p>满星强化招式</p>'
 const skill='<div class="hr-tech">'+img('hero-sword')+'<h3>赤鬼斩　Lv.1</h3></div><p>挥刀横扫周围的敌人，越过前排破阵。</p><b class="hr-new">招式伤害　+40%</b>'
 const price=['经验　460 / 175','碎片　2 / 2','技能书　100 / 100'][tab]
 const foot='<div class="hr-rdfoot">'+power+[attr,rank,skill][tab]+'<div class="hr-cta">'+toneBtn(U,['升级','升星','修习'][tab],price,'red')+'</div>'+U.tabs(tags.slice(0,3),tab)+'</div>'
 const modal=tip?veil+'<div class="hr-starup">'+flecks()+img('hero-star')+'<h3>'+(tip==='star'?'晋升':'习得新招式')+'</h3>'+ridge+'<b>'+(tip==='star'?'坂井玄次':'赤鬼斩')+'</b><p>'+(tip==='star'?'招式伤害　+40%':'挥刀横扫周围的敌人，越过前排破阵。')+'</p>'+toneBtn(U,'确定','','red')+'</div>':''
 return stage(U.backdrop('town')+frames(U,'坂井玄次',intro+foot)+modal,'hr-roaddetail')
}
const team=[3,4,8,7],levels=[15,16,15,17]
function party(U,battle){
 return '<div class="hr-readyline">'+team.map((i,j)=>'<div class="hr-ready">'+portrait(i)+haze+'<span>Lv.'+levels[j]+'</span>'+(battle?'<b>'+['发动','1.2 秒','就绪','3.6 秒'][j]+'</b>'+U.bar([.7,.6,.95,.9][j],'teal'):'<i>✓</i><b>★ '+(j===1?1:0)+'</b>')+'</div>').join('')+'</div>'
}
function deploy(U,mode=''){
 const top=U.head('护送粮车','修行'+U.dot())
 const score='<div class="hr-clash">'+portrait(3)+chip('sword','4,838')+'<span>▼</span><b>对</b>'+chip('sword','4,520')+portrait(4)+'</div>'
 const slots=[[159,238],[233,260],[151,305],[230,326]].map(([x,y],j)=>'<div class="hr-tag" style="left:'+x+'px;top:'+y+'px">'+img(j<2?'hero-armor':'hero-bow')+'Lv.'+levels[j]+(j===1?'<b>↑</b>':'')+'</div>').join('')
 const tray='<div class="hr-tray">'+tablist(['全部','前排','后排'],0)+party(U,false)+'<p>'+(mode==='drag'?'点另一阵位交换，点原位撤下':'拖拽或点选调换阵位，点原位撤下')+'</p><div class="hr-invitebuttons">'+toneBtn(U,'一键布阵','','teal')+toneBtn(U,'出战','','red')+'</div></div>'
 const tiers=[['五将满阵','前排 2 人、后排 3 人','攻击 +10%　体力 +10%'],['前后呼应','前后排各至少 1 人','✓ 攻击 +5%　体力 +5%'],['同袍并进','至少 2 人出阵','攻击 +3%']]
 const buff=mode==='buff'?veil+'<div class="hr-popup">'+U.panel('阵型羁绊　前 2 · 后 2','<div class="hr-tiers">'+tiers.map(([label,cond,bonus])=>'<div><b>'+label+'</b><span>'+cond+'</span><strong>'+bonus+'</strong></div>').join('')+'</div>',344)+'</div>':''
 const drag=mode==='drag'?'<div class="hr-ghost">'+portrait(8)+press+'</div>':''
 return stage(top+score+'<aside class="hr-wave">3</aside>'+slots+tray+buff+drag,'hr-deploy')
}
function action(U){
 const hp=[[193,106],[384,127],[199,218],[307,231],[185,269],[302,286],[198,404],[320,417]]
 return stage('<div class="hr-timer">'+chip('clock','00:14')+'<b>2 ×</b><b>跳过</b></div>'+hp.map(([x,y],j)=>'<div class="hr-health" style="left:'+x+'px;top:'+y+'px">'+U.bar([.8,.95,.33,.5,.65,.6,.95,.9][j],j<4?'red':'teal')+'</div>').join('')+'<div class="hr-flash">−124</div>'+party(U,true),'hr-actionview')
}
// First clear at 1-3, before either of the other two outer posts. The map
// stays visible behind the world-anchored loot card until the march starts.
function encounter(U){
 const guide=directions(U).find(s=>s.id==='style_b_wanted').html
 const hud=guide.slice(guide.indexOf('<div class="m-profile">'),-6)
  .replace('87<small>','120<small>').replace('4.5万','4,105').replace('3.9万','3,800')
  .replace('2.3万','2,800').replace('1,080','98').replace('65,780','163').replace('23:58:15','23:47:55')
 const items=[['star',648,'green'],['coin',180,'silver'],['food',70,'silver'],['wood',70,'silver'],
  ['hero-face-3',6,'blue','SR'],['wild',6,'blue','SR'],['book',300,'green']]
 const pay=items.map(([k,n,q,r])=>'<div>'+U.item(k,n,q,40)+(r?'<em>'+r+'</em>':'')+'</div>').join('')
 const main='<header>'+U.img('agent-126',52)+'<h2>杉山熊藏</h2><p>赤鬼众　1-3</p><span>'+U.img('sword',16)+'敌方战力　866</span></header>'
 const card='<article class="hr-target"><section>'+main+'<h3>战利品</h3><div class="hr-booty">'+pay+'</div>'+U.btn('出战','red')+'</section></article>'
 return '<div class="mock m-b m-guided ch-third hr-expedition"><div class="hr-bank"></div>'+hud+card+'</div>'
}
export function road(U){
 const items=[]
 const row=(k,label,html,cover=k)=>items.push({id:'b_road_'+k,name:label,html,covers:['road_'+cover],group:'出阵与战后寻访'})
 row('house','战后寻访 · 赤松酒屋',roadHouse(U,'draw'))
 row('card','战后寻访 · 名帖',roadHouse(U,'back'))
 row('flip','战后寻访 · 获得碎片',roadHouse(U,'flip'),'card')
 row('team','出阵家臣',roadList(U))
 row('profile','家臣修行 · 长按升级',profile(U))
 row('rank','家臣修行 · 六段升星',profile(U,1),'profile')
 row('tip','晋升一星',profile(U,1,'star'))
 row('skill','家臣修行 · 招式',profile(U,2),'profile')
 row('learn','习得新招式',profile(U,2,'learn'),'tip')
 row('deploy','城外布阵',deploy(U))
 row('drag','调换阵位',deploy(U,'drag'),'deploy')
 row('buff','阵型羁绊',deploy(U,'buff'),'deploy')
 row('action','城外交战',action(U))
 items.push({id:'b_road_target',name:'选定据点 · 杉山熊藏',html:encounter(U),covers:['road_target'],group:'出阵目标'})
 return items
}
import {directions} from './directions.mjs'
