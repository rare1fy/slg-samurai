// Standalone unit tests for the bottom-left Sheriff-style Quest HUD state machine,
// scene/stage emblem switching, expand/collapse & click routing, animations, and layout schema.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {start} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'
import {story} from '../src/design.ts'
import {taskBanner} from '../src/task-banner.ts'
import {
 QUEST_LAYOUT,
 QUEST_TIMING,
 QuestHudTracker,
 bindQuestHud,
 isExplorationUnlocked,
 isOfficeIndoor,
 isReturnHintActive,
 measureBannerTextWidth,
 resolveQuestEmblem,
 resolveQuestTone,
} from '../src/pxui/quest-hud.ts'
import {bindHome} from '../src/pxui/home.ts'

const layout=JSON.parse(readFileSync('ui/layout.json','utf8'))

function makeMockUi(doc){
 const nodes=new Map()
 const shown=new Set()
 const makeHandle=(id,data={id})=>{
  const h={
   id,data,ov:{},vars:null,ls:{},
   set(props){
    if(props.vars)h.vars={...h.vars,...props.vars}
    for(const [k,v] of Object.entries(props))if(k!=='vars')h.ov[k]=v
    return h
   },
   get visible(){return 'visible' in h.ov?h.ov.visible!==false:h.data.visible!==false},
   on(type,fn){(h.ls[type]??=[]).push(fn);return h},
   tap(){for(const fn of h.ls.tap||[])fn()},
  }
  return h
 }
 const index=(n)=>{
  nodes.set(n.id,makeHandle(n.id,n))
  n.children?.forEach(index)
 }
 for(const s of Object.values(doc.screens))s.children.forEach(index)
 let clockMs=1000
 const ui={
  layout:doc,
  base:'',
  _st:{dirty:false,assetMap:{}},
  platform:{now:()=>clockMs},
  screens:()=>Object.keys(doc.screens),
  node:(id)=>{
   if(!nodes.has(id))nodes.set(id,makeHandle(id))
   return nodes.get(id)
  },
  show:(...names)=>{for(const n of names)shown.add(n)},
  only:(...names)=>{shown.clear();for(const n of names)shown.add(n)},
  isShown:(n)=>shown.has(n),
  render:()=>null,
  setNow:(ms)=>{clockMs=ms},
 }
 return ui
}

function landStateAt(questId,scene='city'){
 const s=start()
 s.step=story.length
 s.dialogue=''
 s.phase='talk'
 openStory(s)
 const idx=beats.findIndex(b=>b.id===questId)
 assert.ok(idx>=0,'missing beat '+questId)
 s.land.cursor=idx
 s.scene=scene
 if(beats[idx].hall)s.land.hall=beats[idx].hall
 return s
}

// 1. Emblem mode across stages & scenes (Oba Genzo portrait vs late-game scroll).
{
 const earlyCity=start()
 earlyCity.step=36;earlyCity.scene='city';earlyCity.dialogue=''
 assert.equal(isExplorationUnlocked(earlyCity),false)
 assert.equal(resolveQuestEmblem(earlyCity),'portrait','early town (#001-#029) uses Oba Genzo portrait')

 const keep3=landStateAt(57,'city')
 assert.equal(isExplorationUnlocked(keep3),false)
 assert.equal(resolveQuestEmblem(keep3),'portrait','pre-exploration town (#223) keeps portrait')

 const blackwall1=landStateAt(64,'room')
 assert.equal(blackwall1.land.hall,'blackwall')
 assert.equal(isOfficeIndoor(blackwall1),false,'Blackwall is non-collapsible corridor (#344/#362)')
 assert.equal(resolveQuestEmblem(blackwall1),'portrait','Blackwall #1 before exploration keeps portrait')

 const clinic=landStateAt(102,'room')
 assert.equal(clinic.land.hall,'clinic')
 assert.equal(isOfficeIndoor(clinic),true,'clinic is indoor office collapsible (#390)')
 assert.equal(resolveQuestEmblem(clinic),'portrait','clinic uses portrait (#390)')

 const stage1=landStateAt(80,'city')
 stage1.land.done.push(79)
 stage1.campaign.opened=1
 assert.equal(isExplorationUnlocked(stage1),true)
 assert.equal(resolveQuestEmblem(stage1),'scroll','outdoor after exploration unlock (#524/#593/#1335) switches to quest scroll')

 const lateIndoor=landStateAt(118,'prison')
 lateIndoor.land.done.push(79)
 lateIndoor.campaign.opened=3
 assert.equal(resolveQuestEmblem(lateIndoor),'portrait','late-game indoor office (#737/#1338/#1339) still uses Oba Genzo portrait')

 const blackwall2=landStateAt(108,'room')
 blackwall2.land.done.push(79)
 blackwall2.campaign.opened=2
 assert.equal(blackwall2.land.hall,'blackwall')
 assert.equal(resolveQuestEmblem(blackwall2),'scroll','Blackwall #2 after exploration unlock (#951) uses scroll')
}

