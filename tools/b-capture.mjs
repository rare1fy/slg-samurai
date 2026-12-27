// Inspect the shipped renderer in a temporary Chrome profile. Never import reference boards into the game.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const root=process.env.B_SHOTS||'art/edo-ui/experience/b-full/screens'
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
const page=await browser.newPage({viewport:{width:412,height:732},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
let errors=[]
page.on('pageerror',e=>errors.push(e.message.slice(0,280)))
const names=Object.keys(JSON.parse(readFileSync('ui/layout.json','utf8')).screens)
const filter=new RegExp(process.argv[2]||'.')
const visible={}
try{
 await page.goto(pathToFileURL(process.env.SAMURAI_HTML||'dist/index.html').href+'?intro=off&state=city&pxinspect=1',{timeout:90000})
 await page.waitForFunction(()=>window.PXUI?.isShown('home_city')&&document.querySelector('#loading')?.hidden,null,{timeout:60000})
 for(const name of names.filter(n=>filter.test(n))){
  visible[name]=await page.evaluate(async name=>{
   const u=window.PXUI
   await u.setState(name)
   const c=['home_profile','home_common','home_city','home_field','home_bag','home_quest']
   if(name.startsWith('home_')){
    if(['home_defense','home_pursuit'].includes(name))u.only(...c.filter(x=>x!=='home_city'),name)
    else if(name==='home_world')u.only('home_profile','home_common','home_world','home_field','home_bag','home_quest')
    else if(['home_prison','home_hall','home_return'].includes(name))u.only('home_profile','home_hall','home_prison','home_return')
    else u.only(...c)
   }
   if(name==='misc_dose')u.only('ledger_bag',name)
   if(name==='mine_skip')u.only('mine_dialog',name)
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   return window.samuraiInspect.screens
  },name)
  await page.waitForTimeout(130)
  await page.screenshot({path:root+'/'+name+'.jpg',type:'jpeg',quality:92,timeout:16000})
  if(errors.length)throw Error(name+' '+errors.slice(0,3))
 }
 writeFileSync(root+'/states.json',JSON.stringify(visible,null,2))
 console.log('inspected',Object.keys(visible).length,'screens',errors.length,'errors')
}finally{await browser.close()}
