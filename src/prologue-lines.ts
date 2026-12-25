// The actor numbers also identify the busts, roadside models and recording cast.
export type OpeningLine={id:string,actor:number,zh:string}
const line=(id:string,actor:number,zh:string):OpeningLine=>({id,actor,zh})

export const pursuit=[
 line('rice_help',144,'救命啊！有强盗抢钱！他还亮刀伤人了！'),
 line('rice_halt',141,'怎么回事？你伤着没有？'),
 line('rice_path',144,'他把柜上的铜钱全抢光了，朝后山小路跑了！'),
 line('rice_horse',141,'借你的驿马一用，我去拿人！'),
 line('rice_caught',149,'放开我！别像捆牲口一样拖着我！')
]
export const farewell=[
 line('rice_farewell_0',141,'我是今日上任的新任奉行，赤松景久。往后这片地界归我管，再有难处，直接去奉行所找我。'),
 line('rice_farewell_1',144,'（冷笑一声）你们这些官老爷，根本靠不住！……这赤松町，早就烂透了！')
]
export const openingCaption='莫被眼前的山色所惑——\n你即将踏入的，是一座战火过后\n毫无王法的罪恶之城。'
export const taunts=[
 line('arrival_street_0',127,'哟，瞧瞧，幕府又派来一个不怕死的。'),
 line('arrival_street_1',130,'我押十贯钱，他在这儿撑不过七天！'),
 line('arrival_street_2',142,'不管谁来当奉行，赤松町都是赤鬼众说了算！弟兄们，今儿先给新大人送份“见面礼”！')
]
export const gateTalk=[
 line('arrival_gate_0',139,'您可算到了，新奉行大人。老头子叫大场源藏，在这奉行所看门守牢。'),
 line('arrival_gate_1',141,'就你一个？衙门里其他人呢？'),
 line('arrival_gate_2',139,'嘿……老头子我，就是“其他人”。自打三年前战乱平息、上一任奉行横死街头躺着进了棺材，这破地方都快三年没见过正经官差了，谁还敢留在这儿送命？'),
 line('arrival_gate_3',141,'赤松的乱象我一路上听说过些，没想到败坏至此。那你怎么没走？'),
 line('arrival_gate_4',139,'我生在这儿、长在这儿，还能往哪儿去？再说了……赤鬼众那帮煞星，谁会在乎一个瘸了腿的守牢老头子呢，哈哈哈！'),
 line('arrival_gate_5',141,'来路上撞见个抢米铺的家伙，先押进去。'),
 line('arrival_gate_6',139,'赶紧进屋吧，大人——满大街多少双眼睛，正死死盯着您这位新奉行呢。')
]
export const openingLines=[...pursuit,...farewell,...taunts,...gateTalk]
