// Verify the real bank separately from voice.mjs, which supplies mock audio.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scenes} from '../src/story.ts'
import {trialLines} from '../src/trial-lines.ts'
import {openingLines} from '../src/prologue-lines.ts'
import {streetCues} from '../src/street-cues.ts'
import {calls} from '../src/join-lines.ts'
import {mouthLevels} from '../art/edo-cast/voice-levels.js'
import recordings from '../voice/recording/script.json' with {type:'json'}
import pickups from '../voice/recording/playback.json' with {type:'json'}

const byId=new Map([...recordings,...pickups].map(row=>[row.id,row]))
const seen=new Set()
function check(id,text,limit){
 const row=byId.get(id)
 assert.equal(row?.speaker,'elder',id)
 assert.equal(row.zh,text,id+' stale line')
 assert.match(row.ja,/[ぁ-ヿ]/u,id+' untranslated')
 const file=readFileSync(new URL('../src/audio/akamatsu/ja/'+id+'.ogg',import.meta.url))
 assert.ok(file.length>900&&file.toString('ascii',0,4)==='OggS',id+' missing take')
 assert.match(mouthLevels[id],/[5-9a-f]/,id+' missing speech envelope')
 if(limit)assert.ok(mouthLevels[id].length/30<limit,id+' crosses into next phrase')
 seen.add(id)
}
for(const [key,scene] of Object.entries(scenes))for(const [n,[speaker,text]] of scene.lines.entries()){
 if(speaker==='elder')check(key+'_'+n,text)
}
const story=seen.size
for(const {id,actor,zh} of openingLines)if(actor===139)check(id,zh)
for(const [key,line] of Object.entries(trialLines))if(line.actor===139)check(key,line.zh)
const alarm=streetCues('ranch').find(c=>c.step==='warning'&&c.actor===5)
assert.equal(alarm.id,'riot_1')
check(alarm.id,alarm.bubble,alarm.span)
for(const cue of calls)if(cue.actor===139)check(cue.id,cue.bubble,cue.span+.05)
for(const [key,span] of Object.entries({
 escort_brief_0:2.84,escort_brief_4:2.35,report_clinic_0:2.55,report_clinic_2:2.63,
 report_dojo_0:2.55,report_dojo_2:2.63,wolf_offer_4:0,wolf_order_0:0
})){
 const file=key.startsWith('report')?'view':key.startsWith('wolf')?'wolf-office':'engine/land-stage'
 const text=byId.get(key).zh
 assert.ok(readFileSync(new URL('../src/'+file+'.ts',import.meta.url),'utf8').includes(text),key+' text changed')
 check(key,text,span)
}
assert.ok(story>=72)
assert.equal(new Set(pickups.map(p=>p.id)).size,pickups.length)
console.log('Genzo:',story,'story lines,',seen.size,'distinct playable takes including opening, trial and scene cues.')
