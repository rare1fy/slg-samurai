import assert from 'node:assert/strict'

export async function washMud(page){
 const wash=page.locator('#inspection[data-kind=wash]')
 await wash.waitFor()
 const box=await wash.locator('canvas').boundingBox()
 assert.ok(box)
 // Work from the shoulders down to the shins. Wait for rendered frames so
 // a slow software renderer still gets the same time over each stain.
 const move=(x,y)=>page.mouse.move(box.x+x*box.width,box.y+y*box.height)
 const spray=()=>page.evaluate(()=>new Promise(resolve=>{
  let last,elapsed=0
  requestAnimationFrame(function tick(t){
   const layer=document.querySelector('#inspection[data-kind=wash]')
   if(!layer||layer.dataset.done){resolve(true);return}
   if(last!==undefined)elapsed+=Math.min(100,t-last)
   if(elapsed>=350){resolve(false);return}
   last=t
   requestAnimationFrame(tick)
  })
 }))
 const path=[[.42,.37],[.64,.38],[.32,.38],[.43,.57],[.53,.61],[.57,.70],[.39,.70]]
 await move(...path[0])
 await page.mouse.down()
 let clean=false
 try{
  for(const [x,y] of path){
   await move(x,y)
   if(await spray()){clean=true;break}
  }
 }finally{await page.mouse.up()}
 assert.ok(clean,'a complete sweep over the mud should clean the prisoner')
 await wash.waitFor({state:'detached'})
}

export async function inspectObject(page,id){
 if(id==='wash')return washMud(page)
 const layer=page.locator('#inspection[data-kind="'+id+'"]')
 await layer.waitFor()
 if(id==='range')return layer.waitFor({state:'detached'})
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
 const r=await layer.boundingBox()
 const point=(x,y)=>[r.x+x*r.width,r.y+y*r.height]
 const click=(x,y)=>page.mouse.click(...point(x,y))
 const slide=async (x,y,u,v)=>{
  await page.mouse.move(...point(x,y))
  await page.mouse.down()
  await page.mouse.move(...point(u,v),{steps:4})
  await page.mouse.up()
 }
 if(id==='aya'||id==='wolf'){
  const face=id==='aya'?[.44,.39]:[.51,.245]
  await click(...face)
  await click(...face)
  assert.equal(await layer.getAttribute('data-progress'),'50%')
  await click(.2,.48)
 }else if(id==='marks'){
  await slide(.68,.3,.26,.3)
  assert.equal(await layer.getAttribute('data-progress'),'0%')
  await slide(.7,.65,.33,.65)
 }else if(id==='prints'){
  await slide(.2,.67,.5,.81)
  assert.equal(await layer.getAttribute('data-progress'),'0%')
  for(const x of [.2,.5,.8]){
   await slide(x,.67,.5,.33)
   if(await layer.count()===0||await layer.getAttribute('data-done'))break
   assert.match(await layer.locator('p').textContent(),/不同/)
  }
 }else{
  assert.ok(['left','right'].includes(id))
  const x=id==='left'?.8:.2
  await slide(x,.52,1-x,.52)
 }
 await layer.waitFor({state:'detached'})
}
