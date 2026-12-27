// Isolate the panels from world rendering. Exercise current source CSS with
// the existing offline skin cascaded last, just as in the single-file build.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {demonstration,dispatch,order,start,tick} from '../src/game.ts'
import {questBook} from '../src/quest-book.ts'
import {dailyPanel} from '../src/daily-ui.ts'
import {symbols,itemCss} from './item-art.mjs'
import {emblems,icon} from '../art/preview/icons.mjs'
import installPanels from '../art/edo-ui/runtime/panels.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const skin=read('dist/index.html').match(/<style id="edo-skin">([\s\S]*?)<\/style>/)?.[1]
assert(skin,'Missing offline Edo skin')
const css=['game','daily-ui','quest-book'].map(k=>read('src/'+k+'.css').replace(/^@import.+$/mg,'')).join('\n')+'\n'+itemCss+'\n'+skin
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await browser.newPage({hasTouch:true,offline:true})
 p.setDefaultTimeout(4500)
 await p.setContent('<main id="play"><svg id="defs"><defs>'+emblems('')+symbols+'</defs></svg><div id="sheet"><section></section></div></main>')
 await p.addStyleTag({content:css})
 await p.evaluate(installPanels)
 await p.evaluate(()=>document.addEventListener('click',e=>document.body.dataset.hit=e.target.closest('button')?.dataset.act||''))
 const s=demonstration(),early=start()
 early.step=1
 tick(s,18)
 order(s,'house')
 dispatch(s,'rice')
 const pict=k=>'<svg class="pict" viewBox="-50 -50 100 100">'+icon(k,0,0,100)+'</svg>'
 const busts=new Proxy({},{get:(_,key)=>'data:image/webp;base64,'+readFileSync(new URL('../art/edo-cast/busts/'+key+'.webp',import.meta.url),'base64')})
 const panel=p.locator('#sheet section')
 async function tap(id){
  await panel.locator('button[data-act="'+id+'"]').first().tap()
  assert.equal(await p.locator('body').getAttribute('data-hit'),id)
 }
 for(const width of [320,390,456]){
  await p.setViewportSize({width,height:Math.ceil(width*1464/824)})
  for(const [state,id] of [[s,'任务簿-日常'],[s,'队列抽屉'],[s,'每日必做'],[early,'任务簿'],[s,'任务簿-目录'],[s,'任务簿']]){
   const content=dailyPanel(state,id)??questBook(state,id,state===s,busts,pict)
   await panel.evaluate((el,content)=>{
    el.innerHTML=content
    el.querySelector('.duty-row.present,.duty-index-link.current')?.scrollIntoView({block:'nearest'})
   },content)
   const issues=await panel.evaluate(el=>{
    const problems=[...el.querySelectorAll('button,b,span,strong,p,li,ol,nav,.daily-scroll')].filter(node=>node.clientWidth&&node.scrollWidth>node.clientWidth+1).map(node=>node.className)
    const drawer=el.querySelector('.daily-drawer')
    if(drawer){
     const scroll=drawer.querySelector('.daily-scroll')
     if(scroll.scrollHeight>scroll.clientHeight+1){
      scroll.scrollTop=scroll.scrollHeight
      if(scroll.lastElementChild.getBoundingClientRect().bottom>scroll.getBoundingClientRect().bottom+1)problems.push('last queue clipped')
      scroll.scrollTop=0
     }
    }else if(Math.abs(el.clientHeight-document.querySelector('main').clientHeight)>1)problems.push('not fullscreen')
    return problems
   })
   assert.deepEqual(issues,[],id+' '+width)
   if(id==='任务簿-日常'){
    const stops=await panel.locator('.daily-stop').evaluateAll(buttons=>buttons.map(b=>b.dataset.act))
    assert.equal(stops.length,5)
    for(const key of stops)await tap(key)
    await tap('collect-mill')
    await tap('任务簿')
   }else if(id==='队列抽屉'){
    for(const key of ['daily-fold-work','建造队列','研究','关'])await tap(key)
   }else if(id==='每日必做')await tap('祭典')
   else if(id==='任务簿-目录')await tap('任务簿-22')
   else await tap('令')
  }
 }
 console.log('Checked task panels, activity banners, queue drawer and touch targets at 320 / 390 / 456 px.')
}finally{await browser.close()}
