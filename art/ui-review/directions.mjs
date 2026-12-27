import {sakuraIcon} from './sakura-icons.mjs'
// Native Chinese typography, layered concept comps. No game state is read or written.
const titles=['玄铁金漆','浮世朱印','琉璃青金','松风玉璧','樱庭晴昼']
const letters='abcde'
import {estate,arc} from './estate.mjs'
import {chapterStates} from './chapter-states.mjs'
const realicons=['alliance','armor','bag','blade','bow','build','city','clinic','coin','drum','fan','food','gem','gift','herb','hero','horse','iron','lantern','lock','mail','potion','quest','ronin','search','slips','stamp','star','sword','time','wood','world']
const cut=(name)=>'../edo-ui/slices/webp/icon-'+name+'.webp'
const timer='<svg width="12" height="12" viewBox="0 0 24 24"><g stroke="currentColor" fill="none" stroke-width="2.3" stroke-linecap="round"><circle cx="12" cy="13" r="9"/><path d="M12 7v6l4 2M9 1h6"/></g></svg>'
const chev='<svg width="11" height="17" viewBox="0 0 12 20"><path fill="currentColor" d="M0 0h4l8 10-8 10H0l7-10z"/></svg>'
const bolt='<svg width="13" height="19" viewBox="0 0 14 20"><path d="M7 0h6L8 7h5L2 20l3-9H1Z" stroke="#88501c" stroke-width=".75" fill="#ffde56"/></svg>'
const spark='<i class="m-flash"></i>'
const clouds='<svg width="36" height="20" viewBox="0 0 36 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.2"><path d="M1 16h29c10 0 4-12-1-6-2 3 1 5 3 3M3 12h17c10 0 4-12-1-6-2 3 1 5 3 3M9 8h1c6 0 4-7 0-6"/></svg>'

export function directions(U){
 const screens=[]
 for(const [idx,title] of titles.entries()){
  const k=letters[idx],a=k==='a',b=k==='b',c=k==='c',d=k==='d'
  const icon=(name,z,real=!c)=>(k==='e'&&sakuraIcon(name,z))||U.img(real&&realicons.includes(name)?cut(name):name,z)
  const dot=n=>'<i class="m-dot">'+(n||'')+'</i>'
  const mat=(type,value)=>'<div class="m-mat '+type+'">'+icon(type,23)+'<span>'+value+'</span></div>'
  const rim='<i class="m-tl"></i><i class="m-tr"></i><i class="m-bl"></i><i class="m-br"></i>'
  const top='<div class="m-profile"><div class="m-avatar"><div>'+icon('../edo-cast/avatars/141.webp',58)+'</div>'+rim+'</div><div class="m-energy">'+bolt+'<span>87<small>/120</small></span></div></div>'+
   '<div class="m-mats">'+mat('food','4.5万')+mat('wood','3.9万')+mat('iron','2.3万')+mat('gem','1,080')+'</div>'+
   '<div class="m-power">'+icon('sword',24)+'<b>65,780</b></div>'
  const field=(name,label,count=0)=>'<div class="m-short">'+(c?icon(({daily:'daily',trade:'trade',secret:'secret',radar:'radar',tools:'tools'})[name],34,false):U.icon(name,c?25:22))+(count?dot(count===1?'':count):'')+'</div>'
  const left='<div class="m-rail">'+field('daily','每日',1)+field('trade','贸易')+field('secret','密令')+field('radar','侦察',3)+field('tools','建造')+'</div><div class="m-fold">'+chev+'</div>'
  const entry=(name,label,n,t='')=>'<div class="m-entry m-e-'+name+'"><div class="m-token">'+icon(name,c?41:39)+'</div><span>'+label+'</span>'+(n?dot(n===1?'':n):'')+(t?spark:'')+'</div>'
  const work='<div class="m-work">'+entry('fan','奉行')+entry('build','0/1')+entry('research','0/2',1)+'</div>'
  const functions='<div class="m-functions">'+entry('gift','首礼',1,1)+entry('lantern','祭典')+entry('wanted','悬赏')+entry('siege','攻城')+'</div>'
  const right='<div class="m-tools">'+entry('alliance','同盟')+entry('mail','邮件',3)+entry('bag','背包')+'</div>'
  const quest='<div class="m-quest"><div class="m-qicon">'+icon('quest',42)+dot(2)+'</div><div class="m-qbody"><strong>攻克 3-2</strong></div>'+chev+'</div>'
  const news='<div class="m-news">'+['铁砂场完成升级','骑马营物资可以领取了','奉行所的守卫开始轮班了'].map(t=>'<p><b>城报</b>'+t+'</p>').join('')+'</div>'
  const anchor=(key,label)=>'<div class="m-anchor m-'+key+'"><i></i>'+icon(key,c?61:60)+'<span>'+label+'</span></div>'
  const bottom='<div class="m-bottom">'+anchor('hero','家臣')+news+anchor('world','世界')+'</div>'
  const base='<div class="m-map"></div><div class="m-scrim"></div>'
  const data=(id,label,markup,extra='')=>({id:'style_'+k+id,group:'主城方向',name:title+' · '+label,covers:['home_city','home_common','home_profile','home_field','home_bag','home_quest'],html:'<div class="mock m-'+k+' '+extra+'">'+markup+'</div>'})
  const overlay='<div class="town-hud">'+top+work+functions+left+right+quest+bottom+'</div>'
  const city=base+estate(U,icon,'rest',k==='e')+overlay
  screens.push(data('','常态主城',city))
  screens.push(data('_drag','拖动显名',city,'is-drag'))
  for(const mode of ['wheel','one','speed'])screens.push(data('_'+mode,({wheel:'常态轮盘',one:'引导轮盘',speed:'施工轮盘'})[mode],base+estate(U,icon,mode,k==='e')+arc(U,mode),'has-arc is-'+mode))
  screens.push(...chapterStates({U,icon,base,top,anchor,timer,clouds,data}))
 }
 return screens
}
