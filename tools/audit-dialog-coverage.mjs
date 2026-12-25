// node tools/audit-dialog-coverage.mjs [Sheriff Wars 导出根目录] [--group=25,15,85]
// 仅读本机 0.5.248 导出。正文只判定有无，不显示、不写盘。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const args=process.argv.slice(2)
const root=args.find(a=>!a.startsWith('--'))??'E:/REA/sheriffwars'
const selected=args.find(a=>a.startsWith('--group='))?.slice(8).split(',').map(Number)
const gen=join(root,'unity_project/ExportedProject/Assets/Gameplay/Config/Gen')
const utf8=new TextDecoder('utf-8',{fatal:true})

// 同 audit-guide.mjs 的配置读法。配置整数以最高位 1 结束，语言库长度相反。
function number(b,start,config=true){
 let n=0
 for(let shift=0;shift<=28&&start<b.length;shift+=7){
  const v=b[start++]
  n|=(v&127)<<shift
  if(Boolean(v&128)===config)return [config?(n>>>1)^-(n&1):n,start]
 }
 throw Error('整数越界，检查导出版本')
}
function fields(b,count){
 const offset=b.readUInt32LE(0),starts=[]
 let cursor=offset
 for(let i=0;i<count;i++){
  const [p,end]=number(b,cursor)
  assert(p>=4&&p<offset&&(!i||p>starts[i-1]),'字段偏移异常')
  starts.push(p)
  cursor=end
 }
 assert.equal(cursor,b.length,'字段数与导出版本不符')
 starts.push(offset)
 return k=>b.subarray(starts[k],starts[k+1])
}
function table(name,count){
 const b=readFileSync(join(gen,'game/bytes',name+'.bytes'))
 const index=b.readUInt32LE(5),strings=b.readUInt32LE(13),n=b.readUInt32LE(index)
 assert(b[0]===0x88&&b.readUInt32LE(1)===9&&17+4*strings<=index&&index+4+8*n<=b.length,name)
 function string(key){
  if(key===0||key===1)return ''
  assert(key>=2&&key<strings,name+' 字符串索引越界')
  const [len,start]=number(b,b.readUInt32LE(17+4*key))
  assert(len>=0&&start+len<=index,name+' 字符串越界')
  return utf8.decode(b.subarray(start,start+len))
 }
 const rows=Array.from({length:n},(_,i)=>({
  id:b.readUInt32LE(index+4+8*i),start:b.readUInt32LE(index+8+8*i)
 })).sort((a,b)=>a.start-b.start)
 assert(rows[0].start===index+4+8*n&&new Set(rows.map(r=>r.id)).size===n,name)
 return rows.map(({id,start},i)=>{
  const field=fields(b.subarray(start,rows[i+1]?.start??b.length),count)
  const int=k=>number(field(k),0)[0]
  const str=k=>string(int(k))
  function list(k,asText=true){
   const data=field(k),[n,p]=number(data,0),out=[]
   let cursor=p
   for(let j=0;j<n;j++){
    const [v,next]=number(data,cursor)
    out.push(asText?string(v):v)
    cursor=next
   }
   assert.equal(cursor,data.length,'列表长度不匹配')
   return out
  }
  // Gameplay.Base.Data.decompiled.cs:168452–168512，CLC 内依次为 Txt、Typ。
  function lc(k){
   const data=field(k),[present,p]=number(data,0)
   if(!present)return {text:'',type:''}
   const entry=fields(data.subarray(p),2)
   return {text:string(number(entry(0),0)[0]),type:string(number(entry(1),0)[0])}
  }
  return {id,int,str,list,lc}
 })
}

