// 学问所的项目按行、列编号，从 1 开始。from 供绘制连线，requires 仅列首级前置。
// rows 每级依次为学问所等级、稻米与木材各自用量、铁砂用量、基础秒数。
// percent 为每级增加的百分点。preview- 项只展示条件，不能下单或计入增益。
export type StudyItem={
 id:number,name:string,effect:string,kind:string,percent:number,
 rows:[number,number,number,number][],pos:[number,number],from:number[],
 requires:[number,number][],icon:string
}

// 只列学问所八级内可见的类别。total 是整类的满级总和，含尚未开放的后续分支。
// 两类精研在 13 级开放，前置跨类，当前版本仅显示入口和等级要求。
export const categories:{id:number,name:string,visible:number,need:number,total:number}[]=[
 {id:1,name:'发展',visible:1,need:1,total:86},
 {id:2,name:'经济',visible:1,need:1,total:107},
 {id:3,name:'家臣',visible:3,need:5,total:140},
 {id:4,name:'足轻',visible:5,need:7,total:100},
 {id:14,name:'全面发展',visible:1,need:13,total:80},
 {id:15,name:'繁荣经济',visible:1,need:13,total:76},
 {id:5,name:'一番队',visible:6,need:8,total:100},
 {id:8,name:'四番队',visible:6,need:8,total:100}
]

