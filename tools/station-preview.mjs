// Offline review builds use a private in-memory save. No dev server, account
// or application save slot is needed. Regenerate after npm run build.
import {readFileSync,writeFileSync} from 'node:fs'
import {demonstration} from '../src/game.ts'
import {openStory,beats} from '../src/land.ts'

function sample(id){
 const s=demonstration()
 openStory(s)
 const l=s.land
 s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
 l.cursor=beats.findIndex(b=>b.id===id)
 l.done=beats.slice(0,l.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
 for(const b of beats.slice(0,l.cursor))if(b.id)l.counts[b.id]=(l.counts[b.id]||0)+1
 s.step=38+l.done.length
 s.levels.mill=s.levels.farm=1;s.levels.castle=3
 s.cells=id===44?6:9;s.guards=id===44||id===47?6:8
 s.assigned.mill=s.assigned.farm=true
 s.stock.coin=2600;s.stock.food=9000;s.stock.wood=6200;s.stock.iron=3000
 s.campaign.workers=[0,4,5,3]
 for(const i of s.campaign.workers)s.campaign.levels[i]=1
 l.members=[170]
 l.deskCoin=800;l.cellCoins=[60,60,70,60,70,90,400,500,1100]
 s.artisans=0
 if(id===47){
  s.stock.coin=60
  l.hall='east';l.annexMap=true;s.scene='room';s.wingPos=[17.23,-13.03];s.pos=[...s.wingPos]
 }
 if(id===102){
  s.scene='room';l.hall='office';s.wingPos=[0,3.24]
  l.prisoners=[133]
 }
 if(id===74||id===75){
  s.seen.push('shifts');s.scene='prison';s.pos=[.13,12.98]
  s.levels.mill=s.levels.farm=s.campaign.levels[0]=s.campaign.levels[4]=2
  if(id===75)s.artisans=4
 }
 return s
}
const states={clinic:sample(102),cash:sample(47),staff:sample(74),hall:sample(75),expand:sample(44)}
const script=`<script>
(()=>{
 const scenes=${JSON.stringify(states).replaceAll('<','\\u003c')}
 const name=location.hash.slice(1)
 const s=Object.hasOwn(scenes,name)?scenes[name]:scenes.clinic
 const memory=new Map([['akamatsu-story-v2',JSON.stringify({...s,saved:Date.now()})]])
 Object.defineProperty(window,'localStorage',{value:{
  get length(){return memory.size},getItem:k=>memory.get(String(k))??null,key:i=>[...memory.keys()][i]??null,
  setItem:(k,v)=>memory.set(String(k),String(v)),removeItem:k=>memory.delete(String(k)),clear:()=>memory.clear()
 }})
 addEventListener('hashchange',()=>location.reload())
})()
</script>`
const src=readFileSync('dist/index.html','utf8')
if(!src.includes('<head>'))throw Error('Unexpected build layout')
writeFileSync('dist/奉行所试玩.html',src.replace('<head>',()=>'<head>'+script).replace('<title>Samurai War</title>','<title>奉行所 · 独立试玩</title>'))
console.log('Standalone station preview ready',Object.keys(states))