// 2. Tone & glow off during construction timer (#012 / #1079) and indoor return-hint (#764).
{
 assert.equal(resolveQuestTone('task',false),'active')
 assert.equal(resolveQuestTone('timer',false),'quiet','timer turns off blue glow (#012/#1079)')
 assert.equal(resolveQuestTone('task',true),'quiet','indoor return-hint turns off blue glow (#764)')
 assert.equal(resolveQuestTone('done',true),'done','completion always highlights')
 assert.equal(resolveQuestTone('claim',true),'claim','claim always highlights')
 assert.equal(resolveQuestTone('short',true),'short','shortage always alerts')

 const s=start()
 s.step=33;s.scene='prison';s.dialogue=''
 assert.equal(isReturnHintActive(s),true,'prison with city task highlights Town return')
}

// 3. Completion green check -> next task sweep flash (#029 / #593 -> #594).
{
 const tracker=new QuestHudTracker(false)
 const s=landStateAt(81,'city')
 s.land.done.push(79);s.campaign.opened=1
 const t0=1000
 const r1=taskBanner(s,t0)
 assert.ok(r1)
 const f1=tracker.sync(s,r1,t0)
 assert.equal(f1.expanded,true)
 assert.equal(f1.emblem,'scroll')
 assert.equal(f1.mode,'task')
 assert.equal(f1.aura,1)

 // Complete stage 2 -> stage 3 (real step + cursor advance).
 s.step++
 s.land.cursor++
 const rDone=taskBanner(s,t0+1000)
 assert.equal(rDone?.mode,'done')
 const fDone=tracker.sync(s,rDone,t0+1000)
 assert.equal(fDone.mode,'done')
 assert.equal(tracker.tapBook(s,t0+1000).kind,'hold')
 assert.equal(fDone.tone,'done')
 assert.ok(fDone.checkScale<0.5,'green check starts popping in from small scale')
 assert.ok(fDone.markerX>=QUEST_LAYOUT.markerMinX&&fDone.markerX<=QUEST_LAYOUT.markerMaxX)
 const fDoneMid=tracker.sample(s,t0+1000+QUEST_TIMING.checkPopMs*0.65)
 assert.ok(fDoneMid.checkScale>1.0,'green check overshoots slightly during spring pop')
 const fDoneEnd=tracker.sample(s,t0+1000+QUEST_TIMING.checkPopMs+10)
 assert.equal(fDoneEnd.checkScale,1)

 // Guard against accidental double-taps during green-check done hold (hud.md 7.5).
 assert.equal(tracker.tapAction(s,t0+1200),null,'done hold suppresses stale tapAction')

 // Tick normally through the 900ms done hold (matching ~100ms home() cadence).
 for(let ms=t0+1100;ms<=t0+1850;ms+=150){
  const rHold=taskBanner(s,ms)
  assert.equal(rHold?.mode,'done')
  tracker.sync(s,rHold,ms)
 }

 // After 900ms done window expires, switches cleanly to next task with sweep flash + scroll shockwave ring.
 const rNext=taskBanner(s,t0+2000)
 assert.equal(rNext?.mode,'task')
 const fNext=tracker.sync(s,rNext,t0+2000)
 const fNextSweep=tracker.sample(s,t0+2000+QUEST_TIMING.flashMs*0.5)
 assert.ok(fNextSweep.flash>0.9,'next-task sweep flash peaks mid-transition')
 assert.ok(fNextSweep.sweep>0.4,'horizontal sweep progresses across banner')
 const fExitWave=tracker.sample(s,t0+2000+QUEST_TIMING.exitBurstMs*0.5)
 assert.ok(fExitWave.exitBurst>0.3&&fExitWave.exitBurst<0.8,'post-exploration scroll emits expanding shockwave ring on done->next (#521+)')
 assert.equal(fNext.expanded,true)
}

