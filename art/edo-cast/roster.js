// Columns: index, full name, job, sex/age, haircut, outer/inner/accent dyes,
// temperament, distinguishing feature, accessory, build, Japanese spelling, reading, optional story name.
// Full-width spaces separate surname and given name within Japanese fields.
const csv=`
141 赤松景久 奉行 m28 knot 333454 769a8d b63d2f stern scar swords fit 赤松　景久 あかまつ　かげひさ
132 清水千代 捕吏 f24 tail 306178 343651 b83038 stern none jitte slim 清水　千代 しみず　ちよ 千代
139 大场源藏 老牢番 m63 elder 6e5b43 d5b994 c7b591 stern moustache keys stout 大場　源蔵 おおば　げんぞう 源藏
149 松井弥七 木匠 m26 wild b46739 354562 e6b75b wary stubble hammer fit 松井　弥七 まつい　やしち 弥七
135 穗积稻 庄头 f32 wrap 566338 d19a3e eac77b warm mole quiver fit 穂積　稲 ほづみ　いね 阿稻
142 坂井玄次 赤鬼众 m27 tail 902d32 343040 b93535 smug scar beads fit 坂井　玄次 さかい　げんじ 玄次
143 坂井玄次 收押 m27 loose c1af9c 998579 7f6e60 wary scar prison fit 坂井　玄次 さかい　げんじ 玄次
145 松井弥七 收押 m26 tousle c8b6a0 997f69 7d7166 wary stubble prison fit 松井　弥七 まつい　やしち 弥七
138 黑濑重信 武师 m39 long 39333d 231f2d 9f3340 stern patch swords fit 黒瀬　重信 くろせ　しげのぶ
140 风间铃 斥候 f26 braid 384662 424d3c a2b6bf calm none scarf slim 風間　鈴 かざま　すず
147 藤村宗次 同心 m24 hat 303755 50587a d4a154 calm none cord fit 藤村　宗次 ふじむら　そうじ 宗次
144 米仓初 米铺女店主 f23 flower c35c4c f1d2aa e8ad9e warm none apron slim 米倉　初 よねくら　はつ
126 杉山熊藏 伐木头目 m41 bald 7b352b 3c2433 d7ab76 fierce beard axe giant 杉山　熊蔵 すぎやま　くまぞう
127 林仁吉 木场打手 m32 band 485578 b8aa90 f6e9d6 wary stubble rope slim 林　仁吉 はやし　にきち
128 庄司忠信 木场家臣 m33 knot 794235 452b2b b05a35 stern beard scarf fit 庄司　忠信 しょうじ　ただのぶ
129 庄司忠信 归顺 m33 knot 456c76 393955 ded8b9 warm beard crest fit 庄司　忠信 しょうじ　ただのぶ
130 町田辰吉 町众代表 m39 band 96502e 51342d d49655 stern none patch stout 町田　辰吉 まちだ　たつきち
131 岩城力藏 力士 m38 sumo 6f2431 432732 f7e4c4 fierce scar rope giant 岩城　力蔵 いわき　りきぞう
133 朝仓义胤 败阵 m25 loose 594461 855236 b49756 wary paint crest fit 朝倉　義胤 あさくら　よしたね
134 佐伯市兵卫 木场管家 m54 recede 69283a b38948 e6b875 stern moustache sash stout 佐伯　市兵衛 さえき　いちべえ
136 汤浅藤 旅笼女将 f40 flower 704c76 d4bcb5 d8b15c calm mole fan fit 湯浅　藤 ゆあさ　ふじ
137 荒木甚内 独行匪首 m38 long 3a3440 1e2635 994039 fierce stubble fur fit 荒木　甚内 あらき　じんない
146 土屋伊三郎 劳役犯 m32 crop 777e83 424756 b8aa84 wary stubble rope stout 土屋　伊三郎 つちや　いさぶろう
148 酒井宗平 酒屋主人 m46 recede 333e60 6a747f f6ebcb warm moustache scarf stout 酒井　宗平 さかい　そうへい
150 门胁九郎 典狱长 m52 hat 272c37 405945 cda153 stern beard armor stout 門脇　九郎 かどわき　くろう
151 三桥绢 普请方 f31 cap ac7639 394c60 334260 calm mole tools slim 三橋　絹 みつはし　きぬ
152 城户守纲 警备头 m50 helm 354f68 263241 aab1bb stern moustache armor fit 城戸　守綱 きど　もりつな
153 山冈甚六 负伤猎户 m28 band 5c633f 806244 eae2c9 wary scar quiver fit 山岡　甚六 やまおか　じんろく
154 船越重藏 关船头 m46 hat 293b58 25486c d0a958 stern beard armor stout 船越　重蔵 ふなこし　じゅうぞう
155 川岛八郎 水贼 m31 band 31558a 23425c 3978ae fierce scar rope stout 川島　八郎 かわしま　はちろう
156 谷口右京 谷地监工 m48 recede 325344 665330 d4af5b smug moustache sash stout 谷口　右京 たにぐち　うきょう
157 峰岸凛 山谷哨兵 f23 straw 263956 324230 61724d stern none quiver slim 峰岸　凛 みねぎし　りん
158 高垣志乃 哨长 f39 tail 355843 344539 d9a148 stern none armor fit 高垣　志乃 たかがき　しの
159 赤井留吉 叛逃狱卒 m47 bald 676272 823829 b04542 fierce paint keys stout 赤井　留吉 あかい　とめきち
160 川濑清吉 走私客 m29 tousle 9c4f32 303444 379698 smug stubble scarf slim 川瀬　清吉 かわせ　せいきち
161 马场松 马场管事 f51 wrap 684039 e2c99e b3342e warm none rope stout 馬場　松 ばば　まつ
162 矢野藏人 马盗 m33 wild 6a3929 3e3034 c2692c fierce scar armor fit 矢野　蔵人 やの　くらんど
163 驹井清隆 骑卫头 m45 helm 2c3a60 a07635 ddb15a stern moustache armor fit 駒井　清隆 こまい　きよたか
164 野村鹤 流民 f23 hood a57074 86808a d49f94 wary freckles patch slim 野村　鶴 のむら　つる
165 大岩权六 工地打手 m35 band 653829 462b27 eae0d3 fierce scar tools giant 大岩　権六 おおいわ　ごんろく
166 水野源太 破闸贼 m28 cap b85833 43404a 354d76 fierce paint hammer fit 水野　源太 みずの　げんた
167 堤兼光 堤防监工 m64 elder a4794b 666c4b 739076 calm beard sash slim 堤　兼光 つつみ　かねみつ
168 真壁半藏 本阵番卫 m32 mask 232637 463249 51365c fierce none armor fit 真壁　半蔵 まかべ　はんぞう
169 桐生初音 大工栋梁 f68 cap 2c456a 667887 283d58 warm none tools fit 桐生　初音 きりゅう　はつね
101 若松咲 侍应 f21 flower 87374d d6a48e e5dfc6 warm none apron slim 若松　咲 わかまつ　さき
102 木下喜兵卫 大工 m45 cap 844a2f 46322d d09a45 stern moustache hammer stout 木下　喜兵衛 きのした　きへえ
103 森常吉 木雕师 m60 elder 395f85 aab3b8 cfa459 calm beard tools slim 森　常吉 もり　つねきち
104 桧山幸 锯匠 f28 wrap bc663c ebd9aa b62b32 stern none axe fit 桧山　幸 ひやま　さち
105 杉本伊织 大工学徒 m20 band 365982 313944 f6edd8 wary none hammer slim 杉本　伊織 すぎもと　いおり
106 舟木善六 船匠 m42 knot 6e4833 9b6646 d39a57 warm beard patch stout 舟木　善六 ふなき　ぜんろく
107 木村源八 榫匠 m63 recede 493633 74754c 887459 smug none scarf slim 木村　源八 きむら　げんぱち
108 柏木小春 木器师 f30 tail 865038 354c65 f3e9d2 calm none tools fit 柏木　小春 かしわぎ　こはる
109 石桥大助 石工 m38 bald 782d39 48333b e6ddc9 fierce beard scarf giant 石橋　大助 いしばし　だいすけ
110 宫本澄 营造头 f34 tail 315992 c67e38 3b5686 stern none sash fit 宮本　澄 みやもと　すみ
111 稻田庄助 种稻翁 m65 straw 5d744e 938261 d7b675 warm beard basket slim 稲田　庄助 いなだ　しょうすけ
112 若林梅 育秧人 f43 wrap 994c48 c48666 f0dec6 warm freckles apron stout 若林　梅 わかばやし　うめ
113 田畑春吉 农夫 m23 band b17839 803828 353658 warm freckles basket fit 田畑　春吉 たばた　はるきち
114 茶谷千草 茶农 f26 braid 327471 243953 365a87 calm none basket slim 茶谷　千草 ちゃたに　ちぐさ
115 小田宗八 佃户 m48 recede 61653a 5a4934 ae733d stern moustache patch stout 小田　宗八 おだ　そうはち
116 桑原静 蚕农 f65 flower 796389 bda2ae d3aa68 warm mole apron fit 桑原　静 くわはら　しず
117 金山井助 矿师 m63 cap 955432 686267 cb923c stern beard tools stout 金山　井助 かなやま　いすけ 井助
118 砂川文 淘砂人 f25 band 263756 3c6375 888a89 calm paint tools fit 砂川　文 すながわ　ふみ
119 岩井石松 掘子 m52 bald 533829 434049 a68a4d fierce beard axe giant 岩井　石松 いわい　いしまつ
120 牧野十郎 牧人 m29 band 465b74 363348 f5eacb smug none rope fit 牧野　十郎 まきの　じゅうろう
121 鞍马茜 驯马师 f28 tail 953d3b e1ccb0 c93235 stern freckles rope fit 鞍馬　茜 くらま　あかね
122 仓田宗安 库守 m60 recede 2d574d e2cf9f bd8b43 calm moustache keys fit 倉田　宗安 くらた　そうあん
123 益田萩 账房 f25 flower 78568d 543952 d13f41 calm none ledger slim 益田　萩 ますだ　はぎ
124 仓桥新八 仓吏 m21 knot c4b89a 38496b 304664 calm glasses ledger slim 倉橋　新八 くらはし　しんぱち
125 米山吉乃 粮仓总管 f56 flower 566b7c 394154 bfcad3 stern none keys stout 米山　吉乃 よねやま　よしの
170 关口绫 押运头领 f29 tail 2361a3 e2b654 399dde stern none armor fit 関口　綾 せきぐち　あや 阿绫
171 黑田佐助 蒙面劫匪 m32 mask 8d332d 29283a 222230 fierce none sash fit 黒田　佐助 くろだ　さすけ
172 赤坂传次 纵火犯 m29 wild 845130 c46f32 b23525 fierce paint torch fit 赤坂　伝次 あかさか　でんじ
173 朝仓义胤 少主 m25 knot 563664 51324a cea34d smug none swords fit 朝倉　義胤 あさくら　よしたね
174 弓削绿 伏弓手 f27 hood 2d5346 28454f 336464 fierce none quiver slim 弓削　緑 ゆげ　みどり
175 锻冶铁之助 铁锤客 m39 bald 393439 691f2b b33635 fierce moustache armor giant 鍛冶　鉄之助 かじ　てつのすけ
176 鬼头玄蕃 赤鬼大将 m53 helm 96342a 2f2731 d8a545 fierce beard armor giant 鬼頭　玄蕃 きとう　げんば
`
export const ids={lord:141,guard:132,elder:139,farmer:135,carpenter:149,gang:142,inmate:145,genji:143,clerk:124,bandit:171,boss:176,ronin:138,archer:157}
export const list=csv.trim().split('\n').map(line=>{
 const [key,fullName,job,gender,style,a,b,c,temper,mark,prop,build,nameJa,kana,storyName]=line.split(' ')
 const name=storyName||fullName
 const seed=+key,age=+gender.slice(1),sex=gender[0],older=age>=56
 const hair=seed===140?0xdad1d0:older?0xd6d0c8:age>48?0x6e605e:[132,149,145,160,151,104,113,118,120,121,172].includes(seed)?0x58342c:[0x2d2128,0x33252b,0x24202c,0x33232a][seed%4]
 const skin=sex==='f'?(older?0xd89874:seed%2?0xe9a57a:0xf4b893):build==='giant'?0xb26b49:older?0xce8963:[0xe2a27c,0xd79a71,0xcd8762,0xe1a37d][seed%4]
 return {id:key,portrait:key,name,fullName,nameJa,kana,job,sex,age,style,main:parseInt(a,16),inside:parseInt(b,16),accent:parseInt(c,16),hair,skin,eyes:seed%4===0?0x7b4930:0x493027,seed,temper,mark,prop,build}
})
export const prisoners=[164,151,149,142,171,148,165,162,160,156,115,131]
export const changes=[]
for(const id of prisoners){
 const origin=list.find(c=>+c.id===id)
 const base={...origin}
 const locked=id===149?'145':id===142?'143':id+'-cell'
 if(locked.includes('-'))changes.push({...base,id:locked,job:'羁押',main:0xbfb19c,inside:0x998b79,accent:0x765141,prop:'prison',style:origin.style==='bald'?'bald':origin.sex==='f'?'long':'tousle'})
 changes.push({...base,id:id+'-work',job:'劳作',main:0x65727a,inside:0x584942,accent:0xc2a27b,style:origin.style==='bald'?'bald':'band',prop:'apron'})
}
changes.push({...list.find(c=>c.id==='171'),id:'171-wood',job:'木场出役',style:'band',main:0x79513b,prop:'axe'})
export const roster=new Map([...list,...changes].map(c=>[c.id,c]))
