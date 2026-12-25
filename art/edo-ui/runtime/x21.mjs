// Runtime adaptations for the X21 interaction boards. No Figma artwork is bundled.
function replace(s,a,b){
 if(!s.includes(a))throw new Error('X21 接入位置改变 '+a)
 return s.replace(a,()=>b)
}
export default function ux(){
 return {name:'edo-x21',enforce:'pre',transform(source,id){
   const f=id.split('?')[0].replaceAll('\\','/')
   let s=source.replaceAll('\r\n','\n')
   if(f.endsWith('/src/panels.ts')){
    s="import {contents} from '/art/edo-ui/runtime/supplies.ts'\n"+s
    const a=s.indexOf(" if(id==='背包')"),b=s.indexOf(" if(id==='记录'",a)
    if(a<0||b<0)throw new Error('背包入口已改变')
    s=s.slice(0,a)+" if(/^(待办|搜索|攻城|找寻-|背包|囊-|资材-|总览-|短缺-|折兑-|入库单-)/.test(id))return contents(s,id)\n"+s.slice(b)
    s=replace(s,"button('建造-'+k,s.order?", "button((can&&!s.order&&!enough(s,c)?'短缺-':'建造-')+k,s.order?")
    s=replace(s,"!enough(s,c)?'材料不够'", "!enough(s,c)?(can?'查看缺口':'材料不够')")
    s=replace(s,"!!s.order||!enough(s,c)","!!s.order||!can&&!enough(s,c)")
   }else if(f.endsWith('/src/main.ts')){
    s=replace(s,"let insidePanel=false",`sheet.addEventListener('input',e=>{
 const t=e.target
 if(!(t instanceof HTMLInputElement)||!t.dataset.targets)return
 const target=t.dataset.targets.split(' ')[Number(t.value)] as Site
 if(sites[target])dialog.querySelector('output')!.textContent='Lv.'+sites[target].level
})
sheet.addEventListener('change',e=>{
 const t=e.target
 if(!(t instanceof HTMLInputElement)||!t.dataset.targets)return
 const target=t.dataset.targets.split(' ')[Number(t.value)] as Site
 if(sites[target])act('找寻-'+target)
})
let insidePanel=false`)
    s=replace(s,'function refreshSlot(next?:State){','let skipSupplyConfirm=false\nfunction refreshSlot(next?:State){\n skipSupplyConfirm=false')
    s=replace(s,"const previous=page\n close()",`const previous=page
 const accepted=id.startsWith('兑付-')&&dialog.querySelector<HTMLInputElement>('#pack-mute')?.checked
 if(id==='兑换')id='折兑-1'
 if(skipSupplyConfirm&&id.startsWith('折兑-'))id='兑付-'+id.slice(3)
 close()
 if(id.startsWith('兑付-')){
  const [,count,kind,lot]=id.split('-'),n=Number(count)
  if(!free(s)||!Number.isSafeInteger(n)||n<1||s.stock.jade<3*n){fx('uiDeny');toast('勾玉不足');show('背包');return}
  if(accepted)skipSupplyConfirm=true
  s.stock.jade-=3*n;s.stock.wood+=60*n;s.stock.food+=60*n
  fx('collect');note(s,'稻米 +'+60*n+'　木材 +'+60*n);save()
  show('入库单-'+n+(kind==='l'?'-l-'+lot:''));return
 }
`)
    s=replace(s,"else if(id==='兑换'&&s.stock.jade>=3){fx('collect');s.stock.jade-=3;s.stock.wood+=60;s.stock.food+=60;msg='稻米 +60  木材 +60'}","")
    s=replace(s,"msg='已收下贺礼'","msg='已收下贺礼';show('入库单-gift')")
    s=replace(s,"msg='已恢复体力'","msg='已恢复体力';show('囊-特殊-herb')")
    s=replace(s,"if(key==='escape'){if(page)fx('uiBack');close();return}",`if(key==='escape'){
  if(page)fx('uiBack')
  if(page.startsWith('囊-')&&page.split('-')[2]){show(page.split('-').slice(0,2).join('-'));return}
  if(/^(总览-|折兑-|短缺-|入库单-)/.test(page)){
    const action=dialog.querySelector<HTMLButtonElement>('#heading button')?.dataset.act
    if(action&&action!=='关'){act(action);return}
  }
  close();return
 }`)
   }else return
   return {code:s,map:null}
 }}
}
