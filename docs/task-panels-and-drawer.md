# 任务簿、每日必做和侧栏

## 入口和状态

| 入口 | 界面与动作 | 状态来源 |
|---|---|---|
| 任务卷轴 | 主线任务簿。开放自由经营后显示「主线」「日常」两页。日常角标统计可直接领取的产出。 | `questBook`、`directive`、`free`、`stockpile` |
| 日常页 | 据点图标进入目标详情。领取走原收取操作，祭典和行军进入已有面板。巡查只在没有进行中领地主线时显示。 | `sites`、`owned`、`march`、`assigned`、`order`、`festival`、`duty` |
| 每日必做 | 独立活动列表，按开放条件显示丰收祭、周边据点、巡查和当前分馆事务。 | `visible(s).events`、`owned`、`land.active`、`wingTask` |
| 城边把手 | 半透明分组侧栏。点标题折叠，点行进入相应功能，点边缘把手或背景收起。 | 建造、驻守、资源库存、值班和行军记录。折叠状态只留在内存。 |

本项目没有按自然日重置的活跃积分、对应宝箱、每日登录奖励或活动日历。日常页上方的四个据点分别读取实际占领状态，图标可直接进入详情。只有行军、营造、值班收入和祭典使用游戏已有的时间。研究入口跳到学问所，抽屉不推算研究队列数或时长。

## 本地参考核对

依据实拍图 4、5 及本地 Last Asylum 1.0.943 已导出的 UI 层级和事件名称整理。江户版图标、人物、背景使用本项目资源。

- `Logic/UI/Panel/Task/UITaskPanel` 和 `task/TaskPanel.prefab` 分开主线与日常标签，标签显示受开放条件控制。日常页预制体 `task/s_page_dailyTask.prefab` 的积分和宝箱依赖独立数据。
- `Logic/UI/Item/Task/UIDailyTaskItem`、`task/ll_dailyTaskItem.prefab` 将任务说明、进度与奖励分层，右侧按钮按状态切换。
- `Eyu/Logic/UI/Panel/DailyToDo/DailyToDoPanel` 和 `dailytodo/DailyToDoPanel.prefab` 单独处理活动列表、活动时间和活动开放条件。
- `Eyu/Logic/UI/Panel/DailyTip/DailySideTipWin` 和 `dailytip/DailySideTipWin.prefab` 有空白点击、边侧按钮、分组折叠、子项进度和前往按钮。

## 验证

- `node tests/quest-book.mjs` 检查全部主线和章节。
- `node tests/daily-ui.mjs` 检查条件显示、领取状态、计时和折叠是否影响存档。
- `node tests/daily-ui-browser.mjs` 读取已有单文件包的皮肤，在离线 Chromium 中将当前界面源码和皮肤组合，检查 320、390、456 像素宽度下的排版和触控命中。该用例独立渲染面板，整包入口和计时刷新仍由运行时回归覆盖。
