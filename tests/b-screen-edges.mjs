// Instrument the production PXUI paint pass. Unit rectangles alone miss zoomed
// text, nine-slice padding, scrolled lists, animated hands and per-glyph fitting.
// SAMURAI_HTML=dist/index.html node tests/b-screen-edges.mjs [--fit]
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const applyFit=process.argv.includes('--fit')
const root=process.env.EDGE_CAPTURE||'.local/quality/edges'
const html=process.env.SAMURAI_HTML||(existsSync('dist/index.html')&&!applyFit?'dist/index.html':'.local/quality/game/index.html')
const layout=JSON.parse(readFileSync('ui/layout.json','utf8'))
if(applyFit){
 const {apply}=await import('../tools/b-fit-detail.mjs')
 apply(layout)
 const one=structuredClone(layout)
 apply(layout)
 assert.deepEqual(one,layout)
}
const sizes=[[320,568],[390,844],[412,732],[360,600],[393,852,47,34],[375,612]]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--allow-file-access-from-files','--mute-audio']})
mkdirSync(root,{recursive:true})
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const results=[]
try{
 await page.goto(pathToFileURL(html).href+'?intro=off&pxinspect=1&state=city',{timeout:90000})
 await page.waitForFunction(()=>window.PXUI?.screens().length&&window.samuraiInspect&&window.PXUI.metrics.cw>0,null,{timeout:60000})
 if(applyFit){
  const source="import {gestureRenderer} from './src/guide-art.ts'; PXUI.platform.drawSprite=gestureRenderer(PXUI.platform.canvas)"
  const js=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
  await page.addScriptTag({content:js.outputFiles[0].text})
 }
 await page.evaluate(async doc=>{
  const ui=window.PXUI
  if(doc)ui.setLayout(doc)
  await ui.setState('city')
  const load=ui.platform.loadImage
  const alpha=new Map(),canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ui.platform.loadImage=async src=>{
   const img=await load(src)
   ctx.clearRect(0,0,64,64)
   ctx.drawImage(img,0,0,64,64)
   const px=ctx.getImageData(0,0,64,64).data
   alpha.set(src,Uint8Array.from({length:4096},(_,i)=>px[4*i+3]))
   return img
  }
  window.sourceAlpha=alpha
  // Warm all node images before measuring. The renderer's upload queue is
  // flushed by render(), not by waiting for DOM image decode alone.
  ui.only(ui.screens())
  ui.render()
  ui.only('home_profile')
 },applyFit?layout:null)
 await page.waitForFunction(()=>[...PXUI._st.img.values()].every(img=>img.w||img.err))
 await page.evaluate(async()=>{
  const ui=window.PXUI
  ui.render()
  const alpha=new WeakMap()
  // An image rectangle alone cannot tell a transparent flourish from an opaque
  // overlay. Keep a low-resolution opacity map of each loaded atlas source.
  for(const [src,entry] of ui._st.img){
   if(!entry.region)continue
   if(!window.sourceAlpha.has(src))await ui.platform.loadImage(src)
   alpha.set(entry.region,window.sourceAlpha.get(src))
  }
  window.atlasAlpha=alpha
 })
 for(const [width,height,top=0,bottom=0] of sizes){
  await page.setViewportSize({width,height})
  await page.evaluate(([top,bottom])=>{
   const main=document.querySelector('main')
   main.style.setProperty('--sat',top+'px')
   main.style.setProperty('--sab',bottom+'px')
   window.dispatchEvent(new Event('resize'))
  },[top,bottom])
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const out=await page.evaluate(async()=>{
   const ui=window.PXUI,st=ui._st,R=ui.renderer,screens=[]
   const original=R.quad
   const captures=new Map()
   const intersect=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]
   const area=r=>Math.max(0,r[2]-r[0])*Math.max(0,r[3]-r[1])
   const inset=(r,n)=>[r[0]+n,r[1]+n,r[2]-n,r[3]-n]
   const coords=r=>r.map(v=>Math.round(v/ui.metrics.dpr*10)/10)
   const overlap=(a,b)=>area(intersect(a,b))/Math.max(1,area(a))
   const escapes=(r,limit,tolerance=2)=>r[0]<limit[0]-tolerance||r[1]<limit[1]-tolerance||r[2]>limit[2]+tolerance||r[3]>limit[3]+tolerance
   R.quad=function(...args){
    const [tex,,,,,x,y,x2,y2,,opacity]=args
    const n=st.drawn.at(-1)
    if(n&&opacity>.1){
     if(!captures.has(n))captures.set(n,{glyphs:[],sprites:[]})
     const record=captures.get(n)
     const rect=[Math.min(x,x2),Math.min(y,y2),Math.max(x,x2),Math.max(y,y2)]
     if(tex.key.startsWith('smooth:'))record.glyphs.push({rect})
     else if(n.d.type==='image'&&tex.key.startsWith('img:')&&opacity>.7){
      const alpha=window.atlasAlpha.get(tex)
      const solid=g=>{
       if(!alpha)return true
       const col=Math.floor(((g[0]+g[2])/2-x)/(x2-x)*64)
       const row=Math.floor(((g[1]+g[3])/2-y)/(y2-y)*64)
       return alpha[row*64+col]>=190
      }
      record.sprites.push({r:R.clip?intersect(rect,R.clip):rect,solid,hand:n.d.src==='assets/hand.webp'})
     }
    }
    return original.apply(this,args)
   }
   try{
    for(const screen of ui.screens()){
     await ui.setState(screen)
     captures.clear()
     ui.render()
     const {cw,ch}=ui.metrics,root=ui._ed.screenRect(screen),k=ui.metrics.dpr
     const limit=[0,root.y*k,cw,Math.min((root.y+root.h)*k,ch)]
     const drawn=st.drawn.filter(n=>n.screen===screen)
     const hits=st.hits.filter(n=>n.screen===screen)
     const info={screen,nodes:drawn.length,controls:hits.length,texts:0,glyphs:0,issues:[],art:[],clipped:[],intentional:[]}
     screens.push(info)
     const eff=n=>({...n.d,...st.H.get(n.sid)?.ov})
     const ancestors=n=>{const a=[];while(n.parent){a.push(n.parent);n=n.parent}return a}
     const occ=[],words=[]
     const issue=(kind,n,r,other,amount)=>{
      const detail={kind,id:n.sid,box:coords(r),other,amount}
      // The chat viewport clips a message at the scroll edge. Disabled drills
      // substitute the same text on an opaque inactive face with no tap handler.
      const inactive=n.sid.match(/^(training_drills_lane_\d+)_go$/)?.[1]
      if(kind==='clip-text'&&other==='misc_chat_clip'&&/^misc_(sender|body)_\d+$/.test(n.sid))
       return info.intentional.push({...detail,reason:'scroll-edge'})
      if(inactive&&(other===inactive+'_inactive'||other===inactive+'_inactive_label')){
       const v=id=>st.H.get(id)?.vars?.v??eff(st.RN.get(id)).mock?.v
       if(v(n.sid)===v(inactive+'_inactive_label'))return info.intentional.push({...detail,reason:'disabled-face'})
      }
      info.issues.push(detail)
     }
     for(const [order,n] of drawn.entries()){
      const d=eff(n),r=n.dev,box=ui.rect(n.sid),parents=ancestors(n)
      const hidden=parents.some(p=>eff(p).opacity===0)||d.opacity===0
      if(!r||hidden)continue
      const isHit=hits.includes(n)
      const clip=parents.find(p=>eff(p).clip)
      if(isHit&&escapes(r,limit))issue('control',n,r)
      if(d.type==='image'&&escapes(r,limit))info.art.push({id:n.sid,box:coords(r),src:d.src?.slice(0,60)})
      if(clip&&(n.box.w>box.w+1||n.box.h>box.h+1))info.clipped.push([n.sid,clip.sid])
      if(isHit&&d.type==='button'&&!st.H.get(n.sid)?.disabled&&area(r)>0){
       const sample=[]
       for(const a of [.2,.5,.8])for(const b of [.2,.5,.8]){
        const id=ui.hitTest(box.x+box.w*a,box.y+box.h*b)
        if(id!==n.sid&&!ancestors(st.RN.get(id)||{}).includes(n))sample.push(id)
       }
       if(sample.length===9)issue('covered-button',n,r,sample[4])
      }
      const capture=captures.get(n)
      for(const sprite of capture?.sprites||[])occ.push({n,order,...sprite})
      if((d.fill||d.frame&&ui.layout.theme.frames[d.frame]?.fill!==false)&&area(r)>0&&(d.opacity??1)>.8)occ.push({n,order,r:inset(r,5)})
      if(!capture?.glyphs.length)continue
      info.texts++
      // PXUI first paints the outline in eight offsets, then the glyph itself.
      const style=ui.platform.textStyle(n.d)
      const outline=(d.outline||d.type==='button'&&d.outline===undefined)&&!style?.plain
      const glyphs=capture.glyphs.filter((g,i)=>!outline||i>=capture.glyphs.length*8/9)
      info.glyphs+=glyphs.length
      const ink=glyphs.map(({rect:[a,b,c,d]})=>[a+(c-a)*.09,b+(d-b)*.13,c-(c-a)*.09,d-(d-b)*.13])
      const bounds=[Math.min(...ink.map(g=>g[0])),Math.min(...ink.map(g=>g[1])),Math.max(...ink.map(g=>g[2])),Math.max(...ink.map(g=>g[3]))]
      if(escapes(bounds,limit))issue('text',n,bounds)
      if(clip&&escapes(bounds,clip.dev))issue('clip-text',n,bounds,clip.sid)
      if(d.type==='button'&&escapes(bounds,r,4))issue('button-label',n,bounds)
      words.push({n,order,bounds,ink})
     }
     for(const w of words){
      for(const next of words){
       if(next.order<=w.order||!area(intersect(w.bounds,next.bounds)))continue
       const clashes=w.ink.filter(g=>next.ink.some(b=>overlap(g,b)>.23||overlap(b,g)>.23)).length
       if(clashes)issue('text-overlap',w.n,w.bounds,next.n.sid,clashes)
      }
      for(const obj of occ){
       if(obj.order<=w.order||!area(intersect(w.bounds,obj.r)))continue
       const covered=w.ink.filter(g=>overlap(g,obj.r)>.64&&(!obj.solid||obj.solid(g))).length
       if(covered)issue(obj.hand?'gesture':obj.solid?'image':'layer',w.n,w.bounds,obj.n.sid,covered)
      }
     }
    }
   }finally{R.quad=original}
   const canvas=ui.platform.canvas.getBoundingClientRect()
   return {canvas:[canvas.width,canvas.height],metrics:ui.metrics,safe:ui.platform.safeArea(),screens}
  })
  assert.equal(out.screens.length,Object.keys(layout.screens).length)
  assert.ok(out.screens.every(s=>s.nodes>0),'Missing rendered screen at '+width+'×'+height)
  if(top||bottom)assert.ok(out.safe.top>0&&out.safe.bottom>0,'Safe-area override was not applied')
  const summary={width,height,canvas:out.canvas,logical:[out.metrics.W,out.metrics.H],safe:out.safe}
  for(const key of ['nodes','controls','texts','glyphs','issues','art','clipped','intentional'])summary[key]=out.screens.reduce((a,s)=>a+(s[key]?.length??s[key]),0)
  console.log(summary)
  results.push({...summary,screens:out.screens})
  writeFileSync(root+'/'+width+'.json',JSON.stringify(results.at(-1),null,1))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
const unique=new Map()
for(const result of results)for(const s of result.screens)for(const issue of s.issues){
 const key=[s.screen,issue.kind,issue.id,issue.other].join('|')
 if(!unique.has(key))unique.set(key,{screen:s.screen,...issue,widths:[]})
 unique.get(key).widths.push(result.width)
}
writeFileSync(root+'/issues.json',JSON.stringify([...unique.values()],null,1))
writeFileSync(root+'/summary.json',JSON.stringify({
 source:html,fitPreview:applyFit,screens:Object.keys(layout.screens).length,
 cases:results.reduce((sum,r)=>sum+r.screens.length,0),
 views:results.map(({screens,...view})=>view),
 uniqueFindings:unique.size,
},null,2))
console.log('Unique findings',unique.size)
assert.equal(unique.size,0,'Review '+root+'/issues.json')
