// node tools/audit-guide.mjs [Sheriff Wars 导出根目录] [--details]
// 只读静态计数。字段见 Gameplay.Config.decompiled.cs 的 CTutorialGuideDirection、CTutorialNpcDialogue。
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {scenes,sourceScenes} from '../src/story.ts'
import {resetShot,updateShot} from '../src/timeline.ts'

const args=process.argv.slice(2)
const root=args.find(a=>a!=='--details')??'E:/REA/sheriffwars'
const bytes=join(root,'unity_project/ExportedProject/Assets/Gameplay/Config/Gen/game/bytes')
const sum=values=>values.reduce((a,b)=>a+b,0)

// Config.decompiled.cs 1028、2282、2506 行。最高位为 1 标记末字节。
function readInt(b,at){
 let value=0
 for(let shift=0;shift<=28&&at<b.length;shift+=7){
  const octet=b[at++]
  value|=(octet&127)<<shift
  if(octet&128)return [(value>>>1)^-(value&1),at]
 }
 throw Error('无法解析配置整数，文件可能截断或版本不匹配')
}
function table(name,fields){
 const b=readFileSync(join(bytes,name+'.bytes'))
 const check=ok=>assert(ok,name+' 的表头、索引或字段布局不符合 0.5.248')
 check(b.length>=17&&b[0]===0x88&&b.readUInt32LE(1)===9)
 const index=b.readUInt32LE(5),strings=b.readUInt32LE(13)
 check(index+4<=b.length&&17+strings*4<=index)
 const n=b.readUInt32LE(index)
 check(n>0&&index+4+8*n<=b.length)
 const rows=Array.from({length:n},(_,i)=>({
  id:b.readUInt32LE(index+4+8*i),start:b.readUInt32LE(index+8+8*i)
 })).sort((a,b)=>a.start-b.start)
 check(rows[0].start===index+4+8*n&&new Set(rows.map(r=>r.id)).size===n)
 return rows.map(({id,start},i)=>{
  const end=rows[i+1]?.start??b.length
  check(end>start+4&&end<=b.length)
  if(!fields)return {id}
  const row=b.subarray(start,end),offsets=[],offset=row.readUInt32LE(0)
  let cursor=offset
  for(let j=0;j<fields;j++){
   const [at,next]=readInt(row,cursor)
   check(at>=4&&at<offset)
   offsets.push(at)
   cursor=next
  }
  check(cursor===row.length)
  const int=k=>readInt(row,offsets[k])[0]
  const str=k=>{
   const key=int(k)
   check(key>=2&&key<strings)
   const [len,at]=readInt(b,b.readUInt32LE(17+4*key))
   check(len>=0&&at+len<=index)
   return b.toString('utf8',at,at+len)
  }
  const seconds=k=>{
   check(offsets[k]+4<=offset)
   const value=row.readFloatLE(offsets[k])
   check(Number.isFinite(value)&&value>=0)
   return Number(value.toFixed(4))
  }
  return {id,int,str,seconds}
 })
}

