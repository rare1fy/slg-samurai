# 主城左下的马车、秘密行动与雷达

## 实际可玩范围

| 入口 | 本地操作 | 原有数据与新增规则 |
| --- | --- | --- |
| 马车贸易 | 调整采购批数，确认发车。马车回城后点「签收货物」。运单页保留最近十次签收。 | 与 X21 背包补给同价。每批支付 3 勾玉，签收木材与稻米各 60。天守阁和商人町使用现有城内坐标，往返按城内行军速度计算。单机版同一时间一车，原有背包补给仍能直接结算。 |
| 秘密行动 | 选据点、选执行人、确认派遣，返回后领取。多份回报可合并领取。「秘藏」按街区显示实际宝箱，前往后沿用原行军和开箱。 | 以四处现有据点为目标，按当下阵型扣除体力，沿用各据点的行军时长并按秒显示。千代和宗次完成序章后可执行，绫、玄次和甚六随实际入队开放。每人同时一项，每据点只支付一次现有差事报酬 `shiftPay`。 |
| 雷达 | 未建时显示烽火楼的真实状态和下一步。建成后在图上点选据点、查看守军或行军情况，继续前往原目标详情、战场、押送档案、秘藏或世界搜索。 | 由 `campaign.levels` 中的雷达建筑决定是否启用。道路使用 `sites` 和 `via`，行动入口经过 `inWave`、`isChestOpen`、`mayMarch` 校验。战斗与宝箱的实际结算仍由地图逻辑执行。 |

新增队列使用现有 `State.clock` 计时，订单、签收记录、行动与已呈报名单保存在同一存档的 `field` 字段。打开和刷新面板只读状态。签收前核对车次和时间，领取后移除待领项。出发、签收、派遣和领取写入原有最近记录。

本地版使用项目内的江户角色、地点与单机规则。贸易线路、单车和侦察报酬是本地适配。未模拟其他玩家、公会列车、掠夺、跨服排名、联网活动或服务端刷新。雷达只显示已存在的实际目标。

## 参考核对

在本机 Last Asylum 1.0.943 已导出的脚本和预制体中核对入口、页签、详情和奖励状态。项目画面以自绘马车与望楼、项目现有人物和场景重组。

- `Logic/UI/Panel/Escort/UIEscortMainPanel`、`escort/EscortMainPanel.prefab`、`escort/EscortMainSub_Oneself.prefab` 支持个人车辆、状态、到达时间、奖励与记录。
- `UISecretMainPanel` 对应 `AbyssEmpire__f9963bab2267.lua`，与 `secretcommand/SecretCommandMainPanel.prefab`、`s_commandSubPanel.prefab` 一同核对行动和秘藏两页、任务状态、派遣与领奖。
- `Logic/UI/Panel/Radar/RadarPanel/UIRadarPanel`、`radar/RadarPanel.prefab`、`radar/s_radarEventDetail.prefab` 区分地图上的目标选择、行动详情与执行。HUD 入口条件另见 [主界面核对](last-asylum-hud-reference.md)。
- 项目现有 `art/edo-ui/runtime/x21.mjs` 与 `supplies.ts` 提供实际背包、世界搜索和补给兑换。此处保留它们自己的操作路径。

## 回归

`node tests/field-actions.mjs` 检查旧存档、派遣和体力、手动读档、重复签收、过期指令、波次与建筑门槛。`node tests/field-actions-browser.mjs` 用当前组件源码和已有单文件包的皮肤，在离线 Chromium 的 320、390、456 像素宽度测试点选、切页和按钮尺寸。整包 HUD 入口需由整包回归另行检验。
