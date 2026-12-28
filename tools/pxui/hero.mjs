// Editable pxui proposals. All data and coordinates here are in art pixels.
const cream = '#fff4d5', amber = '#ffda81', pale = '#c2d7e7', navy = '#0c1c2f'
const face = i => 'hero-face-' + i
const repeat = (n, make) => Array.from({ length: n }, (_, i) => make(i))
const screen = children => ({ visible: false, attach: 'column', z: 70, children })
const bottom = { ay: 'bottom' }
const width = 412
function parts(area) {
  const key = name => 'hero_' + area + '_' + name
  const box = (name, type, x, y, w, h, attrs) => ({ id: key(name), type, x, y, w, h, ...attrs })
  const group = (id, x, y, w, h, children, o) => box(id, 'group', x, y, w, h, { children, ...o })
  const block = (id, x, y, w, h, fill, o) => box(id, 'group', x, y, w, h, { fill, ...o })
  const image = (id, x, y, w, h, icon, o) => box(id, 'image', x, y, w, h, { src: 'assets/' + icon + '.webp', fit: 'contain', ...o })
  const fade = (id, x, y, w, h, mask, tint, o) => box(id, 'image', x, y, w, h, { src: 'assets/hero-' + mask + '.png', tint, ...o })
  const text = (id, x, y, w, h, text, fontSize = 12, color = cream, o) =>
    box(id, 'text', x, y, w, h, { text, fontSize, color, align: 'center', valign: 'center', outline: '#131523', ...o })
  const value = (id, x, y, w, h, example, fontSize = 12, color = cream, o) =>
    text(id, x, y, w, h, '{value}', fontSize, color, { mock: { value: example }, ...o })
  const button = (id, x, y, w, h, label, frame = 'button', o) =>
    box(id, 'button', x, y, w, h, { label, frame, color: cream, subColor: cream, fontSize: 24, subSize: 12, outline: '#391906', ...o })
  const action = (id, x, y, w, h, label, sub, frame = 'gold', o) =>
    button(id, x, y, w, h, '{label}', frame, { sub: '{sub}', mock: { label, sub }, ...o })
  const dot = (id, x, y) => group(id, x, y, 14, 14, [], { frame: 'badge', anim: 'pulse' })
  const back = () => button('back', 4, 1, 47, 47, '←', '', { fontSize: 36, outline: '#593416' })
  const layer = () => [
    block('blocker', 0, 0, 'fill', 'fill', navy, { pe: true }),
    image('veranda', 0, 0, 'fill', 'fill', 'hero-veranda', { fit: 'stretch' }),
  ]
  const stars = (id, x, y, size, count = 5) => group(id, x, y, count * size, size,
    repeat(count, j => image(id + '_' + j, size * j, 0, size, size, 'mono-star', { tint: j ? '#9ea7b8' : '#ffcb37', opacity: j ? .6 : 1 })))
  return { box, group, block, image, fade, text, value, button, action, dot, back, layer, stars }
}

