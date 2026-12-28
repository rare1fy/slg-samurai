import {readFileSync} from 'node:fs'
import {outlaws,custodyRegister,grants} from '../src/edo-records.ts'
import {commanders} from '../src/battle/commanders.ts'
import {pursuitStatus} from '../src/field-status.ts'
import {points} from '../src/campaign.ts'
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

// 1. Wanted board (OrderForArrestBoard) from HUD '缉捕' button
const board=storyPanel(s,'缉捕',pict)
assert.ok(board,'缉捕 should render 赤鬼众人相书')
assert.match(board,/赤鬼众人相书/)
assert.match(board,/砦主 · 望月源十郎/)
assert.match(board,/博徒头目 · 堀田弥五郎/)
assert.match(board,/川船问屋 · 川合宗兵卫/)

// 2. Beacon ('烽火' & legacy '瞭望') and Academy ('研究') never dead-click
const beacon=storyPanel(s,'烽火',pict)
assert.ok(beacon&&/烽火楼 · 情报与押送/.test(beacon))
assert.equal(storyPanel(s,'瞭望',pict),beacon)
const ui=JSON.parse(readFileSync('ui/layout.json','utf8')).screens
const ids=new Map()
function visit(n){
 if(n.id)ids.set(n.id,n)
 n.children?.forEach(visit)
}
Object.values(ui).forEach(visit)
const shown=id=>ids.get(id)?.mock?.v??ids.get(id)?.text
assert.equal(new Set(outlaws.map(o=>o.actor)).size,6)
for(const [i,o] of outlaws.entries()){
 assert.ok(board.includes(o.role+' · '+o.name))
 const match=Object.values(commanders).find(c=>c.label===(o.target||'west-gate'))
 assert.equal(Number(match?.role),o.actor)
 if(o.target)assert.ok(points.some(p=>p.label===o.target&&p.area===o.area))
 for(const prefix of ['quest_wanted_'+i,'warrant_card'+i]){
  assert.equal(shown(prefix+'_title'),o.role)
  assert.equal(shown(prefix+'_name'),o.name)
  assert.equal(ids.get(prefix+'_face').src,'assets/agent-'+o.actor+'.webp')
 }
}
assert.equal(shown('inn_warrant_name'),outlaws[0].name)
assert.equal(shown('inn_warrant_alias').replace(/\s/g,''),outlaws[0].role)
const after=structuredClone(s)
after.land.done.push(64)
after.campaign.won=points.map((_,i)=>i)
assert.deepEqual(outlaws.map(o=>pursuitStatus(after,o).status),['已擒获','已擒获','已擒获','已击退','已击退','已逐出赤松'])
const clearedBoard=storyPanel(after,'缉捕',pict)
assert.ok(clearedBoard&&clearedBoard.includes('data-act="战报"')&&clearedBoard.includes('查看战报'))

for(const {actor,name} of custodyRegister){
 assert.ok(beacon.includes(name))
 assert.equal(shown('world_archive_record_'+actor+'_title'),name)
}
assert.equal(shown('quest_merit_title'),'老中奉书')
assert.doesNotMatch(JSON.stringify(ui).replace(/\\n|\s/g,''),/牛仔|嘉奖令|悬赏|通缉榜|黑狼|蛮牛|水獭|赤鬼六恶|水野源太|杉山熊藏|谷口右京|赤坂传次|弓削绿|鬼头玄蕃/)

const academy=storyPanel(s,'研究',pict)
assert.match(academy,/学问所尚未开放/)
assert.doesNotMatch(academy,/已掌握|双班营造/)
const campus=demonstration()
campus.campaign.cleared=10
campus.campaign.levels[30]=1
assert.match(storyPanel(campus,'研究',pict),/data-act="tech-tree-1"/)

// 3. Two-stage Commendation modal: Stage 1 has NO use button; Stage 2 HAS use button
s.land.commendationClaim='heir'
const claimHtml=storyPanel(s,'奉书-领',pict)
assert.ok(claimHtml&&/接领奉书/.test(claimHtml))
assert.doesNotMatch(claimHtml,/奉书-用/)

delete s.land.commendationClaim
s.land.commendationUse='heir'
const useHtml=storyPanel(s,'奉书-用',pict)
assert.ok(useHtml&&/奉书-用/.test(useHtml)&&/疗伤所/.test(useHtml))

for(const [key,{deed,order,building}] of Object.entries(grants)){
 s.land.commendationClaim=key
 const letter=storyPanel(s,'奉书-领',pict)
 assert.ok(letter.includes('老中奉书')&&letter.includes(deed)&&letter.includes(order))
 assert.ok(!letter.includes('奉书-用'))
 delete s.land.commendationClaim
 s.land.commendationUse=key
 const approval=storyPanel(s,'奉书-用',pict)
 assert.ok(approval.includes('开设'+building)&&approval.includes('奉书-用'))
 delete s.land.commendationUse
}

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
assert.ok(bountyHtml&&/赤鬼众人相书/.test(bountyHtml)&&bountyHtml.includes('办妥-'+bountyIdx))

// 6. Fresh save guard: commendation panels stay hidden when flags unset
const fresh=start()
assert.equal(storyPanel(fresh,'奉书-领',pict),undefined)
assert.equal(storyPanel(fresh,'奉书-用',pict),undefined)

console.log('PASS story panels: wanted board, 2-stage commendation, interphone, beacon and academy')
