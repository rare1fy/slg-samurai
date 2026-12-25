# 赤松奉行所 · 换机交接

> 银川篇以[当前主线说明](docs/akamatsu-story.md)为准。以下保留旧版本换机记录。

当前为 v0.7.0 本地工作版，在 `main` 的 `431f431`（v0.6.0）上继续开发。新改动尚未提交或推送。换机要连同工作区新文件一起带走，单独拉取远端主线只能拿到原基线。

[试玩说明](README.md) · [原型源码与时间轴核对](docs/reference-events.md)

## 接续主线至地块 3

主线档沿用 `akamatsu-story-v2`。天守阁升到二级后继续第 39 项，走到刀匠町立旗为 124 项。独立演示档保留自由推图。旧档已经修复的建筑、员工、战点按实际状态承接，旧版本没有记录的演出和手续仍会补走。

- [任务依据](docs/land-quests.md)对照本机两个版本，使用较全的 X21 路径。地块 3 收尾是任务短号 123。游戏按完成量编号，含 103 和 356 两项救治，原表停发的 116 不计数。救同心与救猎户在此版本按顺序完成。第 301 战独立结算为剧情撤退。
- [演出与交接](docs/land-direction.md)记录脚本与引导表。实机镜头在武士场景重新编排，未对模拟器逐帧校准。九段交互演出的定时对白已配日语。任务说明、书信和等待点击的指令用文字显示。
- `src/land.ts` 管理任务、子步骤、计数、交接与已完成状态。点位放行和行军抵达在 `src/campaign.ts`。新房间在 `src/engine/land-hall.ts`。押送、返程、二审、套马和空甲反转在 `src/land-scenes.ts` 与 `src/engine/land-stage.ts`。战斗教学在 `src/battle/lessons.ts`。
- `node tests/land.mjs` 逐步执行开局至三区结算。前端构建后，`node tests/land-browser.mjs --fast --capture` 在独立浏览器从二级天守阁操作到立旗，使用加速帧时钟、跳过战斗播放与部分对白，在截图之间省略 GPU 绘制。去掉 `--fast` 保留连续绘制。临时存档、截图在 `.local/land`。测试不覆盖玩家档。

## 在新电脑上启动

需要 Git、Node.js 和 npm。原机使用 Node.js 26.15.1、npm 12.2.3，建议使用 Node.js 24 或更新版本以便直接运行 TypeScript 测试。浏览器测试使用本机安装的 Google Chrome。运行游戏需要 WebGL，无需后台服务或密钥。

```sh
git clone https://github.com/rare1fy/slg-samurai.git
cd slg-samurai
git status -sb
git log -2 --oneline
npm ci
npm run dev
```

打开终端给出的本机地址，默认是 `http://127.0.0.1:5259/`。已有仓库时先检查工作区，再用 `git switch main` 和 `git pull --ff-only origin main` 更新。要从本次快照单独开分支可执行 `git switch -c work/prison-review v0.6.0`。

单文件试玩版由 `npm run build` 生成，双击 `dist/index.html` 即可离线运行。仓库根目录的 `index.html` 是开发入口。`dist/`、依赖、原机调试脚本和浏览器存档都没有上传。本版需要当前工作区的源文件和音频。

**存档**保存在浏览器当前来源的 localStorage。主线键为 `akamatsu-story-v2`，演示键为 `akamatsu-demo-v2`。换设备默认从城外米铺开始。旧版本的 v1 数据保留在原浏览器，未做跨版本迁移。战斗阵容另存为 `akamatsu-battle-story-v1` 和 `akamatsu-battle-demo-v1`。换机请一并转移。开发地址和离线文件各有独立存储。

头像菜单的手动档使用 `akamatsu-manual-story-v1` 和 `akamatsu-manual-demo-v1`，每份都含当时的进度和战斗养成。读档会同步更新当前模式的自动进度和阵容，跳过离线结算。从头开始会保留手动档。运行 `npm run test:save` 校验。

## 项目方向和用户反馈

