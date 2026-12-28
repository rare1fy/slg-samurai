import {gradeTag} from './grade'
import { activeReport, battlePrizeItems, scoreValue, type BattleReport } from '../battle/report.ts'
import { roadLevel } from '../battle/road.ts'
import { roadPrizeItems, prizeAsset } from '../battle/road-pay.ts'
import { rarity } from '../../art/edo-ui/runtime/progression.mjs'
import { arakiId } from '../battle/wolf-relief.ts'
import {busts} from '../cast-art.ts'
import { ayaId } from '../battle/combat.ts'
import { buildings, points, zones, warehouses } from '../campaign.ts'
import { mainQuestCount } from '../land.ts'
import { rates, workerReward, type Cost, type State } from '../game.ts'
import { worker, millHand, riceHand, appointment } from '../workers.ts'
import { contracts, workerPortrait, mineRate } from '../worker-shifts.ts'
import { itemNumber, resources, type Prize } from '../items.ts'
import { bountyPay, bountyXp, defensePay, festivalPay, firstChapterPay, firstGift, mineCollectPay, openingPay, supplyPack } from '../quest-payout.ts'
import { readRosterXp } from '../quest-xp.ts'
import { gainRows } from '../upgrade.ts'
import { fx } from '../foley.ts'

type Button = [act:string, label:string, enabled?:boolean]
const asset = (key: string) => 'assets/' + key + '.webp'
const face = (id: number) => id===153||id===arakiId?busts[id]:asset(id === ayaId ? 'ceremony-aya' : 'hero-face-' + id)
let award: { pay: Cost, go: string, bonus:Prize[] } | undefined
let structure: { id: string, name: string, level: number } | undefined

// Store the transaction details before opening the page. A refresh is read-only.
export function setAward(pay: Cost, go = '关', bonus:Prize[] = []) {
  award = { pay: { ...pay }, go, bonus }
  return '回报'
}
export function setStructure(id: string, name: string, level: number) {
  structure = { id, name, level }
  return '营造回执'
}

