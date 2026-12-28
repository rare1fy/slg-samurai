// Guard the shipped controls as well as the screen catalogue. The battle
// gallery is injected at build time and CSS pseudo-elements are not PXUI nodes.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'

const layout=JSON.parse(readFileSync('ui/layout.json','utf8'))
const markers=/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u2190-\u21ff\u25a0-\u27ff›‹»«]/u
const nodes=new Map(),unexpected=[]
function inspect(n){
 nodes.set(n.id,n)
 for(const v of [n.label,n.text,...Object.values(n.mock||{})]){
  if(typeof v==='string'&&markers.test(v))unexpected.push(n.id+' '+v)
 }
 if(n.type==='icon'||n.type==='button'&&/^[?？+×<>]$/.test(n.label))unexpected.push(n.id)
 if(n.template)inspect(n.template)
 n.children?.forEach(inspect)
}
for(const s of Object.values(layout.screens))s.children.forEach(inspect)
for(let i=0;i<11;i++)assert.equal(nodes.get('road_action_health'+i)?.type,'bar')
for(let i=0;i<5;i++){
 const id='road_deploy_tag'+i
 const icon=nodes.get(id+'_arrow')
 assert.equal(icon.type,'image')
 assert.equal(icon.src,'assets/mono-upgrade.webp')
 assert.equal(nodes.get(id+'_up').pe,true)
}
for(let i=0;i<6;i++){
 const id='road_deploy_unit'+i
 for(const part of ['image','class','check','step'])assert.equal(nodes.get(id+'_'+part)?.type,'image',id+'_'+part)
 assert.equal(nodes.get(id).pe,true)
}
let files=0
for(const root of ['src','art/edo-ui/runtime']){
 for(const file of readdirSync(root,{recursive:true})){
  if(!/\.(?:ts|[cm]?js|css)$/.test(file)||/^vendor[\\/]/.test(file))continue
  const path=join(root,file)
  // Exclude comments and the patterns used to read pre-migration saves.
  const source=readFileSync(path,'utf8').replace(/\/\*[^]*?\*\//g,m=>m.replace(/[^\n]/g,' '))
  files++
  for(const [i,line] of source.split('\n').entries()){
   const code=line.replace(/^\s*\/\/.*$/,'')
   if(markers.test(code)||/content\s*:\s*['"](?:[+×<>]|\\(?:2b06|2191|25bc)\b)['"]/i.test(code))unexpected.push(path+':'+(i+1))
   for(const [,asset] of code.matchAll(/\[i=(assets\/[\w-]+\.(?:png|webp))\]/g))assert.ok(layout.assets[asset],path+' '+asset)
  }
 }
}
assert.deepEqual(unexpected,[],'Use the artwork for control icons, including generated UI and pseudo-elements.')
console.log(files,'source files,',nodes.size,'nodes, 5 upgrade targets and 6 candidate cards checked')
if(process.argv[2]){
 const root=process.argv[2]
 for(const src of Object.keys(layout.assets)){
  const key=createHash('sha256').update(readFileSync(join('ui',src))).digest('hex').slice(0,24)
  assert.ok(existsSync(join(root,'assets',key+src.slice(src.lastIndexOf('.')))),src+' absent from mobile package')
 }
 console.log(Object.keys(layout.assets).length,'UI assets present in the package by content hash')
}
