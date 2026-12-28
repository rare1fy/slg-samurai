// node tests/opening-preload.mjs [dist/online]
// Static package test for mobile/online opening cover + chase audio preloads.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import earlyLoading from '../tools/early-loading.mjs'

const root=resolve(process.argv[2]||'dist/mobile')
const repo=fileURLToPath(new URL('..',import.meta.url))
const sha24=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,24)
const attr=(tag,name)=>tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]

const html=readFileSync(resolve(root,'index.html'),'utf8')
const headEnd=html.indexOf('</head>')
assert.ok(headEnd>0,'Missing </head> in built index.html')

const links=[...html.slice(0,headEnd).matchAll(/<link\b[^>]*\brel="preload"[^>]*>/g)].map(m=>m[0])
const built=readdirSync(root).filter(f=>f.endsWith('.js')).map(f=>readFileSync(resolve(root,f),'utf8')).join('\n')
function asset(file){
 const bytes=readFileSync(resolve(repo,file))
 const href='./assets/'+sha24(bytes)+'.'+file.split('.').pop()
 assert.ok(readFileSync(resolve(root,href)).equals(bytes),file)
 return href
}
assert.equal(attr(links[0],'as'),'image')
assert.equal(attr(links[0],'href'),asset('src/loading-bg.webp'))
assert.equal(attr(links[0],'fetchpriority'),'high')
const opening=['walk.mp3','fx/cloth.ogg','fx/plank.ogg','fx/grain.ogg']
for(const [i,file] of opening.entries()){
 const href=asset('src/audio/'+file),link=links[i+1]
 assert.equal(attr(link,'as'),'fetch',file)
 assert.equal(attr(link,'crossorigin'),'anonymous',file)
 assert.equal(attr(link,'href'),href,file)
 assert.notEqual(attr(link,'fetchpriority'),'high')
 assert.equal(html.split(href).length-1,1,file)
 assert.ok(built.includes(href),'Missing matching audio URL in JS for '+file)
}
assert.doesNotMatch(html,/data:audio\//)
const offline=earlyLoading()
offline.configResolved({root:repo,mode:'production'})
const page=offline.transformIndexHtml.handler(readFileSync(resolve(repo,'index.html'),'utf8'))
assert.doesNotMatch(page,/<link[^>]*as="fetch"|data:audio\//)
console.log('Opening audio preloads verified',root)
