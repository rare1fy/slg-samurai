// Apply the cut art to new game DOM only. The game still owns the text, slots,
// disabled state, case progression, portraits, scrolling, and all click handlers.
export default function installPanels() {
  const root = document.getElementById('play')
  if (!root || root.hasAttribute('data-edo-panels')) return
  root.setAttribute('data-edo-panels', '')
  const panel = root.querySelector('#sheet > section')
  const icons = new Set(('food wood herb gem coin iron quest gift hero city world bag sword mail lantern fan ' +
    'build clinic star alliance ronin horse search potion stamp bow blade armor drum lock slips time').split(' '))
  function paintIcons(node) {
    for (const svg of node.querySelectorAll('.pict')) {
      let key = svg.querySelector('use')?.getAttribute('href')?.replace(/^#(?:edo-|ui-cut-icon-)/, '')
      // The original markup uses swords for both iron and combat.
      if (svg.closest('.row')?.querySelector('span')?.textContent.trim() === '铁砂') key = 'iron'
      if (svg.closest('[data-case="seal"]')) key = 'quest'
      if (!icons.has(key)) continue
      svg.style.setProperty('--paper-icon', 'var(--edo-icon-' + key + ')')
      svg.setAttribute('data-edo-icon', key)
      svg.setAttribute('aria-hidden', 'true')
    }
  }
  function paintPanel() {
    const heading = panel.querySelector('#heading')
    if (!heading) { delete panel.dataset.edoPanel; return }
    const title = [...heading.childNodes].find(n => n.nodeType === Node.TEXT_NODE)
    panel.dataset.edoPanel = title?.textContent.trim() || ''
    paintIcons(panel)
  }
  function paintCase(node) {
    paintIcons(node)
    const head = node.querySelector('.jc-head')
    if (!head || head.querySelector('.edo-steps')) return
    const beat = node.querySelector('.jc-line b')?.textContent
    const stages = [['验物'], ['落判'], ['查勘', '迎击'], ['复工', '修建', '招募', '派工', '收铁'], ['结案']]
    const active = stages.findIndex(s => s.includes(beat))
    if (active < 0) return
    const list = document.createElement('ol')
    list.className = 'edo-steps'
    list.setAttribute('aria-label', '案卷进度')
    stages.forEach(([label], i) => {
      const step = document.createElement('li')
      step.textContent = label
      if (i < active) step.className = 'done'
      if (i === active) step.setAttribute('aria-current', 'step')
      list.append(step)
    })
    head.append(list)
  }
  // Observe only direct children of these three hosts. The canvas HUD,
  // each character typed during dialogue, and combat ticks need no work.
  const cases = new MutationObserver(records => {
    for (const {target} of records) if (target.isConnected) paintCase(target)
  })
  function registerCase(node) {
    if (!node.matches?.('section.judgment')) return
    cases.observe(node, {childList:true})
    paintCase(node)
  }
  new MutationObserver(records => {
    for (const {addedNodes} of records) for (const node of addedNodes) registerCase(node)
  }).observe(root, {childList:true})
  root.querySelectorAll('section.judgment').forEach(registerCase)
  if (panel) {
    new MutationObserver(paintPanel).observe(panel, {childList:true})
    paintPanel()
  }
}
