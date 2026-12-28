// Run after npm run build and node tools/road-preview.mjs. Reuse the preview's
// chapter save, then drive the production game exclusively through its controls.
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {autoSlot,battleSlot,validRoster} from '../src/saves.ts'
import {cost} from '../src/battle/combat.ts'
import {pxScreen,touchPoint} from './touch-px.mjs'

const base=process.env.PXUI_CAPTURE||'art/edo-ui/experience/b-quality'
for(const d of ['live','steps'])mkdirSync(base+'/'+d,{recursive:true})
const url=pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1'
const preview=readFileSync(process.env.SAMURAI_ROAD_HTML||'dist/城外试玩.html','utf8')
const [s,r]=JSON.parse(preview.match(/const list=(.+?);const k=location.hash/)[1]).squad
s.seen.push('p3-0')
s.stock.jade=56
r.road.slots=[3,4,-1,170,153]
r.road.hunter=17
r.road.shards={4:12}
r.books=100
assert.ok(validRoster(r))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:412,height:732},hasTouch:true,deviceScaleFactor:1.5})
const errors=[],trail=[]
page.setDefaultTimeout(14000)
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
const fresh=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),battleSlot())
const node=(k,field='src')=>page.evaluate(([k,f])=>PXUI.node('road_'+k)._get(f),[k,field])
const visible=(k,on=true)=>page.waitForFunction(([k,on])=>PXUI.node('road_'+k).visible===on,[k,on])
const wait=ms=>page.waitForTimeout(ms)
async function tap(k,expected,next){
 const {sid,x,y}=await touchPoint(page,'road_'+k)
 assert.equal(sid,'road_'+k)
 if(expected)assert.equal(await node(k,'act'),expected,k)
 await page.touchscreen.tap(x,y)
 if(next)await pxScreen(page,'road_'+next)
 await wait(100)
}
async function shot(name,extra=false){
 await wait(400)
 assert.deepEqual(errors,[])
 await page.screenshot({path:base+(extra?'/steps/':'/live/')+'road_'+name+'.png'})
 console.log('road_'+name)
}
async function checkPetals(prefix,n){
 for(let i=0;i<5;i++){
  const amount=Math.max(0,Math.min(6,n-i*6))
  assert.equal(await node(prefix+i),'assets/b-petal-6-'+amount+'.webp',prefix+i+' at '+n)
 }
}
async function rank(n){
 const a=await fresh()
 assert.equal(a.road.marks?.[4]??0,n)
 assert.equal(a.road.shards[4],12-n*2)
 await checkPetals('profile_star',n)
 for(let i=0;i<6;i++){
  assert.equal(await node('profile_pip'+i),'assets/b-road-step-'+Number(i<n%6)+'.webp')
 }
 const stats=await page.evaluate(()=>['now','after'].map(k=>[0,1,2].map(i=>PXUI.node('road_profile_'+k+i).vars.value)))
 if(n>0)assert.deepEqual(stats[0],trail.at(-1).next)
 await visible('profile_glint',false)
 trail.push({step:n,shards:a.road.shards[4],art:await node('profile_star0'),current:stats[0],next:stats[1]})
 await shot(n,true)
}
async function open(){
 await page.goto(url,{timeout:85000})
 await page.waitForFunction(()=>window.PXUI?.isShown('road_team')&&!document.querySelector('#loading').getClientRects().length,null,{timeout:60000})
 await wait(430)
}
try{
 await page.addInitScript(({s,r,auto,battle})=>{
  if(location.protocol==='about:')return
  document.addEventListener('DOMContentLoaded',()=>{document.documentElement.dataset.rehearsal='squad'})
  if(sessionStorage.getItem('seeded'))return
  s.saved=Date.now()
  r.pub.next.hero=s.saved+36000000
  localStorage.setItem(auto,JSON.stringify(s))
  localStorage.setItem(battle,JSON.stringify(r))
  sessionStorage.setItem('seeded','1')
 },{s,r,auto:autoSlot(false),battle:battleSlot()})
 await open()
 for(const [i,tier] of ['ssr','ssr','sr','sr','ur'].entries()){
  assert.equal(await node('team_unit'+i+'_grade'),'assets/b-quality-'+tier+'.webp')
  assert.equal(await node('team_unit'+i+'_edge'),'assets/b-card-'+tier+(i===4?'-off':'')+'.webp')
 }
 assert.equal(await node('team_unit4','act'),'')
 await tap('team_unit2','pick4','profile')
 assert.equal(await node('profile_grade'),'assets/b-medal-sr.webp')
 await shot('profile')
 await tap('profile_tab1','t1')
 await visible('profile_ranks')
 for(let i=0;i<=6;i++){
  if(i)await tap('profile_go','rank')
  if(i===6){
   await pxScreen(page,'road_tip')
   await shot('tip')
   await tap('tip_ok','ok')
   await pxScreen(page,'road_tip',false)
  }else assert.equal(await page.evaluate(()=>PXUI.isShown('road_tip')),false)
  await rank(i)
  if(i===3){
   await tap('profile_back','back','team')
   await checkPetals('team_unit2_stars',i)
   await shot('team_half',true)
   await tap('team_unit2','pick4','profile')
   await tap('profile_tab1','t1')
   await checkPetals('profile_star',i)
  }
  if(i===5)await shot('rank')
 }
 await tap('profile_tab2','t2')
 await visible('profile_skill')
 await shot('skill')
 await tap('profile_go','skill')
 assert.equal((await fresh()).road.technique[4],1)
 assert.equal((await fresh()).books,0)
 await shot('skill_2',true)
 await tap('profile_tab0','t0')
 await tap('profile_go','level')
 const trained=await fresh()
 assert.equal(trained.levels[4],16)
 assert.equal(trained.experience,9200-cost(15))
 await tap('profile_back','back','team')
 await checkPetals('team_unit2_stars',6)
 await shot('team')
 await tap('team_unit0','pick153','profile')
 assert.equal(await node('profile_grade'),'assets/b-medal-ssr.webp')
 await shot('hunter',true)
 await tap('profile_next','next')
 await shot('swordsman',true)
 await tap('profile_prev','prev')
 await tap('profile_prev','prev')
 await shot('aya',true)
 await tap('profile_back','back','team')
 for(const id of [1,2,0]){
  await tap('team_filter'+id,'f'+id)
  assert.equal(await node('team_unit0','act'),'pick'+(id===1?3:153))
  if(id)await shot('filter_'+id,true)
 }
 await tap('team_inn','inn','house')
 await shot('house')
 await tap('house_draw','draw','card')
 const sealed=await fresh()
 assert.equal(sealed.pub.tickets,5)
 assert.deepEqual(sealed.road.invitation,{id:4,amount:10,seen:false})
 assert.equal(sealed.road.shards[4],10)
 await shot('card')
 await tap('card_flip','flip')
 await visible('card_actions')
 assert.equal(await node('card_grade'),'assets/b-quality-sr.webp')
 await shot('flip')
 const drawn=await fresh()
 assert.equal(drawn.road.invitation.seen,true)
 assert.equal(drawn.pub.tickets,5)
 assert.equal(drawn.road.shards[4],10)
 await tap('card_team','team','team')
 await tap('team_back','back')
 await pxScreen(page,'road_team',false)
 await page.locator('#markers [data-act="pt-11"]').first().tap()
 await pxScreen(page,'road_target')
 await shot('target')
 await tap('target_go',null,'deploy')
 await wait(550)
 assert.equal(await page.evaluate(()=>PXUI.node('road_deploy_unit2_rank').vars.count),1)
 await shot('deploy')
 await tap('deploy_buff','buff')
 await visible('deploy_summary')
 await shot('buff')
 await tap('deploy_clear','buff')
 await visible('deploy_summary',false)
 const from=await touchPoint(page,'road_deploy_unit0')
 const to=await touchPoint(page,'road_deploy_slot2')
 await page.mouse.move(from.x,from.y)
 await page.mouse.down()
 await page.mouse.move(to.x,to.y,{steps:6})
 await visible('deploy_ghost')
 await shot('drag')
 await page.mouse.up()
 await visible('deploy_ghost',false)
 assert.deepEqual((await fresh()).road.slots,[3,4,153,170,-1])
 await tap('deploy_start','start','action')
 await tap('action_speed','speed')
 await page.waitForFunction(()=>PXUI.node('road_action_speed').vars.value.startsWith('2'))
 await page.waitForFunction(()=>parseInt(PXUI.node('road_action_elapsed').vars.value.split(':')[1])>=2)
 await shot('action')
 await open()
 await checkPetals('team_unit2_stars',6)
 const saved=await fresh()
 assert.equal(saved.road.marks[4],6)
 assert.equal(saved.road.technique[4],1)
 // A separate save at the two boundaries tests skill unlock and maximum rank.
 saved.levels[4]=9
 saved.road.marks[4]=0
 saved.road.technique[4]=0
 saved.road.marks[3]=29
 saved.road.shards[3]=6
 saved.pub.next.hero=0
 await page.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[battleSlot(),saved])
 await open()
 await tap('team_unit2','pick4','profile')
 await tap('profile_tab2','t2')
 await shot('skill_locked',true)
 await tap('profile_tab0','t0')
 await tap('profile_go','level','tip')
 assert.equal((await fresh()).levels[4],10)
 await shot('learn')
 await tap('tip_ok','ok')
 await pxScreen(page,'road_tip',false)
 await tap('profile_prev','prev')
 await tap('profile_tab1','t1')
 await checkPetals('profile_star',29)
 await shot('last_petal',true)
 await tap('profile_go','rank','tip')
 await tap('tip_ok','ok')
 await pxScreen(page,'road_tip',false)
 await checkPetals('profile_star',30)
 for(let k=0;k<6;k++)assert.equal(await node('profile_pip'+k),'assets/b-road-step-1.webp')
 assert.equal((await fresh()).road.marks[3],30)
 assert.equal((await fresh()).road.shards[3],0)
 await shot('full',true)
 await tap('profile_back','back','team')
 await tap('team_inn','inn','house')
 await shot('free',true)
 await tap('house_draw','draw','card')
 assert.equal((await fresh()).pub.tickets,5)
 await tap('card_flip','flip')
 await visible('card_actions')
 await visible('card_grade',false)
 await shot('experience',true)
 assert.deepEqual(errors,[])
 writeFileSync(base+'/road-progress.json',JSON.stringify(trail,null,2)+'\n')
}catch(e){
 await page.screenshot({path:base+'/road-failed.png'})
 console.log(await page.evaluate(()=>[window.samuraiInspect?.screens,window.PXUI?._ed.hits().map(x=>x.sid).slice(-30)]))
 throw e
}finally{await browser.close()}