export function bindCeremony(ui: any, act: (id: string) => void, preview: (item: Prize) => void, remember?: (area:'win'|'reward',items:Prize[])=>void) {
  const actions = new Map<string, () => void>()
  function handles(area: string) {
    const prefix = 'ceremony_' + area + '_'
    const node = (key: string) => ui.node(prefix + key)
    const value = (key: string, value: string | number) => node(key).set({ vars: { value } })
    const show = (key: string, visible: boolean) => node(key).set({ visible })
    function tap(key: string, action: string | (() => void), enabled = true) {
      const id = prefix + key, h = node(key)
      if (!actions.has(id)) h.on('tap', () => actions.get(id)?.())
      actions.set(id, typeof action === 'string' ? () => { if (action) act(action) } : action)
      h.set({ act: typeof action === 'string' ? action : '' })
      h.disabled = !enabled
    }
    function footer(buttons: Button[], next?: string) {
      show('actions', !!buttons.length)
      show('next', !!next)
      tap('backdrop', next || '')
      if (next) tap('next', next)
      for (let i = 0; i < 4; i++) {
        const key = 'go_' + i, button = buttons[i]
        show(key, !!button)
        if (button) {
          value(key, button[1])
          tap(key, button[0], button[2] !== false)
        }
      }
    }
    function prizes(items: Prize[]) {
      // PXUI wraps horizontally but cannot infer a wrapped row's height.
      // Only reserve the second line once the first line is full.
      const win = area === 'win', line = win ? 94 : 108
      node('prizes_grid').set({ h: items.length > (win ? 5 : 4) ? line * 2 + 4 : line })
      if (area === 'win') value('prizes_preload', items.map(p => '[i=' + prizeAsset(p) + ']').join(''))
      for (let i = 0; i < (area === 'win' ? 10 : 6); i++) {
        const key = 'prize_' + i, p = items[i]
        show(key, !!p)
        if (!p) continue
        const src = prizeAsset(p)
        node(key + '_frame').set({ frame: 'item_' + (p.tone || 'blue') })
        node(key + '_icon').set({ src })
        // The grid has a four-pixel gutter. Let a six-character label use it.
        if(win)node(key + '_label').set({x:-2,w:72})
        value(key + '_label', p.name)
        value(key + '_mark', p.mark || '')
        node(key + '_rank').set(gradeTag(p.rank))
        value(key + '_qty', p.amount ? itemNumber(p.amount) : '')
        tap(key, () => preview(p))
      }
    }
    return { node, value, show, tap, footer, prizes }
  }

  function battle(report: BattleReport) {
    const { won, scripted, retreat, prompt, course, caption, time, allies, inventory, result, back } = report
    const area = won ? 'win' : 'loss', { node, value, show, tap, prizes } = handles(area)
    value('title', won ? '战斗胜利' : retreat ? '撤出伏圈' : scripted ? '中伏' : '战斗失败')
    value('mission', caption + '　' + time.toFixed(1) + ' 秒')
    value('prizes', won ? '奖励' : scripted ? '战况' : '变强')
    if (won) {
      const drops=report.roadRewards ? roadPrizeItems(result, report.roadRewards, inventory) : battlePrizeItems(result, face, inventory, report.victoryPay)
      prizes(drops)
      // Swapping the content must never move the tab that is under the finger.
      const bodyHeight=Math.max(drops.length>5?192:94,Math.min(6,allies.length)*46+2)
      node('scores').set({h:bodyHeight})
      node('prizes_grid').set({h:bodyHeight})
      remember?.('win',drops)
      value('next', back)
      tap('next', 'confirm')
      tap('backdrop', 'confirm')
    } else {
      value('prompt', prompt)
      node('teacher').set({ src: course == null ? asset('star') : face(course) })
      value('xp', '修行经验 +' + result.xp)
      value('story', retreat ? '佯退引敌出门，沿西巷追上押车人。' : '伏兵截断去路，先退回城内。')
      value('confirm', back)
      show('retry', !scripted && course == null)
      tap('confirm', 'confirm')
      tap('retry', 'retry')
      value('recruit','前往')
      tap('recruit','recruit')
      value('train','前往')
      tap('train', 'train')
    }
    const tabs = ['prizes', 'stats', 'taken']
    const assisted = allies.some(u=>u.hero===arakiId)
    function select(tab: string) {
      const main = tab === 'prizes'
      for (const name of tabs) node(name).set({ frame: name === tab ? 'b_red' : 'b_dark' })
      if (won) show('prizes_grid', main)
      else {
        show('improve', main && !scripted)
        show('tavern',main && !!report.recruit && course == null && !scripted)
        show('xp', main && !report.recruit && !scripted && !!result.xp)
        show('story', main && scripted)
      }
      show('scores', !main)
      if (main) return
      const stat = tab === 'stats' ? 'damage' : 'taken'
      const units = [...allies].sort((a, b) => b[stat] - a[stat])
      const max = Math.max(1, ...units.map(u => u[stat]))
      for (let k = 0; k < 6; k++) {
        const unit = units[k]
        show('score_' + k, !!unit)
        if (!unit) continue
        const src = unit.role === '130' ? asset('ceremony-aid') : face(unit.hero)
        // The townspeople and generic reinforcements share an internal hero
        // index with retainers but do not inherit their rarity or training.
        const guest = unit.role === '130' || unit.name === '援军'
        const grade = unit.hero === arakiId ? 'UR' : rarity[unit.hero]
        const tone = guest ? 'silver' : grade === 'UR' ? 'gold' : grade === 'SSR' ? 'purple' : 'blue'
        const level = unit.hero === arakiId ? 20 : roadLevel(inventory, unit.hero)
        node('grade_' + k).set({ frame: 'item_' + tone })
        node('face_' + k).set({ src })
        value('level_' + k, guest ? '' : 'Lv.' + level)
        value('name_' + k, unit.name)
        value('points_' + k, assisted?scoreValue(unit[stat]):unit[stat].toLocaleString('zh-CN'))
        show('bar_' + k, stat === 'damage')
        show('taken_bar_' + k, stat === 'taken')
        node((stat === 'taken' ? 'taken_bar_' : 'bar_') + k).set({ value: unit[stat], max })
      }
    }
    // The rider battle opens on stats. Prime the pxui texture cache here so
    // switching to its ten rewards does not flash empty frames on a cold save.
    if (won) show('prizes_preload', !!report.roadRewards && assisted)
    for (const tab of tabs) tap(tab, () => {
      if (won) show('prizes_preload', false)
      fx('uiTap'); select(tab)
    })
    select(won&&assisted?'stats':'prizes')
    return ['ceremony_' + area]
  }

  function reward(title: string, pay: Cost, next?: string, buttons: Button[] = [], note = '', bonus: Prize[] = [], after: Prize[] = []) {
    const { value, show, footer, prizes } = handles('reward')
    value('title', title)
    value('note', note)
    show('note', !!note)
    const items=[...bonus,...resources(pay),...after]
    prizes(items)
    if(next)remember?.('reward',items)
    footer(buttons, next)
    return ['ceremony_reward']
  }
  function construction(s: State, page: string) {
    const { node, value, show, footer } = handles('built')
    const built = page === '营造回执', pacified = page === '平定' && !!s.land
    if (built && !structure) return
    const rows = built && structure ? gainRows(s, structure.id, structure.level - 1) :
      (pacified && s.land ? [
        ['主线', s.step + ' / ' + mainQuestCount],
        ['收复地块', s.land.seals.length + ' / ' + zones.length],
        ['已训练步兵', s.land.trained.reduce((n, v) => n + v, 0).toString()],
      ] : [
        ['收复街区', s.campaign.cleared + ' / ' + zones.length],
        ['战斗与宝箱', s.campaign.won.length + ' / ' + points.length],
      ]).map(([title, next]) => ({ title, old: '', next }))
    node('emblem').set({ src: asset(pacified ? 'ceremony-win' : 'ceremony-built') })
    value('title', built ? structure!.level > 1 ? '升级成功' : '建造完成' : pacified ? '银川重归清流' : '赤松与银川')
    value('subtitle', built ? structure!.name : pacified ? '宗兵卫落网，银川通水。赤松和银川的乡亲从此守望相助。' : '征战记录')
    show('subtitle', !pacified)
    show('peace', pacified)
    for (let i = 0; i < 4; i++) {
      const row = rows[i]
      show('row_' + i, !!row)
      if (!row) continue
      value('label_' + i, row.title)
      value('old_' + i, row.old)
      show('arrow_' + i, built)
      value('new_' + i, row.next)
    }
    if (built) footer([], '关')
    else footer(pacified ? [['关','返回城下'],['战报','查看战报']] : [['关','回城']])
    return ['ceremony_built']
  }
  function hire(s: State, page: string) {
    const mine = page === '铁山招工' || page === '矿师入职'
    const count = mine ? 1 : workerReward(s), staff = warehouses.map(w => buildings[w.site])
    const { node, value, show, tap } = handles('hire')
    if (!count) return
    const group = mine ? undefined : contracts(s), single = page !== '招工' && page !== '铁山招工'
    const guards = page.startsWith('库管-') && !group && count === 3, index = +page.split('-')[1]
    // The farmer uses the same portrait on the receipt, recruitment card and first occupied slot.
    // Quote the farm's own production rules. No stock or worker is credited on preview.
    const farmer = count === 1, riding = !!group && count === 2, trades = !!group && count === 3
    const receipt = !single && (farmer || !!group || count === 3)
    const jobTitle = mine ? '矿师入职' : '农夫入职'
    const post = page === '矿师入职' ? {
      person: buildings[0].staff, name: buildings[0].name,
      effect: '派驻后每小时产出铁砂 +' + (3600 * mineRate(s)).toLocaleString('zh-CN', {maximumFractionDigits: 2}),
    } : page === '新农夫' ? {
      person: riceHand, name: '稻田',
      effect: '派驻后每小时产出稻米 +' + (3600 * rates({...s, assigned: {...s.assigned, farm: true}}).farm).toLocaleString('zh-CN', {maximumFractionDigits: 2}),
    } : guards && staff[index] ? {
      person: staff[index].staff, name: staff[index].name,
      effect: warehouses[index].resource + '保护 +' + warehouses[index].bonus + '%',
    } : single ? group?.[index] : undefined
    if (page.startsWith('库管-') && !post && !(guards && staff[index]) || page === '新农夫' && count !== 1) return
    const people = mine ? [buildings[0].staff] : group ? group.map(p => p.person) : guards ? [staff[index].staff] : count === 3 ? staff.map(site => site.staff) :
      count === 2 ? [millHand, worker('142-work', '工匠')] : [riceHand]
    value('title', farmer && single ? jobTitle : post ? '新职人 ' + (index + 1) + ' / ' + count : guards ? '新库管 ' + (index + 1) + ' / 3' : single ? '农夫入职' : '恭喜获得')
    show('staff', !post)
    show('contract', !!post)
    show('crest', !post)
    show('contract_title', !!post)
    if (post) value('contract_title', farmer ? jobTitle : (guards ? '新库管 ' : '新职人 ') + (index + 1) + ' / ' + count)
    if (post) {
      node('contract').set({ frame: riding ? index ? 'item_green' : 'item_silver' : guards ? index === 2 ? 'item_green' : 'item_silver' : trades ? index === 0 ? 'item_green' : 'item_silver' : count === 4 ? 'item_silver' : 'b_row' })
      node('contract_portrait').set({ src: asset(workerPortrait(post.person)) })
      value('contract_name', post.person.fullName)
      value('contract_job', post.name + ' · ' + post.person.job)
      show('contract_bonus',!!post.effect)
      value('contract_bonus', post.effect)
    } else for (let i = 0; i < 4; i++) {
      const person = people[i]
      show('worker_' + i, !!person)
      if (!person) continue
      const keepers = count === 3 && !group
      const compact = count === 4 || trades, width = trades ? 84 : keepers ? 80 : farmer ? 98 : compact ? 76 : 122
      const frame = riding ? i ? 'item_green' : 'item_silver' : keepers ? i === 2 ? 'item_green' : 'item_silver' : trades && !i ? 'item_green' : farmer || compact ? 'item_silver' : 'nav'
      node('worker_' + i).set({ frame, w: width, h: farmer || keepers || compact ? width : 190 })
      node('portrait_' + i).set({ src: asset(workerPortrait(person)), w: width - 6, h: keepers ? 71 : farmer ? 87 : compact ? width - 8 : 120 })
      node('worker_name_' + i).set({ w: width - 8, y: keepers ? 82 : farmer ? 102 : compact ? width + 2 : 128, h: farmer || compact || keepers ? 28 : 52 })
      value('worker_name_' + i, single ? person.fullName + '\n' + (guards ? staff[index].name : '稻田') + ' · ' + person.job :
        farmer || count >= 3 ? person.fullName : appointment(person))
    }
    tap('backdrop', receipt ? '领取工人' : '')
    node('claim').set({ frame: receipt ? '' : single ? 'b_gold' : 'b_red', color: single ? '#37291f' : '#fff1d4', fontSize: receipt ? 12 : 24 })
    value('claim', single ? '确认' : receipt ? '点击屏幕继续' : '领取')
    tap('claim', '领取工人')
    return ['ceremony_hire']
  }

  return (s: State, id: string, demo: boolean, _html = ''): string[] | undefined => {
    if (id === '战斗胜利' || id === '战斗失败') return activeReport && battle(activeReport)
    if (id === '回报' && award) return reward('恭喜获得', award.pay, award.go, [], '', award.bonus)
    if (id === '铁山招工' || id === '矿师入职') return hire(s, id)
    if (id === '讨捕领赏') {
      const xp = bountyXp(2)
      const extra: Prize[] = xp ? [{ name: '修行经验', amount: xp, art: 'assets/star.webp', tone: 'green', description: '用于提升家臣等级。', owned: readRosterXp(demo) }] : []
      return reward('讨捕之赏', bountyPay, 'continue', [], '', [], extra)
    }
    if (id === '守城章赏') return reward('恭喜获得', defensePay, 'continue')
    if (id === '铁山章赏') return reward('恭喜获得', firstChapterPay, 'continue')
    if (id === '铁山入库') return reward('恭喜获得', mineCollectPay, 'exit')
    if (id === '入库单-gift') return reward('恭喜获得', firstGift, '关')
    const supply = /^入库单-(\d+)(-l-\w+)?$/.exec(id)
    if (supply) return reward('恭喜获得', supplyPack(+supply[1]), supply[2]?.slice(1) || '背包')
    if (id === '首礼') return reward('上任礼物', firstGift, undefined, [['领礼', s.gift ? '已领取' : '收下贺礼', !s.gift], ['关', '返回']])
    if (id === '祭典') return reward('丰收祭', festivalPay, undefined, [
      ['开祭', s.festival ? Math.ceil(s.festival) + ' 秒后可办' : '举办祭典', s.festival <= 0 && s.stock.food >= 20], ['关','返回'],
    ], '消耗稻米 20')
    if (id === '竣工') return reward('赤松开城', openingPay(38), undefined, [
      ['审案','审理黑田佐助案'],['wing','前往医馆'],['world','前往大地图'],['关','留在城中'],
    ], '天守阁升至二级。奉行所门外传来一阵喧哗。')
    if (id === '营造回执' || id === '战报' || (id === '平定' && s.land)) return construction(s, id)
    if (id === '招工' || id === '新农夫' || id.startsWith('库管-')) return hire(s, id)
  }
}