function roster() {
  const { group, block, image, fade, text, value, button, dot, back, layer, stars } = parts('list')
  const tabs = ['全部', '前卫', '远攻', '医治']
  const icons = ['', 'armor', 'bow', 'herb']
  const rarity = ['UR', 'SSR', 'SSR', 'SR', 'UR', 'SR']
  const names = ['景久', '千代', '源藏', '重信', '玄次', '弥七']
  const card = i => {
    const id = 'card_' + i, q = rarity[i]
    const tint = { UR: '#b76017', SSR: '#7f4883', SR: '#245477' }[q]
    const faceColor = { UR: '#ffd466', SSR: '#db92e3', SR: '#7ec5e3' }[q]
    const joined = i !== 2 && i !== 5
    return group(id, 0, 0, 94, 143, [
      block(id + '_edge', 0, 0, 94, 143, '#fedc96'),
      block(id + '_base', 2, 2, 90, 139, tint),
      fade(id + '_tone', 2, 2, 90, 129, 'shade', faceColor),
      fade(id + '_light', 2, 5, 90, 95, 'glow', '#fff3cbda'),
      image(id + '_face', 1, 12, 92, 96, face(i)),
      fade(id + '_shade', 2, 51, 90, 90, 'fade', '#1e120afa'),
      value(id + '_rarity', 2, 2, 35, 18, q, 12, faceColor, { fill:'#221b17ed' }),
      value(id + '_slot', 4, 64, 18, 18, 4, 12, cream, { frame:'b_pine', visible: i === 0 }),
      value(id + '_status', 1, 86, 92, 20, names[i]),
      value(id + '_grade', 2, 104, 90, 16, joined ? 'Lv.1' : '点击招募',12,amber),
      { ...stars(id + '_stars', 2, 120, 18), visible: joined },
      value(id + '_pieces', 1, 118, 92, 21, '碎片 10 / 10', 12, cream, { visible: !joined }),
      dot(id + '_dot', 81, -4),
    ], { pe: true })
  }
  return screen([
    ...layer(),
    block('veil', 0, 0, 'fill', 'fill', '#39251956'),
    fade('shadow', 0, 0, 412, 520, 'shade', '#281f18e6'),
    fade('foot', 0, 0, 412, 166, 'fade', '#181816ee', bottom),
    group('head', 0, 0, width, 61, [
      back(), image('heading_mark',135,5,142,48,'b-heading'),
      text('heading', 138, 0, 136, 59, '家臣', 24, cream, { outline:'' }),
      group('formation', 320, 1, 86, 47, [
        image('horse', 43, 4, 39, 38, 'hero-horse'), text('formation_title', 6, 0, 36, 47, '编队'),
      ], { pe: true }),
    ], { frame: 'header' }),
    ...tabs.map((label, i) => group('filter_' + i, 10 + 98 * i, 72, 96, 40, [
      ...(i ? [image('filter_icon_' + i, 13, 6, 27, 27, 'hero-' + icons[i])] : []),
      text('filter_label_' + i, i ? 43 : 0, 0, i ? 36 : 96, 40, label, 12),
    ], { frame: i ? 'nav' : 'gold', pe: true })),
    group('page', 6, 118, 400, 'fill', [], { ay: 'stretch', b: 81 }),
    group('cards', 13, 130, 386, 300, repeat(6, card), { layout: { dir: 'row', gap: 3, wrap: true } }),
    image('count_ornament',120,436,172,52,'b-heading'),
    value('owned',131,473,150,25,'已加入  4 / 6',12,cream),
    text('error', 20, 238, 372, 60, '无法读取战斗存档', 24, amber, { visible: false }),
    button('recruit', 86, 22, 240, 49, '　招募家臣', 'b_red', {
      ...bottom, children: [image('lantern', 35, 0, 46, 46, 'b-icon-lantern')],
    }),
  ])
}

export const screens = { hero_list: roster() }

const pages = ['attr', 'rank', 'skill', 'awake']
const skillIcons = ['bow', 'sword', 'armor', 'herb', 'drum']
function bonuses(p, x, y) {
  const { group, image, value } = p
  return repeat(3, i => group('bonus_' + i, x, y + 21 * i, 282, 20, [
    image('bonus_icon_' + i, 0, 0, 19, 19, 'hero-star'),
    value('bonus_effect_' + i, 25, 0, 253, 20, [1, 5, 10][i] + ' 星　战技威力 +5%', 12, amber, { align: 'left' }),
  ], { opacity: i ? .65 : 1 }))
}

