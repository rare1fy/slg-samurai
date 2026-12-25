# 赤松奉行所 · 主工程接入与校验

[主工程](../../dist/index.html)　[同版离线试玩](play/index.html)　[字体样张](play/checks/battle-type.png)　[实战命中](play/checks/impact.png)　[地面价圈](play/checks/06-price-ground.png)　[投入中](play/checks/07-price-paid.png)

## 入口和进度

本地 Git 只有一个 main 工作分支。开发、主工程构建和美术试玩现在都使用 `runtime/merged.mjs`。主工程目录执行 `npm run build`，Vite 同时写入 `dist/index.html` 和 `art/edo-ui/play/index.html`。这两份文件内容相同。旧版 476 屏静态图录供查阅切图和热区，不参与游戏逻辑。

主线和演示进度仍然分档。浏览器允许访问的同一存储区内，已有主工程数据优先。主档空缺时才读取旧试玩的对应存档。旧键保留。不同浏览器或隔离的本地文件存储区不能互读。

## 核对依据

仅核对本机资料的结构和交互数值。游戏使用本工程的角色、图标、音频和本次绘制的数字轮廓。下表的 C# 行号按本机 `E:/REA/sheriffwars/hotfix_src` 下的文件计。

| 项目 | 资料 | 奉行所内的处理 |
|---|---|---|
|对白|Gameplay.Tutorial 104820–104841、104998–105165、110345–110440|每秒 32 个字符。按下时仍在出字，松开后补全，保留本句声音并等下一击。下一击切句。自然播完后保留 5 秒自动推进。跳过和选项单独处理。|
|任务|UIHudQuestContainer 的 QuestContent、Gameplay.City.Quest 55714–55816、主线任务表|只在卷轴显示一个行动目标。按目标计数，收取、待领取、计时或短缺按状态替换。完成时短暂显示满进度，接着换下一条。日式职业称呼随本作设定。|
|资源|UIHudTopBarContainer、Gameplay.City.Quest 44664–44681|参考画幅宽 886，前三列中心横坐标 215、395、575。本作宽 824，对应 200、368、536。上排依次为稻米、木材、铁砂。战力占第二排首列，数值变化用 0.4 秒滚动。室内铜钱右移一列以留出常显战力，主城和世界在右边显示勾玉。|
|地面循环|ActivationMarker.prefab 303–315、389–392、552–555，Gameplay.PoliceStation 11673–11740|底图每秒一轮，在原尺寸的 100% 与 110% 间往复。文字、资源图标和勾号不跟着缩放。地面引导线由场景深度决定遮挡。|
|投料|Gameplay.PoliceStation 8137–8233、8355–8394、8558–8576、8612–8668、8713–8774、13097–13129、13245–13294|站稳半秒后开始，按各项未付量比例分配 1 秒。每项 8 次飞出，单次 0.7 秒。贝塞尔弧线从高度 2.2 飞至 0.5，控制点上抬 6。人物气泡与地面余额同步。单机版按整数进度直接扣除，离开保留已付。|
|战斗漂字|本机 unseen-blade 的 src/present/act/show.ts 7248 附近、src/present/v2/pix.ts 285–549|参考普通、重击、会心和技能的节奏。普通 780 毫秒，重击与治疗 900 毫秒，会心 1060 毫秒，战技与援军 1150 毫秒。自绘数字略右倾，技能名使用本机可用的楷体。同帧会心优先。0.42 秒内的连击左右错开，避开已有数字在整段动画中扫过的范围和血条。慢帧下到期数字和位置同时释放。|

任务表使用本机 `E:/GameProtos/slg/public/data/x21-compiled.json` 交叉核对计数。该表收录 407 条，另一版本的 main_quest 有 353 条，存在版本差异。只对应本作已有任务。参考面板与游戏屏幕纵横比不同，位置按宽度换算并避开保留的玩法入口。飞行尺寸受镜头投影和移动端可读性限制。

## 复核

- 在工程根目录运行 `npm run test:logic`、`node tests/task-banner.mjs`、`node tests/quest-book.mjs` 和 `node tests/payments.mjs`。
- 在本目录运行 `node runtime/check-pad.mjs`，检查移动、停留、离开、缺料、补齐和 12 组不同帧率及价款比例。详见[定步长结果](play/x21/pad.json)。
- [对白点按](play/checks/dialogue.json)、[主流程截屏](play/checks/result.json)使用本机 Chrome 的独立上下文。[字体样张记录](play/checks/battle-type.json)在固定命中时刻检查实际渲染器，单独列示字形。另运行 `node runtime/check-impact.mjs`。由实战触发伤害，暂停动画并取 9%、25%、50%、74% 四帧检查数字与血条交叠。[实战采样记录](play/checks/impact.json)与[命中截图](play/checks/impact.png)独立于字体样张。

