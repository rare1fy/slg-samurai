
export function profile(U){
 const {img,icon,crest,bar,btn,head,backdrop}=U
 const output=[]
 const add=(id,name,html,k=id)=>output.push({id:'b_profile_'+id,name,group:'奉行档案与同盟',html:`<section class="pf-wrap pf-${id}">${html}</section>`,covers:['profile_'+k]})
 const cast=n=>`<img class="pf-cast" src="../../art/edo-cast/busts/${n}.webp">`
 const modal=(t,body)=>backdrop('town')+`<div class="pf-paper">${head(t)}${body}</div>`
 const art=(scene,t,sub='',portrait=0)=>`<div class="pf-hero b-cover ${scene}">${portrait?cast(portrait):''}<div>${sub?`<small>${sub}</small>`:''}<h2>${t}</h2></div></div>`
 const row=(k,v,i='')=>`<div class="pf-row">${i?(Number(i)?cast(i):img(i,31)):''}<span>${k}</span><strong>${v}</strong></div>`
 const section=t=>`<div class="pf-sub">${t}</div>`
 const actions=(...list)=>`<div class="pf-actions">${list.map(([name,tone='dark'])=>btn(name,tone)).join('')}</div>`
 const nav=(t,i)=>`<div class="pf-link">${img(i,36)}<b>${t}</b><i>›</i></div>`
 const center=(text,tone='red')=>`<div class="pf-center">${btn(text,tone)}</div>`
 const stat=(k,v)=>`<span>${k}<b>${v}</b></span>`
 const stats=(...pairs)=>`<div class="pf-stats">${pairs.map(([k,v])=>stat(k,v)).join('')}</div>`
 add('role','身份 · 赤松景久',modal('身份',art('','赤松景久','奉　行',141)+stats(['天守阁','Lv.8'],['已开放街区','10 / 11'])+nav('个人档案','fan')+nav('天守阁装扮','city')+nav('防护罩','hero-armor')))
 const power=[['基础',10,'hero-sword'],['奉行武艺',175,'hero-blade'],['天守阁',200,'city'],['武家屋敷',184,'building-1'],['领地',152,'world'],['家臣和足轻',50,'hero'],['分馆',80,'building-10'],['练兵与同盟',35,'alliance']]
 add('power','战力 · 组成明细',modal('战力',art('fight',power.reduce((n,r)=>n+r[1],0),'总战力')+power.map(([t,v,i])=>row(t,v,i)).join('')))
 const members=[[170,'关口绫'],[142,'玄次'],[153,'山冈甚六'],[138,'重信'],[139,'大场源藏']]
 add('pact','同盟 · 盟约堂',modal('同盟',art('night','盟约堂','Lv.2')+section('同盟成员')+members.map(([n,t])=>row(t,'战力 +8',n)).join('')+actions(['同盟科技'],['前往盟约堂','red'])))
 add('tech','同盟科技 · 军备捐献',modal('同盟科技',art('fight','同盟军备','Lv.1')+stats(['全军战力','+5'],['今日可捐献','26 / 30'])+row('下一级','1 / 3')+`<div class="pf-bar">${bar(.3333)}</div>`+row('每次捐献',`${img('wood',26)}10　${img('coin',26)}10`)+center('捐献')))
 add('tech_gate','同盟科技 · 街区未收复',modal('同盟科技',art('fight','盟约堂','未收复')+row('盟约堂','第 4 街区','alliance')+center('前往街区')),'tech')
 const saved='12月24日 21:00 · 38 / 180'
 const shortcuts=[['查看任务列表','daily'],['继续','fan'],['去门口看看','city'],['回看第一人称小游戏','hero-slips'],['回看米铺追捕','food'],['回看街头突袭','sword'],['开关声音','hero-drum'],['查看分馆','building-10']]
 add('avatar','赤松奉行所 · 档案与存档',modal('赤松奉行所',art('night','审理黑田佐助案','主线进度　38 / 180',141)+`<div class="pf-brief">核对悬赏画像和铅弹，审理黑田佐助一案。</div>`+stats(['已开放街区','1 / 11'],['牢房 · 审讯间','3 · 2'],['步兵训练','2 / 4'])+row('手动存档',saved)+actions(['存档','teal'],['读档'],['从头开始','red'])+`<div class="pf-links">${shortcuts.map(([t,i])=>`<span>${img(i,23)}${t}</span>`).join('')}</div>`+center('切换到演示存档','gold')+`<small class="pf-note">单机版 0.7.0　·　自动保存不会覆盖手动存档</small>`))
 for(const [key,title,label,warning] of [['confirm','读取存档','确认读档','读取这份主线存档？<br>此后的进度和战斗养成将丢失。'],['save','覆盖存档','确认覆盖','用当前进度覆盖这份主线手动存档？<br>覆盖后无法撤销。'],['reset','从头开始','确认从头开始','主线将从米铺追捕重新开始。<br>当前主线进度和战斗养成将重置。<br>手动存档和演示进度会保留。']]){
  const reset=key==='reset'
  add(key,'存档确认 · '+title,modal(title,`<div class="pf-scenery b-cover ${reset?'farm':'night'}"></div>`+(reset?'':row('手动存档',saved)+row('存档任务','审理黑田佐助案'))+`<div class="pf-warning">${warning}</div>`+actions(['取消'],[label,'red'])),'profile_confirm'.slice(8))
 }
 const cases=['悬赏卷','火铳验痕录','收押','冲洗泥污','核对悬赏令','比对劫案弹痕','关口绫试骑射','查验案卷','拓取指痕','官银劫案画像','比对庄门指纹']
 const pictures=['writ','report','cuffs','wash','aya','marks','range','scroll','dust','wolf','prints']
 add('exercises','亲手查验 · 回看目录',modal('亲手查验',`<small class="pf-note">回看不会推进任务或发放报酬。</small><div class="pf-casegrid">${cases.map((t,i)=>`<div style="background-image:url('story-assets/${pictures[i]}.jpg')"><span>${t}</span></div>`).join('')}</div>`+center('返回','dark')))
 const log=['奉行所的守卫开始轮班了。','骑马营物资可以收取了。','天守阁升到三级。','收取铁砂 1,000。','金山井助已到铁山当值。','铁山修复完成。','关口绫加入赤松奉行所。']
 const inbox=list=>head('邮件')+`<div class="pf-inbox b-cover night"></div>`+(list.length?`<div class="pf-letters">${list.map((t,i)=>`<section>${img('mail',40)}<div><b>${i===0?'<em>最新</em>':''}奉行所来信</b><p>${t}</p></div></section>`).join('')}</div>`:`<div class="pf-empty">${img('mail',78)}<h2>暂无邮件</h2></div>`)
 add('mail','奉行所来信 · 收件箱',inbox(log))
 add('empty','奉行所来信 · 暂无邮件',inbox([]),'mail')
 return output
}

