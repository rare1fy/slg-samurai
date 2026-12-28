import {custodyRegister} from '../edo-records.ts'
import { points, zones } from '../campaign.ts'
import { sites, type Site } from '../design.ts'
import { team, clock, busy, gain, targets, valid } from '../expeditions.ts'
import {
  availableSquad, costs, forces, free, harvestMaterial, marches, marchDenied, names, planMarch,
  squadForce, squadLimit, squads, tactics, type March, type State,
} from '../game.ts'
import type { Prize } from '../items.ts'

const icon = (key: string) => 'assets/' + key + '.webp'
// Site emblems identify the destination. The actual harvest is still read
// from the march, independently of the image used for the location.
const siteArt = { rice:'study-1', bamboo:'b-icon-wood', port:'herb', fort:'study-4' } as const
const siteName = (k: Site) => sites[k].name + '　' + sites[k].level + '级'
const description = ['节省体力', '战力 +45', '战力 +20，行军更快']

export function bindWorld(ui: any, act: (id: string) => void, _previewPrize: (item: Prize) => void) {
  const taps = new Map<string, string>()
  function panel(name: string) {
    const prefix = 'world_' + name + '_'
    const node = (key: string) => ui.node(prefix + key)
    const value = (key: string, v: string | number) => node(key).set({ vars: { v } })
    const show = (key: string, visible: boolean) => node(key).set({ visible })
    const image = (key: string, art: string) => node(key).set({ src: icon(art) })
    const tap = (key: string, target: string, enabled = true) => {
      const id = prefix + key, h = node(key)
      if (!taps.has(id)) h.on('tap', () => { const action = taps.get(id); if (action) act(action) })
      taps.set(id, target)
      h.set({ act: target })
      h.disabled = !enabled
    }
    function row(id: string, title: string, result: string | number) {
      value(id + '_key', title)
      value(id + '_val', result)
    }
    function order(m: March, i: number) {
      const k = 'order_' + i
      image(k + '_icon', m.load ? harvestMaterial[m.site] : 'siege')
      value(k + '_name', team(m.slot ?? 1) + ' · ' + (m.load ? '采集' : '行军至') + sites[m.site].name)
      value(k + '_time', clock(m.left))
      node(k + '_bar').set({ value: m.time - m.left, max: m.time })
    }
    tap('back', '关')
    return { node, image, value, show, tap, row, order }
  }

  function search(s: State, focus: string) {
    const { node, value, image, show, tap } = panel('search')
    const active = marches(s)
    const selected = valid(focus) ? focus : targets.find(k => !s.owned.includes(k) && !active.some(m => m.site === k)) ?? targets[0]
    targets.forEach((k, i) => {
      const site = 'site_' + i, m = active.find(order => order.site === k)
      const owned = s.owned.includes(k), chosen = k === selected
      const state = m ? m.load ? '采集中' : '行军中' : owned ? '可采集' + names[harvestMaterial[k]] : '守军 ' + sites[k].guard
      node(site).set({ frame: chosen ? 'b_red' : 'b_row' })
      image(site + '_art', siteArt[k])
      value(site + '_name', siteName(k))
      value(site + '_state', state)
      node(site + '_name').set({ color: chosen ? '#fff8df' : '#37291f' })
      node(site + '_state').set({ color: chosen ? '#ffedaa' : '#59402c' })
      show(site + '_check', chosen)
      show(site + '_arrow', !chosen)
      tap(site, '找寻-' + k)
    })
    value('inspect', '查看' + sites[selected].name)
    tap('inspect', 's-' + selected)
    tap('manage', '编队')
    return ['world_search']
  }

  function assemble(s: State, p: ReturnType<typeof panel>, target?: Site) {
    const { node, show, tap, row, value } = p
    const roster = squads(s), selected = availableSquad(s)
    show('teams', roster.length > 0)
    for (let i = 0; i < squadLimit; i++) {
      const id = 'team_' + i, q = roster[i]
      show(id, !!q)
      if (!q) continue
      const m = busy(s, q)
      const chosen = selected?.slot === q.slot
      node(id).set({ frame: chosen ? 'b_red' : 'b_row' })
      node(id + '_name').set({ color: chosen ? '#fff1d4' : '#37291f' })
      node(id + '_state').set({ color: chosen ? '#ffedaa' : '#765438' })
      value(id + '_name', team(q.slot))
      value(id + '_state', m ? sites[m.site].name : tactics[q.formation])
      tap(id, m ? 's-' + m.site : 'exp-team-' + q.slot)
    }
    show('force', !!selected)
    show('formation', !!selected)
    if (selected) {
      row('force', team(selected.slot) + '战力', squadForce(s, selected))
      value('tactic', tactics[selected.formation])
      value('effect', description[selected.formation])
      tap('change', '换阵')
    }
    if (!target) {
      show('summary', !!selected)
      if (selected) {
        value('label', team(selected.slot))
        value('description', tactics[selected.formation] + '　' + description[selected.formation])
      }
      show('search', !!selected)
      tap('search', '搜索')
    }
    show('add', roster.length < squadLimit && (!target || !selected))
    tap('add', 'exp-add')
    return selected
  }

  function teamList(s: State) {
    const p = panel('teams'), active = marches(s)
    p.value('title', '小队编成　' + squads(s).length + '/' + squadLimit)
    p.show('orders', !!active.length)
    for (let i = 0; i < squadLimit; i++) {
      p.show('order_' + i, !!active[i])
      if (active[i]) p.order(active[i], i)
    }
    assemble(s, p)
    return ['world_teams']
  }

  function destination(s: State, k: Site) {
    const m = marches(s).find(order => order.site === k)
    if (m) {
      const { value, order, row, tap, image } = panel('order')
      value('title', siteName(k))
      image('destination', siteArt[k])
      image('route_crest', m.load ? 'horse' : 'siege')
      order(m, 0)
      row('power', m.load ? '预期采集' : '出阵战力', m.load ? names[harvestMaterial[k]] + ' +' + m.load : m.force)
      tap('follow', 'world')
      tap('manage', '编队')
      return ['world_order']
    }
    const p = panel('dispatch'), { image, value, row, tap, show } = p
    const owned = s.owned.includes(k), q = assemble(s, p, k)
    value('title', siteName(k))
    image('icon', siteArt[k])
    p.node('summary_art_bg').set({ tint: owned ? '#c5d9ae' : '#f3a18d' })
    value('label', owned ? '已占领' : '守军战力 ' + sites[k].guard)
    value('description', gain[k])
    for (const key of ['duration','energy','send']) show(key, !!q)
    show('load', !!q && owned)
    let hint = '所有小队都已出发'
    if (q) {
      const plan = planMarch(s, k, q), weak = !owned && plan.force < sites[k].guard
      const denied = marchDenied(s, k)
      if (plan.load) row('load', '预期采集', names[harvestMaterial[k]] + ' +' + plan.load)
      row('duration', owned ? '采集用时' : '行军用时', clock(plan.time))
      row('energy', '体力', Math.floor(s.energy) + ' / 120')
      hint = denied || (weak ? '战力不足，建议先提升武艺或切换阵法' : '')
      value('send', (owned ? '采集' : weak ? '强攻' : '出阵') + ' · 体力 ' + costs[q.formation])
      tap('send', '出阵-' + k, !denied)
      value('boost', denied ? '查看背包' : '提升武艺')
      tap('boost', denied ? '背包' : '英雄')
    }
    show('hint', !!hint)
    value('hint', hint)
    show('boost', !!q && !!hint)
    tap('other', '搜索')
    return ['world_dispatch']
  }

  function checkpoint(s: State, id: string) {
    const { value, image, row, show, tap } = panel('campaign')
    const area = s.campaign.cleared
    show('gate', id === 'zone')
    if (id === 'zone') {
      const z = zones[area]
      if (!z) return
      const open = s.levels.castle >= z.gate
      value('title', z.name)
      image('icon', 'b-icon-world')
      value('label', '城下探路')
      value('description', open ? '派人探路，等雾散开，再一个个夺回街口。' : '先升级天守阁，才能派人去探路。')
      row('power', '城下进度', area + ' / ' + zones.length)
      row('gate', '天守阁', s.levels.castle + ' / ' + z.gate)
      value('open', open ? '驱散迷雾' : '前往天守阁')
      tap('open', '开雾')
    } else {
      const i = Number(id.slice(3)), point = points[i]
      if (!point) return
      const chest = point.kind === 'chest'
      value('title', zones[point.area - 1].name + ' · ' + point.label)
      image('icon', chest ? 'gift' : 'siege')
      value('label', chest ? '打开宝箱' : point.kind === 'loss' ? '退出弥五郎的伏圈' : point.kind === 'boss' ? '敌方头领' : '击退守兵')
      value('description', chest ? '打开宝箱，拿到勾玉和铜钱。' : '前排两人挡住敌人，后排三人从侧面进攻。')
      row('power', '战力', forces(s))
      value('open', chest ? '前去开箱' : '出发迎战')
      tap('open', '进军-' + i, !s.campaign.moving)
    }
    return ['world_campaign']
  }

  function duty(s: State) {
    const { value, row, show, tap } = panel('duty')
    const land = s.land
    value('label', '奉行所　' + s.levels.prison + '级')
    row('cells', '牢房', s.cells + ' 间')
    row('guards', '在岗家臣', s.guards + ' 名')
    row('released', '已释放', s.released + ' 人')
    row('income', '每八秒入账', s.levels.prison * 10 + ' 文')
    show('power', !!land)
    if (land) row('power', '家臣和步兵战力', '+' + (8 * land.members.length + 5 * land.trained.reduce((n, v) => n + v, 0)))
    const canViewRoster = free(s)
    show('roster', canViewRoster)
    tap('roster', '职人名册', canViewRoster)
    tap('expand', 'l-prison')
    return ['world_duty']
  }

  function archive(s: State) {
    const { node, value, tap } = panel('archive')
    value('description', '城外清剿 ' + s.campaign.cleared + ' / ' + zones.length + ' 街区 · 据点 ' + s.owned.length + ' / ' + targets.length)
    for (const {actor, name} of custodyRegister) {
      value('record_' + actor + '_title', name)
      const done = actor === 171 ? s.trial?.done : s.land?.prisoners.includes(actor)
      const id = 'record_' + actor + '_state'
      value(id, done ? '已押送归案' : '追缉中')
      node(id).set({ color: done ? '#215e27' : '#8d3028' })
    }
    tap('wanted', '缉捕')
    tap('search', '搜索')
    return ['world_archive']
  }

  return (s: State, id: string, _demo: boolean): string[] | undefined => {
    if (id === '轮值' || id === '家臣') return duty(s)
    if (id === '烽火' || id === '瞭望' && (!free(s) || !!s.land?.active)) return archive(s)
    if (id === '编队' || id.startsWith('exp-')) return teamList(s)
    if (id === '搜索' || id === '攻城' || id.startsWith('找寻-')) return search(s, id.split('-')[1])
    if (id === 'zone' || /^pt-\d+$/.test(id)) return checkpoint(s, id)
    if (id.startsWith('s-')) {
      const site = id.slice(2)
      if (valid(site)) return destination(s, site)
    }
  }
}
