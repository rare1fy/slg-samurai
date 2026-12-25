const names:Record<number,string>={
  117:'金山井助',132:'清水千代',133:'朝仓义胤',137:'荒木甚内',139:'大场源藏',141:'赤松景久',
  147:'藤村宗次',155:'赤鬼众头目',162:'赤鬼众头目',165:'赤鬼众头目',170:'关口绫',173:'朝仓义胤'
}
const line=(actor:number,zh:string)=>({actor,who:names[actor],zh})

// Recording IDs are independent of the old save keys and of a line's page number.
export const trialLines={
  trial_arrival:line(137,'屋里有喘气的没有？麻利点出来交接，老子没工夫在这儿磨叽！'),
  trial_scar:line(147,'天爷啊，是荒木甚内！他抓住了「刀疤」黑田佐助！那可是幕府通缉榜上挂了三年的甲级重犯！'),
  trial_court:line(141,'押上公堂。这个人，我要亲自审！'),
  trial_poster:line(141,'把悬赏令取来。先核对他右眼下的刀疤，再看肩头的缝线。'),
  trial_match:line(141,'样貌相符。再把劫案现场起获的铅弹，和他火铳打出的样弹比一比。'),
  trial_verdict:line(141,'弹痕分毫不差！黑田佐助，人证物证俱全，押入重牢！'),
  trial_pay:line(137,'痛快把赏金结了，我山里还有事呢。'),
  trial_seven:line(139,'这张榜在街口贴了整整三年！赤鬼众七大恶人，今儿总算拿下了一个。多亏荒木甚内啊！'),
  trial_ronin:line(141,'方才那人好大的脾气，究竟什么来头？'),
  trial_bounty:line(139,'赤松有句话，得罪谁都别得罪荒木甚内。连赤鬼众都怕他三分！可惜这人向来独来独往，只认赏钱。'),
  trial_notice:line(141,'咱们不能总指望外人。源藏，把招贤榜贴满全镇，给奉行所招些真有本事的人！'),
  trial_aya:line(170,'我瞧见你们的招贤榜了。我觉得我正合适。'),
  trial_challenge:line(139,'姑娘，咱们招的可是真刀真枪对付持枪悍匪的猛士！'),
  trial_rule:line(147,'就是，榜文上写得明明白白，只招男丁！'),
  trial_range:line(170,'哼，眼见为实。半炷香后，城外驯马场见！我让你们开开眼！'),
  trial_shots:line(141,'百步之外，三箭全中靶心！这般骑术与箭法，简直是当世一流！'),
  trial_applause:line(139,'老头子活了这把年纪，头一回见这么绝的骑射！'),
  trial_offer:line(170,'怎么样？现在，我够不够格进你们奉行所？'),
  trial_welcome:line(141,'榜上那句“只招男丁”，我亲手划掉。关口绫，欢迎加入赤松！'),
  trial_meeting:line(155,'看来咱们还是太轻敌了！'),
  trial_empty:line(162,'再让这新奉行折腾下去，咱们在赤松町的人手都要被他抓空了！'),
  trial_tough:line(165,'这家伙不像前任那么好摆平，是个硬茬。'),
  trial_threat:line(173,'废物！这次本少主亲自出马。我要炸了他的铁山，给他来个地动山摇！'),
  trial_alarm:line(139,'大事不好！暗桩传来急报，赤鬼众大公子朝仓义胤，亲自带人去炸铁山了！'),
  trial_depart:line(141,'看来咱们连连得手，把他们惹急了。传令全员出动，绝不能让他们得逞！'),
  trial_bridge:line(170,'我从桥头追来。驮着火药的马刚过木桥，桥板上还有一溜黑粉！'),
  trial_tunnel:line(170,'我在山里巡查，瞧见一队人扛着火药进了矿洞。得赶在他们点火前截住！'),
  trial_retry:line(132,'扑了个空！这边没有火药的痕迹。快换一条路！'),
  trial_surprise:line(173,'谁走漏了风声？官差怎么来得这么快？！'),
  trial_stand:line(141,'朝仓义胤！别以为这儿还是赤鬼众说了算。今日，你插翅难飞！'),
  trial_chief:line(173,'哼，自己送上门来更好！本少主这就送你去见你的前任奉行！'),
  trial_retreat:line(147,'前阵被冲散了！我已把人带回山口，重整队列，再冲一次！'),
  trial_caught:line(133,'可恶！你们竟敢动我？！赤鬼众会倾巢出动，把你们活吞了！你们都会后悔的！'),
  trial_custody:line(141,'我等这一天很久了。头一条大鱼，竟是赤鬼众的少主！把朝仓义胤押回重牢，严加看守！'),
  trial_reprisal:line(139,'大公子已经关进重牢。这下咱们跟赤鬼众，可真是不死不休了！'),
  trial_rebuild:line(141,'我求的就是全面决战！叫他们尽管放马过来。眼下先把铁山修起来，建城扩牢全指着精铁呢！'),
  trial_miner:line(139,'铁山修好了！我这儿刚有个做完劳役的熟手矿工，叫金山井助。招他来掌炉吧。'),
  trial_assign:line(139,'井助领了工札，正等着上工。赶紧派他下铁山开工！'),
  trial_weigh:line(117,'头一炉的砂已经装满三筐。请大人过秤，盖印入库！'),
  trial_harvest:line(117,'首批铁砂已过秤入库。大人放心，下一炉我也盯着！')
}
export type TrialLine=keyof typeof trialLines
