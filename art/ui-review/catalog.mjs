import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']})
const p=await b.newPage({viewport:{width:1080,height:360}})
const url=pathToFileURL(process.cwd()+'/').href
const tiles=fs.readdirSync("ui/assets").filter(k=>!/^(hero-(face|bust|full)-|mono-|agent-|skin-)/.test(k))
const plates=fs.readdirSync("art/preview/plates")
await p.goto(url+'art/ui-review/catalog.mjs');await p.setContent('<base href="'+url+'"><style>body{margin:0;background:#6e7676;color:white;font:11px Arial}div{display:grid;grid-template-columns:repeat(12,1fr)}figure{margin:0;text-align:center} img{width:72px;height:62px;object-fit:contain;display:block;margin:auto}header{display:flex}header img{width:260px;height:460px}</style><header>'+plates.map(k=>'<img src="art/preview/plates/'+k+'">').join('')+'</header><div>'+tiles.map(k=>'<figure><img src="ui/assets/'+k+'">'+k.split('.')[0]+'</figure>').join('')+'</div>')
await p.screenshot({path:'art/ui-review/stock.jpg',fullPage:true})
await b.close()

