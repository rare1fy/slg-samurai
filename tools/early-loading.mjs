import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'

// Leave the game as a single offline-capable HTML file. The browser parses
// inline module text and CSS in document order even for a deferred module.
// Move the tags before vite-plugin-singlefile expands them to tens of MB.
export default function earlyLoading(){
 let root,mobile
 const read=(file,encoding='utf8')=>readFileSync(resolve(root,file),encoding)
 const data=(file,mime='image/webp')=>'url("data:'+mime+';base64,'+read(file,'base64')+'")'
 const style=(id,css)=>'<style id="'+id+'">'+css+'</style>'
 return {
  name:'samurai-early-loading',enforce:'post',
  configResolved(config){root=config.root;mobile=config.mode==='mobile'},
  transformIndexHtml:{order:'post',handler(html){
   if(!html.includes('<!-- entry-shell -->'))return
   const viewport=read('src/game.css').split('/* end of shared entry viewport */')
   if(viewport.length!==2)throw Error('Missing shared loader viewport')
   // The web build preloads the real cover before the app and stylesheet.
   // Only use the tiny inline image on a failed request, never blow it up
   // while waiting for the full-size art. Offline keeps its streamed preview.
   const preview=data('src/loading-preview.webp')
   const full='data:image/webp;base64,'+read('src/loading-bg.webp','base64')
   // Preload the first-second chase footsteps and opening foley right after the
   // cover so Web Audio fetch(url) hits the browser preload cache on cold start
   // with matching CORS same-origin credentials instead of issuing a second request.
   const openingAudio=[
    ['src/audio/walk.mp3','audio/mpeg'],
    ['src/audio/fx/cloth.ogg','audio/ogg'],
    ['src/audio/fx/plank.ogg','audio/ogg'],
    ['src/audio/fx/grain.ogg','audio/ogg'],
   ]
   const audioPreload=mobile?openingAudio.map(([file,mime])=>
    `<link rel="preload" as="fetch" crossorigin="anonymous" href="data:${mime};base64,${read(file,'base64')}">`
   ).join(''):''
   const preload=mobile?`<link rel="preload" as="image" fetchpriority="high" href="${full}" onerror="document.documentElement.classList.add('entry-cover-failed')">${audioPreload}`:''
   const firstCover=mobile?'.entry-cover-failed #loading .ld-art{background-image:var(--entry-cover,none),'+preview+'}':'#loading{--entry-cover:'+preview+'}'
   const shell=style('entry-shell',viewport[0]+read('src/entry.css')+
    '[hidden]{display:none!important}'+firstCover)
   const fonts=style('entry-fonts',`
    @font-face{font-family:EntryKai;src:${data('src/fonts/entry-kai.woff','font/woff')} format('woff');font-weight:600;font-display:swap}
    @font-face{font-family:EntryReading;src:${data('src/fonts/entry-reading.woff','font/woff')} format('woff');font-weight:500;font-display:swap}
    #play #loading{--script:EntryKai,KaiTi,STKaiti,serif;--reading:EntryReading,"Microsoft YaHei",sans-serif}
   `)
   const branding=read('art/edo-ui/runtime/story-pass.css').match(/^#play #loading\b[^{}]*\{[^{}]*\}/gm)
   if(!branding)throw Error('Missing loading artwork skin')
   const brand=style('entry-brand',`#loading{
    --edo-cast-mon:${data('ui/assets/crest.webp')};--edo-b-seal:${data('ui/assets/b-seal.webp')};
    --edo-b-tag:${data('ui/assets/b-tag.webp')};--edo-b-gold:${data('ui/assets/b-gold.webp')}
   }`+branding.join('\n'))
   const cover=style('entry-cover','#loading{--entry-cover:url("'+full+'")}')
   const end=html.indexOf('</head>'),payload=[]
   const head=html.slice(0,end).replace(/<script\b[^>]*type="module"[^>]*><\/script>|<link\b[^>]*rel="stylesheet"[^>]*>|<style id="edo-skin">[\s\S]*?<\/style>/g,tag=>{
    payload.push(tag)
    return ''
   })
   return head.replace('<!-- entry-shell -->',()=>shell+preload+(mobile?cover:''))+html.slice(end)
    .replace('<!-- entry-cover -->',()=>fonts+brand+(mobile?'':cover)+payload.join('\n'))
  }},
  generateBundle:{order:'post',handler(_,bundle){
   const html=bundle['index.html']?.source
   if(typeof html!=='string')return
   const start=html.indexOf('id="ld-progress"')
   if(start<0||start>32*1024||html.indexOf('<script type="module"')<start||html.indexOf('id="edo-skin"')<start)
    throw Error('The entry UI must be visible before the single-file payload')
  }}
 }
}
