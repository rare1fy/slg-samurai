// Rebuild the local review index. Raw captures remain outside the game bundle.
import fs from 'node:fs'
const dir='.local/mumu-flow/'
const log=fs.readFileSync(dir+'notes.md','utf8')
const sections=log.replace('## 悬赏单','- 037 总部升至二级，画面退黑，接街道背后跟马的登场镜头。录屏中断，不能依据单张截图确定完整机位。\n## 悬赏单').replace('## Cassie 招募',`- 052–053 比对后自动回案桌。画面展示验痕报告、取证与证物袋。向上推动下方报告，重合处痕迹变绿，收回纸张。只确认操作方向，未记录准确触摸起止坐标。
- 054–056 回到主观镜头。桌上出现红色收押按钮，点击后盖章，视线移向右侧牢门。转黑，切回室内高机位，交付赏金，右上角叠出已捕的悬赏单。见 232151 与 232330 两段录像。
## Cassie 招募`).split(/^## /m).slice(1)
const entries=sections.map(s=>s.split(/^### 阻断核对/m)[0]).flatMap(s=>{
 const [title,...lines]=s.trim().split('\n')
 return lines.map(l=>l.trim().replace(/^- /,'')).map(body=>({title:title.trim(),body,n:Number(body.match(/^(?:live → )?(\d{3,})/)?.[1])})).filter(a=>a.n)
})
const pics=fs.readdirSync(dir).filter(f=>/^step\d{3,}\.png$/.test(f)&&fs.statSync(dir+f).size>3000).sort((a,b)=>parseInt(a.slice(4))-parseInt(b.slice(4)))
const videos=fs.readFileSync(dir+'capture/times.txt','utf8').trim().split('\n').map(l=>l.split(' ')).map(([file,time,duration,count,fps])=>({file:file.replace('.h264','.mp4'),start:+time,end:+time+Number(duration),count:+count,fps:+fps})).filter(v=>fs.existsSync(dir+'capture/'+v.file))
// Link commands by their send time, not by the eventual PNG write. Varying
// emulator FPS means a wall-clock offset alone isn't a reliable MP4 seek.
const inputs=new Map()
if(fs.existsSync(dir+'actions_388.tsv')){
 for(const line of fs.readFileSync(dir+'actions_388.tsv','utf8').trim().split('\n')){
  const [n,time,cmd,delay]=line.trim().split('\t')
  if(!time||!cmd)continue
  const [verb,kind,...args]=cmd.split(' ')
  const attempts=(inputs.get(+n)?.attempts??0)+1
  inputs.set(+n,{time,kind:verb==='observe'?'observe':kind,args:args.map(Number),delay:+delay,attempts})
 }
}
const prefix=Buffer.from([0,0,1])
function seek(v,delta){
 const base=dir+'capture/'+v.file.slice(0,-4)
 if(!fs.existsSync(base+'.offsets')||!fs.existsSync(base+'.h264'))return
 if(!v.map){
  const buf=fs.readFileSync(base+'.h264')
  // Only count first slices of H.264 pictures (first_mb_in_slice == 0).
  const starts=[]
  for(let n=buf.indexOf(prefix);n>=0;n=buf.indexOf(prefix,n+3)){
   const type=buf[n+3]&31
   if((type===1||type===5)&&(buf[n+4]&128))starts.push(n)
  }
  v.map=[]
  if(starts.length!==v.count)return
  let k=0
  for(const row of fs.readFileSync(base+'.offsets','utf8').trim().split('\n')){
   const [seconds,end]=row.split(' ').map(Number)
   while(k<starts.length&&starts[k]<end)k++
   v.map.push([seconds,k])
  }
 }
 const location=v.map.find(q=>q[0]>=delta)
 if(location)return Math.max(0,Math.floor((location[1]/v.fps-1.2)*10)/10)
}
const data=pics.map((file,j)=>{
 const n=Number(file.slice(4,-4)),entry=entries.filter(e=>e.n<=n).at(-1)
 const input=inputs.get(n)
 const stamp=input?Date.parse(input.time)*.001:fs.statSync(dir+file).mtimeMs*.001
 const video=videos.find(v=>stamp>=v.start&&stamp<v.end)
 return {n,file,input,body:entry?.body,title:entry?.title,video:video?.file,at:video&&input?seek(video,stamp-video.start):undefined}
})
const body=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>赤松町 | 实机核对</title>
<style>
*{box-sizing:border-box}html{background:#ede8db;color:#1a303a;font:16px/1.72 "Microsoft YaHei",sans-serif}
body{margin:auto;max-width:1240px;padding:24px}h1,h2{font:700 28px/1.3 KaiTi,serif;margin:8px 0 18px}h1{font-size:34px}
.top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-bottom:1px solid #bba884;margin-bottom:20px}a{color:#8f3724;text-decoration-thickness:1px;text-underline-offset:4px}small{letter-spacing:.08em;color:#695943}
main{display:grid;grid-template-columns:minmax(260px,39%) auto;gap:30px}figure{margin:0;padding:8px;background:#202e35;align-self:start;border-radius:7px;text-align:center}figure img{max-width:100%;max-height:72vh;display:block;margin:auto}article{min-width:0}
button,select,input{font:inherit;border-radius:4px;border:1px solid #a49174;padding:6px 12px;background:#fff9eb;color:#142e3b;cursor:pointer}
button:hover,button.sel{background:#1c4148;color:white}select{max-width:100%}input{width:100%;accent-color:#943e2c}
#strip{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}#strip button{min-width:51px;font:14px/1.2 Consolas,monospace;padding:7px}
#note{margin:18px 0;padding:12px 16px;background:#fff9ec;border-left:4px solid #a5462c;min-height:130px}
nav{display:flex;gap:10px;align-items:center;flex-wrap:wrap}#num{font:600 16px Consolas,monospace;margin-right:auto}
footer{border-top:1px solid #bba884;padding:14px 0;font-size:14px;margin-top:22px}footer p{margin:6px 0}
@media(max-width:690px){body{padding:12px}main{display:block}figure{margin-bottom:16px}figure img{max-height:43vh}#note{min-height:0}h1{font-size:26px}}
[hidden]{display:none!important}#full{display:inline-block;position:relative;vertical-align:top}#gesture{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#operation{margin:16px 0;color:#15464d;font-weight:bold;font-variant-numeric:tabular-nums}#moment{margin-top:8px;color:#fff6cf;font-size:13px}button:disabled{opacity:.45;cursor:default}
</style><div class="top"><div><small>赤松町　/　流程与镜头记录</small><h1>从保卫农场开始</h1></div><nav><a href="城外试玩入口.html">分段试玩</a><a href="奉行所经营观察.md">经营实录</a><a href="地格推进实录.md">推格实录</a><a href="演出核对说明.md">武士版对照</a><a href="../.local/mumu-flow/notes.md">操作原记</a><a href="../dist/赤松招贤录.html">招贤回放</a></nav></div>
<main><figure><a id="full"><img id="shot" alt="本机实玩截图"><svg id="gesture" viewBox="0 0 720 1280"></svg></a><div id="moment"></div></figure><article>
<nav><select id="group" aria-label="章节"></select><span id="num"></span></nav>
<div id="operation"></div>
<nav id="actions"><button id="pre">上张截图与手势</button><button id="post">操作后</button><button id="jump">下个操作 ↓</button></nav>
<div id="note"></div>
<nav><button id="prev">← 上一帧</button><button id="next">下一帧 →</button><a id="video">打开同一时段的录屏</a></nav>
<input type="range" id="track" aria-label="浏览截图" min="0" step="1">
<div id="strip"></div>
<small>用方向键逐张切换，点击画面查看 720 × 1280 原图。操作原记按连续镜头分组。等待时间包含手动记录的停顿。</small>
<footer><p>录屏按文件时间关联，第 388 步起记录指令发送时间，手势叠在前一张截图上，动画期间界面可能已变化。可定位的片段按收帧记录预留约一秒，部分片段丢帧或变速。哈兰骑马登场的中段缺片，未把截屏间隔当作剧情时长。</p>
<p><a href="../.local/mumu-flow/farm-review.md">农场战逐镜</a>　<a href="../.local/mumu-flow/worker-review.md">招工与升级逐镜</a>　<a href="../.local/mumu-flow/touchlog.tsv">后段操作时间</a>　<a href="../.local/mumu-flow/actions_388.tsv">手势原记</a></p>
<p>此页只读取本机留档。游戏包没有引用这些截图或录像。</p></footer>
</article></main>
<script>
const items=${JSON.stringify(data).replaceAll('<','\\u003c')},base='../.local/mumu-flow/',el=id=>document.getElementById(id),titles=[...new Set(items.map(x=>x.title))]
const group=el('group'),track=el('track'),strip=el('strip')
titles.forEach(t=>group.add(new Option(t,t)));track.max=items.length-1
let idx=0
const acted=x=>x?.input&&x.input.kind!=='observe'
function draw(before){
 const cur=items[idx],v=cur.input
 before=!!before&&!!idx&&!!acted(cur)
 const shown=before?items[idx-1]:cur
 el('full').href=el('shot').src=base+shown.file
 el('moment').textContent='第 '+shown.n+' 步  ·  '+(before?'上一张截图与发送的手势':acted(cur)?'输入后截图':'实机画面')
 el('pre').disabled=!acted(cur)||!idx
 el('pre').classList.toggle('sel',before);el('post').classList.toggle('sel',!before)
 el('post').textContent=acted(cur)?'操作后':'当前截图'
 el('actions').hidden=!v
 el('jump').disabled=items.findIndex((q,i)=>i>idx&&acted(q))<0
 el('gesture').replaceChildren()
 if(!v){el('operation').textContent='';return}
 const [x,y,u,w,ms]=v.args
 const label=v.kind==='tap'?'点按 ('+x+', '+y+')':v.kind==='swipe'?'拖动 ('+x+', '+y+') → ('+u+', '+w+')　'+ms+' 毫秒':'观察画面 · 没有发送手势'
 el('operation').textContent=v.time.slice(11,23)+'　'+label+(v.attempts>1?'　共尝试 '+v.attempts+' 次':'')
 if(!before)return
 const ring='<circle cx="'+x+'" cy="'+y+'" r="30" fill="#ffd34055" stroke="#fff" stroke-width="5"/><circle cx="'+x+'" cy="'+y+'" r="23" fill="none" stroke="#dc3823" stroke-width="7"/>'
 const arrow=v.kind!=='swipe'?'':'<path d="M'+x+' '+y+'L'+u+' '+w+'" stroke="white" stroke-width="15"/><path d="M'+x+' '+y+'L'+u+' '+w+'" stroke="#dc3823" stroke-width="8"/><path d="M0 0L-45 -20L-37 0L-45 20Z" transform="translate('+u+' '+w+') rotate('+Math.atan2(w-y,u-x)*180/Math.PI+')" fill="#dc3823" stroke="#fff" stroke-width="3"/>'
 el('gesture').innerHTML=arrow+ring
}
el('pre').onclick=()=>draw(true);el('post').onclick=()=>draw(false)
el('jump').onclick=()=>{const j=items.findIndex((q,i)=>i>idx&&acted(q));if(j>=0){show(j);draw(true)}}
function show(i){
 idx=Math.min(items.length-1,Math.max(0,i));const x=items[idx]
 draw(false)
 el('note').textContent=x.body;el('num').textContent=String(x.n).padStart(3,'0')+' / '+items.length
 group.value=x.title;track.value=idx
 el('video').hidden=!x.video;if(x.video){
  el('video').href=base+'capture/'+x.video+(x.at==null?'':'#t='+x.at)
  el('video').textContent=x.at==null?'打开同时段录屏':'查看动作附近的录屏'
 }
 strip.replaceChildren();items.forEach((y,j)=>{if(x.title!==y.title)return;const b=document.createElement('button');b.textContent=String(y.n).padStart(3,'0');b.className=j===idx?'sel':'';b.onclick=()=>show(j);strip.append(b)})
 history.replaceState({},'', '#'+x.n)
}
el('prev').onclick=()=>show(idx-1);el('next').onclick=()=>show(idx+1)
group.onchange=()=>show(items.findIndex(x=>x.title===group.value))
track.oninput=()=>show(Number(track.value))
window.onkeydown=e=>{if(e.target===track||e.target===group)return;if(e.key==='ArrowLeft')show(idx-1);if(e.key==='ArrowRight')show(idx+1)}
show(items.findIndex(x=>x.n===Number(location.hash.slice(1))))
</script></html>`
fs.writeFileSync('docs/演出与交互核对.html',body)
console.log(data.length,'screens',sections.length,'chapters',videos.length,'recordings')
