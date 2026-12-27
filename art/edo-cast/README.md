# 赤松奉行所 · 角色

[新旧形象和场内实帧](../../docs/人物形象核对.html)　[表演复测](../../docs/人物表演与转场复测.md)

## 身份与命名

每位角色有中文全名、日文写法与假名读音。工匠用姓氏、名字里的汉字让玩家联想到手艺。木下喜兵卫、杉本伊织属木作，舟木善六造船，稻田庄助种稻，田畑春吉务农，桑原静养蚕，金山井助掌矿，仓田宗安守库。口语对白保留景久、弥七、阿稻等称呼，任免与名册用全名。兼岗角色以岗位为准，例如老牢番源藏在医馆值守时显示为医师。

角色身份在 [roster.js](roster.js)，游戏任用从 [workers.ts](../../src/workers.ts) 读取。职人名册分为主城三人、四馆四人及城下三十一人。名册中的岗位数和原始职业立绘数分别计数。

## 资源

| 文件 | 范围 |
| --- | --- |
| [busts](busts/) 与 [avatars](avatars/) | 对话胸像和方形头像。实际装包使用 [cast-art.ts](../../src/cast-art.ts) 的映射，部分小像位于 ui/assets |
| [full](full/) | 景久、千代、源藏、弥七和玄次的家臣立绘 |
| [expressions](expressions/) | 到案、受审、受伤、微笑和惊讶的独立表情。由 [expressions.ts](../../src/expressions.ts) 按当前段落选取 |
| [character.js](character.js) 与 [likeness.js](likeness.js) | 运行时创建的三维人物，共用骨架。脸型、头发、随身物和换装按身份分别设置 |
| [face.js](face.js) | 在原有头部网格上处理眨眼、眉毛、开口和嘴角。每个演员独立控制，眼罩和面罩保留遮挡 |
| [voice-levels.js](voice-levels.js) | 本作日语录音的 30 Hz 音量包络。由 [articulation.ts](../../src/articulation.ts) 按当前音频位置插值，用于有对应音轨的场景对白 |

[奉行所和招贤的新档实测](../../docs/奉行所人物与新档实测.md)包括宗次的常服和报案、景久的发问和号令、源藏的惊讶和欣喜。原画在 `portraits/cast-f.png`。头像 128 由 `portraits/raider-128.png` 单独输出。更新原画后用 `node tools/cast-portraits.mjs f 128` 导出。

## 复验

在项目根目录执行。若更新日语录音，先运行 `python tools/voice-mouth.py` 重新生成开口曲线，依赖 numpy 和 imageio-ffmpeg。该步骤只读录音。

```sh
npm run build:review
npm run test:cast
npm run test:acting
npm run test:gate
node tools/cast-plate.mjs
node tools/cast-plate.mjs --office
node tools/cast-plate.mjs --case
```

测试在独立浏览器里读入随工程保存的自动存档。最后三条命令用相同的三维角色渲染[人物近景](../edo-ui/experience/edo-acting/场内人物.png)。站位、遮挡和实际表演仍以实包复测为准。
