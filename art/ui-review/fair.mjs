
export function fair(U){
const {img,crest,btn,item,close,bar}=U,out=[]
const add=(id,name,html,k=id)=>out.push({id:'b_fair_'+id,group:'骑马祭与追逃',name,covers:k?['fair_'+k]:[],html:`<section class="fr-page">${html}</section>`})
const plate=id=>`<img class="fr-bg" src="story-assets/${id}.jpg">`
const button=t=>`<div class="fr-btn">${btn(t)}</div>`
const card=(title,body,icon='horse')=>plate('notice')+`<div class="fr-shade"></div><div class="fr-card"><header>${img(icon,40)}<b>${title}</b>${close()}</header>${body}</div>`
const art=(n,big=false)=>`<div class="fr-art ${big?'fr-big':''}" style="background-image:url('story-assets/${['cow','buck','race'][n]}.jpg')"></div>`
const names=['套野牛','驯烈马','绕桶竞速']
const shop=(q=26)=>`<div class="fr-shop">${img('chest',43)}<b>祭典商店</b><span>持有祭券　${q}</span><b>›</b></div>`
const price=(k,q)=>`<div class="fr-ticket">${img(k,25)}<b>${q}</b></div>`
add('main','赤松骑马祭 · 项目总览',card('赤松骑马祭',`<div class="fr-sum"><span>总积分<strong>520</strong></span>${btn('换祭券')}</div><div class="fr-feed">${names.map((t,i)=>`<div class="fr-row">${art(i)}<div><b>${t}</b><span>今日剩余　${[1,2,3][i]} / 3</span></div><i>？</i></div>`).join('')}</div>${shop()}`))
add('preview','挑战预览 · 套野牛',card('套野牛',`<div class="fr-cover">${art(0,true)}<b>套野牛</b></div><article><div class="fr-duo">${btn('赛规','dark')}${btn('今日记录','dark')}</div><h2>三十秒内套中十头牛</h2><p>最高可得 <strong>200</strong> 积分</p><p>今日剩余　1 / 3</p>${button('开始挑战')}</article>`))
for(const log of [false,true]){
const lines=log?['第 1 场　　160 分','第 2 场　　180 分','第 3 场　　尚未参赛']:['三十秒内骑马追上牛群。','瞄准前方的野牛，点按绳套。重新收紧绳圈后才可再抛。','每套中一头得二十分。套中十头得满分二百分。']
add(log?'record':'info',log?'套野牛 · 今日记录':'套野牛 · 赛规',card(log?'套野牛 · 今日记录':'套野牛 · 赛规',`<div class="b-cover farm"></div><article>${lines.map((line,i)=>`<div class="fr-rule"><b>${['一','二','三'][i]}</b><span>${line}</span></div>`).join('')}<small>每项每日三次，协调世界时零点重置。</small>${button(log?'返回比试':'今日记录')}</article>`,'book'),'info')
}
add('cash','祭券 · 积分兑换',card('换祭券',`<div class="b-cover"></div><article><h2>总积分</h2><div class="fr-digits">${[0,0,5,2,0].map(t=>`<b>${t}</b>`).join('')}</div><p>每 10 积分换 1 张祭券，余分保留</p>${button('领 52 张')}</article>${shop()}`,'hero-slips'))
const goods=[['hero-slips','家臣招募券',100],['book','兵法抄本',1],['clock','营造加速',2],['star','修行经验箱',10],['wood','木材补给箱',5],['food','军粮补给箱',5],['iron','铁料补给箱',5]]
const inventory=pick=>`<div class="fr-hold">${price('hero-slips','祭券　78　＋')}</div><div class="fr-grid">${goods.map(([k,t,v],i)=>`<div class="${pick===i?'fr-selected':''}">${img(k,45)}<b>${t}</b><span>${v} 祭券</span></div>`).join('')}</div>`
add('shop','祭典商店 · 全部商品',card('祭典商店',inventory(-1),'chest'))
add('quantity','祭典商店 · 调整兑换量',card('祭典商店',inventory(1)+`<div class="fr-sale"><div>${item('book',3,'purple',53)}<span><b>兵法抄本</b><br>技能书 +1</span><strong>× 3</strong></div><div><i>−</i>${bar(.039)}<i>＋</i></div>${button('3 祭券　兑换')}</div>`,'chest'),'shop')
add('gift','兑换回执 · 发放到账',card('恭喜获得',`<article>${item('book',3,'purple',90)}<h2>兵法抄本 × 3</h2><p>技能书 +3</p><small>轻触空白处返回</small></article>`,'ceremony-chest'))
add('result','本场积分 · 套中八头',card('挑战结束',`<div class="fr-cover">${art(0,true)}<b>套中 8 头</b></div><article><p>本场积分</p><strong class="fr-score">160</strong><div class="fr-duo">${btn('再来一次','dark')}${btn('确定')}</div></article>`))
const race=(id,clock,score,hint,action)=>plate(id)+`<div class="fr-fade"></div>${id==='chase'?'':'<div class="fr-pause">Ⅱ</div>'}<div class="fr-time">${img('clock',28)}00:${clock}</div><div class="fr-side">${score}</div><div class="fr-control"><p>${hint}</p>${action}</div>`
const rope=`<div class="fr-loop"><svg width="85" height="85" viewBox="0 0 100 100"><path d="M33 65 C-8 42 72 -8 78 30 S36 81 33 65 C27 54 49 49 43 68 Q40 80 70 83" fill="none" stroke="#ffe4a1" stroke-width="7" stroke-linecap="round"/></svg></div>`
add('chase','暴动追逃 · 抛绳追缉',race('chase',28,'擒获 0','靠近逃犯时抛绳',rope),'')
add('cow','套野牛 · 抛绳',race('cow',29,'套中 0','靠近牛犊时抛绳',rope),'')
const buck=race('buck',19,'稳坐 1 秒','跟着指针收缰，让它停在绿格内','<div class="fr-meter"><i></i></div>'+button('收　缰'))
add('buck','驯烈马 · 收缰',buck,'')
add('race','绕桶竞速 · 引马',race('race',59,'0 / 5 桶','按住场地引马，依次通过金圈',''),'')
add('pause','驯烈马 · 暂停',buck+`<div class="fr-stop"><h1>歇马</h1>${button('继续')}${btn('结束本场','dark')}</div>`,'')
return out
}