// 4. Indoor collapse/expand (#390, #146->#147, #757, #1338->#1339) & movement protection.
{
 const tracker=new QuestHudTracker(false)
 // Entering clinic (room/clinic) starts collapsed: glowing Oba Genzo avatar + sparkles ONLY (#390).
 const clinic=landStateAt(102,'room')
 const row=taskBanner(clinic,1000)
 const f0=tracker.sync(clinic,row,1000)
 assert.equal(f0.emblem,'portrait')
 assert.equal(f0.expanded,false,'clinic starts collapsed (#390)')
 assert.equal(f0.expand,0)
 assert.equal(f0.aura,1,'collapsed clinic avatar still has blue glow + sparkles (#390)')
 assert.equal(f0.badgeAction,'令','tapping collapsed badge previews guide action')

 // Tapping collapsed badge expands banner smoothly and returns guide action (#147 / #1339).
 const tap1=tracker.tapBook(clinic,1500)
 assert.equal(tap1.kind,'expand-guide')
 assert.equal(tap1.action,'令')
 const fMid=tracker.sample(clinic,1500+QUEST_TIMING.expandMs*0.5)
 assert.ok(fMid.expand>0.4&&fMid.expand<1,'banner slides smoothly out behind badge')
 const fOpen=tracker.sample(clinic,1500+QUEST_TIMING.expandMs+20)
 assert.equal(fOpen.expanded,true)
 assert.equal(fOpen.expand,1)
 assert.equal(fOpen.badgeAction,'令','the whole tracked objective focuses its target')

 // A second tap refreshes the same target.
 const tap2=tracker.tapBook(clinic,2000)
 assert.equal(tap2.kind,'expand-guide')
 assert.equal(tap2.action,'令')

 // Auto-collapses after tap dwell (~3.0s) with zero user input (matches #147 / hud.md 7.3).
 const fBeforeDwell=tracker.sample(clinic,2000+QUEST_TIMING.tapDwellMs-200)
 assert.equal(fBeforeDwell.expanded,true)
 const fAfterDwell=tracker.sample(clinic,2000+QUEST_TIMING.tapDwellMs+50)
 assert.equal(fAfterDwell.expanded,false)
 const fClosed=tracker.sample(clinic,2000+QUEST_TIMING.tapDwellMs+50+QUEST_TIMING.collapseMs+20)
 assert.equal(fClosed.expand,0,'fully collapsed after slide-in completes')

 // Chapter indoor pad completion retracts cleanly without popping green check (hud.md 4.4 / 7.4 E).
 clinic.step++
 clinic.land.cursor++
 const rIndoorDone=taskBanner(clinic,2000+QUEST_TIMING.tapDwellMs+400)
 const fIndoorDone=tracker.sync(clinic,rIndoorDone,2000+QUEST_TIMING.tapDwellMs+400)
 assert.notEqual(fIndoorDone.mode,'done','chapter indoor completion suppresses intrusive green-check ribbon')
}

// 5. Indoor movement grace (never collapses during 1.1s-1.7s quest-camera/station-entry window) & progress stay-collapsed (#151/#402).
{
 const tracker=new QuestHudTracker(false)
 const s=start()
 s.step=4;s.leg=1;s.scene='prison';s.dialogue=''
 const r0=taskBanner(s,1000)
 const f0=tracker.sync(s,r0,1000)
 assert.equal(f0.expanded,true,'cold-load opening prison starts expanded for quest-camera/tutorial')
 // Still expanded at 1700ms across regular 150ms HUD ticks (covers quest-camera 1100ms & station-entry 1680ms).
 let t=1000
 for(let i=0;i<11;i++){
  t+=150
  const fStep=tracker.sync(s,r0,t)
  assert.equal(fStep.expanded,true,'stays expanded during readability grace window at '+t)
 }

 // After grace period (2200ms) + sustained walking (>700ms), smoothly collapses indoors.
 while(t<1000+QUEST_TIMING.moveGraceMs+150){
  t+=150
  tracker.sync(s,r0,t)
 }
 let fWalk=tracker.sample(s,t)
 for(let i=0;i<7;i++){
  t+=150
  s.pos=[s.pos[0]+0.25,s.pos[1]]
  fWalk=tracker.sync(s,r0,t)
 }
 assert.equal(fWalk.expanded,false,'sustained indoor movement collapses banner cleanly')

 // Progress increment on SAME task while collapsed keeps banner collapsed (#151/#402) and fires burst on badge.
 const annex=landStateAt(45,'room')
 annex.scene='city'
 tracker.sync(annex,taskBanner(annex,5000),5000)
 annex.scene='room';annex.land.hall='east'
 const fEnter=tracker.sync(annex,taskBanner(annex,5100),5100)
 assert.equal(fEnter.expanded,false,'city -> east annex starts collapsed (#146)')
 annex.land.counts[45]=1
 const fProg=tracker.sync(annex,taskBanner(annex,5200),5200)
 assert.equal(fProg.expanded,false,'progress 0/3 -> 1/3 indoors does not falsely pop banner open (#151)')
 const fProgBurst=tracker.sample(annex,5260)
 assert.ok(fProgBurst.burst>0,'progress increment still triggers badge sparkle burst')
}

