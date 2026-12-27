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
 if(id==='aya'){
  const state=name=>page.locator('#inspection[data-compare="'+name+'"]').waitFor()
  const tapMark=async selector=>{
   const rect=await layer.locator(selector).boundingBox()
   assert.ok(rect&&rect.width>0&&rect.height>0,selector)
   await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2)
  }
  await state('hold')
  await click(.5,.48)
  assert.equal(await layer.getAttribute('data-compare'),'hold')
  await page.mouse.move(...point(.5,.48))
  await page.mouse.down()
  try{await state('unwrap')}finally{await page.mouse.up()}
  await tapMark('.sasuke-hood')
  await state('match')
  await layer.locator('.sasuke-sheet').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)).then(()=>true))
  await tapMark('.sasuke-live [data-trait=scar]')
  assert.equal(await layer.getAttribute('data-progress'),'0%','only the portrait should accept matches')
  await tapMark('.sasuke-sketch [data-trait=scar]')
  await tapMark('.sasuke-sketch [data-trait=scar]')
  assert.equal(await layer.getAttribute('data-progress'),'50%')
  assert.equal(await layer.locator('[data-trait=scar][data-ok]').count(),2)
  await tapMark('.sasuke-sketch [data-trait=seam]')
  assert.equal(await layer.locator('[data-trait][data-ok]').count(),4)
 }else if(id==='scroll'){
  await slide(.49,.71,.49,.265)
  await page.waitForTimeout(600)
  await click(.5,.672)
 }else if(id==='dust'){
  for(const y of [.414,.468,.514])await slide(.526,y,.812,y)
 }else if(id==='wolf'){
  const face=[.51,.245]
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
  assert.fail('Unexpected inspection: '+id)
 }
 await layer.waitFor({state:'detached'})
}
