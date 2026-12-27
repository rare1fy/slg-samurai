import {createHash} from 'node:crypto'

const formats={'audio/mpeg':'mp3','audio/ogg':'ogg','image/webp':'webp','image/png':'png','font/woff':'woff'}
const data=/data:(audio\/(?:mpeg|ogg)|image\/(?:webp|png)|font\/woff);base64,([A-Za-z0-9+/]+={0,2})/g

// Some artwork comes from the skin and some from Vite's ?inline and new URL
// transforms. Extract after both have run so identical bytes get one cache key.
// All JS, CSS and HTML are siblings. A relative URL works from any of them.
export function mobileAssets(){
 return {
  name:'samurai-mobile-assets',apply:'build',enforce:'post',
  generateBundle:{order:'post',handler(_,bundle){
   const files=new Set()
   let embedded=0
   const external=(uri,mime,body)=>{
    const bytes=Buffer.from(body,'base64')
    const id=createHash('sha256').update(bytes).digest('hex').slice(0,24)
    const fileName='assets/'+id+'.'+formats[mime]
    if(!files.has(fileName)){
     this.emitFile({type:'asset',fileName,source:bytes})
     files.add(fileName)
    }
    embedded+=uri.length
    return './'+fileName
   }
   for(const item of Object.values(bundle)){
    if(item.type==='chunk')item.code=item.code.replace(data,external)
    else if(/\.(html|css)$/.test(item.fileName)){
     const text=typeof item.source==='string'?item.source:Buffer.from(item.source).toString('utf8')
     // Keep the tiny first-paint preview in the first packet.
     const i=text.indexOf('</style>',text.indexOf('<style id="entry-shell">'))
     const start=text.includes('<style id="entry-shell">')&&i>=0?i:0
     item.source=text.slice(0,start)+text.slice(start).replace(data,external)
    }
   }
   this.info('Extracted '+files.size+' unique assets from '+(embedded/1e6).toFixed(2)+' MB of inline media.')
  }}
 }
}

// The double-clickable file cannot fetch chunks. Intern only repeated literal
// strings in its JS, leaving template strings, CSS and the loader in place.
export function shareEmbeddedAssets(){
 return {
  name:'samurai-shared-literals',apply:'build',
  generateBundle:{order:'pre',handler(_,bundle){
   for(const item of Object.values(bundle)){
    if(item.type!=='chunk'||!item.code.includes('data:image/'))continue
    const code=item.code,seen=new Set(),pool=new Set()
    for(const [uri] of code.matchAll(data)){
     if(seen.has(uri))pool.add(uri)
     else seen.add(uri)
    }
    if(!pool.size)continue
    const uses=[]
    const visit=node=>{
     if(!node||typeof node.type!=='string')return
     if(node.type==='Literal'){
      if(pool.has(node.value))uses.push(node)
      return
     }
     for(const child of Object.values(node)){
      if(Array.isArray(child))child.forEach(visit)
      else if(child&&typeof child==='object')visit(child)
     }
    }
    visit(this.parse(code))
    const count=new Map(),ids=new Map(),parts=[]
    for(const n of uses)count.set(n.value,(count.get(n.value)||0)+1)
    let start=0
    for(const n of uses.sort((a,b)=>a.start-b.start)){
     if(count.get(n.value)<2)continue
     if(!ids.has(n.value))ids.set(n.value,ids.size)
     parts.push(code.slice(start,n.start),'__samuraiEmbedded['+ids.get(n.value)+']')
     start=n.end
    }
    if(ids.size)item.code='const __samuraiEmbedded='+JSON.stringify([...ids.keys()])+';\n'+parts.join('')+code.slice(start)
   }
  }}
 }
}
