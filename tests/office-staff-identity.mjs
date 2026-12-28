// Static regression test for Batch 10:
// Verifies Magistrate's Office ordinary staff use unified job titles without
// personal names, 2D portraits/UI never borrow combat hero Chiyo (132) as a
// precinct officer, combat hero Chiyo (132) and standalone story characters
// (including Genzo 139) remain intact, and ZH/JA subtitles + recording metadata
// are fully aligned. Pure Node — launches no browser or game.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {ids,roster} from '../art/edo-cast/roster.js'
import {story} from '../src/design.ts'
import {sourceScenes,cast} from '../src/story.ts'
import {acting,expression,officeActs} from '../src/expressions.ts'
import {trialLines} from '../src/trial-lines.ts'
import {beats} from '../src/land.ts'
import {questChapters} from '../src/quest-book.ts'
import {heroes} from '../src/battle/combat.ts'
import {start,demonstration} from '../src/game.ts'
import {taskBanner} from '../src/task-banner.ts'
import {avatars as castAvatars,busts,constableBust} from '../src/cast-art.ts'
import plainZh from '../src/plain-zh.json' with {type:'json'}
import scriptJson from '../voice/recording/script.json' with {type:'json'}
import playbackJson from '../voice/recording/playback.json' with {type:'json'}

// 1. Roster & hero/staff role separation
const guard147=roster.get('147')
assert.equal(guard147.fullName,'捕吏')
assert.equal(guard147.name,'捕吏')
assert.equal(guard147.job,'捕吏')
assert.equal(guard147.nameJa,'同心')
assert.doesNotMatch(JSON.stringify(guard147),/宗次|藤村|清水千代|千代/)

const hero132=roster.get('132')
assert.equal(ids.guard,132,'ids.guard must stay 132 for combat hero Chiyo')
assert.equal(hero132.fullName,'清水千代')
assert.equal(hero132.name,'千代')
assert.equal(hero132.job,'枪士','hero Chiyo title must be 枪士, not 捕吏')
assert.equal(heroes[1].role,'guard')
assert.equal(heroes[1].name,'千代')
assert.equal(heroes[1].skill,'破阵枪')

const battleIndexSrc=readFileSync(new URL('../src/battle/index.ts',import.meta.url),'utf8')
assert.match(battleIndexSrc,/const offices:Record<string,string>=\{[^}]*guard:'枪士'/)

// Standalone story characters & prisoners MUST keep their names
for(const [id,fullName] of [
 ['141','赤松景久'],['139','大场源藏'],['149','松井弥七'],['142','坂井玄次'],
 ['153','山冈甚六'],['151','三桥绢'],['158','高垣志乃'],['170','关口绫'],
 ['144','米仓初'],['148','酒井宗平'],['137','荒木甚内'],['150','门胁九郎'],['140','风间铃']
]){
 assert.equal(roster.get(id)?.fullName,fullName,'standalone character '+id+' must keep fullName')
}

// 2. Portraits separation: battlePortrait('guard') stays hero 132 (combat/hero UI only),
// first constable (soji) keeps 147 + acting.report, second female constable (guard) uses dedicated constableBust.
assert.ok(constableBust,'constableBust must be defined in src/cast-art.ts')
assert.notEqual(constableBust,busts[147],'constableBust must not alias male bust 147')
assert.notEqual(constableBust,busts[132],'constableBust must not alias combat hero Chiyo 132')
assert.notEqual(constableBust,acting.report,'constableBust must not alias male soji-report')
const constableBytes=readFileSync(fileURLToPath(constableBust))
assert.equal(constableBytes.subarray(0,4).toString(),'RIFF')
assert.equal(constableBytes.subarray(8,12).toString(),'WEBP')
assert.ok(!constableBytes.equals(readFileSync(fileURLToPath(busts[147]))),'constable.webp must be distinct from 147.webp')
assert.ok(!constableBytes.equals(readFileSync(fileURLToPath(busts[132]))),'constable.webp must be distinct from 132.webp')
assert.ok(!constableBytes.equals(readFileSync(fileURLToPath(acting.report))),'constable.webp must be distinct from soji-report.webp')

