import {combat,battle,mainGrowth} from './growth-plugin.mjs'
// Injected into the original battle module so both entrances share its roster,
// cast, costs, lesson rules and save slot. Browsing must never redeploy a unit.
function gallery21(r, o, initial, persist, back, home) {
  const root = document.createElement('div')
  const owned = Growth.team(r,available(o.stage),o.stage)
  if (home && !owned.includes(0)) owned.push(0)
  const members = home ? heroes.map((_, i) => i) : [...new Set([0, ...owned])]
  const name = h => cast.get(String(characterIds[h.role === 'genji' ? 'gang' : h.role]))?.fullName || h.name
  const formation = h => h.front ? '前阵' : '后阵'
  const tags = ['属性','星级','技能','觉醒']
  let id = initial, tab = home?.jump?.[1]||0, selected = home?.jump?.[2]||0, filter = 0, overlay = '', completed = false
  const icon = key => '<i class="x-icon" style="background-image:var(--edo-icon-' + key + ')"></i>'
  const nav = (key, label, style, disabled = false, content = '') =>
    '<button type="button" data-battle="' + key + '" class="' + style + '" aria-label="' + label + '" ' +
    (disabled ? 'disabled' : '') + '>' + content + '</button>'
  const tabs = (key, labels, current, disabled = false) =>
    '<div class="x-tabs">' + labels.map((text, i) =>
      '<button type="button" class="x-tab" data-battle="' + key + '-' + i + '" aria-pressed="' +
      (current === i) + '" ' + (disabled ? 'disabled' : '') + '>' + text + '</button>').join('') + '</div>'
  const resources = () => '<div class="x-funds">' + icon('quest') + '经验 ' + r.experience +
    icon('slips') + '技能书 ' + r.books + '</div>'
  const lines = (data, preview) => '<div class="x-lines">' + data.map(([k,v,n]) =>
    '<div><span>' + k + '</span><b>' + v + '</b>' +
    (preview ? '<i>→</i><strong>' + n + '</strong>' : '<strong>' + (n ?? '') + '</strong>') + '</div>').join('') + '</div>'
  const group = h => h.front ? 1 : h.role === 'elder' ? 3 : 2
  function list() {
    const strength = i => Growth.rating(stats(r,i,o.force))
    const priority=i=>owned.includes(i)?1:r.pieces[i]>=Growth.unitCost?2:0
    members.sort((a,b) => priority(b)-priority(a) ||
      r.stars[b]-r.stars[a] || r.steps[b]-r.steps[a] || strength(b)-strength(a) || a-b)
    const cards = members.filter(i => !filter || group(heroes[i]) === filter)
    root.className = 'h21 x-list'
    root.innerHTML = '<div class="x-head"><button type="button" data-act="关" class="x-back" aria-label="返回"></button>' +
      '<h3>英雄</h3></div>' + tabs('filter',['全部','前卫','远攻','医治'],filter) +
      '<div class="x-grid">' + cards.map(i => {
        const h = heroes[i]
        const joined = owned.includes(i)
        return nav('choose-' + i,name(h),'x-portrait' + (joined ? '' : ' x-reserve'),false,
          '<img src="' + battlePortrait(h.role) + '" alt="" draggable="false">' +
          '<u class="x-grade '+Growth.rarity[i]+'">'+Growth.rarity[i]+'</u>'+
          (joined ? '<em>Lv.' + r.levels[i] + '</em>' : '') + '<b>' + name(h) + '</b><span>' +
          (joined ? starRow(i) : priority(i)===2?'可招募':r.pieces[i]+' / '+Growth.unitCost) + '</span>')
      }).join('') + '</div>' + resources() +
      '<div class="x-arts"><span>奉行武艺　' + home.rank + ' 段</span><span>全军战力　' + o.force + '</span></div>' +
      '<div class="x-orders">' + button('practice',icon('sword') + '修习武艺','x-action') +
      '<button type="button" class="x-action x-blue" data-act="编队">' + icon('horse') + '整备队伍</button></div>'
  }
  function starRow(i) {
    const whole=r.stars[i],step=r.steps[i],slot=whole%5
    return '<span class="x-stars" aria-label="'+whole+'星'+step+'阶">'+Array.from({length:5},(_,j)=>{
      const bg=j<whole-5?'red':j<whole?'gold':'empty'
      const progress=j===slot&&whole<10?step*20:0
      return '<i class="'+bg+'">'+(progress?'<i class="'+(whole>=5?'red':'gold')+'" style="clip-path:inset(0 '+(100-progress)+'% 0 0)"></i>':'')+'</i>'
    }).join('')+'</span>'
  }
  function numbers(data,force=o.force){
    const props=stats(data,id,force)
    return [props.hp,props.attack,Growth.rating(props),props.defense,Math.round(props.resist*100)+'%']
  }
  function source(){
    const copy=(levels,stars,steps,awake,skills)=>({...r,levels,stars,steps,awake,skills})
    const zero=r.levels.map(()=>0),one=zero.map(()=>1),basic=r.skills.map(row=>row.map(()=>1))
    const totals=[numbers(copy(one,one,zero,zero,basic),0),numbers(copy(r.levels,one,zero,zero,basic),0),
      numbers(copy(r.levels,r.stars,r.steps,zero,basic),0),numbers(copy(r.levels,r.stars,r.steps,zero,r.skills),0),
      numbers(r,0),numbers(r)]
    const values=[...totals,totals[5]].map((row,i)=>'<div><span>'+
      ['基础','等级','星级','技能','觉醒','军势','合计'][i]+'</span>'+
      [0,1,3,2].map(k=>'<b>'+(i>0&&i<6?'+'+(row[k]-totals[i-1][k]):row[k])+'</b>').join('')+'</div>')
    return '<div class="x-source"><div><span>来源</span><b>体力</b><b>攻击</b><b>防御</b><b>战力</b></div>'+values.join('')+'</div>'
  }
  const atCap=()=>r.stars[id]===10
  const reserve=()=>!owned.includes(id)
  const recruitButton=()=>button(r.pieces[id]>=Growth.unitCost?'recruit':'pieces',
    '招募　'+r.pieces[id]+' / '+Growth.unitCost,'x-action',!home)
  function attributes(guide,level,current){
    const full=level>=Growth.levelCap,target=full?level:guide?.level||level+1
    const copy={...r,levels:r.levels.slice()}
    copy.levels[id]=target
    const after=numbers(copy),need=guide?.tuition||cost(level),away=reserve()
    const lacking=!guide&&need>r.experience
    const label=full?'等级已满':guide?'升至 '+guide.level+' 级':'升级'
    const detail=away?(home?'专属碎片':'本战留守'):full?'修行圆满':completed?'可返回布阵':
      guide?.subsidy?'奉行所补足 '+guide.subsidy+' 经验':'经验 '+r.experience+' / '+need
    return '<div class="x-status"><b>等级　'+level+' / '+Growth.levelCap+'</b>'+starRow(id)+'</div>'+
      lines(['体力','攻击','战力'].map((k,i)=>[k,current[i],after[i]]),!full&&!away)+
      '<div class="x-orders"><span class="x-cost'+(lacking&&!away&&!full?' x-short':'')+'">'+icon('quest')+detail+'</span>'+
      (completed?button('back','返回布阵','x-action'):away?recruitButton():
        button(lacking&&!full?'xp':'level',label,'x-action'+(guide?' bt-prompt':''),full))+'</div>'
  }
  function medals(){
    const whole=r.stars[id],steps=r.steps[id]
    return '<div class="x-status x-ranks"><b>'+whole+' 星</b>'+starRow(id)+
      (atCap()?'<b>已满星</b>':'<div class="x-steps">'+[1,2,3,4,5].map(n=>'<i class="'+(n<=steps?'lit':'')+'"></i>').join('')+'</div><b>'+steps+'/5 阶</b>')+'</div>'
  }
  const skillIcon=j=>j?['','sword','armor','herb','drum'][j]:['bow','sword','herb','bow','blade','drum'][id]
  const skillName=j=>j?Growth.passive[j]:heroes[id].skill
  function slots21(side){
    return Array.from({length:Growth.count(id)},(_,j)=>{
      const s=Growth.skill(r,id,j)
      const locked=s.locked||reserve()
      return nav('ability-'+j,skillName(j),'x-slot slot-'+j+(side&&j===selected?' chosen':'')+(s.ready&&!reserve()?' ready':'')+(locked?' sealed':''),false,
        icon(skillIcon(j))+(locked?icon('lock'):'')+'<small>'+(locked?'Lv.'+s.needLv:'Lv.'+s.lv)+'</small>')
    }).join('')
  }
  function star(current){
    const {q,owned:own,used,extra,need,wild,can}=Growth.supply(r,id)
    const after=numbers(Growth.preview(r,id,'star'))
    const order=(mix,label,sub,short)=>button(mix?'mixed':'star','<span>'+label+'</span><small class="'+(short?'x-short':'')+'">'+sub+'</small>','x-action x-paid '+(mix?'x-blue':'x-honey'))
    const action=reserve()?recruitButton():atCap()?button('hall','名人堂','x-action x-blue')+button('statue','阵营雕像','x-action x-honey'):
      order(true,'通用升星','专属 '+own+'/'+used+'　通用 '+wild+'/'+extra,!can)+order(false,'升星','专属碎片 '+own+' / '+need,extra>0)
    return medals()+lines(['攻击','体力','防御'].map((k,j)=>{const a=[1,0,3][j];return [k,current[a],after[a]]}),!atCap()&&!reserve())+
      '<div class="x-inline">'+slots21(false)+'</div><div class="x-orders">'+action+'</div>'
  }
  function skill(h){
    const s=Growth.skill(r,id,selected),full=s.lv===s.max
    const gates=Growth.bonusAt[selected]
    let order,desc
    if(reserve()||s.locked){
      const to=r.stars[id]<s.needStar?1:0
      desc='英雄达到 '+s.needLv+' 级'+(s.needStar?' 且达到 '+s.needStar+' 星':'')+' 时解锁'
      order=reserve()?recruitButton():button('tab-'+to,'前往'+(to?'升星':'升级'),'x-action')
    }else{
      desc=(selected?'战斗中'+Growth.skillType[selected]+'提升':h.description+(id===2?' 治疗效果':' 战技威力'))+' <b>'+s.effect+'%</b>'+
        (full?'':' <strong>→ '+(s.effect+s.step)+'%</strong>')
      order=full?button('learn',selected===4?'固定 1 级':'技能已满级','x-action',true):
        r.stars[id]<s.gate?button('tab-1','需 '+s.gate+' 星 · 前往','x-action'):button(r.books<s.books?'books':'learn','升级','x-action')
      if(!full)order='<span class="x-cost'+(r.books<s.books?' x-short':'')+'">'+icon('slips')+'技能书 '+r.books+' / '+s.books+'</span>'+order
    }
    return '<div class="x-status"><b>'+skillName(selected)+'　'+(s.locked?'未解锁':'Lv.'+s.lv+' / '+s.max)+'</b><span>'+
      (selected?'被动 · '+Growth.skillType[selected]:'自动 · '+(id===2?'治疗':'伤害'))+'</span></div><div class="x-effect">'+desc+'</div>'+
      '<div class="x-bonuses">'+gates.map((n,k)=>button('bonus-'+k,'★ '+n+' 星','x-bonus'+(s.bonuses>k&&!s.locked?' lit':''))).join('')+'</div>'+
      '<div class="x-orders">'+order+'</div>'
  }
  function awake(current){
    const full=r.awake[id]===Growth.capAwake,need=Growth.wakeCost(r,id),own=r.awakePieces[id]
    const after=numbers(Growth.preview(r,id,'awake'))
    return '<div class="x-status"><b>觉醒　'+r.awake[id]+' / '+Growth.capAwake+'</b><span>技能上限 40 级</span></div>'+
      lines(['攻击','体力','防御','减伤'].map((k,j)=>{const a=[1,0,3,4][j];return [k,current[a],after[a]]}),!full)+
      '<div class="x-orders"><span class="x-cost">'+icon('stamp')+(full?'觉醒圆满':'觉醒碎片 '+own+' / '+need)+'</span>'+
      (reserve()?recruitButton():!atCap()?button('tab-1','需 10 星 · 前往','x-action'):button(own<need?'awakePieces':'awaken',full?'觉醒圆满':r.awake[id]?'升级':'觉醒','x-action',full))+'</div>'
  }
  function popup(){
    if(!overlay)return ''
    if(overlay==='source')return pop('属性来源',source())
    const text=t=>'<div class="x-description">'+t+'</div>'
    if(overlay.startsWith('bonus')){
      const k=Number(overlay.slice(5)),n=Growth.bonusAt[selected][k]
      const active=Growth.skill(r,id,selected).bonuses>k&&!Growth.skill(r,id,selected).locked&&!reserve()
      return pop(skillName(selected)+' · '+n+' 星',text((active?'已生效':'解锁技能且达到 '+n+' 星后生效')+'<br>'+Growth.skillType[selected]+'效果 +'+[5,3,4,4,3][selected]+'%'))
    }
    if(overlay==='hall'||overlay==='statue'){
      const hall=overlay==='hall',roster=members.filter(i=>owned.includes(i)&&(hall?r.stars[i]===10:group(heroes[i])===group(heroes[id])))
      return pop(hall?'名人堂':'阵营雕像',text(hall?'十星英雄':formation(heroes[id])+' · '+offices[heroes[id].role])+
        roster.map(i=>nav('choose-'+i,name(heroes[i]),'x-record',false,name(heroes[i])+starRow(i))).join(''))
    }
    const {q,owned:own,extra,wild,need}=Growth.supply(r,id)
    const titles={pieces:'专属碎片',mixed:'通用碎片',books:'技能书',awakePieces:'觉醒碎片',xp:'修行经验'}
    const miss={pieces:name(heroes[id])+'　'+own+' / '+(reserve()?Growth.unitCost:need),mixed:q+' 通用　'+wild+' / '+extra,
      books:r.books+' / '+Growth.skill(r,id,selected).books,awakePieces:r.awakePieces[id]+' / '+Growth.wakeCost(r,id),xp:r.experience+' / '+cost(r.levels[id])}
    return pop(titles[overlay]+'来源',text(miss[overlay])+
      (home?text('武场演习胜利可得<br>'+name(heroes[id])+'专属碎片 × 30　'+q+' 通用 × 10<br>技能书 × 1200　经验 × 1200'+(q==='UR'?'<br>觉醒碎片 × 10':''))+
        '<button type="button" class="x-action" data-act="演习-'+id+'-'+tab+'-'+selected+'">前往武场</button>':
        text('在战斗中获胜，或从城内英雄名册进入武场演习。')+button('back','返回布阵','x-action')))
  }
  function pop(title,content) {
    return '<div class="x-dim"><div class="x-pop" role="dialog" aria-modal="true" aria-label="' + title +
      '"><h4>' + title + '</h4>' + content + button('dismiss','返回','x-action x-blue') + '</div></div>'
  }
  function draw() {
    if (id < 0) {
      list()
      if (overlay === 'practice') root.insertAdjacentHTML('beforeend',pop('奉行武艺',
        '<div class="x-description">当前 ' + home.rank + ' 段　' + (home.train ? '修习后战力 +35' : '已满级') + '</div>' +
        (home.train ? '<button type="button" class="x-action" data-act="修习" ' + (home.train.disabled?'disabled':'') +
          '>修习　' + home.train.textContent + '</button>' : '')))
    } else {
      const guide=lesson(r,o),level=r.levels[id],h=heroes[id],q=Growth.rarity[id]
      const now=numbers(r),index=members.indexOf(id)
      if(q!=='UR'&&tab===3)tab=0
      selected=Math.min(selected,Growth.count(id)-1)
      const body=[()=>attributes(guide,level,now),()=>star(now),()=>skill(h),()=>awake(now)][tab]()
      root.className='h21 bt-gallery page-'+tab
      root.innerHTML='<div class="x-stage"><div class="x-head">'+
        nav('back',home?'返回名册':'返回布阵','x-back',!!guide)+'<h3>'+name(h)+'</h3>'+
        nav('source','属性来源','x-chart',false,'<i></i><i></i><i></i>')+'</div>'+
        '<div class="x-dots">'+members.map(i=>nav('choose-'+i,name(heroes[i]),'x-dot'+(id===i?' x-here':''),!!guide)).join('')+'</div>'+
        '<img class="bt-standing" draggable="false" alt="'+h.name+'全身立绘">'+
        '<u class="x-grade '+q+'">'+q+'</u>'+
        (tab===2?'<div class="x-flanks">'+slots21(true)+'</div>':'<span class="x-office">'+offices[h.role]+' · '+formation(h)+'</span>')+
        (index>0&&!guide?nav('prev','上一位','x-arrow x-prev'):'')+
        (index<members.length-1&&!guide?nav('next','下一位','x-arrow'):'')+
        '<div class="x-power">'+icon('sword')+'战力　'+now[2]+'</div></div>'+
        '<div class="x-body">'+body+'</div>'+tabs('tab',q==='UR'?tags:tags.slice(0,3),tab,!!guide)+popup()
      root.querySelector('.bt-standing').src = illustrations[h.role]
    }
    if (overlay) for (const node of root.children) if (!node.classList.contains('x-dim')) node.inert = true
  }
  // Only manual, affordable level-ups repeat. Recheck the current cost on
  // every tick. Capture the pointer before replacing the button to prevent
  // a synthesized extra click after a hold, including on touch screens.
  // The HUD opens on pointerup. Ignore its subsequent synthetic click when
  // Chrome retargets that click onto a button in the just-mounted roster.
  let pressed = null
  let stopHold = () => {}
  root.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0) pressed = e.target.closest('button,.x-dim')
    if (!e.isPrimary || e.button !== 0 || lesson(r,o) || completed) return
    const target = e.target.closest('button[data-battle="level"]:enabled')
    if (!target) return
    stopHold()
    const rect = target.getBoundingClientRect()
    const controller = new AbortController()
    const opts = {signal:controller.signal,capture:true}
    const pointer = e.pointerId, member = id
    let timer
    stopHold = () => {
      clearTimeout(timer)
      controller.abort()
      stopHold = () => {}
    }
    const cancel = ev => { if (ev.pointerId === pointer) stopHold() }
    window.addEventListener('pointerup',cancel,opts)
    window.addEventListener('pointercancel',cancel,opts)
    window.addEventListener('pointermove',ev => {
      if (ev.pointerId !== pointer) return
      if (ev.clientX < rect.left || ev.clientX > rect.right ||
          ev.clientY < rect.top || ev.clientY > rect.bottom) stopHold()
    },opts)
    window.addEventListener('blur',stopHold,opts)
    document.addEventListener('visibilitychange',stopHold,opts)
    root.addEventListener('lostpointercapture',ev => {
      if (ev.target === root) cancel(ev)
    },opts)
    function repeat() {
      if (document.hidden || !root.isConnected || overlay || tab !== 0 || id !== member ||
          lesson(r,o) || !owned.includes(id) || r.levels[id] >= Growth.levelCap || r.experience < cost(r.levels[id])) {
        stopHold()
        return
      }
      try { root.setPointerCapture(pointer) } catch { stopHold(); return }
      strengthen(r,id,false)
      persist()
      playCue('upgrade')
      draw()
      if (r.levels[id] < Growth.levelCap && r.experience >= cost(r.levels[id])) timer = setTimeout(repeat,150)
      else stopHold()
    }
    timer = setTimeout(repeat,500)
  })
  root.addEventListener('click',e => {
    stopHold()
    const start = pressed
    pressed = null
    if (e.detail && start !== e.target.closest('button,.x-dim')) { e.stopPropagation(); return }
    const btn = e.target.closest('button[data-battle]')
    const dismiss = e.target.classList.contains('x-dim')
    if (!dismiss && (!btn || btn.disabled)) return
    e.stopPropagation()
    const [key,raw] = (dismiss ? 'dismiss' : btn.dataset.battle).split('-')
    overlay=''
    let feedback=''
    if (['star','mixed','learn','awaken','recruit'].includes(key)) {
      if (lesson(r,o)||reserve()&&key!=='recruit') return
      let ok=false
      if(key==='recruit'&&home&&reserve()){
        ok=Growth.recruit(r,id)
        if(ok)owned.push(id)
      }
      if(key==='star'||key==='mixed'){
        ok=Growth.rankUp(r,id,key==='mixed')
        if(!ok)overlay=key==='star'?'pieces':'mixed'
      }
      if(key==='learn')ok=Growth.learn(r,id,selected)
      if(key==='awaken')ok=Growth.awaken(r,id)
      if(ok){
        persist()
        feedback=key==='recruit'?name(heroes[id])+' 加入':key==='learn'?skillName(selected)+' Lv.'+r.skills[id][selected]:
          key==='awaken'?'觉醒 · '+r.awake[id]+' 级':r.steps[id]?'升阶 · '+r.steps[id]+' / 5':'升至 '+r.stars[id]+' 星'
      }
      playCue(ok?'upgrade':'uiDeny')
    } else if (key === 'level') {
      if (lesson(r,o)) {
        if (key !== 'level' || !takeLesson(r,o,id)) return
        const next = lesson(r,o)
        if (next) id = next.id
        else completed = true
      } else strengthen(r,id,false)
      persist()
      playCue('upgrade')
    } else {
      playCue(key === 'dismiss' || key === 'back' ? 'uiBack' : key === 'choose' ? 'cardLift' : 'uiTap')
      if (key === 'back') {
        if (!home) { back(); return }
        id = -1
        tab = 0
      } else if (key === 'choose') id = Number(raw)
      else if (key === 'prev' || key === 'next') id = members[members.indexOf(id) + (key === 'prev' ? -1 : 1)]
      else if (key === 'tab') tab = Number(raw)
      else if (key === 'ability') { selected=Number(raw);tab=2 }
      else if (key === 'bonus') overlay='bonus'+raw
      else if (key === 'filter') filter = Number(raw)
      else overlay = key === 'dismiss' ? '' : key
      if(key==='choose'||key==='back')selected=0
      completed = false
    }
    draw()
    if(feedback){
      const flash=document.createElement('div')
      flash.className='x-feedback'
      flash.setAttribute('role','status')
      flash.textContent=feedback
      root.querySelector('.x-stage').append(flash)
      setTimeout(()=>flash.remove(),1050)
    }
  })
  draw()
  return root
}

