import { cost, heroes } from '../battle/combat.ts'
import { bill, enough, free, type State } from '../game.ts'
import { current } from '../land.ts'
import { buildings, zones } from '../campaign.ts'
import { dayOf } from '../civic.ts'
import { cooldown, freeIntervals, milestones, offer, piecesPerDraw, type PubPool, type PubRecord } from '../retainer-pub.ts'
import {
  readRetainers, party, filtered, listId, detailId, canPay, recruits, figures, names, pubView, pub, clock, claimed,
} from '../retainers.ts'
import * as growth from '../../art/edo-ui/runtime/progression.mjs'

type Roster = NonNullable<ReturnType<typeof readRetainers>>
type Action = string | (() => void)
const pages = ['attr', 'rank', 'skill', 'awake']
const number = (n: number) => n.toLocaleString('zh-CN')
const item = (name: string) => 'assets/' + name + '.webp'
const face = (i: number) => item('hero-face-' + i)
const bust = (i: number) => item('hero-bust-' + i)
const statKeys = ['attack', 'hp', 'defense', 'troops'] as const
const icon = (i: number, k: number) => item('hero-' +
  (k ? ['', 'sword', 'armor', 'herb', 'drum'][k] : ['bow', 'sword', 'herb', 'bow', 'blade', 'drum'][i]))

