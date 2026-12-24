const main=document.querySelector('main')
const figures=Array.from(main.children)
const views={all:['city','world','prison'],fte:['opening','lumber']}
function show(id){
 const names=views[id]||[id]
 main.style.setProperty('--n',names.length)
 figures.forEach(f=>f.hidden=!names.includes(f.id))
 for(const b of document.querySelectorAll('button[data-id]'))b.classList.toggle('active',b.dataset.id===id)
 main.scrollLeft=0
 document.querySelector('footer').textContent=id==='fte'?
 '收监　／　建造制材所　·　仅演示选定任务的入口显隐':
 '功能位置预览　·　点右下角切换主城与世界，点斗笠查看监狱。蓝框可对照原 LA 布局。'
}
document.querySelectorAll('[data-id],[data-page]').forEach(b=>{
 b.onclick=()=>show(b.dataset.id||b.dataset.page)
 if(b.dataset.page)b.onkeydown=e=>{if(e.key==='Enter')b.onclick()}
})
document.querySelector('#overlay').onclick=function(){
 this.classList.toggle('active',document.body.classList.toggle('compare'))
}
show('all')