function skillSlot(p, i, preview) {
  const id = 'slot_' + i, locked = i > 0, right = i % 2 || i === 4
  const { group, image, value, stars } = p
  return group(id, preview ? 0 : right ? 334 : 12, preview ? 0 : 96 + Math.floor(i / 2) * 78, 64, 64, [
    image(id + '_icon', 8, preview ? 2 : 15, 48, 48, 'hero-' + skillIcons[i], { opacity: locked ? .55 : 1 }),
    ...(preview ? [
      { ...stars(id + '_stars', 8, 45, 16, 3), visible: !locked },
      image(id + '_lock', 34, 35, 26, 26, 'hero-lock', { visible: locked }),
    ] : [
      value(id + '_state', 0, 2, 64, 17, locked ? '未解锁' : '1 级'),
      group(id + '_mark', -4, -4, 72, 72, [], { frame: 'thin', visible: !i }),
    ]),
  ], { pe: true, frame: locked ? 'seal_ink' : 'item_gold' })
}
function gear(p) {
  const { group, image, text } = p
  return ['太刀', '胴丸', '军扇', '阵太鼓'].map((name, i) => {
    const id = 'gear_' + i
    return group(id, i % 2 ? 330 : 14, i > 1 ? 213 : 133, 68, 68, [
      image(id + '_icon', 11, 4, 47, 45, 'hero-' + ['blade', 'armor', 'fan', 'drum'][i]),
      text(id + '_name', 0, 46, 68, 19, name),
      text(id + '_add', 46, -3, 24, 24, '+', 24, '#baffb6'),
      text(id + '_on', 38, -4, 34, 18, '已穿', 12, '#ffea98', { fill: '#412011dc', visible: false }),
    ], { pe: true, frame: 'seal_ink' })
  })
}
function attributes(p) {
  const { group, block, text, value, stars } = p
  return [
    value('rarity', 47, 8, 49, 26, 'UR', 12, '#4a2a11', {frame:'b_gold'}),
    value('level', 102, 3, 71, 37, '1 级', 24, '#a33720'),
    stars('stars', 181, 8, 23),
    block('line', 10, 45, 360, 1, '#c4a57075'),
    ...['攻击', '体力', '防御', '带兵量'].map((label, i) =>
      group('stat_' + i, 6 + i * 92, 50, 92, 68, [
        ...(i ? [block('sep_' + i, 0, 6, 1, 48, '#c4a57068')] : []),
        text('stat_label_' + i, 1, 0, 91, 22, label, 12, '#644830'),
        value('stat_value_' + i, 1, 24, 91, 32, [147, 919, 45, 105][i], 24, '#33251b'),
      ])),
  ]
}

function promotion(p, awake) {
  const { group, block, text, value, stars } = p
  return [
    ...(awake ? [] : [stars('stars', 24, 10, 23)]),
    value('progress', awake ? 0 : 145, 5, awake ? 380 : 218, 34, awake ? '觉醒 0 / 10' : '1 星 0 / 5 阶', 24, '#a33720'),
    block('line', 10, 45, 360, 1, '#c4a57075'),
    ...['攻击', '体力', '防御'].map((label, i) =>
      group('stat_' + i, 24, 50 + i * 28, 332, 28, [
        text('stat_label_' + i, 0, 1, 66, 26, label, 12, '#644830', { align: 'left' }),
        value('stat_value_' + i, 69, 1, 105, 26, [147, 919, 45][i], 24, '#33251b', { align: 'right' }),
        text('arrow_' + i, 189, 0, 34, 28, '→', 24, '#447c60'),
        value('next_' + i, 226, 1, 105, 26, [153, 955, 47][i], 24, '#22705c', { align: 'right' }),
      ])),
    ...(awake ? [] : [group('previews', 10, 144, 360, 64, repeat(5, i => skillSlot(p, i, true)), {
      layout: { dir: 'row', gap: 5, justify: 'center' },
    })]),
  ]
}
function skillData(p) {
  const { group, block, text, value } = p
  return [
    value('heading', 4, 5, 372, 34, '月轮矢 1 / 30 级', 24, '#a33720'),
    block('line', 10, 43, 360, 1, '#c4a57075'),
    value('type', 18, 47, 344, 18, '自动施放', 12, '#266255', { align: 'left' }),
    value('hint', 18, 67, 344, 27, '向三名敌人各射出一支破甲箭。战技威力 100%', 12, '#342617', { wrap: true }),
    block('division', 18, 98, 344, 1, '#9ab1c862'),
    ...repeat(3,i=>group('bonus_'+i,5+i*124,103,122,60,[
      ...(i?[block('bonus_edge_'+i,0,4,1,44,'#dfc9a4')]:[]),
      p.image('bonus_icon_'+i,53,0,17,17,'hero-star'),
      value('bonus_effect_'+i,4,19,114,36,[1,5,10][i]+' 星　战技威力 +5%',12,'#744326',{wrap:true}),
    ])),
  ]
}
function resources(p) {
  const { group, image, value } = p
  return group('resources', 0, 0, 380, 30, [
    image('exp_icon', 55, 3, 24, 24, 'star'),
    value('exp', 84, 0, 96, 30, '经验 80', 12, '#35271e', { align: 'left' }),
    image('book_icon', 196, 3, 24, 24, 'book'),
    value('books', 225, 0, 134, 30, '技能书 1,200', 12, '#35271e', { align: 'left' }),
  ], bottom)
}

