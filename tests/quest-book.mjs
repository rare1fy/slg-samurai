import assert from 'node:assert/strict'
import {questChapters,questBook,directive} from '../src/quest-book.ts'
import {story} from '../src/design.ts'
import {start} from '../src/game.ts'
import {beats,mainQuestCount,openStory,questIds} from '../src/land.ts'
import {newDeposit} from '../src/deposit.ts'

const chapters=questChapters(),all=chapters.flatMap(ch=>ch.items)
assert.equal(all[0].location,'奉行间')
assert.match(story[0].detail,/暂存牢房/)
assert.equal(all[1].location,'羁押室')
assert.equal(all.find(q=>q.id===65).title,'救治两名轻伤员')
assert.equal(all.length,180)
assert.equal(mainQuestCount,all.length)
assert.deepEqual(all.map(q=>q.id),[...story.map((q,i)=>i+1),...questIds])
assert.equal(chapters[0].actor,147)
assert(chapters.every(c=>c.end-c.start===c.items.length&&c.items.length))
const busts=Object.fromEntries(chapters.map(c=>[c.actor,'local-'+c.actor]))
const render=(s,id='任务簿')=>questBook(s,id,false,busts,()=>'<svg></svg>')
const state=start()
state.dialogue=''
function inspect(){
 const before=JSON.stringify(state)
 const d=directive(state),html=render(state)
 assert.equal(before,JSON.stringify(state),'opening the ledger mutated progression')
 assert(!/undefined|NaN|Infinity/.test(html),d.title)
 assert(Number.isFinite(d.fraction)&&d.fraction>=0&&d.fraction<=1,d.title)
 const action=d.claim||'令'
 assert.equal(html.split('data-act="'+action+'"').length-1,1,d.title)
 assert.equal(html.match(/class="duty-act[ "]/g)?.length,1,d.title)
 if(d.reward){
  assert.equal(action,'办妥-'+state.land.cursor)
  assert(html.includes('领取'))
  if(beats[state.land.cursor]?.index===2)assert(html.includes('勾玉 100'))
  if(beats[state.land.cursor]?.index>2)assert(html.includes('勾玉 10'))
 }
 assert.equal(html.match(/class="duty-row present"/g)?.length,1,d.title)
 assert(html.includes(d.title)&&html.includes(d.hint),d.title)
}
for(const [i,q] of story.entries()){
 Object.assign(state,{step:i,scene:q.scene,leg:0,progress:0,deposit:newDeposit()})
 inspect()
 if(i===2){
  state.deposit.paid.coin=10
  assert.equal(directive(state).fraction,.5)
  assert(render(state).includes('稻米10'))
 }
 if(i===4){
  for(let j=0;j<3;j++){
   state.leg=j
   assert.equal(directive(state).progress,j+'/3')
   inspect()
  }
 }
 if(i===17||i===29){
  state.progress=1
  assert.equal(directive(state).progress,'1/2')
  inspect()
 }
}
state.step=story.length
openStory(state)
const l=state.land
l.active=true;l.done=[];l.counts={}
for(const [i,b] of beats.entries()){
 l.cursor=i
 state.progress=l.counts[b.id]||0
 if(b.hall)l.hall=b.hall
 state.scene=b.hall?'room':b.post?'prison':'city'
 state.deposit=newDeposit()
 inspect()
 if(b.id===128){
  state.campaign.ready=[b.index]
  const ready=directive(state)
  assert.equal(ready.title,'盟约堂已完工')
  assert.equal(ready.hint,'点建筑上方的锤子')
  assert.equal(ready.progress,'待确认')
  assert.equal(ready.cost,undefined)
  state.campaign.ready=[]
 }
 if(b.id){
  l.counts[b.id]=(l.counts[b.id]||0)+1
  if(!b.part){l.done.push(b.id);state.step++}
 }
}
l.active=false
assert.equal(state.step,180)
for(let i=0;i<chapters.length;i++){
 const html=render(state,'任务簿-'+i)
 assert.equal(html.match(/duty-row cleared/g).length,chapters[i].items.length)
 assert(html.includes(chapters[i].name))
}
assert.equal(render(state,'任务簿-目录').match(/duty-index-link/g).length,chapters.length)
console.log('Checked '+all.length+' duties, '+chapters.length+' chapters, '+beats.length+' steps after the opening')