// Audit battlePortrait callers across src/ so avatars.guard (castAvatars[132]) cannot leak into ordinary staff UI.
const battlePortraitCallers=[]
const scanSrc=(dir,prefix='')=>{
 for(const ent of readdirSync(dir,{withFileTypes:true})){
  const rel=prefix?prefix+'/'+ent.name:ent.name
  const full=new URL(ent.name+(ent.isDirectory()?'/':''),dir)
  if(ent.isDirectory())scanSrc(full,rel)
  else if(ent.name.endsWith('.ts')){
   const txt=readFileSync(full,'utf8')
   if(/\bbattlePortrait\s*\(/.test(txt)&&rel!=='engine/portraits.ts')battlePortraitCallers.push(rel)
  }
 }
}
scanSrc(new URL('../src/',import.meta.url))
assert.deepEqual(battlePortraitCallers.sort(),['battle/field.ts','battle/index.ts','retainers.ts'],
 'battlePortrait must only be invoked by combat/hero modules, never ordinary staff UI')

const appended=[]
const speechEl={prepend(el){appended.push(el)}}
globalThis.document={
 hidden:false,
 getElementById:id=>id==='speech'?speechEl:null,
 createElement:()=>({className:'',dataset:{},classList:{toggle(){}},setAttribute(){},replaceChildren(...kids){this.kids=kids}})
}
globalThis.Image=class{alt='';draggable=false;src='';complete=true;naturalWidth=64;decode(){return Promise.resolve()}}
const {battlePortrait,portraits}=await import('../src/engine/portraits.ts')
assert.equal(battlePortrait('guard'),castAvatars[132],'battlePortrait(guard) must remain combat hero Chiyo (132)')
const drawPortrait=portraits()
const frame=appended[0]
// First constable (soji) keeps 147 + soji-report expression
drawPortrait(null,'soji',0,false,-1,'3',0)
assert.equal(frame.kids[0].src,busts[147],'first constable soji (3_0) must stay 147')
drawPortrait(null,'soji',0,false,-1,'6',0)
assert.equal(frame.kids[0].src,acting.report,'first constable soji report (6_0) must stay soji-report')
// Second female constable (guard) uses dedicated constableBust on ALL dialogue & urgent report cues
for(const [scene,line] of [['7',0],['16',0],['mill',0],['26',0],['a2-4',0],['riot',0],['clinic_trouble',0],['dojo_trouble',0],['range_trouble',0],['stable_intro',0]]){
 drawPortrait(null,'guard',0,false,-1,scene,line)
 assert.equal(frame.kids[0].src,constableBust,'female constable guard ('+scene+'_'+line+') must use dedicated constableBust')
 assert.notEqual(frame.kids[0].src,busts[147])
 assert.notEqual(frame.kids[0].src,acting.report)
 assert.notEqual(frame.kids[0].src,busts[132])
}
assert.equal(expression('guard','16',0),undefined,'guard must not map to male soji-report expression')
assert.equal(expression('soji','6',0),'report','soji report expression must remain intact')

// Verify every officeActs cue points to the matching speaker (mirrors cast-identity.mjs invariant)
for(const [who,beatsMap] of Object.entries(officeActs)){
 const seen=new Set()
 for(const [mood,cues] of Object.entries(beatsMap)){
  for(const cue of cues){
   const [scene,n]=cue.split('_')
   assert.equal(sourceScenes[scene]?.lines[+n]?.[0],who,'officeActs mismatch at '+cue)
   assert.equal(expression(who,scene,+n),mood)
   assert.ok(acting[mood])
   assert.ok(!seen.has(cue))
   seen.add(cue)
  }
 }
}

// 3. Story cast, titles, lines, design quests, task banner, trial lines, land beat, quest book
assert.deepEqual(cast.soji,['捕吏','奉行所'])
assert.deepEqual(cast.guard,['捕吏','奉行所'])
assert.deepEqual(cast.elder,['大场源藏','老牢番'])
assert.equal(sourceScenes['5'].title,'捕吏归来')
assert.equal(sourceScenes['7'].title,'增聘捕吏与铜钱账')
assert.equal(sourceScenes['7'].lines.length,5)
assert.equal(sourceScenes['16'].lines.length,2)
assert.equal(sourceScenes['7'].lines[0][1],'属下原是赤松的护院，愿为大人守住城南！')
assert.equal(sourceScenes['7'].lines[1][1],'好枪法！城南巡街就交给你了——源藏，再多招人手，衙门盘缠还撑得住吗？')
assert.equal(sourceScenes['16'].lines[0][1],'大人！属下巡城南回来急报——赤鬼众听说奉行所要木料修牢，去制材所放火了！')

for(const [scene,beat] of Object.entries(sourceScenes)){
 assert.doesNotMatch(beat.title,/宗次|藤村|清水千代|千代/,'beat title '+scene)
 for(const [i,[,line]] of beat.lines.entries()){
  assert.doesNotMatch(line,/宗次|藤村|清水千代|千代/,'story line '+scene+'_'+i)
 }
}

assert.equal(story.length,38)
for(const q of story){
 assert.doesNotMatch(q.title+' '+q.detail,/宗次|藤村|清水千代|千代/,'design quest '+q.guide)
}
assert.equal(story.find(q=>q.guide===10100).title,'雇一名捕吏')
assert.equal(story.find(q=>q.guide===10350).title,'去前厅见捕吏')
assert.match(story.find(q=>q.guide===12600).detail,/看守/)

const s=start();s.dialogue=''
s.step=5
assert.equal(taskBanner(s,1000).text,'与捕吏对话 (0/1)')
assert.doesNotMatch(taskBanner(s,1000).text,/宗次|千代/)

assert.equal(trialLines.trial_scar.who,'捕吏')
assert.equal(trialLines.trial_rule.who,'捕吏')
assert.equal(trialLines.trial_retreat.who,'捕吏')
assert.equal(trialLines.trial_retry.actor,147,'trial_retry keeps non-hero actor slot 147')
assert.equal(trialLines.trial_retry.who,'捕吏')
const mineSrc=readFileSync(new URL('../src/pxui/mine.ts',import.meta.url),'utf8')
assert.match(mineSrc,/trial_retry'\?constableBust:/,'mine dialog must map female-voiced trial_retry to constableBust')
const judgmentSrc=readFileSync(new URL('../src/judgment.ts',import.meta.url),'utf8')
assert.match(judgmentSrc,/trial_retry'&&.*constableBust/,'judgment fallback must map female-voiced trial_retry to constableBust')
for(const [id,l] of Object.entries(trialLines)){
 assert.doesNotMatch(l.who+' '+l.zh,/宗次|藤村|清水千代|千代/,'trial line '+id)
}

const riotBeat=beats.find(b=>b.title==='奉行所急报')
assert.equal(riotBeat.actor,147,'奉行所急报 must use non-hero guard 147')

const chapters=questChapters()
assert.equal(chapters[3].name,'轮班看守')
assert.equal(chapters[3].actor,147,'轮班看守 chapter portrait must use non-hero guard 147')
assert.ok(!chapters.some(c=>c.actor===132),'no quest chapter should use hero 132 as precinct staff')

// 4. Panels & UI layout checks
const hooks=registerHooks({
 resolve(specifier,ctx,next){
  if(specifier.endsWith('.css'))return {url:'data:text/javascript,export{}',shortCircuit:true}
  if(specifier.endsWith('.png'))return {url:'data:text/javascript,export default "stub.png"',shortCircuit:true}
  return next(specifier,ctx)
 }
})
const {interphonePanel}=await import('../src/story-panels.ts')
hooks.deregister()
const interphoneHtml=interphonePanel({...riotBeat,actor:undefined},0,k=>k)
assert.ok(interphoneHtml.includes(busts[147]),'interphonePanel fallback must use bust 147')
assert.ok(!interphoneHtml.includes(busts[132]),'interphonePanel fallback must not use hero 132')

const panelsSrc=readFileSync(new URL('../src/panels.ts',import.meta.url),'utf8')
assert.doesNotMatch(panelsSrc,/在岗家臣/)
assert.match(panelsSrc,/在岗差役/)
const worldSrc=readFileSync(new URL('../src/pxui/world.ts',import.meta.url),'utf8')
assert.doesNotMatch(worldSrc,/在岗家臣/)
assert.match(worldSrc,/在岗差役/)
const pxuiQuestSrc=readFileSync(new URL('../src/pxui/quest.ts',import.meta.url),'utf8')
assert.match(pxuiQuestSrc,/agent-'\+\(b\.actor\|\|147\)/)

const layout=JSON.parse(readFileSync(new URL('../ui/layout.json',import.meta.url),'utf8'))
const nodes=new Map()
const walk=n=>{if(n.id)nodes.set(n.id,n);n.children?.forEach(walk);if(n.template)walk(n.template)}
Object.values(layout.screens).forEach(sc=>sc.children.forEach(walk))
assert.equal(nodes.get('field_agent_1_name').mock.v,'捕吏')
assert.equal(nodes.get('quest_order_actor').src,'assets/agent-147.webp')
assert.equal(nodes.get('world_duty_guards_key').mock.v,'在岗差役')

// 5. Subtitle alignment (plain-zh.json + script.json + playback.json + JA lookup)
for(const [id,zh] of [
 ['7_0','属下原是赤松的护院，愿为大人守住城南！'],
 ['7_1','好枪法！城南巡街就交给你了——源藏，再多招人手，衙门盘缠还撑得住吗？'],
 ['16_0','大人！属下巡城南回来急报——赤鬼众听说奉行所要木料修牢，去制材所放火了！']
]){
 assert.equal(plainZh[id],zh,'plain-zh mismatch on '+id)
 const row=scriptJson.find(r=>r.id===id)
 assert.equal(row?.zh,zh,'script.json zh mismatch on '+id)
}
assert.equal(scriptJson.find(r=>r.id==='7_0').ja,'元は赤松の用心棒。ぜひお奉行様のもとで、城南をお守りさせてください！')
assert.equal(scriptJson.find(r=>r.id==='7_1').ja,'見事な槍さばきだ！城南の見回りは任せたぞ。――源蔵、これ以上人を雇って、奉行所の銭は持つか？')
assert.equal(scriptJson.find(r=>r.id==='16_0').ja,'おブギョウさま！ミナミマチのミマワリから、キュウホウです！アカオニシュウが、セイザイショに、ヒをツケました！')

for(const [label,rows] of [['script.json',scriptJson],['playback.json',playbackJson]]){
 for(const r of rows){
  assert.doesNotMatch(r.zh,/宗次|藤村|清水千代|千代/,label+' zh '+r.id)
  assert.doesNotMatch(r.ja,/宗次|藤村|清水千代|千代|チヨ|ソウジ|ちよ|そうじ/,label+' ja '+r.id)
  if(r.dir_ja)assert.doesNotMatch(r.dir_ja,/宗次|藤村|清水千代|千代|女捕吏|女槍/,label+' dir_ja '+r.id)
 }
}
for(const [id,text] of Object.entries(plainZh)){
 assert.doesNotMatch(text,/宗次|藤村|清水千代|千代/,'plain-zh '+id)
}

// Verify runtime JA subtitle lookup returns the exact edited Japanese for 7_0, 7_1, 16_0
globalThis.location=new URL('file:///game/index.html?subtitles=ja')
const {dialogue}=await import('../src/lines.ts?ja-check=1')
assert.equal(dialogue('7_0',sourceScenes['7'].lines[0][1]),'元は赤松の用心棒。ぜひお奉行様のもとで、城南をお守りさせてください！')
assert.equal(dialogue('7_1',sourceScenes['7'].lines[1][1]),'見事な槍さばきだ！城南の見回りは任せたぞ。――源蔵、これ以上人を雇って、奉行所の銭は持つか？')
assert.equal(dialogue('16_0',sourceScenes['16'].lines[0][1]),'おブギョウさま！ミナミマチのミマワリから、キュウホウです！アカオニシュウが、セイザイショに、ヒをツケました！')

console.log('PASS office-staff-identity: uniform job titles, non-hero 2D portraits, hero Chiyo preserved, ZH/JA subtitles & metadata aligned.')
