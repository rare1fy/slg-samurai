// Apply only the declared B screens. Preserve unrelated parallel work and all
// editor-protected fields. Back up the exact file before the first write.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {mergeProposal} from '../../pxui/tools/merge.mjs'
import {stringifyLayout} from '../../pxui/src/layout-utils.js'
import assert from 'node:assert/strict'
const keys=['hero_list','hero_attr','hero_rank','hero_skill','hero_awake','ledger_bag','ledger_queues','ledger_daily','ledger_events','ledger_box','study_list']
for(const name of ['hud','mine','quest'])keys.push(...Object.keys((await import('./pxui/'+name+'.mjs')).screens))
const folder='.local/b-parts/'
mkdirSync(folder,{recursive:true})
const proposal=folder+'proposed.json',target='ui/layout.json'
const read=path=>readFileSync(path,'utf8')
const original=read(target)
execFileSync(process.execPath,['tools/pxui/compose.mjs','--screens='+keys.join(',')],{env:{...process.env,PXUI_PROPOSAL:proposal},stdio:'inherit'})
const current=JSON.parse(original),next=JSON.parse(read(proposal))
// A child moved under a newly-added parent can be duplicated by the generic
// merge tool. Transfer intact subtrees when they have no editor metadata.
const direct=keys.filter(k=>!/"_(designer|figma|locked)"\s*:/.test(JSON.stringify(current.screens[k])))
const staged=structuredClone(current)
for(const k of direct)staged.screens[k]=next.screens[k]
const result=mergeProposal(staged,next)
const {layout:doc,report}=result
report.replaced=direct
writeFileSync(folder+'merge.json',JSON.stringify(report,null,2))
assert.deepEqual(report.conflicts,[])
const seen=new Set()
function check(n){
 if(n.id){assert.ok(!seen.has(n.id),'duplicate '+n.id);seen.add(n.id)}
 if(n.src)assert.ok(doc.assets[n.src],n.src)
 if(n.frame)assert.ok(doc.theme.frames[n.frame],n.frame)
 n.children?.forEach(check)
 if(n.template)check(n.template)
}
Object.values(doc.screens).forEach(check)
for(const key of Object.keys(current.screens))if(!keys.includes(key))assert.deepEqual(doc.screens[key],current.screens[key],key)
assert.equal(read(target),original,'Parallel change: run again with latest layout')
if(!existsSync(folder+'pre-merge.json'))writeFileSync(folder+'pre-merge.json',original)
if(process.argv.includes('--write')){
 for(const pass of ['core','cast','field','estate','quality-detail','road-detail','cast-detail','estate-detail','fit-detail'])(await import('./b-'+pass+(pass.endsWith('-detail')?'.mjs':'-pass.mjs'))).apply(doc)
 seen.clear();Object.values(doc.screens).forEach(check)
 writeFileSync(target,stringifyLayout(doc))
}
console.log(keys.length,'B screens ·',report.applied.length,'properties ·',report.added.length,'added ·',report.removed.length,'removed')
