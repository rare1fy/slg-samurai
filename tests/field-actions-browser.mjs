import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {demonstration,tick} from '../src/game.ts'
import {fieldPanel,handleField} from '../src/field-actions.ts'
import {symbols,itemCss} from './item-art.mjs'
import {emblems} from '../art/preview/icons.mjs'
import installPanels from '../art/edo-ui/runtime/panels.js'

// Exercise the new source screens with the existing single-file skin. No
// world renderer, new build, saved player profile, or network is required.
const path=f=>new URL('../'+f,import.meta.url)
const read=f=>readFileSync(path(f),'utf8')
const skin=read('dist/index.html').match(/<style id="edo-skin">([\s\S]*?)<\/style>/)?.[1]
assert(skin,'The existing offline skin is required')
const html='<main id="play"><svg id="defs"><defs>'+emblems('')+symbols+'</defs></svg><div id="sheet"><section></section></div></main>'
const css=['game','daily-ui','field-actions','shogun'].map(k=>{
 const file='src/'+k+'.css'
 return existsSync(path(file))?read(file):''
}).join('\n')+'\n'+itemCss+'\n'+skin
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await browser.newPage({offline:true,hasTouch:true})
 p.setDefaultTimeout(4000)
 await p.setContent(html)
 await p.addStyleTag({content:css})
 await p.evaluate(installPanels)
 await p.evaluate(()=>document.addEventListener('click',e=>{document.body.dataset.hit=e.target.closest('[data-act]')?.dataset.act||''}))
 const panel=p.locator('section')
 for(const width of [320,390,456]){
  await p.setViewportSize({width,height:Math.ceil(width*1464/824)})
  const s=demonstration()
  let route='',next=''
  const api={show:id=>{route=id},act:id=>{next=id},close:()=>{route=''},toast(){},save(){}}
  async function show(id){
   route=id
   const content=fieldPanel(s,id).replace(/file:[^"]+\.(?:png|webp)/g,url=>'data:image/'+(url.endsWith('.webp')?'webp':'png')+';base64,'+readFileSync(fileURLToPath(url),'base64'))
   await panel.evaluate((n,c)=>{n.innerHTML=c},content)
   const bad=await panel.evaluate(n=>{
    const report=[]
    if(Math.abs(n.clientHeight-document.querySelector('main').clientHeight)>1)report.push('not fullscreen')
    for(const e of n.querySelectorAll('.field-view, button, .field-good, .field-scroll')){
     if(e.scrollWidth>e.clientWidth+1&&e.clientWidth)report.push('overflow '+e.className)
     if(e.matches('button.field-action')&&e.clientHeight<28)report.push('tap target '+e.textContent)
     if(e.matches('button.field-action:not(:disabled)')&&getComputedStyle(e).backgroundImage==='none')report.push('missing action skin')
    }
    return report
   })
   assert.deepEqual(bad,[],id+' '+width+' px')
  }
  async function tap(key){
   const id='field-'+key
   await panel.locator('button[data-act="'+id+'"]').first().tap()
   assert.equal(await p.locator('body').getAttribute('data-hit'),id)
   next='';route=''
   assert(handleField(s,id,api),id)
   if(route)await show(route)
  }
  await show('马车贸易')
  await tap('quote-2')
  await tap('send-2-1')
  assert.equal(await panel.locator('.field-action:disabled').count(),1)
  tick(s,s.field.cart.end-s.clock)
  await show(route)
  await tap('receive-1')
  await tap('history')
  assert.match(await panel.innerText(),/已签收/)
  await tap('trade')
  await tap('close')
  await show('秘密行动')
  await tap('brief-rice')
  await tap('brief-rice-147')
  await tap('dispatch-rice-147')
  tick(s,6)
  await show(route)
  await tap('report-rice')
  assert.equal(s.field.reports[0].actor,147)
  await show('瞭望')
  await tap('guide')
  assert.equal(next,'令')
  s.campaign.levels[22]=1
  s.campaign.cleared=2
  s.campaign.opened=3
  s.campaign.won=[0,1,3,4,5,6,7,9,10]
  await show('瞭望')
  for(const k of ['rice','bamboo','port','fort'])await tap('radar-'+k)
  await tap('site-fort')
  assert.equal(next,'s-fort')
  await show('瞭望')
  await tap('treasure')
  await tap('point-2')
  assert.equal(next,'pt-2')
 }
 console.log('Verified merchant, scouts, treasure and survey touch routes at 320, 390 and 456 pixels.')
}finally{await browser.close()}
