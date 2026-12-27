import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const file='docs/演出与交互核对.html'
const raw=readFileSync(file,'utf8')
const data=JSON.parse(raw.match(/const items=(.*),base='/)[1])
const base='.local/mumu-flow/'
for(const [i,x] of data.entries()){
 if(i>0)assert(data[i-1].n<x.n)
 assert(x.body&&x.title&&existsSync(base+x.file),x.n)
 if(x.video)assert(existsSync(base+'capture/'+x.video))
 if(x.n>=388)assert(x.input,x.n)
}
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const p=await browser.newPage({viewport:{width:1100,height:820}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(file).href+'#407')
 assert((await p.locator('#operation').textContent()).includes('585 毫秒'))
 await p.locator('#pre').click()
 assert((await p.locator('#shot').getAttribute('src')).endsWith('step406.png'))
 assert.equal(await p.locator('#gesture path').count(),3)
 await p.locator('#post').click()
 assert((await p.locator('#shot').getAttribute('src')).endsWith('step407.png'))
 const video=await p.locator('#video').getAttribute('href')
 assert(video.includes('#t='))
 await p.locator('#jump').click()
 assert.equal(await p.locator('#gesture path').count(),3)
 await p.locator('#track').evaluate(el=>{el.value=el.max;el.dispatchEvent(new Event('input'))})
 await p.waitForFunction(()=>document.querySelector('#shot').complete&&document.querySelector('#shot').naturalWidth>0)
 assert(p.url().endsWith('#'+data.at(-1).n))
 assert.deepEqual(errors,[])
 console.log('Checked screenshot links, gestures, action jump and video cue',data.length,data.filter(x=>x.input&&x.input.kind!=='observe').length,data.filter(x=>x.at!=null).length)
}finally{await browser.close()}
