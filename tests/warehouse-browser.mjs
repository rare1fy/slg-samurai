// Isolated fixture for the three warehouse screens. The same touch driver
// also runs on an unmodified playthrough starting at the iron mine.
import {mkdirSync,writeFileSync} from 'node:fs'
import {demonstration} from '../src/game.ts'
import {beats,openStory} from '../src/land.ts'
const dir='.local/warehouse-test'
mkdirSync(dir,{recursive:true})
const s=demonstration()
openStory(s);s.trial={phase:'settled',done:true,evidence:3,ruling:'escort',lost:false,wrong:false}
s.land.cursor=beats.findIndex(b=>b.id===49);s.land.done=beats.slice(0,s.land.cursor).filter(b=>b.id&&!b.part).map(b=>b.id)
s.step=38+s.land.done.length
s.stock.coin=s.stock.wood=s.stock.iron=s.stock.food=5000
s.scene='city';s.dialogue='';s.levels.castle=2
process.env.ANNEX_CAPTURE=dir
process.env.ANNEX_SAVE=dir+'/begin.json'
writeFileSync(process.env.ANNEX_SAVE,JSON.stringify({'akamatsu-story-v2':JSON.stringify(s)}))
await import('./annex-natural.mjs')
