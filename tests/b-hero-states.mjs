// Start at a reproducible campaign save. All changes below happen through touch controls.
import { chromium } from 'playwright-core'
import { mkdirSync,writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { demonstration } from '../src/game.ts'
import { mainQuestCount } from '../src/land.ts'
import { createRoster } from '../src/battle/combat.ts'
import { autoSlot,battleSlot } from '../src/saves.ts'
import { pubRecord } from '../src/retainer-pub.ts'
import { init,supply } from '../art/edo-ui/runtime/progression.mjs'
import { tapPx,pxScreen } from './touch-px.mjs'
const base=process.env.PXUI_CAPTURE||'art/edo-ui/experience/b-quality'
const live=base+'/live',trail=base+'/steps'
mkdirSync(live,{recursive:true});mkdirSync(trail,{recursive:true})
const url=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:412,height:732},hasTouch:true,deviceScaleFactor:1.5})
const err=[],results=[]
page.setDefaultTimeout(12000)
page.on('pageerror',e=>{err.push(e.message);console.error(e.message)})
const s=demonstration()
s.step=mainQuestCount;s.stock.jade=55;s.campaign.opened=0;s.guards=0
const r=init(createRoster())
Object.assign(r,{levels:[36,28,25,23,18,13],stars:[5,4,1,2,9,1],steps:[0,0,0,2,4,0],pieces:[12,22,4,0,60,10],
 slots:[1,4,0,3,-1],experience:26680,books:620,wild:{UR:0,SSR:18,SR:0},pub:pubRecord({tickets:10})})
r.equipped[0]=[true,true,false,false]
r.equipped[1]=[true,true,false,true];r.skills[1]=[4,4,2,2,1];r.awakePieces[4]=80
r.pub.count.hero=11
const fresh=async()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),battleSlot())
const tap=async(id,next)=>{await tapPx(page,id);if(next)await pxScreen(page,'hero_'+next);await page.waitForTimeout(105)}
const capture=async(name,extra=false)=>{
 await page.waitForTimeout(440)
 await page.screenshot({path:(extra?trail:live)+'/hero_'+name+'.png'})
 console.log(name,(await page.evaluate(()=>window.samuraiInspect.screens.join(' '))))
}
const read=(k,p='src')=>page.evaluate(([k,p])=>PXUI.node('hero_'+k)._get(p),[k,p])
const check=async(k,n,step)=>{
 for(let j=0;j<5;j++){
  const red=n>=5&&j<=n-5
  const part=red?(j<n-5?5:step):j<n?5:j===n?step:0
  assert.equal(await read(k+'_'+j),'assets/b-petal-5-'+part+(red?'-red':'')+'.webp',k+' at '+n+' '+step+' '+j)
 }
}
async function rank(i,mode,tag){
 const a=await fresh(),cost=supply(a,i)
 const total=a.stars[i]*5+a.steps[i]+1
 await tap('hero_rank_'+mode,'rank')
 const b=await fresh()
 assert.equal(b.stars[i]*5+b.steps[i],total)
 assert.equal(a.pieces[i]-b.pieces[i],cost.used)
 assert.equal(a.wild[cost.q]-b.wild[cost.q],cost.extra)
 await check('rank_stars',b.stars[i],b.steps[i])
 results.push({i,mode,before:total-1,after:total,pieces:cost.used,wild:cost.extra})
 await capture(tag,true)
}
try{
 await page.addInitScript(({sid,bid,s,r})=>{
  if(sessionStorage.getItem('seeded'))return
  localStorage.setItem(sid,JSON.stringify({...s,saved:Date.now()}))
  localStorage.setItem(bid,JSON.stringify(r));sessionStorage.setItem('seeded','1')
 },{sid:autoSlot(),bid:battleSlot(),s,r})
 async function open(){
  await page.goto(url,{timeout:80000})
  await page.waitForFunction(()=>window.samuraiInspect?.screens.length&&!document.querySelector('#loading').getClientRects().length,undefined,{timeout:60000})
  await tap('home_hero','list')
 }
 await open()
 await capture('list')
 for(const i of [0,1,3])await check('list_card_'+i+'_stars',r.stars[i],r.steps[i])
 for(const f of [1,2,3,0]){await tap('hero_list_filter_'+f);if(f)await capture('filter_'+f,true)}
 await tap('hero_list_card_0','attr');await capture('attr')
 await tap('hero_attr_gear_2');await page.waitForTimeout(1250);await capture('gear_on',true)
 assert.equal((await fresh()).equipped[0][2],true)
 await tap('hero_attr_next','attr');await capture('gear');await tap('hero_attr_tab_1','rank')
 await check('rank_stars',4,0);await capture('step_0',true)
 await rank(1,'star','step_1');await rank(1,'star','step_2')
 await capture('rank')
 await tap('hero_rank_slot_0','tip');await capture('tip')
 await tap('hero_tip_close');await pxScreen(page,'hero_tip',false)
 await tap('hero_rank_tab_2','skill');await capture('skill')
 await tap('hero_skill_slot_4');await capture('locked')
 await tap('hero_skill_tab_0','attr');await check('attr_stars',4,2)
 await tap('hero_attr_back','list');await check('list_card_1_stars',4,2)
 await open()
 await check('list_card_1_stars',4,2)
 await tap('hero_list_card_1','attr');await tap('hero_attr_tab_1','rank')
 await check('rank_stars',4,2)
 await tap('hero_rank_star')
 assert.equal((await fresh()).steps[1],2)
 for(let j=3;j<=5;j++)await rank(1,'mixed','step_'+j)
 await tap('hero_rank_prev','rank');await rank(0,'star','red_1')
 await tap('hero_rank_back','list');await tap('hero_list_card_4','attr')
 await tap('hero_attr_tab_1','rank');await capture('red_4',true)
 await rank(4,'star','full')
 await tap('hero_rank_tab_3','awake');await capture('awake')
 await tap('hero_awake_main')
 assert.equal((await fresh()).awake[4],1)
 await tap('hero_awake_back','list');await tap('hero_list_recruit','pub')
 await tap('hero_pub_pick_0');await capture('pub')
 for(const [key,tag] of [['info','dialog'],['deal','deal'],['box10','box'],['box50','box_partial'],['ten','result']]){
  await tap('hero_pub_'+key,'dialog');await capture(tag)
  await tap('hero_dialog_close');await pxScreen(page,'hero_dialog',false)
 }
 await tap('hero_pub_pool_1');await capture('worker')
 await tap('hero_pub_info','dialog');await capture('artisan')
 assert.deepEqual(err,[])
 writeFileSync(base+'/hero-progress.json',JSON.stringify(results,null,2)+'\n')
} catch(e){
 await page.screenshot({path:base+'/failed.png'})
 console.log(await page.evaluate(()=>[window.samuraiInspect?.screens,window.PXUI?._ed.hits().map(x=>x.sid).slice(-18)]))
 throw e
}finally{await browser.close()}