function rankActions(p) {
  const { group, block, image, value, button, action } = p
  return [
    group('costs', 0, 225, 380, 125, [
      block('blend_bg', 0, 0, 186, 36, '#f0dfc1'),
      image('wild', 6, 4, 28, 28, 'wild'),
      value('wild_count', 35, 3, 55, 30, '24 / 0',12,'#39271b'),
      value('plus', 86, 0, 15, 36, '+',12,'#39271b'),
      image('mixed_face', 103, 4, 28, 28, face(0)),
      value('mixed_count', 132, 3, 52, 30, '7 / 3',12,'#39271b'),
      block('own_bg', 194, 0, 186, 36, '#f0dfc1'),
      image('own_face', 240, 4, 28, 28, face(0)),
      value('own_count', 270, 3, 86, 30, '7 / 3',12,'#39271b'),
      button('mixed', 0, 40, 186, 50, '通用升星', 'b_pine'),
      button('star', 194, 40, 186, 50, '升星', 'b_red'),
      button('drill', 66, 91, 248, 36, '武场演习 · 获取碎片', '', { fontSize: 12, color: '#9e3721' }),
    ]),
    action('main', 80, 253, 220, 55, '招募', '专属碎片 10 / 10', 'gold', { visible: false }),
  ]
}

function detail(page) {
  const area = pages[page], p = parts(area)
  const { group, block, fade, image, text, value, button, action, layer } = p
  const cardHeight = [124, 218, 178, 148][page]
  const height = [254, 352, 276, 246][page]
  const content = page === 0 ? attributes(p) : page === 2 ? skillData(p) : promotion(p, page === 3)
  const extra = page === 0 ? gear(p) : page === 2 ? repeat(5, i => skillSlot(p, i, false)) : []
  const result=screen([
    ...layer(),
    ...(page===3?[fade('aura',34,82,344,344,'glow','#efbd62')]:[]),
    image('full', -19, 80, 450, 675, 'hero-full-0'),
    image('bust', 16, 88, 380, 'fill', 'hero-bust-3', { ay: 'stretch', b: height + 51, valign: 'bottom', visible: false }),
    fade('dusk', 0, height+52, 412, 104, 'fade', '#2d1911b0', bottom),
    block('base', 0, 0, 412, height+63, '#fbf0d8', bottom),
    block('paper_edge', 0, height+62, 412, 1, '#c69259', bottom),
    group('top',0,0,412,65,[],{frame:'b_ink'}),
    button('back',4,5,51,53,'','',{children:[image('back_icon',6,7,37,37,'mono-back',{tint:cream})]}),
    image('heading_mark',38,4,336,54,'b-heading',{fit:'stretch'}),
    value('name', 46, 2, 320, 57, '赤松景久', 24, cream),
    fade('job_bg', 125, 65, 162, 25, 'band', '#242321f7'),
    image('job_icon', 148, 67, 20, 20, 'fan'),
    value('job', 171, 65, 97, 24, '奉行 · 后阵'),
    ...extra,
    button('prev', 4, height + 48, 49, 51, '←', '', { ...bottom, fontSize: 36, visible: false }),
    button('next', 359, height + 48, 49, 51, '→', '', { ...bottom, fontSize: 36 }),
    group('power', 120, height + 46, 172, 36, [
      group('power_bg',0,0,172,36,[],{frame:'seal_ink'}),
      image('power_icon', 18, 3, 30, 30, 'hero-sword'),
      value('strength', 57, 0, 106, 36, '352', 24, amber, { align: 'left' }),
    ], bottom),
    group('sheet', 16, 56, 380, height, [
      group('card', 0, 8, 380, cardHeight, [block('table_paper',7,45,366,page===0?64:91,'#f4e5c8'),...content]),
      ...(page === 1 ? rankActions(p) : [
        group('actions', 0, cardHeight + 12, 380, 54, [
          action('main', 0, 0, 186, 54, '升级', page === 2 ? '技能书 1,200 / 100' : '35 经验'),
          ...(page === 0 ? [action('train', 0, 0, 186, 54, '修习武艺', '铜钱 150 · 稻米 25', 'b_pine')] : []),
        ], { layout: { dir: 'row', gap: 8, justify: 'center' } }),
        ...(page === 0 ? [value('training', 0, 194, 380, 24, '奉行武艺 1 段　修习后我军战力 +35', 12, '#663c26')] : []),
        resources(p),
      ]),
    ], bottom),
    group('tabs', 0, 0, 412, 47, ['属性', '星级', '技能', '觉醒'].map((title, i) =>
      button('tab_' + i, 0, 0, 'fill', 47, title, '', { fill:page===i?'#a33420':'#39312a',visible: i !== 3 || page === 3 })),
    { ...bottom, fill:'#785332', layout: { dir: 'row', align: 'end', gap: 1 } }),
  ])
  // Flat ink labels belong only to these four pages. The roster and tips use their own frames.
  function finish(n){
    if(n.type==='button'||n.type==='text')n.outline=null
    n.children?.forEach(finish)
  }
  result.children.forEach(finish)
  return result
}
for (const [page, name] of pages.entries()) screens['hero_' + name] = detail(page)