export default function hero21() {
  function patch(src,from,to) {
    if (!src.includes(from)) throw new Error('X21 英雄接口变更 ' + from)
    return src.replace(from,() => to)
  }
  return {
    name:'edo-x21-heroes',enforce:'pre',
    transform(code,id) {
      const file = id.replaceAll('\\','/').split('?')[0]
      let s = code
      if (file.endsWith('/src/battle/combat.ts')) s=combat(s,patch)
      else if (file.endsWith('/src/battle/index.ts')) {
        s = patch(s,'function read(o:Challenge){','function readRanks21(o:Challenge){')
        s = patch(s,' r.slots=usableLineup(r,o.stage)',` return r
}
function read(o:Challenge){
 const r=readRanks21(o)
 r.slots=usableLineup(r,o.stage)`)
        const start = s.indexOf(' function train(id:number'), end = s.indexOf(' function start(){',start)
        if (start < 0 || end < 0) throw new Error('X21 修行入口已变更')
        s = s.slice(0,start) + ` function train(id:number){
  training=id
  modal.replaceChildren(gallery21(roster,o,id,persist,()=>{
   training=-1
   modal.replaceChildren()
   layout()
  }))
  modal.hidden=false
 }
` + s.slice(end)
        const first = s.indexOf("  if(key==='level'||key==='star')"), last = s.indexOf("  if(phase==='formation'){",first)
        if (first < 0 || last < 0) throw new Error('X21 升级入口已变更')
        s = s.slice(0,first) + s.slice(last)
        s = patch(s,"else if(training>=0)act('back')",
          `else if(training>=0){
   const target=modal.querySelector<HTMLButtonElement>('[data-battle=dismiss]')||modal.querySelector<HTMLButtonElement>('[data-battle=back]')
   target?.click()
  }`)
        s = "import {battlePortrait} from '../engine/portraits'\n" + s + '\n' + gallery21.toString() + `
export function heroHome21(dialog,demo,force,rank,afterMine,jump) {
 const o={demo,force,stage:afterMine?4:3}
 const r=readRanks21(o)
 if(r.wins.includes(3))o.stage=4
 const home={rank,train:dialog.querySelector('[data-act="修习"]'),jump}
 const persist=()=>{try{localStorage.setItem(slot(demo),JSON.stringify(r))}catch{}}
 dialog.replaceChildren(gallery21(r,o,jump?.[0]??-1,persist,null,home))
}
`
        s=battle(s,patch)
      } else if (file.endsWith('/src/main.ts')) {
        const context = "sheet.classList.toggle('context',/^(l-|b-|zone|pt-|p-)/.test(id))"
        s = "import {heroHome21} from './battle'\n" + patch(s,context,context +
          "\n if(id==='英雄')heroHome21(dialog,demo,forces(s),s.hero,s.trial?.done||s.campaign.opened)")
        const esc = "const key=e.key.toLowerCase()"
        s = patch(s,esc,esc + `
 if(key==='escape'&&page==='英雄'){
  const btn=dialog.querySelector<HTMLButtonElement>('[data-battle=dismiss]')||dialog.querySelector<HTMLButtonElement>('[data-battle=back]')
  if(btn){btn.click();return}
 }`)
        s=mainGrowth(s,patch)
      }
      if (s !== code) return {code:s,map:null}
    }
  }
}
