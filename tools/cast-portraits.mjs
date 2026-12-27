// Pack the supplied RGBA sheets into the runtime outlets, retaining transparent
// gutters and aspect ratios. No painted elements or character logic in the packer.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs'
import {dirname} from 'node:path'
import assert from 'node:assert/strict'
const sheets=[
 ['f',['lord-inquiry','elder-alarmed',147,'lord-command','elder-pleased','soji-report'],[0,508,1009,1536],[0,511,1024]],
 ['a',[170,153,149,142,143,145],[0,507,1020,1536],[0,505,1024]],
 ['b',[137,135,158,173,133,172],[0,509,1022,1536],[0,507,1024]],
 ['e',[152,168,130,165],[0,627,1254],[0,632,1254]],
 ['c',[142,149],[0,690,1254],[0,1254]],
 ['d',['genji-angry','genji-defiant','hunter-wounded','aya-smile','aya-alarm','ine-rally'],[0,512,1024,1536],[0,510,1024]],
]
const before=process.env.CAST_BACKUP
const base='art/edo-cast/',hero={142:4,149:5}
function emit(name,data){
 if(before&&existsSync(name)&&!existsSync(before+'/'+name)){
  mkdirSync(dirname(before+'/'+name),{recursive:true})
  copyFileSync(name,before+'/'+name)
 }
 mkdirSync(dirname(name),{recursive:true})
 writeFileSync(name,Buffer.from(data,'base64'))
}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 if(process.argv.length===2||process.argv.includes('128')){
  const sheet='data:image/png;base64,'+readFileSync(base+'portraits/raider-128.png').toString('base64')
  const avatar=await page.evaluate(async src=>{
   const im=new Image();im.src=src;await im.decode()
   if(im.width!==im.height)throw Error('Commander portrait should be square')
   const c=document.createElement('canvas');c.width=c.height=224
   const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,224,224)
   return c.toDataURL('image/webp',.94).split(',')[1]
  },sheet)
  emit('ui/assets/raider-128.webp',avatar)
 }
 for(const [name,ids,cols,rows] of sheets){
  if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
  const src='data:image/png;base64,'+readFileSync(base+'portraits/cast-'+name+'.png').toString('base64')
  const full=name==='c'
  const tiles=await page.evaluate(async ({src,cols,rows,full})=>{
   const img=new Image()
   img.src=src;await img.decode()
   if(img.width!==cols.at(-1)||img.height!==rows.at(-1))throw Error('Check the sheet guides')
   const sheet=document.createElement('canvas')
   sheet.width=img.width;sheet.height=img.height
   const g=sheet.getContext('2d',{willReadFrequently:true})
   g.drawImage(img,0,0)
   const tiles=[]
   for(const [j,y] of rows.slice(0,-1).entries())for(const [i,x] of cols.slice(0,-1).entries()){
    const w=cols[i+1]-x,h=rows[j+1]-y
    const data=g.getImageData(x,y,w,h).data
    let t=h,b=-1,l=w,r=-1
    for(let k=0;k<w*h;k++){
     if(data[k*4+3]<=16)continue
     t=Math.min(t,Math.floor(k/w));b=Math.max(b,Math.floor(k/w))
     l=Math.min(l,k%w);r=Math.max(r,k%w)
    }
    if(t<1||l<1||r>=w-1||b>=h-1||t>=b||l>=r)throw Error('Missing gutter at '+[i,j,l,t,r,b])
    const sw=r-l+1,sh=b-t+1
    function pack(width,height,gutter,quality){
     const cv=document.createElement('canvas')
     cv.width=width;cv.height=height
     const ctx=cv.getContext('2d')
     const s=Math.min((width-2*gutter)/sw,(height-2*gutter)/sh)
     const dw=Math.round(sw*s),dh=Math.round(sh*s)
     ctx.imageSmoothingQuality='high'
     ctx.drawImage(img,x+l,y+t,sw,sh,Math.floor((width-dw)/2),height-gutter-dh,dw,dh)
     return cv.toDataURL('image/webp',quality).split(',')[1]
    }
    const width=Math.round(416*sw/sh)+8
    tiles.push({width,art:full?pack(560,840,8,.93):pack(width,424,4,.93),avatar:!full&&pack(256,256,3,.93)})
   }
   return tiles
  },{src,cols,rows,full})
  assert.equal(tiles.length,ids.length)
  for(const [i,id] of ids.entries()){
   const {art,avatar}=tiles[i]
   if(typeof id==='string'){emit(base+'expressions/'+id+'.webp',art);continue}
   if(id===152||id===168){emit('ui/assets/ceremony-'+id+'.webp',art);continue}
   const folder=full?'full':'busts',part=full?'full':'bust'
   emit(base+folder+'/'+id+'.webp',art)
   if(hero[id]!=null)emit('ui/assets/hero-'+part+'-'+hero[id]+'.webp',art)
   if(full)continue
   if(existsSync('ui/assets/agent-'+id+'.webp'))emit('ui/assets/agent-'+id+'.webp',art)
   if(id===170)emit('ui/assets/ceremony-aya.webp',art)
   if(existsSync(base+'avatars/'+id+'.webp'))emit(base+'avatars/'+id+'.webp',avatar)
   if(id===130)emit('ui/assets/ceremony-aid.webp',avatar)
   if(hero[id]!=null)emit('ui/assets/hero-face-'+hero[id]+'.webp',avatar)
  }
  console.log(name,ids)
 }
}finally{await browser.close()}
