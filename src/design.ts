import {axis,cityAt,gateZ,siteAt} from './city-plan.ts'
export type Scene = 'prison'|'city'|'world'|'wing'|'room'
export type Point = [number,number]
// The entrance is at the bottom of the screen. Both rows face the central aisle.
const station=(name:string,at:Point,gate:Point)=>({name,at,gate})
function cell(i:number){
 const side=i%2?-1:1,z=(1-Math.floor((i-1)/2))*5.24
 return station('一二三四五六'[i-1]+'号牢房',[side*5.54,z],[side*1.01,z])
}
export const posts={
 office:station('奉行间',[13.58,19.46],[13.58,17.46]),
 gate:station('南门',[0,24],[0,21.7]),
 staff:station('值班处',[2.56,22.97],[2.25,21.56]),
 lobby:station('前厅',[1.65,17.4],[.07,17.7]),
 intake:station('羁押室',[7.66,20.62],[3.86,19.72]),
 fetch:station('接人处',[6.41,17.6],[6.23,16.22]),
 record:station('换衣处',[5.45,10.25],[4.39,13.11]),
 exit:station('释放处',[-5.05,13.24],[-2.98,11.35]),
 claim:station('招工处',[-5.54,16.81],[-4.18,16.79]),
 cell:cell(1),cell2:cell(2),cell3:cell(3),cell4:cell(4),cell5:cell(5),cell6:cell(6),
 court:station('一审间',[-6.49,-17.21],[-6.52,-12.53]),
 court2:station('二审间',[6.49,-17.21],[6.52,-12.53]),
 bench:station('等候区',[-2.01,-16.88],[-.57,-16.44]),
 lever:station('工坊门闩',[2.08,-20.27],[1.24,-19.02]),
 shop:station('木工坊',[0,-25.36],[0,-22.26])
}
export type Post = keyof typeof posts
export const lots = {
  castle: {name:'天守阁',at:siteAt(100)},
  prison: {name:'奉行所',at:cityAt(axis,gateZ)},
  farm: {name:'稻田',at:siteAt(200)},
  mill: {name:'制材所',at:siteAt(400)},
  house: {name:'武家屋敷',at:siteAt(700)}
} satisfies Record<string,{name:string,at:Point}>
export type Lot = keyof typeof lots
export const sites = {
  rice:{name:'稻荷村',at:[-4.5,8.6],level:2,guard:85,via:[[0,10]]},
  bamboo:{name:'青竹驿',at:[5.8,-.9],level:3,guard:130,via:[[6.1,4]]},
  port:{name:'鹤见港',at:[-5.6,-3.3],level:5,guard:195,via:[[.1,-.9]]},
  fort:{name:'白川关',at:[-1.85,-10.4],level:6,guard:265,via:[[.1,-.9]]}
} satisfies Record<string,{name:string,at:Point,level:number,guard:number,via:Point[]}>
export type Site = keyof typeof sites
export const home:Point=[3,8.2]
export const keys = <T extends object>(o:T) => Object.keys(o) as (keyof T)[]
export type Task = {id:number,guide:number,hide:boolean,title:string,scene:Scene,where:Post|Lot|Site,
  detail:string, action:string,count:number}
