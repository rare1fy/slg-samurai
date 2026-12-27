// Same seal for the capture net and mounted archery. Only the fair can pause.
const node=(id,type,x,y,w,h,props)=>({id:'chase_'+id,type,x,y,w,h,...props})
const box=(id,x,y,w,h,children,props)=>node(id,'group',x,y,w,h,{children,...props})
const art=(id,file,x,y,w,h=w,props)=>node(id,'image',x,y,w,h,{src:'assets/'+file,...props})
const label=(id,v,x,y,w,h,props)=>node(id,'text',x,y,w,h,{
 text:'{v}',mock:{v},fontSize:12,align:'center',valign:'center',color:'#fff5db',...props
})
const strip=(id,x,y,w,h,children,props)=>box(id,x,y,w,h,[
 box(id+'_ink',0,0,w,h,[],{frame:'brush_ink'}),...children
],props)
const grid=7,diameter=102
export const screens={fair_chase:{
 attach:'column',visible:false,z:88,children:[
  strip('clock',0,19,138,45,[
   art('sand','clock.webp',10,5,35),
   label('timer','00:30',40,0,83,45,{fontSize:24})
  ],{ax:'center'}),
  strip('score',9,19,91,45,[label('count','擒获 0',4,0,83,45,{scale:1.25})],{ax:'right'}),
  strip('pause',9,19,76,45,[label('pause_label','暂停',0,0,76,45,{scale:1.25})],
    {pe:true,act:'pause',visible:false}),
  label('outcome','擒获',0,-133,250,53,{ax:'center',ay:'center',fontSize:36,outline:'#391612',visible:false}),
  box('controls',0,34,196,152,[
   strip('instruction',10,0,176,42,[
    label('hint','靠近逃犯时撒网',0,0,176,42,{scale:1.25})
   ]),
   box('throw',47,50,diameter,diameter,[
    art('seal','seal-red.webp',4,4,94),
    art('net','chase-net.png',11,10,80),
    art('bow','chase-bow.png',11,11,80,80,{visible:false}),
   ],{pe:true,act:'throw'}),
   box('rim',47,50,diameter,diameter,[
    art('frames','chase-ring.png',-diameter*(grid-1),-diameter*(grid-1),grid*diameter)
   ],{clip:true}),
   art('hand','hand.webp',114,114,71,71,{visible:false})
  ],{ax:'center',ay:'bottom'})
 ]
}}

// Single-colour crests and a circular cooldown. Export with node tools/pxui/chase.mjs --export-chase.
// The atlas is played by moving one pxui image under a clip with no per-frame rasterisation.
if(process.argv.includes('--export-chase')){
 const {writeFileSync}=await import('node:fs')
 const {chromium}=await import('playwright-core')
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage()
  const textures=await page.evaluate(grid=>{
   const tile=144
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   const crest=draw=>{
    canvas.width=canvas.height=200
    ctx.scale(2,2)
    ctx.strokeStyle=ctx.fillStyle='#ffecb9'
    ctx.lineCap=ctx.lineJoin='round'
    draw((path,width)=>{
     const p=new Path2D(path)
     if(width){ctx.lineWidth=width;ctx.stroke(p)}else ctx.fill(p)
    })
    return canvas.toDataURL()
   }
   const net=crest(path=>{
    // Raised centre knot, a diamond weave and five sinkers on the curved hem.
    path('M43 12 L57 12 L53 22 L47 22 Z')
    path('M43 22H57',5)
    const canopy='M50 22 Q38 43 10 59 Q50 76 90 59 Q62 43 50 22 Z'
    ctx.save()
    ctx.clip(new Path2D(canopy))
    for(let i=-3;i<=3;i++){
     const x=i*23
     path('M'+(x+10)+' 83 l65 -65 M'+(90-x)+' 83 l-65 -65',4)
    }
    ctx.restore()
    path(canopy,5)
    for(const [x,y] of [[12,68],[30,74],[50,76],[70,74],[88,68]]){
     path('M'+x+' '+y+'v-8',4)
     ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill()
    }
   })
   const bow=crest(path=>{
    // The arrow passes through the grip. A fine string holds both curved limbs.
    path('M14 23 L27 73 L77 86',3.5)
    path('M14 23 C30 33 42 9 63 37 C91 58 67 70 77 86',7)
    path('M17 83 L78 22',5)
    path('M88 12 L80 39 L73 27 L61 20 Z M28 68 L26 56 L11 71 L13 84 L26 87 L42 71 L31 70 Z')
   })
   canvas.width=canvas.height=tile*grid
   for(let i=0;i<grid*grid;i++){
    const x=(i%grid+.5)*tile,y=(Math.floor(i/grid)+.5)*tile
    const draw=(to,color,width)=>{
     ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width
     ctx.arc(x,y,tile*.462,-Math.PI/2,Math.PI*(to*2-.5));ctx.stroke()
    }
    draw(1,'#432619',10)
    draw(1,'#73503b',7)
    draw(i/(grid*grid-1),'#ffcd60',7)
    draw(i/(grid*grid-1),'#fff2ae',2)
   }
   return {net,bow,ring:canvas.toDataURL()}
  },grid)
  for(const [name,data] of Object.entries(textures)){
   writeFileSync(new URL('../../ui/assets/chase-'+name+'.png',import.meta.url),Buffer.from(data.split(',')[1],'base64'))
  }
 }finally{await browser.close()}
}
