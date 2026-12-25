import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {demonstration,start} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'

const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(ctx.parentURL?.endsWith('/story-panels.ts')){
   if(specifier.endsWith('.css'))return {url:'data:text/javascript,export{}',shortCircuit:true}
   if(specifier.endsWith('.png'))return {url:'data:text/javascript,export default "stub.png"',shortCircuit:true}
  }
  return next(specifier,ctx)
 }
})
const {storyPanel}=await import('../src/story-panels.ts')
hooks.deregister()

const pict=(k)=>k
const s=demonstration()
openStory(s)

// 1. Wanted board (OrderForArrestBoard) from HUD '悬赏' button
const board=storyPanel(s,'悬赏',pict)
assert.ok(board,'悬赏 should render 赤鬼六恶悬赏榜')
assert.match(board,/赤鬼六恶 · 悬赏榜/)
assert.match(board,/黑狼 · 水野源太/)
assert.match(board,/蛮牛 · 杉山熊藏/)
assert.match(board,/水獭 · 谷口右京/)

// 2. Beacon ('烽火' & legacy '雷达') and Academy ('研究') never dead-click
const beacon=storyPanel(s,'烽火',pict)
assert.ok(beacon&&/烽火楼 · 情报与押送/.test(beacon))
assert.equal(storyPanel(s,'雷达',pict),beacon)
const academy=storyPanel(s,'研究',pict)
assert.match(academy,/学问所尚未开放/)
assert.doesNotMatch(academy,/已掌握|双班营造/)
const campus=demonstration()
campus.campaign.cleared=10
campus.campaign.levels[30]=1
assert.match(storyPanel(campus,'研究',pict),/data-act="tech-tree-1"/)

// 3. Two-stage Commendation modal: Stage 1 has NO use button; Stage 2 HAS use button
s.land.commendationClaim='heir'
const claimHtml=storyPanel(s,'嘉奖令-领',pict)
assert.ok(claimHtml&&/收下嘉奖令/.test(claimHtml))
assert.doesNotMatch(claimHtml,/嘉奖-用/)

delete s.land.commendationClaim
s.land.commendationUse='heir'
const useHtml=storyPanel(s,'嘉奖令-用',pict)
assert.ok(useHtml&&/嘉奖-用/.test(useHtml)&&/疗伤所/.test(useHtml))

// 4. Urgent Interphone modal on Prison Riot ('奉行所急报')
const riotIdx=beats.findIndex(b=>b.title==='奉行所急报')
assert.ok(riotIdx>=0)
s.land.cursor=riotIdx
const interphone=storyPanel(s,'奉行令',pict)
assert.ok(interphone&&/急报传令/.test(interphone)&&/策马回援/.test(interphone))

// 5. Bounty beat opens Wanted Board with exact cursor completion CTA
const bountyIdx=beats.findIndex(b=>b.kind==='bounty')
assert.ok(bountyIdx>=0)
s.land.cursor=bountyIdx
const bountyHtml=storyPanel(s,'奉行令',pict)
assert.ok(bountyHtml&&/赤鬼六恶 · 悬赏榜/.test(bountyHtml)&&bountyHtml.includes('办妥-'+bountyIdx))

// 6. Fresh save guard: commendation panels stay hidden when flags unset
const fresh=start()
assert.equal(storyPanel(fresh,'嘉奖令-领',pict),undefined)
assert.equal(storyPanel(fresh,'嘉奖令-用',pict),undefined)

console.log('PASS story panels: wanted board, 2-stage commendation, interphone, beacon and academy')
