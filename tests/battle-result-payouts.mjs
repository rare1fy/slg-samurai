// Dedicated logic unit test for battle result payouts:
// Verifies battle victory report stock display for Step 17 (制材所), Step 33 (稻田),
// and Iron Mine (铁山 · 生擒朝仓义胤) without changing economy, crediting early,
// double-crediting, mixing ordinary task coins / chapter rewards, or affecting
// defeat/retry/drill/road battles.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {combat as patchCombat} from '../art/edo-ui/runtime/growth-plugin.mjs'
import hero21 from '../art/edo-ui/runtime/hero21.mjs'
import {init as initGrowth} from '../art/edo-ui/runtime/progression.mjs'

const root=fileURLToPath(new URL('../',import.meta.url)).replaceAll('\\','/')
const layout=JSON.parse(readFileSync(root+'ui/layout.json','utf8'))

// 1. Verify the real hero21 + growth-plugin Vite transform applies cleanly to combat.ts, battle/index.ts, and main.ts.
{
 const plugin=hero21()
 const patchedCombat=plugin.transform(readFileSync(root+'src/battle/combat.ts','utf8'),root+'src/battle/combat.ts')
 assert.ok(patchedCombat?.code.includes('victoryPay?:import'))
 const patchedBattle=plugin.transform(readFileSync(root+'src/battle/index.ts','utf8'),root+'src/battle/index.ts')
 assert.ok(patchedBattle?.code.includes('victoryPay:o.victoryPay'))
 const patchedMain=plugin.transform(readFileSync(root+'src/main.ts','utf8'),root+'src/main.ts')
 assert.ok(patchedMain?.code.includes("stage.openBattle(play,{study:battleResearch(s),title:'铁山 · 生擒朝仓义胤'"))
 assert.ok(patchedMain?.code.includes("victoryPay:s.trial&&!s.trial.done&&s.trial.phase==='fight'?mineVictoryPay:undefined"))
 assert.ok(patchedMain?.code.includes('openBattle(play,{study:battleResearch(s),title:intro?task(s).title:'))
 assert.ok(patchedMain?.code.includes('victoryPay:intro?openingBattlePay(s.step+1):undefined'))
}

// 2. Load real modules with the real growth-plugin hook on combat.ts (matching shipped offline build).
const combatUrl=pathToFileURL(root+'src/battle/combat.ts')
const hook=registerHooks({
 resolve(spec,ctx,next){
  if(spec.endsWith('.css'))return {url:'data:text/javascript,export default ""',shortCircuit:true}
  if(spec.endsWith('/cast-art.ts')||spec==='../cast-art.ts')return {url:'data:text/javascript,export const constableBust="constable";export const busts=new Proxy({},{get:(_,id)=>"assets/hero-face-"+id+".webp"})',shortCircuit:true}
  if(spec.endsWith('/foley.ts')||spec==='../foley.ts'||spec==='./foley.ts')return {url:'data:text/javascript,export const fx=()=>{};export const stopFx=()=>{};export const prepareFx=()=>{};export const musicOutput=()=>undefined',shortCircuit:true}
  if(spec.endsWith('/voice.ts')||spec==='./voice.ts')return {url:'data:text/javascript,export const spokenLine=()=>()=>"";export const stopVoice=()=>{}',shortCircuit:true}
  if(ctx.parentURL?.endsWith('/judgment.ts')&&spec==='./hud.js')return {url:'data:text/javascript,export const pict=()=>""',shortCircuit:true}
  if(spec.startsWith('.')&&ctx.parentURL&&!spec.endsWith('.ts')&&!spec.endsWith('.js')&&!spec.endsWith('.mjs')){
   const ts=new URL(spec+'.ts',ctx.parentURL)
   if(existsSync(ts))return next(spec+'.ts',ctx)
  }
  return next(spec,ctx)
 },
 load(url,ctx,next){
  if(url!==combatUrl.href)return next(url,ctx)
  const code=patchCombat(readFileSync(combatUrl,'utf8'),(s,a,b)=>{
   assert.ok(s.includes(a),'Missing growth hook '+a)
   return s.replace(a,b)
  }).replace("'/art","'../../art")
  return {format:'module',source:stripTypeScriptTypes(code),shortCircuit:true}
 }
})

