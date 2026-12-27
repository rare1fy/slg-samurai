# 赤松奉行所与 Last Asylum 界面核对

本次按用户提供的 11 张 MuMu 截图和本机 1.0.943 导出资料，核对入口、页面状态和操作结果。所有图标、角色和资源均按本作的江户设定呈现。未完成同一账号条件的双端逐帧比对。

## 当前实现

本作继续使用 Three.js 绘制 3D 场景。主城及世界常驻界面、建筑功能盘、日常、家臣、学问所、背包、训练、任务簿、活动、队列、道具预览、奖励和战斗结算由 [pxui 运行时](../src/pxui/runtime.ts) 在透明 WebGL 画布绘制。已移除主程序的 #sheet 面板和旧 HUD 宿主。操作由 pxui 节点 ID 绑定到原游戏命令。中文输入调用系统输入法，文字显示由 pxui 批量绘制。

[布局文件](../ui/layout.json) 含 76 组屏幕和叠层、4,924 个独立节点和 220 个贴图条目。节点数不等于界面数量。主城、队列等由多组图层组合。项目内的 pxui 副本加入裁剪、拖动、连续缩放和高清文字纹理，保留原烘焙字库作为回退。新增的[控件图集](../art/shogun/controls.png)和[道具图集](../art/shogun/slots.png)已切成可独立替换的贴图。其余图来自本作江户美术库。

场景内气泡、路径与部分标记仍使用原场景渲染和 SVG。剧情、审案、街区据点遭遇、战斗布阵、战中 HUD 和战斗内修行保留原有独立界面。未改任务顺序、对白或语音。

## 逐屏结果

| 场景与参考 | 本作可操作内容 | 本地适配或待核对项 |
|---|---|---|
| 图 1 室内 | 左下宝箱、任务定位，右侧星级。宝箱可看每轮收益、离线时长、待领资源，领取后返回。星级页展示分馆进度、增益和可领奖励。 | 自由经营后将离线轮值收入存入宝箱，每次最多计入两小时。在线轮值和剧情期间的进账保持原方式。四馆各自开启自动轮值后计一星，奖励按该馆一轮产出结算。 |
| 图 2 领地 | 每日必做、马车贸易、秘密行动、雷达、建造、任务 HUD 依开放条件排列。建造与研究独立。底部三行显示城报与聊天。首礼领取后隐藏，祭典、任务、队列、邮件与背包按状态提示。 | 不提供缩放和常驻活动日历。右上按本地已有活动排两列。离线包没有跨服活动和在线商城。 |
| 图 3 世界 | 0/4 小队栏、新增、折叠、独立换阵、目标选择、四队并发，可在占领后再次派队采集。 | 沿用四个本地据点。首队可由直接出阵建立。无多人地图。 |
| 图 4 侧边抽屉 | 点把手、左右滑动、分组折叠。修复相关建筑后显示四条训练队列和同盟科技，酒屋显示两个独立免费倒计时。向下滚动可看施工、研究、产出和行军。 | 训练批量、治疗和捐献沿用本地库存。捐献每日 30 次上限，每 3 次增加 5 点本地战力。 |
| 图 5 每日任务 | 主线和日常分页。日常有重置倒计时和 20、40、60、80、100 活跃度宝箱。点奖励查看数量，行动与领取分开，领取后更新红点。 | 按本机 UTC 零点换日，奖励和活跃度按本地任务定义。与世界据点占领互不影响。 |
| 图 6 家臣名单 | 四列、全部和三类兵种图标筛选、等级、星级、红点和底部招募入口。 | 人物、装备与分组来自本作。 |
| 图 7 家臣属性 | 四个装备位可穿卸，角色可切换。攻击、体力、防御和带兵量同列。 | 战斗使用装备及学问所攻防加成。带兵量由本地成长配置计算，世界地图的采集负重独立结算。 |
| 图 8 星级 | 当前和下级数值、技能预览、通用碎片与专属碎片两种升星方式、材料消耗和不足状态。 | 沿用本作星级与碎片门槛。 |
| 图 9 技能 | 两侧技能槽和选中框、等级、解锁说明和分星影响，按实际技能数显示四或五格。 | 沿用本作技能效果。 |
| 图 10 赤松酒屋 | 家臣与工匠双池，查看详情、单抽、十连、免费冷却、累计宝箱和每日特惠。 | 家臣每 24 小时、工匠每 8 小时免费一次。累计 10、50 次可领奖。每日特惠用 6 勾玉兑换，无真实支付。 |
| 图 11 建筑选中 | 天守阁施工时依次显示详情、防护罩、加速、装扮、职人。加速后仍需敲锤确认。生产建筑只显示适用操作。 | 自由经营中加速用 1 勾玉。防护罩显示本地守城状态，主动出征二次确认，仅成功派队后解除。引导任务的指定自动完工节点沿用剧情逻辑。 |
| 背包、奖励与材料 | 背包四列单选，行下详情。药草可用滑杆、加减、数字输入批量使用。新获药草、勾玉的提示随查看清除。 | 品质和可用操作基于本地物品。批量药草每份消耗 5 株，最多恢复 40 点体力。 |
| 学问所 | 8 类 26 项，支持查条件、研究、并行、领奖。新增田地可派工、召回、收取。 | 学问所 5 级开放第二队列。开垦新田按本作上限 8 级及前置条件开放。 |
| 马车贸易、秘密行动、雷达 | 交易和行动结算推进日常，雷达显示多队状态。 | 计时、库存、据点按本作设定。 |
| 同盟、邮件、聊天 | 同盟可捐献，邮件与聊天分开计数。聊天支持同浏览器同源窗口通信。 | 没有联网同盟、跨服对战和玩家邮件后台。 |
| 获得、胜负、建筑升级 | 领奖、战报分页、回原入口、升级条件与完工收益均保留。 | 未测量全部过渡时长、遮罩与双端帧差。 |

