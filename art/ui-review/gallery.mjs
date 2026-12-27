import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {directions} from './directions.mjs'
import * as U from './kit.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8')
const all=directions(U), dict=Object.fromEntries(all.map(s=>[s.id.slice(6),s.html]))
const tags=all.map(s=>s.html.replace(/<[^>]*>/g,'')).join('')+read('gallery-body.html')+'0123456789+-,.!全部正在收取天守阁级铁匠铺米仓木材进入派工'
fs.writeFileSync('_qa/glyphs.txt',[...new Set(tags)].join(''))
const pack=f=>{
 const kind=f.split('.').pop()
 let src=f
 if(kind==='ttf'){
  src='_qa/'+path.basename(f)
  if(!fs.existsSync(src))execFileSync('python',['-m','fontTools.subset',f,'--text-file=_qa/glyphs.txt','--output-file='+src,'--layout-features=*','--no-hinting'],{windowsHide:true})
 }
 return 'data:'+(kind==='ttf'?'font/ttf':'image/'+kind)+';base64,'+fs.readFileSync(src).toString('base64')
}
let css=[read('kit.css').split('.u-head,')[0],...['washi','blue','jade','themes','estate','posters','directions','clean','sakura'].map(s=>read(s+'.css'))].join('\n').replace(/@import .*?;/g,'').replace(/url\((['"]?)([^()'"]+?\.(?:ttf|png|webp))\1\)/g,(_,q,n)=>'url("'+pack(n)+'")')
const assets={}
for(const [k,v] of Object.entries(dict))dict[k]=v.replace(/src="([^"]+?\.webp)"/g,(_,p)=>{assets[p]??=pack(p);return 'data-ref="'+p+'"'})
let body=read('gallery-body.html')
const serialize=obj=>JSON.stringify(obj).replaceAll('<','\\u003c')
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>赤松奉行所 · 主城五案</title><style>'+css+'</style>'+body.replace('/* ASSETS */',()=> 'const assets='+serialize(assets)+', boards='+serialize(dict)+';')
fs.writeFileSync('主城五案.html',html)
console.log('gallery',Object.keys(dict).length,'states,',html.length)

