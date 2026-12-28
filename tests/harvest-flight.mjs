import assert from 'node:assert/strict'
import {harvestLayer} from '../src/pxui/harvest.ts'

// Hold individual image requests while advancing just the display clock.
let now=0,canvas
const images=[],draws=[],labels=[],motion={matches:false}
globalThis.matchMedia=()=>motion
globalThis.performance={now:()=>now}
globalThis.Image=class{
 complete=false
 naturalWidth=0
 constructor(){images.push(this)}
 finish(w=32){this.naturalWidth=w;this.complete=true}
}
const ctx=new Proxy({
 createRadialGradient:()=>({addColorStop(){}}),
 drawImage(im){if(im instanceof Image)draws.push(im.src)},
 fillText(t){labels.push(t)}
},{get:(obj,key)=>obj[key]??(()=>{})})
globalThis.document={createElement:()=>({style:{},setAttribute(){},getContext:()=>ctx})}
const base={width:824,height:1464,after:c=>canvas=c,getBoundingClientRect:()=>({width:412})}
const assets=Object.fromEntries(['b-icon-food','coin','b-icon-wood','b-icon-iron','b-icon-gem','herb','star','wild']
 .map(name=>['assets/'+name+'.webp',name]))
const fx=harvestLayer(base,{isShown:()=>false},assets)
function tick(ms,home=true){
 now+=ms
 draws.length=labels.length=0
 fx.render(home)
}
tick(0,false)
assert.equal(images.length,0)
tick(0)
assert.equal(images.length,8)
const sprite=name=>images.find(im=>im.src===name)
sprite('coin').finish()
fx.income(undefined,{food:7,coin:1})
tick(0)
tick(100)
assert.deepEqual(draws,['coin'],'the ready sibling must keep moving')
tick(550)
sprite('b-icon-food').finish()
tick(0)
tick(80)
assert.deepEqual(draws,['b-icon-food'],'delayed icon missed its flight')
tick(600)
assert.ok(canvas.hidden)

fx.income(undefined,{iron:3})
tick(0)
tick(900)
assert.deepEqual(labels,['+3'],'a stalled request must still show the gain')
tick(600)
assert.ok(canvas.hidden)
sprite('herb').finish(0)
fx.income(undefined,{herb:4})
tick(0)
assert.deepEqual(labels,['+4'],'failed image must fall back immediately')
assert.deepEqual(draws,[])
fx.income(undefined,{wood:2})
tick(0)
tick(20,false)
sprite('b-icon-wood').finish()
tick(100)
assert.ok(canvas.hidden,'leaving home must clear waiting flights')
assert.equal(images.length,8)
console.log('Harvest icon prefetch, stagger, delayed flight, timeout, failure and cancellation passed.')