type Row=[number,string,Post|Lot,string,string?,number?]
// Local adaptation. Array order is the main quest order, guide numbers are not unlock flags.
const rows:Row[]=[
 [5000,'给弥七冲掉泥巴','office','沿地面指引走到右侧奉行间，借里面的暂存牢房给弥七冲冲泥。','prologue'],
 [10000,'带弥七去羁押室','intake','从奉行间领回弥七，沿地面指引把他押到前厅的羁押室。'],
 [10100,'雇宗次当捕吏','staff','走到门口的光圈里，雇宗次来抓人、押送犯人。'],
 [10200,'打扫一号牢房','cell','扫净地板，再铺好草席。'],
 [10300,'送弥七进一号牢','cell','从羁押室接弥七，去换衣处按手印，再关进一号牢。'],
 [10350,'去前厅找宗次','lobby','宗次抓了个赤鬼众的打手，快去前厅。','report'],
 [10400,'再雇一名捕吏','staff','到门口再雇一名好手帮宗次巡街，守住城南一带。'],
 [10500,'打扫二号牢房','cell2','腾出一间牢房，准备关押玄次。'],
 [10600,'送玄次进二号牢','cell2','从羁押室接玄次，换衣画押，关进二号牢。'],
 [10700,'打扫审讯间','court','整理好案卷，摆好审案桌。'],
 [10800,'审问弥七','court','问清米铺发生的事，再安排弥七去工坊干活。'],
 [10900,'打开工坊大门','lever','拉开门闩，就能进工坊了。'],
 [11000,'送弥七去工坊','shop','让弥七去工坊做木工。'],
 [11100,'审问玄次','court','提审二号牢的玄次，追究他抢劫杂货铺、挥刀伤人的罪责。'],
 [11200,'送玄次去工坊','shop','把玄次带到后院的木工坊。'],
 [11225,'堵住漏水的竹管','cell','一号牢进水了，先用绳子绑紧裂开的竹管。'],
 [11250,'守住制材所','mill','赤鬼众要断咱们修牢的木料，快去城南救火！','defend'],
 [11300,'释放两名犯人','exit','两个人都干完活了。盖章放人，再领工牌招工。','release',2],
 [11750,'重建制材所','mill','弥七答应帮忙。先把烧坏的水车修好。','build'],
 [11800,'派工匠去制材所','mill','派一名刚获释的工匠看管水车。','assign'],
 [11900,'收取木材','mill','收下第一批木材，拿去修牢房。','collect'],
 [12000,'修好一号牢房','cell','用三十份木材和三十枚铜钱换掉泡坏的地板。'],
 [12200,'打扫三号牢房','cell3','收拾好三号牢房，就能多关一人。'],
 [12300,'打扫四号牢房','cell4','清理牢房里的杂物。'],
 [12325,'打扫五号牢房','cell5','扫掉灰尘，铺好草席。'],
 [12350,'打扫六号牢房','cell6','收拾好最后一间，六间牢房就能全用上了。'],
 [12400,'增设审讯间','court2','在右边再摆一张审讯桌。'],
 [12500,'雇个牢头','cell','请个牢头帮忙管牢房。'],
 [12600,'增派看守','staff','从值班处再调一名守卫。'],
 [12700,'雇两名审讯官','court','每间审讯间都要有一名审讯官。','hire',2],
 [12800,'雇一名押送员','bench','到等候区雇一名押送员，把等候放免的人带到释放处。'],
 [12900,'请源藏掌管释放处','exit','让源藏登记放免的工匠，此后离线也能收铜钱。'],
 [12950,'守住稻田','farm','奉行所存粮见底，赶往城西稻田，保住全衙门的口粮。','defend'],
 [13000,'开垦稻田','farm','修好田埂，种上水稻。','build'],
 [13050,'招一名农夫','claim','去招工处领取农夫。'],
 [13100,'派农夫去稻田','farm','派农夫去城西的稻田帮忙。','assign'],
 [13200,'收取稻米','farm','收下第一批新米，留作军粮。','collect'],
 [13300,'天守阁升到二级','castle','钱粮木料齐备，扩建天守阁，让赤鬼众知道谁也赶不走赤松奉行。','upgrade']
]
// The guide controls exit visibility independently of the destination of a quest.
const townGuides=new Set([11250,11750,11800,11900,12950,13000,13100,13200,13300])
export const story:Task[]=rows.map(([guide,title,where,detail,action='work',count=1],i)=>({
 id:14246001+i, guide, title, where, detail, action,count,
 scene:where in lots?'city':'prison', hide:!townGuides.has(guide)
}))
export const cells:Post[]=['cell','cell2','cell3','cell4','cell5','cell6']
export const patrol:Post[]=['intake','record','cell','court','shop','bench','exit']
export const jobs=['接收犯人','换衣按手印','送进牢房','审问犯人','去工坊干活','接人办释放','放人回家']
export function route(site:Site):Point[]{return [home,...sites[site].via,sites[site].at]}
export const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function along(path:Point[],t:number):Point{
 let total=0
 for(let i=1;i<path.length;i++) total+=distance(path[i-1],path[i])
 let d=Math.max(t,0)*total
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],len=distance(a,b)
  if(!len)continue
  if(d<=len)return [a[0]+(b[0]-a[0])*d/len,a[1]+(b[1]-a[1])*d/len]
  d-=len
 }
 return path[path.length-1]
}