export function bindHero(ui: any, act: (id: string) => void) {
  // Route-dependent controls keep one tap subscription even while the free clock updates.
  const events = new Map<string, Action>()
  function handles(area: string) {
    const name = (id: string) => 'hero_' + area + '_' + id
    const node = (id: string) => ui.node(name(id))
    const visible = (id: string, visible: boolean) => node(id).set({ visible })
    const value = (id: string, value: string | number) => node(id).set({ vars: { value } })
    const src = (id: string, src: string) => node(id).set({ src })
    const tap = (id: string, action: Action, enabled = true) => {
      const key = name(id), h = node(id)
      if (!events.has(key)) h.on('tap', () => {
        const fn = events.get(key)
        if (typeof fn === 'function') fn()
        else if (fn) act(fn)
      })
      events.set(key, action)
      if (typeof action === 'string') h.set({ act: action })
      h.disabled = !enabled
    }
    const button = (id: string, action: string, label: string, sub = '', enabled = true) => {
      node(id).set({ vars: { label, sub }, sub: sub ? node(id).data.sub : '' })
      tap(id, action, enabled && !!action)
    }
    const stars = (id: string, n: number, count = 5) => {
      for (let k = 0; k < count; k++) {
        const h = node(id + '_' + k)
        h.set({ opacity: n <= k ? .6 : 1, tint: n > k + 5 ? '#ff503c' : n <= k ? '#9ea7b8' : '#ffcb37' })
      }
    }
    return { node, visible, value, src, tap, button, stars }
  }

  function list(s: State, r: Roster, f: number) {
    const { node, visible, value, tap, stars } = handles('list')
    const active = party(s, r), members = filtered(f)
    tap('back', '关')
    tap('formation', '编队')
    tap('recruit', 'ret-pub-hero-' + f)
    for (let k = 0; k < 4; k++) {
      node('filter_' + k).set({ frame: k === f ? 'gold' : 'nav' })
      tap('filter_' + k, listId(k))
    }
    for (const [i, h] of heroes.entries()) {
      const id = 'card_' + i
      visible(id, members.includes(i))
      if (!members.includes(i)) continue
      const inParty = active.includes(i), slot = r.slots.indexOf(i)
      const ready = inParty
        ? canPay(r, i) || growth.supply(r, i).can || r.skills[i].some((_, j) => growth.skill(r, i, j).ready) ||
          growth.rarity[i] === 'UR' && r.stars[i] === 10 && r.awake[i] < growth.capAwake && r.awakePieces[i] >= growth.wakeCost(r, i)
        : recruits(r, i)
      value(id + '_rarity', growth.rarity[i])
      value(id + '_slot', slot + 1)
      visible(id + '_slot', slot >= 0)
      visible(id + '_dot', ready)
      value(id + '_status', inParty ? h.name + '  ' + r.levels[i] + '级' : ready ? '点击招募' : '未加入')
      node(id + '_face').disabled = !inParty
      visible(id + '_stars', inParty)
      visible(id + '_pieces', !inParty)
      if (inParty) stars(id + '_stars', r.stars[i])
      else value(id + '_pieces', '碎片 ' + r.pieces[i] + ' / ' + growth.unitCost)
      tap(id, !inParty && ready ? 'ret-recruit-' + i + '-' + f : detailId(i, 0, f))
    }
    return ['hero_list']
  }

  let tip: { route: string, index: number } | undefined
  function dismissTip(){
    if(!tip)return false
    tip=undefined
    ui.hide('hero_tip')
    return true
  }
  function showSkill(r: Roster, i: number, j: number, joined: boolean, popup: boolean) {
    const { node, value, visible, tap } = handles(popup ? 'tip' : 'skill')
    const v = growth.skill(r, i, j), h = heroes[i], locked = !joined || v.locked
    const name = j ? growth.passive[j] : h.skill, type = j ? '被动' : '自动施放'
    const attribute = j ? growth.skillType[j] : i === 2 ? '治疗效果' : '战技威力'
    const description = (j ? '战斗中' + attribute + '提升 ' : h.description + attribute + ' ') + v.effect + '%'
    const gate = !joined ? '招募家臣后解锁' : v.locked ? '达到 ' + v.needLv + ' 级' + (v.needStar ? '、' + v.needStar + ' 星' : '') + '后解锁' : ''
    value('heading', name + '　' + (locked ? '未解锁' : v.lv + (popup ? '' : ' / ' + v.max) + ' 级'))
    if (popup) {
      value('description', type + '　' + description)
      value('gate', gate)
      const close = dismissTip
      tap('close', close)
      tap('dismiss', close)
      for (const count of [4, 5]) for (let k = 0; k < count; k++)
        visible('arrow_' + count + '_' + k, r.skills[i].length === count && k === j)
    } else {
      value('type', type)
      value('hint', gate || description)
    }
    const effect = (n: number) => growth.skill({ ...r, stars: r.stars.map((v, k) => i === k ? n : v) }, i, j).effect
    growth.bonusAt[j].forEach((n: number, k: number) => {
      const lit = !locked && r.stars[i] >= n
      node('bonus_' + k).set({ opacity: lit ? 1 : .68 })
      node('bonus_icon_' + k).disabled = !lit
      value('bonus_effect_' + k, n + ' 星　' + attribute + ' +' + (effect(n) - effect(n - 1)) + '%')
    })
  }

  function detail(s: State, r: Roster, route: string, i: number, page: number, f: number, j: number) {
    const awake = growth.rarity[i] === 'UR' && r.stars[i] >= 10
    if (!awake && page === 3) page = 1
    j = Math.min(j, growth.count(i) - 1)
    const area = pages[page], { node, visible, src, value, tap, button, stars } = handles(area)
    const members = filtered(f), index = members.indexOf(i), joined = party(s, r).includes(i)
    const now = figures(r, i, s), hero = heroes[i], lv = r.levels[i], n = r.stars[i]
    const target = (k: number, slot = j) => detailId(i, k, f, slot)
    const action = (kind: string) => 'ret-' + kind + '-' + i + '-' + f
    const drill = '演习-' + i + '-' + page + '-' + (page === 2 ? j : 0)
    const main = (id: string, label: string, sub = '') => button('main', id, label, sub)
    const recruit = () => {
      const ready = recruits(r, i)
      main(ready ? action('recruit') : '演习-' + i + '-0-0', ready ? '招募' : '武场演习',
        '专属碎片 ' + r.pieces[i] + ' / ' + growth.unitCost)
    }
    value('name', names[i].fullName)
    value('job', names[i].job + ' · ' + (hero.front ? '前阵' : '后阵'))
    src('job_icon', item(hero.front ? 'hero' : 'fan'))
    visible('full', i !== 3)
    visible('bust', i === 3)
    if (i !== 3) src('full', item('hero-full-' + i))
    value('strength', number(now.strength))
    tap('back', listId(f))
    for (const d of [-1, 1]) {
      const target = members[index + d], id = d < 0 ? 'prev' : 'next'
      visible(id, target !== undefined)
      if (target !== undefined) tap(id, detailId(target, page, f, j))
    }
    visible('tab_3', awake)
    pages.forEach((_, k) => tap('tab_' + k, target(k)))
    if (page !== 1) {
      value('exp', '经验 ' + number(r.experience))
      value('books', '技能书 ' + number(r.books))
    }
    if (page === 1 || page === 2) {
      const preview = page === 1
      for (let k = 0; k < 5; k++) {
        const id = 'slot_' + k
        visible(id, k < r.skills[i].length)
        if (k >= r.skills[i].length) continue
        const v = growth.skill(r, i, k), locked = !joined || v.locked
        src(id + '_icon', icon(i, k))
        node(id + '_icon').set({ opacity: locked ? .62 : 1 })
        node(id + '_icon').disabled = locked
        node(id).set({ frame: preview ? (locked ? 'nav' : 'gold') : j === k ? 'gold' : locked ? 'nav' : 'blue' })
        if (preview) {
          visible(id + '_lock', locked)
          visible(id + '_stars', !locked)
          stars(id + '_stars', v.bonuses, 3)
          tap(id, () => {
            tip = { route, index: k }
            showSkill(r, i, k, joined, true)
            ui.show('hero_tip')
          })
        } else {
          visible(id + '_mark', k === j)
          value(id + '_state', locked ? '未解锁' : v.lv + ' 级')
          tap(id, target(2, k))
        }
      }
    }
    if (page === 0) {
      value('rarity', growth.rarity[i])
      value('level', lv + ' 级')
      stars('stars', n)
      growth.equipment.forEach((_, k) => {
        const worn = r.equipped[i][k], id = 'gear_' + k
        node(id).set({ frame: worn ? 'gold' : 'nav' })
        visible(id + '_add', !worn && joined)
        visible(id + '_on', worn)
        tap(id, action(worn ? 'remove' : 'equip') + '-' + k, joined)
      })
      statKeys.forEach((field, k) => value('stat_value_' + k, number(now[field])))
      const need = cost(lv)
      if (!joined) recruit()
      else if (lv >= growth.levelCap) main('', '等级已满')
      else if (canPay(r, i)) main(action('level'), '升级', need + ' 经验')
      else main(drill, '武场演习', '升级需 ' + need + ' 经验')
      const canTrain = i === 0 && free(s)
      visible('train', canTrain)
      visible('training', canTrain)
      if (canTrain) {
        const price = { coin: s.hero * 150, food: s.hero * 25 }, max = s.hero >= 6
        button('train', '修习', max ? '武艺满级' : '修习武艺', max ? '' : bill(price), !max && enough(s, price))
        value('training', '奉行武艺 ' + s.hero + ' 段' + (max ? '' : '　修习后我军战力 +35'))
      }
    } else if (page === 2) {
      showSkill(r, i, j, joined, false)
      const v = growth.skill(r, i, j)
      if (!joined) recruit()
      else if (v.locked) main(target(n < v.needStar ? 1 : 0, 0), n < v.needStar ? '前往升星' : '前往升级')
      else if (v.lv >= v.max) main('', j === 4 ? '固定 1 级' : '技能已满级')
      else if (n < v.gate) main(target(1, 0), '前往升星', '需要 ' + v.gate + ' 星')
      else main(v.ready ? action('skill') + '-' + j : drill, v.ready ? '升级' : '武场演习', '技能书 ' + number(r.books) + ' / ' + v.books)
    } else {
      const wake = page === 3, full = wake ? r.awake[i] >= growth.capAwake : n >= 10
      const next = figures(growth.preview(r, i, wake ? 'awake' : 'star'), i, s)
      statKeys.slice(0, 3).forEach((field, k) => {
        value('stat_value_' + k, number(now[field]))
        value('next_' + k, number(next[field]))
        visible('next_' + k, !full)
        visible('arrow_' + k, !full)
      })
      if (wake) {
        value('progress', '觉醒 ' + r.awake[i] + ' / ' + growth.capAwake)
        const stock = r.awakePieces[i], need = growth.wakeCost(r, i)
        if (!joined) recruit()
        else if (full) main('', '觉醒圆满')
        else main(stock >= need ? action('awake') : drill, stock >= need ? '觉醒' : '武场演习', '觉醒碎片 ' + stock + ' / ' + need)
      } else {
        stars('stars', n)
        value('progress', n + ' 星' + (full ? '' : ' ' + r.steps[i] + ' / 5 阶'))
        visible('main', !joined || full)
        visible('costs', joined && !full)
        if (!joined) recruit()
        else if (full) main('', '已满星')
        else {
          const { can, owned, wild, need, extra } = growth.supply(r, i)
          src('mixed_face', face(i))
          src('own_face', face(i))
          value('wild_count', wild + '/' + extra)
          value('mixed_count', owned + '/' + (need - extra))
          value('own_count', owned + '/' + need)
          tap('mixed', action('mixed'), can)
          tap('star', action('star'), !extra)
          tap('drill', drill)
        }
        if (tip?.route === route) {
          showSkill(r, i, tip.index, joined, true)
          return ['hero_rank', 'hero_tip']
        }
      }
    }
    return ['hero_' + area]
  }

  function pubDialog(p: PubRecord, pool: PubPool, view: string, home: string, jade: number) {
    const { visible, value, src, tap, button } = handles('dialog')
    const type = pool === 'worker' ? '工匠' : '家臣'
    const draw = (key: string) => home.replace('ret-pub-', 'ret-draw-' + key + '-')
    const box = view === 'box10' || view === 'box50' ? view : undefined
    const last = p.last
    let title = '', intro = '', note = '', label = '确定', go = home, enabled = true
    let prizes: [string, string][] = []
    const deal: [string, string][] = [
      [item('hero-slips'), '招募券 × ' + offer.tickets],
      [item('book'), '技能书 × ' + offer.books],
      [item('wild'), 'UR 通用碎片 × ' + offer.wild],
    ]
    if (view === 'info') {
      title = type + '招募详情'
      if (pool === 'worker') {
        intro = '每次招募获得 1 名空闲工匠，可到职人名册派工。'
        prizes.push([bust(6), '工匠'])
      } else {
        intro = '每次获得一名家臣的专属碎片 × ' + piecesPerDraw + '。每位概率均为 1/' + heroes.length + '，十连独立抽取十次。'
        prizes = heroes.map((h, i) => [face(i), h.name])
        note = '集齐 ' + growth.unitCost + ' 枚专属碎片可招募，家臣加入后可用碎片升星。\n'
      }
      note += '每 ' + freeIntervals[pool] / 3600 + ' 小时可免费招募一次。两池共用招募券，冷却与累计次数分别计算。'
    } else if (view === 'deal') {
      title = '每日特惠'
      prizes = deal
      note = '每日限兑一次　持有 ' + jade + ' 勾玉'
      if (p.offerDay >= dayOf()) label = '今日已兑换'
      else {
        enabled = jade >= offer.jade
        label = enabled ? '兑换 · ' + offer.jade + ' 勾玉' : '勾玉不足'
        go = draw('deal')
      }
    } else if (box) {
      const { goal, tickets } = milestones[box]
      title = '累计招募宝箱'
      prizes = [[item('hero-slips'), '招募券 × ' + tickets]]
      note = type + '累计招募　' + p.count[pool] + ' / ' + goal
      if (claimed(p, pool, box)) label = '已领取'
      else if (p.count[pool] >= goal) { label = '领取'; go = draw(box) }
      else label = '继续招募'
    } else if (view === 'result' && last?.pool === pool) {
      const key = last.action
      title = key === 'deal' ? '兑换成功' : key === 'box10' || key === 'box50' ? '宝箱奖励' : '招募结果'
      if (key === 'deal') prizes = deal
      else if (key === 'box10' || key === 'box50') prizes = [[item('hero-slips'), '招募券 × ' + milestones[key].tickets]]
      else if (pool === 'worker') prizes = [[bust(6), '空闲工匠 +' + last.workers]]
      else {
        heroes.forEach((h, i) => {
          if (last.pieces[i]) prizes.push([face(i), h.name + ' × ' + last.pieces[i]])
        })
        note = '专属碎片已收入背包'
      }
    } else return false
    value('title', title)
    value('intro', intro)
    visible('intro', !!intro)
    value('note', note)
    visible('note', !!note)
    visible('prizes_1', prizes.length > 3)
    for (let i = 0; i < heroes.length; i++) {
      visible('item_' + i, !!prizes[i])
      if (prizes[i]) {
        src('pic_' + i, prizes[i][0])
        value('label_' + i, prizes[i][1])
      }
    }
    tap('close', home)
    tap('dismiss', home)
    button('ok', go, label, '', enabled)
    return true
  }

  function tavern(s: State, r: Roster, pool: PubPool, filter: number | undefined, pick: number, view?: string) {
    const { node, value, src, visible, tap, button } = handles('pub')
    const route = (key: string) => 'ret-pub-' + key + (filter === undefined ? '' : '-' + filter)
    const p = r.pub, b = current(s), sworn = s.land?.members.includes(142)
    const worker = pool === 'worker', summon = b?.kind === 'summon' && b.actor === 142
    const active = party(s, r), candidates = summon ? [] : filtered(0).filter(i => !active.includes(i))
    const focus = candidates.includes(pick) ? pick : candidates.find(i => recruits(r, i)) ?? candidates[0] ?? 4
    const person = worker ? buildings[pub].staff : names[focus]
    const role = worker ? '掌柜' : sworn && focus === 4 ? '家臣' : person.job
    const home = route(pool) + (!worker && candidates.includes(pick) ? '-pick-' + pick : '')
    const draw = (key: string) => home.replace('ret-pub-', 'ret-draw-' + key + '-')
    let note = '', key = '', label = ''
    if (worker) {
      if (b?.post === 'claim' && b.amount) { note = b.detail; key = '令'; label = '前往招工处' }
      else if (s.trial?.phase === 'recruit') { note = '铁山缺一位矿师'; key = '审案'; label = '前往铁山' }
      else if (b?.kind === 'assign' && b.index !== undefined) { note = b.detail; key = '令'; label = '前往派工' }
      else {
        note = s.campaign.cleared < zones.length ? '每收复一片街区，增派三名工匠。' : '城内工匠可从工作地点召回。'
        if (free(s)) { key = '职人名册'; label = '职人名册' }
      }
    } else if (summon) {
      note = b.title
      key = s.scene === 'city' ? '办妥-' + s.land!.cursor : '令'
      label = s.scene === 'city' ? b.action || '免费招募' : '前往酒屋'
    } else if (candidates.length) {
      note = '专属碎片　' + r.pieces[focus] + ' / ' + growth.unitCost
      if (recruits(r, focus)) { key = 'ret-recruit-' + focus + '-0'; label = '招募' + heroes[focus].name }
      else { key = '演习-' + focus + '-0-0'; label = '演习获取碎片' }
    } else if (sworn) {
      note = '已加入奉行所　我军战力 +8'; key = detailId(4, 0, 0); label = '查看家臣'
    } else {
      note = s.campaign.workers.includes(pub) && s.campaign.levels[pub] ? '坂井玄次随主线归顺。' : '收复宿场街，修复赤松酒屋并派驻掌柜。'
      if (b) { key = '令'; label = '前往任务' }
      else if (free(s)) { key = '推图'; label = '前往街区' }
    }
    value('note', note)
    visible('context_go', !!key)
    button('context_go', key, label)
    tap('back', filter === undefined ? '关' : listId(filter))
    value('tickets', '招募券 ' + number(p.tickets))
    value('jade', '勾玉 ' + number(s.stock.jade))
    src('lead', bust(worker ? 6 : focus))
    src('pool_icon_0', face(focus))
    value('name', [...person.fullName].join('\n'))
    value('job', [...role].join('\n'))
    for (let k = 0; k < 2; k++) {
      const selected = k === +worker, id = 'pick_' + k, candidate = candidates[k]
      node('pool_' + k).set({ frame: selected ? 'gold' : 'button', opacity: selected ? 1 : .72 })
      tap('pool_' + k, route(k ? 'worker' : 'hero'))
      visible(id, !worker && candidates.length > 1)
      if (!worker && candidate !== undefined) {
        src('pick_face_' + k, face(candidate))
        node(id).set({ frame: candidate === focus ? 'gold' : 'button' })
        tap(id, route('hero') + '-pick-' + candidate)
      }
    }
    const done = p.offerDay >= dayOf()
    visible('deal_price', !done)
    visible('deal_gem', !done)
    visible('deal_done', done)
    value('deal_price', offer.jade)
    ;[offer.tickets, offer.books, offer.wild].forEach((n, i) => value('deal_amount_' + i, n))
    tap('deal', home + '-deal')
    tap('info', home + '-info')
    for (const key of ['box10', 'box50'] as const) {
      const complete = claimed(p, pool, key), goal = milestones[key].goal, ready = !complete && p.count[pool] >= goal
      value(key + '_caption', complete ? '已领取' : ready ? '领取' : p.count[pool] + '/' + goal)
      visible(key + '_dot', ready)
      node(key + '_art').disabled = complete
      tap(key, home + '-' + key)
    }
    const left = cooldown(p, pool)
    value('free', (worker ? '空闲工匠 ' + s.artisans : '已加入家臣 ' + active.length) + '　·　' + (left ? clock(left) + ' 后免费' : '本次免费'))
    button('once', draw(left ? 'one' : 'free'), '招募一次', left ? '招募券 × 1' : '免费', !left || p.tickets >= 1)
    button('ten', draw('ten'), '招募10次', '招募券 × 10', p.tickets >= 10)
    if (view && pubDialog(p, pool, view, home, s.stock.jade)) return ['hero_pub', 'hero_dialog']
    return ['hero_pub']
  }

  const panel = (s: State, id: string, demo: boolean): string[] | undefined => {
    if (tip?.route !== id) tip = undefined
    if (id === '奉行令' && current(s)?.kind === 'summon') id = '酒馆'
    const pool = pubView.exec(id)
    const row = /^ret-list-([0-3])$/.exec(id)
    const card = /^ret-detail-([0-5])-([0-3])-([0-3])-([0-4])$/.exec(id)
    if (id !== '英雄' && id !== '酒馆' && !row && !card && !pool) return
    const r = readRetainers(demo)
    const h = handles('list')
    h.visible('cards', !!r)
    h.visible('error', !r)
    h.visible('recruit', !!r)
    h.visible('formation', !!r)
    for (let k = 0; k < 4; k++) h.visible('filter_' + k, !!r)
    if (!r) {
      h.tap('back', pool?.[2] === undefined ? '关' : listId(+pool[2]))
      return ['hero_list']
    }
    if (pool || id === '酒馆') return tavern(s, r, pool?.[1] === 'worker' ? 'worker' : 'hero',
      pool?.[2] === undefined ? undefined : +pool[2], Number(pool?.[3]), pool?.[4])
    if (card) return detail(s, r, id, +card[1], +card[2], +card[3], +card[4])
    return list(s, r, row ? +row[1] : 0)
  }
  return Object.assign(panel,{dismissTip})
}
