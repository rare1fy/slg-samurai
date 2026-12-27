import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import * as U from './kit.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const mods=process.argv.slice(2)
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu','--allow-file-access-from-files']})
const scale=Number(process.env.SCALE||3)
const page=await b.newPage({viewport:{width:412,height:732},deviceScaleFactor:scale})
const errors=[]
const hd=process.env.TAG==='B'
if(hd)fs.mkdirSync('浮世朱印/原图',{recursive:true})
page.on('pageerror',e=>errors.push(e.message))
page.on('requestfailed',r=>errors.push([r.url(),r.failure().errorText]))
for(const f of ['boards','thumbs','_qa'])fs.mkdirSync(f,{recursive:true})
try{
for(const mod of mods.length?mods:['home','task','hero','story','govern','world','extra']){
 const screens=await (await import('./'+mod+'.mjs'))[mod](U)
 const css=['kit',mod,...(mod==='directions'?['clean','sakura']:['b-common',...(mod==='port'?['directions','clean','port-final']:[])])].filter(k=>fs.existsSync(k+'.css')).map(k=>'<link rel=stylesheet href="'+k+'.css">').join('')
 const file='render-'+mod+'.html'
 fs.writeFileSync(file,'<!doctype html><meta charset=utf-8>'+css+'<body>')
 await page.goto(pathToFileURL(process.cwd()+'/'+file).href)
 const checks=[]
 for(const s of screens){
  if(process.env.ONLY&&!new RegExp(process.env.ONLY).test(s.id))continue
  if(!/^[a-zA-Z0-9_-]+$/.test(s.id))throw Error('bad id '+s.id)
  const issues=await page.evaluate(async html=>{
    document.body.innerHTML='<main class="screen">'+html+'</main>'
    document.body.getBoundingClientRect()
    await Promise.all([...document.images].map(im=>im.decode().catch(()=>0)))
    await document.fonts.ready
    const warn=[...document.images].filter(im=>!im.naturalWidth).map(x=>'BAD img '+x.src)
    for(const n of document.querySelectorAll('.screen *')){
     if(n.matches('.lot-sign b')||!n.textContent.trim()||n.querySelector(':scope>*:not(img):not(i):not(svg)')||n.tagName==='STYLE')continue
     const r=n.getBoundingClientRect(),w=n.clientWidth
     if(r.width&&r.height&&(r.left<-1.5||r.right>413.5||r.top<-1||r.bottom>733.5||w&&n.scrollWidth>w+2||n.clientHeight&&n.scrollHeight>n.clientHeight+3))warn.push([n.className,n.textContent.slice(0,22),[r.x,r.y,r.width,r.height].map(Math.round),n.scrollWidth,n.scrollHeight])
    }
    return warn
  },s.html)
  if(issues.length||errors.length)checks.push([s.id,...errors.splice(0),...issues])
  if(scale>=2)await page.screenshot({path:(hd?'浮世朱印/原图/':'boards/')+s.id+'.png',animations:'disabled',timeout:30000})
  await page.screenshot({path:'thumbs/'+s.id+'.jpg',quality:90,scale:'css',animations:'disabled',timeout:30000})
 }
 fs.writeFileSync('_qa/'+mod+'.json',JSON.stringify(checks,null,1))
 fs.writeFileSync('_qa/'+mod+'-list.json',JSON.stringify(screens.map(({html,...s})=>s),null,1))
 console.log(mod,screens.length,'screens; warnings',checks.length,'see _qa/'+mod+'.json')
}
}finally{await b.close()}