## 本次核到的关键交互

本机参考根目录为 `E:/REA/last_asylum/`。脚本以 `lua/src_1.0.943/luascript/` 为根，预制体以 `unity_project_full_1.0.943/ExportedProject/Assets/resourcesdata/ui/uimodules/` 为根。重名面板先看 `Ability/Tools/UGUI/UIPanelType` 的最终注册，再看预制体实际绑定的脚本。

- **背包**　`bag/BagPanel.prefab` 绑定 `Eyu/Logic/UI/Panel/Bag/UIBagItem`。`Logic/UI/Panel/Bag/UIBag` 第 223–275 行规定四格分行和底部避让。资源与家臣材料现在一次排版，换格移动详情，重复点击收起，选中箭头对准相应列。
- **任务**　`Logic/UI/Panel/Task/UIDailyTaskPage` 第 77–95、138–155 行分别读取服务器日期与日常积分箱。`task/ll_dailyTaskItem.prefab` 和 `Logic/UI/Item/Task/UIDailyTaskItem` 第 37–59 行把奖励格与操作分开。`Eyu/Logic/UI/Panel/Common/Tips/UIItemTipsPanel` 第 69–117、182–226 行处理位置及持有量。
- **道具**　`GridItemBase` 第 803–858、986–1021、1309–1324 行和 `GStringUtil` 第 145–179 行用于核对品质、数量和预览。`gamedata/ItemIcon.txt` 与图 5 辅助确认常规资源底色。基础格宽 160，图标宽 144，背包间距 176，任务格缩至 0.6 倍，通用领奖格下独立显示名称。本地药草、技能书和碎片按现有用途及品级映射。
- **家臣**　注册第 1068–1070 行对应 `MiddleAges_HeroPanel`、`MiddleAges_HeroShowPanel`、`MiddleAges_HeroTipsPanel`。`Eyu/Logic/UI/Panel/Hero/HeroShow/UIHeroStrengthPart` 第 225–271 行使用角色配置的技能数，点击时传入技能槽和锚点，向上打开技能提示。`Eyu/Logic/UI/Item/Hero/UIHeroShowAttrTips` 第 76–103、169–174 行处理浮层和背景关闭。技能页及星级预览共用本作的技能计算。

- **室内**　`MiddleAges/UI/Main/MiddleAges_ClinicAfkRewardBtn` 第 40–41 行绑定挂机收益。`Eyu/Logic/UI/Panel/Hotel/UIHotelHookRewardPanel` 区分每轮收益、累计奖励和领取。`UIHotelMainStarCell` 第 34 行打开 `UIHotelStarRewards`，后者第 99–112 行按进度切换领取、前往和满星。
- **背包操作**　`Logic/UI/Panel/Bag/UIBagItemUseMore` 第 78–87 行使用数量输入、滑杆和上下限。`Eyu/Logic/UI/Panel/Bag/UIBagItem` 第 136–141 行按类别和道具标记新增。本作只对已接入的可操作物品应用。

