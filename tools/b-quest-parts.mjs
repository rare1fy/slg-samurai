// Export the empty paper, portrait masks and unlettered layers from our B boards.
// Keep actors and all status text separate so chapter changes can update in place.
import { chromium } from 'playwright-core'
import { readFileSync,writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { questChapters } from '../src/quest-book.ts'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:512,height:540},deviceScaleFactor:2})
 const base=pathToFileURL('art/ui-review/').href
 const styles=['b-common','warrants','records'].map(file=>readFileSync('art/ui-review/'+file+'.css','utf8')).join('\n')
 await p.goto(pathToFileURL('art/ui-review/b-common.css').href)
 await p.setContent(`<base href="${base}"><style>${styles}
  *{box-sizing:border-box;margin:0}body,html{background:transparent}#part{position:relative;overflow:hidden}
  .nw-merit{top:50%}.qr-index{padding:0;background:none;border:none}
  .nw-log{inset:0;background:none}.nw-log .nw-card{height:193px;width:118px}
  </style><main id="part"></main>`)
 async function part(name,w,h,html){
  await p.evaluate(async({html,w,h})=>{
   const slot=document.querySelector('#part')
   slot.style.width=w+'px';slot.style.height=h+'px';slot.innerHTML=html
   await Promise.all([...document.images].map(i=>i.decode()))
   await Promise.all([...new Set([...slot.querySelectorAll('.b-cover')].map(el=>getComputedStyle(el).backgroundImage))].map(async bg=>{
    const im=new Image();im.src=bg.slice(5,-2);await im.decode()
   }))
  },{html,w,h})
  const pixels=await p.locator('#part').screenshot({omitBackground:true})
  const data=await p.evaluate(async src=>{
   const i=new Image();i.src=src;await i.decode()
   const c=document.createElement('canvas'); c.width=i.width;c.height=i.height
   const ctx=c.getContext('2d');ctx.drawImage(i,0,0)
   return [c.width,c.height,c.toDataURL('image/webp',.96)]
  },'data:image/png;base64,'+pixels.toString('base64'))
  assert.deepEqual(data.slice(0,2),[2*w,2*h])
  assert.ok(data[2].startsWith('data:image/webp;base64,'))
  writeFileSync('ui/assets/b-quest-'+name+'.webp',Buffer.from(data[2].split(',')[1],'base64'))
  console.log('b-quest-'+name,w,h)
 }
 await part('battle',338,116,'<div class="nw-order urgent" style="box-shadow:none"><div class="b-cover fight"></div></div>')
 await part('scroll',360,478,'<div class="nw-merit"><div class="nw-script"></div><div class="b-cover"></div></div>')
 await part('card',118,193,'<div class="nw-log"><section class="nw-card"></section></div>')
 for(const actor of new Set(questChapters().map(c=>c.actor))){
  await part('portrait-'+actor,44,44,'<div class="qr-index"><img src="../edo-cast/busts/'+actor+'.webp" width="44" height="44"></div>')
 }
}finally{await browser.close()}
