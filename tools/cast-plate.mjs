// Review plate only. Render the shared in-game actor meshes at portrait scale.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
const office=process.argv.includes('--office'),hearing=process.argv.includes('--case')
const watch=process.argv.includes('--watch'),fugitives=process.argv.includes('--fugitives')
const output=process.env.CAST_OUT||'art/edo-ui/experience/'+(watch||fugitives?'edo-watch':office||hearing?'edo-office':'edo-acting')
mkdirSync(output,{recursive:true})
const script=await build({bundle:true,format:'iife',write:false,logLevel:'error',
 stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
 import * as T from 'three'
 import {Person} from './src/engine/people.ts'
 import {roster} from './art/edo-cast/roster.js'
 import {speakFace} from './art/edo-cast/face.js'
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setSize(468,445,false)
 const scene=new T.Scene()
 const office=[
  ['141','inquiry',0,.06,.24],['147','smile',.13,-.04,-.23],
  ['139','pleased',.3,0,.28],['138','idle',0,-.05,-.27],
  ['141','command',.8,-.04,.17],['147','report',.49,.01,-.27],
  ['139','alarmed',.58,-.07,.1],['132','talk',.12,.04,.32]
 ]
 const hearing=[
  ['128','battle',0,-.08,.29],['128','talk',.6,-.1,-.3],['129','idle',0,0,0],['147','smile',0,0,-.32],
  ['171','angry',.3,0,.02],['171-held','angry',0,0,.26],['171-cell','talk',.45,0,-.35],['171-wood','idle',0,0,.14]
 ]
 const base=[
  ['145','soft',.31,.15,.26],['143','defiant',.63,-.15,-.32],
  ['138','talk',.33,-.03,-.28],['139','idle',0,.04,.32],
  ['132','angry',.44,0,.27],['170','smile',0,.01,-.24],
  ['115-work','idle',0,.03,.26],['153','wounded',.25,.09,-.2]
 ]
 const extra=Array.from(roster.keys()).filter(key=>key.startsWith('${watch?'watch':'escape'}-'))
   .map((id,i)=>[id,'idle',0,0,i%2?-.26:.26])
 for(const [id,tone,open,tilt,yaw] of ${watch||fugitives?'extra':hearing?'hearing':office?'office':'base'}){
  const fig=document.createElement('figure'),title=document.createElement('figcaption')
  const person=new Person(scene,id)
  if(${watch}&&person.spear)person.spear.visible=false
  person.pose(0,0,yaw,2.12)
  person.head.rotation.x+=tilt
  speakFace(person.head,tone,2.12,open)
  const target=person.head.getWorldPosition(new T.Vector3())
  target.y+=${watch||fugitives?'-.098':'.055'}
  const camera=new T.OrthographicCamera(-.424,.424,.403,-.403,.01,30)
  if(${watch||fugitives}){camera.zoom=.8;camera.updateProjectionMatrix()}
  camera.position.copy(target).add(new T.Vector3(0,.27,5))
  camera.lookAt(target)
  renderer.render(scene,camera)
  const image=new Image()
  image.src=renderer.domElement.toDataURL()
  title.textContent=roster.get(id.replace('-held','')).fullName+(${watch||fugitives}?' · '+id.split('-')[1]:'')
  fig.append(image,title)
  document.querySelector('main').append(fig)
  scene.remove(person.root)
 }
 renderer.dispose()`}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:660}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(`<!doctype html><meta charset=utf-8><style>
 body{background:#ede7d9;color:#252d36;margin:0;padding:24px 30px;font:18px 'Microsoft YaHei',sans-serif}
 header{color:#93371f;font:600 26px KaiTi,serif;display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}
 small{color:#62594f;font:16px 'Microsoft YaHei',sans-serif}
 main{display:grid;grid-template-columns:repeat(${watch||fugitives?6:4},1fr);gap:8px}
 figure{margin:0}img{display:block;width:100%;background:radial-gradient(ellipse at center,#8c999c,#3d4958)}
 figcaption{text-align:center;line-height:38px;font-weight:700}
 </style><header>赤松奉行所　·　场内人物<small>游戏模型近景　／　表情与换装检查</small></header><main></main>`)
 await page.addScriptTag({content:script.outputFiles[0].text})
 if(errors.length)throw Error(errors.join(' | '))
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
 await page.screenshot({path:output+(watch?'/同心班次.png':fugitives?'/追缉人物.png':hearing?'/案犯与木场.png':office?'/奉行所人物.png':'/场内人物.png'),fullPage:true})
}finally{await browser.close()}
