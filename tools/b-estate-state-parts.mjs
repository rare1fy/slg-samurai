// Export only the state layers from the project's approved B boards.
// Numbers, labels, portraits and interactions remain live PXUI nodes.
import { crest } from '../art/ui-review/kit.mjs'
import { chromium } from 'playwright-core'
import { readFileSync,writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:412,height:256},deviceScaleFactor:2})
 await p.goto(pathToFileURL('art/ui-review/world.css').href)
 await p.setContent(`<base href="${pathToFileURL('art/ui-review/').href}"><style>${['kit','govern','world','b-common'].map(name=>readFileSync('art/ui-review/'+name+'.css','utf8')).join('\n')}
  *{box-sizing:border-box;margin:0}body,html{background:transparent}#part{position:relative;overflow:hidden}
  .gv-fabric{width:64px}.gv-inactive{margin:0;height:43px}.wd-node{position:relative;top:4px;left:4px;width:77px}
  </style><main id="part"></main>`)
 async function part(name,w,h,html){
  await p.evaluate(async({html,w,h})=>{
   const slot=document.querySelector('#part')
   slot.className=html.includes('wd-')?'wd-root':'';slot.style.width=w+'px';slot.style.height=h+'px';slot.innerHTML=html
   await Promise.all([...document.images].map(i=>i.decode()))
   await Promise.all([...new Set([...slot.querySelectorAll('.wd-banner')].map(el=>getComputedStyle(el).backgroundImage))].map(async bg=>{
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
  writeFileSync('ui/assets/b-estate-'+name+'.webp',Buffer.from(data[2].split(',')[1],'base64'))
  console.log('b-estate-'+name,w,h)
 }

 for(let i=0;i<3;i++) await part('cloth-'+i,64,83,'<div class="gv-fabric c'+i+'"><b>'+crest(31)+'</b></div>')
 await part('vacant',74,87,'<div class="gv-empty"></div>')
 await part('post',74,87,'<div class="gv-seat"></div>')
 await part('inactive',255,43,'<div class="gv-inactive"></div>')
 await part('disabled',83,44,'<div class="wd-disabled"></div>')
 for(const v of [false,true]){
  await part('lane'+(v?'-ready':''),34,46,'<div class="wd-flag'+(v?' ready':'')+'"></div>')
  await part('disc'+(v?'-locked':''),85,85,'<div class="wd-node'+(v?' dim':'')+'"><div class="wd-circle"></div></div>')
  await part('banner'+(v?'-red':''),340,105,'<div class="wd-banner'+(v?' red':'')+'"></div>')
 }
}finally{await browser.close()}

