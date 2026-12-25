import {inspectObject} from './inspection-input.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {demonstration} from '../src/game.ts'

const capture=process.argv.includes('--capture')
if(capture)mkdirSync('art/play',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:432,height:768},hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(60000)
  page.setDefaultNavigationTimeout(120000)
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
  const button=id=>page.locator('.judgment [data-case="'+id+'"]')
  const click=id=>button(id).tap()
  async function readUntil(id){
    const text=[]
    await page.locator('.judgment:not([hidden])').waitFor()
    while(await button('next').isVisible()){
      assert.ok(text.length<24)
      text.push(await page.locator('.jc-tale').textContent())
      const range=(await button('next').textContent()).includes('驯马场')
      await click('next')
      if(range)await inspectObject(page,'range')
    }
    await button(id).first().waitFor()
    return text.join('')
  }
  async function shot(name){
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    // A busy GPU can start the panel's entry transition well after the click.
    await page.locator('.judgment').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)).then(()=>true))
    await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.judgment')).opacity)===1)
    const metrics=await page.locator('.judgment').evaluate(el=>{
      const b=el.getBoundingClientRect()
      const overlap=[...el.querySelectorAll('button')].some(item=>{
        const r=item.getBoundingClientRect()
        return r.left<b.left||r.right>b.right||r.bottom>b.bottom||r.top<b.top||item.scrollWidth>item.clientWidth+2
      })
      return [el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth,overlap,b.width,b.height]
    })
    assert.deepEqual(metrics.slice(0,3),[0,0,false],name+' layout '+JSON.stringify(metrics))
    assert.ok(metrics[3]>430&&metrics[4]>765,name+' should cover the game')
    if(capture)await page.screenshot({path:'art/play/'+name+'.png',animations:'disabled'})
  }
  await page.addInitScript(()=>{
    const data=sessionStorage.getItem('trial-fixture')
    if(data){
      sessionStorage.removeItem('trial-fixture')
      localStorage.setItem('akamatsu-story-v2',data)
    }
  })
  await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off')
  await page.waitForSelector('main[data-step="0"]')
  const s=demonstration()
  delete s.trial // Exercise a pre-case save on the story slot.
  assert.equal(s.step,38)
  assert.equal(s.scene,'city')
  assert.equal(s.campaign.opened,0)
  await page.evaluate(data=>sessionStorage.setItem('trial-fixture',JSON.stringify(data)),s)
  await page.reload()
  await page.waitForSelector('main[data-step="38"][data-scene=city]')
  await page.keyboard.press('Space')
  assert.match(await readUntil('seal'),/黑田佐助/)
  await shot('court')
  assert.equal(await button('ledger').isDisabled(),true)
  await click('seal')
  assert.equal((await save()).trial.evidence,0)
  await inspectObject(page,'aya')
  await page.locator('.jc-head [data-case=exit]').tap()
  await page.locator('.judgment').waitFor({state:'detached'})
  assert.equal((await save()).trial.evidence,1)
  await page.keyboard.press('Space')
  await button('ledger').waitFor()
  assert.equal(await button('seal').isDisabled(),true)
  assert.equal(await button('ledger').isEnabled(),true)
  await click('ledger')
  assert.equal((await save()).trial.evidence,1)
  await inspectObject(page,'marks')
  await button('escort').waitFor()
  await shot('verdict')
  await click('escort')
  assert.match(await readUntil('pledge'),/三箭全中靶心/)
  await click('pledge')
  assert.ok((await save()).land.members.includes(170))
  assert.match(await readUntil('bridge'),/炸了他的铁山/)
  await click('bridge')
  assert.match(await readUntil('battle'),/朝仓义胤/)
  await click('battle')
  await page.locator('#battle[data-phase=formation]').waitFor()
  assert.equal(await page.locator('.judgment').isVisible(),false)
  for(const action of ['auto','start','skip'])await page.locator('[data-battle='+action+']').tap()
  await page.locator('#battle:is([data-phase=won],[data-phase=lost])').waitFor()
  assert.equal(await page.locator('#battle').getAttribute('data-phase'),'won')
  await page.locator('[data-battle=confirm]').tap()
  await page.locator('#battle').waitFor({state:'detached'})
  assert.match(await readUntil('repair'),/大公子已经关进重牢/)
  await shot('mine')
  for(const action of ['repair','recruit','assign'])await click(action)
  const before=await save()
  assert.equal(before.trial.done,false)
  await click('collect')
  assert.match(await page.locator('.jc-tale').textContent(),/已过秤入库/)
  await page.locator('.jc-choices [data-case=exit]').tap()
  await page.locator('.judgment').waitFor({state:'detached'})
  const paid=await save()
  assert.equal(paid.step,43)
  assert.deepEqual(paid.land.done,[39,40,41,42,43])
  assert.equal(paid.trial.done,true)
  assert.equal(paid.trial.ruling,'escort')
  assert.equal(paid.campaign.levels[0],1)
  assert.deepEqual(paid.campaign.fixed,[0])
  assert.deepEqual(paid.campaign.workers,[0])
  assert.equal(paid.stock.iron-before.stock.iron,120)
  assert.equal(paid.stock.jade-before.stock.jade,8)
  assert.equal(paid.stock.wood-before.stock.wood,30)
  const skip=async id=>{
    await page.waitForSelector('main[data-talk="'+id+'"]')
    await page.keyboard.press('Escape')
  }
  await skip('iron')
  const letter=page.locator('button[data-act^="办妥-"]')
  await letter.waitFor()
  assert.match(await letter.textContent(),/收下这封信/)
  await letter.tap()
  await skip('east')
  await page.waitForSelector('main[data-scene=room][data-quest="44"]')
  assert.equal((await save()).campaign.opened,0)
  assert.equal(await page.locator('.judgment').count(),0)
  assert.deepEqual(errors,[])
  console.log('Passed court evidence, resume, ruling, mine battle, first harvest and guided east wing opening')
}finally{await browser.close()}
