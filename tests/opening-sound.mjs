import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {openingMarks,openingSound} from '../src/opening-audio.ts'
import {looseAt,hitAt,crashAt,splashAt,disarmAt,arrivalAsides,arrivalThreatAt,arrivalDisembarkAt,arrivalDisembarkEnd,landingProgress} from '../src/engine/edo-scenes/opening-clock.ts'

const street=openingMarks.arrival
assert.equal(street.filter(([,key])=>key.startsWith('arrival_murmur_')).length,4)
for(const [id,side,,at] of arrivalAsides){
 const key='arrival_murmur_'+id
 const mark=street.find(m=>m[1]===key)
 assert.equal(mark[0],at)
 assert.equal(Math.sign(mark[3]),side)
 assert.ok(statSync('src/audio/akamatsu/ja/'+key+'.mp3').size>900)
}
for(const key of ['arrivalCrowd','arrivalHorse','arrivalGate']){
 assert.equal(street.filter(m=>m[1]===key).length,1)
 assert.ok(statSync('src/audio/'+key+'.mp3').size>900)
}
assert.equal(street.filter(([at,key])=>at<11&&key==='plank').length,6)
for(const [at,key] of [[arrivalThreatAt-.14,'cloth'],[arrivalThreatAt,'stampHeavy']]){
 const mark=street.find(([t,k])=>k===key&&Math.abs(t-at)<1e-6)
 assert.ok(mark&&mark[3]>0,`missing right-panned arrival threat cue ${key} @ ${at}`)
 assert.ok(statSync('src/audio/fx/'+key+'.ogg').size>900)
}
for(const [name,at] of Object.entries({bow:looseAt,arrowHit:hitAt,wood:crashAt,mud:splashAt,blade:disarmAt})){
 assert.equal(openingMarks.chase.find(m=>m[1]===name)?.[0],at)
}
const landing=arrivalDisembarkAt+(arrivalDisembarkEnd-arrivalDisembarkAt)*landingProgress
assert.ok(openingMarks.arrival.some(([t,key])=>key==='fall'&&t===landing))
for(const fps of [12,30,60,90]){
 const loops=new Set(),heard=[]
 const sound=openingSound(key=>loops.add(key),key=>loops.delete(key),key=>heard.push(key))
 for(const [stage,end] of Object.entries({chase:25.6,escort:19.7,arrival:32.85})){
  heard.length=0
  for(let i=0;i<=Math.ceil(end*fps);i++){
   const time=i/fps
   sound.frame(stage,time,false)
   if(stage==='arrival'&&time<17.45)assert.ok(loops.has('wheels'))
   if(stage==='arrival'&&time>=17.45)assert.ok(!loops.has('wheels'))
   const count=heard.length
   sound.frame(stage,time,true)
   assert.equal(loops.size,0)
   sound.frame(stage,time,false)
   assert.equal(heard.length,count)
  }
  assert.deepEqual(heard,openingMarks[stage].map(m=>m[1]),stage+' @ '+fps)
 }
 sound.close()
 assert.equal(loops.size,0)
 heard.length=0
 sound.frame('arrival',25,true)
 assert.deepEqual(heard,[])
 sound.frame('arrival',landing,false)
 assert.deepEqual(heard,['fall'])
 sound.frame('arrival',29,false)
 assert.deepEqual(heard,['fall'])
 sound.close()
 heard.length=0
 sound.frame('arrival',8,false)
 sound.frame('arrival',8.8,false)
 assert.deepEqual(heard,['arrival_murmur_106'],'resume must not replay the previous street')
}
console.log('Opening sound marks, held dialogue, travel loops and resume checked at 12/30/60/90 Hz.')