const {openingPay,openingBattlePay,millVictoryPay,farmVictoryPay,mineVictoryPay,firstChapterPay,defensePay,mineCollectPay}=await import(pathToFileURL(root+'src/quest-payout.ts'))
const {start,advance,demonstration}=await import(pathToFileURL(root+'src/game.ts'))
const {story}=await import(pathToFileURL(root+'src/design.ts'))
const {newCase,caseAction}=await import(pathToFileURL(root+'src/judgment.ts'))
const {Skirmish,auto,createRoster,reward,ironSlots}=await import(combatUrl)
const {holdIronVictory,payIronVictory,restoreIronVictory}=await import(pathToFileURL(root+'src/battle/iron-save.ts'))
const {battlePrizeItems,battlePrizes,setBattleReport}=await import(pathToFileURL(root+'src/battle/report.ts'))
const {roadPay,prizeAsset}=await import(pathToFileURL(root+'src/battle/road-pay.ts'))
const {points,resolvePoint}=await import(pathToFileURL(root+'src/campaign.ts'))
const {bindCeremony}=await import(pathToFileURL(root+'src/pxui/ceremony.ts'))
hook.deregister()

// 3. Verify single-source payout configuration in src/quest-payout.ts.
assert.deepEqual(millVictoryPay,{jade:50})
assert.deepEqual(farmVictoryPay,{jade:50,food:2000})
assert.deepEqual(mineVictoryPay,{jade:50,food:3000})
assert.equal(openingBattlePay(17),millVictoryPay)
assert.equal(openingBattlePay(33),farmVictoryPay)
assert.deepEqual(openingPay(17),{coin:20,jade:50})
assert.deepEqual(openingPay(33),{coin:20,jade:50,food:2000})
for(let id=1;id<=story.length;id++){
 if(id===17||id===33)continue
 assert.equal(openingBattlePay(id),undefined,`Non-battle opening step ${id} must not expose openingBattlePay`)
}
assert.equal(story[16].title,'守住制材所')
assert.equal(story[16].action,'defend')
assert.equal(story[32].title,'守住稻田')
assert.equal(story[32].action,'defend')

// Build a minimal PXUI node harness for bindCeremony (win & loss screens).
function createMockCeremony(getState){
 const nodes=new Map()
 const node=id=>{
  if(!nodes.has(id)){
   nodes.set(id,{
    id,visible:true,disabled:false,vars:{},frame:'',src:'',act:'',
    handlers:{},
    set(patch){Object.assign(this,patch)},
    on(evt,fn){this.handlers[evt]=fn;return this}
   })
  }
  return nodes.get(id)
 }
 const previews=[]
 const actions=[]
 const remembered=[]
 const render=bindCeremony(
  {node},
  id=>actions.push(id),
  item=>{
   const own=item.stock?getState().stock[item.stock]:item.owned
   previews.push({
    name:item.name,
    amount:item.amount,
    stock:item.stock,
    src:prizeAsset(item),
    description:item.description,
    ownedAtTap:own,
   })
  },
  (area,items)=>remembered.push({area,items})
 )
 const visiblePrizes=()=>{
  const out=[]
  for(let i=0;i<10;i++){
   const k='ceremony_win_prize_'+i
   if(!node(k).visible)continue
   out.push({
    index:i,
    frame:node(k+'_frame').frame,
    src:node(k+'_icon').src,
    label:node(k+'_label').vars.value,
    qty:node(k+'_qty').vars.value,
    mark:node(k+'_mark').vars.value,
   })
  }
  return out
 }
 return {render,node,visiblePrizes,previews,actions,remembered}
}

function assertValidAssets(items){
 for(const item of items){
  assert.ok(layout.assets[item.src],`Missing asset in layout.json: ${item.src}`)
  assert.ok(existsSync(root+'ui/'+item.src),`Missing asset file on disk: ui/${item.src}`)
  assert.ok(layout.theme.frames[item.frame],`Missing frame in layout.json: ${item.frame}`)
 }
}

