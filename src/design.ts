export type Scene = 'prison'|'city'|'world'
export type Point = [number,number]
// The entrance is at the bottom of the screen. Both rows face the central aisle.
const station=(name:string,at:Point,gate:Point)=>({name,at,gate})
function cell(i:number){
 const side=i%2?-1:1,z=(1-Math.floor((i-1)/2))*5.24
 return station('一二三四五六'[i-1]+'号牢房',[side*5.54,z],[side*1.01,z])
}
export const posts={
 gate:station('大手门',[0,24],[0,21.7]),
 staff:station('番所',[2.56,22.97],[2.25,21.56]),
 lobby:station('前厅',[0,17.5],[.07,17.7]),
 intake:station('羁押室',[7.66,20.62],[3.86,19.72]),
 fetch:station('提人处',[6.41,17.6],[6.23,16.22]),
 record:station('改衣所',[5.45,10.25],[4.39,13.11]),
 exit:station('放免所',[-5.05,13.24],[-2.98,11.35]),
 claim:station('招募工匠',[-5.54,16.81],[-4.18,16.79]),
 cell:cell(1),cell2:cell(2),cell3:cell(3),cell4:cell(4),cell5:cell(5),cell6:cell(6),
 court:station('一审间',[-6.49,-17.21],[-6.52,-12.53]),
 court2:station('二审间',[6.49,-17.21],[6.52,-12.53]),
 bench:station('候放席',[-2.01,-16.88],[-.57,-16.44]),
 lever:station('工坊门闩',[2.08,-20.27],[1.24,-19.02]),
 shop:station('改造工坊',[0,-25.36],[0,-22.26])
}
export type Post = keyof typeof posts
export const lots = {
  castle: {name:'天守阁',at:[0,-5.4]},
  prison: {name:'奉行所',at:[-5.35,.6]},
  farm: {name:'稻田',at:[5.05,2.25]},
  mill: {name:'制材所',at:[-4.2,8.25]},
  house: {name:'武家屋敷',at:[4,10.2]}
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
 [5000,'南门验身','gate','搜缴兵刃，登记随身物件。','prologue'],
 [10000,'押送至羁押室','intake','从南门把弥七带去右手的羁押室。'],
 [10100,'雇用捕吏','staff','番所派来一名捕吏，负责接引新囚。'],
 [10200,'清扫一号牢房','cell','扫净牢房，铺好草席。'],
 [10300,'押送弥七入牢','cell','在羁押室提人，去改衣所画押，再押入一号牢。'],
 [10350,'与捕吏会合','lobby','捕吏带回了第二个嫌犯，到前厅问话。','report'],
 [10400,'再雇一名捕吏','staff','两班轮值，捕吏开始自动收押。'],
 [10500,'清扫二号牢房','cell2','为新送到的囚犯腾出一间牢房。'],
 [10600,'押送玄次入牢','cell2','接收第二名囚犯。'],
 [10700,'清扫审讯间','court','整理卷宗，在庭前设案。'],
 [10800,'审讯囚犯','court','查明案情，判处到工坊服役。'],
 [10900,'启用改造工坊','lever','扳动门闩，打开工坊的铁门。'],
 [11000,'送往工坊服役','shop','让第一名囚犯学做木工。'],
 [11100,'再审一名囚犯','court','核对第二份口供。'],
 [11200,'再次押送服役','shop','把第二名囚犯送到工坊。'],
 [11225,'抢修一号牢','cell','先堵住断裂的引水竹管。'],
 [11250,'保卫制材所','mill','山贼正掠夺木料，率捕吏赶往城南！','defend'],
 [11300,'放免两名囚犯','exit','服役期满，盖上放免印，招募工匠。','release',2],
 [11750,'建造制材所','mill','利用工坊的木料修建水车。','build'],
 [11800,'派遣工匠','mill','派一名放免的工匠看管水车。','assign'],
 [11900,'收取木材','mill','收取第一批木材，用于修缮。','collect'],
 [12000,'修好漏水牢房','cell','用十份木料换掉泡坏的地板。'],
 [12200,'清扫三号牢房','cell3','扩充牢房容量。'],
 [12300,'清扫四号牢房','cell4','整理牢内杂物。'],
 [12325,'清扫五号牢房','cell5','清理积灰，铺设草席。'],
 [12350,'清扫六号牢房','cell6','完成第一进监舍的扩建。'],
 [12400,'增设审讯间','court2','增设第二张书案。'],
 [12500,'雇用牢头','cell','安排牢头看守监舍。'],
 [12600,'增派看守','staff','从番所调一名守卫。'],
 [12700,'雇用审讯官','court','两张书案各需一名审讯官。','hire',2],
 [12800,'雇用工坊看守','shop','看守会督促犯人按时完工。'],
 [12900,'雇用放免官','exit','自动办理放免，离开后照常收取铜钱。'],
 [12950,'保卫稻田','farm','山贼越过河堤，速去守住粮田！','defend'],
 [13000,'开垦稻田','farm','修好田埂，播种水稻。','build'],
 [13050,'召集农夫','exit','从放免的囚犯中招募农夫。'],
 [13100,'派遣农夫','farm','将农夫派往城东稻田。','assign'],
 [13200,'收取稻米','farm','收获新米，备好军粮。','collect'],
 [13300,'天守阁升二级','castle','扩建天守阁，开启远征。','upgrade']
]
// The guide controls exit visibility independently of the destination of a quest.
const townGuides=new Set([11250,11750,11800,11900,12950,13000,13100,13200,13300])
export const story:Task[]=rows.map(([guide,title,where,detail,action='work',count=1],i)=>({
 id:14246001+i, guide, title, where, detail, action,count,
 scene:where in lots?'city':'prison', hide:!townGuides.has(guide)
}))
export const cells:Post[]=['cell','cell2','cell3','cell4','cell5','cell6']
export const patrol:Post[]=['intake','record','cell','court','shop','bench','exit']
export const jobs=['羁押收监','改衣画押','押送入牢','开庭审讯','工坊服役','接回候放者','放免归乡']
export function route(site:Site):Point[]{return [home,...sites[site].via,sites[site].at]}
export const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function along(path:Point[],t:number):Point{
 let total=0
 for(let i=1;i<path.length;i++) total+=distance(path[i-1],path[i])
 let d=Math.max(t,0)*total
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],len=distance(a,b)
  if(d<=len)return [a[0]+(b[0]-a[0])*d/len,a[1]+(b[1]-a[1])*d/len]
  d-=len
 }
 return path[path.length-1]
}
