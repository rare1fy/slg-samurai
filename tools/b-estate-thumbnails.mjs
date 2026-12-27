// Profile exercise picker uses the same original scene plates as
// art/ui-review/profile.mjs. The retired riding preview is never imported.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
import {exerciseTitles} from '../src/inspection/profile.ts'
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await browser.newPage()
 for(const key of Object.keys(exerciseTitles)){
  if(key==='range')continue
  const source=readFileSync('art/ui-review/story-assets/'+key+'.jpg','base64')
  const image=await p.evaluate(async src=>{
   const im=new Image()
   im.src='data:image/jpeg;base64,'+src
   await im.decode()
   const canvas=document.createElement('canvas')
   canvas.width=240;canvas.height=240
   const size=Math.min(im.naturalWidth,im.naturalHeight)
   canvas.getContext('2d').drawImage(im,(im.naturalWidth-size)/2,(im.naturalHeight-size)/2,size,size,0,0,240,240)
   return canvas.toDataURL('image/webp',.91).split(',')[1]
  },source)
  writeFileSync('ui/assets/b-estate-case-'+key+'.webp',Buffer.from(image,'base64'))
 }
}finally{await browser.close()}
