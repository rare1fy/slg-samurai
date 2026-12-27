// node tests/entry-first-paint.mjs [path/to/index.html]
// Intentionally pause a single-file response before the module can execute.
import {readFileSync,mkdirSync} from 'node:fs'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const out=process.env.ENTRY_CAPTURE
if(out)mkdirSync(out,{recursive:true})
const html=readFileSync(process.argv[2]||'dist/index.html')
const prefix=html.indexOf('</main>')+7,cover=html.indexOf('<script type="module"')
assert.ok(prefix>7&&prefix<32*1024&&cover>prefix&&cover<384*1024,'Entry must precede the main bundle')
let body
const server=createServer((req,res)=>{
 if(req.url!=='/?intro=off'){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':html.length})
 res.write(html.subarray(0,prefix))
 body=res
})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']})
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:'+server.address().port+'/?intro=off',{waitUntil:'commit'})
 await page.waitForSelector('#loading[data-waiting] .ld-track',{state:'visible',timeout:12000})
 await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length)
 const inspect=()=>page.evaluate(async()=>{
  const bg=getComputedStyle(document.querySelector('.ld-art')).backgroundImage
  const image=new Image()
  image.src=bg.slice(5,-2)
  await image.decode()
  return {width:image.naturalWidth,state:document.readyState,progress:document.querySelector('#ld-progress').getAttribute('aria-valuenow')}
 })
 const first=await inspect()
 assert.equal(first.state,'loading')
 assert.equal(first.progress,null)
 assert.ok(first.width>0)
 if(out)await page.screenshot({path:out+'/entry-first.png'})
 body.write(html.subarray(prefix,cover))
 await page.waitForSelector('#entry-cover',{state:'attached'})
 const full=await inspect()
 assert.equal(full.state,'loading')
 assert.ok(full.width>first.width)
 if(out)await page.screenshot({path:out+'/entry-cover.png'})
 await page.evaluate(()=>{
  const bar=document.querySelector('#ld-progress')
  window.readings=[]
  new MutationObserver(()=>window.readings.push(Number(bar.getAttribute('aria-valuenow'))))
   .observe(bar,{attributes:true,attributeFilter:['aria-valuenow']})
 })
 body.end(html.subarray(cover))
 await page.waitForSelector('#play[data-scene] #loading[hidden]',{state:'attached',timeout:90000})
 assert.deepEqual(await page.evaluate(()=>window.readings),[20,40,60,80,100])
 assert.deepEqual(errors,[])
 console.log('First paint during HTML transfer, full cover, measured startup and first scene verified.',{prefix,cover})
}finally{
 body?.destroy()
 server.close()
 await browser.close()
}
