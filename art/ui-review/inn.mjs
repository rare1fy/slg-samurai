import {frames,trio,cardBack,chip,toneBtn,stage,portrait,img,haze,press,lining,amount,ring,backdrop,mon,medal,name,q,flecks,tablist,roadParty,heroCard,fmt,tags,arrow,stars,veil,ridge,cast} from './hero.mjs'
function guideHost(U,key){
 let body=''
 if(key==='host'){
  body='<div class="hr-restored">'+img('agent-148')+'<div><h4>酒井宗平</h4><p>赤松酒屋　·　掌柜</p></div></div><div class="hr-staffbonus">'+img('clock')+'免费寻访等候时间　<b>−2 时 5 分</b></div><div class="hr-cta">'+toneBtn(U,'确认','','teal')+'</div>'
 }else{
  const ready=key==='ready'
  body='<div class="hr-post"><span>'+img('lantern')+'赤松酒屋　1 级</span><span>免费寻访　<b>'+(ready?'可招募':'—')+'</b></span></div><h4 class="hr-occup">在岗职人</h4>'+
  '<div class="hr-seats">'+[0,1,2,3].map(i=>'<div>'+(ready&&!i?img('agent-148')+'<span>酒井宗平</span>':'＋')+'</div>').join('')+'</div>'+
  '<div class="hr-cta">'+toneBtn(U,ready?'已派遣':'派遣','',ready?'dark':'teal',!ready)+'</div>'+(ready?'<div class="hr-guideX">'+press+'</div>':'')
 }
 return stage(U.backdrop('town')+frames(U,key==='host'?'新职人':'掌柜派驻',body,key!=='host'),'hr-host')
}
function inviteButton(U,first){
 return '<div class="hr-invitebuttons">'+toneBtn(U,first?'免费寻访':'寻访一次',first?'':amount('hero-slips','1'),'teal',first)+toneBtn(U,'寻访两次',amount('hero-slips','2'),first?'dark':'gold')+'</div>'
}
function guideDraw(U,key){
 const flip=key==='back',signed=key==='signed',first=key==='first'
 const wallet='<div class="hr-wallet">'+chip('gem','56')+'</div>'
 const content=flip||signed?'<div class="hr-event">'+(signed?'<div class="hr-power">'+img('sword')+'战力　<strong>1,324</strong><b>↑ 8</b></div>':'')+cardBack(U,signed)+(flip?'<p>翻开名帖</p>':inviteButton(U,false)+'<div class="hr-guideX">'+press+'</div>')+'</div>':
  wallet+trio(['agent-139','agent-132','agent-148'])+'<div class="hr-innfooter">'+lining+'<p>“'+(first?'奉行大人，门外有位旧相识求见。':'下回再来，我替您留着靠窗的座。')+'”</p><div>'+chip('hero-slips','招募券　2')+'</div>'+inviteButton(U,first)+'<small>'+(first?'免费寻访　1 次':'下次免费　2 天 21:54:42')+'</small></div>'
 return stage(U.backdrop('town')+frames(U,'赤松酒屋',content),'hr-first '+(flip||signed?'hr-isCard':''))
}
function intro(U,hunter=false){
 const i=hunter?7:4
 return stage(backdrop()+ring(U)+flecks()+'<div class="hr-sunburst"></div>'+
  '<div class="hr-sash">'+mon(U)+'<div>家臣参上</div></div>'+
  '<div class="hr-leadillustration">'+(hunter?img('agent-153'):portrait(i,'full'))+'</div>'+
  '<div class="hr-titlecall">'+medal(hunter?'SSR':'SR')+'<h2>'+name(i)+'</h2><small>'+(hunter?'后卫 · 猎手':'前卫 · 太刀')+'</small></div>'+
  '<div class="hr-introfoot">'+lining+'<p>“'+(hunter?'后山的路，我熟。让我带路！':'前几仗算我帮忙。往后，我跟您守赤松！')+'”</p><div class="hr-talent">'+(hunter?['连珠箭','伏击','山行']:['赤鬼斩','兵法','具足']).map((s,k)=>'<div>'+img('hero-'+(hunter?['bow','blade','horse']:['blade','sword','armor'])[k])+'<span>'+s+'</span></div>').join('')+'</div><div class="hr-cta">'+toneBtn(U,'招募','','gold',true)+'</div></div>',
  'hr-intro'+(hunter?' hr-hunter':''))
}

function reward(U){
 return stage(U.backdrop('town')+flecks()+'<div class="hr-rest">'+ring(U)+'<h1>平安归来</h1><div>'+img('agent-148')+'</div><h2>酒井宗平</h2>'+ridge+'<p>点击屏幕继续</p></div>','hr-reward')
}
// A direct story invitation. This state bypasses the tavern controls and the ticket count.
function hunterGuest(U){
 const title='<header><b>SSR</b><h1>山冈甚六</h1>'+U.img('hero-bow',43)+'</header>'
 const art='<div class="hr-guestland b-cover night"></div><div class="hr-guestlight">'+U.img('ceremony-rays',790)+'</div>'+flecks()+'<div class="hr-guestsprite">'+img('agent-153')+'</div>'
 const choices='<div class="hr-guestskills">'+['bow','blade','horse'].map(k=>U.item('hero-'+k,'','purple',66)).join('')+'</div>'
 return stage(art+title+'<div class="hr-guestfoot">'+choices+U.btn('招募','red')+'</div>','hr-guest')
}
function blackWolf(U){
 const title='<header><b>赤松</b><h1>通缉令</h1><b>奉行</b></header>'
 const portrait='<div class="hr-wantpic">'+img('agent-166')+'<b>黑狼</b></div>'
 const line='<div class="hr-wantstars">'+[1,2,3].map(()=>U.icon('star',23)).join('')+'</div>'
 return stage('<div class="hr-wantmap"></div><article>'+title+portrait+'<h2>水野源太</h2>'+line+'<p>赤鬼众头领　生擒重赏</p></article>','hr-wanted')
}
export function inn(U){
 const items=[]
 const row=(key,label,content,cover=key)=>items.push({id:'b_inn_'+key,name:label,group:'初访赤松酒屋',covers:['inn_'+cover],html:content})
 row('reward','平安归来',reward(U))
 for(const [k,label] of [['host','新职人 · 酒井宗平'],['staff','掌柜派驻'],['ready','掌柜已在岗']])row(k==='host'?'owner':k,label,guideHost(U,k),k==='host'?'owner':'staff')
 row('table','首次免费寻访',guideDraw(U,'first'))
 row('card','翻开名帖',guideDraw(U,'back'),'table')
 row('join','家臣登场 · 坂井玄次',intro(U))
 row('signed','玄次入队 · 战力提升',guideDraw(U,'signed'),'table')
 row('return','酒屋 · 免费冷却',guideDraw(U,'return'),'table')
 row('hunter','家臣登场 · 山冈甚六',intro(U,true),'join')
 items.push({id:'b_inn_hunter_guest',name:'猎户来投 · 免费招募山冈甚六',group:'猎户与悬赏令',covers:['inn_hunter'],html:hunterGuest(U)})
 items.push({id:'b_inn_warrant',name:'通缉令 · 黑狼水野源太',group:'猎户与悬赏令',covers:['inn_warrant'],html:blackWolf(U)})
 return items
}
