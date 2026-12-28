// End-to-end roster, PXUI portrait completeness, and 3D character visual
// differentiation test (replaces the obsolete #sheet DOM test without weakening coverage).
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import * as T from 'three'
import {createCharacter} from '../art/edo-cast/character.js'
import {ids,roster} from '../art/edo-cast/roster.js'
import {createRoster,heroes} from '../src/battle/combat.ts'
import {buildings} from '../src/campaign.ts'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {estatePortraitSrc} from '../src/pxui/estate-portrait.ts'
import {autoSlot,battleSlot} from '../src/saves.ts'
import {attendants,wingIds,wingNames} from '../src/wings.ts'
import {appointment,millHand,riceHand,riceHead} from '../src/workers.ts'
import {pxScreen,tapPx} from './touch-px.mjs'

const url=pathToFileURL(process.cwd()+'/dist/index.html').href+'?intro=off&pxinspect=1'
const folder=process.argv.includes('--capture')?'art/play':'.local/roster'
const sizes=[{width:390,height:844},{width:320,height:568}]

// 1) Roster binding audit: distinguish legitimate dual-post (114 clinic healer)
// from mis-reused city clones (formerly 121 and 158).
const expected=[millHand,riceHead,riceHand,...Object.values(attendants),...buildings.map(b=>b.staff)]
const byRole=new Map()
for(const p of expected){
 const list=byRole.get(p.role)||[]
 assert(list.every(x=>x.fullName===p.fullName),'role ID '+p.role+' mapped to conflicting names')
 list.push(p)
 byRole.set(p.role,list)
}
// Every city district building (32/32) must have a unique worker — zero same-map clones.
assert.equal(new Set(buildings.map(b=>b.staff.role)).size,buildings.length,'duplicate worker on city map')
assert.equal(new Set(expected.map(a=>a.fullName)).size,38,'expected 38 unique people across 39 posts')
assert.equal(byRole.size,38,'expected 38 unique role IDs across 39 posts')
// Only 114 (茶谷千草) legitimately holds two clinic roles that never appear simultaneously.
const dualPosts=[...byRole].filter(([,v])=>v.length>1).map(([id,v])=>[id,v.length]).sort()
assert.deepEqual(dualPosts,[['114',2]],'unexpected multi-post reuse: '+JSON.stringify(dualPosts))
assert.equal(attendants.clinic.role,'114')
assert.equal(buildings[27].staff.role,'114')
// Verify fixed formerly-cloned city posts.
assert.equal(buildings[28].staff.role,'121','御马牧 must stay 鞍马茜 (121)')
assert.equal(buildings[29].staff.role,'161','河畔牧场 must be 马场松 (161), not cloned 121')
assert.equal(buildings[6].staff.role,'158','西门 must stay 高垣志乃 (158)')
assert.equal(buildings[31].staff.role,'151','番所 must be 三桥绢 (151), not cloned 158')

// 2) Structural 3D geometry differentiation check (proves distinct head/headdress/coat
// silhouettes rather than color swaps or renames).
function meshSignature(id){
 const {nodes}=createCharacter(id)
 const summary=name=>{
  const m=nodes[name]
  if(!m?.geometry)return {v:0,bb:[0,0,0]}
  m.geometry.computeBoundingBox()
  const s=m.geometry.boundingBox.getSize(new T.Vector3())
  return {
   v:m.geometry.attributes.position.count,
   bb:[Math.round(s.x*1000),Math.round(s.y*1000),Math.round(s.z*1000)]
  }
 }
 return {
  head:summary('Head'),
  headdress:summary('Headdress'),
  garment:summary('Garment'),
  face:summary('FaceSculpt'),
 }
}
const diffPairs=[
 ['141','139','景久 vs 源藏'],['141','138','景久 vs 重信'],['141','132','景久 vs 千代'],
 ['170','158','绫 vs 志乃'],['140','114','风间铃 vs 茶谷千草'],['144','136','米仓初 vs 汤浅藤'],
 ['150','154','门胁九郎 vs 船越重藏'],['152','163','城户守纲 vs 驹井清隆'],['152','176','城户守纲 vs 鬼头内膳'],
 ['168','171','真壁半藏 vs 黑田佐助'],['148','156','酒井宗平 vs 川合宗兵卫'],['148','115','酒井宗平 vs 小田宗八'],
 ['126','175','堀田弥五郎 vs 锻冶铁之助'],['126','159','堀田弥五郎 vs 赤井留吉'],
 ['121','161','鞍马茜 vs 马场松'],['139','167','大场源藏 vs 堤兼光'],['127','155','林仁吉 vs 川岛八郎'],
 ['151','166','三桥绢 vs 望月源十郎'],['164','174','野村鹤 vs 筒井枫']
]
for(const [a,b,label] of diffPairs){
 const sa=meshSignature(a),sb=meshSignature(b)
 const sameHeaddress=sa.headdress.v===sb.headdress.v&&sa.headdress.bb.every((v,i)=>v===sb.headdress.bb[i])
 const sameGarment=sa.garment.v===sb.garment.v&&sa.garment.bb.every((v,i)=>v===sb.garment.bb[i])
 const sameFace=sa.face.v===sb.face.v&&sa.face.bb.every((v,i)=>v===sb.face.bb[i])
 assert.ok(!(sameHeaddress&&sameGarment&&sameFace),'3D geometry not differentiated for '+label)
}
// Protagonists & high-frequency cast must all carry bespoke sculpted profiles.
for(const id of ['141','139','132','138','170','149','142','135','147','140','144','136','114','150','151','152','158','168','174','176','126','175','148','156','115','154','163','166','161','167','169']){
 assert.ok(roster.get(id)?.profile,'missing bespoke likeness profile on '+id)
}

mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']})
try{
 // 3) Real-browser WebGL silhouette + pixel differentiation check on key lookalike pairs.
 {
  const probe=await build({bundle:true,format:'iife',write:false,logLevel:'error',
   stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
    import * as T from 'three'
    import {Person} from './src/engine/people.ts'
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
    renderer.setSize(160,160,false)
    const scene=new T.Scene()
    const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
    ctx.canvas.width=160;ctx.canvas.height=160
    window.renderPixels=(id)=>{
     const p=new Person(scene,id)
     if(p.spear)p.spear.visible=false
     p.pose(0,0,.24,2.12)
     p.root.updateMatrixWorld(true)
     const target=p.head.getWorldPosition(new T.Vector3())
     target.y+=.03
     const cam=new T.OrthographicCamera(-.42,.42,.42,-.42,.01,30)
     cam.position.copy(target).add(new T.Vector3(0,.22,5))
     cam.lookAt(target)
     renderer.render(scene,cam)
     ctx.clearRect(0,0,160,160)
     ctx.drawImage(renderer.domElement,0,0)
     const data=Array.from(ctx.getImageData(0,0,160,160).data)
     scene.remove(p.root)
     return data
    }
   `}})
  const renderPage=await browser.newPage({viewport:{width:240,height:240}})
  await renderPage.setContent('<!doctype html><meta charset=utf-8>')
  await renderPage.addScriptTag({content:probe.outputFiles[0].text})
  const cache=new Map()
  const pixels=async id=>{
   if(!cache.has(id))cache.set(id,await renderPage.evaluate(k=>window.renderPixels(k),id))
   return cache.get(id)
  }
  for(const [a,b,label] of diffPairs){
   const pa=await pixels(a),pb=await pixels(b)
   let union=0,silDiff=0,rgbDiff=0
   for(let i=0;i<pa.length;i+=4){
    const oa=pa[i+3]>32,ob=pb[i+3]>32
    if(oa||ob){
     union++
     if(oa!==ob)silDiff++
     else if(Math.abs(pa[i]-pb[i])+Math.abs(pa[i+1]-pb[i+1])+Math.abs(pa[i+2]-pb[i+2])>36)rgbDiff++
    }
   }
   const silRatio=silDiff/Math.max(1,union),totalRatio=(silDiff+rgbDiff)/Math.max(1,union)
   assert.ok(silRatio>=0.045,'3D rendered silhouette too similar for '+label+' (sil='+silRatio.toFixed(3)+')')
   assert.ok(totalRatio>=0.18,'3D rendered appearance too similar for '+label+' (diff='+totalRatio.toFixed(3)+')')
  }
  await renderPage.close()
  console.log('Verified 3D structural + rendered silhouette differentiation across',diffPairs.length,'key pairs.')
 }

 // 4) Real PXUI building_roster + assignment/recall + hero standing portraits (390x844 & 320x568).
 const page=await browser.newPage({viewport:sizes[0],deviceScaleFactor:2,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(60000)
 const snap=name=>page.screenshot({path:folder+'/'+name+'.png',animations:'disabled'})
 const state=demonstration(),c=state.campaign
 state.step=mainQuestCount
 if(state.trial)state.trial.done=true
 c.cleared=11;c.opened=11
 c.party=[-6,29]
 c.fixed=[0,3,15]
 c.workers=[0,3]
 for(const i of c.fixed)c.levels[i]=1
 state.artisans=1
 const team=createRoster()
 team.experience=5000
 team.recruits=[true,true,true,true,true,true]
 await page.addInitScript(({data,rosterData,k,b})=>{
  localStorage.setItem(k,JSON.stringify({...data,saved:Date.now()}))
  localStorage.setItem(b,JSON.stringify(rosterData))
 },{data:state,rosterData:team,k:autoSlot(false),b:battleSlot(false)})
 await page.goto(url,{timeout:120000})
 await pxScreen(page,'home_city')
 assert.equal(await page.locator('#sheet').count(),0,'obsolete #sheet DOM must not exist')

 const openRoster=async()=>{
  await tapPx(page,'home_tools')
  await pxScreen(page,'building_catalog')
  await tapPx(page,'building_tab_2')
  await pxScreen(page,'building_roster')
  await page.waitForTimeout(250)
 }
 const readVisibleRosterRows=()=>page.evaluate(()=>{
  const u=PXUI,el=document.querySelector('#pxui'),b=el.getBoundingClientRect()
  const r=u.rect('building_book_pages'),s=2*b.width/el.width
  const rows=[]
  for(let i=0;i<11;i++){
   const id='building_worker_'+i,n=u.node(id)
   if(!n.visible)continue
   const p=u.rect(id)
   if(!p||p.y+p.h<r.y||p.y>r.y+r.h)continue
   const data=k=>u.node(id+'_'+k)
   const label=k=>Object.values(data(k).vars)[0]
   rows.push({
    id,act:n._get('act')||'',
    name:label('name'),job:label('role'),site:label('site'),status:label('status'),
    face:data('face')._get('src'),
    fits:p.w>0&&p.h>0&&p.x>=r.x-1&&p.x+p.w<=r.x+r.w+1
   })
  }
  return {rows,missing:u.missingGlyphs,x:b.x+(r.x+r.w*.55)*s,y:b.y+(r.y+r.h*.88)*s,dy:r.h*.72*s}
 })
 const scrollBook=async info=>{
  await page.mouse.move(info.x,info.y);await page.mouse.down()
  await page.mouse.move(info.x,info.y-info.dy,{steps:5});await page.mouse.up()
  await page.waitForTimeout(160)
 }
 const resolvePortrait=src=>src.startsWith('file:')?'data:image/webp;base64,'+readFileSync(new URL(src),'base64'):src

 await openRoster()
 const localExpected=[
  {site:'制材所',person:millHand},{site:'稻田',person:riceHead},{site:'稻田',person:riceHand},
  ...wingIds.map(k=>({site:wingNames[k],person:attendants[k]}))
 ]
 for(const size of sizes){
  await page.setViewportSize(size)
  await page.waitForTimeout(320)
  // Local tab (城内与四馆: 7 entries)
  await tapPx(page,'building_book_local')
  await page.waitForTimeout(220)
  const localSeen=new Set()
  for(let step=0;step<6;step++){
   const info=await readVisibleRosterRows()
   assert.deepEqual(info.missing,[],'missing glyphs in local roster at '+size.width)
   for(const r of info.rows){
    assert(r.fits,'clipped local roster row at '+size.width+': '+JSON.stringify(r))
    const idx=localExpected.findIndex(e=>e.site===r.site&&e.person.fullName===r.name&&e.person.job===r.job)
    assert(idx>=0,'unexpected local row: '+JSON.stringify(r))
    const expectedFace=resolvePortrait(estatePortraitSrc(localExpected[idx].person.role,'ronin'))
    assert.equal(r.face,expectedFace,'portrait mismatch at '+r.site+' '+r.name)
    localSeen.add(idx)
   }
   if(localSeen.size===localExpected.length)break
   await scrollBook(info)
  }
  assert.equal(localSeen.size,localExpected.length,'missing local roster entries at '+size.width)

  // Town tab (街区: all 32 unique district buildings)
  await tapPx(page,'building_book_town')
  await page.waitForTimeout(240)
  const townSeen=new Set()
  for(let step=0;step<18;step++){
   const info=await readVisibleRosterRows()
   assert.deepEqual(info.missing,[],'missing glyphs in town roster at '+size.width)
   for(const r of info.rows){
    assert(r.fits,'clipped town roster row at '+size.width+': '+JSON.stringify(r))
    const k=buildings.findIndex(b=>b.name===r.site&&b.staff.fullName===r.name)
    assert(k>=0,'unexpected town row: '+JSON.stringify(r))
    assert.equal(r.job,buildings[k].staff.job)
    if(k===0||k===3)assert.equal(r.status,'在岗')
    if(k===15)assert.equal(r.status,'待安排')
    const expectedFace=resolvePortrait(estatePortraitSrc(buildings[k].staff.role,'building-'+(k+6)))
    assert.equal(r.face,expectedFace,'portrait mismatch at '+r.site+' '+r.name)
    townSeen.add(k)
   }
   if(size===sizes[0]&&step===0)await snap('workers')
   if(townSeen.size===buildings.length)break
   await scrollBook(info)
  }
  assert.equal(townSeen.size,buildings.length,'did not render all 32 town workers at '+size.width)
 }

 // Real PXUI assignment & recall persistence on buildings[15] (东制材所 · 107 木村源八)
 await page.setViewportSize(sizes[0])
 await page.waitForTimeout(260)
 await tapPx(page,'building_book_local')
 await page.waitForTimeout(180)
 await tapPx(page,'building_book_town')
 await page.waitForTimeout(200)
 const place=buildings[15]
 const findAndTapB15=async()=>{
  for(let step=0;step<16;step++){
   const info=await readVisibleRosterRows()
   const hit=info.rows.find(r=>r.act==='b-15')
   if(hit){
    await tapPx(page,hit.id)
    await pxScreen(page,'building_service')
    await page.waitForTimeout(220)
    return
   }
   await scrollBook(info)
  }
  throw new Error('Could not find b-15 row in PXUI town roster')
 }
 await findAndTapB15()
 for(const [op,status] of [['入驻','候选'],['召回','在岗']]){
  if(op==='召回'){
   await tapPx(page,'building_service_back')
   await pxScreen(page,'home_city')
   await openRoster()
   await tapPx(page,'building_book_town')
   await page.waitForTimeout(220)
   await findAndTapB15()
  }
  const svc=await page.evaluate(()=>({
   key:Object.values(PXUI.node('building_info_0_key').vars)[0],
   val:Object.values(PXUI.node('building_info_0_value').vars)[0],
   act:PXUI.node('building_service_go')._get('act')
  }))
  assert.equal(svc.key,status)
  assert.equal(svc.val,appointment(place.staff))
  assert.equal(svc.act,op+'-15')
  await tapPx(page,'building_service_go')
  await page.waitForTimeout(280)
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),autoSlot(false))
  assert.equal(saved.campaign.workers.includes(15),op==='入驻')
  assert.ok(saved.log[0].includes(place.staff.fullName))
 }
 await pxScreen(page,'home_city')
 console.log('38 unique workers across 39 posts (only 114 dual-clinic) verified in PXUI at 390x844 & 320x568; assign & recall saved.')

 // 5) Real PXUI hero_list + hero_attr standing/bust portrait completeness at 390x844 & 320x568
 await tapPx(page,'home_hero')
 await pxScreen(page,'hero_list')
 await page.waitForTimeout(250)
 for(const size of sizes){
  await page.setViewportSize(size)
  await page.waitForTimeout(280)
  const listFaces=await page.evaluate(()=>Array.from({length:6},(_,i)=>({
   src:PXUI.node('hero_list_card_'+i+'_face')._get('src'),
   name:Object.values(PXUI.node('hero_list_card_'+i+'_status').vars)[0],
   rect:PXUI.rect('hero_list_card_'+i)
  })))
  assert.equal(new Set(listFaces.map(f=>f.src)).size,6,'hero_list must show 6 distinct faces')
  for(const [i,f] of listFaces.entries()){
   assert.equal(f.src,'assets/b-bust-cut-'+i+'.webp')
   assert(f.rect&&f.rect.w>0&&f.rect.h>0,'hero_list card '+i+' collapsed at '+size.width)
  }
  for(let i=0;i<heroes.length;i++){
   await tapPx(page,'hero_list_card_'+i)
   await pxScreen(page,'hero_attr')
   await page.waitForTimeout(220)
   const check=await page.evaluate(idx=>{
    const key=idx===3?'hero_attr_bust':'hero_attr_full'
    const other=idx===3?'hero_attr_full':'hero_attr_bust'
    const n=PXUI.node(key),r=PXUI.rect(key)
    const base=PXUI.rect('hero_attr_base'),head=PXUI.rect('hero_attr_top')
    return {
     name:Object.values(PXUI.node('hero_attr_name').vars)[0],
     src:n._get('src'),visible:n.visible,otherVisible:PXUI.node(other).visible,
     rect:r,baseTop:base.y,headBottom:head.y+head.h,
     missing:PXUI.missingGlyphs
    }
   },i)
   const castId=String(ids[heroes[i].role==='genji'?'gang':heroes[i].role])
   assert.equal(check.name,roster.get(castId).fullName)
   assert.equal(check.visible,true)
   assert.equal(check.otherVisible,false)
   assert.equal(check.src,i===3?'assets/hero-bust-3.webp':'assets/hero-full-'+i+'.webp')
   assert.deepEqual(check.missing,[])
   assert.ok(check.rect.w>200&&check.rect.h>240,'portrait too small for '+check.name)
   assert.ok(check.rect.y>=check.headBottom+10,'portrait clipped under header for '+check.name)
   assert.ok(check.rect.y+check.rect.h>=check.baseTop,'portrait floats disconnected above panel for '+check.name)
   if(size===sizes[0]&&i<=3)await snap(i===0?'hero-lord':'hero-'+i)
   await tapPx(page,'hero_attr_back')
   await pxScreen(page,'hero_list')
   await page.waitForTimeout(180)
  }
 }

 // 6) Verify battle drill standing portrait gallery (#battle .bt-training) for all 6 heroes at both viewports
 await page.setViewportSize(sizes[0])
 await page.waitForTimeout(220)
 await tapPx(page,'hero_list_card_0')
 await pxScreen(page,'hero_attr')
 await tapPx(page,'hero_attr_tab_1')
 await pxScreen(page,'hero_rank')
 await tapPx(page,'hero_rank_drill')
 await pxScreen(page,'road_deploy')
 await tapPx(page,'road_deploy_train')
 const gallery=page.locator('#battle .bt-training')
 await gallery.waitFor()
 assert.equal(await gallery.locator('[data-battle^="choose-"]').count(),6)
 for(const size of sizes){
  await page.setViewportSize(size)
  for(const [i,hero] of heroes.entries()){
   await gallery.locator('[data-battle="choose-'+i+'"]').tap()
   const portrait=gallery.locator('.bt-standing')
   await gallery.evaluate(async el=>{await Promise.all(Array.from(el.querySelectorAll('img'),img=>img.decode()))})
   const id=String(ids[hero.role==='genji'?'gang':hero.role])
   const name=roster.get(id).fullName
   assert((await gallery.locator('h3').textContent()).includes(name))
   assert.equal(await portrait.getAttribute('alt'),hero.name+'全身立绘')
   const src=await portrait.getAttribute('src')
   const expectedFile=id==='138'?'art/edo-cast/busts/138.webp':'art/edo-cast/full/'+id+'.webp'
   assert(src==='data:image/webp;base64,'+readFileSync(expectedFile).toString('base64'),'Unexpected portrait for '+name)
   const clipped=await gallery.evaluate(el=>{
    const rect=el.getBoundingClientRect()
    const nodes=Array.from(el.querySelectorAll('button,.bt-standing,.x-status,.x-body'))
    return nodes.filter(n=>{
     const b=n.getBoundingClientRect()
     return b.width===0||b.height===0||b.left<Math.max(0,rect.left)-1||b.right>Math.min(innerWidth,rect.right)+1||
      b.top<Math.max(0,rect.top)-1||b.bottom>Math.min(innerHeight,rect.bottom)+1||n.scrollWidth>n.clientWidth+1
    }).map(n=>n.dataset.battle||n.className)
   })
   assert.deepEqual(clipped,[],name+' at '+size.width+'px')
  }
 }
 await gallery.locator('[data-battle="back"]').tap()
 await pxScreen(page,'road_deploy')
 await tapPx(page,'road_deploy_exit')
 await pxScreen(page,'hero_rank')
 assert.deepEqual(errors,[])
 console.log('All six PXUI and battle-training portraits verified unclipped and grounded at 390x844 and 320x568.')
}finally{await browser.close()}
