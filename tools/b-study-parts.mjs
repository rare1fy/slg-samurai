// Export the landscape, caption gradient and queue flag from our B study board.
// Text, state and existing study illustrations are drawn by the game.
import { chromium } from 'playwright-core'
import { readFileSync,writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:412,height:256},deviceScaleFactor:2})
 await p.goto(pathToFileURL('art/ui-review/world.css').href)
 await p.setContent(`<base href="${pathToFileURL('art/ui-review/').href}"><style>${readFileSync('art/ui-review/world.css','utf8')}
  *{box-sizing:border-box;margin:0}body,html{background:transparent}#part{position:relative;overflow:hidden}
  .wd-domainName{height:44px}.wd-num{top:0;right:0}
  </style><main id="part"></main>`)
 async function part(name,w,h,html){
  await p.evaluate(async({html,w,h})=>{
   const slot=document.querySelector('#part')
   slot.style.width=w+'px';slot.style.height=h+'px';slot.innerHTML=html
   await Promise.all([...document.images].map(i=>i.decode()))
   await Promise.all([...new Set([...slot.querySelectorAll('.wd-domain')].map(el=>getComputedStyle(el).backgroundImage))].map(async bg=>{
    const im=new Image();im.src=bg.split('url("')[1].split('")')[0];await im.decode()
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
  writeFileSync('ui/assets/b-study-'+name+'.webp',Buffer.from(data[2].split(',')[1],'base64'))
  console.log('b-study-'+name,w,h)
 }

 await part('landscape',190,113,'<div class="wd-domain"></div>')
 await part('caption',188,44,'<div class="wd-domainName"></div>')
 await part('flag',22,25,'<div class="wd-num"></div>')
}finally{await browser.close()}