// 4. Step 17 (s.step === 16, 守住制材所): battle report vs close-report real stock change.
{
 const s=start()
 s.step=16;s.scene='city';s.stock={coin:1010,wood:40,food:470,iron:0,herb:0,jade:0}
 const roster=initGrowth(createRoster())
 auto(roster,1)
 const o={title:story[16].title,stage:1,force:70,boss:false,guided:true,victoryPay:openingBattlePay(s.step+1)}
 const sim=new Skirmish(o,roster)
 sim.skip()
 assert.equal(sim.result,true)
 const res=reward(roster,o,true)
 assert.equal(res.xp,2000)
 assert.deepEqual(res.items,[])

 const ui=createMockCeremony(()=>s)
 setBattleReport({
  won:true,scripted:false,retreat:false,caption:o.title,prompt:'',
  time:sim.time,allies:sim.units.filter(u=>u.ally),result:res,inventory:roster,
  back:'点击空白处继续',victoryPay:o.victoryPay
 })
 const preCloseStock={...s.stock}
 assert.deepEqual(ui.render(s,'战斗胜利',false),['ceremony_win'])
 // Opening victory report must NOT prematurely credit stock.
 assert.deepEqual(s.stock,preCloseStock)
 const tiles=ui.visiblePrizes()
 assert.deepEqual(tiles,[
  {index:0,frame:'item_green',src:'assets/star.webp',label:'修行经验',qty:'2,000',mark:''},
  {index:1,frame:'item_purple',src:'assets/gem.webp',label:'勾玉',qty:'50',mark:''},
 ])
 assertValidAssets(tiles)
 assert.ok(!tiles.some(t=>t.label==='铜钱'),'Ordinary opening step coin must not appear in battle spoils')
 // Tap both tiles and verify shared_prize preview data.
 ui.node('ceremony_win_prize_0').handlers.tap()
 ui.node('ceremony_win_prize_1').handlers.tap()
 assert.deepEqual(s.stock,preCloseStock,'Previewing items must not credit stock')
 assert.deepEqual(ui.previews,[
  {name:'修行经验',amount:2000,stock:undefined,src:'assets/star.webp',description:'用于提升家臣等级。',ownedAtTap:2000},
  {name:'勾玉',amount:50,stock:'jade',src:'assets/gem.webp',description:'3 枚勾玉可换稻米、木材各 60。\n关闭战报后到账。',ownedAtTap:0},
 ])
 // HTML fallback consistency check.
 const html=battlePrizes(res,id=>`<img>`,roster,o.victoryPay)
 assert.ok(html.includes('data-item="修行经验" data-count="2000"'))
 assert.ok(html.includes('data-item="勾玉" data-count="50"')&&html.includes('data-stock="jade"')&&html.includes('关闭战报后到账。'))
 assert.ok(!html.includes('data-item="铜钱"'))

 // Close report -> advance(s) runs once.
 assert.ok(advance(s))
 assert.equal(s.step,17)
 assert.equal(s.stock.jade-preCloseStock.jade,50)
 assert.equal(s.stock.coin-preCloseStock.coin,20)
 assert.equal(s.stock.food-preCloseStock.food,0)
 assert.equal(s.stock.wood-preCloseStock.wood,0)
 assert.equal(s.stock.iron-preCloseStock.iron,0)
 assert.equal(openingBattlePay(s.step+1),undefined,'Step 18 has no battle victoryPay')
}

// 5. Step 33 (s.step === 32, 守住稻田): defeat/cancel leaves stock untouched; victory shows 经验3K+勾玉50+稻米2K.
{
 const s=start()
 s.step=32;s.scene='city';s.stock={coin:800,wood:760,food:180,iron:0,herb:1,jade:50}
 const roster=initGrowth(createRoster())
 roster.wins=[1];roster.experience=2000
 auto(roster,2)
 const o={title:story[32].title,stage:2,force:100,boss:false,guided:true,victoryPay:openingBattlePay(s.step+1)}
 const ui=createMockCeremony(()=>s)
 const preStock={...s.stock}

 // Defeat report must NEVER render victoryPay or alter stock.
 setBattleReport({
  won:false,scripted:false,retreat:false,caption:o.title,prompt:'提升家臣等级和技能',
  time:12.5,allies:[],result:{xp:24,first:false,items:[]},inventory:roster,
  back:'返回',victoryPay:o.victoryPay
 })
 assert.deepEqual(ui.render(s,'战斗失败',false),['ceremony_loss'])
 assert.deepEqual(s.stock,preStock)
 assert.equal(s.step,32)

 // Retry -> Victory.
 const sim=new Skirmish(o,roster)
 sim.skip()
 assert.equal(sim.result,true)
 const res=reward(roster,o,true)
 assert.equal(res.xp,3000)
 assert.equal(roster.experience,5000)
 setBattleReport({
  won:true,scripted:false,retreat:false,caption:o.title,prompt:'',
  time:sim.time,allies:sim.units.filter(u=>u.ally),result:res,inventory:roster,
  back:'点击空白处继续',victoryPay:o.victoryPay
 })
 assert.deepEqual(ui.render(s,'战斗胜利',false),['ceremony_win'])
 assert.deepEqual(s.stock,preStock,'Stock must remain pre-close while victory report is open')
 const tiles=ui.visiblePrizes()
 assert.deepEqual(tiles,[
  {index:0,frame:'item_green',src:'assets/star.webp',label:'修行经验',qty:'3,000',mark:''},
  {index:1,frame:'item_purple',src:'assets/gem.webp',label:'勾玉',qty:'50',mark:''},
  {index:2,frame:'item_silver',src:'assets/food.webp',label:'稻米',qty:'2,000',mark:''},
 ])
 assertValidAssets(tiles)
 assert.ok(!tiles.some(t=>t.label==='铜钱'))
 for(const i of [0,1,2])ui.node('ceremony_win_prize_'+i).handlers.tap()
 assert.deepEqual(ui.previews,[
  {name:'修行经验',amount:3000,stock:undefined,src:'assets/star.webp',description:'用于提升家臣等级。',ownedAtTap:5000},
  {name:'勾玉',amount:50,stock:'jade',src:'assets/gem.webp',description:'3 枚勾玉可换稻米、木材各 60。\n关闭战报后到账。',ownedAtTap:50},
  {name:'稻米',amount:2000,stock:'food',src:'assets/food.webp',description:'练兵与扩建所需的军粮。\n关闭战报后到账。',ownedAtTap:180},
 ])
 assert.deepEqual(s.stock,preStock)

 // Close report -> advance(s) credits openingPay(33).
 assert.ok(advance(s))
 assert.equal(s.step,33)
 assert.equal(s.stock.jade-preStock.jade,50)
 assert.equal(s.stock.food-preStock.food,2000)
 assert.equal(s.stock.coin-preStock.coin,20)
 assert.equal(s.stock.wood-preStock.wood,0)
 assert.equal(s.stock.iron-preStock.iron,0)
}

