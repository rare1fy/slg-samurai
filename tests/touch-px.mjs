// Observe the same on-screen nodes that receive finger input. No direct game commands.
export async function touchPoint(page,key){
 const result=await page.waitForFunction(k=>{
  if(!window.PXUI)return
  const canvas=document.querySelector('#pxui'),b=canvas.getBoundingClientRect()
  for(const {sid,rect:r} of PXUI._ed.hits()){
   if(sid!==k&&PXUI.node(sid)._get('act')!==k)continue
   const x=r.x+r.w/2,y=r.y+r.h/2
   if(PXUI.hitTest(x,y)===sid)return {sid,x:b.x+x*2*b.width/canvas.width,y:b.y+y*2*b.height/canvas.height}
  }
 },key)
 return result.jsonValue()
}
export async function tapPx(page,key){
 const {x,y}=await touchPoint(page,key)
 await page.touchscreen.tap(x,y)
}
export const pxScreen=(page,name,on=true)=>page.waitForFunction(([k,on])=>!!window.PXUI&&PXUI.isShown(k)===on,[name,on])