- 单机竖屏原型，Vite + TypeScript + Three.js。玩法覆盖亲自押送与自动轮值、城建经营、据点远征。美术方向是大块圆角的卡通方块人，幕府题材，朱印、靛青、金饰和卷轴。避免过碎体素和脏旧滤镜。
- 用户选定 X21 警局主线。HUD 位置沿用确认过的三屏分区，入口显隐跟随引导。美术方向参考 [v0.4.0 三屏](art/preview/three-scenes.png)，其中的室外监狱构图已过期。当前实机请看 [南门剧情](art/play/opening.png)、[前厅](art/play/lobby.png)、[六间牢房](art/play/prison.png)、[主城](art/play/city.png)、[地图](art/play/world.png)。
- 用户指出 v0.5.0 监狱像浴场、格局不对、缺 FTE 剧情，要求看 Cowboy 的做法。v0.6.0 移除浴桶，以南门搜刀交接开局。本地版已在南门收刀后恢复 5000 的第一人称冲洗，完成后接 10000 押入羁押室。审案与首次疗伤也有[实机操作](docs/inspections.md)。
- 原机同级目录 `../slg-cowboy/` 用于核对布局和演出。重点看 `src/types.ts` 的 STATION_COORDS、CELL_CONFIGS 与碰撞，`src/scene/policeStation.ts` 的建模，`src/story.ts`、`src/game.ts` 的对话触发、跟随镜头与提人流程。Cowboy 用逻辑正 Z 指北，本项目场景里负 Z 向北。当前版本按相对位置重建，内容改为幕府案件。
- 原机另有 `../slg/public/data/x21-compiled.json`、`../slg/ui/layout.json`。这些参考工程与原始表均未随本仓库发布。新机如要重新核表需另外准备对应目录。不要把私有业务表提交到本仓库。

## 最短验收路线

1. 城外米铺失窃。点马上马，奉行射断吊绳，拦杆落下，弥七受惊滑进泥坑。点弥七，用十手缴刀。押送绕过米袋，捕吏开门，奉行将捆着的弥七推上囚车。进城时留意两侧镇民的议论。到衙门后，捕吏接过牵绳押人进门。进牢屋后用空格继续对白，用 Esc 跳过对白。收好证物，拖动水筒洗掉泥污。拖动摇杆或按 WASD 行走，点左下「任务」翻任务簿，点正文看指引。
2. 前厅右侧收押，双响后赶往街外。看完袭击再回南门雇捕吏，开左侧一号牢。到羁押室北门提人，进改衣所换装画押，再押回单独牢房。捕吏带玄次进前厅，两人分牢。
3. 沿中间甬道向北到审讯间，开工坊门闩，审问两名嫌犯并送工。抢修一号牢后出城保卫制材所。点一键上阵，确认站位后出阵，结算后看战报。
4. 返监后从北侧候放席接人，到前厅西侧放免。两人办完后到窗下领工札，再回城建造、派工、收木材和回牢修缮。后续开三至六号牢、第二审讯间、桥头发令、守稻田，直到天守阁升二级。
5. 快速看后三屏可在任一段对话结束后点击左上头像，切换独立演示档。此档从四级主城开始。右下去世界，点天守阁后选「进入」回监狱。复核剧情时切回主线档。
6. 二级天守阁后，主城奉行令会带到铁山伪印案。对照名册核验阿绫，转动桥头的铅弹对齐弹痕，按判决选桥或隧道。战后修水闸、招工、派工、收铁。证物和判决持久保存。升至三级天守阁后开宿场街，演示档可直接体验。
7. 城下有十区，前五区结束会引导修复本区地标。第二、三、五至九区可观察分批登场。四区第三战后囚车冲进街口，破锁救人后才交回建造。分馆从左侧进入，处理伤员、木桩、弓弦和军马支线。

## 代码入口