- **研究**　`UIPanelType` 第 117–119 行将分类、分支设为全屏，将单项研究设为带半透明遮罩的弹窗。`Logic/UI/Panel/Tech/UITechPanel` 第 27–34、113 行处理队列和分类。`Eyu/Logic/UI/Panel/Tech/UITechDetailPanelEyu` 第 153、188、260 行分别处理滚动定位、节点、连线。同目录的 `UITechResearchPanelNormalPart` 第 157、340、425、553 行分别处理进度、条件、按钮状态和开始研究。本地保留已有研究指令，未接入对端付费队列礼包和联网求助。

- **建筑**　Sheriff Wars 本机导出 Gameplay.MainCity.decompiled.cs 第 54149、54368 和 55047 行可核对 BuildingCloverMenu 的选中定位及按可用操作顺序绑定按钮。LA 图 11 用于核对下弧、图标、标识和点击区域。展开和收回沿用本作已有菜单时长，未验证对端逐帧一致。
- **版本差异**　自动确认和手动敲锤按本作现有引导、自由经营状态区分。活动数量、队伍解锁条件、英雄数量、经济与研究数值以本作实际数据为准。未加入缩放按钮或常驻日历。

## 实机截图

以下截图来自本作浏览器运行包，主城采用独立的自由经营存档。战斗胜负使用独立战斗用例打开结算，未用这两张图验证战斗时长。

| 场景 | 截图 |
|---|---|
| 城内与城外 | [主城](../art/shogun/review/pxui/city.png) · [长屏](../art/shogun/review/pxui/tall.png) · [队列](../art/shogun/review/pxui/queues.png) · [世界](../art/shogun/review/pxui/world.png) |
| 建筑与研究 | [建造](../art/shogun/review/pxui/catalog.png) · [功能盘](../art/shogun/review/pxui/wheel.png) · [升级](../art/shogun/review/pxui/up.png) · [学问所](../art/shogun/review/pxui/study.png) · [分支](../art/shogun/review/pxui/tree.png) · [详情](../art/shogun/review/pxui/research.png) |
| 任务与物品 | [任务簿](../art/shogun/review/pxui/quests.png) · [日常](../art/shogun/review/pxui/daily.png) · [背包](../art/shogun/review/pxui/bag.png) · [数量](../art/shogun/review/pxui/dose.png) · [补给](../art/shogun/review/pxui/exchange.png) |
| 家臣 | [名册](../art/shogun/review/pxui/hero.png) · [属性](../art/shogun/review/pxui/attr.png) · [星级](../art/shogun/review/pxui/rank.png) · [技能](../art/shogun/review/pxui/skill.png) · [酒屋](../art/shogun/review/pxui/pub.png) |
| 结算 | [恭喜获得](../art/shogun/review/pxui/reward.png) · [道具预览](../art/shogun/review/pxui/item.png) · [胜利](../art/shogun/review/pxui/victory.png) · [失败](../art/shogun/review/pxui/defeat.png) |

## 查看和验证

在项目根目录运行 `npm run build`，然后运行 `npm run ui:editor`。[编辑器](../art/shogun/review/pxui/editor.png)使用本地 pxui 服务器，默认显示主城。选中左侧中文状态可查看对应布局。离线包也支持 `?state=city`、`?state=hero_list`、`?state=study_list` 等静态预览，预览不写主线存档。

运行 `npm run test:pxui` 可检查节点唯一性、资源引用和字号，打包并用独立浏览器上下文跑触控回归。回归使用自由经营测试存档，覆盖 405×720 和 405×878 两种窗口。回归会对可点击区域检查左下入口顺序、建造与世界搜索互斥、研究入口、建筑按钮下弧及道具提示位置。真实截图输出在 .local/pxgame。历史的 DOM 选择器脚本依赖旧版 #hud 或 #sheet，不能用来断言新版画布上的操作。

## 编辑器合并

在 tools/pxui 下维护提案。先执行 `node tools/pxui/compose.mjs`，再执行 `node ../pxui/tools/merge.mjs . .local/proposal.json` 检查差异。确认无设计师字段冲突后，用同一条命令加 `--write` 合并。新增容器包裹旧节点时要先移动旧节点，再检查是否出现重复 ID。随后执行 `node tests/pxui-layout.mjs` 和 `node tools/pxui/compose.mjs --font`。
