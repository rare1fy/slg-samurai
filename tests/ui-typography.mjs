// Exercise the production page over HTTP, with no external fonts or saved progress.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {once} from 'node:events'
const html=readFileSync(process.env.SAMURAI_HTML||'dist/index.html')
const output='.local/type-check/http'
mkdirSync(output,{recursive:true})
const files=['land','print','reading']
for(const font of files){
 const data=readFileSync('src/fonts/'+font+'.woff')
 assert.ok(html.includes(Buffer.from(data.toString('base64'))),font+' is not embedded')
}
const server=createServer((request,response)=>{
 if(request.url.startsWith('/index.html?')){
  response.writeHead(200,{'content-type':'text/html;charset=utf-8','cache-control':'no-store'})
  response.end(html)
 }else{response.writeHead(204);response.end()}
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 const origin='http://127.0.0.1:'+server.address().port
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))errors.push(r.url().slice(0,96))})
 await page.goto(origin+'/index.html?intro=off&state=city&pxinspect=1',{timeout:90000})
 await page.waitForFunction(()=>window.PXUI?.isShown('home_city')&&document.querySelector('#loading')?.hidden,null,{timeout:60000})
 const report=await page.evaluate(()=>{
  const p=PXUI.platform
  const fonts=Array.from(document.fonts).filter(f=>f.status==='loaded').map(f=>f.family)
  const textFaces={}
  for(const id of ['home_gift_name','home_quest_text','building_name','building_effects_title','mine_title','mine_goal_0','world_duty_title','mine_by','home_msg_0_text']){
   textFaces[id]=p.textStyle(PXUI.node(id).data).face
  }
  const rolePixels=['kai','song','body'].map(face=>p.glyphTexture('奉',48,48,face).toDataURL())
  const cache=[...PXUI.renderer.regions.keys()].filter(k=>k.startsWith('smooth:'))
  return {fonts,textFaces,distinct:new Set(rolePixels).size,
   cachedFaces:[...new Set(cache.map(k=>k.split(':')[1]))],story:getComputedStyle(document.querySelector('#say')).fontFamily}
 })
 for(const font of ['West Gate Kai','Akamatsu Sans','Akamatsu Song'])assert.ok(report.fonts.includes(font),JSON.stringify(report))
 assert.equal(report.distinct,3)
 assert.match(report.story,/West Gate Kai/)
 assert.deepEqual(Object.values(report.textFaces),['kai','kai','kai','song','kai','body','kai','kai','song'])
 assert.ok(report.cachedFaces.includes('kai')&&report.cachedFaces.includes('digits'))
 const samples=['city','mine_board','warrant_board','quest_book','mine_dialog','hero_list','building_upgrade']
 for(const id of samples){
  const ok=await page.evaluate(id=>PXUI.setState(id),id)
  assert.ok(ok,id)
  await page.waitForTimeout(490)
  await page.screenshot({path:output+'/'+id+'.png'})
 }
 await page.setViewportSize({width:320,height:568})
 await page.evaluate(()=>PXUI.setState('city'))
 await page.waitForTimeout(560)
 await page.screenshot({path:output+'/city-small.png'})
 assert.deepEqual(errors,[])
 console.log('HTTP typography PASS',report)
 writeFileSync(output+'/report.json',JSON.stringify({report,errors,samples},null,2))
}finally{
 if(browser)await browser.close()
 server.close()
}
