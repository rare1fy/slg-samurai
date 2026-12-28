// Produce a proposal only. The editor's merge tool protects designer changes.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {applyControlArt} from './control-art.mjs'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const screens={}
for (const file of fs.readdirSync('tools/pxui').sort()) {
 if (file==='compose.mjs'||!file.endsWith('.mjs'))continue
 for (const [name,screen] of Object.entries((await import('./'+file)).screens||{})) {
  if(name in screens)throw Error('duplicate screen '+name)
  screens[name]=screen
 }
}
applyControlArt(screens)
// Allow a targeted proposal while other screens are being edited independently.
const only=process.argv.find(v=>v.startsWith('--screens='))?.slice(10).split(',')
if(only){
 const current=JSON.parse(fs.readFileSync('ui/layout.json','utf8')).screens
 for(const k of only)if(!Object.hasOwn(screens,k))throw Error('Unknown screen '+k)
 for(const k of Object.keys(screens))if(!only.includes(k))delete screens[k]
 for(const [k,data] of Object.entries(current))if(!only.includes(k))screens[k]=data
}
const assets=Object.fromEntries(fs.readdirSync('ui/assets').sort().filter(f=>/\.(png|webp)$/.test(f)).map(f=>['assets/'+f,{mode:'smooth',density:2}]))
const frame=(src,slice,density=3)=>({src:'assets/'+src+'.webp',slice,mode:'smooth',density})
const stretch=[0,0,0,0]
const frames={glass:frame('circle',56,9),thin:frame('thin',12,4),circle:frame('circle',stretch),badge:frame('badge',stretch),wheel:frame('wheel',stretch)}
for(const k of ['green','red','blue','gold'])frames[k]=frame('skin-'+k,[24,36,26,36],4)
for(const k of ['nav','header','row','panel'])frames[k]=frame('skin-'+k,[18,30,18,30],4)
for(const k of ['silver','green','blue','purple','gold'])frames['item_'+k]=frame('item_'+k,26,4)
// The seal kit uses independent slices so other pages keep their own materials.
for(const [name,asset] of Object.entries({paper:'paper',ink:'ink',vermilion:'seal'}))
 frames['seal_'+name]=frame('seal-'+asset,19,3)
for(const name of ['red','ivory'])frames['disc_'+name]=frame('seal-'+name,stretch)
for(const name of ['red','pine','pale','ink'])frames['brush_'+name]=frame('brush-'+name,[16,64,16,64],3)
// Extracted from the project's B component sources by tools/b-parts.mjs.
// Keep the existing state keys: binders swap them for unlocks and selection.
for(const name of ['red','pine','ivory','dark','gold'])frames['b_'+name]=frame('b-'+name,[15,36,15,36])
for(const name of ['paper','ink','row','seal'])frames['b_'+name]=frame('b-'+name,18)
for(const name of ['silver','green','blue','purple','gold'])frames['item_'+name]=frame('b-item-'+name,15)
Object.assign(frames,{
 header:frames.b_ink,panel:frames.b_paper,row:frames.b_row,nav:frames.b_dark,
 green:frames.b_pine,blue:frames.b_pine,button:frames.b_pine,gold:frames.b_red,red:frames.b_red,
 badge:frame('b-dot',stretch),brush_red:frames.b_red,brush_pine:frames.b_pine,brush_pale:frames.b_ivory,
 seal_paper:frames.b_paper,seal_vermilion:frames.b_seal
})
frames.thin.fill=false
const ids=new Set()
function check(n){
 if(!n.id||ids.has(n.id))throw Error('missing or duplicate id '+n.id)
 ids.add(n.id)
 if(n.src&&!assets[n.src])throw Error(n.id+' missing '+n.src)
 if(n.frame&&!frames[n.frame])throw Error(n.id+' missing frame '+n.frame)
 if(n.fontSize&&![12,24,36,48].includes(n.fontSize))throw Error(n.id+' font size')
 for(const c of n.children||[])check(c)
 if(n.template)check(n.template)
}
for(const s of Object.values(screens))s.children.forEach(check)
const proposal={pxui:1,game:'slg-samurai',title:'赤松奉行所',unit:{artPx:1},column:{maxWidth:412},theme:{palette:{ink:'#17253f',cream:'#fff4d5',gold:'#ffda81'},frames},assets,screens}
fs.mkdirSync('.local',{recursive:true})
fs.writeFileSync(process.env.PXUI_PROPOSAL||'.local/proposal.json',JSON.stringify(proposal,null,2)+'\n')
if(!fs.existsSync('ui/layout.json'))fs.writeFileSync('ui/layout.json','{"pxui":1,"screens":{},"assets":{},"theme":{}}\n',{flag:'wx'})
console.log(Object.keys(screens).length,'screens',ids.size,'nodes',Object.keys(assets).length,'textures')
if(process.argv.includes('--font')){
 const {scanChars,gb2312Level1,bakeFont,fontModule}=await import('../../../pxui/tools/bake-font.mjs')
 const {BASE_CHARS}=await import('../../../pxui/src/core/text.js')
 const chars=new Set([...BASE_CHARS,...gb2312Level1(),...scanChars('ui')])
 for(const f of fs.readdirSync('src',{recursive:true})){
  if(!/\.[jt]s$/.test(f))continue
  for(const ch of fs.readFileSync(path.join('src',f),'utf8'))if(ch.codePointAt(0)>126)chars.add(ch)
 }
 const result=await bakeFont([...chars].join(''))
 fs.writeFileSync('ui/font.js',fontModule(result))
 console.log(result.count,'glyphs, missing',result.missing.join(''))
 process.exit(0)
}
