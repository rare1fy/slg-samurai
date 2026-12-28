import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createUI} from '../src/vendor/pxui/pxui.js'
import {bindWorld} from '../src/pxui/world.ts'
import {start,demonstration} from '../src/game.ts'
import {screens} from '../tools/pxui/world.mjs'
import font from '../ui/font.js'

// Run the real layout and pointer dispatcher. No browser, bundle or GPU.
const {theme,assets,column,unit}=JSON.parse(readFileSync(new URL('../ui/layout.json',import.meta.url),'utf8'))
let pointer
const platform={
 canvasSize:()=>({w:412,h:732}),safeArea:()=>({}),now:()=>0,
 onPointer:f=>{pointer=f},loadImage:async()=>({width:64,height:64})
}
const gl=new Proxy({drawingBufferWidth:824,drawingBufferHeight:1464},{get:(t,k)=>t[k]??(()=>true)})
const ui=createUI({platform,gl,font})
await ui.load({theme,assets,column,unit,screens:{world_duty:screens.world_duty}})
const actions=[],bind=bindWorld(ui,id=>actions.push(id),()=>assert.fail())
const node=id=>ui.node('world_duty_'+id)
const rect=id=>node(id).rect()
function open(s,alias){
 const names=bind(s,alias,false)
 assert.deepEqual(names,['world_duty'])
 ui.only(...names)
 ui.render()
}
function press(id){
 const {x,y,w,h}=rect(id)
 const hit={x:x+w/2,y:y+h/2,id:1}
 assert.equal(ui.hitTest(hit.x,hit.y),'world_duty_'+id)
 for(const type of ['down','up'])pointer({...hit,type})
}
const s=demonstration()
s.levels.prison=5;s.cells=11;s.guards=7;s.released=123
s.land={members:[142,170],trained:[2,1]}
open(s,'轮值')
for(const [key,value] of Object.entries({
 label:'奉行所　5级',guards_key:'在岗差役',cells_val:'11 间',guards_val:'7 名',released_val:'123 人',income_val:'50 文',power_val:'+31'
}))assert.equal(node(key).vars.v,value)
assert.equal(rect('sheet').h,514)
assert.equal(rect('expand').y,rect('roster').y)
assert(rect('expand').x>rect('roster').x+rect('roster').w)
assert(rect('coin').x+rect('coin').w<=rect('income_val').x)
assert.equal(node('header').data.frame,'seal_ink')
assert.equal(node('crest').data.src,'assets/crest.webp')
assert.equal(ui.hitTest(1,1),'world_duty_mask')
press('roster');press('expand');press('back')
open(start(),'家臣')
assert.equal(node('power').visible,false)
assert.equal(node('roster').visible,false)
assert.equal(rect('sheet').h,472)
assert.equal(rect('expand').x+rect('expand').w/2,206)
press('expand')
open(s,'轮值')
press('roster')
assert.deepEqual(actions,['职人名册','l-prison','关','l-prison','职人名册'])
console.log('Duty layout, live counters, mask, both actions and single-action fallback passed')