// 6. Iron Mine (铁山 · 生擒朝仓义胤): defeat/retry, reload on victory report, exact mineVictoryPay credit, no double-pay.
{
 const s=demonstration()
 s.trial=newCase()
 for(const act of ['seal','ledger','convict','pledge','bridge'])assert.ok(caseAction(s,act))
 assert.equal(s.trial.phase,'fight')
 s.trial.mineStop='formation'
 const roster=initGrowth(createRoster())
 roster.wins=[1,2];roster.experience=5000;roster.slots=ironSlots(true)
 const makeOpts=()=>({
  title:'铁山 · 生擒朝仓义胤',stage:3,force:200,boss:true,guided:true,
  victoryPay:s.trial&&!s.trial.done&&s.trial.phase==='fight'?mineVictoryPay:undefined
 })
 const preStock={...s.stock}

 // Defeat or cancel must keep phase='fight' and credit 0 stock.
 assert.ok(caseAction(s,'defeat'))
 assert.equal(s.trial.phase,'fight')
 assert.equal(s.trial.lost,true)
 assert.deepEqual(s.stock,preStock)
 assert.equal(makeOpts().victoryPay,mineVictoryPay,'Retry after defeat must still carry mineVictoryPay')

 // Retry -> Victory + mid-report reload recovery via iron-save.
 s.trial.mineStop='formation'
 const o=makeOpts()
 const sim=new Skirmish(o,roster)
 sim.skip()
 assert.equal(sim.result,true)
 holdIronVictory(roster,sim)
 const res1=payIronVictory(roster,sim)
 assert.equal(res1.xp,3000)
 assert.equal(roster.experience,8000)

 // Simulate reload before closing report: restoreIronVictory must return 'report',
 // XP must NOT double-pay, and victoryPay must STILL show mineVictoryPay.
 const restoredSim=new Skirmish(makeOpts(),roster)
 assert.equal(restoreIronVictory(roster,restoredSim),'report')
 const res2=payIronVictory(roster,restoredSim)
 assert.deepEqual(res2,res1)
 assert.equal(roster.experience,8000,'Reloading during iron victory report must not double-pay XP')
 assert.deepEqual(s.stock,preStock,'Stock must still be pre-close before confirming report')

 const ui=createMockCeremony(()=>s)
 setBattleReport({
  won:true,scripted:false,retreat:false,caption:o.title,prompt:'',
  time:restoredSim.time,allies:restoredSim.units.filter(u=>u.ally),result:res2,inventory:roster,
  back:'点击空白处继续',victoryPay:makeOpts().victoryPay
 })
 assert.deepEqual(ui.render(s,'战斗胜利',false),['ceremony_win'])
 const tiles=ui.visiblePrizes()
 assert.deepEqual(tiles,[
  {index:0,frame:'item_green',src:'assets/star.webp',label:'修行经验',qty:'3,000',mark:''},
  {index:1,frame:'item_purple',src:'assets/gem.webp',label:'勾玉',qty:'50',mark:''},
  {index:2,frame:'item_silver',src:'assets/food.webp',label:'稻米',qty:'3,000',mark:''},
 ])
 assertValidAssets(tiles)
 // Ensure chapter/collect/defense rewards are NEVER mixed in.
 assert.ok(!tiles.some(t=>t.label==='木材'||t.label==='铁砂'||t.label==='铜钱'))
 for(const i of [0,1,2])ui.node('ceremony_win_prize_'+i).handlers.tap()
 assert.equal(ui.previews[1].ownedAtTap,preStock.jade)
 assert.equal(ui.previews[2].ownedAtTap,preStock.food)
 assert.match(ui.previews[1].description,/关闭战报后到账。/)
 assert.match(ui.previews[2].description,/关闭战报后到账。/)

 // Close report -> caseAction(s, 'victory') credits mineVictoryPay ONCE.
 assert.ok(caseAction(s,'victory'))
 assert.equal(s.trial.phase,'repair')
 assert.equal(s.stock.jade-preStock.jade,mineVictoryPay.jade)
 assert.equal(s.stock.food-preStock.food,mineVictoryPay.food)
 assert.equal(s.stock.wood-preStock.wood,0)
 assert.equal(s.stock.iron-preStock.iron,0)
 assert.equal(s.stock.coin-preStock.coin,0)
 assert.equal(caseAction(s,'victory'),false,'Second victory settlement must fail')
 assert.equal(makeOpts().victoryPay,undefined,'Post-fight trial phase must not expose mineVictoryPay')
 // Sanity: chapter/collect/defense constants remain intact and distinct.
 assert.deepEqual(firstChapterPay,{jade:50,wood:1000,food:1000})
 assert.deepEqual(mineCollectPay,{iron:1000})
 assert.deepEqual(defensePay,{jade:75,wood:2000,food:2000,iron:2000})
}

