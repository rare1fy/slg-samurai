// Extract the original B estate markers using the gallery's CSS and template.
// The resource icon and quantity are supplied by live city state.
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {estate} from '../art/ui-review/estate.mjs'

const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try {
 const page=await browser.newPage({viewport:{width:100,height:100},deviceScaleFactor:4})
 await page.goto(pathToFileURL('art/ui-review/render-directions.html').href)
 for(const css of ['estate','port-final'])await page.addStyleTag({url:pathToFileURL('art/ui-review/'+css+'.css').href})
 await page.addStyleTag({content:`
  html,body,#part{background:transparent!important;margin:0;padding:0}
  #part{position:relative;width:44px;height:44px}
  #part .lot-bubble{left:50%;top:50%;filter:none}
  #part .bubble-wood{top:19px}
 `})
 for(const [name,select] of [['collect','wood'],['office','door']]){
  await page.evaluate(({html,select})=>{
   document.body.innerHTML=html
   const part=document.createElement('div')
   part.id='part'
   part.className='m-b'
   const bubble=document.querySelector('.bubble-'+select)
   bubble.querySelector('span')?.remove()
   part.append(bubble)
   document.body.replaceChildren(part)
  },{html:estate(null,()=>''),select})
  const png=await page.locator('#part').screenshot({omitBackground:true})
  const webp=await page.evaluate(async data=>{
   const im=new Image()
   im.src='data:image/png;base64,'+data
   await im.decode()
   const canvas=document.createElement('canvas')
   canvas.width=im.width
   canvas.height=im.height
   canvas.getContext('2d').drawImage(im,0,0)
   return canvas.toDataURL('image/webp',1).split(',')[1]
  },png.toString('base64'))
  writeFileSync('ui/assets/b-estate-'+name+'.webp',Buffer.from(webp,'base64'))
 }
} finally {
 await browser.close()
}