function skillTip() {
  const p = parts('tip')
  const { group, block, text, value, button } = p
  return screen([
    block('dismiss', 0, 0, 'fill', 'fill', '#09142142', { pe: true }),
    group('card', 30, 277, 352, 187, [
      value('heading', 15, 7, 294, 33, '兵法　未解锁', 24, amber, { align: 'left' }),
      button('close', 305, 2, 43, 42, '×', ''),
      block('rule', 14, 44, 324, 1, '#9eb8d373'),
      value('description', 15, 47, 322, 34, '被动　战斗中攻击提升 4%', 12, cream, { wrap: true, align: 'left' }),
      value('gate', 15, 82, 322, 20, '达到 5 级后解锁', 12, amber, { align: 'left' }),
      block('divider', 14, 105, 324, 1, '#9eb8d373'),
      ...bonuses(p, 15, 111),
      ...[4, 5].flatMap(n => repeat(n, i => text('arrow_' + n + '_' + i, 164 + (i - (n - 1) / 2) * 70, 180, 24, 18, '◆', 12, '#ffd991', { visible: n === 5 && i === 1 }))),
    ], { ...bottom, frame: 'nav', pe: true }),
  ])
}
screens.hero_tip = skillTip()


function pub() {
  const { group, block, image, fade, text, value, action, dot, layer, back } = parts('pub')
  return screen([
    ...layer(),
    block('haze', 0, 0, 412, 'fill', '#94360439'),
    fade('light', 0, 47, 412, 410, 'glow', '#ffda79ba'),
    fade('shadow', 0, 0, 412, 235, 'shade', '#451a0cdd'),
    group('head', 0, 0, 412, 51, [
      back(), text('title', 53, 1, 103, 47, '赤松酒屋', 24),
      block('wallet', 181, 11, 219, 27, '#111321c5'),
      image('ticket_icon', 178, 9, 31, 31, 'hero-slips'),
      value('tickets', 210, 7, 86, 36, '招募券 10', 12, cream, { align: 'left' }),
      image('jade_icon', 299, 11, 25, 25, 'gem'),
      value('jade', 328, 7, 73, 36, '勾玉 55', 12, cream, { align: 'left' }),
    ], { fill: '#642c1bdd' }),
    group('deal', 9, 57, 394, 74, [
      text('deal_title', 6, 0, 113, 74, '每日特惠', 24),
      ...['hero-slips', 'book', 'wild'].map((item, i) =>
        group('deal_item_' + i, 121 + 56 * i, 11, 52, 52, [
          block('deal_bg_' + i, 2, 2, 48, 48, ['#9b59af', '#498659', '#e89836'][i]),
          image('deal_image_' + i, 3, 2, 46, 47, item),
          value('deal_amount_' + i, 3, 32, 44, 17, [5, 100, 2][i], 12, '#fffcef', { align: 'right' }),
        ], { fill: '#fff2bb' })),
      block('deal_pill', 300, 18, 79, 38, '#7b3609d9'),
      image('deal_gem', 306, 23, 27, 27, 'gem'),
      value('deal_price', 330, 18, 43, 38, '6', 24),
      text('deal_done', 300, 18, 79, 38, '已兑换', 12, cream, { visible: false }),
    ], { frame: 'gold', pe: true }),
    image('lead', 9, 141, 394, 'fill', 'hero-bust-2', { ay: 'stretch', b: 190 }),
    ...['info', 'box10', 'box50'].map((id, i) =>
      group(id, 10, 146 + i * 84, 76, 80, [
        image(id + '_art', 9, 2, 58, 57, i ? 'gift' : 'quest'),
        fade(id + '_strip', 0, 57, 76, 21, 'band', '#200e07e6'),
        value(id + '_caption', 0, 57, 76, 21, ['卡池详情', '0/10', '0/50'][i]),
        ...(i ? [{ ...dot(id + '_dot', 55, 0), visible: false }] : []),
      ], { pe: true })),
    group('nameplate', 348, 158, 44, 188, [
      block('rim', 2, 2, 40, 184, '#501e0ffa'),
      value('job', 7, 7, 30, 58, '老\n牢\n番', 12, cream),
      value('name', 6, 60, 32, 116, '大\n场\n源\n藏', 24, '#ffe49b'),
    ], { fill: '#edbe73' }),
    fade('foot', 0, 193, 412, 139, 'fade', '#3c190e', bottom),
    block('base', 0, 0, 412, 194, '#3c190e', bottom),
    group('offer', 0, 0, 412, 285, [
      fade('context_bg', 0, 0, 412, 59, 'band', '#261008d9'),
      group('context', 8, 0, 396, 59, [
        ...repeat(2, i => group('pick_' + i, 0, 0, 45, 45, [
          image('pick_face_' + i, 2, 2, 41, 41, face(i ? 5 : 2)),
        ], { frame: i ? 'button' : 'gold', pe: true })),
        value('note', 0, 0, 'fill', 56, '专属碎片　0 / 10', 12, cream, { wrap: true }),
        action('context_go', 0, 0, 120, 40, '演习获取碎片', '', 'red', { fontSize: 12 }),
      ], { layout: { dir: 'row', gap: 5, align: 'center' } }),
      value('free', 12, 60, 388, 29, '已加入家臣 4　·　本次免费', 12, '#ffe6ac'),
      action('once', 20, 92, 178, 60, '招募一次', '免费', 'button'),
      action('ten', 214, 92, 178, 60, '招募10次', '招募券 × 10'),
      block('tabs_bg', 0, 173, 412, 112, '#24130d'),
      block('tabs_edge', 0, 172, 412, 1, '#dfb068'),
      ...['家臣招募', '工匠招募'].map((title, i) => group('pool_' + i, 24 + 190 * i, 189, 174, 80, [
        image('pool_icon_' + i, 40, 4, 94, 73, i ? 'hero-bust-6' : face(2)),
        fade('pool_shade_' + i, 3, 28, 168, 48, 'fade', '#251305fa'),
        text('pool_title_' + i, 5, 42, 164, 31, title, 24),
      ], { frame: i ? 'button' : 'gold', pe: true, opacity: i ? .72 : 1 })),
    ], bottom),
  ])
}
function pubDialog() {
  const { group, block, image, text, value, button, action } = parts('dialog')
  return screen([
    block('dismiss', 0, 0, 'fill', 'fill', '#070e1bbf', { pe: true }),
    group('box', 20, 0, 372, 472, [
      value('title', 38, 10, 296, 43, '家臣招募详情', 24, amber),
      button('close', 323, 5, 42, 42, '×', ''),
      block('divider', 20, 55, 332, 1, '#ffe2a871'),
      group('content', 17, 65, 338, 336, [
        value('intro', 0, 0, 334, 'hug', '每次获得专属碎片 × 3。每人概率 1/6，十连独立抽取十次。', 12, cream, { wrap: true }),
        ...repeat(2, row => group('prizes_' + row, 0, 0, 338, 94, repeat(3, col => {
          const i = row * 3 + col
          return group('item_' + i, 0, 0, 96, 94, [
            image('pic_' + i, 15, 2, 66, 66, face(i), { fill: '#c27b38' }),
            value('label_' + i, 0, 72, 96, 19, ['景久', '千代', '源藏', '重信', '玄次', '弥七'][i], 12, amber),
          ])
        }), { layout: { dir: 'row', gap: 12, justify: 'center' } })),
        value('note', 0, 0, 330, 'hug', '集齐 10 枚专属碎片可招募，家臣加入后可用碎片升星。\n每 24 小时可免费招募一次。两池共用招募券，冷却与累计次数分别计算。', 12, pale, { wrap: true }),
      ], { layout: { dir: 'column', gap: 16, justify: 'center', align: 'center' } }),
      action('ok', 80, 401, 212, 54, '确定', ''),
    ], { frame: 'nav', ay: 'center', pe: true }),
  ])
}
screens.hero_pub = pub()
screens.hero_dialog = pubDialog()