// 6. Dialogue/cutscene gap, save reload/rollback, and shortage/claim forced-expand safety.
{
 const tracker=new QuestHudTracker(false)
 const s1=landStateAt(102,'room')
 tracker.sync(s1,taskBanner(s1,1000),1000)
 // Simulate 5-second modal/dialogue obscured gap on same task: stays collapsed (#390/#410).
 const fResume=tracker.sync(s1,taskBanner(s1,6000),6000)
 assert.equal(fResume.expanded,false)
 assert.equal(fResume.flash,0,'no phantom flash on obscured resume with unchanged task')

 // Resource shortage indoors MUST expand so player sees recovery hint.
 s1.stock.coin=0
 s1.deposit.short=true
 const rShort=taskBanner(s1,6100)
 assert.equal(rShort?.mode,'short')
 const fShort=tracker.sync(s1,rShort,6100)
 assert.equal(fShort.expanded,true,'shortage warning forces expand')
 assert.equal(fShort.tone,'short')

 // Save reload (new State object) resets tracker with zero phantom done/flash.
 const sReload=landStateAt(81,'city')
 sReload.land.done.push(79);sReload.campaign.opened=1
 const fReload=tracker.sync(sReload,taskBanner(sReload,7000),7000)
 assert.equal(fReload.mode,'task')
 assert.equal(fReload.flash,0)
 assert.equal(fReload.burst,0)

 // Tutorial hint (step 2/3) always stays expanded and exposes quest_hint.
 const sHint=start()
 sHint.step=2;sHint.scene='prison';sHint.dialogue=''
 const fHint=tracker.sync(sHint,taskBanner(sHint,8000),8000)
 assert.equal(fHint.expanded,true)
 assert.equal(fHint.hint,true)
 const fHintLater=tracker.sample(sHint,8000+QUEST_TIMING.indoorDwellMs*2)
 assert.equal(fHintLater.expanded,true,'never auto-collapses while tutorial hand points at banner')
}

// 7. End-to-end bindHome integration: no click-swallowing when collapsed, preserves exact act semantics.
{
 const ui=makeMockUi(layout)
 const fired=[]
 const updateHome=bindHome(ui,id=>fired.push(id))

 // Clinic collapsed state -> home_quest_action is hidden (cannot swallow touches), badge tap expands + guides.
 const clinic=landStateAt(102,'room')
 ui.setNow(1000)
 const screens=updateHome(clinic,false,false)
 assert.ok(screens.includes('home_quest'))
 ui.only(...screens)
 assert.equal(ui.node('home_quest_action').visible,false,'collapsed indoor banner hides home_quest_action so floor clicks are never swallowed')
 assert.equal(ui.node('home_quest_text').vars.v,'修建疗伤所','home_quest_text vars.v stays synced even while collapsed')
 assert.equal(ui.node('home_quest_pic').ov.src,'assets/agent-139.webp')

 ui.setNow(1200)
 ui.node('home_quest_book').tap()
 assert.deepEqual(fired,['令'],'tapping collapsed avatar indoors expands and guides')
 // After expand completes, action is visible and a second badge tap still focuses the objective.
 ui.setNow(1600)
 ui.render()
 assert.equal(ui.node('home_quest_action').visible,true)
 assert.equal(ui.node('home_quest_action').ov.w,QUEST_LAYOUT.actionW)
 ui.node('home_quest_book').tap()
 assert.deepEqual(fired,['令','令'],'tapping expanded badge focuses the tracked task')

 // Outdoor city post-exploration: scroll emblem, both halves focus the same objective.
 fired.length=0
 const city=landStateAt(80,'city')
 city.land.done.push(79);city.campaign.opened=1
 ui.setNow(2000)
 const cityScreens=updateHome(city,false,false)
 ui.only(...cityScreens)
 assert.equal(ui.node('home_quest_pic').ov.src,'assets/b-icon-quest.webp')
 assert.equal(ui.node('home_quest_action').visible,true)
 ui.node('home_quest_action').tap()
 ui.node('home_quest_book').tap()
 assert.deepEqual(fired,['令','令'])
 assert.equal(ui.node('home_quest_count').visible,false)
 assert.equal(ui.node('home_quest_dot').visible,false)

 // Construction timer on active keep upgrade (quest 117, matching #1076) -> quiet tone, aura dims to 0;
 // clearing timer re-ignites glow with sweep flash.
 const keep5=landStateAt(117,'city')
 keep5.land.done.push(79);keep5.campaign.opened=2
 keep5.order={lot:'castle',left:55,time:60}
 const timerTracker=new QuestHudTracker(false)
 const fTimer0=timerTracker.sync(keep5,taskBanner(keep5,2500),2500)
 assert.equal(fTimer0.mode,'timer')
 assert.equal(fTimer0.tone,'quiet')
 assert.equal(fTimer0.aura,0)
 assert.doesNotMatch(fTimer0.text,/秒|\d+\/\d+/)
 keep5.order=null
 const fTimerEnd=timerTracker.sync(keep5,taskBanner(keep5,2650),2650)
 assert.equal(fTimerEnd.tone,'active')
 assert.ok(timerTracker.sample(keep5,2650+QUEST_TIMING.flashMs*0.5).flash>0.8,'leaving timer re-ignites glow with sweep flash')

 // Emblem transition from Oba Genzo portrait -> quest scroll (#521 unlock) emits shockwave + flash.
 const unlockState=landStateAt(79,'city')
 const unlockTracker=new QuestHudTracker(false)
 const fPre=unlockTracker.sync(unlockState,taskBanner(unlockState,3000),3000)
 assert.equal(fPre.emblem,'portrait')
 unlockState.land.done.push(79)
 unlockState.campaign.opened=1
 unlockState.land.cursor=beats.findIndex(b=>b.id===80)
 const fPost=unlockTracker.sync(unlockState,taskBanner(unlockState,3150),3150)
 assert.equal(fPost.emblem,'scroll')
 assert.ok(unlockTracker.sample(unlockState,3150+QUEST_TIMING.exitBurstMs*0.5).exitBurst>0.3,'portrait->scroll emblem unlock emits radial wave (#521)')
}

