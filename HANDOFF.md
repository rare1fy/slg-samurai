# 赤松奉行所 · 换机交接

**开发已暂停。** 当前基线为 `main` 上的 `v0.6.0`，游戏代码与实机截图提交为 `05e0904`。这是供下一台电脑接续的快照，监狱改版和 FTE 剧情尚待用户验收。上一版 `v0.5.0` 对应 `33613b3`，可用来比较改动。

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

单文件试玩版由 `npm run build` 生成，双击 `dist/index.html` 即可离线运行。仓库根目录的 `index.html` 是开发入口。`dist/`、依赖、原机调试脚本和浏览器存档都没有上传。只克隆本仓库即可开发和运行。

**存档**保存在浏览器当前来源的 localStorage。主线键为 `akamatsu-story-v2`，演示键为 `akamatsu-demo-v2`。换设备默认从南门开始。旧版本的 v1 数据保留在原浏览器，未做跨版本迁移。若要转移已有试玩进度，需另行导出并导入这两个键。开发地址和离线文件各有独立存储。

## 项目方向和用户反馈

- 单机竖屏原型，Vite + TypeScript + Three.js。玩法覆盖亲自押送与自动轮值、城建经营、据点远征。美术方向是大块圆角的卡通方块人，幕府题材，朱印、靛青、金饰和卷轴。避免过碎体素和脏旧滤镜。
- 用户选定 X21 警局主线。HUD 位置沿用确认过的三屏分区，入口显隐跟随引导。美术方向参考 [v0.4.0 三屏](art/preview/three-scenes.png)，其中的室外监狱构图已过期。当前实机请看 [南门剧情](art/play/opening.png)、[前厅](art/play/lobby.png)、[六间牢房](art/play/prison.png)、[主城](art/play/city.png)、[地图](art/play/world.png)。
- 用户指出 v0.5.0 监狱像浴场、格局不对、缺 FTE 剧情，要求看 Cowboy 的做法。v0.6.0 移除浴桶，以南门搜刀交接开局。原表首条 5000 的冲洗环节改为剧情，首个手动目标为 10000 押入羁押室。这个改编、视觉效果和对话节奏仍需确认。
- 原机同级目录 `../slg-cowboy/` 用于核对布局和演出。重点看 `src/types.ts` 的 STATION_COORDS、CELL_CONFIGS 与碰撞，`src/scene/policeStation.ts` 的建模，`src/story.ts`、`src/game.ts` 的对话触发、跟随镜头与提人流程。Cowboy 用逻辑正 Z 指北，本项目场景里负 Z 向北。当前版本按相对位置重建，内容改为幕府案件。
- 原机另有 `../slg/public/data/x21-compiled.json`、`../slg/ui/layout.json`。这些参考工程与原始表均未随本仓库发布。新机如要重新核表需另外准备对应目录。不要把私有业务表提交到本仓库。

## 最短验收路线

1. 新档看源藏走向奉行、镜头指向右侧羁押室。点对白逐句推进，空格继续，Esc 或右上跳过本段。进度保留到当前句。拖动空白区域或 WASD 移动，点左下奉行令自动前往。
2. 前厅右侧收押，南门雇捕吏，开左侧一号牢。到羁押室北门提人，进改衣所换装画押，再押回单独牢房。捕吏带玄次进前厅，两人分牢。
3. 沿中间甬道向北到审讯间，开工坊门闩，审问两名嫌犯并送工。抢修一号牢后出城保卫制材所。防守时连续点击场地六次。
4. 返监后从北侧候放席接人，到前厅西侧放免。两人办完后到窗下领工札，再回城建造、派工、收木材和回牢修缮。后续开三至六号牢、第二审讯间、守稻田，直到天守阁升二级。
5. 快速看后三屏可在任一段对话结束后点击左上头像，切换独立演示档。此档从四级主城开始。右下去世界，斗笠回监狱。复核剧情时切回主线档。

## 代码入口

| 文件 | 接手重点 |
| --- | --- |
| [src/design.ts](src/design.ts) | 点位、任务表、主城显隐、地图路线。step 是已完成任务数，首项为 0，不能直接当作 guide 编号 |
| [src/game.ts](src/game.ts) | 状态、经济、建造行军、任务结算。itinerary 与 leg 控制多站交接 |
| [src/story.ts](src/story.ts) | 31 段、53 句原创对白。数字键对应已完成步数，mill、first、workers 为步内事件。look 和行内坐标决定镜头 |
| [src/main.ts](src/main.ts) | 输入、存读档、场景切换、cue / line / complete、剧情与任务交接 |
| [src/dialog.ts](src/dialog.ts)、[src/story.css](src/story.css) | 逐字对白、角色站位、跳过与续读 |
| [src/path.ts](src/path.ts)、[src/engine/jail.ts](src/engine/jail.ts) | 通道边界与实体房间。移动门洞时一起更新 design.ts 和碰撞边界 |
| [src/view.ts](src/view.ts)、[src/engine/portraits.ts](src/engine/portraits.ts) | 镜头、押送队列、人物出场、3D 半身像 |
| [src/hud.js](src/hud.js)、[src/panels.ts](src/panels.ts) | 任务卷轴、站点引导、功能面板。实际图标和部分 SVG 绘制函数依赖 art/preview 下的文件 |

## 已验证与待复核

- 本机 `node tests/flow.mjs` 已通过，核过前 38 条任务的 ID、引导编号、主城显隐及相应目标，另测了路线、产出和行军。原始 X21 表不存在时，测试会略过该表的对照。
- Chrome 新档 `node tests/story.mjs` 已走完 38 步，断言全部 31 段触发、进世界后刷新仍能读档。自动流程用 Esc 跳过对话，剧情文案和镜头仍需人工观看。此后提交前又调整了门楣、栅栏、头像取景及离线竣工触发，没有再跑第二轮完整长测。
- 最后一次 `npm run capture` 通过构建和 Chrome 冒烟测试，覆盖开场逐句续读、拖动、双存档隔离、切场景、行军与重开。复跑时用 `npm test` 和 `npm run test:story`，只在需要更新截图时用 `npm run capture`。
- 下一步优先和用户核对开场、前厅及六牢房。当前截图中南门屋檐会遮住部分押犯，经营期右侧按钮与个别引导标签靠得很近。换机后留意系统楷体替换和手机窄屏可读性。尚未做真机专项验证。
- 演示只覆盖前 38 步，后续自由经营与四据点战斗为简化实现。完整 X21 剧情、Cowboy 的四翼扩建、卡牌战斗与全部功能解锁规则均不在当前快照内。未收到新的开发指令前保持暂停。
