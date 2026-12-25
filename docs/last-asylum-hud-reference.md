# Last Asylum 主界面入口与点击行为

逐项对照用户提供的 11 张 MuMu 截图和本机 LA 1.0.943 导出。截图编号沿用发送顺序。本文记录参考游戏的实际行为和《赤松奉行所》主城试稿的取舍，不能据此认定项目已有对应玩法。建筑轮盘的参数见[主城与室内交互核对](last-asylum-interaction.md)。

## 主城常态 · 图 2

左下从上到下为 **每日必做 → 马车贸易 → 秘密行动 → 雷达（猎鹰塔）→ 建造**，再下方是横向任务 HUD。五个圆形入口使用白色剪影、浅描边和半透明深底，角标独立。主城不放缩放、编队或战报按钮。左边缘的三角把手单独控制抽屉。

| 位置 | 预制体节点 | 点击与显示 | 1.0.943 脚本行号 |
| --- | --- | --- | --- |
| 1 每日必做 | `m_dailyToDo` | 条件满足后显示，通常进入 `DailyToDoPanel`。处于快捷返回期时回到原快捷页。 | T 168–174、1306–1311 |
| 2 马车贸易 | `m_escort` | 检查解锁、开放及引导。打开 `EscortMainPanel`，按待处理项选页。 | T 518–521、810–844 |
| 3 秘密行动 | `m_secretCommand` | 检查解锁与引导，禁区检查通过后进入 `UISecretMainPanel`。 | T 111–115、381–386、967–971 |
| 4 雷达（猎鹰塔） | `m_radar` | 需有雷达类建筑，受引导控制。跨服或禁区可能阻止进入 `Radar`。 | T 945–961、1060–1065 |
| 5 建造 | `m_build` | 城内且已解锁 `BuildEntrance` 才显示，点开 `BuildingConstruct`。 | T 372–378、796–801 |
| 下方任务 HUD | `m_chapterItem` | 卷轴 `m_btn_openTask` 进任务面板，按奖励、解锁和任务状态选页。目标区域 `m_btn_reward` 处理当前章节、主线或日常任务。两个点击区分开。 | T 69–70、679–697、886–944 |

布局可从 `MainPanel.prefab` 的 `s_bottomLeft/bottomLeftTween/s_taskPart` 复核。任务条和 `m_functionLeftItem` 为同级。纵列位于 `m_functionLeftItemGrid`，本地 x 为 55，五键在模板中的 y 依次为 420、336、252、168、84。世界搜索另有节点。模板数值只表示层级与顺序，实机按可见项重排。

- **建造旁的活动日历**在另一组 `m_functionLeftItemGrid2/s_btn_AllianceEvent`。本项目常态试稿不画，活动需要时再显示。LA 的 `UIAllianceEvent_EntryItem` 在 1.0.943 导出为 `Logic__3be0d800d91f.lua`。16–34、55–78、98–100 行分别处理初始化与刷新、解锁及红点、点击进入 `AllianceEvent`。其中 `AllianceEventShow` 控制该节点，今日有效活动和已读记录控制红点。不能从红点消失推断整个入口必然消失。
- **左上建造与研究**各有独立入口、计数与解锁条件。两者都开放时纵排显示，研究紧跟在建造下面。详见下表。
- **任务右侧气泡和未读数**属于 `s_chatPart/ChatTipsPanel`。气泡由当前聊天提示决定，未读计数单独刷新。见 `Logic/UI/Item/Chat/UIChatMainPart` 66、191–257、353–375。未领取人员另走左列上方的 `m_btn_worker`，仅城内有待领人员时出现，点后定位城内流民。见 T 523–539、963–965。
- **右下列**本图从上到下为公会、信件、背包。公会左边的握手图标 `allianceMsg/m_help` 触发一键帮助，受可帮助数据约束。见 E/Main/`UIMain_BottomRight` 23–31、139–156、237–250 和 M/`UIMain_Bottom` 391–428。右上彩色活动位按运营状态变化，不能把某次截图里的活动当成固定功能。
- **底部两角**在 LA 分别进英雄列表和切换场景，见 M/`UIMain_Bottom` 348–389。本项目试稿用武士兜盔「家臣」及绘卷地图「世界」，中间留窄消息区。右侧公会栏用「同盟」，和左下家臣分开。

## 左上双队列 · 图 2

沿 `MainPanel.prefab` 的 `s_left/topLeftTween/m_leftGrid/s_city/leftLayout/m_cityQueue` 核对。坐标为相对队列容器的预制体局部坐标。两项都在身份位下方、侧边抽屉把手上方。

