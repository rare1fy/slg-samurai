import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {ids,roster} from '../art/edo-cast/roster.js'
import {heroes} from '../src/battle/combat.ts'
import {buildings} from '../src/campaign.ts'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {attendants} from '../src/wings.ts'
import {millHand,riceHand,riceHead} from '../src/workers.ts'

const url=pathToFileURL(process.cwd()+'/dist/index.html').href+'?intro=off'
const folder=process.argv.includes('--capture')?'art/play':'.local/roster'
const sizes=[{width:390,height:844},{width:320,height:568}]
const expected=[millHand,riceHead,riceHand,...Object.values(attendants),...buildings.map(b=>b.staff)]
assert.equal(new Set(expected.map(a=>a.fullName)).size,38)
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:sizes[0],deviceScaleFactor:2,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(60000)
 const snap=name=>page.screenshot({path:folder+'/'+name+'.png',animations:'disabled'})
 // Use the first district's normal march and formation controls. No battle
 // win or training data needs to be written into the fixture.
 const state=demonstration(),c=state.campaign
 // Loading a pre-expansion save here starts the guided assignment instead.
 state.step=mainQuestCount
 if(state.trial)state.trial.done=true
 c.opened=1
 c.party=[-6,29]
 c.fixed=[0,3,15]
 c.workers=[0,3]
 for(const i of c.fixed)c.levels[i]=1
 state.artisans=1
 await page.addInitScript(data=>localStorage.setItem('akamatsu-story-v2',JSON.stringify(data)),state)
 await page.goto(url)
 await page.waitForSelector('main[data-scene="city"][data-step="'+state.step+'"]')
 const act=key=>page.locator('#sheet button[data-act="'+key+'"]').tap()
 const book=async()=>{
  await page.locator('#hud [data-act="建造"]').first().tap()
  await act('职人名册')
  await page.waitForSelector('#sheet .staff-row')
 }
 await book()
 for(const size of sizes){
  await page.setViewportSize(size)
  const rows=await page.locator('#sheet .staff-row').evaluateAll(lines=>lines.map(line=>{
   const box=line.getBoundingClientRect()
   const fields=Array.from(line.children)
   return {
    text:fields.map(n=>n.textContent),
    fits:box.left>=0&&box.right<=innerWidth&&fields.every(n=>n.clientWidth>=n.scrollWidth-1)
   }
  }))
  assert.equal(rows.length,expected.length)
  for(const [i,person] of expected.entries()){
   const {text,fits}=rows[i]
   assert(fits,'Clipped worker at '+size.width+': '+text.join(' '))
   assert.deepEqual(text.slice(1,3),[person.job,person.fullName])
  }
  assert.equal(rows[7].text[3],'在岗')
  const panel=page.locator('#sheet section')
  await panel.evaluate(n=>n.scrollTop=n.scrollHeight)
  assert(await page.locator('#sheet .staff-row').last().evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight+1))
  await panel.evaluate(n=>n.scrollTop=0)
  if(size===sizes[0])await snap('workers')
 }
 const place=buildings[15]
 for(const [op,status] of [['入驻','候选'],['召回','在岗']]){
  if(op==='召回')await book()
  await act('b-15')
  const body=await page.locator('#sheet section').textContent()
  assert(body.includes(status)&&body.includes(place.staff.job)&&body.includes(place.staff.fullName))
  await act(op+'-15')
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')))
  assert.equal(saved.campaign.workers.includes(15),op==='入驻')
  assert(saved.log[0].includes(place.staff.fullName))
 }
 console.log('38 worker names and jobs fit both screens. Assignment and recall saved.')
 await page.setViewportSize(sizes[0])
 await page.keyboard.press('Space')
 await page.locator('button[data-act^="进军-"]').tap()
 const control=key=>page.locator('#battle [data-battle="'+key+'"]')
 await control('train').tap()
 const gallery=page.locator('.bt-gallery')
 await gallery.waitFor()
 assert.equal(await gallery.locator('[data-battle^="choose-"]').count(),6)
 for(const size of sizes){
  await page.setViewportSize(size)
  for(const [i,hero] of heroes.entries()){
   await control('choose-'+i).tap()
   const portrait=gallery.locator('.bt-standing')
   await gallery.evaluate(async el=>{await Promise.all(Array.from(el.querySelectorAll('img'),img=>img.decode()))})
   const id=String(ids[hero.role==='genji'?'gang':hero.role])
   const name=roster.get(id).fullName
   assert((await gallery.locator('h3').textContent()).includes(name))
   assert.equal(await portrait.getAttribute('alt'),hero.name+'全身立绘')
   const src=await portrait.getAttribute('src')
   const expectedFile=id==='138'?'art/edo-cast/busts/138.webp':'art/edo-cast/full/'+id+'.webp'
   assert(src==='data:image/webp;base64,'+readFileSync(expectedFile).toString('base64'),'Unexpected portrait for '+name)
   const clipped=await gallery.evaluate(el=>{
    const rect=el.getBoundingClientRect()
    const nodes=Array.from(el.querySelectorAll('button,.bt-standing,.bt-dossier,.bt-ability'))
    return nodes.filter(n=>{
     const b=n.getBoundingClientRect()
     return b.width===0||b.height===0||b.left<Math.max(0,rect.left)-1||b.right>Math.min(innerWidth,rect.right)+1||
       b.top<Math.max(0,rect.top)-1||b.bottom>Math.min(innerHeight,rect.bottom)+1||n.scrollWidth>n.clientWidth+1
    }).map(n=>n.dataset.battle||n.className)
   })
   assert.deepEqual(clipped,[],name+' at '+size.width+'px')
   if(i===0){
    assert(await control('level').isDisabled()&&await control('star').isDisabled())
    assert((await gallery.textContent()).includes('本战留守'))
   }
   if(size===sizes[0]&&i<=1)await snap(i===0?'hero-lord':'hero')
  }
 }
 await control('back').tap()
 await control('start').waitFor()
 assert.deepEqual(errors,[])
 console.log('All six full-length portraits matched the source PNGs at 390x844 and 320x568.')
}finally{await browser.close()}
