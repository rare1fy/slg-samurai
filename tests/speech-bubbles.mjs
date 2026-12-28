// Static, build-injection and isolated runtime regression guard for overhead
// in-scene speech bubbles across prologue, town, office, battle and later arcs.
// Ensures no speaker name/role header renders above overhead speech bubbles
// while preserving tails, clamping, data-speaker/aria hooks, formal portrait
// dialogue nameplates, functional indicators and manga onomatopoeia.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {registerHooks,stripTypeScriptTypes} from 'node:module'
import {Group,PerspectiveCamera} from 'three'
import edoPlugins from '../art/edo-ui/runtime/merged.mjs'
import scriptJson from '../voice/recording/script.json' with {type:'json'}
import playbackJson from '../voice/recording/playback.json' with {type:'json'}

function stripCssComments(css){
 return css.replace(/\/\*[^]*?\*\//g,'')
}

function collectCssFiles(dir){
 const out=[]
 for(const entry of readdirSync(dir,{recursive:true})){
  if(!entry.endsWith('.css')||/^vendor[\\/]/.test(entry))continue
  out.push(join(dir,entry).replaceAll('\\','/'))
 }
 return out.sort()
}

// 1. Inspect every source CSS file, runtime skin CSS file, and the build-injected
//    <style id="edo-skin"> stylesheet emitted by art/edo-ui/runtime/merged.mjs.
const plugins=edoPlugins()
const publishPlugin=plugins.find(p=>p.name==='akamatsu-offline-build')
assert.ok(publishPlugin?.transformIndexHtml,'akamatsu-offline-build transformIndexHtml missing')
const builtHtml=publishPlugin.transformIndexHtml('<html><head></head><body></body></html>',{path:'/index.html'})
const skinMatch=builtHtml.match(/<style id="edo-skin">([\s\S]*?)<\/style>/)
assert.ok(skinMatch,'edo-skin style block missing from build-stage transform')
const edoSkinCss=skinMatch[1]

const cssSources=[
 ...collectCssFiles('src').map(file=>({name:file,css:readFileSync(file,'utf8')})),
 ...collectCssFiles('art/edo-ui/runtime').map(file=>({name:file,css:readFileSync(file,'utf8')})),
 {name:'<edo-skin>',css:edoSkinCss}
]

const bubbleClasses=['pg-bubble','street-talk','street-murmur','siege-bubble','actor-talking','bt-speaking','bt-cry','wo-quote']
const bubbleRe=new RegExp('\\.(' + bubbleClasses.join('|') + ')\\b')

for(const {name,css} of cssSources){
 const clean=stripCssComments(css)
 // Never render speaker names via CSS attr(data-speaker).
 assert.ok(!/attr\(\s*data-speaker\s*\)/i.test(clean),`${name} must not render attr(data-speaker)`)

 // Never globally hide <b> elements (would break .bt-cry <b>救命！</b> and portrait nameplates).
 for(const m of clean.matchAll(/(?:^|[};])\s*b\s*\{([^}]*)\}/gi)){
  assert.ok(!/display\s*:\s*none/i.test(m[1]),`${name} must not globally hide <b>`)
 }

 // Check every rule block: no overhead bubble class may have a ::before/:before
 // rule that draws content (only explicit `content:none` is allowed).
 for(const m of clean.matchAll(/([^{}@]+)\{([^{}]*)\}/g)){
  const selector=m[1].trim(),body=m[2].trim()
  if(!/:?:before\b/i.test(selector)||!bubbleRe.test(selector))continue
  assert.match(body,/\bcontent\s*:\s*none\b/i,
   `${name} has non-empty ::before on overhead bubble selector "${selector}": ${body}`)
 }
}

