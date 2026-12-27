// Export B's chapter and story layers at 2x. No frame grabs, dynamic portraits, numbers or
// dialogue are baked into the backgrounds. Run from the slg-samurai root.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const source=readFileSync('art/ui-review/directions.mjs','utf8')
const ornament=name=>source.match(new RegExp("const "+name+"='([^']+)'"))[1]
const clouds=ornament('clouds')
const parts=[
 ['sky',324,183,'<div class="ch-sky" style="z-index:0"></div>'],
 ['grove',324,183,'<div class="st-cartouche"><div class="st-cast" style="position:absolute;inset:0;border:0"></div></div>'],
 ['shade',324,85,'<div class="ch-image" style="position:absolute;bottom:0;width:100%"></div>'],
 ['title-shade',324,62,'<div class="st-cartouche"><div class="st-rollTitle" style="margin:0"></div></div>'],
 ['clouds',152,35,'<div class="ch-key">'+clouds+'<div style="width:40px"></div>'+clouds+'</div>'],
 ['clock',16,16,'<div class="ch-tick" style="inset:0;height:16px">'+ornament('timer')+'</div>'],
 ['tile-purple',54,54,'<div class="ch-items" style="padding-top:2px"><div></div></div>'],
 ['tile-green',54,54,'<div class="ch-items" style="padding-top:2px"><div hidden></div><div></div></div>'],
 ['dialog',412,142,'<div class="st-dialog" style="height:142px"></div>'],
 ['arrow',16,12,'<div class="st-dialog" style="inset:0;background:none;border:0;min-height:0;padding:0;box-shadow:none"></div>'],
 ['name',152,38,'<div class="st-badge st-name" style="inset:0;display:block;position:absolute;padding:0"></div>'],
 ['seal',56,82,'<span class="st-stamp">招贤</span>'],
 ['town',56,98,'<span class="st-stamp">赤松町</span>'],
 ['pledge',362,252,'<div class="st-aya" style="inset:0;background:none"><div style="inset:0"></div></div>'],
 ['gold',280,45,'<div style="background:#ad3521;padding:2px;width:100%;height:100%"><div style="height:100%;clip-path:var(--stamp);background:linear-gradient(104deg,#e9b660,#f2cc85)"></div></div>'],
 ['red',150,48,'<div class="ch-confirm" style="margin:0"></div>'],
 ['pine',150,48,'<div class="done"><div class="ch-confirm" style="margin:0"></div></div>'],
 ['marker',102,108,'<div class="st-marker" style="left:51px;top:81px"></div>'],
 ['tag',156,44,'<div class="st-banner" style="inset:0;width:100%;height:100%"></div>'],
 ['objective',106,56,'<div class="ch-tile" style="width:100%;height:100%"><div class="ch-art"></div><div class="ch-cast">'+[170,141,138].map(id=>'<img src="../edo-cast/busts/'+id+'.webp">').join('')+'</div><div class="ch-hour"></div></div>']
]
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await browser.newPage({viewport:{width:480,height:300},deviceScaleFactor:2})
 await p.goto(pathToFileURL('art/ui-review/render-directions.html').href)
 for(const file of ['posters','story','b-common','port-final'])await p.addStyleTag({url:pathToFileURL('art/ui-review/'+file+'.css').href})
 await p.addStyleTag({content:`
 html,body,.mock.m-b.screen,.st-wrap{background:transparent!important;overflow:visible;position:relative;inset:0;margin:0;padding:0;border:0;box-shadow:none}
 #part{isolation:isolate;position:relative;display:grid;place-items:center}
 #part>:not(.st-marker){width:100%}
 #part>.st-stamp{width:auto}
 #part .st-cartouche{position:absolute;inset:0;width:100%;margin:0;transform:none}
 #part .st-cartouche .st-cast{transform:none}
 #part .st-dialog:after{display:none}
 #part.arrow .st-dialog:after{display:block;inset:0}
 #part.arrow .st-dialog:before{display:none}
 #part .ch-items>[hidden]{display:none}
 #part .st-name{width:100%;height:100%;display:flex!important;align-items:center;justify-content:space-between;padding-inline:20px!important}
 `})
 mkdirSync('ui/assets',{recursive:true})
 for(const [id,w,h,html] of parts){
  await p.evaluate(async({id,w,h,html})=>{
   document.body.innerHTML='<div class="mock m-b screen"><div class="st-wrap"><div id="part" class="'+id+'" style="width:'+w+'px;height:'+h+'px">'+html+'</div></div></div>'
   await Promise.all(Array.from(document.images,im=>im.decode()))
   await document.fonts.ready
  },{id,w,h,html})
  const image=await p.locator('#part').screenshot({omitBackground:true})
  const packed=await p.evaluate(async png=>{
   const im=new Image();im.src='data:image/png;base64,'+png;await im.decode()
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height
   const ctx=c.getContext('2d');ctx.drawImage(im,0,0)
   const data=ctx.getImageData(0,0,c.width,c.height).data
   let visible=0
   for(let i=3;i<data.length;i+=4)if(data[i])visible++
   return {w:c.width,h:c.height,visible,src:c.toDataURL('image/webp',.97)}
  },image.toString('base64'))
  assert.equal(packed.w,w*2,id);assert.equal(packed.h,h*2,id);assert.ok(packed.visible>30,id)
  writeFileSync('ui/assets/b-mine-'+id+'.webp',Buffer.from(packed.src.split(',')[1],'base64'))
  console.log(id,packed.w,packed.h,Math.round(100*packed.visible/(packed.w*packed.h))+'%')
 }
}finally{await browser.close()}