| 文件 | 接手重点 |
| --- | --- |
| [src/design.ts](src/design.ts) | 点位、任务表、主城显隐、地图路线。step 是已完成任务数，首项为 0，不能直接当作 guide 编号 |
| [src/game.ts](src/game.ts) | 状态、经济、建造行军、任务结算。itinerary 与 leg 控制多站交接 |
| [src/story.ts](src/story.ts) | 剧情表合计 78 段、123 句，含四馆和战区。数字键对应已完成步数，mill、farm、first、workers 为步内事件。室内镜头由 timeline 驱动，战区使用 look 和行内坐标 |
| [src/main.ts](src/main.ts) | 输入、存读档、场景切换、cue / line / complete、剧情与任务交接 |
| [src/dialog.ts](src/dialog.ts)、[src/story.css](src/story.css) | 逐字对白、角色站位、跳过与续读 |
| [src/path.ts](src/path.ts)、[src/engine/jail.ts](src/engine/jail.ts) | 通道边界与实体房间。移动门洞时一起更新 design.ts 和碰撞边界 |
| [src/view.ts](src/view.ts)、[src/engine/portraits.ts](src/engine/portraits.ts) | 镜头、押送队列、人物出场、透明胸像 |
| [src/hud.js](src/hud.js)、[src/panels.ts](src/panels.ts) | 任务卷轴、站点引导、功能面板。实际图标和部分 SVG 绘制函数依赖 art/preview 下的文件 |
| [src/timeline.ts](src/timeline.ts)、[src/incident.ts](src/incident.ts) | 分离动作、摄影和对白计时。街外、桥头和囚车分别使用 raid、bridge、rescue 三个演出模块 |
| [src/deposit.ts](src/deposit.ts)、[src/feedback.js](src/feedback.js) | 站定、投料、暂停、价签、飘字和材料飞行 |
| [src/battle](src/battle/) | 编队、养成、战斗模拟、实时 3D 表现与战报。两场防守为 1、2，铁山为 3，城下为 4 至 43 |
| [src/judgment.ts](src/judgment.ts)、[src/wings.ts](src/wings.ts) | 两种判决和四馆各自的交互、外出、复工与存档 |
| [src/campaign.ts](src/campaign.ts)、[src/districtStory.ts](src/districtStory.ts) | 地标、工匠、战斗与宝箱分开计数，按战斗序号触发剧情。地块 3-0 按剧情撤退处理 |

## 验证入口和边界

- `npm run test:logic` 覆盖 124 项任务、价圈、四馆、两种判决、战斗模拟和十区经济。十区测试按数值模拟 43 场战斗、10 个宝箱、八级天守阁和 11 处派工。没有逐格播放全部战斗。
- `npm run build` 后执行 `node tests/story.mjs --fast`，使用浏览器新档加速走完 38 项，检查所有主线段落的触发、桥头发令、两场防守和世界地图读档。主线长测会跳过台词、首次街外演出和战斗播放。
- `npm run capture` 在本机 Chrome 分开跑触摸和切档、街外演出与价圈、桥头读档、一区首战、四区末战救人和铁山案。个别场景从隔离的测试存档切入。图像在 `art/play/`。当前浏览器测试使用 SwiftShader，尚未做真机帧率和各厂商浏览器验证。
- 参考数据只用来核对。机位、对白与空档不能全由导出表推断。第一次羁押后接街外事件，省去原版门边的一段停步交谈。城下后续的悬赏、二次审判、套马、跨场景押送和各设施独有玩法仍有缺口。四馆以四个世界据点承接出征。原型表的十一区之后未纳入本版。
- 单文件内测版包含 src/audio/ 中的音乐、音效和 173 段日语配音。首版试听室保留 304 条中日 WAV，本轮日语补录和新增 40 条。见[实机试听](docs/voice-audition.md)与[Breeze 使用范围](voice/recording/RECORDING.md)。
- [试玩首页](art/edo.html) 汇总入口。接手时请带上 art、voice 目录，单独复制 dist 不会包含独立资源。第一次城下全景按已知时长和落点重新构图，未取得完整原始轨道。序章的两次停顿分别是上马和在泥坑擒拿。实机使用独立机位，街劫投射、起火、冲击和拟声字见 src/engine/raid-timing.ts。独立设计图仍供美术参考。
- 入口与保存检查用 `node tests/entry.mjs --capture --full`，职人及养成页用 `node tests/roster.mjs --capture`，双语字幕与录音分别用 `node voice/sync.mjs`、`node tests/voice.mjs` 和 `node voice/review-test.mjs`。
