// Run from the project with node tools/b-art-inventory.mjs. Only art/edo-ui/b-parts is written.
// The B design modules use relative imports from art/ui-review. No raster boards are sliced.
import fs from 'node:fs'
import {resolve,relative,basename} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import * as U from '../art/ui-review/kit.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const art=resolve(root,'art/ui-review'),dest=resolve(root,'art/edo-ui/b-parts')
process.chdir(art)
const posix=s=>s.replaceAll('\\','/')
const proj=path=>posix(relative(root,path))
const file=rel=>resolve(root,rel)
const load=path=>JSON.parse(fs.readFileSync(path,'utf8'))
const save=(name,data)=>fs.writeFileSync(resolve(dest,name),data)
const sha=b=>createHash('sha256').update(b).digest('hex')
const uniq=list=>[...new Set(list)].sort()
const idx=load('浮世朱印/界面映射.json')
const layoutBuffer=fs.readFileSync(file('ui/layout.json'))
const layout=JSON.parse(layoutBuffer)
const modules=['port','warrants','records','story','govern','hero','inn','road','world','fair','ledger','profile']
const drafts=new Map(idx.screens.map(s=>[s.id,s]))
const problems=[],vectors=new Map(),assets=new Map(),byPath=new Map(),rendered=new Map()
const legacy=/^b_(govern_horse|fair_(main|preview|info|record|result|chase|cow|buck|race|pause))$/
const supplements={
 warrant_speech:'warrant_board',warrant_reply:'warrant_board',warrant_notice:'warrant_board',
 warrant_poster:'warrant_board',warrant_claim:'warrant_board',warrant_receipt:'ceremony_reward',warrant_trial:'warrant_board',
 fair_chase:'fair_chase',fair_cow:'fair_ride',fair_buck:'fair_ride',fair_race:'fair_ride',fair_pause:'fair_ride'
}
const sceneFiles={ronin_entry:'join-scene',post:'join-scene',range:'inspection/range',case_writ:'inspection/docket',
 case_portrait:'inspection/wanted',case_mask:'inspection/wanted',case_likeness:'inspection/compare',case_report:'inspection/docket',
 case_marks:'inspection/marks',case_cuffs:'inspection/wanted',defense:'land-scenes',escort:'land-scenes',fire:'land-scenes',
 wash:'inspection/wash',wolf:'inspection/wanted',scroll:'inspection/exhibits',dust:'inspection/exhibits',prints:'inspection/prints'}
const names={'0 0 24 24':'shrine','0 0 14 20':'stamina','0 0 12 20':'chevron','0 0 412 732':'scaffold','0 0 36 20':'signal',
 '0 0 20 20':'check','-50 -50 100 100':'crest','0 0 396 405':'scar','0 0 112 110':'cracks','0 0 36 34':'star',
 '0 0 28 40':'prev','0 0 400 80':'cloud','0 0 380 368':'map','0 0 360 445':'branch'}