// 2. Verify build-stage override safeguard, bubble tails, clamping, line wrapping,
//    and preservation of formal portrait nameplates / functional indicators.
const prologueCss=stripCssComments(readFileSync('src/prologue.css','utf8'))
const roadsideCss=stripCssComments(readFileSync('src/engine/roadside.css','utf8'))
const landCss=stripCssComments(readFileSync('src/land-scenes.css','utf8'))
const battleCss=stripCssComments(readFileSync('src/battle/battle.css','utf8'))
const wolfOfficeCss=stripCssComments(readFileSync('src/wolf-office.css','utf8'))
const dialogueCss=stripCssComments(readFileSync('art/edo-ui/runtime/dialogue.css','utf8'))

// Tails, safe edge clamping & line-break:strict preserved
assert.match(prologueCss,/#prologue\s+\.pg-bubble\{[^}]*line-break\s*:\s*strict/,'pg-bubble must keep line-break:strict')
assert.match(prologueCss,/#prologue\s+\.pg-bubble\{[^}]*margin-left\s*:\s*var\(--off,0px\)/,'pg-bubble must keep --off clamping')
assert.match(prologueCss,/#prologue\s+\.pg-bubble:after\{[^}]*content\s*:\s*""/,'pg-bubble must keep tail ::after')
assert.match(prologueCss,/#prologue\s+\.pg-bubble:after\{[^}]*clamp\(/,'pg-bubble tail must keep clamped offset')
assert.ok(!/#prologue\s+\.street-talk\{[^}]*text-align\s*:\s*left/i.test(prologueCss),'prologue .street-talk should inherit centered text')

assert.match(roadsideCss,/\.street-talk\{[^}]*text-align\s*:\s*center/,'roadside .street-talk must keep text-align:center')
assert.match(roadsideCss,/\.street-talk\{[^}]*line-break\s*:\s*strict/,'roadside .street-talk must keep line-break:strict')
assert.match(roadsideCss,/\.street-talk:after\{[^}]*var\(--tip\)/,'roadside .street-talk tail must keep --tip')

assert.match(landCss,/#land-scene\s+\.street-talk:after\{/,'land-scene .street-talk tail preserved')
assert.match(landCss,/\.siege-bubble\s+svg\{/,'siege-bubble SVG tail preserved')
assert.match(battleCss,/\.bt-speaking::after\{[^}]*content\s*:\s*''/,'battle .bt-speaking tail preserved')
assert.match(battleCss,/#battle\s+\.bt-cry\s+b\{[^}]*display\s*:\s*grid/,'battle .bt-cry <b> cry text preserved')
assert.match(wolfOfficeCss,/\.wo-quote::after\{[^}]*content\s*:\s*""/,'wo-quote tail preserved')

// Build-injected skin preserves pg-bubble styling + explicit ::before content:none safeguard
for(const css of [dialogueCss,edoSkinCss]){
 assert.match(css,/#play\s+#prologue\s+\.pg-bubble:not\(\[data-effect=bang\]\)\{[^}]*line-break\s*:\s*strict/)
 assert.match(css,/#play\s+#prologue\s+\.pg-bubble:not\(\[data-effect=bang\]\)::after\{[^}]*content\s*:\s*""/)
 assert.match(css,/#play\s+#prologue\s+:is\(\.pg-bubble,\.street-talk\)::before,\s*#play\s+#land-scene\s+:is\(\.street-talk,\.siege-bubble\)::before,\s*#play\s+#mine-chapter\s+\.siege-bubble::before\{content\s*:\s*none\}/)
 // Formal portrait dialogue nameplates remain intact
 assert.match(css,/#story:not\(\[data-cue="p3-0_9"\]\)\s+#speaker/)
 assert.match(css,/#prologue\s+button\.pg-talk>b/)
 assert.match(css,/\.film-speech>div>strong/)
 assert.match(css,/#battle\s+\.bt-exchange>strong/)
 assert.match(css,/\.judgment\s+\.jc-line>strong/)
}
assert.match(landCss,/\.gate-comic\s+strong\{/,'gate-comic nameplate preserved')

// 3. Verify detection attributes, accessibility attributes, and preserved indicators in source.
const prologueSrc=readFileSync('src/prologue.ts','utf8')
const roadsideSrc=readFileSync('src/engine/roadside.ts','utf8')
const siegeSrc=readFileSync('src/engine/siege-bubbles.ts','utf8')
const comicSrc=readFileSync('src/engine/comic.ts','utf8')
const hudSrc=readFileSync('src/hud.js','utf8')
const battleSrc=readFileSync('src/battle/index.ts','utf8')
const feedbackSrc=readFileSync('src/feedback.js','utf8')

assert.match(prologueSrc,/bubble\.dataset\.speaker\s*=\s*person\.job\s*\+\s*' · '\s*\+\s*person\.fullName/)
assert.match(prologueSrc,/aria-live.*polite/)
assert.match(roadsideSrc,/bubble\.dataset\.speaker\s*=/)
assert.match(roadsideSrc,/bubble\.dataset\.line\s*=\s*line\.id/)
assert.match(roadsideSrc,/bubble\.dataset\.resident\s*=\s*id/)
assert.match(siegeSrc,/el\.dataset\.actor\s*=\s*String\(c\.actor\)/)
assert.match(siegeSrc,/el\.dataset\.side\s*=/)
assert.match(siegeSrc,/layer\.setAttribute\('aria-live','polite'\)/)
assert.match(comicSrc,/dataset\.speaker\s*=/)
assert.match(hudSrc,/class="court-bubble"/,'office hearing progress bubble preserved')
assert.match(hudSrc,/role="progressbar"\s+aria-label="审讯进度"/,'hearing progressbar aria preserved')
assert.match(battleSrc,/cry\.className\s*=\s*'bt-cry'[\s\S]{0,80}cry\.innerHTML\s*=\s*'<b>救命！<\/b>'/,'battle hostage cry preserved')
assert.match(feedbackSrc,/救命！/,'town map rescue shout preserved')

// 4. Audit overhead bubble texts (ZH & JA) + exercise roadside() and headBubbles() in isolation.
const hook=registerHooks({
 resolve(id,ctx,next){
  if(id.startsWith('.')&&!id.split('/').pop().includes('.'))id+='.ts'
  return next(id,ctx)
 },
 load(url,ctx,next){
  if(url.endsWith('.css'))return {source:'',format:'module',shortCircuit:true}
  if(!url.endsWith('.ts'))return next(url,ctx)
  return {source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'}),format:'module',shortCircuit:true}
 }
})
const {pursuit,taunts}=await import('../src/prologue-lines.ts')
const {arrivalAsides}=await import('../src/engine/edo-scenes/opening-clock.ts')
const {siegeLines}=await import('../src/siege-lines.ts')
const {streetCues}=await import('../src/street-cues.ts')
const {calls:joinCalls}=await import('../src/join-lines.ts')
const {roadside}=await import('../src/engine/roadside.ts')
const {headBubbles}=await import('../src/engine/siege-bubbles.ts')
hook.deregister()

const tableById=new Map([...scriptJson,...playbackJson].map(r=>[r.id,r]))
const speakerPrefixRe=/^[^，。！？…「」『』“”\s]{1,12}[：:]/
const overheadTexts=[]
function checkLine(origin,text,id){
 assert.ok(typeof text==='string'&&text.trim().length>0,`${origin}: empty bubble text`)
 assert.ok(!speakerPrefixRe.test(text),`${origin}: unexpected speaker prefix in "${text}"`)
 assert.ok(!text.includes('·'),`${origin}: unexpected role separator "·" in "${text}"`)
 overheadTexts.push(text)
 if(id&&tableById.has(id)){
  const ja=tableById.get(id).ja
  assert.ok(!speakerPrefixRe.test(ja),`${origin} (${id} ja): unexpected speaker prefix in "${ja}"`)
  assert.ok(!ja.includes('·'),`${origin} (${id} ja): unexpected separator "·" in "${ja}"`)
 }
}

for(const l of pursuit)checkLine('pursuit:'+l.id,l.zh,l.id)
for(const l of taunts)checkLine('taunts:'+l.id,l.zh,l.id)
for(const [actor,,,,zh,ja] of arrivalAsides){
 checkLine('arrivalAside:'+actor,zh,'arrival_murmur_'+actor)
 assert.ok(!speakerPrefixRe.test(ja)&&!ja.includes('·'),'arrivalAside ja '+actor)
}
for(const l of siegeLines)checkLine('siege:'+l.id,l.bubble,l.id)
checkLine('siege:gate_timber_3','荒木到了！','gate_timber_3')
for(const scene of ['escort','return','receipt','rescue','wolf','ranch','cart','river']){
 for(const c of streetCues(scene))checkLine(`streetCues:${scene}/${c.step}`,c.bubble,c.id)
}
for(const c of joinCalls)checkLine('join:'+c.id,c.bubble,c.id)
for(const id of ['dojo_brief_0','dojo_brief_1','dojo_brief_2','roadside_heir_0','roadside_heir_1','roadside_heir_2','roadside_wolf_0','roadside_wolf_1','roadside_wolf_2']){
 const row=tableById.get(id)
 assert.ok(row,`missing ${id} in voice tables`)
 checkLine('table:'+id,row.zh,id)
}

// Spoken person names inside dialogue lines must remain intact.
for(const expected of ['荒木到了！','是荒木甚内！','源藏，张榜招人。','绫，明日起当值！','竟是黑田佐助！','源十郎落网了！']){
 assert.ok(overheadTexts.includes(expected),`spoken name line altered or missing: ${expected}`)
}

// 5. Runtime DOM & projection check for roadside() (arrival, escort, return) and headBubbles().
const ctx=new Proxy({},{get:(_,k)=>()=>ctx})
function makeNode(tag='div'){
 const attrs=new Map(),vars=new Map()
 const el={
  tagName:String(tag).toUpperCase(),
  className:'',
  textContent:'',
  hidden:false,
  offsetWidth:140,
  clientWidth:390,
  children:[],
  dataset:{},
  style:{
   setProperty(k,v){vars.set(k,String(v))},
   getPropertyValue(k){return vars.get(k)??''}
  },
  setAttribute(k,v){attrs.set(k,String(v))},
  getAttribute(k){return attrs.get(k)??null},
  append(...items){for(const it of items)this.children.push(it)},
  after(...items){for(const it of items)this.siblings.push(it)},
  siblings:[],
  remove(){},
  getContext:()=>ctx,
  getBoundingClientRect:()=>({width:120,height:32})
 }
 return el
}
globalThis.document={
 createElement:(tag)=>makeNode(tag),
 createElementNS:(_ns,tag)=>makeNode(tag)
}
globalThis.matchMedia=()=>({matches:false})
globalThis.Image=class {naturalWidth=1}

const camera=new PerspectiveCamera(42,390/740,.065,135)
camera.position.set(0,2.2,52)
camera.lookAt(0,1.2,28)
camera.updateMatrixWorld()

function makeRoadRoot(){
 const root=new Group()
 const carrier=new Group()
 const cage=new Group()
 cage.name='竹笼押车'
 carrier.position.set(0,0,34)
 carrier.add(cage)
 root.add(carrier)
 return root
}

// 5a. Opening arrival street bubbles (町田辰吉, 赤鬼众地痞, 坂井玄次 + 4 murmurs)
const arrivalHost=makeNode('div')
const arrivalCanvas=makeNode('canvas')
arrivalCanvas.parentElement=arrivalHost
const arrivalScene=roadside(makeRoadRoot(),arrivalCanvas,'arrival')
const fgBubbles=arrivalCanvas.siblings
const bgBubbles=arrivalHost.children
assert.equal(fgBubbles.length,3,'arrival must create 3 foreground taunt bubbles')
assert.equal(bgBubbles.length,4,'arrival must create 4 bystander murmur bubbles')
assert.deepEqual(fgBubbles.map(b=>b.dataset.speaker),['赤鬼众地痞','町田辰吉','坂井玄次'],'data-speaker metadata preserved')
assert.deepEqual(fgBubbles.map(b=>b.dataset.line),['arrival_street_0','arrival_street_1','arrival_street_2'],'data-line metadata preserved')
assert.deepEqual(fgBubbles.map(b=>b.textContent),taunts.map(t=>t.zh),'foreground bubble textContent is spoken text only')
for(const b of [...fgBubbles,...bgBubbles]){
 assert.equal(b.children.length,0,'street-talk bubble must not contain header child nodes')
 for(const forbidden of ['町田辰吉','赤鬼众地痞','坂井玄次','·']){
  assert.ok(!b.textContent.includes(forbidden),`speaker label leaked into textContent: ${b.textContent}`)
 }
}
// Pose & project while 町田辰吉 is speaking (t = 7.8s)
const activeCue=arrivalScene.pose(7.8,true,7.8)
assert.equal(activeCue?.id,'arrival_street_1')
arrivalScene.project(camera)
const machida=fgBubbles[1]
assert.equal(machida.hidden,false,'町田辰吉 bubble visible at t=7.8s')
const machidaLeft=parseFloat(machida.style.left)
const machidaTop=parseFloat(machida.style.top)
assert.ok(machidaLeft>=15&&machidaLeft<=85,`safe horizontal clamping broken: left=${machida.style.left}`)
assert.ok(machidaTop>=24&&machidaTop<=84,`safe vertical clamping broken: top=${machida.style.top}`)
assert.match(machida.style.getPropertyValue('--tip'),/^-?\d+(?:\.\d+)?cqw$/,'--tip tail offset set')
arrivalScene.dispose()

// 5b. Escort & Return roadside murmurs
for(const mode of ['escort','return']){
 const host=makeNode('div'),canvas=makeNode('canvas')
 canvas.parentElement=host
 const scene=roadside(makeRoadRoot(),canvas,mode)
 assert.equal(canvas.siblings.length,0,`${mode} must not create foreground speaker bubbles`)
 assert.equal(host.children.length,3,`${mode} must create 3 murmur bubbles`)
 for(const b of host.children){
  assert.equal(b.dataset.speaker,undefined,`${mode} murmur has no speaker header`)
  assert.equal(b.children.length,0)
  assert.ok(!speakerPrefixRe.test(b.textContent)&&!b.textContent.includes('·'))
 }
 scene.dispose()
}

// 5c. headBubbles (siege / land / join / mine overhead bubbles)
const headAnchor=makeNode('div')
const actorRoot=new Group()
const actorHead=new Group()
actorHead.position.set(0,1.6,34)
actorRoot.add(actorHead)
actorRoot.updateMatrixWorld(true)
const sampleCall={step:'order',at:0,span:2,actor:1,bubble:'把少主抢回来！',dx:-10,lift:8,speaker:'deputy'}
const hb=headBubbles(headAnchor,[sampleCall],id=>id===1?{head:actorHead,root:actorRoot}:undefined,16)
hb.draw(camera,'order',.5,390,740)
const layer=headAnchor.siblings[0]
assert.equal(layer.getAttribute('aria-live'),'polite')
assert.equal(layer.children.length,1)
const sb=layer.children[0]
assert.equal(sb.className,'siege-bubble')
assert.equal(sb.dataset.actor,'1')
assert.equal(sb.dataset.side,'raiders')
assert.deepEqual(sb.children.map(c=>c.tagName),['SVG','SPAN'],'siege-bubble renders only SVG + spoken span')
assert.equal(sb.children[1].textContent,'把少主抢回来！')
assert.match(sb.children[0].children[0].getAttribute('d')??'',/^M[\d.]+ 0 H/,'siege-bubble SVG tail path generated')
hb.dispose()

console.log(`PASS speech-bubbles: ${cssSources.length} stylesheets (incl. <edo-skin>), ${overheadTexts.length} overhead lines (ZH/JA), roadside & headBubbles DOM/projection verified.`)
