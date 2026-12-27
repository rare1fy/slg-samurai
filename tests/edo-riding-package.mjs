// Check the distribution, including what the UI editor actually ships.
// Historical reference notes and image review folders are intentionally out of scope.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8')
const retired=/牛仔|套牛|牛群|套索|野牛|牛犊|抛绳|甩绳|驯烈马|绕桶|赶牛|绳套|套马|赏金猎人|chase-loop|chase_loop|livestock|cowboy|lariat/
const ui=JSON.parse(read('ui/layout.json'))
for(const file of ['chase-net.png','chase-bow.png','rider-stable.webp','fair-0.webp','fair-1.webp','fair-2.webp']){
 assert(ui.assets['assets/'+file],file)
}
for(const screen of ['fair_chase','fair_ride','fair_main','fair_preview','building_service'])assert(ui.screens[screen],screen)
for(const f of ['ui/layout.json','docs/城外试玩入口.html',...readdirSync('dist').filter(f=>f.endsWith('.html')).map(f=>'dist/'+f)]){
 const html=read(f)
 const match=html.match(retired)
 assert(!match,f+' includes '+match?.[0])
 if(f==='dist/index.html'||f==='dist/城外试玩.html'){
  for(const term of ['流镝马','御马术','回旗竞速','靠近木靶时放箭','靠近逃犯时撒网','fair_ride','chase_bow','chase_net']){
   assert(html.includes(term),f+' missing '+term)
  }
  for(const file of ['chase-net.png','chase-bow.png','rider-stable.webp','fair-0.webp','fair-1.webp','fair-2.webp']){
   assert(html.includes(readFileSync('ui/assets/'+file).toString('base64')),f+' missing '+file)
  }
 }
}
assert(readFileSync('art/edo-ui/play/index.html').equals(readFileSync('dist/index.html')))
console.log('Verified 6 embedded textures, 3 festival events, both chase modes, editor, previews and main package mirror.')
