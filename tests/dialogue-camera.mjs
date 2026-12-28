// Verify real rendered shots with a manually advanced cinematic clock.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const dir='.local/check-film/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:360,height:640}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
await p.addInitScript(()=>{
 let index=0,ms=1000
 const frames=new Map()
 window.requestAnimationFrame=fn=>{frames.set(++index,fn);return index}
 window.cancelAnimationFrame=n=>frames.delete(n)
 window.walk=(to,actions)=>{
  const layer=document.querySelector('#land-scene')
  for(const next of actions)layer.querySelector('[data-land-action='+next+']').click()
  for(let i=0;i<=Math.ceil(to*10);i++){
   ms+=i===0?1:100
   const list=[...frames.values()];frames.clear();list.forEach(fn=>fn(ms))
  }
  return [layer.dataset.step,layer.querySelector('canvas')?.dataset.impacts,...Array.from(layer.querySelectorAll('.gate-comic:not([hidden]),.film-speech:not([hidden]),.actor-talking:not([hidden]),.siege-bubble:not([hidden])')).map(el=>el.textContent||el.dataset.speaker)]
 }
})
async function open(file,hash=''){
 await p.goto('about:blank')
 await p.goto(pathToFileURL('dist/'+file+'.html').href+'#'+hash)
 await p.waitForSelector('#land-scene',{state:'attached'})
 await p.evaluate(()=>document.fonts.ready)
}
async function check(name,elapsed,steps=0,expect=''){
 const a=await p.evaluate(([to,n])=>window.walk(to,Array(n).fill('next')),[elapsed,steps])
 console.log(name,a)
 await p.waitForTimeout(120)
 await p.screenshot({path:dir+name+'.jpg',quality:94})
 if(expect&&!a.join(' ').includes(expect))errors.push(name+' missing '+expect)
}
try{
 await open('赤松保卫战')
 await check('gong',.51,1,'铛')
 await check('street',2,3)
 await check('rider',2.7,1,'荒木到了')
 await check('first',2.45,1,'荒木甚内')
 await check('reply',1.1,1,'鬼头内膳')
 await check('enemy',1.1,0,'左翼')
 await check('retreat',.96,1,'快撤')
 await open('赤松保卫战','escort')
 await check('old',2.4,0,'139')
 await check('lord',2.7,0,'141')
 await check('heir',9.8,0,'133')
 await check('reward',.15,1,'claim')
 await p.evaluate(()=>document.querySelector('[data-land-action=claim]').click())
 await check('warrant',.5,0)
 await check('load',1.4,1)
 await check('cart',.91,0,'咔哒')
 await check('trip',4.3,2,'170')
 await check('cross',3.7,0,'141')
 await check('arrive',1.7,1)
 await open('赤松招贤录')
 await check('door',9.1,0,'砰')
 await check('knee',3.7,0,'咚')
 await open('赤松招贤录','range')
 await check('arrow',2.4,0,'笃')
 await p.goto(pathToFileURL('docs/演出与交互核对.html').href)
 await p.locator('#next').click()
 await p.waitForFunction(()=>document.querySelector('#shot')?.naturalWidth>0)
 await p.locator('#track').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
 await p.waitForFunction(()=>document.querySelector('#shot')?.src.endsWith('step'+location.hash.slice(1)+'.png')&&document.querySelector('#shot').naturalWidth>0)
 console.log('Review index + full sized images OK')
 assert.deepEqual(errors,[])
}finally{await browser.close()}

