import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--mute-audio']})
const html=pathToFileURL(path.resolve('render-directions.html')).href
const colors=['#e2bf78','#f5a78b','#8cd4fc','#8bd6bc','#ffadc4']
const letters='abcde'
const names=['玄铁金漆','浮世朱印','琉璃青金','松风玉璧','樱庭晴昼']
async function sheet(filename,rows,dpr=1){
 const width=rows.length*412+(rows.length+1)*16,height=732+53+16
 const page=await b.newPage({viewport:{width,height},deviceScaleFactor:dpr})
 await page.goto(html)
 const body='<style>body{display:flex;background:#14181f;padding:0 16px 16px;gap:16px;color:white;font:650 17px/1.2 NotoSC,"Microsoft Yahei"}.cap{display:flex;align-items:center;gap:10px;height:53px;letter-spacing:1px}.key{height:25px;min-width:25px;padding-inline:5px;border-radius:5px;color:#12191c;display:grid;place-items:center;font:800 16px/1 Arial}img{display:block;width:412px;height:732px;outline:1px solid #ffffff26}</style>'+rows.map(([id,title,sign],i)=>'<section><div class="cap"><b class="key" style="background:'+colors[letters.indexOf(id[0])]+'">'+(sign||id[0].toUpperCase())+'</b>'+title+'</div><img src="boards/style_'+id+'.png"></section>').join('')
 await page.evaluate(async body=>{document.body.innerHTML=body;document.body.offsetWidth;await Promise.all([...document.images].map(x=>x.decode()));await document.fonts.ready},body)
 await page.screenshot({path:filename+'.jpg',type:'jpeg',quality:96});await page.close()
}
try{
 await sheet('主城五案',[...letters].map((l,i)=>[l,names[i]]),1.5)
 await sheet('樱庭晴昼',[['e','主城'],['e_focus','限时入口'],['e_chapter','章节开启']],1.5)
 await sheet('建筑交互',[['e','等级牌与气泡','1'],['e_drag','拖动显名','2'],['e_one','升级引导','3'],['e_wheel','常态轮盘','4'],['e_speed','施工中','5']],1.5)
 await sheet('限时任务',[['e_first','得力干将','1'],['e_chapter','围剿赤鬼众','2'],['e_focus','左上倒计时','3'],['e_claim','完成领奖','4'],['e_wanted','赤鬼六恶','5']],1.5)
 await sheet('限时入口五案',[...letters].map((l,i)=>[l+'_focus',names[i]]),1.5)
}finally{await b.close()}
console.log('5 sheets published')
