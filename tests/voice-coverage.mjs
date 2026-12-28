// Cross-check Japanese dialogue, incident and battle cues against the recording
// tables, mouth envelopes and audio assets. Check built packages when available.
import assert from 'node:assert/strict'
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import scriptJson from '../voice/recording/script.json' with {type: 'json'}
import playbackJson from '../voice/recording/playback.json' with {type: 'json'}
import {mouthLevels} from '../art/edo-cast/voice-levels.js'
import {audioSource} from '../audio-source.mjs'
import {sourceScenes, residents} from '../src/story.ts'
import {openingLines} from '../src/prologue-lines.ts'
import {trialLines} from '../src/trial-lines.ts'
import {siegeLines, legacySiegeTake} from '../src/siege-lines.ts'
import {streetLines} from '../src/raid-cues.ts'
import {calls as joinCalls} from '../src/join-lines.ts'
import {streetCues} from '../src/street-cues.ts'
import {stories, verdicts, takeName} from '../src/land-lines.ts'
import {arrivalAsides} from '../src/engine/edo-scenes/opening-clock.ts'
import {farmLines} from '../src/battle/victory-dialogue.ts'

const JA_DIR = resolve('src/audio/akamatsu/ja')
const byId = new Map([...scriptJson, ...playbackJson].map(r => [r.id, r]))

// 1. Playback table uniqueness
assert.equal(new Set(playbackJson.map(r => r.id)).size, playbackJson.length, 'Duplicate IDs in playback.json!')

// 2. Every file on disk is valid & listed in script.json U playback.json
const diskFiles = readdirSync(JA_DIR).filter(f => /\.(ogg|mp3)$/i.test(f))
const diskById = new Map()
for (const f of diskFiles) {
  const id = f.slice(0, -4)
  const buf = readFileSync(resolve(JA_DIR, f))
  assert.ok(buf.length >= 900, `Audio too small (<900B): ${f} (${buf.length}B)`)
  if (f.endsWith('.ogg')) {
    assert.equal(buf.toString('ascii', 0, 4), 'OggS', `Bad OggS header: ${f}`)
    assert.ok(mouthLevels[id] && /[3-9a-f]/.test(mouthLevels[id]), `Missing/empty mouthLevels for ${id}`)
  }
  const row = byId.get(id)
  assert.ok(row, `Unlisted audio file on disk: ${f}`)
  assert.match(row.ja, /[ぁ-ヿ]/u, `Missing Japanese kana in table for ${id}`)
  diskById.set(id, f)
}
console.log(`[PASS] Disk audio & table consistency: ${diskFiles.length} valid files, 0 unlisted, 100% mouthLevels on OGGs`)

// 3. Audit ALL reachable cue IDs from source code
const required = new Map() // id -> {zh, src}
function req(id, zh, src) {
  if (!required.has(id)) required.set(id, {zh, src})
}

// 3a. Opening lines (including 大场源藏) & murmurs
for (const l of openingLines) req(l.id, l.zh, 'prologue-lines')
for (const [actor, , , , zh] of arrivalAsides) req('arrival_murmur_' + actor, zh, 'opening-clock')

// 3b. Story + District 1-11 scenes (excluding silent residents & legacy siege aliases)
for (const [scene, beat] of Object.entries(sourceScenes)) {
  for (let i = 0; i < beat.lines.length; i++) {
    const [speaker, zh] = beat.lines[i]
    const id = `${scene}_${i}`
    if (speaker in residents) continue
    if (id in legacySiegeTake) continue // aliased directly to gate_* in voice.ts & articulation.ts
    req(id, zh, 'story:' + scene)
  }
}

// 3c. Trial lines + mine split takes
for (const [id, l] of Object.entries(trialLines)) req(id, l.zh, 'trial-lines')
req('trial_rebuild_declare', '我求的就是全面决战！叫他们尽管放马过来。', 'case-mine')
req('trial_rebuild_plan', '眼下先把铁山修起来，建城扩牢全指着精铁呢！', 'case-mine')

