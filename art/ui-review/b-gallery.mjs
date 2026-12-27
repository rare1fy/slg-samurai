import fs from 'node:fs'
import {rows,out,picks,slides,validate} from './b-index.mjs'
import {crest} from './kit.mjs'
const QA=validate()
const hint={
 city:'常态 身份 奉行 建造 科研 研究 资源 气泡 悬赏',
 drag:'楼名 等级牌 移动 平移 拖动',
 income:'气泡 资源 收取 木材',
 one:'轮盘 仅升级 引导',
 wheel:'轮盘 进入 派工 升级 天守阁',
 speed:'轮盘 自由施工 5级 加速 职人 天守阁',
 early:'轮盘 进入 解锁 派工 57 天守阁',
 guide117:'轮盘 117 天守阁 升级 4级 5级',
 quick117:'轮盘 117 天守阁 施工 4级 5级 倒计时 加速',
 built:'天守阁 施工 锤子 完工 气泡 收工 确认',
 cap:'轮盘 天守阁 满级 8级 派工',
 notice_first:'主城 左上 领奖',
 notice_focus:'主城 左上 倒计时 章节 引导 互斥',
 notice_wanted:'主城 左上 追缉 倒计时 互斥',
 notice_late:'主城 左上 追缉 倒计时 互斥 限时任务 常驻悬赏',
 profile_exercises:'回看 11'
}
const screens=rows.map(r=>({...r,path:'原图/'+r.id+'.png',hint:hint[r.id.slice(2)]||''}))
const mapping=Object.fromEntries(Object.keys(JSON.parse(fs.readFileSync('../../ui/layout.json','utf8')).screens).sort().map(s=>[s,screens.filter(r=>r.covers.includes(s)).map(r=>r.no)]))
const plates=slides.map(([name,ids])=>({name,path:'对照图/'+name+'.jpg',numbers:ids.map(v=>screens.find(r=>r.id==='b_'+v).no)}))
const meta={name:'赤松奉行所 · 浮世朱印',version:'B',artboard:[412,732],pixels:[1236,2196],source:'ui/layout.json',notes:'界面标识用于定位设计稿，图中的数值与场景均为演示。还原时请使用实际存档。',colors:{ink:'#282420',seal:'#a93320',jade:'#24594c',paper:'#f9efd9',gold:'#efcc90'},screens,mapping,plates}
fs.writeFileSync(out+'界面映射.json',JSON.stringify(meta,null,2))
const preview=screens.map(r=>({...r,thumb:'data:image/jpeg;base64,'+fs.readFileSync('thumbs/'+r.id+'.jpg').toString('base64')}))
for(const id of picks)if(!screens.some(x=>x.id===id))throw Error('missing '+id)
for(const item of [...plates,...screens])if(!fs.statSync(out+item.path).size)throw Error('missing '+item.path)
const html=fs.readFileSync('b-view.html','utf8').replace('<!-- CREST -->',()=>crest(32)).replace('/* ART */',()=>JSON.stringify({rows:preview,layout:QA.layout,picks}).replaceAll('<','\\u003c'))
fs.writeFileSync(out+'图册.html',html)
console.log('gallery',Buffer.byteLength(html),'bytes')
const list=['# 浮世朱印 · 逐屏索引','','[打开图册](图册.html)　[还原核对](还原核对.md)　[界面映射](界面映射.json)','','点击图号打开高清图。界面标识对应本作布局，用于定位控件和状态。','']
for(const group of new Set(screens.map(r=>r.group))){
 list.push('## '+group,'','| 编号 | 状态 | 界面标识 |','|---|---|---|')
 for(const r of screens.filter(x=>x.group===group))list.push('| ['+r.no+']('+r.path+') | '+r.name+' | '+r.covers.map(t=>'`'+t+'`').join(' · ')+' |')
 list.push('')
}
fs.writeFileSync(out+'逐屏索引.md',list.join('\n'))
console.log('indexed',Object.keys(mapping).length)

