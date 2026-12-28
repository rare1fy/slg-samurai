// The current roster uses two tabs and recycled rows. Jobs are independent;
// the same character can appear at two sites, always under the same role ID.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {tapPx,pxScreen} from './touch-px.mjs'
import {buildings} from '../src/campaign.ts'
import {attendants} from '../src/wings.ts'
import {millHand,riceHand,riceHead} from '../src/workers.ts'
import {demonstration} from '../src/game.ts'
import {mainQuestCount} from '../src/land.ts'
import {estatePortraitSrc} from '../src/pxui/estate-portrait.ts'
const sources=[millHand,riceHead,riceHand,...Object.values(attendants),...buildings.map(b=>b.staff)]
const people=new Map()
for(const {role,fullName} of sources){
 const a=people.get(role)||[]
 assert(a.every(n=>n===fullName))
 a.push(fullName);people.set(role,a)
}
// The current roster uses two tabs and recycled rows. Only clinic healer 114
// legitimately serves two non-simultaneous clinic posts (wing clinic + 药师寮);
// all 32 city district buildings must have distinct workers.
assert.equal(new Set(buildings.map(b=>b.staff.role)).size,buildings.length)
assert.deepEqual([...people].filter(([id,v])=>v.length>1).map(([id,v])=>[id,v.length]).sort(),[['114',2]])
assert.equal(new Set(sources.map(p=>p.fullName)).size,people.size)
const game=demonstration()
game.step=mainQuestCount;game.campaign.cleared=10
const out='.local/ui-full/play'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(s=>localStorage.setItem('akamatsu-story-v2',JSON.stringify({...s,saved:Date.now()})),game)
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&pxinspect=1',{timeout:120000})
 await pxScreen(page,'home_city')
 const hit=async key=>{await tapPx(page,key);await page.waitForTimeout(460)}
 await hit('home_tools')
 await pxScreen(page,'building_catalog')
 await hit('building_tab_2')
 await pxScreen(page,'building_roster')
 await page.screenshot({path:out+'/roster.png'})
 await hit('building_book_town')
 for(const [width,height] of [[390,844],[320,568]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(550)
  if(width===320){await hit('building_book_local');await hit('building_book_town')}
  const seen=new Set()
  for(let step=0;step<16;step++){
   const info=await page.evaluate(()=>{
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
     rows.push({name:label('name'),job:label('role'),site:label('site'),face:data('face')._get('src')})
    }
    return {rows,x:b.x+(r.x+r.w*.55)*s,y:b.y+(r.y+r.h*.93)*s,dy:r.h*.75*s}
   })
   for(const [j,r] of info.rows.entries()){
    const k=buildings.findIndex(b=>b.name===r.site&&b.staff.fullName===r.name)
    assert(k>=0,JSON.stringify(r))
    const person=buildings[k].staff
    assert.equal(r.job,person.job)
    const art=estatePortraitSrc(person.role,'building-'+(k+6))
    const expected=art.startsWith('file:')?'data:image/webp;base64,'+readFileSync(new URL(art),'base64'):art
    assert(r.face===expected,'Incorrect portrait at '+r.site+' '+person.fullName)
    seen.add(k)
   }
   if(step===0)await page.screenshot({path:out+'/roster-town-'+width+'.png'})
   if(seen.size===buildings.length)break
   await page.mouse.move(info.x,info.y);await page.mouse.down()
   await page.mouse.move(info.x,info.y-info.dy,{steps:5});await page.mouse.up()
   await page.waitForTimeout(170)
  }
  assert.equal(seen.size,buildings.length)
  console.log('PXUI roster PASS',width,seen.size,'town jobs',people.size,'unique people across',sources.length,'positions')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
