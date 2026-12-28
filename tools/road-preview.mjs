import {readFileSync,writeFileSync} from 'node:fs'
import {beats,openStory} from '../src/land.ts'
import {demonstration} from '../src/game.ts'
import {points} from '../src/campaign.ts'
import {cost,createRoster,wolfShards} from '../src/battle/combat.ts'
import {init as initGrowth} from '../art/edo-ui/runtime/progression.mjs'
import {autoSlot,battleSlot} from '../src/saves.ts'

function sample(id){
 const s=demonstration()
 openStory(s)
 const l=s.land,c=s.campaign
 s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
 l.cursor=beats.findIndex(b=>typeof id==='string'?b.scene===id:id<0?b.kind==='explore'&&b.index===-id:b.id===id)
 if(l.cursor<0)throw Error('Unknown scene '+id)
 const past=beats.slice(0,l.cursor)
 l.done=past.filter(b=>b.id&&!b.part).map(b=>b.id)
 l.members=[170]
 s.levels.castle=3
 s.levels.mill=s.levels.farm=2
 s.assigned.mill=s.assigned.farm=true
 s.guards=8;s.cells=9;s.artisans=5
 Object.assign(s.stock,{coin:7000,food:9000,wood:9000,iron:5000})
 for(const b of past){
  if(b.id)l.counts[b.id]=(l.counts[b.id]??0)+1
  if(b.before)s.seen.push(b.before)
  if(b.kind==='battle'){c.won.push(b.index);c.party=points[b.index].at}
  if(b.kind==='explore')c.opened=b.index
  if(b.kind==='flag')l.seals.push(b.index)
  if(b.kind==='bounty')l.bounties.push(b.index)
  if(b.kind==='reward')l.rewards.push(b.index)
  if(b.kind==='upgrade'&&b.lot)s.levels[b.lot]=b.level
  if(b.kind==='build')c.levels[b.index]=b.level
  if(b.kind==='assign')c.workers.push(b.index)
  if(b.kind==='summon'||b.id===356)l.members.push(b.actor)
 }
 s.step=38+l.done.length
 c.cleared=l.done.includes(106)?2:l.done.includes(83)?1:0
 if(l.done.includes(94))s.cells=12
 if(l.done.includes(97))s.guards=10
 c.levels[0]=1
 c.fixed=Object.keys(c.levels).map(Number)
 if(l.done.includes(105)&&!l.done.includes(356))c.waitingWave='206'
 if(l.done.includes(111)){l.camp=[13,14];for(const n of l.camp){c.workers.push(n);c.levels[n]=1}}
 if(id===118)c.party=[-10,43.2]
 if(id===113){s.scene='room';l.hall='dojo';s.wingPos=[0,3]}
 if(id===89){s.scene='prison';s.pos=[.22,12.78]}
 if(id==='ranch')s.seen.push('riot')
 if(id===93)s.seen.push('west')
 if(id===106)s.seen.push('recover')
 if(id===100)c.party=[-4.4,37.65]
 const r=initGrowth(createRoster())
 r.experience=l.done.includes(105)?16550:l.done.includes(99)?63750:10000
 r.wins=[1,2,3,...c.won.map((_,i)=>i+4)]
 r.road={slots:l.done.includes(81)?[3,l.done.includes(100)?4:-1,-1,170,-1]:[3,-1,170,-1,-1],aya:l.done.includes(100)?15:l.done.includes(83)?10:l.done.includes(81)?6:1}
 r.levels[3]=l.done.includes(100)?15:l.done.includes(82)?8:1
 if(l.done.includes(100))r.levels[4]=15
 if(l.done.includes(106)){
  r.road.hunter=17;r.road.shards={[wolfShards.hero]:wolfShards.amount};r.experience=9200
  r.books=0;r.pub={tickets:6,count:{hero:1,worker:0},claimed:{hero:0,worker:0},offerDay:0,next:{hero:Date.now()+36000000,worker:0}}
 }
 return [s,r]
}
const waypoints={gate:-1,road:80,rescue:83,inn:84,worker:89,expand:93,flag:99,tower:100,clinic:'rescue',wolf:106,trial:'wolf',beacon:107,escort:'return',riders:110,pasture:111,ranch:'ranch',drill:112,weights:113,castle:117,area3:-3,blockade:118,fair:118,camp:118,squad:118,patrol:118}
const scenes=Object.fromEntries(Object.entries(waypoints).map(([k,id])=>[k,sample(id)]))
// At the first roadblock the hunter is still Lv.13. Leave the four
// unspent levels in the same XP pool for the player's manual upgrades.
const roadblock=scenes.blockade[1]
roadblock.road.hunter=13
roadblock.experience+=cost(13)+cost(14)+cost(15)+cost(16)
const script='<script>(()=>{const list='+JSON.stringify(scenes).replaceAll('<','\\u003c')+';const k=location.hash.slice(1);const [s,r]=Object.hasOwn(list,k)?list[k]:list.gate;s.saved=Date.now();if(["fair","camp","squad","patrol"].includes(k)){s.seen.push("p3-0");s.land.campIncomeAt=s.saved-1604000;document.documentElement.dataset.rehearsal=k}const mem=new Map([["'+autoSlot(false)+'",JSON.stringify(s)],["'+battleSlot(false)+'",JSON.stringify(r)]]);Object.defineProperty(window,"localStorage",{value:{get length(){return mem.size},getItem:k=>mem.get(String(k))??null,key:i=>[...mem.keys()][i]??null,setItem:(k,v)=>mem.set(String(k),String(v)),removeItem:k=>mem.delete(String(k)),clear:()=>mem.clear()}});addEventListener("hashchange",()=>location.reload())})()</script>'
const source=readFileSync('dist/index.html','utf8')
writeFileSync('dist/城外试玩.html',source.replace('<head>',()=>'<head>'+script).replace('<title>Samurai War</title>','<title>城外 · 独立试玩</title>'))
console.log('城外试玩',Object.keys(scenes))
