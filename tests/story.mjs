import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import {scenes} from '../src/story.ts'
import { story } from '../src/design.ts'

const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.goto(pathToFileURL(process.cwd()+'/dist/index.html').href)
 const talk=async(id)=>{
  await page.waitForSelector('main[data-talk="'+id+'"]')
  await page.keyboard.press('Escape')
  await page.waitForSelector('main[data-talk=""]')
 }
 const step=()=>page.locator('main').getAttribute('data-step')
 const press=async id=>page.locator('button[data-act="'+id+'"]').click({timeout:10000})
 for(const [i,q] of story.entries()){
  console.log(i+1,q.title)
  assert.equal(await step(),String(i))
  if(i===0){await talk('0');continue}
  if(scenes[i])await talk(i)
  const times=q.action==='upgrade'?1:q.count
  for(let n=0;n<times;n++){
   if(i===1)await page.locator('#hud [data-act="令"]').tap()
   else await page.keyboard.press('Space')
   if(i===16)await talk('mill')
   if(i===17)await talk(n?'workers':'first')
   if(q.action==='defend'){
    await press('开战')
    for(let j=0;j<6;j++){
     await page.waitForFunction(j=>document.querySelector('#markers').textContent.includes((6-j)+'/6'),j)
     await page.mouse.click(176,373)
     await page.waitForTimeout(225)
    }
   }
   if(q.action==='assign')await press('派遣-'+q.where)
   if(q.action==='collect')await press('collect-'+q.where)
   if(q.action==='build'||q.action==='upgrade')await press('建造-'+q.where)
   if(n+1<times)await page.waitForFunction(()=>document.querySelector('#hud').textContent.includes('1/2'),null,{timeout:20000})
  }
  await page.waitForFunction(i=>Number(document.querySelector('main').dataset.step)===i+1,i,{timeout:30000})
 }
 await talk(38)
 await press('world')
 await page.waitForSelector('main[data-scene=world]')
 await page.reload()
 await page.waitForSelector('main[data-scene=world][data-step="38"]')
 const seen=await page.evaluate(()=>JSON.parse(localStorage.getItem('akamatsu-story-v2')).seen)
 assert.deepEqual([...seen].sort(),Object.keys(scenes).sort())
 assert.deepEqual(errors,[])
 console.log('Completed a fresh 38-step playthrough and reloaded the world')
}finally{await browser.close()}