export const subjects:StudyItem[]=[
 // 城建。学问所的研习速度从下一次立项开始生效。
 {id:1001,name:'营造术',kind:'build',effect:'主城营造速度',percent:1,
  pos:[1,2],from:[],requires:[],icon:'build',
  rows:[[1,600,1520,300],[2,1000,2270,360],[3,1120,3350,480],[4,1720,5080,606],[5,2460,7500,788]]},
 {id:1004,name:'研读法',kind:'study',effect:'研究速度',percent:2,
  pos:[2,2],from:[1001],requires:[[1001,3]],icon:'research',
  rows:[[3,2520,7580,780],[4,5050,15000,960],[5,15000,45100,1260],[6,30100,90800,1640],[7,49400,145000,2120]]},
 {id:1028,name:'增筑长屋',kind:'preview-barracks',effect:'足轻长屋容量',percent:1,
  pos:[3,1],from:[1004],requires:[[1004,1]],icon:'city',
  rows:[[5,1080,3370,480],[6,1710,5020,600],[7,2460,7720,780],[8,5160,15400,970],[9,15000,44900,1270]]},
 {id:1003,name:'扩建练兵场',kind:'preview-training',effect:'每次练兵人数',percent:0.5,
  pos:[3,2],from:[1004],requires:[[1004,1]],icon:'siege',
  rows:[[5,1110,3430,480],[6,1720,5010,600],[7,2540,7460,780],[8,5130,15500,970],[9,15000,46100,1270]]},
 {id:1002,name:'增设病舍',kind:'preview-clinic',effect:'药师寮收治人数',percent:1,
  pos:[3,3],from:[1004],requires:[[1004,1]],icon:'lantern',
  rows:[[5,1080,3370,480],[6,1710,5020,600],[7,2460,7720,780],[8,5160,15400,970],[9,15000,44900,1270]]},

 // 物产。城内定时产出与野外采集分开，后者尚无独立的计时玩法。
 {id:2001,name:'稻作',kind:'food',effect:'稻米产量',percent:2,
  pos:[1,1],from:[],requires:[],icon:'food',
  rows:[[1,500,1510,300],[3,1100,3400,480],[5,2490,7620,780],[7,15100,45100,1270],[9,48800,148000,2120]]},
 {id:2002,name:'伐木',kind:'wood',effect:'木材产量',percent:2,
  pos:[1,2],from:[],requires:[],icon:'wood',
  rows:[[1,510,1470,300],[3,1090,3460,480],[5,2470,7450,780],[7,15200,44900,1270],[9,48100,147000,2120]]},
 {id:2003,name:'采铁',kind:'iron',effect:'铁砂产量',percent:2,
  pos:[1,3],from:[],requires:[],icon:'iron',
  rows:[[1,1120,3330,480],[3,2500,7680,780],[5,15300,46200,1260],[7,49500,144000,2120],[9,93600,285000,4120]]},
 {id:2004,name:'刈稻法',kind:'preview-gather-food',effect:'稻米采集速度',percent:1,
  pos:[2,1],from:[2001],requires:[[2001,2]],icon:'food',
  rows:[[5,2540,7710,780],[7,15200,44900,1260],[9,48500,148000,2100],[11,95100,280000,4120],[13,395000,1184000,9270]]},
 {id:2005,name:'采木法',kind:'preview-gather-wood',effect:'木材采集速度',percent:1,
  pos:[2,2],from:[2002],requires:[[2002,2]],icon:'wood',
  rows:[[5,2510,7660,780],[7,15100,44800,1260],[9,48700,145000,2100],[11,93600,283000,4120],[13,398000,1177000,9270]]},
 {id:2006,name:'淘砂法',kind:'preview-gather-iron',effect:'铁砂采集速度',percent:1,
  pos:[2,3],from:[2003],requires:[[2003,2]],icon:'iron',
  rows:[[5,15000,44800,1260],[7,49500,148000,2100],[9,93300,276000,4080],[11,390000,1198000,9270],[13,606000,1812000,35100]]},
 // 开垦只增加一块稻田的建造名额，按数量展示。
 {id:2007,name:'开垦新田',kind:'preview-farm-limit',effect:'稻田建造上限 +1',percent:0,
  pos:[3,2],from:[2004,2005,2006],requires:[[2004,2],[2005,2],[2006,2]],icon:'food',
  rows:[[9,48600,147000,2100]]},

 // 家臣。沿用家臣名簿的前卫、远攻、医治三类。
 {id:3002,name:'破阵',kind:'preview-front-attack',effect:'前卫家臣攻击',percent:1,
  pos:[1,1],from:[],requires:[],icon:'hero',
  rows:[[5,9270,26900,1440],[8,87300,258000,3180],[11,421000,1243000,9180],[14,1081000,3335000,52700],[17,3593000,10528000,306000]]},
 {id:3006,name:'贯甲',kind:'preview-ranged-attack',effect:'远攻家臣攻击',percent:1,
  pos:[1,2],from:[],requires:[],icon:'siege',
  rows:[[5,9270,26900,3180],[8,87300,258000,9180],[11,421000,1243000,52200],[14,1081000,3335000,306000],[17,3593000,10528000,1030000]]},
 {id:3010,name:'点穴',kind:'preview-healer-attack',effect:'医治家臣攻击',percent:1,
  pos:[1,3],from:[],requires:[],icon:'fan',
  rows:[[5,9270,26900,9180],[8,87300,258000,52200],[11,421000,1243000,303000],[14,1081000,3335000,1030000],[17,3593000,10528000,2430000]]},
 {id:3004,name:'架势',kind:'preview-front-defense',effect:'前卫家臣防御',percent:1,
  pos:[2,1],from:[3002],requires:[[3002,1]],icon:'hero',
  rows:[[8,27400,82800,1860],[11,139000,419000,4080],[14,710000,2143000,13700],[17,1531000,4546000,100100],[20,6158000,18673000,490000]]},
 {id:3007,name:'避矢',kind:'preview-ranged-defense',effect:'远攻家臣防御',percent:1,
  pos:[2,2],from:[3006],requires:[[3006,1]],icon:'siege',
  rows:[[8,27400,82800,3180],[11,139000,419000,9180],[14,710000,2143000,52200],[17,1531000,4546000,306000],[20,6158000,18673000,1030000]]},
 {id:3011,name:'护身',kind:'preview-healer-defense',effect:'医治家臣防御',percent:1,
  pos:[2,3],from:[3010],requires:[[3010,1]],icon:'fan',
  rows:[[8,27400,82800,9180],[11,139000,419000,52200],[14,710000,2143000,303000],[17,1531000,4546000,1030000],[20,6158000,18673000,2430000]]},

 // 足轻。先判类别七级门槛，后续各级还要求所有前置同级。
 {id:4003,name:'健脚',kind:'preview-soldier-health',effect:'足轻体力',percent:1,
  pos:[1,2],from:[],requires:[],icon:'hero',
  rows:[[6,10000,30200,1920],[7,31000,91900,2520],[8,60400,179000,3240],[9,95700,294000,4240],[10,158000,460000,5510]]},
 {id:4001,name:'齐突',kind:'preview-soldier-attack',effect:'足轻攻击',percent:1,
  pos:[2,1],from:[4003],requires:[[4003,1]],icon:'siege',
  rows:[[6,10100,30600,1920],[7,30800,92100,2520],[8,59700,181000,3240],[9,98500,297000,4240],[10,158000,474000,5510]]},
 {id:4002,name:'结阵',kind:'preview-soldier-defense',effect:'足轻防御',percent:1,
  pos:[2,3],from:[4003],requires:[[4003,1]],icon:'alliance',
  rows:[[6,10200,30500,1920],[7,30200,90800,2520],[8,59800,184000,3240],[9,96700,291000,4240],[10,154000,458000,5510]]},
 {id:4004,name:'负重行军',kind:'preview-soldier-load',effect:'足轻负重',percent:1,
  pos:[3,2],from:[4001,4002],requires:[[4001,1],[4002,1]],icon:'bag',
  rows:[[6,10200,30300,1920],[7,30200,90400,2520],[8,60100,184000,3240],[9,97600,297000,4240],[10,153000,459000,5510]]},

 // 番队只列八级时可见的首行，不改变战斗中的通用攻防。
 {id:5001,name:'讨匪',kind:'preview-first-attack',effect:'一番队对匪徒伤害',percent:1,
  pos:[1,1],from:[],requires:[],icon:'wanted',
  rows:[[8,46100,134000,2460],[9,73200,223000,3180],[10,117000,349000,4080],[11,138000,412000,6180],[12,347000,1034000,9270]]},
 {id:5002,name:'戒备',kind:'preview-first-resist',effect:'一番队家臣对匪徒减伤',percent:1,
  pos:[1,3],from:[],requires:[],icon:'radar',
  rows:[[8,45300,139000,2460],[9,72200,217000,3180],[10,117000,355000,4080],[11,141000,413000,6180],[12,355000,1033000,9270]]},
 {id:8001,name:'讨匪',kind:'preview-fourth-attack',effect:'四番队对匪徒伤害',percent:1,
  pos:[1,1],from:[],requires:[],icon:'wanted',
  rows:[[8,46100,135000,2460],[9,71900,217000,3180],[10,115000,346000,4080],[11,138000,418000,6180],[12,345000,1047000,9270]]},
 {id:8002,name:'戒备',kind:'preview-fourth-resist',effect:'四番队家臣对匪徒减伤',percent:1,
  pos:[1,3],from:[],requires:[],icon:'radar',
  rows:[[8,46100,139000,2460],[9,73500,216000,3180],[10,116000,350000,4080],[11,139000,419000,6180],[12,354000,1036000,9270]]}
]