const labels={shrine:'门楼',stamina:'体力',chevron:'前进',scaffold:'脚手架',signal:'风纹',check:'完成',crest:'家纹',scar:'验痕',cracks:'裂纹',star:'星级',prev:'翻页',cloud:'云纹',map:'地形',branch:'分支',spark:'倒计时',mark:'建筑完工气泡'}
const tones=['gold','blue','silver','purple','green']
const slices=[
 ...tones.map((t,i)=>['item-'+t,['金色','蓝色','银色','紫色','绿色'][i]+'物品框',54,54,'<span class="u-item u-it-'+t+'" style="width:50px;height:50px"></span>','.u-it-'+t]),
 ['nav-back','返回',40,38,'<span class="u-back" style="left:0;top:0"></span>','.u-back'],
 ['nav-close','关闭',40,40,U.close(),'.u-close'],
 ['dot','通知点',16,16,U.dot(),'.u-dot'],
 ['bar-track','进度槽',132,12,'<div class="u-bar" style="width:128px"></div>','.u-bar'],
 ...['gold','teal','red'].map((t,i)=>['bar-'+t,['金色','松绿','朱红'][i]+'进度条',128,5,'<div class="u-bar" style="width:128px;padding:0;height:5px;background:none;box-shadow:none"><i class="u-'+t+'" style="width:100%"></i></div>','.u-bar .u-'+t]),
 ...[0,1].map(i=>['tab-'+i,i?'选中页签':'普通页签',132,44,U.tabs([''],i?0:-1),'.u-tabs'])
]
fs.mkdirSync(resolve(dest,'layers'),{recursive:true})
function asset(p){
 if(byPath.has(p))return byPath.get(p)
 const path=file(p)
 if(proj(path).startsWith('../')||!fs.existsSync(path)){problems.push('缺少源文件 '+p);return}
 const content=fs.readFileSync(path),hash=sha(content)
 if(!assets.has(hash))assets.set(hash,{hash,paths:[],bytes:content.length,design:[],runtime:[]})
 const entry=assets.get(hash)
 entry.paths.push(p)
 byPath.set(p,entry)
 return entry
}
const game={}
for(const path in layout.assets)asset('ui/'+path)
for(const [key,screen] of Object.entries(layout.screens)){
 const nodes=[],textures=new Set(),frames=new Set()
 function visit(n){
  const paths=[]
  if(n.src)paths.push(n.src)
  if(n.frame){
   frames.add(n.frame)
   const frame=layout.theme.frames[n.frame]
   if(frame?.src)paths.push(frame.src)
   else problems.push('缺少九切 '+n.frame)
  }
  if(n.type==='icon'&&n.icon?.startsWith('assets/'))paths.push(n.icon)
  for(const p of new Set(paths)){
   const res=asset('ui/'+p)
   if(!res)continue
   res.runtime.push([key,n.id]);textures.add(res.hash)
  }
  nodes.push([n.id,n.type,n.frame||'',n.src||''])
  n.children?.forEach(visit)
  if(n.template)visit(n.template)
 }
 screen.children.forEach(visit)
 game[key]={nodes,textures:uniq(textures),frames:uniq(frames)}
}
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu','--mute-audio','--allow-file-access-from-files']})
try{
 const page=await browser.newPage({viewport:{width:412,height:732},deviceScaleFactor:3})
 page.on('pageerror',e=>problems.push(e.message))
 await page.route(/^https?:/,route=>route.abort())
 for(const mod of modules){
  const screens=await (await import('../art/ui-review/'+mod+'.mjs'))[mod](U)
  await page.goto(pathToFileURL(resolve(art,'render-'+mod+'.html')).href)
  for(const {html,id} of screens){
   const row=drafts.get(id)
   if(!row||rendered.has(id))throw Error('检查重复或未登记的 B 稿 '+id)
   const result=await page.evaluate(({html,selectors})=>{
    document.body.innerHTML='<main class="screen">'+html+'</main>'
    const images=new Set(),svgs=[]
    const collect=s=>{for(const m of s.matchAll(/url\(["']?(file:[^"')]+)["']?\)/g))images.add(m[1])}
    for(const el of document.querySelectorAll('main,main *')){
     if(el instanceof SVGElement)continue
     if(el instanceof HTMLImageElement&&el.src.startsWith('file:'))images.add(el.src)
     for(const pseudo of [null,'::before','::after']){
      const style=getComputedStyle(el,pseudo)
      if(pseudo&&style.content==='none')continue
      collect(style.backgroundImage);collect(style.maskImage);collect(style.borderImageSource)
     }
    }
    for(const source of document.querySelectorAll('main svg')){
     if(source.querySelector('image,foreignObject,script,text,use,a')||!source.hasAttribute('viewBox'))continue
     const copy=source.cloneNode(true),originals=[source,...source.querySelectorAll('*')]
     const [x,y,w,h]=source.getAttribute('viewBox').split(/[ ,]+/).map(Number)
     const size=source.classList.contains('u-crest')?[48,48]:[w,h]
     ;[copy,...copy.querySelectorAll('*')].forEach((n,i)=>{
      const s=getComputedStyle(originals[i])
      for(const k of ['style','class','aria-hidden','height','width'])if(!i||!['width','height'].includes(k))n.removeAttribute(k)
      for(const property of ['fill','stroke','stroke-width','stroke-linejoin','stroke-linecap','opacity']){
       let val=s.getPropertyValue(property)
       if(!val||val.includes('url('))continue
       if(i&&property!=='opacity'&&val===getComputedStyle(originals[i].parentElement).getPropertyValue(property)&&!n.hasAttribute(property))continue
       if(property==='opacity'&&val==='1')continue
       n.setAttribute(property,val)
      }
     })
     copy.setAttribute('width',size[0]);copy.setAttribute('height',size[1])
     copy.setAttribute('xmlns','http://www.w3.org/2000/svg')
     const mark=copy.outerHTML
     if(/file:|javascript:|https?:\/\/(?!www.w3.org)/i.test(mark))continue
     svgs.push({box:source.getAttribute('viewBox'),size,mark})
    }
    return {images:[...images],svgs,kit:selectors.filter(([,s])=>document.querySelector(s)).map(([k])=>k)}
   },{html,selectors:slices.map(a=>[a[0],a[5]])})
   const textures=[],pieces=[]
   if(!legacy.test(id)){
    for(const url of result.images){
     const entry=asset(proj(fileURLToPath(url)))
     if(!entry)continue
     entry.design.push(row.no);textures.push(entry.hash)
    }
    pieces.push(...result.kit)
    for(const {box,size,mark} of result.svgs){
     const hash=sha(mark).slice(0,12)
     const kind=box==='0 0 24 24'&&mark.includes('stroke-linecap="round"')?'spark':names[box]||'mark'
     const key=kind+'-'+hash
     if(!vectors.has(key))vectors.set(key,{key,label:labels[kind],mark,size,boards:[]})
     vectors.get(key).boards.push(row.no);pieces.push(key)
    }
   }
   const extra=supplements[id.slice(2)],scene=sceneFiles[id.slice(8)]
   const targets=uniq([...row.covers,...extra?[extra]:[]])
   const controller=scene?'src/'+scene+'.ts':id==='b_world_battle'?'src/battle/index.ts':null
   if(controller&&!fs.existsSync(file(controller)))problems.push('未定位演出 '+controller)
   if(targets.some(k=>!game[k]))problems.push('界面标识失效 '+id)
   rendered.set(id,{...row,module:mod,controller,targets,retired:legacy.test(id),textures:uniq(textures),pieces:uniq(pieces)})
  }
  console.log(mod,screens.length)
 }
 assert.equal(rendered.size,drafts.size)

 const render=await browser.newPage({viewport:{width:412,height:732},deviceScaleFactor:3})
 await render.goto(pathToFileURL(resolve(art,'render-records.html')).href)
 await render.addStyleTag({content:'html,body{margin:0;padding:0;background:none}#isolated{display:flex;position:absolute;left:0;top:0;align-items:center;justify-content:center;isolation:isolate;overflow:hidden}#isolated svg{flex:none}'})
 const emit=async(key,html,size)=>{
  const [width,height]=size
  await render.evaluate(({html,width,height})=>{
   document.body.innerHTML='<section id="isolated" style="width:'+width+'px;height:'+height+'px">'+html+'</section>'
   const layer=document.querySelector('#isolated')
   if(layer.innerText.trim()||layer.querySelector('img,text,canvas'))throw Error('non-isolated layer')
  },{html,width,height})
  const image=await render.screenshot({clip:{x:0,y:0,width,height},omitBackground:true})
  assert.equal(image.readUInt32BE(16),width*3);assert.equal(image.readUInt32BE(20),height*3)
  save('layers/'+key+'.png',image)
 }
 for(const [key,{size,mark}] of vectors){
  save('layers/'+key+'.svg',mark)
  await emit(key,mark,size)
 }
 for(const [key,label,w,h,html] of slices){
  await emit(key,html,[w,h])
  vectors.set(key,{key,label,size:[w,h],boards:[...rendered.values()].filter(r=>r.pieces.includes(key)).map(r=>r.no)})
 }
 const pixelReport=await render.evaluate(async keys=>{
  const issues=[],out=[]
  for(const key of keys){
   const im=new Image();im.src='../edo-ui/b-parts/layers/'+key+'.png'
   await im.decode()
   const canvas=document.createElement('canvas')
   canvas.width=im.width;canvas.height=im.height
   const c=canvas.getContext('2d')
   c.drawImage(im,0,0)
   const px=c.getImageData(0,0,im.width,im.height).data
   let filled=0
   for(let k=3;k<px.length;k+=4)if(px[k])filled++
   if(filled===0)issues.push('空图 '+key)
   out.push([key,filled===im.width*im.height?'opaque':'alpha'])
  }
  return {issues,out}
 },[...vectors.keys()])
 for(const [key,mode] of pixelReport.out)vectors.get(key).mode=mode
 problems.push(...pixelReport.issues)
}finally{await browser.close()}
const boards=idx.screens.map(row=>rendered.get(row.id))
function category(p){
 const k=basename(p)
 if(/^(skin-|seal-|item_|brush-|b-)/.test(k))return '控件与边框'
 if(/^(agent-|hero-(?:face|bust|full)|raider-)|cast\/|portrait|busts/.test(p.split('assets/').pop()))return '角色与立绘'
 if(/^(building-|view-|cover-|rider-)/.test(k))return '建筑与横幅'
 if(/^mono-/.test(k))return '操作图标'
 if(/^(wood|gem|coin|food|iron|star|book|clock|sword|potion|herb|hero-)/.test(k))return '物资与道具'
 if(/^(ceremony-|chase-|fair-)/.test(k))return '回执与活动'
 if(/^(study-)/.test(k))return '学问所'
 if(!p.startsWith('ui/'))return '场景与参考图层'
 return '其他本作图层'
}
const textures=[...assets.values()].filter(a=>a.design.length||a.runtime.length).map(a=>{
 const paths=uniq(a.paths),src=paths.find(p=>p.startsWith('ui/'))||paths[0]
 return {...a,paths,src,design:uniq(a.design),group:category(src)}
})
const pieces=[...vectors.values()].map(({mark,boards,...v})=>{
 const label=v.key.startsWith('crest-')?v.label+' · #'+mark.match(/fill="rgb\(([^)]+)\)/)[1].split(',').map(n=>Number(n).toString(16).padStart(2,'0')).join(''):
 v.key.startsWith('cloud-')?v.label+' · '+Math.round(Number(mark.match(/opacity="([^"]+)/)[1])*100)+'%':v.label
 return {...v,label,boards:uniq(boards),group:mark?'矢量装饰':'控件底件',svg:!!mark}
})
const noBoards=Object.keys(game).filter(k=>!boards.some(b=>b.targets.includes(k)&&!b.retired))
const summary={
 states:boards.length,archived:boards.filter(b=>b.retired).length,activePxuiStates:boards.filter(b=>!b.retired&&b.targets.length).length,
 sceneOnly:boards.filter(b=>!b.targets.length&&b.controller).length,unlocated:boards.filter(b=>!b.targets.length&&!b.controller).map(b=>b.no),
 runtimeScreens:Object.keys(game).length,withoutCurrentBoard:noBoards,controls:Object.values(game).reduce((n,s)=>n+s.nodes.length,0),
 textures:textures.length,usedByDesign:textures.filter(t=>t.design.length).length,usedByLayout:textures.filter(t=>t.runtime.length).length,
 common:textures.filter(t=>t.runtime.length&&t.design.length).length,onlyInDesign:textures.filter(t=>!t.runtime.length).length,
 layers:pieces.length,svg:pieces.filter(s=>s.svg).length,alpha:pieces.filter(s=>s.mode==='alpha').length,
 problems:uniq(problems)}
