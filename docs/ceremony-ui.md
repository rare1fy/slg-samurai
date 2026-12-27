# 赤松奉行所 · 奖励、战报与建筑升级

[打包版](../art/edo-ui/play/index.html)和 [dist](../dist/index.html) 来自同一次构建。截图来自项目实机渲染，使用独立浏览器存档。

| 场景 | 本作显示和操作 | 画面 |
| --- | --- | --- |
| 通用领奖 | 每行最多四格。数量在右下，名称在格下。点图标可查看品名、本次获得数量、用途和当前持有量，再点空白收起提示。关闭回执返回原入口。 | [首礼](../art/shogun/review/gift.png) · [恭喜获得](../art/shogun/review/receipt.png) |
| 战斗胜利 | 先展示本场实际发放的经验、碎片和技能书。普通首胜、复胜、演习分开结算。确认保护持续一秒。 | [胜利](../art/shogun/review/victory.png) · [演习](../art/shogun/review/drill.png) |
| 战斗失败 | 先显示家臣修行入口。正常失败保留再战，指定修行和剧情撤退各自沿用原来的操作。 | [失败](../art/shogun/review/defeat.png) |
| 统计 | 输出、承伤各按本场数值降序排列，最大值占满横条。首领战若有援军，会多显示一行。 | [输出](../art/shogun/review/stats.png) |
| 升级和完工 | 点建筑，打开功能盘，再点升级。以实际材料、前置、研究工期和属性为准。施工结束后点锤子确认。自由经营显示收益，引导中沿用原有后续剧情。 | [升级](../art/shogun/review/upgrade.png) · [完工](../art/shogun/review/built.png) |

## 参考依据

在本地 LA 1.0.943 工程中核对 UI 注册、预制体和事件处理，缺失的奖励控制器参考同机基础包的 Lua。仅采用交互、排布和时序信息。徽记见 [江户图集](../art/shogun/ceremony.webp)，[建筑图集](../art/shogun/buildings.webp) 使用本项目模型离线渲染，模型变化后可运行 `node tools/building-portraits.mjs` 更新。

- `Ability/Tools/UGUI/UIPanelType.lua` 第 503、1097 行同名注册。以较后的 `Worker/MiddleAges_CommonGetRewardPanel.prefab` 为准。750 宽下的格间距为 165 × 210，品质框为 160，物品名称在独立的 `m_name` 节点。开场防误触 250 毫秒，首格延迟 350 毫秒，其后每格增加 10 毫秒。通用物资、待领取工人、剧情嘉奖各自保留原有领取方式。
- `ReportManager.lua`、`ExploreDungeonData.lua` 和 `EyuSlgBattle/SlgBattleWinPanel.prefab`、`SlgBattleLosePanel.prefab` 确认胜负页签与离场顺序。本作只展示已有的提升入口。结束后的战报只读，切页不触发发放。武场演习回到相应家臣。
- `Building/BuildingUpgradePanel2.prefab`、`UIBuildingUpgrade`、`BuildingBase` 和 `UIBuildingUprageRewardPanel` 对应升级窗、确认锤和完工收益。本作保留主建筑的计时施工与街区建筑的即时待确认机制。仅展示已经实现的材料来源和操作。

## 复测

- `npm.cmd run build` 生成单文件游戏。
- `node tests/ceremony-data.mjs` 检查各街区的预览、扣款和完工一致性，以及满级、加速、回执和战利品。
- `node tests/ceremony-browser.mjs` 从打包版进入首礼、建筑、背包兑换、祭典和演习。使用独立测试存档。
- `node tests/ceremony-offline-campaign.mjs` 从两份离线包分别恢复宿场街与银川总坛行军存档，以 1 倍速打完胜负两场。检查首屏、输出与承伤切换、奖励入账及返回主城。
- `node tests/ceremony-battle.mjs` 在临时 Vite 测试入口启动本项目战斗模块和正式样式，按 1 倍速完成首胜、两场战败与剧情撤退。检查重复入账、统计排序和援军行位置。
- `node tests/building-browser.mjs --fast` 单独检查主城入口、引导中的锤子确认和读档。这一项关闭 WebGL 绘制，仅用于检查交互。
