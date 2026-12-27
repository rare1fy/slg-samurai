// Alpha-only matte for the travel brush. With a 420% mask height the
// visible interval at mid-stroke is 38.1%–61.9%, entirely opaque.
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const matte=await page.evaluate(()=>{
  const c=document.createElement('canvas'),w=c.width=896,h=c.height=w*4
  const ctx=c.getContext('2d'),pixels=ctx.createImageData(w,h)
  let seed=8143
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const table=Float32Array.from({length:1024},()=>rand()-.5)
  function wave(t){
   const i=Math.floor(t),f=t-i
   return table[i&1023]+(table[(i+1)&1023]-table[i&1023])*f*f*(3-2*f)
  }
  for(let x=0;x<w;x++){
   const u=x/w
   for(let side=0;side<2;side++){
    const pitch=side?u:1-u,phase=side*509
    const arc=phase+pitch
    const contour=.266+.082*pitch+.022*wave(arc*3)+.015*wave(arc*10)+.008*wave(arc*23)
    for(let y=0;y<h/2;y++){
     const v=y/h,depth=(v-contour)*2048
     let a=255
     if(depth<-79)a=0
     else if(depth<43){
      // Long parallel bristles, shorter dry breaks and a soft ink fringe.
      const f=(v-.074*pitch-.015*Math.cos(u*4+phase))*2048
      const texture=wave(f*.24+phase)+.6*wave(f*.78)+.35*wave((f+x*.2)*.18)
      const grit=wave(arc*84)*12+wave(arc*190)*4+(rand()-.5)*4
      const wet=depth+grit+texture*(depth<0?83:39)
      a=Math.round(Math.max(0,Math.min(1,wet*.18+.5))*255)
     }
     pixels.data[((side?h-1-y:y)*w+x)*4+3]=a
    }
   }
  }
  ctx.putImageData(pixels,0,0)
  return c.toDataURL('image/webp',.95).split(',')[1]
 })
 writeFileSync('src/passage-mask.webp',Buffer.from(matte,'base64'))
}finally{await browser.close()}
