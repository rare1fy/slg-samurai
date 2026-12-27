import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readdirSync} from 'node:fs'
const root='art/ui-review/story-assets/'
const files=[]
for(const folder of process.argv.slice(2)){
 if(folder.startsWith('@'))files.push(...folder.slice(1).split(','))
 else files.push(...readdirSync(folder).filter(f=>/\.png|\.jpg|\.webp/.test(f)&&f!=='contact.jpg').map(f=>folder+'/'+f))
}
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
const page=await browser.newPage({viewport:{width:1200,height:288}})
let h=201,w=120,col=10
if(files.length<30){w=150;h=254;col=8}
await page.goto(pathToFileURL(root+'contact.mjs').href)
await page.setContent('<style>*{margin:0;padding:0}body{display:grid;background:#222;color:white;font:10px Arial;text-align:center;grid-template-columns:repeat('+col+','+w+'px)}img{display:block;width:100%;height:'+h+'px;object-fit:contain}</style>'+files.map(f=>'<div><img src="'+pathToFileURL(f).href+'">'+f.split('/').at(-1)+'</div>').join(''))
await page.screenshot({path:root+'contact.jpg',quality:88,fullPage:true})
await browser.close()
