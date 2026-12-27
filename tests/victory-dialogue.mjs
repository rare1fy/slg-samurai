import assert from 'node:assert/strict'
import {bank} from '../src/audio-bank.ts'
import {farmLines,victoryDialogue} from '../src/battle/victory-dialogue.ts'
import {scenes} from '../src/story.ts'

let playing
const played=[]
globalThis.document={hidden:false}
globalThis.Audio=class{
 dataset={}
 play(){
  assert.equal(playing,undefined)
  playing=this
  played.push(this.dataset.voice)
  this.onplaying()
  return Promise.resolve()
 }
 pause(){if(playing===this)playing=undefined}
 removeAttribute(){}
 load(){}
}
for(const take of ['33_0','33_1','33_2','trial_caught'])bank['akamatsu/ja/'+take]='memory:'+take
function voiceEnds(){
 const take=playing
 playing=undefined
 take.onended()
}

assert.deepEqual(farmLines.map(line=>line[2]),scenes[33].lines.map(line=>line[1]))
assert.deepEqual(farmLines.map(line=>line[0]),[141,138,139])
// The field remains visible for all three automatic lines, even when a
// recording ends early. The automatic cut also waits out a late recording.
for(const [i,seconds] of [8.1,8.8,9].entries()){
 const line=victoryDialogue(true,i,farmLines[i][2])
 assert.equal(playing.dataset.voice,'33_'+i)
 assert.equal(line.advance(seconds),false)
 voiceEnds()
 assert.equal(line.advance(seconds-.01),false)
 assert.equal(line.advance(seconds),true)
 line.close()
}
assert.deepEqual(played,['33_0','33_1','33_2'])
const queued=victoryDialogue(true,0,farmLines[0][2])
queued.request()
queued.request()
assert.equal(queued.advance(4),false)
voiceEnds()
assert.equal(queued.advance(4),true)
queued.close()
const next=victoryDialogue(true,1,farmLines[1][2])
voiceEnds()
assert.equal(next.advance(4),false,'a second tap leaked into the next sentence')
next.close()

// The jail protest is a later event. #094 stays on the battlefield until
// the player taps and an early tap cannot truncate the last characters.
const before=played.length
const iron=victoryDialogue(false,0,'敢绑我？赤鬼众会踏平赤松！')
assert.equal(iron.ready(.2),false)
assert.equal(iron.ready(3),true)
assert.equal(iron.advance(300),false)
iron.request()
assert.equal(iron.advance(300),true)
iron.close()
const early=victoryDialogue(false,0,'敢绑我？赤鬼众会踏平赤松！')
early.request()
assert.equal(early.advance(.2),false)
assert.equal(early.advance(3),true)
early.close()
assert.equal(played.length,before)
console.log('稻田战后三句计时、配音结束、连点隔离及铁山手动收话通过')