// BinaryLocalizationTable，il2cpp/dump/dump.cs:335356–335386。
// 只查表内已有的语言键。不同 ID 可以共用同一个 UTF-8 字符串。
function lookupId(key){
 let id=3
 for(let i=0;i<key.length;i++)id=Math.imul(id^key.charCodeAt(i),16777619)
 return id
}
function language(code){
 const b=readFileSync(join(gen,'i18n',code+'.bytes'))
 const n=b.readUInt32LE(0),offsets=new Map()
 assert(n>0&&4+8*n<b.length,code+' 主语言库缺失或为空')
 for(let i=0;i<n;i++)offsets.set(b.readInt32LE(4+4*i),b.readUInt32LE(4+4*n+4*i))
 assert.equal(offsets.size,n,code+' 索引重复')
 const starts=[...new Set(offsets.values())].sort((a,b)=>a-b)
 assert.equal(starts[0],4+8*n,code+' 语言库偏移异常')
 for(const [i,start] of starts.entries()){
  const [len,p]=number(b,start,false)
  assert.equal(p+len,starts[i+1]??b.length,code+' 文本边界异常')
 }
 return {code,n,lookup(key){
  const offset=offsets.get(lookupId(key))
  if(offset===undefined)return ''
  const [len,p]=number(b,offset,false)
  const t=utf8.decode(b.subarray(p,p+len)).trim()
  return t===key||/^(?:lc_|no[ _]?key\b)/i.test(t)?'':t
 }}
}
const cn=language('cn'),en=language('en')
const guides=table('TutorialGuideDirection',26).filter(r=>r.id>=100&&r.id<=7300)
const dialogue=table('TutorialNpcDialogue',16)
const code=readFileSync(join(root,'hotfix_src/Gameplay.Tutorial.Flows.decompiled.cs'),'utf8')
const flows=new Map()
for(const block of code.split(/\bpublic sealed class\s+/)){
 const flow=block.match(/FlowKey\s*=>\s*"([^"]+)"/)?.[1]
 if(flow)flows.set(flow,block)
}
function groups(guide){
 const action=guide.int(1)
 if(action===1){
  const match=guide.str(0).match(/(?:^|;)groupId=(\d+)(?:;|$)/)
  assert(match,'缺少直接组号 '+guide.id)
  return [Number(match[1])]
 }
 if(action!==47)return []
 const block=flows.get(guide.str(0).match(/(?:^|;)flow=([^;]+)/)?.[1])
 assert(block,'缺少脚本流程 '+guide.id)
 const calls=[...block.matchAll(/\.Dialog\.SayAsync\(\s*(\d+)\s*,/g)]
 assert(calls.length&&calls.length===block.match(/\.Dialog\.SayAsync\(/g)?.length,'存在未解析调用 '+guide.id)
 return calls.map(m=>Number(m[1]))
}
function kind(cell){
 return !cell.text.trim()?'空':cell.type==='lc'||/^lc_/i.test(cell.text)?'键':'直文'
}
function inspect(r){
 const body=r.lc(4),role=r.lc(10)
 const name=kind(role)==='键'?cn.lookup(role.text):role.text
 const side=['左','右'][r.int(14)]??'?'
 return {
  id:r.id,order:r.int(12),type:r.int(3),options:r.int(11),canSkip:r.int(2),
  voice:!!r.str(15),source:kind(body),
  cn:kind(body)==='键'&&!!cn.lookup(body.text),en:kind(body)==='键'&&!!en.lookup(body.text),
  nameCN:kind(role)==='键'&&!!name,nameEN:kind(role)==='键'&&!!en.lookup(role.text),
  speaker:side+(name||'未定位')+'#'+r.int(9)
 }
}
const events=guides.sort((a,b)=>a.id-b.id).flatMap(guide=>groups(guide).map(group=>{
 const rows=dialogue.filter(r=>r.int(7)===group).map(inspect).sort((a,b)=>a.order-b.order)
 assert(rows.length,'缺少对白组 '+group)
 return {guide,group,rows}
}))
if(selected)for(const id of selected)assert(events.some(e=>e.group===id),'未在本段找到对白组 '+id)
const report=events.filter(e=>!selected||selected.includes(e.group))
const all=report.flatMap(e=>e.rows)
const tally=(rows,k)=>rows.filter(r=>r[k]).length
const sources=rows=>['键','直文','空'].map(k=>rows.filter(r=>r.source===k).length).join('/')
console.log('参考引导 100–7300%s | %d 组，按调用计 %d 条，语言键/直文/空 %s',
 selected?'（筛选）':'',new Set(report.map(e=>e.group)).size,all.length,sources(all))
for(const lang of [cn,en]){
 console.log('%s 库 %d 条 | 正文键命中 %d，角色名键命中 %d',lang.code,lang.n,tally(all,lang.code),tally(all,lang===cn?'nameCN':'nameEN'))
}
console.log('普通类型 %d，其他类型 %d，有选项 %d，可跳过标记 %d，语音标识 %d',
 all.filter(r=>r.type===1).length,all.filter(r=>r.type!==1).length,tally(all,'options'),tally(all,'canSkip'),tally(all,'voice'))
console.log('每行按组内顺序列出。# 后为 NPC 编号。主城 1，室内 2。条件仅列该行，不展开上游分支。')
console.log('| 引导 | 组 | 句数 | 行号 | 顺序号 | 角色与位置 | 键/直文/空 | 中/英命中 | 场景 | 前置、事件和条件 |')
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
for(const {guide:g,group,rows} of report){
 const fmt=k=>rows.map(r=>r[k]).join('、')
 const triggers=g.list(24,false),invalid=g.list(11)
 const gate=[...g.list(14),...(triggers.length?['事件 '+triggers.join('/')]:[]),...g.list(5),...invalid.map(s=>'失效 '+s)]
 console.log('| %s |',[
  g.id+(g.int(1)===47?' 脚本':''),group,rows.length,fmt('id'),fmt('order'),fmt('speaker'),
  sources(rows),tally(rows,'cn')+'/'+tally(rows,'en'),g.list(17,false).join('/'),
  gate.join('，').replaceAll('|',' 或 ').replaceAll('&',' 且 ')
 ].join(' | '))
}
