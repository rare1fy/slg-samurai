export type Scene = 'prison'|'city'|'world'
export type Point = [number,number]
export const posts = {
  wash:   {name:'净身场', at:[4.9,-5.2], gate:[1.8,-2.7]},
  intake: {name:'收押处', at:[-5.1,8.7], gate:[-1.85,7.2]},
  staff:  {name:'番所', at:[-.5,15], gate:[0,12.3]},
  cell:   {name:'牢房', at:[-4.15,-7.8], gate:[-1.9,-4.25]},
  court:  {name:'审讯间', at:[-7.1,.25], gate:[-4.3,1.6]},
  shop:   {name:'改造工坊', at:[6.9,2], gate:[3.75,2.8]},
  exit:   {name:'放免所', at:[5.3,10.2], gate:[2.1,8.2]}
} satisfies Record<string,{name:string,at:Point,gate:Point}>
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
 [5000,'入监净身','wash','新囚刚到。带他去水桶边洗净尘土。'],
 [10000,'押送至收押处','intake','带囚犯到书吏桌前登记。'],
 [10100,'雇用捕吏','staff','番所派来一名捕吏，负责接引新囚。'],
 [10200,'清扫一号牢房','cell','扫净牢房，铺好草席。'],
 [10300,'押送囚犯入牢','cell','将登记在册的囚犯交给牢头。'],
 [10350,'听取捕吏禀报','intake','大人，街上还有一名盗匪落网。再请一名捕吏，往后就能轮班押送了。','report'],
 [10400,'再雇一名捕吏','staff','两班轮值，捕吏开始自动收押。'],
 [10500,'清扫二号牢房','cell','为新送到的囚犯腾出一间牢房。'],
 [10600,'再次收监','cell','接收第二名囚犯。'],
 [10700,'清扫审讯间','court','整理卷宗，在庭前设案。'],
 [10800,'审讯囚犯','court','查明案情，判处到工坊服役。'],
 [10900,'启用改造工坊','shop','架起木作台，安排囚犯学习手艺。'],
 [11000,'送往工坊服役','shop','让第一名囚犯学做木工。'],
 [11100,'再审一名囚犯','court','核对第二份口供。'],
 [11200,'再次押送服役','shop','把第二名囚犯送到工坊。'],
 [11225,'修好牢房便桶','cell','修缮便桶。城外的制材所传来急报。'],
 [11250,'保卫制材所','mill','山贼正掠夺木料，率捕吏赶往城南！','defend'],
 [11300,'放免两名囚犯','exit','服役期满，盖上放免印，招募工匠。','release',2],
 [11750,'建造制材所','mill','利用工坊的木料修建水车。','build'],
 [11800,'派遣工匠','mill','派一名放免的工匠看管水车。','assign'],
 [11900,'收取木材','mill','收取第一批木材，用于修缮。','collect'],
 [12000,'修好漏水牢房','cell','用十份木料修补漏雨的屋顶。'],
 [12200,'清扫三号牢房','cell','扩充牢房容量。'],
 [12300,'清扫四号牢房','cell','整理牢内杂物。'],
 [12325,'清扫五号牢房','cell','清理积灰，铺设草席。'],
 [12350,'清扫六号牢房','cell','完成第一进监舍的扩建。'],
 [12400,'增设审讯间','court','增设第二张书案。'],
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
export const patrol:Post[]=['wash','intake','cell','court','shop','exit']
export const jobs=['入监净身','登记名册','押送入牢','开庭审讯','工坊服役','放免归乡']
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
