import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import hudSkin from './hud.mjs'
import dialoguePlugin from './dialog-plugin.mjs'
import ux from './x21.mjs'
import hero21 from './hero21.mjs'
const dir=fileURLToPath(new URL('../',import.meta.url)),root=path.resolve(dir,'../..')
export default function edoPlugins(){
const read=f=>fs.readFileSync(path.resolve(dir,f),'utf8')
const raw=f=>'data:image/'+(f.endsWith('.webp')?'webp':'png')+';base64,'+fs.readFileSync(path.resolve(dir,f)).toString('base64')
const manifest=JSON.parse(read('slices/manifest.json'))
const all=Object.fromEntries(manifest.entries.map(({key})=>[key,raw('slices/webp/'+key+'.webp')]))
const assets={...all,...JSON.parse(read('slices/compact.json')),'icon-lord':raw('../edo-cast/avatars/141.webp')}
const panelCSS=['panels','campaign','drawer','war-battle','hero21','growth'].map(k=>read('runtime/'+k+'.css')).join('\n')
 // Bespoke panels already own their buttons, headings and layouts.
 .replace(/#sheet\b/g, '#sheet:where(:not(:has(>section>:is(.study-view,.daily-view,.daily-drawer,.retainer-view,.field-view,.works-tray,.works-view,.works-panel))))')
const sheets=read('runtime/panels.js')
const bg=raw('objects/veranda.webp')
const keys=Object.keys(assets).filter(k=>panelCSS.includes('--edo-'+k)||k.startsWith('icon-'))
const vars=keys.map(k=>'--edo-'+k+':url("'+assets[k]+'")').join(';')
const css=':root{'+vars+';--edo-icon-seal:var(--edo-icon-stamp);--edo-hero-bg:url("'+bg+'");--edo-trial-bg:var(--edo-hero-bg)}\n'+
 '#play[data-land="city"]>canvas:first-of-type{filter:saturate(.82) contrast(1.02) brightness(.98)}\n'+
 '#play:is([data-land="prison"],[data-land="wing"])>canvas:first-of-type{filter:saturate(.72) contrast(1.04) brightness(.9)}\n'+panelCSS
for(const [,key] of css.matchAll(/var\(--edo-([\w-]+)/g)){
 if(!css.includes('--edo-'+key+':')&&!css.includes('--edo-'+key+' :'))throw Error('Unresolved sprite '+key)
}
const revised=[]
function adjust(src,from,to){
 if(!src.includes(from))throw Error('原工程接口已变动 '+from)
 return src.replace(from,()=>to)
}
const inMemory={
 name:'edo-slice-skin',enforce:'pre',transform(code,id){
  const f=id.replaceAll('\\','/').split('?')[0]
  let s=code
  if(f.endsWith('/src/main.ts')){
   s=adjust(s,'setup()', "setup()\ninstallPanels()")
   s="import installPanels from '/art/edo-ui/runtime/panels.js'\n"+s
  }
  if(f.endsWith('/src/view.ts')){
   s="import {makeTrail} from '/art/edo-ui/runtime/route.js'\nimport {walkRoute as trailRoute} from './path'\n"+s
   s=adjust(s,'const set=jailSet(root)','const set=jailSet(root)\n const drawTrail=makeTrail(root,'+JSON.stringify(assets.dot)+')')
   s=adjust(s,'const target=targetPost(s)',"const target=targetPost(s)\n  drawTrail(!s.office&&!s.dialogue&&!s.incident&&s.step!==15&&target?trailRoute(pt,posts[target].gate):null,!!tariff(s))")
   s=adjust(s,'mark.visible=!s.dialogue','mark.visible=!s.dialogue&&!(target&&tariff(s)&&distance(pt,posts[target].gate)<1.67)') 
   // The live town now owns its parcels, gates and embers. Old map offsets
   // for the preview's barricades land inside buildings on this street grid.
   s=adjust(s,'const kind=s.scene,t=s.clock','if(this.canvas.parentElement?.dataset.land!==s.scene)this.canvas.parentElement!.dataset.land=s.scene\n  const kind=s.scene,t=s.clock')
  }
  if(s!==code){revised.push(path.relative(root,f).replaceAll('\\','/'));return {code:s,map:null}}
 }
}
const {plugin:dialogue,voices}=dialoguePlugin(root)
// vite dev, npm run build and the art hand-off all share this plugin list.
const publish={
 name:'akamatsu-offline-build',
 enforce:'post',
 transformIndexHtml(html,ctx){
  if(ctx.path!=='/index.html'&&ctx.path!=='/')return
  return html.replace('</head>',()=>'<style id="edo-skin">'+css+'</style></head>')
 },
 writeBundle(opts,bundle){
  const html=bundle['index.html']?.source
  if(typeof html!=='string')throw new Error('Missing single-file build')
  for(const q of ['akamatsu-demo-v2','akamatsu-story-v2','akamatsu-battle-','ui-cut-price-dual','ui-cut-quest-scroll','id="edo-skin"'])assert(html.includes(q),q)
  assert(!html.includes('src="/src/main.ts"'))
  const dest=path.resolve(opts.dir)===path.resolve(root,'dist')?path.resolve(dir,'play'):path.resolve(opts.dir)
  fs.mkdirSync(dest,{recursive:true})
  if(dest!==path.resolve(opts.dir))fs.writeFileSync(path.join(dest,'index.html'),html)
  const record={layout:[824,1464],bytes:Buffer.byteLength(html),sources:revised,cssKeys:keys,cssBytes:Buffer.byteLength(panelCSS),panelModuleBytes:Buffer.byteLength(sheets),storagePrefix:'akamatsu-',sprites:manifest.entries.length,voiceCount:voices.length,voiceIds:voices}
  fs.writeFileSync(path.join(dest,'build.json'),JSON.stringify(record,null,2)+'\n')
 }
}
return [inMemory,hudSkin(assets),dialogue,ux(),hero21(),publish]
}