const quests=table('main_quest')
const guides=table('TutorialGuideDirection',26)
const dialogue=table('TutorialNpcDialogue',16)
const counts=new Map()
for(const row of dialogue){
 const group=row.int(7)
 counts.set(group,(counts.get(group)??0)+1)
}
const code=readFileSync(join(root,'hotfix_src/Gameplay.Tutorial.Flows.decompiled.cs'),'utf8')
const flows=new Map()
for(const block of code.split(/\bpublic sealed class\s+/)){
 const key=block.match(/FlowKey\s*=>\s*"([^"]+)"/)?.[1]
 if(key)flows.set(key,block)
}
const early=guides.filter(row=>row.id>=100&&row.id<=7300)
const direct=[],scripted=[],events=[]
let scripts=0
for(const row of early){
 const kind=row.int(1)
 if(kind===1){
  const group=row.str(0).match(/(?:^|;)groupId=(\d+)(?:;|$)/)
  assert(group,'未识别的对话参数，引导 '+row.id)
  direct.push(Number(group[1]))
  events.push({guide:row.id,kind:'直接',delay:row.seconds(6),groups:[Number(group[1])]})
 }else if(kind===47){
  const block=flows.get(row.str(0).match(/(?:^|;)flow=([^;]+)/)?.[1])
  assert(block,'未识别的脚本流程，引导 '+row.id)
  const calls=[...block.matchAll(/\.Dialog\.SayAsync\(\s*(\d+)\s*,/g)]
  assert(calls.length&&calls.length===block.match(/\.Dialog\.SayAsync\(/g)?.length,'无法复算脚本对话，引导 '+row.id)
  const groups=calls.map(m=>Number(m[1]))
  scripted.push(...groups)
  events.push({guide:row.id,kind:'脚本',delay:row.seconds(6),groups})
  scripts++
 }
}
assert(direct.length&&scripts,'未找到预期的直接和脚本调用，请检查配置版本')
const lines=groups=>sum(groups.map(id=>{
 assert(counts.has(id),'缺少对话组 '+id)
 return counts.get(id)
}))
// 保留原录音编号。story.ts 的 sourceScenes、scenes 和新档发言范围不同。
const keys=book=>Object.keys(book).filter(k=>/^\d+$/.test(k)&&Number(k)<=38||['mill','farm','first','workers'].includes(k))
const ids=book=>new Set(keys(book).flatMap(k=>book[k].lines.map((_,i)=>k+'_'+i)))
const source=ids(sourceScenes),available=ids(scenes)
const difference=(a,b)=>[...a].filter(id=>!b.has(id))
// 人工核对 src/dialog.ts 的 nextLine、counter 与 src/main.ts 的 cue 入口。
// 范围为左闭右开。0、17 是两次进入，3、6 在同一段内重置镜头与计数。
const split={
 0:[{from:0,to:1,step:0,at:'清洗前'},{from:2,step:1,at:'清洗后'}],
 3:[{from:0,to:2,at:'首次雇人'},{from:2,at:'引向一号牢'}],
 6:[{from:0,to:4,at:'前厅报告'},{from:4,at:'押送转场'}],
 17:[{from:0,to:1,scene:'city',at:'主城'},{from:1,scene:'prison',at:'回所'}]
}
const spoken=new Set(),turns=[]
for(const k of keys(scenes)){
 const count=scenes[k].lines.length
 for(const {from,to=count,step,scene,at='—'} of split[k]??[{from:0}]){
  assert(0<=from&&from<to&&to<=count,'请复核发言分组 '+k)
  const cues=[]
  for(let i=from;i<to;i++){
   const id=k+'_'+i
   assert(!spoken.has(id),'重复计入 '+id)
   spoken.add(id)
   cues.push(id)
  }
  // currentShot 会按句号、进度和场景选镜头。用段内时钟求入场时长，
  // 不把上个动作、转场、语音加载或玩家等待计入。
  const s={dialogue:k,line:from,step,scene}
  resetShot(s)
  updateShot(s,60)
  assert(s.phase!=='enter','无法核对入场时间 '+k)
  const delay=Number((s.beatTime-s.lineTime).toFixed(4))
  turns.push({k,at,cues,enter:k==='15'?delay+' + 从交工位置跑至一号牢的时间':delay})
 }
}
const archived=difference(source,available),unused=difference(available,spoken)
const extra=difference(spoken,source)
const groups=[...direct,...scripted]
console.log('参考全表 | 主线 %d 行，引导 %d 行，新手对话 %d 组 %d 条',quests.length,guides.length,counts.size,dialogue.length)
console.log('引导 100–7300 | %d 行，直接 %d 处 %d 条，脚本 %d 处调用 %d 组 %d 条，合计去重 %d 组、按调用计 %d 条',
 early.length,direct.length,lines(direct),scripts,scripted.length,lines(scripted),new Set(groups).size,lines(groups))
console.log('武士版前 38 项 | 源稿 %d 键 %d 句，运行表 %d 键 %d 句，新档正常路径 %d 组 %d 句',
 keys(sourceScenes).length,source.size,keys(scenes).length,available.size,turns.length,spoken.size)
console.log('仅源稿保留 %d 句（%s），运行表保留但正常路径不播 %d 句（%s）',
 archived.length,archived.join('、')||'无',unused.length,unused.join('、')||'无')
if(extra.length)console.log('正常路径另有源稿外 %d 句（%s）',extra.length,extra.join('、'))
console.log('仅统计普通对白。参考含条件调用，武士版按新档不跳过分组。独立演出另计，实际播出次数与首响时间未知。')

if(args.includes('--details')){
 console.log('\n参考来源为 TutorialGuideDirection、TutorialNpcDialogue 和 Gameplay.Tutorial.Flows。延迟取引导行的 Delay，不含脚本内部等待。')
 console.log('| 引导号 | 调用 | 配置延迟（秒） | 组号 × 句数 |')
 console.log('| ---: | --- | ---: | --- |')
 for(const e of events.sort((a,b)=>a.guide-b.guide)){
  console.log('| %d | %s | %s | %s |',e.guide,e.kind,e.delay,e.groups.map(g=>g+' × '+counts.get(g)).join('、'))
 }
 console.log('\n武士版按 story.ts 的段落键列出。分组按 dialog.ts 和 main.ts 人工核对，入场取 timeline.ts 的段内时钟。两表不能按行号配对。')
 console.log('| 段落键 | 分组位置 | 入场（秒） | 句数 | 发言编号 |')
 console.log('| --- | --- | ---: | ---: | --- |')
 for(const {k,at,enter,cues} of turns){
  console.log('| %s | %s | %s | %d | %s |',k,at,enter,cues.length,cues.join('、'))
 }
}
