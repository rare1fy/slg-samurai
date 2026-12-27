
// Original samurai art direction. The plates use the project's own scene actors and cameras.
export function story(U){
const out=[]
let group='剧情与审案'
const {img,icon,crest,btn,item,bar,close}=U
const add=(id,name,plate,html,covers=[])=>out.push({id,name,group,covers,html:`<div class="st-wrap">${plate?`<img class="st-plate" src="story-assets/${plate}.jpg"><div class="st-gel"></div>`:''}${html}</div>`})
const at=(x,y,html,css='')=>`<div class="st-abs" style="left:${x}px;top:${y}px;${css}">${html}</div>`
const pic=(n,css='',cl='')=>`<img class="${cl}" src="../../art/edo-cast/busts/${n}.webp" style="${css}">`
const dim='<div class="st-dim"></div>'
const skip=(text='快进')=>`<div class="st-skip"><span>${text}</span></div>`
const action=t=>`<div class="st-action">${crest(22)}${t}</div>`
const title=t=>action(t)+skip()
const hint=t=>`<div class="st-prompt"><span>${t}</span></div>`
const focus=(x,y,d=46,hand=true)=>`<i class="st-focus" style="top:${y}px;left:${x}px;width:${d}px;height:${d}px"></i>${hand?finger(x,y):''}`
const finger=(x,y)=>`<img class="st-hand" style="left:${x}px;top:${y}px" src="../../ui/assets/hand.webp">`
const count=(k,progress)=>`<div class="st-count">${icon(k,18)}${progress}</div>`
const banner=(i,t)=>`<div class="st-banner">${img(i,42)}${t}</div>`
const say=(x,y,text,d=0)=>`<div class="st-bubble ${text==='…'?'st-ellipsis':''}" style="left:${x}px;top:${y}px;--d:${d}deg"><span>${text}</span></div>`
const bang=(x,y,text,s=42,r=-12)=>`<div class="st-fx" style="left:${x}px;top:${y}px;--s:${s}px;--r:${r}deg"><span>${text}</span></div>`
const comic='<div class="st-comic"></div>'
const line=(n,who,t,rt=false)=>`<div class="${rt?'st-rt':''}">${pic(n,'','st-portrait')}<div class="st-dialog"><div class="st-badge st-name">${who}</div>${t}</div></div>`
const stamp=t=>`<span class="st-stamp">${t}</span>`
const divider=t=>`<div class="st-divider">${t}</div>`
const tick=(on=true)=>`<i class="st-tick ${on?'':'st-off'}">${on?'✓':'!'}</i>`
const reward=(rows,size=51)=>rows.map(([i,q,c])=>item(i,q,c||'gold',size)).join('')
const marker=(x,y,k,v='')=>`<div class="st-marker" style="left:${x}px;top:${y}px">${img(k,44)}${v?`<b>${v}</b>`:''}</div>`
const loading=(k,t,v)=>`<div class="st-loading">${img(k,42)}<div><b>${t}</b>${bar(v,'teal')}</div></div>`
const chapter=won=>{
 const goals=won?['重信入队','守住稻田','审问刀疤','招募关口绫']:['升级天守阁','扩建奉行所','听取急报','保卫奉行所']
 const cast=won?[170,138,141]:[155,162,173]
 const prizes=won?[['gem',5,'purple'],['coin',500,'gold'],['wood',300,'green'],['food',300,'green']]:[['gem',75],['wood','2,000','blue'],['food','2,000','blue'],['iron','2,000','blue']]
 return dim+`<div class="st-cartouche"><div class="st-cast">${cast.map(n=>pic(n)).join('')}</div><div class="st-rollTitle">${crest(21)}${won?'得力干将':'围剿赤鬼众'}${crest(21)}</div><div class="st-roll">${divider(won?'本章已完成':'新章目标')}<div class="st-rewards">${reward(prizes,54)}</div><div class="st-checklist">${goals.map(t=>`<div>${tick(won)}<b>${t}</b>${won?'<small>已完成</small>':''}</div>`).join('')}</div>${btn(won?'领取奖励':'知道了')}</div></div>`
}
add('ronin_entry','荒木甚内 · 交犯','arrival',title('赏金浪人')+say(200,233,'来人，交犯！',-4)+bang(103,374,'哒',38))
add('case_writ','悬赏卷 · 点卷查人','writ',action('悬赏卷')+`<div class="st-writ">${stamp('御用')}<b>悬 赏 卷</b>${crest(35)}</div>`+hint('点开<strong>悬赏卷</strong>')+focus(248,362,42))
add('case_portrait','悬赏令 · 点画像提审','writ',dim+action('悬赏卷')+`<div class="st-poster">${crest(29)}<strong>悬　赏　令</strong><div>${pic(171)}</div><b>黑田佐助</b>${stamp('缉')}</div>`+hint('点画像<strong>提审</strong>')+finger(257,444))
add('case_mask','提审 · 按住嫌犯','aya',action('核对悬赏令')+hint('<strong>按住</strong>蒙头的嫌犯')+focus(207,399,79))
const face=n=>`<div class="st-track ${n?'st-paper':''}">${pic(171)}<svg viewBox="0 0 396 405" fill="none"><path d="M205 140l22-17m-15 6 4 6m2-10 4 6" stroke="#91301b" stroke-width="2.5"/><path d="M60 286l-3 6m15-3-3 6m14-1-4 6m15-1-5 6m15 1-5 6m13 2-5 6" stroke="#ffdd98" stroke-width="3"/></svg>${at(183,96,tick())}${n?focus(84,270,56):''}</div>`
add('case_likeness','核验 · 刀疤与肩缝','aya',dim+face(0)+face(1)+action('比对画像')+count('search','1 <small>/ 2</small>')+at(340,381,stamp('悬赏令'))+hint('点画像上的<strong>肩头缝线</strong>'))
const grooves='<svg viewBox="0 0 112 110" fill="none" stroke="#593b27" stroke-width="3"><path d="M17 3l10 19-5 13 9 23-8 11 8 34M39 3l8 19-5 13 9 23-8 11 8 34M66 3l8 19-5 13 9 23-8 11 8 34M83 3l9 19-5 13 9 23-8 11 8 34"/></svg>'
add('case_report','验痕录 · 上推对准','report',action('火铳验痕录')+`<div class="st-file">${crest(25)}<small>赤松奉行所</small><strong>劫 案 证 物</strong>${grooves}${stamp('封')}</div><div class="st-file st-print"><strong>火 铳 验 痕 录</strong>${grooves}<b>黑田佐助　所持火铳</b></div>`+at(182,329,'<i class="st-up"></i>')+focus(207,531,49)+hint('<strong>向上推</strong>，对准弹痕'))
add('case_marks','弹痕 · 转动铅弹','marks',action('比对劫案弹痕')+at(26,189,'<b class="st-piece">样弹</b>')+at(26,461,'<b class="st-piece">物证</b>')+at(113,485,'<div class="st-swipe"><i></i><b></b></div>')+focus(210,486,49)+hint('左右转动下方铅弹，<strong>对齐三道划痕</strong>'))
add('case_cuffs','定罪 · 押入重牢','cuffs',action('收押')+hint('点<strong>朱印</strong>，押入牢中')+focus(267,607,47))
add('mine_board','章赏 · 得力干将','minetasks',chapter(true)+finger(266,635),['mine_board'])

const first=out[0]
first.name='荒木甚内 · 押犯登场'
first.html=first.html.replace(/<div class="st-action">.*/,title('赏金浪人')+say(212,221,'来人，交犯！',-4)+line(137,'荒木甚内','麻利点出来交接，老子没工夫在这儿磨叽！')+'</div>')
add('post','招贤榜 · 马场之约','notice',title('招贤榜')+say(342,235,'马场见！',-4)+line(170,'关口绫','半炷香后，城外驯马场见！',true))
add('range','关口绫 · 马上试射','range',title('马上试射')+comic+bang(118,278,'咻',46)+hint('第一箭，<strong>正中红心！</strong>'))
add('pledge','骑射侍大将 · 关口绫','recruit',dim+`<div class="st-aya">${pic(170)}<div><small>骑射　·　侍大将</small><b>关口绫</b>${stamp('招贤')}<section>${['疾矢','连射','护送'].map((t,i)=>`<span>${img(['hero-bow','hero-horse','hero-armor'][i],54)}${t}</span>`).join('')}</section>${btn('招　募')}</div></div>`+finger(249,605),['mine_pledge'])
add('mine_cut','章节转场 · 赤鬼众密议','defense',`<div class="st-cut"><i></i>${crest(50)}<strong>赤鬼众密议</strong>${stamp('赤松町')}</div>`,['mine_cut'])
add('mine_dialog','重牢 · 立绘与场内气泡','minejail',skip()+say(353,259,'…')+line(133,'朝仓义胤','可恶！你们竟敢动我？！',true),['mine_dialog','mine_skip'])
add('mine_cart','囚车 · 铁山押解','minecart',skip()+bang(293,444,'辘',34)+bang(230,477,'辘',24),['mine_skip'])
add('mine_field','铁山 · 驱逐山匪','minebattle',banner('sword','保卫铁山')+marker(205,290,'sword')+finger(229,260),['mine_field'])
add('mine_repair','铁山 · 修复矿井','minewreck',banner('build','修复铁山')+marker(209,329,'build'),['mine_field'])
add('mine_time','铁山 · 施工进度','minebuild',banner('build','修复铁山')+loading('build','00:00:03',.49),['mine_field'])
add('mine_iron','铁山 · 铁砂入库','mineloot',banner('iron','收取铁砂')+marker(209,287,'iron','1,000')+finger(228,243),['mine_field'])
const top=`<div class="st-top">${pic(141)}${[['food','9,000'],['wood','3,000'],['iron','1,000'],['coin','960']].map(([k,v])=>`<b>${img(k,26)}${v}</b>`).join('')}</div>`
const city=`<div class="st-city">${img('city',58)}<b>主城</b></div>`
const badge=`<div class="st-sweep">${[155,162,173].map(n=>pic(n)).join('')}<b>23:58:18</b></div>`
add('mine_desk','案房 · 柜台招工','minedesk',top+badge+at(30,287,`<div class="st-badge">${icon('ronin',21)}招工</div>`)+hint('拖动行走，站进<strong>柜台前的方框</strong>'),['mine_desk'])
add('mine_return','奉行所 · 返回主城','minetown',top+badge+city+finger(314,626),['mine_return'])
add('mine_hall','案房 · 路标与主城入口','minetown',top+badge+city+at(162,78,`<div class="st-badge">案房</div>`)+banner('story','返回主城'),['home_hall','home_return'])
const tiny=(k,t)=>`<div class="st-side">${img(k,42)}<b>${t}</b></div>`
add('prison','奉行所 · 轮值与评星','',`<img src="prison.png" class="st-plate"><div class="st-gel"></div>`+top+city+at(9,111,tiny('hero-slips','轮值')+tiny('chest','收益')+tiny('star','评星'))+at(340,142,tiny('daily','奉行令'))+banner('story','招募一名职人'),['home_prison'])
add('defense','赤松保卫战 · 乡亲齐上阵','defense',title('赤松保卫战')+comic+'<div class="st-rally">'+say(262,343,'往外推！',-3)+'</div>')
add('escort','押送少主 · 护车过桥','escort',title('押送少主')+say(249,266,'…')+'<div class="st-bridge">'+line(170,'关口绫','那条河边，我小时候常去钓鱼。',true)+'</div>')
add('fire','火场 · 抬开断梁','fire',action('火场救援')+bang(303,260,'咚',35)+focus(213,404,56)+hint('<strong>抬开断梁</strong>，救出山冈甚六'))
add('wash','提审 · 冲洗泥污','wash',action('冲洗泥污')+focus(180,307,48)+hint('按住拖动，<strong>冲掉弥七身上的泥</strong>'))
add('wolf','官银劫案 · 查找证物','wolf',action('官银劫案画像')+count('search','0 <small>/ 2</small>')+focus(212,193,54)+hint('对照画像，点出本人身上的<strong>两处特征</strong>'))
add('scroll','劫案 · 推开密鉴卷','scroll',action('查验案卷')+at(181,360,'<i class="st-up"></i>')+focus(204,463,52)+hint('按住卷轴，<strong>向上推开</strong>'))
add('dust','拓印 · 顺着红点划过','dust',action('拓取指痕')+count('search','0 <small>/ 4</small>')+hint('在右边的指印上划过<strong>四处红点</strong>'))
add('prints','庄门 · 比对指纹','prints',action('比对庄门指纹')+at(182,357,'<i class="st-up"></i>')+finger(207,499)+hint('把相同的<strong>朱印</strong>移到墨印上'))
group='战报与礼赏'
const ceremony=(id,name,bg,title,art,html,screen,footer='',cls='')=>add(id,name,bg,dim+`<section class="st-cer ${cls}"><div class="st-emblem">${img(art,135)}</div><h1>${title}</h1><div class="st-cerbody">${html}</div><footer>${footer||'轻触空白处继续'}</footer></section>`,[screen])
const prizes=(list)=>`<div class="st-rewards">${reward(list,58)}</div>`
const pays=[['gem',5,'purple'],['coin',500],['wood',300,'green'],['food',300,'green']]
const rows=a=>`<div class="st-res">${a.map(([t,b,c])=>`<section><span>${t}</span>${b?`<em>${b}</em><b>→</b>`:''}<strong>${c}</strong></section>`).join('')}</div>`
ceremony('rewards','得力干将 · 章赏入库','minetasks','恭喜获得','ceremony-chest',prizes(pays),'ceremony_reward')
ceremony('welcome','上任礼物 · 贺礼','minetasks','上任礼物','gift',prizes([['coin',300],['gem',10,'purple']]),'ceremony_reward',btn('返回','dark')+btn('收下贺礼'))
ceremony('festival','丰收祭 · 消耗与奖励','minetasks','丰收祭','food',prizes([['coin',120],['herb',5,'green']])+divider('消耗稻米 20'),'ceremony_reward',btn('返回','dark')+btn('举办祭典'))
ceremony('built','营造回执 · 升级','mineloot','升级成功','ceremony-built',divider('铁山')+rows([['建筑等级','2','3'],['每小时产量','600','900'],['仓储上限','6,000','9,000']]),'ceremony_built')
ceremony('hire','招工 · 矿师入职','minedesk','矿师入职','hero-slips',`<div class="st-worker">${pic(117)}<b>金山井助</b><span>铁山　·　矿师</span></div>`,'ceremony_hire',btn('确定'))
const winprizes=prizes([['coin',550],['star','1,200','purple'],['food','1,500','green'],['wood','1,500','green']])
const stats=taken=>`<div class="st-stats">${(taken?[[138,'重信','2,640',1],[142,'玄次','1,810',.69],[170,'关口绫','680',.26],[153,'山冈甚六','215',.08]]:[[137,'荒木甚内','76,320',1],[138,'重信','18,106',.24],[170,'关口绫','10,550',.14],[142,'玄次','7,907',.1]]).map(([n,t,q,v])=>`<section>${pic(n)}<div><b>${t}<strong>${q}</strong></b>${bar(v,taken?'teal':'gold')}</div></section>`).join('')}</div>`
for(const [id,won,i,body,caption] of [['win',1,0,winprizes,'战利品'],['output',1,1,stats(false),'输出明细'],['damage',0,2,stats(true),'承伤明细'],['failed',0,0,`<div class="st-loss">${[['hero','家臣修行'],['hero-slips','酒屋招募']].map(([k,t])=>`<section>${img(k,46)}<b>${t}</b>${btn('前往')}</section>`).join('')}</div>`,'整备与重试']]){
const k=won?'win':'loss'
ceremony(id,(won?'胜利':'战败')+' · '+caption,'battle',won?'战斗胜利':'战斗失败','ceremony-'+k,`<p>${i===1?'赤松保卫战':'探索第 12 关'}</p>`+U.tabs([won?'战利品':'提升','输出','承伤'],i)+body,'ceremony_'+k,won?'轻触空白处继续':btn('退出','dark')+btn('重试'),won?'':'st-lost')
}
const paid=out.find(s=>s.id==='rewards').html
out.push({id:'preview',group,name:'奖励 · 道具详情',covers:['shared_prize'],html:paid.replace('</footer>',`</footer>`).replace('</section></div>',`</section><div class="st-toolt">${item('gem',5,'purple',52)}<div><b>勾玉</b><p>持有　1,080</p></div></div></div>`)})
add('notice','提示 · 短时反馈','mineloot',top+at(32,299,'<div class="st-toast">铁砂 +1,000　已入库</div>')+banner('iron','收取铁砂'),['shared_notice'])
for(const entry of out)entry.id='b_story_'+entry.id

return out
}