// 3d. Raid / bridge / rescue incidents
for (const l of streetLines) req(l.id, l.text, 'raid-cues')
for (const [id, zh] of [
  ['bridge_0', '急报！镇口桥头动手了，请大人支援！'],
  ['bridge_1', '站住！背双刀的，留下盘查！'],
  ['bridge_2', '我没空跟你们磨牙，让开！'],
  ['bridge_3', '敢抗拒盘查，先拿回奉行所！'],
  ['bridge_4', '我好端端地回家，凭什么抓我？'],
  ['bridge_5', '都住手！把话说清楚！'],
  ['rescue_0', '锁开了！三桥姑娘，快下车！'],
  ['rescue_1', '囚车里还有人！'],
  ['rescue_2', '我是营造匠三桥绢！救救我！'],
]) req(id, zh, 'incident')

// 3e. Siege lines + extra cut-in/bubble calls
for (const l of siegeLines) req(l.id, l.text, 'siege-lines')
req('gate_timber_3', '荒木到了！', 'siege-bubbles')
req('gate_arrest_137', '鬼头，来战！', 'panels-film')

// 3f. Land scenes (stories + verdicts)
for (const [scene, [, ...beats]] of Object.entries(stories)) {
  for (const [step, caption, seconds] of beats) {
    if (caption && seconds) req(takeName(scene, step), caption, 'land-lines:' + scene)
  }
}
for (const [k, zh] of Object.entries(verdicts)) req('wolf_' + k, zh, 'land-lines:verdict')

// 3g. Join scene bubbles
for (const c of joinCalls) {
  assert.ok(c.id, `Missing id on join call: ${c.bubble}`)
  req(c.id, c.bubble, 'join-lines')
}

// 3h. Reachable street cues across all land scenes (matching actual beats in stories[scene])
for (const scene of ['escort', 'receipt', 'rescue', 'wolf', 'ranch', 'cart']) {
  const validSteps = new Set(stories[scene].slice(1).map(b => b[0]))
  if (scene === 'wolf') { validSteps.add('confess'); validSteps.add('track') }
  for (const c of streetCues(scene)) {
    if (!validSteps.has(c.step)) continue
    assert.ok(c.id, `Missing id on reachable streetCue (${scene}/${c.step}): ${c.bubble}`)
    req(c.id, c.bubble, 'street-cues:' + scene)
  }
}

// 3i. Escort brief/travel, Blackwall/prison report speeches, wolf-office, dojo-briefing, bounty-intro, roadside, battle talks
for (const id of [
  'escort_brief_0', 'escort_brief_1', 'escort_brief_2', 'escort_brief_3', 'escort_brief_4', 'escort_brief_5',
  'escort_travel_0', 'escort_travel_1',
  'report_clinic_0', 'report_clinic_1', 'report_clinic_2',
  'report_dojo_0', 'report_dojo_1', 'report_dojo_2',
  'blackwall_chief_0', 'blackwall_chief_1',
  'blackwall_envoy_heir', 'blackwall_envoy_wolf', 'blackwall_envoy_reply',
  'wolf_offer_0', 'wolf_offer_1', 'wolf_offer_2', 'wolf_offer_3', 'wolf_offer_4', 'wolf_offer_5',
  'wolf_order_0', 'wolf_order_1',
  'dojo_brief_0', 'dojo_brief_1', 'dojo_brief_2',
  'bounty_intro_0', 'bounty_intro_1',
  'roadside_heir_0', 'roadside_heir_1', 'roadside_heir_2',
  'roadside_wolf_0', 'roadside_wolf_1', 'roadside_wolf_2',
  'wolf_battle_0', 'wolf_battle_1', 'wolf_battle_2',
  'iron_victory_0', 'road8_0', 'road8_1', 'road8_2',
  'rescue_hunter_0', 'rescue_hunter_1', 'rescue_hunter_2', 'rescue_hunter_3', 'rescue_hunter_4',
  'rescue_inn_0', 'rescue_inn_1', 'rescue_inn_2', 'rescue_inn_3', 'rescue_inn_4',
  'signal_araki_0',
]) {
  const row = byId.get(id)
  assert.ok(row, `Missing table row for runtime cue: ${id}`)
  req(id, row.zh, 'runtime-module')
}
for (const l of farmLines) req(l[3], l[2], 'battle:farm')

