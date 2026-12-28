// Exercise actual HUD bindings without advancing a player's save or the camera.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {build} from 'esbuild'
import {screens} from '../tools/pxui/mine.mjs'
const script=await build({entryPoints:['src/pxui/mine.ts'],bundle:true,format:'esm',write:false,platform:'node',
 plugins:[{name:'local-cast',setup(b){
  b.onLoad({filter:/cast-art\.ts$/},()=>({loader:'js',contents:'export const busts=new Proxy({},{get:(_,id)=>"actor/"+id});export const constableBust="actor/constable"'}))
 }}]})
const {bindMine}=await import('data:text/javascript;base64,'+Buffer.from(script.outputFiles[0].text).toString('base64'))
const nodes=new Map()
function visit(node){
 if(node.id){
  assert(!nodes.has(node.id),node.id)
  const n={...node,follow(){},on(name,f){this[name]=f},set(values){Object.assign(this,values)}}
  nodes.set(n.id,n)
 }
 for(const child of node.children||[])visit(child)
}
Object.values(screens).forEach(visit)
for(const id of ['time','hero0','hero1','hero2'])visit({id:'home_defense_'+id})
const node=id=>{assert(nodes.has(id),'Unknown node '+id);return nodes.get(id)}
const hud=id=>node('mine_'+id)
const actions=[]
const state={trial:{defenseUntil:Date.now()+82000000},land:{done:[57,44]}}
const mine=bindMine({node,world:node},event=>actions.push(event),()=>state)
function verifyAssets(){
 for(const {src,id} of nodes.values())if(src?.startsWith('assets/'))assert(existsSync('ui/'+src),id+' missing '+src)
}
for(const [page,tone,quantities,checks] of [
 ['tasks','gold',['50','1,000','1,000'],'✓✓✓✓'],
 ['chapter','red',['75','2,000','2,000','2,000'],'✓✓！！'],
 ['defended','pine',['75','2,000','2,000','2,000'],'✓✓✓✓'],
 ['chapter','red',['75','2,000','2,000','2,000'],'✓✓！！']
]){
 assert.deepEqual(mine.open({page}),['mine_board'])
 assert.equal(hud('accept_bg').src,'assets/b-mine-'+tone+'.webp')
 assert.equal(hud('board_hand').visible,page!=='chapter')
 assert.equal(hud('clock').visible,page==='chapter')
 assert.equal(hud('expiry').visible,page!=='tasks')
 if(page==='chapter')assert.match(hud('expiry').vars.v,/^\d\d:\d\d:\d\d$/)
 assert.deepEqual([0,1,2,3].map(i=>hud('gift_'+i).visible),[0,1,2,3].map(i=>i<quantities.length))
 assert.deepEqual(quantities.map((_,i)=>hud('amount_'+i).vars.v),quantities)
 assert.equal([0,1,2,3].map(i=>hud('mark_'+i).vars.v).join(''),checks)
 hud('accept').tap()
 assert.equal(actions.pop(),'accept')
 verifyAssets()
}
for(const [line,left,src] of [['trial_court',true,'actor/141'],['trial_caught',false,'actor/133'],['trial_scar',false,'actor/147'],['trial_retry',false,'actor/constable']]){
 const model={page:'dialog',line,letters:2}
 assert.deepEqual(mine.open(model),['mine_dialog'])
 assert.equal(hud('left').visible,left)
 assert.equal(hud(left?'left':'right').src,src)
 assert.equal(hud('trim').x,left?13:247)
 assert.equal(hud('quote').vars.v.length,2)
 mine.update({...model,letters:4,next:true})
 assert.equal(hud('arrow').visible,true)
 assert.equal(hud('quote').vars.v.length,4)
}
for(const page of ['return','battle','wreck','build','farm','produce','loot']){
 assert.deepEqual(mine.open({page}),['mine_field'])
 const art={battle:'sword',wreck:'build',build:'build',farm:'ronin',produce:'iron',loot:'iron'}[page]
 if(art)assert.equal(hud('objective_person').src,'assets/'+art+'.webp')
 if(hud('marker').visible)assert.equal(hud('symbol').src,'assets/'+art+'.webp')
 verifyAssets()
}
for(const [id,event] of Object.entries({badge:'tasks',marker:'marker',tap:'next',home:'city',skip:'skip',enlist:'pledge'})){
 hud(id).tap()
 assert.equal(actions.pop(),event)
}
console.log('Mine states OK',Object.keys(screens).length,'screens, chapter switching, two portrait sides, seven field states and actions')