| 入口 | 节点、解锁及计数 | 点击去向 | 江户题材试稿 |
| --- | --- | --- | --- |
| 建造队列 | `m_rect_buildQueue1` 位于 (0, 0)，`LeftList` 解锁。`m_text_buildQueue` 显示占用数 / 已解锁数。 | `m_btn_build1` 打开 `BuildingQueuePanel`。 | 彩色木槌配 1/1。左下白色工具剪影仍是建造列表。 |
| **研究队列** | `m_scienceItem` 位于 (0, −99)，`ResearchList` 解锁。`m_text_scienceQueue` 单独显示研究中数量 / 队列总数。 | `m_btn_science` 有空位且有推荐项进 `TechDetail`，有空位无推荐项进 `Tech`，无空位进 `TechQueuePanel`。 | 本作按已开放的队列计数，现有单队列显示 0/1 或 1/1。 |

计数与点击使用不同判断。空闲或倒计时结束的研究队列都会让计数减少并点亮提示。点击时只有已转为 `Idle` 的队列才计作空位。见 M/`UIMain_City` 38–39、166–179、355–372、439–453，`Logic/Datas/Tech/TechUtils` 254–282。

学问所建筑盘中的「研习」始终进入分类。左上队列单独判断，完整核对和支持范围见[学问所验收](edo-ui-coverage.md)。

## 场景切换与面板

| 截图 | 可核对的行为 | 证据 |
| --- | --- | --- |
| 1 室内 | 事件按钮随当前目标换图，宝箱对应 `specialBox`，点击定位并设置引路线。落点箭头定位第一个可搜索目标。右下回城受引导控制。 | E/Hotel/`UIHotelMain` 266–296、356–373，`GamePlay/Hotels/Utils/UtilHotel` 1382–1391 |
| 1 星级 | 打开 `HotelStarRewards`。检测功能解锁，在室外已满星且无奖励时隐藏。 | E/Hotel/`UIHotelMainStarCell` 16–35 |
| 3 世界 | 左上出现小队，左下建造退场，搜索 `m_search` 打开 `SearchPanel`。右下「领地」回城。 | T 372–378、518–521、803–808，M/`UIMain_Bottom` 348–382 |
| 4 左侧抽屉 | 三角把手打开 `DailySideTipWin`。本图显示士兵训练、公会科技和酒馆招募。主城、世界和室内都检查开放条件。 | M/`UIMain_Left` 259–276 |
| 5 每日任务 | 主线与日常在同一任务面板内切换。每日必做则取活动列表，满足条件时可包含活动日历。 | T 886–944、1306–1311，`Logic/UI/Panel/Task/UITaskPanel` 22–24、44–58、198–211，E/DailyToDo/`DailyToDoPanel` 62–69 |
| 6 英雄列表 | 本图为四列。普通浏览时点击已有英雄进 `HeroShow`，满足招募条件的卡片走招募分支。 | `Eyu/Logic/UI/Item/Hero/UIHeroListItem` 120–144 |
| 7–9 英雄详情 | 属性、星级、技能在同一详情页切换。保留立绘与选中英雄，随页签改变装备位、升星对比或技能信息。 | E/Hero/HeroShow/`UIHeroShowPanel` 133–146、780–794 |
| 10 酒馆 | 英雄和幸存者招募共用面板，按入口参数及解锁情况选池，底部页签在原页切池。 | E/Hero/HeroMain/`UIHeroPanel` 165–167，E/Building/`Worker__f046fac7f9c4.lua` 29，`AbyssEmpire/Logic/Recruit/UI/PubMainPanel` 27–37、137–153 |
| 11 建筑选中 | 收起主 HUD，聚焦建筑，保留名称、等级和施工计时。下弧每键为蓝圆、淡色图标和短名。图中施工状态有详情、防护罩、加速、装扮、幸存者。按建筑与状态筛选，点操作再进对应页，点外围收回。 | E/Main/`UIMainExtends` 96–172，另见建筑交互核对中的 `CityBuildingMenu` 与 `CityBuildingMenuBtnType` |

## 项目差异与复核路径

主城已移除缩放和额外常驻编队、战报、评星。把手打开队列抽屉，职人名册移入建造面板。实际支持范围见[界面验收记录](edo-ui-coverage.md)。

- 本机 LA 根目录为 `E:/REA/last_asylum/`。界面层级来自 `unity_project_full_1.0.943/ExportedProject/Assets/resourcesdata/ui/uimodules/main/MainPanel.prefab` 和同级模块目录下的 `hotel/HotelMainPanel.prefab`。
- 脚本根目录为 `lua/src_1.0.943/luascript/`。T 指 `Logic/UI/Panel/Task/UITaskMiniEntrance`，M 指 `Logic/UI/Panel/Main`，E 指 `Eyu/Logic/UI/Panel`。导出的文件名可能含异常后缀，按类名或函数名检索。
- 按钮识别先从同一场景截图定位置，再查预制体节点、事件监听、点击回调和显隐条件。遇到导出重名或散列名时，在脚本根目录全文搜索类名。若静态证据不足，再用 MuMu 同场景截图核对。图标外观只作为辅助证据。
