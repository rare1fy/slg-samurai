// Re-render isolated layers from the game's own B artwork. All labels and
// quantities stay live in pxui. No reference screenshots are sampled.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import * as U from '../art/ui-review/kit.mjs'
import {port} from '../art/ui-review/port.mjs'
process.chdir(fileURLToPath(new URL('../art/ui-review/',import.meta.url)))
const output=resolve('../../ui/assets'), report=resolve('../edo-ui/b-parts')
mkdirSync(report,{recursive:true})
const data=port(U), board=id=>data.find(s=>s.id==='b_'+id).html
const defense=board('notice_focus')
const city=board('city')
const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:640,height:896},deviceScaleFactor:3})
 await page.goto(pathToFileURL(resolve('render-port.html')).href)
 await page.addStyleTag({content:'html,body,.screen{background:transparent!important}.screen{overflow:visible;margin:48px}.mock{overflow:visible}.u-modal{box-shadow:0 0 0 1px #352519,0 0 0 3px #dfbd84,0 0 0 4px #443122}.u-close:before,.u-close:after{display:none}#cut{position:absolute;top:80px;left:80px}'})
 const rows=[]
 async function layer(name,html,sel,style='',padding=0,source='b-common.css'){
  const bounds=await page.evaluate(async({html,sel,style,padding})=>{
   document.body.innerHTML='<main class="screen">'+html+'</main><style>'+style+'</style>'
   const el=document.querySelector(sel)
   if(!el)throw Error('Missing '+sel)
   // Preserve CSS ancestry, including nth-child, clip-path and inherited filters.
   for(let p=el;p&&p!==document.body;p=p.parentElement){
    for(const q of p.parentElement.children)if(q!==p&&q.nodeName!=='STYLE')q.style.visibility='hidden'
   }
   await Promise.all(Array.from(el.querySelectorAll('img'),im=>im.decode()))
   await document.fonts.ready
   const box=el.getBoundingClientRect()
   return {x:Math.floor(box.x)-padding,y:Math.floor(box.y)-padding,width:Math.ceil(box.right)-Math.floor(box.x)+2*padding,height:Math.ceil(box.bottom)-Math.floor(box.y)+2*padding}
  },{html,sel,style,padding})
  const png=await page.screenshot({clip:bounds,omitBackground:true,animations:'disabled'})
  const packed=await page.evaluate(async url=>{
   const im=new Image();im.src=url;await im.decode()
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height
   const g=c.getContext('2d');g.drawImage(im,0,0)
   const rgba=g.getImageData(0,0,c.width,c.height).data
   let opaque=0
   for(let i=3;i<rgba.length;i+=4)if(rgba[i]>8)opaque++
   return {w:c.width,h:c.height,opaque,webp:c.toDataURL('image/webp',.98)}
  },'data:image/png;base64,'+png.toString('base64'))
  assert.ok(packed.opaque>10,name+' empty')
  const file='b-'+name+'.webp'
  const bytes=Buffer.from(packed.webp.split(',')[1],'base64')
  writeFileSync(resolve(output,file),bytes)
  rows.push({file,source,selector:sel,width:packed.w,height:packed.h,bytes:bytes.length})
 }
 const timedOnly=process.argv.includes('--notice-only')
 if(!timedOnly){
 const part=(name,html,w,h,css='',padding=0)=>layer(name,'<div id="cut" style="width:'+w+'px;height:'+h+'px">'+html+'</div>','#cut',css,padding)
 await part('paper','<div class="u-modal"></div>',160,112,'.u-modal{width:100%;height:100%}',4)
 await part('ink','<div class="u-head"></div>',158,64,'.u-head{height:100%}')
 await part('seal',U.close(),33,33,'.u-close{rotate:0deg}')
 await part('row','<div></div>',164,48,'#cut{background:linear-gradient(100deg,#f4e2c1,#fff4df);border:1px solid #d6bf98;border-radius:3px}')
 for(const [name,tone] of Object.entries({red:'red',pine:'teal',ivory:'light',dark:'dark',gold:'gold'}))
  await part(name,U.btn('',tone),176,46,'.u-light{--glaze:var(--parchment)}.u-button{filter:none;height:100%}')
 for(const tone of ['silver','gold','green','blue','purple']){
  await part('item-'+tone,'<span class="u-item u-it-'+tone+'"></span>',64,64,'.u-item{width:100%;height:100%;box-shadow:inset 0 0 0 1px #ffeece6b}')
 }
 await part('heading',U.head(''),136,50,'.u-head{background:none;box-shadow:none;height:100%}.u-head:after,.u-back{display:none}.u-heading{gap:52px;padding:0}')
 const hud=(name,sel,css='',padding=0)=>layer(name,city,sel,css,padding,'b_city')
 await hud('scroll','.m-quest','.m-quest>*{visibility:hidden}.m-quest{rotate:0deg;filter:none}',4)
 await hud('next','.m-quest>svg','.mock.m-b .m-quest{background:none;rotate:0deg;filter:none;box-shadow:none;border:none}',7)
 await hud('portrait','.m-avatar','.m-avatar img{visibility:hidden}',3)
 await hud('lord','.m-avatar','.mock.m-b .m-avatar,.mock.m-b .m-avatar div{background:none;box-shadow:none}',3)
 await hud('energy','.m-energy','.m-energy>*{visibility:hidden}.mock.m-b .m-energy{background:#302820}')
 await hud('bolt','.m-energy svg','.mock.m-b .m-energy{background:none;border:none}',1)
 await hud('power','.m-power','.m-power>*{visibility:hidden}',2)
 for(const k of ['food','gem'])await hud(k==='gem'?'jade':'stock','.m-mat.'+k,'.m-mat>*{visibility:hidden}',3)
 await hud('tag','.m-e-gift span','.m-entry span{color:transparent!important;text-shadow:none!important;rotate:0deg!important}')
 await hud('report','.m-news p b','.m-news p b{color:transparent!important;text-shadow:none!important}')
 await hud('dot','.m-e-gift .m-dot','',2)
 for(const [key,i] of [['daily',1],['shortcut',2]])await hud(key,'.m-rail .m-short:nth-child('+i+')','.m-short>*{visibility:hidden}',2)
 await hud('footer','.m-bottom','.m-bottom>*{visibility:hidden}.m-bottom{filter:none;width:128px}',5)
 for(const k of ['hero','world'])await hud('corner-'+k,'.m-'+k+' i','.mock.m-b .m-bottom{background:none;box-shadow:none;filter:none;border:0}')
 }
 const event=(name,style)=>layer(name,defense,'.ch-tile',style,0,'b_notice_focus · chapter-states.mjs')
 await event('timed','.ch-cast,.ch-hour{visibility:hidden}')
 await event('clock','.ch-tile{background:none!important}.ch-art,.ch-cast{visibility:hidden}.ch-hour{color:transparent!important;-webkit-text-stroke:0!important;text-shadow:none!important}')
 for(const [i,role] of [133,176,156].entries())await event('cast-'+role,'.ch-tile{background:none!important}.ch-art,.ch-hour,.ch-cast img:not(:nth-child('+(i+1)+')){visibility:hidden}')
 if(!timedOnly){
 await page.addStyleTag({path:resolve('ledger.css')})
 await layer('harvest','<div class="lg-strip b-cover farm"></div>','.lg-strip','',0,'b_ledger_daily · ledger.css')
 for(const key of ['food','wood','iron','sword','gem','fan','build','gift','lantern','alliance','mail','bag','quest','hero','world','city']){
  const path='../edo-ui/slices/webp/icon-'+key+'.webp'
  // Downsample ahead of upload. A very large painting on a 24 px HUD icon
  // otherwise flickers when sampled by a single-level WebGL atlas.
  const side=['hero','world','city'].includes(key)?144:96
  const uri=await page.evaluate(async({path,side})=>{
   const im=new Image();im.src=path;await im.decode()
   const s=Math.min(1,side/Math.max(im.naturalWidth,im.naturalHeight))
   const c=document.createElement('canvas')
   c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s)
   const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height)
   return c.toDataURL('image/webp',.98)
  },{path:'data:image/webp;base64,'+readFileSync(path,'base64'),side})
  const buf=Buffer.from(uri.split(',')[1],'base64')
  writeFileSync(resolve(output,'b-icon-'+key+'.webp'),buf)
  rows.push({file:'b-icon-'+key+'.webp',source:path,bytes:buf.length})
 }
 }else{
  const prior=JSON.parse(readFileSync(resolve(report,'layers.json'),'utf8'))
  rows.push(...prior.filter(d=>!/^b-(cast-\d+|timed|clock)\.webp$/.test(d.file)))
 }
 writeFileSync(resolve(report,'layers.json'),JSON.stringify(rows,null,2)+'\n')
 console.log(rows.length,'B layers',rows.reduce((n,r)=>n+r.bytes,0),'bytes')
}finally{await browser.close()}
