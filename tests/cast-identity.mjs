// Run after npm run build:review. The HTML check covers the offline data URLs,
// not just files on the developer's machine.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {avatars,busts,fulls,raiderFaces} from '../src/cast-art.ts'
import {roster} from '../art/edo-cast/roster.js'
import {scenes} from '../src/story.ts'
import {acting,expression,officeActs} from '../src/expressions.ts'
import {createRoster,Skirmish} from '../src/battle/combat.ts'
const cast=[147,142,149,170,153,137,135,158,173,172,130,165,152,168]
const files=new Map()
function file(url,...mirrors){
 assert.ok(url,'missing character art')
 const bytes=readFileSync(fileURLToPath(url))
 assert.equal(bytes.subarray(8,12).toString(),'WEBP')
 for(const path of mirrors)assert.ok(bytes.equals(readFileSync(path)),path+' diverged')
 const key=bytes.toString('base64')
 assert.ok(!files.has(key),url+' is a duplicate of '+files.get(key))
 files.set(key,url)
}
const ui='ui/assets/'
for(const id of [...cast,143,145,133]){
 const mirrors=[ui+'agent-'+id+'.webp'].filter(p=>existsSync(p))
 if(id===170)mirrors.push(ui+'ceremony-aya.webp')
 if(id===142||id===149){
  const k=id===142?4:5
  mirrors.push(ui+'hero-bust-'+k+'.webp')
  file(fulls[id],ui+'hero-full-'+k+'.webp')
  file(avatars[id],ui+'hero-face-'+k+'.webp')
 }
 file(busts[id],...mirrors)
}
file(avatars[130],ui+'ceremony-aid.webp')
file(avatars[135])
for(const [who,beats] of Object.entries(officeActs)){
 const seen=new Set()
 for(const [mood,cues] of Object.entries(beats))for(const cue of cues){
  const [scene,n]=cue.split('_')
  assert.equal(scenes[scene]?.lines[+n]?.[0],who,'speaking role at '+cue)
  assert.equal(expression(who,scene,+n),mood)
  assert(acting[mood])
  assert(!seen.has(cue))
  seen.add(cue)
 }
}
for(const v of Object.values(acting))file(v)
for(const [a,b] of [[142,143],[149,145],[173,133]]){
 const info=i=>roster.get(String(i))
 for(const field of ['profile','hair','skin','fullName'])assert.equal(info(a)[field],info(b)[field])
 assert.notEqual(info(a).main,info(b).main)
}
for(const [speaker,beat,line,expected] of [
 ['soji','3',0,undefined],['soji','6',0,'report'],['soji','37',2,undefined],
 ['elder','32',2,'pleased'],['elder','32',5,'alarmed'],['lord','37',0,undefined],['lord','37',1,'command'],
 ['lord','11',0,'inquiry'],['lord','11',1,undefined],['gang','6',1,'angry'],['gang','14',1,'defiant'],['gang','19',1,undefined],
 ['carpenter','11',1,undefined],['hunter','hunter',0,'wounded'],['hunter','recover',0,undefined],
 ['aya','trial_offer',0,'smile'],['aya','p3-0',0,'alarm'],['aya','p3-0',1,undefined],['aya','p3-0',3,'alarm']
])assert.equal(expression(speaker,beat,line),expected)
assert(raiderFaces[128]&&!busts[128])
for(const [stage,opponent] of [[7,'128'],[1],[2],[4,'165'],[4,'127'],[5,'126'],[8,'159'],[8,'171'],[10,'160'],[12,'166'],[13,'126']]){
 const o={stage,title:'',opponent,road:stage>=4,guided:true,boss:stage===12||stage===7,force:0}
 const r=createRoster();r.slots.fill(-1)
 const enemies=new Skirmish(o,r).units.filter(u=>!u.ally)
 const lead=enemies.find(u=>u.boss)||enemies[0]
 assert.equal(lead.role,opponent||'155')
 assert.ok(busts[+lead.role]||raiderFaces[+lead.role])
 assert.ok(!enemies.some(u=>['genji','ronin','gang','138','142','149'].includes(u.role)))
}
const offline=readFileSync(process.env.SAMURAI_HTML||'dist/index.html','utf8')
for(const [encoded,url] of files)assert.ok(offline.includes(encoded),'offline package did not embed '+url)
assert(offline.includes(readFileSync(fileURLToPath(raiderFaces[128])).toString('base64')),'missing 1-4 commander in formation')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const bad=await page.evaluate(async entries=>{
  const bad=[]
  for(const [body,url] of entries){
   const im=new Image()
   im.src='data:image/webp;base64,'+body
   await im.decode()
   const c=document.createElement('canvas'),w=c.width=im.width,h=c.height=im.height
   const ctx=c.getContext('2d')
   ctx.drawImage(im,0,0)
   const px=ctx.getImageData(0,0,w,h).data
   let gutter=true,ink=0
   for(let i=0;i<w*h;i++)if(px[4*i+3]>48){
    if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1)gutter=false
    ink++
   }
   if(!gutter||ink<w*h*.12||ink>w*h*.97)bad.push(url)
  }
  return bad
 },[...files])
 assert.deepEqual(bad,[])
}finally{await browser.close()}
console.log('Verified',cast.length,'identities,',files.size,'offline images, transparent edges, costume changes, expressions and enemy portraits.')