const data={summary,layoutSha256:sha(layoutBuffer),game,frames:layout.theme.frames,boards,textures,pieces}
save('inventory.json',JSON.stringify(data,null,1)+'\n')
console.log(summary)
if(problems.length)process.exitCode=1
const view=String.raw`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>浮世朱印 · 拆件与控件</title>
<style>
@font-face{font-family:kai;src:url('../../../src/fonts/land.woff')}
*{box-sizing:border-box}body{background:#f7f1e5;margin:0;color:#2d2825;font:14px/1.55 'Microsoft YaHei',sans-serif}
header{background:#272521;color:#fff2d5;border-bottom:3px solid #c4a16a}
main,.top{max-width:1540px;padding:18px clamp(12px,3.2vw,56px);margin:auto}
.top,.toolbar,nav,section,footer{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.top span{font-size:13px;color:#e2c597}.top a{color:#ffe3b6;margin-left:auto}
h1,h2,h3,p{margin:0} h1,h2{font:800 27px kai,serif;letter-spacing:1px}h2{font-size:22px;margin:12px 0}h3{font-size:15px}
a{color:#8b341e;text-decoration:underline;text-underline-offset:3px}a:hover{color:#c22d11}
small{font-size:12px;color:#766858;overflow-wrap:anywhere}button,input,select{padding:8px 12px;border:1px solid #c7b89e;border-radius:3px;background:#fffbf2;color:#30261d;font:inherit}
button{cursor:pointer}button:hover{border-color:#a33a23}button.active{background:#9e3320;color:white;border-color:#9e3320}
input{min-width:120px;flex:1}select{max-width:45%}nav{gap:5px}section{margin:18px 0 12px}
#help{color:#725f4d;margin-top:12px}#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:14px;align-items:stretch}
article{padding:10px;border:1px solid #d5c7b2;background:#fffaf0;border-radius:4px;overflow-wrap:anywhere;display:flex;flex-direction:column;gap:6px}
.preview{height:122px;display:flex;justify-content:center;align-items:center;overflow:hidden;background-color:#d9cdb8;background-image:repeating-conic-gradient(#e5dece 0% 25%,#dcd3bf 0% 50%);background-size:16px 16px;border-radius:3px}
.preview img{max-width:98%;max-height:95%;object-fit:contain}.wide .preview{height:264px;background:#e8ddc9}.wide .preview img{max-height:100%}
.preview:has(img[src*="/cloud-"]),.preview:has(img[src*="/nav-back"]),.preview:has(img[src*="/check-"]){background:#353e44}
footer{margin-top:auto;gap:12px;font-size:13px}.mini{background:transparent;border:0;padding:0;text-align:left;color:#8d321c;text-decoration:underline;text-underline-offset:3px}
#detail{margin-top:16px;background:#fffaf0;border-left:4px solid #a33721;padding:16px;overflow-wrap:anywhere}
#detail:empty{display:none}#detail button{margin:4px}#detail img{width:134px;vertical-align:top;margin-right:12px}
#detail code{font-size:12px;background:#f3e7d6;padding:3px 5px;display:inline-block;margin:2px}
#detail summary{cursor:pointer;color:#8d321c;margin:9px 0}#detail b{color:#785036}
#detail hr{border:0;border-top:1px solid #e2d5c1}#detail h3{margin-top:9px}
@media(max-width:600px){#grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.top span{order:3}
.top a{font-size:12px}nav{flex-basis:100%}button{padding:6px 8px}.wide .preview{height:205px}h1{font-size:21px}}
</style>
<header><div class="top"><h1>浮世朱印 · 拆件与控件</h1><span id="counts"></span><a href="inventory.json">资源清单 ↗</a></div></header>
<main><div class="toolbar"><nav></nav><input id="query" type="search" placeholder="搜索图号、控件名或文件名"><select id="group"></select></div>
<p id="help"></p><div id="detail"></div><section><h2 id="title"></h2><small id="num"></small></section><div id="grid"></div></main>
<script>
const {summary:s,boards,pieces,game,textures,frames}=/*DATA*/
const $=id=>document.getElementById(id),enc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const src=p=>'../../../'+p,ref=(p,n)=>'<a target="_blank" rel="noopener" href="'+enc(p)+'">'+enc(n)+'</a>'
const link=(p,n)=>ref(src(p),n),control=(k,n)=>'<button class="mini" data-key="'+enc(k)+'">'+enc(n)+'</button>'
const thumb=r=>'../../ui-review/thumbs/'+r.id+'.jpg',high=r=>'../../ui-review/浮世朱印/'+r.path
const preview=(path,target=path)=>'<a class="preview" target="_blank" rel="noopener" href="'+enc(target)+'"><img loading="lazy" alt="" src="'+enc(path)+'"></a>'
const file=p=>p.split('/').pop(),layer=k=>'layers/'+k+'.png'
const items=new Map([...boards.map(r=>[r.no,r]),...textures.map(t=>[t.hash,t]),...pieces.map(p=>[p.key,p])])
const nav=['独立拆件','原始图层','逐稿对照','待核查']
const hints=[
 '按设计源文件的颜色和形状分离，均有三倍 PNG。家纹和云纹保留不同色值与透明度。点图号可查看来源。',
 '按文件内容去重，含本作 UI 图层、角色与参考背景。布局引用只统计配置中直接声明的图片和九切，动态切换由运行代码决定。资源相同不表示画面已经还原。',
 '逐稿核对设计源模块、控件标识、底板与图片。演出按场景入口定位。旧题材仅留编号供归档，已排除其参考图和图层。',
 '未匹配现行设计的界面及已归档的旧题材。演出入口和动态数据需在游戏中另行验证。']
const missing=s.withoutCurrentBoard.map(k=>({id:k,group:'缺少现行独立稿'}))
const list=[pieces,textures,boards.filter(r=>!r.retired),[...missing,...boards.filter(r=>r.retired).map(r=>({...r,group:'旧版骑马题材'}))]]
$('counts').textContent=s.states+' 份设计　/　'+s.runtimeScreens+' 个界面　/　'+s.controls.toLocaleString()+' 个控件'
let tab=0
function switchTab(n){
 tab=n
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',n===i))
 $('help').textContent=hints[n]
 $('group').innerHTML='<option value="">全部分类</option>'+[...new Set(list[n].map(v=>v.group))].map(g=>'<option>'+enc(g)+'</option>').join('')
 $('query').value=''
 render()
}
function render(){
 $('detail').replaceChildren()
 const q=$('query').value.trim().toLowerCase(),g=$('group').value
 const shown=list[tab].filter(v=>{
  if(g&&g!==v.group)return false
  const nodes=(v.targets||[]).flatMap(k=>game[k]?.nodes||[])
  return !q||[v.label,v.name,v.no,v.id,v.group,v.src,v.key,v.design,v.boards,v.runtime,v.targets,nodes].join(' ').toLowerCase().includes(q)
 })
 $('title').textContent=nav[tab]
 $('num').textContent=shown.length+' / '+list[tab].length
 $('grid').classList.toggle('wide',tab===2)
 $('grid').innerHTML=shown.map(v=>{
  if(v.key)return '<article>'+preview(layer(v.key))+'<h3>'+enc(v.label)+'</h3><small>'+v.size.map(x=>x*3).join(' × ')+'　'+(v.mode==='alpha'?'透明底':'满幅')+'</small><footer>'+control(v.key,'来源 '+v.boards.length+' 稿')+ref(layer(v.key),'PNG')+(v.svg?ref('layers/'+v.key+'.svg','SVG'):'')+'</footer></article>'
  if(v.hash)return '<article>'+preview(src(v.src))+'<h3>'+enc(file(v.src))+'</h3><small>'+enc(v.group)+'</small><footer>'+control(v.hash,v.design.length+' 稿 · '+v.runtime.length+' 处布局引用')+'</footer></article>'
  if(v.no)return '<article>'+(v.retired?'':preview(thumb(v),high(v)))+'<h3>'+v.no+'　'+enc(v.retired?'已归档':v.name)+'</h3><small>'+enc(v.controller||v.targets.join(' · '))+'</small><footer>'+control(v.no,v.retired?'当前入口':v.controller?'查看场景入口':v.targets.length+' 个界面 · '+v.textures.length+' 张源图')+'</footer></article>'
  return '<article><h3>'+enc(v.id)+'</h3><small>'+v.group+'</small>'+control(v.id,'查看 '+game[v.id].nodes.length+' 个控件')+'</article>'
 }).join('')
}
function screen(k){
 const t=game[k]
 if(!t)return '<b>待定位 '+enc(k)+'</b>'
 return '<h3>'+enc(k)+'</h3><details><summary>'+t.nodes.length+' 个控件，含模板与隐藏分支</summary>'+t.nodes.map(([id,type,frame,url])=>'<code>'+enc([id,type,frame,url].filter(Boolean).join(' · '))+'</code>').join('')+'</details><details><summary>'+t.textures.length+' 张直接引用的底图和图片</summary>'+t.textures.map(h=>control(h,file(items.get(h).src))).join('')+'</details>'
}
function inspect(k){
 const v=items.get(k)
 let content=''
 if(!v)content=screen(k)
 else if(v.no){
  content='<h3>'+v.no+'　'+enc(v.retired?'旧稿归档，已停用':v.name)+'</h3>'
  if(!v.retired)content+=ref(high(v),'设计原图')+'　'+link('art/ui-review/'+v.module+'.mjs','设计源模块')+'　'
  if(v.controller)content+=link(v.controller,v.controller)
  if(!v.retired){
   content+='<h3>可用拆件</h3>'+(v.pieces.map(x=>control(x,items.get(x).label)).join('')||'无通用独立拆件')
   content+='<h3>源图层</h3>'+(v.textures.map(x=>control(x,file(items.get(x).src))).join('')||'无外链源图')
  }
  if(v.targets.length)content+='<hr><small>此处列出相关界面声明的控件总集。隐藏分支和动态纹理以存档和运行时代码为准。</small>'+v.targets.map(screen).join('')
 }else{
  const numbers=v.boards||v.design
  content='<h3>'+enc(v.label||v.group)+'</h3>'
  content+=v.key?ref(layer(k),k+'.png')+(v.svg?'　'+ref('layers/'+k+'.svg','矢量源文件'):''):v.paths.map(p=>link(p,p)).join('<br>')
  content+='<h3>关联图号</h3>'+(numbers.map(x=>control(x,x+' '+items.get(x).name)).join('')||'未直接出现在设计源图层')
  if(v.runtime)content+='<h3>直接引用的控件</h3>'+(v.runtime.map(([sc,n])=>'<code>'+enc(sc+' · '+n)+'</code>').join('')||'布局中未直接引用。请另查运行时代码。')
 }
 $('detail').innerHTML='<button id="dismiss">收起</button> '+content
 $('dismiss').onclick=()=>$('detail').replaceChildren()
 window.scrollTo(0,0)
}
nav.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>switchTab(i);document.querySelector('nav').append(b)})
$('group').onchange=render;$('query').oninput=render
document.onclick=e=>{const k=e.target.dataset.key;if(k)inspect(k)}
switchTab(0)
</script></html>`
save('index.html',view.replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
