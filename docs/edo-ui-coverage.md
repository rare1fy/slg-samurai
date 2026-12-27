# 赤松奉行所 · 学问所与主界面验收

主包为 [dist/index.html](../dist/index.html)。[工程内游戏入口](../art/edo-ui/play/index.html) 由同一次构建生成。UI 素材见 [主城图集](../art/shogun/edo-relief.webp)及[学问所分类图集](../art/shogun/study.webp)。分类与节点的文字、锁定、数字和计时均由游戏状态驱动。

## 学问所

以下为本作打包后在 Chrome 触屏模式下的独立存档截图。

[主城](../art/shogun/review/01-01-city.png) · [学问所功能盘](../art/shogun/review/02-academy-wheel.png) · [2 级分类](../art/shogun/review/03-page-0.png) · [8 级分类](../art/shogun/review/04-academy.png)

[发展科技树](../art/shogun/review/05-tree.png) · [研读法条件](../art/shogun/review/06-needs.png) · [经济科技树](../art/shogun/review/07-claimed.png) · [开垦新田条件](../art/shogun/review/08-confluence.png)

[研究队列](../art/shogun/review/09-page-0.png) · [领取气泡](../art/shogun/review/10-ready-bubble.png)

在第十街区修复学问所、确认完工后复核。可在「建造 → 城内」里横滑至学问所，选中后打开建筑功能盘。

| 操作 | 本作反应 | 核对依据 |
|---|---|---|
| 点建筑，再点「研习」 | 收起常驻 HUD，先出现建筑下弧菜单。选「研习」后打开全屏分类页，即使队列已占用也可浏览。 | CityBuildingMenuBtnType 的 TechResearch 分支、TechPanel |
| 点建筑上方气泡 | 建筑待确认优先显示锤。建好后空闲为书本，研究中显示计时，完成后点气泡直接领取，仍留在主城。 | BuildingComponents 中的 Tips、MDCollegeInfoTop |
| 点主城左上书本 | 学问所未开放时无可用队列。空闲且无推荐时进入分类，已占用或有待领取成果时打开队列浮层。计时到零后占用数下降，领取前仍然走队列。 | UIMain_City 166–179、359–373，TechUtils 254–282、395–417 |
| 打开分类 | 每行 3 格，横纵步距为 238 和 316。先检查可见门槛，再按未满、已满、锁定分组及配置排序。进度按已升总等级除以完整分类总等级向下取整。 | TechPanel 的 m_classContent、ll_techClassItem、UITechClassItem、TechUtils 10–47、102–118 |
| 选择分类 | 开放类别进入竖向科技树。标题使用分类名，节点显示图标和等级。首行中心距上缘 125，横向步距 225，行距 320。底部两行队列保持固定。 | TechDetailPanel 第 2655 行绑定 UITechDetailPanelEyu，脚本第 188–418 行，s_techItem |
| 点科技 | 在树上弹出效果、条件、材料和时间。灰色节点可检查前置。连线来自布局，能否研究单独查等级条件。 | UITechItem、UITechResearchPanelNormalPart，CollegeTech 与 CollegeTechLevel |
| 开始研究 | 一次性扣料，弹窗就地切换为进度。点右上角或弹窗外回到原树，左上返回分类。完成后手动领取才生效，不能重复领取。 | TechResearchPanel、UITechResearchPanelNormalPart、UITechTeamCell、UITechQueueCell |

### 可用范围

- 1–2 级显示「发展」「经济」「全面发展」「繁荣经济」。后两项显示 13 级门槛。3 级开始显示家臣，5 级开始显示足轻，6 级开始显示一番队、四番队。可见与开放分开判断。
- 当前学问所随天守阁最高到 8 级。8 个分类中，6 个开放分类的 26 项研究均可立项、计时、存档和领取。足轻分支的前置项目也要达到所研究的等级。部分高阶等级和两类精研仍高于当前上限，分类进度按完整配置计算。
- 本作在学问所 5 级开放第二条队列。可同时研究两个不同项目，完成后需要领取才空出该位置。建筑气泡优先领取已完成的项目。旧档的研究进度保留在第一条队列。
- 8 级可在刈稻法、采木法、淘砂法均达到 2 级后研究「开垦新田」。领取后在详情内派工、召回或收取稻米。新田与主城稻田容量相同，单独存粮，召回工匠时保留产出。
- 家臣攻防随兵种研究，在进入战斗和演习时读取。训练、长屋、病舍、采集、足轻和番队效果各自在对应功能生效。
- 研究速度在开始研究时确定。进行中的研究不会因学问所升级而重新扣费或改变总时长。计时和存档由游戏主循环维护。

