import { batch, barracks, clinic, drills, fitTroops, trainCost, vacancies } from '../civic.ts'
import { buildings } from '../campaign.ts'
import { free, type State } from '../game.ts'
import { stockItem, type Prize } from '../items.ts'
import { canTrain } from '../services.ts'
import { clock } from '../daily-ui.ts'

const barracksIndex = buildings.findIndex(site => site.style === 'barracks')

export function bindTraining(ui: any, act: (id: string) => void, previewPrize: (item: Prize) => void) {
  const actions = new Map<string, () => void>()
  function controls(page: string) {
    const prefix = 'training_' + page + '_'
    const node = (key: string) => ui.node(prefix + key)
    const value = (key: string, v: string | number) => node(key).set({ vars: { v } })
    const tap = (key: string, action: string | (() => void), enabled = true) => {
      const id = prefix + key, h = node(key)
      if (!actions.has(id)) h.on('tap', () => actions.get(id)?.())
      actions.set(id, typeof action === 'string' ? () => act(action) : action)
      if (typeof action === 'string') h.set({ act: action })
      h.disabled = !enabled
    }
    tap('back', '关')
    return { node, value, tap }
  }
  return (s: State, id: string, _demo: boolean): string[] | undefined => {
    if (!free(s) || (id !== '士兵训练' && id !== '伤兵救治')) return
    const wounded = s.civic?.wounded || 0
    if (id === '伤兵救治') {
      const { node, value, tap } = controls('clinic')
      const capacity = clinic(s), herbs = Math.floor(s.stock.herb)
      const n = Math.min(wounded, herbs * 20, capacity), used = Math.ceil(n / 20)
      value('total', '伤兵 ' + wounded + ' / ' + capacity)
      node('capacity').set({ value: wounded, max: capacity })
      value('herbs', herbs)
      value('cost', n ? '本次消耗药草 ' + used + ' 份' : !wounded ? '' : !capacity ? '请先修复药师寮' : '药草不足')
      value('go', wounded ? '救治 ' + n + ' 人' : '暂无伤兵')
      tap('stock', () => previewPrize(stockItem('herb', herbs)))
      tap('go', 'treat', n > 0)
      return ['training_clinic']
    }
    if (!canTrain(s)) {
      const { node, value, tap } = controls('gate')
      const site = buildings[barracksIndex], open = s.campaign.cleared >= site.area
      node('building').set({ src: 'assets/building-' + (barracksIndex + 6) + '.webp' })
      value('name', site.name)
      value('state', open ? '待修复' : '第 ' + site.area + ' 街区')
      value('go', open ? '前往修复' : '前往街区')
      tap('go', open ? 'b-' + barracksIndex : '推图')
      return ['training_gate']
    }
    const { node, value, tap } = controls('drills')
    const detailed = node('body').data.children.some((d: { id: string }) => d.id === 'training_drills_care')
    const total = fitTroops(s), max = barracks(s), size = Math.min(batch(s), vacancies(s))
    value('total', '足轻 ' + total + ' / ' + max)
    node('capacity').set({ value: total, max })
    node('clinic').set({ visible: wounded > 0 })
    if (detailed) node('care').set({ visible: wounded > 0 })
    value(detailed ? 'care_caption' : 'clinic', '救治伤兵　' + wounded + ' 人')
    tap('clinic', '伤兵救治')
    value('batch', '训练 ' + size + ' 人')
    for (const k of ['food', 'coin'] as const) {
      const item = stockItem(k, trainCost[k])
      value(k + '_qty', item.name + ' ' + item.amount)
      tap(k, () => previewPrize(item))
    }
    for (const q of drills(s)) {
      const key = 'lane_' + q.index
      const pending = q.left > 0, blocked = !q.time && !size
      value(key + '_status', q.time ? '足轻 ' + q.size + ' 人' : '空闲')
      value(key + '_time', clock(q.left))
      node(key + '_time').set({ visible: pending })
      node(key + '_status').set({ visible: !pending })
      node(key + '_progress').set({ value: q.time - q.left, max: q.time || 1 })
      value(key + '_go', q.ready ? '领取' : pending ? '训练中' : blocked ? '已满' : '训练')
      if (detailed) {
        node(key + '_flag').set({ src: q.ready ? 'assets/b-estate-lane-ready.webp' : 'assets/b-estate-lane.webp' })
        node(key + '_inactive').set({ visible: pending || blocked })
        value(key + '_inactive_label', pending ? '训练中' : '已满')
      }
      const frame = q.ready ? 'b_gold' : detailed && (pending || blocked) ? 'b_estate_disabled' : 'b_pine'
      node(key + '_go').set({ frame, color: q.ready ? '#48250d' : '#fff4ce' })
      tap(key + '_go', 'drill-' + (q.ready ? 'take' : 'start') + '-' + q.index, !pending && !blocked)
    }
    return ['training_drills']
  }
}
