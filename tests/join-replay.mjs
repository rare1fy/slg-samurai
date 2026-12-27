// Rehearse the five cinematic takes, without the save game or the two interactive evidence tests.
import {build} from 'esbuild'
import {replayCss} from './replay-css.mjs'
import {dirname,resolve} from 'node:path'
import {audioSource} from '../audio-source.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const entry=`
import {openJoin} from './src/join-scene'
import {loadGameFonts} from './src/pxui/typography'
const host=document.querySelector('main')
function play(part){
 host.replaceChildren()
 openJoin(host,part,()=>{},answer=>{
  if(answer==='inspect'){play('pay');return}
  const b=document.createElement('button')
  b.textContent='重看演出';b.onclick=()=>play('entry');host.append(b)
 })
}
const part=location.hash.slice(1)
loadGameFonts().then(()=>play(['pay','post','range','join'].includes(part)?part:'entry'))
`
// Resolve the same local expression images that Vite embeds in the main game.
const script=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,minify:true,write:false,
plugins:[{name:'replay-resources',setup(b){
 b.onLoad({filter:/expressions\.ts$/},({path})=>({
  contents:readFileSync(path,'utf8').replace(/new URL\('([^']+\.webp)',\s*import\.meta\.url\)\.href/g,
   (_,file)=>JSON.stringify('data:image/webp;base64,'+readFileSync(resolve(dirname(path),file),'base64'))),
  loader:'ts'
 }))
 b.onLoad({filter:/cast-art\.ts$/},()=>({contents:'export const busts='+JSON.stringify(Object.fromEntries([141,170].map(id=>[id,'data:image/webp;base64,'+readFileSync('art/edo-cast/busts/'+id+'.webp').toString('base64')]))),loader:'js'}))
 b.onLoad({filter:/audio-bank\.ts$/},()=>({contents:audioSource(true),loader:'js'}))
}}],
loader:{'.css':'empty','.png':'dataurl'}})).outputFiles[0].text
const license=readFileSync('src/fonts/OFL.txt','utf8').replaceAll('--','—')
const css=replayCss('join-scene')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/赤松招贤录.html',`<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>赤松招贤录 · 演出回看</title>
<!-- ${license} -->
<style>${css}#play>button{position:absolute;top:45%;left:25%;width:50%;font:700 5cqw var(--script)}</style>
<main id=play></main><script>${script.replaceAll('</script','<\\/script')}</script>`)