### 证据索引

LA 1.0.943 本地预制体目录为 `E:/REA/last_asylum/unity_project_full_1.0.943/ExportedProject/Assets/resourcesdata/ui/uimodules/tech/`。对应逻辑在 `E:/REA/last_asylum/lua/src_1.0.943/luascript/` 下的 `Logic/UI/Panel/Tech`、`Eyu/Logic/UI/Panel/Tech`、`Eyu/Logic/UI/Panel/Building` 和 `Logic/Datas/Tech`。本机导出有多份同名脚本，按预制体实际绑定选择。旧版同名脚本的 360 行距不适用于这套界面。

桌面文件 `samurai_ui_interaction_spec.md` 对建筑编号、入口名及分类清点有用。它把学问所概括成双线，缺少分类、队列、树和弹窗之间的分流细节。页面层级以预制体和绑定脚本为准。截图没有包含实际研究页，配色、插画及武士题材图标采用本作设计，未做像素级实机比对。

## 其余界面范围

| 排查稿 | 本轮涉及的界面 | 限制 |
|---|---|---|
| A1–A7 | 保持原有剧情触发和对话框入口 | 台词、配音、任务、镜头及过场时序未列入本轮改动 |
| B1–B6 | 主线和日常两页，独立每日必做，任务 HUD 分两个热区，抽屉展开真实队列 | 用本作 23 章任务与现有领取条件。节庆、悬赏和嘉奖令保留原有内容，未增加限时日历常驻键 |
| C1–C7 | 建筑选中、下弧菜单、完工锤、建造栏、施工队列、派工、名册、行囊和统计 | 各建筑只显示当前可执行的功能。没有用付费加速占位 |
| D1–D4 | 室内常驻功能与主城区分，去掉房间常驻名称，保留实际互动标记 | 财务官和监控等未完整接入。未添加缩放按钮 |
| E1–E6 | 维持现有小游戏和地块演出 | 未重排演出或任务流程 |
| F1–F6 | 四列家臣、属性、星级、技能、酒屋双页签 | 沿用现有家臣、碎片和演习。未接入付费抽卡，战斗与结算沿用现有系统 |
| G1–G4 | 学问所、烽火楼、马车贸易、秘密行动、世界搜索、主城和世界切换、头像 | 商队和侦察使用本地资源及据点。盟约堂和邮件用本机数据，不具备联网同盟、跨服和玩家邮件能力 |

主界面图例和入口对照见[截图核对记录](last-asylum-hud-reference.md)。建筑表现另见[建筑交互记录](last-asylum-interaction.md)。这些范围说明不代表排查稿中所有界面均已完成。

## 复测

- `npm run test:ui` 构建并执行界面逻辑和触控排版测试。
- `npm run build` 重新打包。运行 `node tests/research.mjs`、`node tests/building-interaction.mjs` 和 `node tests/story-panels.mjs` 检查两条路径、气泡、锁定、条件、消耗、存档和领取。
- `node tests/shogun-browser.mjs --study` 使用隔离存档检查已修复学问所的点击路径。`node tests/shogun-browser.mjs` 同时遍历主界面及其他面板。加 `--retina` 输出高分辨率截图。使用 `--ready` 载入 8 级、待领取的独立测试档，复核气泡收取、队列消失和三级合流。
- `--layout` 仅用于浏览器排版和触摸测试，会关闭场景绘制。截图单独写入 `.local/shogun-layout/`。正常构建的游戏截图写入 `.local/shogun-ui/`。