// 7. Non-regression: Drill (stage 3, drill=true) and Road battles (index 0 & 10) remain untouched.
{
 const s=demonstration()
 const roster=initGrowth(createRoster())
 const drillOpts={title:'奉行所 · 武场',stage:3,force:200,boss:false,drill:true,target:0}
 const drillRes=reward(roster,drillOpts,true)
 const drillItems=battlePrizeItems(drillRes,id=>'assets/hero-face-'+id+'.webp',roster,drillOpts.victoryPay)
 assert.ok(drillItems.some(p=>p.name==='修行经验'&&p.amount===1200))
 assert.ok(drillItems.some(p=>p.name==='技能书'&&p.amount===1200))
 assert.ok(!drillItems.some(p=>p.stock),'Drill must never show stock victoryPay')

 // Road battle 1-1 (index 0) uses roadRewards, not victoryPay.
 s.campaign.opened=1;s.campaign.cleared=0;s.campaign.won=[]
 const pay0=roadPay(s,0)
 const roadRoster=initGrowth(createRoster())
 const roadRes0=reward(roadRoster,{stage:4,checkpoint:points[0],road:true,guided:true,boss:false},true)
 const ui=createMockCeremony(()=>s)
 setBattleReport({
  won:true,scripted:false,retreat:false,caption:'宿场街 · 1-1',prompt:'',
  time:15,allies:[],result:roadRes0,inventory:roadRoster,back:'点击空白处继续',
  roadRewards:pay0,victoryPay:undefined
 })
 assert.deepEqual(ui.render(s,'战斗胜利',false),['ceremony_win'])
 const roadTiles=ui.visiblePrizes()
 assert.deepEqual(roadTiles.map(t=>[t.label,t.qty]),[
  ['修行经验','5,000'],['勾玉','50'],['稻米','1,700'],['木材','1,700']
 ])
 ui.node('ceremony_win_prize_1').handlers.tap()
 assert.match(ui.previews[0].description,/返回地图后到账。/,'Road battle tooltip must remain untouched')
 const preRoad={...s.stock}
 resolvePoint(s,0,true)
 assert.equal(s.stock.jade-preRoad.jade,50)
 assert.equal(s.stock.food-preRoad.food,1700)
 assert.equal(s.stock.wood-preRoad.wood,1700)
 assert.equal(s.stock.iron-preRoad.iron,0)
}

setBattleReport()
console.log('PASS Batch 13 battle victory report verification: Step 17, Step 33, Iron Mine (+reload/defeat/retry), Drill, Road, growth-plugin, PXUI ceremony & tooltips')
