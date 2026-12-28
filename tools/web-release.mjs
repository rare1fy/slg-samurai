// Prepare the HTTP build for a static host with precompressed gzip support.
// Both forms are needed, with index.html at the root of the published folder.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

const dir='dist/online'
const files=readdirSync(dir)
const html=readFileSync(join(dir,'index.html'),'utf8')
const scripts=files.filter(name=>name.endsWith('.js'))
assert.ok(scripts.some(name=>name.startsWith('prologue-'))&&scripts.some(name=>name.startsWith('battle-')),
 'Missing lazy scenes. Do not publish the offline build.')
const entry=files.filter(name=>name==='index.html'||(/\.(js|css)$/.test(name)&&html.includes('./'+name)))
assert.ok(entry.some(name=>name.endsWith('.js'))&&entry.some(name=>name.endsWith('.css')), 'Missing entry assets')
let bytes=0
for(const name of files.filter(name=>/\.(js|css|html)$/.test(name))){
 const path=join(dir,name),raw=readFileSync(path)
 writeFileSync(path+'.gz',gzipSync(raw,{level:9}))
 const compressed=readFileSync(path+'.gz')
 assert.ok(gunzipSync(compressed).equals(raw),'Bad gzip file for '+name)
 if(entry.includes(name))bytes+=compressed.length
}
console.log('Precompressed entry HTML + JS + CSS:',bytes,'bytes',entry)
