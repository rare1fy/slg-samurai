// Inspect rendered pixels, not just the two layout rectangles. The font can
// have asymmetric bearings even when the layout centers coincide.
import {journey} from './journey.mjs'
import {pxScreen,tapPx} from './touch-px.mjs'
import assert from 'node:assert/strict'
const dest=process.env.B_MARKS||'.local/ui-full/marks'
const {page,browser,open,wait,errors}=await journey(process.env.NOTICE_GATE||'.local/qa-gate/final/done-56.json',dest)
try{
 await open()
 await pxScreen(page,'home_defense')
 await tapPx(page,'home_defense')
 await pxScreen(page,'mine_board')
 for(const [width,height] of [[390,844],[320,568],[412,732]]){
  await page.setViewportSize({width,height})
  await wait(650)
  const shot=await page.screenshot({path:dest+'/'+width+'.png'})
  const result=await page.evaluate(async data=>{
   const canvas=document.querySelector('#pxui'),b=canvas.getBoundingClientRect(),scale=2*b.width/canvas.width
   const image=new Image();image.src='data:image/png;base64,'+data;await image.decode()
   const target=document.createElement('canvas')
   target.width=image.width;target.height=image.height
   const ctx=target.getContext('2d');ctx.drawImage(image,0,0)
   function bounds(a){
    if(!a.length)throw Error('Badge missing')
    return [0,1].map(i=>{const v=a.map(p=>p[i]);return (Math.min(...v)+Math.max(...v))/2})
   }
   return [0,1,2,3].map(i=>{
    const d=PXUI.rect('mine_disc_'+i),m=PXUI.rect('mine_mark_'+i)
    const symbol=PXUI.node('mine_mark_'+i).vars.v
    const x=Math.round(b.x+(d.x+d.w/2)*scale),y=Math.round(b.y+(d.y+d.h/2)*scale)
    const pixels=ctx.getImageData(x-12,y-12,24,24).data
    const disc=[],white=[]
    for(let j=0;j<576;j++){
     const [r,g,bl]=pixels.slice(j*4,j*4+3),u=j%24,v=Math.floor(j/24)
     if(((r-g>50)||(g-r>7))&&g<150)disc.push([u,v])
     if(r>181&&g>163&&bl>144)white.push([u,v])
    }
    const [cx,cy]=bounds(disc)
    const [mx,my]=bounds(white.filter(([u,v])=>Math.hypot(u-cx,v-cy)<d.w*scale*.394))
    return {symbol,dx:mx-cx,dy:my-cy,aligned:d.x===m.x&&d.y===m.y&&d.w===m.w&&d.h===m.h}
   })
  },shot.toString('base64'))
  console.log(width,JSON.stringify(result))
  for(const m of result)assert(m.aligned&&Math.abs(m.dx)<=1&&Math.abs(m.dy)<=1,'Check '+width+' '+JSON.stringify(m))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