// The first resource handoff must show the finished task during the flight,
// before the dialogue hides the HUD. It must never consume a second reward.
{
 const ui=makeMockUi(layout),calls=[]
 const home=bindHome(ui,id=>calls.push(id)),s=start()
 s.step=36;s.scene='city';s.dialogue=''
 home(s,false,false)
 assert.equal(ui.node('home_quest_text').vars.v,'收取稻米')
 s.step++;s.dialogue='37'
 assert.deepEqual(home(s,false,true,true),['home_profile','home_quest'])
 assert.equal(ui.node('home_quest_done').vars.v,'收取稻米')
 assert.equal(ui.node('home_quest_check').visible,true)
 assert.ok(ui.node('home_quest_check').ov.x>=QUEST_LAYOUT.textBaseX+4*19+4,'check leaves a gap after all four glyphs')
 ui.node('home_quest_action').tap()
 ui.node('home_quest_book').tap()
 assert.deepEqual(calls,[])
 const wing=landStateAt(94,'room'),tracker=new QuestHudTracker()
 tracker.sync(wing,taskBanner(wing,1000),1000)
 wing.land.cursor=beats.findIndex(b=>b.id===95)
 tracker.sync(wing,taskBanner(wing,1100),1100)
 const end=1100+QUEST_TIMING.indoorDwellMs
 assert.ok(tracker.sample(wing,end-240).expand<.01)
 assert.equal(tracker.sample(wing,end+50).expand,1)
 tracker.tapBook(wing,end+100)
 assert.equal(tracker.sample(wing,end+3500).expanded,false)
}

// 8. Verify incremental home_quest layout integrity & text measurement sanity.
{
 const qRoot=layout.screens.home_quest.children[0]
 assert.equal(qRoot.id,'home_quest')
 const childIds=qRoot.children.map(c=>c.id)
 assert.deepEqual(childIds,['home_quest_bg','home_quest_action','home_quest_book','home_quest_fx','home_quest_hint'])
 const fxNode=qRoot.children.find(c=>c.id==='home_quest_fx')
 assert.equal(fxNode.act,undefined,'sparkle layer must never be interactive')
 assert.equal(fxNode.pe,undefined,'sparkle layer must never capture pointer events')
 const actionNode=qRoot.children.find(c=>c.id==='home_quest_action')
 assert.equal(actionNode.clip,true,'banner action group clips sliding text cleanly')
 const textNode=actionNode.children.find(c=>c.id==='home_quest_text')
 assert.equal(textNode.color,'#ffffff','banner text is crisp white')
 assert.ok(textNode.outline&&textNode.outlineW<=1,'banner text has thin dark outline')
 assert.ok(measureBannerTextWidth('收取稻米')<measureBannerTextWidth('审理黑田佐助案 (1/2)'))
}

console.log('Quest HUD unit tests passed: emblem modes, glow/quiet states, done/progress/next FX, indoor expand/collapse, click routing, save safety, layout schema.')