const missingAudio = [], missingTable = [], zhMismatch = []
for (const [id, {zh, src}] of required) {
  if (!diskById.has(id)) missingAudio.push(`${id} (${src})`)
  const row = byId.get(id)
  if (!row) missingTable.push(`${id} (${src})`)
  else if (row.zh !== zh) zhMismatch.push(`${id}: table="${row.zh}" vs code="${zh}"`)
}
assert.deepEqual(missingAudio, [], 'Missing audio files:\n' + missingAudio.join('\n'))
assert.deepEqual(missingTable, [], 'Missing script/playback entries:\n' + missingTable.join('\n'))
assert.deepEqual(zhMismatch, [], 'zh mismatches:\n' + zhMismatch.join('\n'))
console.log(`[PASS] Registered cue coverage: ${required.size} / ${required.size} (100.0%), 0 missing, 0 zh mismatches`)

// 4. Verify legacy siege aliases resolve to real files on disk
for (const [legacy, gate] of Object.entries(legacySiegeTake)) {
  assert.ok(diskById.has(gate), `Legacy alias ${legacy} -> ${gate} missing on disk`)
  assert.ok(mouthLevels[gate], `Legacy alias ${legacy} -> ${gate} missing mouthLevels`)
}
console.log(`[PASS] Legacy siege aliases: ${Object.keys(legacySiegeTake).length} / ${Object.keys(legacySiegeTake).length} valid`)

// 5. Verify audioSource() packaging & dist/index.html + dist/mobile/ bundle mapping
const srcCode = audioSource()
const bankObj = JSON.parse(srcCode.slice('export const bank='.length))
for (const id of required.keys()) {
  const key = 'akamatsu/ja/' + id
  assert.ok(bankObj[key]?.startsWith('data:audio/'), `audioSource() missing key: ${key}`)
}
console.log(`[PASS] audioSource() bundles all ${required.size} required ja voice keys (${Object.keys(bankObj).length} total audio keys)`)

if (existsSync('dist/index.html')) {
  const html = readFileSync('dist/index.html', 'utf8')
  const missingHtml = []
  for (const id of required.keys()) {
    if (!html.includes(`"akamatsu/ja/${id}"`)) missingHtml.push(id)
  }
  assert.deepEqual(missingHtml, [], 'dist/index.html missing keys: ' + missingHtml.slice(0, 10).join(', '))
  console.log(`[PASS] dist/index.html contains all ${required.size} ja voice mappings (${(html.length / 1e6).toFixed(2)} MB)`)
}

if (existsSync('dist/mobile')) {
  const jsFiles = readdirSync('dist/mobile').filter(f => f.endsWith('.js'))
  const allJs = jsFiles.map(f => readFileSync(resolve('dist/mobile', f), 'utf8')).join('\n')
  const assetFiles = new Set(readdirSync('dist/mobile/assets'))
  const missingMob = []
  for (const id of required.keys()) {
    const m = allJs.match(new RegExp(`"akamatsu/ja/${id}"\\s*:\\s*"\\./assets/([a-f0-9]{24}\\.\\w+)"`))
    if (!m || !assetFiles.has(m[1])) missingMob.push(id)
  }
  assert.deepEqual(missingMob, [], 'dist/mobile missing mapped asset files: ' + missingMob.slice(0, 10).join(', '))
  console.log(`[PASS] dist/mobile maps all ${required.size} ja voice keys to real hashed files in dist/mobile/assets/`)
}

console.log('ALL COVERAGE & BUNDLE AUDITS PASSED!')
