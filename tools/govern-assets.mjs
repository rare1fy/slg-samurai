// Export the individual sprites from our original atlas, without any screen
// text, sample values, gradients or model art. All those layers live in pxui.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const source=path=>'data:image/png;base64,'+readFileSync(path,'base64')
 const atlas=source('art/ui-review/b-covers.png')
 const crest=source('art/edo-ui/seal/crest.png')
 for(const [name,url,spec,box,size] of [
  ['cover-town',atlas,[1086,1448],[0,0,1086,362],[840,280]],
  ['cover-night',atlas,[1086,1448],[0,1086,1086,362],[840,280]],
  ['crest',crest,[1254,1254],[65,88,1105,1105],[104,104]]
 ]){
  const packed=await page.evaluate(async({url,box,size})=>{
   const i=new Image();i.src=url;await i.decode()
   const c=document.createElement('canvas')
   c.width=size[0];c.height=size[1]
   const ctx=c.getContext('2d')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(i,...box,0,0,...size)
   return {dimensions:[i.width,i.height],sprite:c.toDataURL('image/webp',.96)}
  },{url,box,size})
  assert.deepEqual(packed.dimensions,spec,name)
  assert.ok(packed.sprite.startsWith('data:image/webp;base64,'))
  writeFileSync('ui/assets/'+name+'.webp',Buffer.from(packed.sprite.split(',')[1],'base64'))
 }
}finally{await browser.close()}
