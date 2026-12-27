import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {createCharacter} from '../art/edo-cast/character.js'
import {speakFace} from '../art/edo-cast/face.js'
import {mouthLevels} from '../art/edo-cast/voice-levels.js'
import {aperture} from '../src/articulation.ts'
import {shotFocus} from '../src/timeline.ts'

const takes=readdirSync('src/audio/akamatsu/ja').filter(f=>f.endsWith('.ogg')).map(f=>f.slice(0,-4)).sort()
assert.deepEqual(Object.keys(mouthLevels).sort(),takes)
for(const cue of takes){
 const curve=mouthLevels[cue]
 assert.match(curve,/^[0-9a-f]+$/)
 assert.match(curve,/[789a-f]/)
 assert.equal(aperture(cue,{playing:false,time:.2}),0)
 assert.equal(aperture(cue,{playing:true,time:curve.length/30+.01}),0)
 for(const frame of [0,1,Math.floor(curve.length/2),curve.length-1]){
  const level=aperture(cue,{playing:true,time:frame/30})
  assert.ok(Math.abs(level-parseInt(curve[frame],16)/15)<1e-6)
 }
}
assert.equal(aperture('37_0',{playing:true,time:8.56}),0)
assert.equal(aperture('bridge_4',{playing:true,time:3.3}),0)
assert.equal(aperture('silent',null),undefined)

const tests=['141','139','138','132','142','143','149','145','115-work','115-cell','135','173','174','170','153','137','130','172']
for(const id of tests){
 const actor=createCharacter(id),other=createCharacter(id)
 const head=actor.nodes.Head,mesh=head.getObjectByName('FaceSculpt')
 const peer=other.nodes.Head.getObjectByName('FaceSculpt')
 assert.equal(mesh.geometry,peer.geometry)
 assert.notEqual(mesh.morphTargetInfluences,peer.morphTargetInfluences)
 const shapes=mesh.geometry.morphAttributes.position
 assert.deepEqual(shapes.map(shape=>shape.name),['lid','brow','jaw','corners'])
 for(const shape of shapes){
  assert.equal(shape.count,mesh.geometry.attributes.position.count)
  assert.ok(shape.array.every(Number.isFinite))
 }
 const [lid,,jaw]=shapes
 assert.equal(jaw.array.some(n=>n!==0),id!=='174',id+' mask')
 if(id==='138')for(let i=0;i<lid.count;i++)if(mesh.geometry.attributes.position.getX(i)>0)assert.equal(lid.getY(i),0)
 const w=mesh.morphTargetInfluences
 actor.face('angry',.159)
 assert.ok(w[1]>.5)
 actor.face('hurt',.161)
 assert.ok(w[0]>.8&&w[1]<-.5)
 speakFace(head,'talk',.18,.72)
 assert.equal(w[2],.72)
 speakFace(head,'talk',.19,0)
 assert.equal(w[2],0)
 assert.deepEqual(peer.morphTargetInfluences,[0,0,0,0])
 let blink=0
 for(let i=0;i<360;i++){actor.face('idle',i/60);blink=Math.max(blink,w[0])}
 assert.ok(blink>.85)
}
const s={pos:[-.76,5.23],dialogue:'28',step:28,phase:'enter',beatTime:3.6,lineTime:0,line:0}
for(const [x,z] of [[6.11,16.5],[2,12]]){
 const [a,b]=shotFocus(s,[x,z])
 assert.ok(Math.hypot(a-x,b-z-1.4)<1e-6)
}
const answering=shotFocus({...s,phase:'talk',beatTime:9,lineTime:4},[4,12])
assert.ok(Math.hypot(answering[0]+5.8,answering[1]-13)<3)
assert.deepEqual(s.pos,[-.76,5.23])
console.log('Verified',takes.length,'voice envelopes,',tests.length,'actor and costume rigs, independent moods, occluded eye, mask, first hire focus')
