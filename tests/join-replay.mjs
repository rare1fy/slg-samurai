// Rehearse the five cinematic takes, without the save game or the two interactive evidence tests.
import {build} from 'esbuild'
import {audioSource} from '../audio-source.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const entry=`
import {openJoin} from './src/join-scene'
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
document.fonts.load('16px "West Gate Kai"').then(()=>play(['pay','post','range','join'].includes(part)?part:'entry'))
`
const script=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,minify:true,write:false,
plugins:[{name:'audio',setup(b){b.onLoad({filter:/cast-art\.ts$/},()=>({contents:'export const busts='+JSON.stringify(Object.fromEntries([141,170].map(id=>[id,'data:image/webp;base64,'+readFileSync('art/edo-cast/busts/'+id+'.webp').toString('base64')]))),loader:'js'}));b.onLoad({filter:/audio-bank\.ts$/},()=>({contents:audioSource(true),loader:'js'}))}}],
loader:{'.css':'empty','.png':'dataurl'}})).outputFiles[0].text
const font=readFileSync('src/fonts/land.woff').toString('base64')
const license=readFileSync('src/fonts/OFL.txt','utf8').replaceAll('--','—')
const css=['game','land-scenes','join-scene'].map(k=>readFileSync('src/'+k+'.css','utf8')).join('\n').replace('./fonts/land.woff','data:font/woff;base64,'+font)
mkdirSync('dist',{recursive:true})
writeFileSync('dist/赤松招贤录.html',`<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>赤松招贤录 · 演出回看</title>
<!-- ${license} -->
<style>${css}#play>button{position:absolute;top:45%;left:25%;width:50%;font:700 5cqw KaiTi,"West Gate Kai",serif}</style>
<main id=play></main><script>${script.replaceAll('</script','<\\/script')}</script>`)

