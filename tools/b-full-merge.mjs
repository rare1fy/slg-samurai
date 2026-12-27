// Run after the standard composer / B component proposal; never overwrite editor-owned data.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {isDeepStrictEqual as equal} from 'node:util'
import {createHash} from 'node:crypto'
import {stringifyLayout} from '../../pxui/src/layout-utils.js'
import assert from 'node:assert/strict'
const source='ui/layout.json',folder='.local/ui-full',original=readFileSync(source,'utf8'),layout=JSON.parse(original)
mkdirSync(folder,{recursive:true})
const selected=process.argv.find(v=>v.startsWith('--passes='))?.slice(9)||'core,cast,field,estate,quality-detail,road-detail,cast-detail,estate-detail,fit-detail'
const apply=[]
for(const key of selected.split(','))apply.push((await import('./b-'+key+(key.endsWith('-detail')?'.mjs':'-pass.mjs'))).apply)
function index(doc){
 const map=new Map()
 function visit(n){
  if(n.id){assert(!map.has(n.id),'Duplicate '+n.id);map.set(n.id,n)}
  n.children?.forEach(visit)
  if(n.template)visit(n.template)
 }
 Object.values(doc.screens).forEach(visit)
 return map
}
const before=index(layout)
const next=structuredClone(layout)
for(const pass of apply)pass(next)
const result=index(next)
assert.deepEqual(Object.keys(layout.screens),Object.keys(next.screens))
const missing=[]
for(const [id,prior] of before){
 const current=result.get(id)
 // Obsolete dots / axes on the old field radar have no event handlers.
 if(!current&&['world_duty_seal','b_cast_inn_invite','b_detail_cast_back','field_radar_farm','field_radar_castle','field_radar_post'].includes(id)&&!prior.act&&!prior._locked&&!prior._designer&&!prior._figma)continue
 if(!current&&/^field_(ring_\d+_\d+|horizontal|vertical)$/.test(id)&&!prior.act&&!prior._locked&&!prior._designer&&!prior._figma)continue
 if(!current){missing.push(id);continue}
 for(const key of ['act','_designer','_figma','_locked'])assert(equal(prior[key],current[key]),'changed '+id+' '+key)
 if(prior._locked)assert(equal(prior,current),'locked '+id)
}
assert(!missing.length,'missing '+missing.slice(0,30))
function verify(n){
 if(n.frame)assert(next.theme.frames[n.frame],n.id+' frame '+n.frame)
 if(n.src){
  assert(/^assets\/[\w.-]+$/.test(n.src)&&existsSync('ui/'+n.src),n.id+' '+n.src)
  next.assets[n.src]??={mode:'smooth',density:2}
 }
 n.children?.forEach(verify)
 if(n.template)verify(n.template)
}
Object.values(next.screens).forEach(verify)
Object.values(next.theme.frames).forEach(verify)
const twice=structuredClone(next)
for(const pass of apply)pass(twice)
const keys=Object.keys(next.screens)
const bad=keys.filter(k=>!equal(twice.screens[k],next.screens[k]))
assert(equal(twice,next),'not idempotent '+bad.join(','))
const data=stringifyLayout(next)
const changed=keys.filter(k=>!equal(layout.screens[k],next.screens[k]))
const validator=JSON.parse(data)
assert.equal(index(validator).size,result.size)
assert.equal(readFileSync(source,'utf8'),original,'Layout changed concurrently, retry merge')
if(process.argv.includes('--write')){
 const b=folder+'/before-'+createHash('sha256').update(original).digest('hex').slice(0,12)+'.json'
 if(!existsSync(b))writeFileSync(b,original)
 writeFileSync(source,data)
}
console.log(selected,keys.length,'screens',before.size,'original nodes',result.size,'total nodes',changed.length,'screens updated',Object.keys(next.assets).length,'assets')

