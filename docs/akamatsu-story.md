# 赤松奉行所 · 银川篇

[离线试玩](../dist/赤松奉行所-银川篇.html) · [中文台词和旁白清单](../voice/recording/akamatsu-zh.json)

用支持 WebGL 的桌面浏览器打开单文件。推荐从新档体验。要保留现有进度，先在原来的地址、同一个浏览器里点头像，选择「存档」，确认后再选「从头开始」。手动存档只有一个槽位。不同文件路径的浏览器存档可能彼此独立。

## 试玩时留意这些转折

| 玩家做了什么 | 镇上发生了什么 |
| --- | --- |
| 向米铺店主借马，追捕弥七 | 米仓初当面说官府靠不住。到任后，源藏才道出前任奉行的死和三年的空缺。 |
| 花钱招捕吏，清牢房，修竹管，审讯、放免、派工 | 弥七回到制材所干木工。玩家收回木材，亲手修好牢房。 |
| 守稻田，收第一袋米，准备升二级天守阁 | 起初只看工钱的宗次改了口，源藏也承认小看了新奉行。 |
| 核对刀疤的面貌和弹痕，追查铁山，收押朝仓义胤 | 铁山复工。玩家开东牢、建仓、升三级天守阁，回所看见米仓初亲自来报案。 |
| 赤鬼众来劫人，鸣锣召集捕吏，组织迎击 | 街坊带着农具赶来，一同守城。战后押送少主，安置伤员，恢复生产。 |
| 追查黑狼，擒蛮牛，救出三桥绢，与高垣志乃会合 | 查清银川断水的缘由，沿河救人、夺回图纸、疏散下游。等到平安回信后，玩家发令拆坝。 |

## 赤松保卫战

[直接看守城演出](../dist/赤松保卫战.html)。点「鸣锣迎敌」后，镜头拉到西门上空。两队乡亲到场后，点「接应乡亲」，看他们护住两翼、随捕吏反攻。这份回看连续播放战前、战后两段，不写存档。

主线在两名记录员到岗后触发。守城时要打赢一次布阵战。第一轮交锋后，町田辰吉从右巷持枪突入，和前排一起突破敌阵。他按正常的追击、射程和伤害规则参战。打赢后回到西门看鬼头玄蕃撤走。撤退途中刷新会从胜利段开头继续，战斗奖励只结算一次。下一步才是押解朝仓义胤。

本机参考工程的引导 15200、资源键 1511001111 和播放记录都指向 ZUF003_C001_Timeline。能核对的场面包括分守两路、乡亲加入、敌军撤退。现有文件中未找到这段完整的摄影机轨道。武士版按远景要求独立布置西门、街巷、机位与 28 名角色。此前矿区擒少主是另一段。

警报到撤退共 18 句。两侧乡亲错开接话，画面最多同时留两个气泡。锣和接应按钮出现时让出画面，撤退后直接进入押送。短句、说话人和入场时机在 `src/siege-lines.ts`，每个气泡的尖端随角色头部投影移动。录音使用独立的 `gate_` 编号。每个条目的 `text` 保留完整文案，`bubble` 是战场上使用的单行短句。

气泡沿用主线的楷书和金边，守军与乡亲用靛青，赤鬼众用暗朱。无系统楷体时使用随离线包分发的霞鹜文楷 GB 屏幕版子集，授权见 [字体许可](../src/fonts/OFL.txt)。改字时可运行 `python tools/land-type.py` 重建网页字库，再重新打包。`node tests/town-defense.mjs --embedded --capture` 在 360 × 640 的离线浏览器里强制使用内嵌字库，逐句检查气泡是否越界、换行和相互重叠。

本机 Sheriff 参考用的是 `E:/REA/sheriffwars/hotfix_src/Gameplay.Tutorial.decompiled.cs` 中的 FteDialogClip、SceneDialogBubblePanel 和 `SceneTimelineUI/SceneDialogBubblePanel.prefab`。能确认骨骼锚点、屏幕偏移、镜像和多句同时显示。大公子决战逐句轨道缺失，武士版的时长、交叠与留白按本作动作编排。

[守城远景录像](../dist/赤松保卫战-演出预览.mp4) 包含两次交互和追击撤退。[布阵实战录像](../dist/赤松保卫战-布阵实战.mp4) 从已接应乡亲的独立存档开始，按一倍速打到战报。两段录像均无声。

## 范围和存档

主线 23 章、180 项任务，城下 11 个区域有 44 个战斗点和 11 个可回收的宝箱。刀匠町之后的旧主线完成档，读入后可以接到第 4 区。旧档保留已完成事项，不会自动重播前文。

部分押送和庆典用现有场景、对白与交接操作表现。附表里的猎鹰台、比武场排名等扩展系统没有作为本篇的独立玩法。当前是本地单机原型。

## 文案与声音

开场、入所、案件和城下对白分别在 src/prologue-lines.ts、src/story.ts、src/trial-lines.ts 和 src/districtStory.ts。城下流程在 src/land.ts，交互演出在 src/land-lines.ts 和 src/land-scenes.ts。任务簿和任务栏分别使用 src/quest-book.ts 与 src/task-banner.ts。

录音清单有 435 条，含分支和旁白。旧版与新版共用部分编号，旧录音只供存档审听。当前离线版用中文字幕、音乐和音效。新版录音可按编号存入 src/audio/akamatsu/ja 或 src/audio/akamatsu/zh，扩展名为 mp3 或 ogg，重新构建即可。默认查找日语，中文语音使用参数 ?voice=zh。

## 本机回归

- 修改台词后运行 `node voice/source.mjs --write`，再用 `node voice/source.mjs` 核对。
- `npm run test:logic` 覆盖进度、战斗、拨款和旧终点续档。`node tests/quest-book.mjs` 核对章节与任务数。
- `npm run build` 生成 dist/index.html。浏览器测试使用本机 Chrome 的独立上下文，不会修改玩家存档。
- `node tests/story.mjs --fast --no-raster --read` 逐句操作入所后的前 38 项。`node tests/land-browser.mjs --fast` 跑后续流程。加速测试会跳过部分对白与战斗演出。
- `node tests/land-scenes.mjs --siege --preview` 生成直接进入西门的回看文件。`node tests/town-defense.mjs --capture` 渲染并核对 13 个演出节点。
- `node tests/defense-story.mjs` 在离线主线包里核对鸣锣、接应、战斗、奖励、刷新和押送。
- `node tests/grounded-stride.mjs` 核对支撑脚落点和地面高度。`node tests/defense-contacts.mjs` 核对交手时兵器和目标的位置。
- `node tests/combat-motion.mjs` 用十场战斗检查脚底、握枪、转向、近战命中和跳过结算。
- 有本地 Chrome 和 FFmpeg 时，用 `node tests/defense-reel.mjs --bubbles` 和 `node tests/defense-battle-reel.mjs` 分别从 dist 中的守城回看和银川篇离线包录制。输出保存在 .local/defense-motion/。
