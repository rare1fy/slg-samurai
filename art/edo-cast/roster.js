// Columns: index, full name, job, sex/age, haircut, outer/inner/accent dyes,
// temperament, distinguishing feature, accessory, build, Japanese spelling, reading, optional story name.
// Full-width spaces separate surname and given name within Japanese fields.
const csv=`
141 赤松景久 奉行 m28 knot 333454 769a8d b63d2f stern scar swords fit 赤松　景久 あかまつ　かげひさ
132 清水千代 枪士 f24 tail 306178 343651 b83038 stern none jitte slim 清水　千代 しみず　ちよ 千代
139 大场源藏 老牢番 m63 elder 6e5b43 d5b994 c7b591 stern moustache keys stout 大場　源蔵 おおば　げんぞう 源藏
149 松井弥七 木匠 m26 curls b45e32 384869 f1b43f warm freckles hammer fit 松井　弥七 まつい　やしち 弥七
135 穗积稻 庄头 f32 kerchief 636b39 e8cfac eab54d warm mole rice fit 穂積　稲 ほづみ　いね 阿稻
142 坂井玄次 赤鬼众 m27 shaven 992f34 412836 d43635 smug goatee beads fit 坂井　玄次 さかい　げんじ 玄次
143 坂井玄次 收押 m27 shaven b7a491 86766c 7f6e60 wary goatee prison fit 坂井　玄次 さかい　げんじ 玄次
145 松井弥七 收押 m26 curls c8b6a0 997f69 7d7166 wary freckles prison fit 松井　弥七 まつい　やしち 弥七
138 黑濑重信 武师 m39 long 39333d 231f2d 9f3340 stern patch swords fit 黒瀬　重信 くろせ　しげのぶ
140 风间铃 幕府特使 f26 braid 384662 424d3c a2b6bf calm none scarf slim 風間　鈴 かざま　すず
147 捕吏 捕吏 m24 hat 303755 50587a d4a154 calm none cord fit 同心 どうしん
144 米仓初 米铺女店主 f23 flower c35c4c f1d2aa e8ad9e warm none apron slim 米倉　初 よねくら　はつ
126 堀田弥五郎 博徒头目 m41 bald 7b352b 3c2433 d7ab76 fierce beard axe giant 堀田　弥五郎 ほった　やごろう
127 林仁吉 木场打手 m32 band 485578 b8aa90 f6e9d6 wary stubble rope slim 林　仁吉 はやし　にきち
128 庄司忠信 木场家臣 m33 knot 794235 452b2b b05a35 stern beard scarf fit 庄司　忠信 しょうじ　ただのぶ
129 庄司忠信 归顺 m33 knot 456c76 393955 ded8b9 warm beard crest fit 庄司　忠信 しょうじ　ただのぶ
130 町田辰吉 町众代表 m39 band 96502e 51342d d49655 warm none patch stout 町田　辰吉 まちだ　たつきち
131 岩城力藏 力士 m38 sumo 6f2431 432732 f7e4c4 fierce scar rope giant 岩城　力蔵 いわき　りきぞう
133 朝仓义胤 败阵 m25 undone 61406a d8c1a8 b49756 wary none crest fit 朝倉　義胤 あさくら　よしたね
134 佐伯市兵卫 木场管家 m54 recede 69283a b38948 e6b875 stern moustache sash stout 佐伯　市兵衛 さえき　いちべえ
136 汤浅藤 旅笼女将 f40 flower 704c76 d4bcb5 d8b15c calm mole fan fit 湯浅　藤 ゆあさ　ふじ
137 荒木甚内 浪人 m38 streak 782e35 3c243b 514050 fierce cross fur fit 荒木　甚内 あらき　じんない
146 土屋伊三郎 劳役犯 m32 crop 777e83 424756 b8aa84 wary stubble rope stout 土屋　伊三郎 つちや　いさぶろう
148 酒井宗平 酒屋主人 m46 recede 333e60 6a747f f6ebcb warm moustache scarf stout 酒井　宗平 さかい　そうへい
150 门胁九郎 典狱长 m52 hat 272c37 405945 cda153 stern beard armor stout 門脇　九郎 かどわき　くろう
151 三桥绢 普请方 f31 cap ac7639 394c60 334260 calm mole tools slim 三橋　絹 みつはし　きぬ
152 城户守纲 警备头 m50 helm 354f68 263241 aab1bb stern moustache armor fit 城戸　守綱 きど　もりつな
153 山冈甚六 负伤猎户 m28 bristle 505f3e 79563e efe4cd fierce whiskers quiver fit 山岡　甚六 やまおか　じんろく
154 船越重藏 关船头 m46 hat 293b58 25486c d0a958 stern beard armor stout 船越　重蔵 ふなこし　じゅうぞう
155 川岛八郎 水贼 m31 band 31558a 23425c 3978ae fierce scar rope stout 川島　八郎 かわしま　はちろう
156 川合宗兵卫 川船问屋 m48 recede 325344 665330 d4af5b smug moustache sash stout 川合　宗兵衛 かわい　そうべえ
157 峰岸凛 山谷哨兵 f23 straw 263956 324230 61724d stern none quiver slim 峰岸　凛 みねぎし　りん
158 高垣志乃 哨长 f39 chignon 38354e 262541 e2a33c stern none armor fit 高垣　志乃 たかがき　しの
159 赤井留吉 叛逃狱卒 m47 bald 676272 823829 b04542 fierce paint keys stout 赤井　留吉 あかい　とめきち
160 川濑清吉 走私客 m29 tousle 9c4f32 303444 379698 smug stubble scarf slim 川瀬　清吉 かわせ　せいきち
161 马场松 马场管事 f51 wrap 684039 e2c99e b3342e warm none rope stout 馬場　松 ばば　まつ
162 矢野藏人 马盗 m33 wild 6a3929 3e3034 c2692c fierce scar armor fit 矢野　蔵人 やの　くらんど
163 驹井清隆 骑卫头 m45 helm 2c3a60 a07635 ddb15a stern moustache armor fit 駒井　清隆 こまい　きよたか
164 野村鹤 流民 f23 hood a57074 86808a d49f94 wary freckles patch slim 野村　鶴 のむら　つる
165 大岩权六 工地打手 m35 band 653829 462b27 eae0d3 fierce scar tools giant 大岩　権六 おおいわ　ごんろく
166 望月源十郎 砦主 m28 cap b85833 43404a 354d76 fierce paint hammer fit 望月　源十郎 もちづき　げんじゅうろう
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
170 关口绫 押运头领 f29 bob 254887 35325b e1ad4c stern none armor fit 関口　綾 せきぐち　あや 阿绫
171 黑田佐助 劫银贼 m32 mask 8d332d 29283a 222230 fierce scar sash fit 黒田　佐助 くろだ　さすけ
172 伊吹藤次 纵火贼 m29 flame 734633 47312c d76123 fierce flare torch fit 伊吹　藤次 いぶき　とうじ
173 朝仓义胤 少主 m25 noble 693779 e9ceb1 d9aa54 smug none swords fit 朝倉　義胤 あさくら　よしたね
174 筒井枫 弓组头 f27 hood 2d5346 28454f 336464 fierce none quiver slim 筒井　楓 つつい　かえで
175 锻冶铁之助 铁锤客 m39 bald 393439 691f2b b33635 fierce moustache armor giant 鍛冶　鉄之助 かじ　てつのすけ
176 鬼头内膳 赤鬼副将 m53 helm 96342a 2f2731 d8a545 fierce beard armor giant 鬼頭　内膳 きとう　ないぜん
`
export const ids={lord:141,guard:132,elder:139,farmer:135,carpenter:149,gang:142,inmate:145,genji:143,clerk:124,bandit:171,boss:176,ronin:138,archer:157}
// Alternate clothes retain the original head, complexion and silhouette.
const genji={profile:'genji',hair:0x282030,skin:0xc87c57}
const yashichi={profile:'yashichi',hair:0x783e30,skin:0xeeae82}
const tadanobu={profile:'tadanobu',hair:0x221b20,skin:0xcf8760}
const likeness={
 141:{profile:'kagehisa',hair:0x23202e,skin:0xe19f78},
 132:{profile:'chiyo',hair:0x5b352c,skin:0xefa883},
 139:{profile:'genzo',hair:0xdcd8d4,skin:0xce8864},
 138:{profile:'shigenobu',hair:0x24202b,skin:0xd6926c},
 140:{profile:'suzu',hair:0xdcd7d8,skin:0xebb08e},
 144:{profile:'hatsu',hair:0x3c2524,skin:0xf3b692},
 136:{profile:'fuji',hair:0x231d28,skin:0xf0b28e},
 114:{profile:'chigusa',hair:0x2b222a,skin:0xefb18b},
 147:{profile:'soji',hair:0x252333,skin:0xce8053},
 142:genji,143:genji,149:yashichi,145:yashichi,
 153:{profile:'jinroku',hair:0x251f26,skin:0xaa5d3c},
 170:{profile:'aya',hair:0x1e1b2d,skin:0xefad8a},
 135:{profile:'ine',hair:0x382530,skin:0xf0b089},
 130:{profile:'tatsukichi'},
 165:{profile:'gonroku'},
 137:{profile:'araki',hair:0x302538,skin:0xc88864},
 158:{profile:'shino',hair:0x262031,skin:0xd89270},
 173:{profile:'heir',hair:0x332336,skin:0xe2a37c},
 133:{profile:'heir',hair:0x332336,skin:0xe2a37c},
 172:{profile:'denji',hair:0x802e38,skin:0xd9875d},
 150:{profile:'kuro',hair:0x28232c,skin:0xc9845e},
 151:{profile:'kinu',hair:0x5a3529,skin:0xeda982},
 152:{profile:'moritsuna',hair:0xd2ccc6,skin:0xd5926b},
 168:{profile:'hanzo',hair:0x261f2d,skin:0xd79570},
 174:{profile:'kaede',hair:0x27202a,skin:0xeda985},
 176:{profile:'naizen',hair:0x8a8482,skin:0xc37b58},
 126:{profile:'yagoro',hair:0x221c22,skin:0xb8704e},
 175:{profile:'tetsunosuke',hair:0x221d24,skin:0xc27a55},
 148:{profile:'sohei',hair:0x28212b,skin:0xe19d76},
 156:{profile:'sobei',hair:0x241e27,skin:0xdc9872},
 115:{profile:'sohachi',hair:0x292228,skin:0xc88159},
 154:{profile:'juzo',hair:0x231d23,skin:0xc47c57},
 163:{profile:'kiyotaka',hair:0x241f2a,skin:0xd9966f},
 166:{profile:'genjuro',hair:0x251e27,skin:0xd28b63},
 128:tadanobu,129:tadanobu,
 131:{profile:'rikizo',hair:0x221c22,skin:0xc67e59},
 155:{profile:'hachiro',hair:0x272029,skin:0xc8805a},
 159:{profile:'tomekichi',hair:0x2b2429,skin:0xc57d59},
 160:{profile:'seikichi',hair:0x4b2f27,skin:0xdc9770},
 162:{profile:'kurando',hair:0x282028,skin:0xce865f},
 164:{profile:'tsuru',hair:0x59362b,skin:0xf0b28e},
 127:{profile:'nikichi',hair:0x261f27,skin:0xd18962},
 161:{profile:'matsu',hair:0x6e5f5d,skin:0xd28f6b},
 134:{profile:'ichibei',hair:0x7c7573,skin:0xd18c66},
 167:{profile:'kanemitsu',hair:0xdad5cf,skin:0xd28e69},
 169:{profile:'hatsune',hair:0xdcd7d2,skin:0xda9b78},
 101:{profile:'saki',hair:0x3e2726,skin:0xf2b38e},
 104:{profile:'sachi',hair:0x3e2520,skin:0xe9a67d},
 107:{profile:'genpachi',hair:0xdcd7d2,skin:0xd08962},
 108:{profile:'koharu',hair:0x5c3a2e,skin:0xf0b28d},
 110:{profile:'sumi',hair:0x221d2a,skin:0xeba982},
 111:{profile:'shosuke',hair:0xe2ddd7,skin:0xd5926a},
 112:{profile:'ume',hair:0x362426,skin:0xe7a37c},
 113:{profile:'harukichi',hair:0x5b3729,skin:0xdc9870},
 116:{profile:'shizu',hair:0xe4e0da,skin:0xda9b78},
 117:{profile:'isuke',hair:0xd2cdc7,skin:0xce865f},
 118:{profile:'fumi',hair:0x3a2621,skin:0xe8a57e},
 120:{profile:'juro',hair:0x543429,skin:0xd9966f},
 121:{profile:'akane',hair:0x6b3228,skin:0xebaa82},
 122:{profile:'soan',hair:0xded9d3,skin:0xd4916a},
 123:{profile:'hagi',hair:0x241d26,skin:0xf0b28e},
 125:{profile:'yoshino',hair:0xd5d0cb,skin:0xd99874}
}
export const list=csv.trim().split('\n').map(line=>{
 const [key,fullName,job,gender,style,a,b,c,temper,mark,prop,build,nameJa,kana,storyName]=line.split(' ')
 const name=storyName||fullName
 const seed=+key,age=+gender.slice(1),sex=gender[0],older=age>=56
 const hair=seed===140?0xdad1d0:seed===119?0x8a8380:older?0xd6d0c8:age>48?0x6e605e:[132,149,145,160,151,104,113,118,120,121,172].includes(seed)?0x58342c:[0x2d2128,0x33252b,0x24202c,0x33232a][seed%4]
 const skin=sex==='f'?(older?0xd89874:seed%2?0xe9a57a:0xf4b893):build==='giant'?0xb26b49:older?0xce8963:[0xe2a27c,0xd79a71,0xcd8762,0xe1a37d][seed%4]
 return {id:key,portrait:key,name,fullName,nameJa,kana,job,sex,age,style,main:parseInt(a,16),inside:parseInt(b,16),accent:parseInt(c,16),hair,skin,eyes:seed%4===0?0x7b4930:0x493027,seed,temper,mark,prop,build,...likeness[seed]}
})
export const prisoners=[164,151,149,142,171,148,165,162,160,156,115,131]
export const changes=[]
for(const id of prisoners){
 const origin=list.find(c=>+c.id===id)
 const base={...origin}
 const locked=id===149?'145':id===142?'143':id+'-cell'
 if(locked.includes('-'))changes.push({...base,id:locked,job:'羁押',main:0xbfb19c,inside:0x998b79,accent:0x765141,prop:'prison',style:origin.style==='bald'||origin.profile?origin.style:origin.sex==='f'?'long':'tousle'})
 changes.push({...base,id:id+'-work',job:'劳作',main:0x65727a,inside:0x584942,accent:0xc2a27b,style:origin.style==='bald'||origin.profile?origin.style:'band',prop:'apron'})
}
changes.push({...list.find(c=>c.id==='171'),id:'171-wood',job:'木场出役',style:'band',main:0x79513b,prop:'axe'})
// Extras have their own rigs and stable scene identities. Never put a crowd
// member in list (the portrait, recruitment and dialogue catalogue).
// age / hair style / build / temper / face / hair & skin / coat & trim / tie.
const supporting=(unit,rows)=>rows.trim().split('\n').map((line,i)=>{
 const [age,style,build,temper,mark,hair,skin,main,accent,prop]=line.split(/\s+/)
 const officer=unit==='watch', job=officer?'捕吏':'逃犯'
 return {id:unit+'-'+i,portrait:'',name:job,fullName:job,nameJa:officer?'同心':'脱獄囚',
  kana:officer?'どうしん':'だつごくしゅう',job,sex:'m',age:+age,style,build,temper,mark,prop,
  hair:parseInt(hair,16),skin:parseInt(skin,16),main:parseInt(main,16),accent:parseInt(accent,16),
  inside:officer?0x434b64:0x58423e,eyes:0x493027,seed:(officer?201:241)+i}
})
const officers=supporting('watch',`
37 knot fit stern moustache 262031 c88154 293f60 c7d6d6 cord
23 band slim calm freckles 4e3026 e5a47a 324665 e9d3a3 sash
31 crop fit wary scar 292535 b87351 3e546e c3d7dd cord
46 recede stout stern moustache 443539 c9845e 293a56 d5b57a sash
20 tail slim calm none 1d1b29 e5a271 354966 d6dcd0 cord
42 bald stout stern beard 35232a b7744b 2a3f5a c7dada cord
29 knot slim warm mole 503329 db9066 324c6c ccb279 sash
52 band fit calm stubble 786867 d7976d 293957 9cbfcd cord
39 recede fit stern scar 252333 c77b52 304667 c1bfab sash
30 cap stout wary stubble 3d2727 d49767 283c5e 7293a6 cord
23 tousle slim wary freckles 512e27 eca77b 364970 cbbc9d sash
27 band fit stern scar 2e1f29 c77c50 304a67 e7daae cord
38 knot fit calm moustache 432924 e49e72 27365a a3bbd1 sash
51 crop stout stern beard 665757 b0714e 344f68 e4c892 cord
22 tail slim warm none 1e212f e6a075 324266 c7e1df cord
33 wrap fit wary stubble 42312c cf8662 304a67 8eabb8 sash
41 bald stout fierce moustache 362832 b97854 293956 d8c097 cord
29 tousle fit stern mole 593226 dd9c68 3c516e ccd9cf cord
53 elder fit calm beard 958a80 c87c57 263753 d8b573 sash
24 knot slim calm none 221b2a efb88b 324f6b d5d9c7 cord
34 wild fit stern scar 322629 bd7753 273955 9aacc7 sash
44 recede stout wary stubble 4d3333 d89368 334865 bccbbd cord
`)
const fugitives=supporting('escape',`
35 tousle fit fierce scar 412429 b56948 903b2b ae774f prison
46 bald stout wary beard 261c23 c37e55 733627 b28b5f patch
21 tail slim smug mole 422a2b e4a577 9e4930 794236 prison
32 band fit wary stubble 1f202b c68055 78312b c7a077 patch
54 recede slim fierce moustache 705657 bc7251 85402b a4795a prison
27 wild stout stern scar 5b3028 e49b70 97362a 573434 prison
44 crop fit stern beard 312331 b36d45 76402c b78756 patch
36 long slim wary scar 251d28 d8845f 923e31 a47756 prison
25 wrap slim smug freckles 392120 e6a06d 813329 c8a178 patch
50 loose fit stern stubble 745350 bd7951 74312b 794936 prison
22 tousle stout fierce mole 271d28 d69368 a34c32 ae7547 patch
40 recede fit wary moustache 512f2b cd895b 863c2b 8c6245 prison
24 band slim fierce scar 673930 e1a67b 98402c 642f27 prison
49 bald fit stern moustache 45322c c2784a 73342a ad8055 patch
`)
// Ordinary Akamatsu precinct constables sharing the non-hero doshin silhouette (147)
// with subtle uniform dye adjustments per post and zero personal/hero identities.
// The second patrol/escort constable (147-patrol / 147-escort) is an adult female in the
// matching jingasa hat and doshin uniform to match her voiced lines without reusing hero 132.
const stationOfficers=[
 ['147-patrol','捕吏','巡街捕吏','f',26,'slim','constable','stern',0x25212c,0xe8a882,0x1e2c44,0x3b4d68,0xd9c27a,261],
 ['147-escort','捕吏','押解捕吏','f',26,'slim','constable','stern',0x25212c,0xe4a27d,0x3f332c,0x5e4e44,0xc99650,262],
 ['147-jailer','牢头','牢头','m',36,'fit','soji','stern',0x352c31,0xcf8960,0x263830,0x455a4f,0xd4a45a,263],
 ['147-bailiff','看守','看守','m',33,'fit','soji','calm',0x28232d,0xd39169,0x3d3b4b,0x615e73,0xc8cdd4,264],
 ['147-release','押送捕吏','押送捕吏','m',26,'fit','soji','calm',0x332729,0xdc9971,0x475468,0x738196,0xdfd0a8,265]
].map(([id,name,job,sex,age,build,profile,temper,hair,skin,main,inside,accent,seed])=>({
 id,portrait:'',name,fullName:name,nameJa:'同心',kana:'どうしん',job,sex,age,
 style:'hat',build,temper,mark:'none',prop:'cord',profile,
 hair,skin,main,inside,accent,eyes:0x493027,seed
}))
// Anonymous band captain on the tail cart. He has no recruitment portrait.
const cartLeader={id:'cart-leader',name:'赤鬼众',fullName:'赤鬼众',portrait:'',nameJa:'赤鬼衆',
 kana:'あかおにしゅう',job:'赤鬼众',sex:'m',age:41,style:'helm',build:'stout',temper:'fierce',
 mark:'beard',prop:'cord',hair:0x361e22,skin:0xbf724e,main:0x933123,accent:0xd1a45b,
 inside:0x342936,eyes:0x4b291e,seed:256}
export const roster=new Map([...list,...changes,...officers,...fugitives,...stationOfficers,cartLeader].map(c=>[c.id,c]))
