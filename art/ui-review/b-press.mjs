import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {rows,slides,out,validate} from './b-index.mjs'
import {chromium} from 'playwright-core'
validate()
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--mute-audio']})
const url=pathToFileURL(path.resolve('render-directions.html')).href
const index=id=>rows.find(r=>r.id==='b_'+id)
async function plate(set,file,tiny){
 const cols=tiny?7:set.length,w=tiny?152:412,gap=tiny?7:14,h=w*732/412
 const page=await b.newPage({viewport:{width:w*cols+(cols+1)*gap,height:Math.ceil((h+(tiny?24:54)+gap)*Math.ceil(set.length/cols))},deviceScaleFactor:tiny?1:1.5})
 await page.goto(url)
 const markup='<style>body{padding:0 '+gap+'px '+gap+'px;display:grid;grid-template-columns:repeat('+cols+','+w+'px);gap:'+gap+'px;background:#27241f;color:#f9ecd0;font:700 '+(tiny?10:19)+'px/1.22 NotoSC,sans-serif}section{min-width:0}p{height:'+(tiny?24:54)+'px;display:flex;align-items:center;white-space:nowrap;gap:'+(tiny?5:10)+'px;overflow:hidden}span{display:inline-block;padding:'+(tiny?'2px':'4px 6px')+';background:#a23520;color:#fff2d9;font:700 '+(tiny?10:15)+'px Arial}img{width:'+w+'px;display:block;box-shadow:0 0 0 1px #ffdfa655}</style>'+set.map(t=>'<section><p><span>'+t.no+'</span>'+t.name+'</p><img src="'+(tiny?'thumbs/'+t.id+'.jpg':out+'原图/'+t.id+'.png')+'"></section>').join('')
 await page.evaluate(async t=>{document.body.innerHTML=t;document.body.offsetWidth;await Promise.all([...document.images].map(x=>x.decode()));await document.fonts.ready},markup)
 await page.screenshot({path:file,type:'jpeg',quality:tiny?81:97,fullPage:true})
 await page.close()
}
fs.mkdirSync(out+'对照图',{recursive:true})
try{
 for(let i=0;i<rows.length;i+=28)await plate(rows.slice(i,i+28),'_qa/b-contact-'+i+'.jpg',true)
 for(const [title,ids] of slides)await plate(ids.map(index),out+'对照图/'+title+'.jpg',false)
}finally{await b.close()}
console.log('sheets complete')
