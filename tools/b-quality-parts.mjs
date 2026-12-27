// Re-use the transparent art layers of our approved B board, independent of actor and data.
import { chromium } from 'playwright-core'
import { mkdirSync,writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as U from '../art/ui-review/kit.mjs'
import { stars, arrow, ring, haze, portrait,cardBack,trio,flecks } from '../art/ui-review/hero.mjs'
const root='art/edo-ui/experience/b-quality', rows=[]
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--mute-audio']})
try {
 const page=await browser.newPage({viewport:{width:640,height:900},deviceScaleFactor:3})
 await page.goto(pathToFileURL(resolve('art/ui-review/render-hero.html')).href)
 await page.addStyleTag({path:resolve('art/ui-review/road.css')})
 await page.addStyleTag({content:`html,body,.hr-stage{background:transparent!important;overflow:visible!important;position:static!important;margin:0!important;transform:none!important}
 #cut{position:absolute;left:40px;top:40px;isolation:isolate;text-align:center}
 #cut .hr-UR{--accent:#eeb95f} #cut .hr-R{--accent:#aff2b4;--accent2:#24634c}
 #cut .hr-grade,#cut .hr-medal{position:absolute;inset:0;width:100%;height:100%;padding:0 6px 0 1px;font:italic 900 21px/32px "Arial Black",Arial,sans-serif;clip-path:polygon(0 0,100% 0,84% 100%,0 100%)}
 #cut .hr-medal{padding:0 3px 0 0;background:linear-gradient(148deg,#fff1ce,var(--accent) 72%,var(--accent2,#b87927));clip-path:polygon(15% 0,100% 0,85% 100%,0 100%)}
 #cut .hr-star{position:absolute;inset:1px;width:34px;height:32px}
 #cut .hr-stars{display:block;position:absolute;inset:0;filter:none}
 #cut .hr-equip{position:static;width:100%;height:100%}
 #cut .hr-nav{top:0;left:0}
 #cut .hr-power{top:0}
 #cut .hr-disc{top:16px}
 `})
 async function layer(name,w,h,body,css=''){
  if(process.argv.includes('--road')&&!name.startsWith('road-')){rows.push({file:'b-'+name+'.webp',w,h});return}
  if(process.argv.includes('--extra')&&!name.startsWith('states-')){rows.push({file:'b-'+name+'.webp',w,h});return}
  await page.evaluate(async({body,css,w,h})=>{
   document.body.innerHTML='<section class="hr-stage"><div id="cut" style="width:'+w+'px;height:'+h+'px">'+body+'</div></section><style>'+css+'</style>'
   await Promise.all([...document.images].map(n=>n.decode()))
   await document.fonts.ready
  },{body,css,w,h})
  const png=await page.screenshot({clip:{x:40,y:40,width:w,height:h},omitBackground:true,animations:'disabled'})
  const data=await page.evaluate(async url=>{
   const img=new Image(); img.src=url; await img.decode()
   const c=document.createElement('canvas'); c.width=img.width;c.height=img.height
   const g=c.getContext('2d');g.drawImage(img,0,0)
   if(!g.getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>96))throw Error('empty layer')
   return c.toDataURL('image/webp',.985).split(',')[1]
  },'data:image/png;base64,'+png.toString('base64'))
  const file='b-'+name+'.webp'
  writeFileSync('ui/assets/'+file,Buffer.from(data,'base64'))
  rows.push({file,w,h})
 }
 for(const q of ['UR','SSR','SR','R']){
  const stem=q.toLowerCase()
  await layer('quality-'+stem,60,32,'<span class="hr-grade hr-'+q+'">'+q+'</span>')
  await layer('medal-'+stem,60,32,'<span class="hr-medal hr-'+q+'">'+q+'</span>')
  for(const off of [false,true])await layer('card-'+stem+(off?'-off':''),92,155,'<div class="hr-unit hr-'+q+(off?' hr-off':'')+'"><div class="hr-pic"></div></div>')
 }
 // The five sectors meet at the star's centre. Boundaries pass through its valleys, never its points.
 // Road progress has a sixth paid step, the central jewel that seals the five rays.
 const corners=['13 11','23 11','26 22','18 27','10 22'],tips=['18 1','35 13','29 33','7 33','1 13']
 function segmented(size,n,red=false){
  const base=stars(+red,1),lit=stars(red?2:1,1)
  if(!n||n===size)return n?lit:base
  const sectors=[]
  for(let i=0;i<Math.min(5,n);i++){
   const a=corners[i],b=corners[(i+1)%5],start=size===5?'18 18':a
   sectors.push('M'+start+' L'+a+' '+tips[i]+' '+b+' Z')
  }
  const paths=sectors.join(' ')
  const detail='<defs><clipPath id="petals"><path d="'+paths+'"/></clipPath></defs><g fill="'+(red?'#ed4332':'#ffc640')+'" stroke="'+(red?'#ffc584':'#ffed91')+'" clip-path="url(#petals)">'+lit.slice(lit.indexOf('<path'),lit.indexOf('</svg>'))+'</g><path d="'+paths+'" stroke="'+(red?'#ffc281':'#fff4a8')+'" stroke-width=".96" stroke-linejoin="round" fill="none"/>'
  return base.replace('</svg>',detail+'</svg>')
 }
 for(const size of [5,6])for(const red of (size===5?[false,true]:[false]))for(let i=0;i<=size;i++)
  await layer('petal-'+size+'-'+i+(red?'-red':''),36,34,segmented(size,i,red))
 for(let i=0;i<6;i++)await layer('bust-cut-'+i,86,121,'<div class="hr-pic">'+portrait(i)+'</div>','#cut .hr-pic{inset:0;background:none;box-shadow:none}#cut .hr-pic:before{display:none}#cut .hr-pic img{top:0}')
 await layer('hero-job',156,26,'<div class="hr-job"></div>','#cut .hr-job{width:156px;height:26px;margin:0}')
 await layer('card-shade',86,149,'<div class="hr-pic">'+haze+'</div>','#cut .hr-pic{inset:0;background:none}#cut .hr-pic:before{display:none}')
 await layer('roster-dark',12,732,'<div class="hr-list"><div class="hr-ink"></div><div class="hr-fadebottom"></div></div>')
 await layer('portrait-shade',12,360,haze)
 await layer('slot-number',21,21,'<span class="hr-slot"></span>','#cut .hr-slot{left:1px;bottom:1px}')
 await layer('dot-ready',18,18,'<i class="hr-dot"></i>','#cut .hr-dot{top:3px;left:3px}')
 await layer('power-frame',160,38,'<div class="hr-power"></div>')
 for(const side of ['left','right'])await layer('hero-arrow-'+side,40,49,arrow(side))
 for(const on of [false,true]){
  const wrap=html=>'<div class="hr-equip '+(on?'':'hr-empty')+'"><div>'+html+'</div></div>'
  await layer('gear-'+(on?'on':'off'),59,59,wrap(''))
  await layer('gear-'+(on?'check':'add'),20,20,wrap('<i>'+(on?'✓':'+')+'</i>'),'#cut .hr-equip>div{background:none;box-shadow:none;width:20px;height:20px}')
 }
 await layer('gear-caption',72,22,'<div class="hr-equip"><b></b></div>','#cut .hr-equip b{height:22px;margin:0}')
 for(const n of ['normal','selected','locked'])await layer('spell-'+n,65,65,'<div class="hr-spell hr-'+n+'"></div>','#cut .hr-spell{top:3px;left:3px}')
 await layer('hero-disc',340,340,ring(U))
 await layer('states-tip',366,161,'<div class="hr-params"><div class="hr-tip"></div></div>','#cut .hr-params{position:static;background:none;box-shadow:none;border:0}#cut .hr-tip{inset:0}')
 await layer('states-pointer',26,15,'<div class="hr-tip"><i></i></div>','#cut .hr-tip{position:static;background:none;box-shadow:none}#cut .hr-tip>i{left:4px;bottom:9px;background:#312419}')
 await layer('states-offer',412,49,'<div class="hr-offer"></div>','#cut .hr-offer{top:0}')
 await layer('states-bar',326,10,U.bar(1),'#cut .u-bar{position:absolute;inset:1px}#cut i{background:none}')
 await layer('states-fill',324,6,U.bar(1),'#cut .u-bar{padding:0;box-shadow:none;background:none;height:6px}')
 await layer('states-crest',28,28,U.crest(28),'#cut{color:#f4dfbb}')
 for(const [i,id] of [153,170,137].entries())
  await layer('road-bust-'+id,86,121,'<div class="hr-pic">'+portrait(i+7)+'</div>','#cut .hr-pic{inset:0;background:none;box-shadow:none}#cut .hr-pic:before{display:none}#cut .hr-pic img{top:0}')
 for(const on of [0,1])await layer('road-step-'+on,21,11,'<div class="hr-perks"><i class="'+(on?'hr-loaded':'')+'"></i></div>','#cut .hr-perks{margin:1px 0}')
 await layer('road-promotion',318,230,'<div class="hr-starup">'+flecks()+'</div>','#cut .hr-starup{inset:0;height:230px}')
 await layer('road-card',230,309,cardBack(U,false,true),'#cut .hr-flip{top:15px}#cut .hr-guide,#cut .hr-foil{display:none}')
 await layer('road-reveal',200,268,cardBack(U,true,true),'#cut .hr-flip{top:7px}#cut .hr-mat>*{display:none}')
 await layer('road-trio',368,318,trio([3,4,'ceremony-aya']),'#cut .hr-trio{inset:0}')
 writeFileSync(root+'/parts.json',JSON.stringify(rows,null,1)+'\n')
 console.log('Exported',rows.length,'hero layers')
}finally{await browser.close()}
